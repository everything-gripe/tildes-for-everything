import {Everything, Unimplemented, UserDetail} from './sdk.js'
import {
    extractQueryParam,
    preferBetaApi,
    scrapeTopicDetail,
    scrapeTopicListing,
    scrapeUser,
    tildesBetaFetch,
} from './client.js'
import {
    buildCommentFromTildes,
    buildPostFromTopic,
    findCommentSubtree,
    nestTildesComments,
    normalizeGroup,
    parseCommentsUrl,
} from './mappers.js'

/** @param {string | undefined} sort */
function mapTopicOrder(sort) {
    const key = (sort || 'hot').toLowerCase()
    switch (key) {
        case 'new':
            return 'new'
        case 'top':
            return 'votes'
        case 'rising':
            return 'all_activity'
        case 'controversial':
            return 'comments'
        case 'hot':
        default:
            return 'activity'
    }
}

/** @param {string | undefined} sort @param {string | undefined} secondarySort */
function mapTopicPeriod(sort, secondarySort) {
    if ((sort || '').toLowerCase() !== 'top') return undefined
    const t = (secondarySort || 'all').toLowerCase()
    switch (t) {
        case 'hour':
            return '1h'
        case 'day':
            return '1d'
        case 'week':
            return '7d'
        case 'month':
            return '30d'
        case 'year':
            return '365d'
        case 'all':
        default:
            return undefined
    }
}

/** @param {string | undefined} sort */
function mapCommentOrder(sort) {
    const key = (sort || 'confidence').toLowerCase()
    switch (key) {
        case 'new':
            return 'newest'
        case 'top':
        case 'best':
            return 'votes'
        case 'old':
            return 'posted'
        case 'confidence':
        case 'controversial':
        case 'qa':
        default:
            return 'relevance'
    }
}

/**
 * @param {object} pagination
 * @param {string | undefined} lastItemId
 */
function redditPagination(pagination, lastItemId) {
    const after =
        extractQueryParam(pagination?.next_link, 'after') ??
        (lastItemId || null)
    const before = extractQueryParam(pagination?.prev_link, 'before') ?? null
    return {after, before}
}

/** @param {string | undefined} page */
function resolveCursor(page) {
    if (page === undefined || page === null || page === '') return undefined
    return String(page)
}

async function listTopics({limit, page, beforePage, sort, secondarySort, group}) {
    const order = mapTopicOrder(sort)
    const period = mapTopicPeriod(sort, secondarySort)
    const after = resolveCursor(page)
    const before = resolveCursor(beforePage)
    const targetGroup = group ? normalizeGroup(group) : ''

    if (preferBetaApi()) {
        try {
            const payload = await tildesBetaFetch('/api/beta/topics', {
                limit,
                order,
                period,
                after,
                before,
            })
            let topics = payload.topics || []
            if (targetGroup) {
                topics = topics.filter((topic) => normalizeGroup(topic.group) === targetGroup)
            }
            return {
                topics: topics.slice(0, limit),
                pagination: payload.pagination || {},
            }
        } catch (error) {
            console.warn('Tildes beta list failed, falling back to HTML scrape', error?.message || error)
        }
    }

    return scrapeTopicListing(targetGroup, {order, period, after, before, limit})
}

async function loadTopic(id, group, sort) {
    const order = mapCommentOrder(sort)
    const normalizedGroup = group ? normalizeGroup(group) : undefined

    if (preferBetaApi()) {
        try {
            const payload = await tildesBetaFetch(`/api/beta/topic/${encodeURIComponent(id)}`, {order})
            return {
                topic: payload.topic,
                comments: payload.comments || [],
            }
        } catch (error) {
            console.warn('Tildes beta topic failed, falling back to HTML scrape', error?.message || error)
        }
    }

    return scrapeTopicDetail(id, {
        group: normalizedGroup,
        order,
    })
}

export default class TildesService {
    /** @param {import('everything-sdk').ServiceOptions} [options] */
    init(options) {
        this.options = options
        return this
    }

    async getGroup({group}) {
        const name = normalizeGroup(group)
        if (!name) return new Unimplemented()
        return Everything.group({
            name: `t5_${name}`,
            display_name: name,
            display_name_prefixed: `r/${name}`,
            subreddit_type: 'public',
            url: `/r/${name}/`,
        })
    }

    async getPost({id, group}) {
        const {topic} = await loadTopic(id, group)
        const subreddit = normalizeGroup(group || topic.group)
        if (group && normalizeGroup(topic.group) !== subreddit) {
            throw new Error('Topic not found in group')
        }
        return buildPostFromTopic(topic, subreddit)
    }

    async getUser({username}) {
        if (preferBetaApi()) {
            try {
                const payload = await tildesBetaFetch(`/api/beta/user/${encodeURIComponent(username)}`, {limit: 1})
                const user = payload.user
                return Everything.user({
                    name: user.username,
                    id: user.username,
                    created_utc: 0,
                    created: 0,
                })
            } catch (error) {
                console.warn('Tildes beta user failed, falling back to HTML scrape', error?.message || error)
            }
        }
        const payload = await scrapeUser(username, {limit: 1})
        return Everything.user({
            name: payload.user.username,
            id: payload.user.username,
            created_utc: 0,
            created: 0,
        })
    }

    async getPosts({limit, page, before: beforePage, sort, secondarySort, group}) {
        limit = Math.min(Math.max(limit || 25, 1), 100)
        const {topics, pagination} = await listTopics({
            limit,
            page,
            beforePage,
            sort,
            secondarySort,
            group,
        })
        const targetGroup = group ? normalizeGroup(group) : ''
        const children = await Promise.all(
            topics.map((topic) => buildPostFromTopic(topic, targetGroup || undefined)),
        )
        const {after: nextAfter, before: prevBefore} = redditPagination(pagination, topics.at(-1)?.id)

        return Everything.list({
            after: nextAfter,
            before: prevBefore,
            dist: children.length,
            children,
        })
    }

    async getNestedComments({ids, limit, sort, group}) {
        const {topic, comments} = await loadTopic(ids.postId, group, sort)
        const subreddit = normalizeGroup(group || topic.group)
        if (group && normalizeGroup(topic.group) !== subreddit) {
            throw new Error('Topic not found in group')
        }

        const post = await buildPostFromTopic(topic, subreddit)
        let commentTree = comments || []

        if (ids.commentId) {
            const subtree = findCommentSubtree(commentTree, ids.commentId)
            if (!subtree) {
                throw new Error('Comment not found')
            }
            commentTree = subtree
        }

        if (limit && limit > 0) {
            commentTree = commentTree.slice(0, limit)
        }

        const nestedComments = nestTildesComments(commentTree, topic.id, subreddit)

        return [
            Everything.list({
                dist: 1,
                children: [post],
            }),
            Everything.list({
                children: nestedComments,
            }),
        ]
    }

    async getUserDetails({limit, page, before: beforePage, sort, secondarySort, userDetail, username}) {
        limit = Math.min(Math.max(limit || 25, 1), 100)
        const after = resolveCursor(page)
        const before = resolveCursor(beforePage)
        const detail = String(userDetail || UserDetail.Overview).toLowerCase()

        if (preferBetaApi()) {
            try {
                return await this.#userDetailsFromBeta({
                    limit,
                    after,
                    before,
                    detail,
                    username,
                })
            } catch (error) {
                console.warn('Tildes beta user details failed, falling back to HTML scrape', error?.message || error)
            }
        }

        const payload = await scrapeUser(username, {limit, after, before})
        switch (detail) {
            case UserDetail.Submitted:
            case 'submitted': {
                const topics = payload.topics || []
                const children = await Promise.all(topics.map((topic) => buildPostFromTopic(topic)))
                return Everything.list({
                    after: null,
                    before: null,
                    dist: children.length,
                    children,
                })
            }
            case UserDetail.Comments:
            case 'comments': {
                const comments = payload.comments || []
                const children = comments.map((comment) =>
                    buildCommentFromTildes(comment, comment.topic_id || '', '', 0),
                )
                return Everything.list({
                    after: null,
                    before: null,
                    dist: children.length,
                    children,
                })
            }
            case UserDetail.Overview:
            case 'overview':
            default: {
                const history = payload.history || []
                const children = []
                for (const item of history) {
                    if (item.title !== undefined) {
                        children.push(await buildPostFromTopic(item))
                    } else if (item.topic_id !== undefined || item.rendered_html !== undefined) {
                        children.push(buildCommentFromTildes(item, item.topic_id || '', '', 0))
                    }
                }
                return Everything.list({
                    after: null,
                    before: null,
                    dist: children.length,
                    children,
                })
            }
        }
    }

    async #userDetailsFromBeta({limit, after, before, detail, username}) {
        switch (detail) {
            case UserDetail.Submitted:
            case 'submitted': {
                const payload = await tildesBetaFetch(
                    `/api/beta/user/${encodeURIComponent(username)}/topics`,
                    {limit, after, before},
                )
                const topics = payload.topics || []
                const children = await Promise.all(topics.map((topic) => buildPostFromTopic(topic)))
                const page = redditPagination(payload.pagination, topics.at(-1)?.id)
                return Everything.list({...page, dist: children.length, children})
            }
            case UserDetail.Comments:
            case 'comments': {
                const payload = await tildesBetaFetch(
                    `/api/beta/user/${encodeURIComponent(username)}/comments`,
                    {limit, after, before},
                )
                const comments = payload.comments || []
                const children = comments.map((comment) => {
                    const {group: g} = parseCommentsUrl(`/comments/${comment.topic_id}`)
                    return buildCommentFromTildes(comment, comment.topic_id, normalizeGroup(g), 0)
                })
                const page = redditPagination(payload.pagination, comments.at(-1)?.id)
                return Everything.list({...page, dist: children.length, children})
            }
            case UserDetail.Overview:
            case 'overview': {
                const payload = await tildesBetaFetch(`/api/beta/user/${encodeURIComponent(username)}`, {
                    limit,
                    after,
                    before,
                })
                const history = payload.history || []
                const children = []
                for (const item of history) {
                    if (item.title !== undefined) {
                        children.push(await buildPostFromTopic(item))
                    } else if (item.topic_id !== undefined) {
                        children.push(buildCommentFromTildes(item, item.topic_id, '', 0))
                    }
                }
                const last = history.at(-1)
                const lastId = last?.id
                const prefixedId =
                    last?.title !== undefined && lastId ? lastId : lastId ? `c-${lastId}` : undefined
                const page = redditPagination(payload.pagination, prefixedId)
                return Everything.list({...page, dist: children.length, children})
            }
            default:
                return new Unimplemented()
        }
    }

    async search() {
        return new Unimplemented()
    }

    async autocomplete() {
        return new Unimplemented()
    }
}
