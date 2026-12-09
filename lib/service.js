import {Everything, Unimplemented, UserDetail} from 'everything-sdk'
import {extractQueryParam, tildesBetaFetch} from './client.js'
import {
    buildCommentFromTildes,
    buildPostFromTopic,
    findCommentSubtree,
    nestTildesComments,
    normalizeGroup,
    parseCommentsUrl,
} from './mappers.js'

/**
 * @typedef {object} TildesTopic
 * @property {string} id
 * @property {string} title
 * @property {string | null} text_html
 * @property {string | null} url
 * @property {string} comments_url
 * @property {string} group
 * @property {string} created_at
 * @property {string} posted_by_user
 * @property {number} vote_count
 * @property {number} comment_count
 * @property {string[]=} tags
 * @property {string | null=} source_site_name
 */

/**
 * @typedef {object} TildesComment
 * @property {string} id
 * @property {string} topic_id
 * @property {string | null} author
 * @property {string | null} rendered_html
 * @property {string} created_at
 * @property {number} votes
 * @property {boolean} removed
 * @property {boolean} deleted
 * @property {number=} depth
 * @property {TildesComment[]=} children
 */

/**
 * @typedef {object} TildesUser
 * @property {string} username
 */

/** @param {string | undefined} sort @param {string | undefined} secondarySort */
function mapTopicOrder(sort, secondarySort) {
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

/** @param {string | undefined} page Reddit after/before token or legacy page number */
function resolveCursor(page) {
    if (page === undefined || page === null || page === '') return undefined
    return String(page)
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
        const payload = await tildesBetaFetch(`/api/beta/topic/${encodeURIComponent(id)}`)
        const topic = /** @type {TildesTopic} */ (payload.topic)
        const subreddit = normalizeGroup(group || topic.group)
        if (group && normalizeGroup(topic.group) !== subreddit) {
            throw new Error('Topic not found in group')
        }
        return buildPostFromTopic(topic, subreddit)
    }

    async getUser({username}) {
        const payload = await tildesBetaFetch(`/api/beta/user/${encodeURIComponent(username)}`, {limit: 1})
        const user = /** @type {TildesUser} */ (payload.user)
        return Everything.user({
            name: user.username,
            id: user.username,
            created_utc: 0,
            created: 0,
        })
    }

    async getPosts({limit, page, before: beforePage, sort, secondarySort, group}) {
        limit = Math.min(Math.max(limit || 25, 1), 100)
        const order = mapTopicOrder(sort, secondarySort)
        const period = mapTopicPeriod(sort, secondarySort)
        let after = resolveCursor(page)
        let before = resolveCursor(beforePage)

        /** @type {TildesTopic[]} */
        const collected = []
        let pagination = /** @type {object | undefined} */ (undefined)
        const targetGroup = group ? normalizeGroup(group) : ''
        const maxPages = targetGroup ? 12 : 1

        for (let pageNum = 0; pageNum < maxPages && collected.length < limit; pageNum++) {
            const payload = await tildesBetaFetch('/api/beta/topics', {
                limit: targetGroup ? 100 : limit,
                order,
                period,
                after,
                before,
            })
            pagination = payload.pagination
            let topics = /** @type {TildesTopic[]} */ (payload.topics || [])
            if (targetGroup) {
                topics = topics.filter((topic) => normalizeGroup(topic.group) === targetGroup)
            }
            collected.push(...topics)

            const nextAfter = extractQueryParam(pagination?.next_link, 'after')
            if (!nextAfter || collected.length >= limit) break
            after = nextAfter
        }

        const slice = collected.slice(0, limit)
        const children = await Promise.all(slice.map((topic) => buildPostFromTopic(topic, targetGroup || undefined)))
        const {after: nextAfter, before: prevBefore} = redditPagination(pagination, slice.at(-1)?.id)

        return Everything.list({
            after: nextAfter,
            before: prevBefore,
            dist: children.length,
            children,
        })
    }

    async getNestedComments({ids, limit, sort, group}) {
        const order = mapCommentOrder(sort)
        const payload = await tildesBetaFetch(`/api/beta/topic/${encodeURIComponent(ids.postId)}`, {order})
        const topic = /** @type {TildesTopic} */ (payload.topic)
        const subreddit = normalizeGroup(group || topic.group)
        if (group && normalizeGroup(topic.group) !== subreddit) {
            throw new Error('Topic not found in group')
        }

        const post = await buildPostFromTopic(topic, subreddit)
        let commentTree = /** @type {TildesComment[]} */ (payload.comments || [])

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
        const detail = (userDetail || UserDetail.Overview).toLowerCase()

        switch (detail) {
            case UserDetail.Submitted: {
                const payload = await tildesBetaFetch(
                    `/api/beta/user/${encodeURIComponent(username)}/topics`,
                    {limit, after, before},
                )
                const topics = /** @type {TildesTopic[]} */ (payload.topics || [])
                const children = await Promise.all(topics.map((topic) => buildPostFromTopic(topic)))
                const {after, before} = redditPagination(payload.pagination, topics.at(-1)?.id)
                return Everything.list({after, before, dist: children.length, children})
            }
            case UserDetail.Comments: {
                const payload = await tildesBetaFetch(
                    `/api/beta/user/${encodeURIComponent(username)}/comments`,
                    {limit, after, before},
                )
                const comments = /** @type {TildesComment[]} */ (payload.comments || [])
                const children = comments.map((comment) => {
                    const {group: g} = parseCommentsUrl(`/comments/${comment.topic_id}`)
                    const subreddit = normalizeGroup(g)
                    return buildCommentFromTildes(comment, comment.topic_id, subreddit, 0)
                })
                const {after, before} = redditPagination(payload.pagination, comments.at(-1)?.id)
                return Everything.list({after, before, dist: children.length, children})
            }
            case UserDetail.Overview: {
                const payload = await tildesBetaFetch(`/api/beta/user/${encodeURIComponent(username)}`, {
                    limit,
                    after,
                    before,
                })
                const history = payload.history || []
                const children = []
                for (const item of history) {
                    if (item.title !== undefined) {
                        children.push(await buildPostFromTopic(/** @type {TildesTopic} */ (item)))
                    } else if (item.topic_id !== undefined) {
                        const comment = /** @type {TildesComment} */ (item)
                        children.push(buildCommentFromTildes(comment, comment.topic_id, '', 0))
                    }
                }
                const last = history.at(-1)
                const lastId = last?.id
                const prefixedId =
                    last?.title !== undefined && lastId ? lastId : lastId ? `c-${lastId}` : undefined
                const {after, before} = redditPagination(payload.pagination, prefixedId)
                return Everything.list({after, before, dist: children.length, children})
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