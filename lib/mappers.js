import {NodeHtmlMarkdown} from 'node-html-markdown'
import {Everything, Kind} from './sdk.js'
import {getServicePublicOrigin} from './client.js'

const nhm = new NodeHtmlMarkdown()

/** @param {string | null | undefined} url */
function linkDomain(url) {
    if (!url) return ''
    try {
        return new URL(url).hostname.replace(/^www\./, '')
    } catch {
        return ''
    }
}

/** @param {string | undefined | null} groupPath */
export function normalizeGroup(groupPath) {
    if (!groupPath) return ''
    return groupPath.replace(/^~\//, '').replace(/^~/, '').toLowerCase()
}

/**
 * @param {string} commentsUrl
 * @returns {{ group: string, slug: string }}
 */
export function parseCommentsUrl(commentsUrl) {
    const path = commentsUrl.replace(/^https?:\/\/[^/]+/, '')
    const segments = path.split('/').filter(Boolean)
    let group = ''
    let slug = ''
    let topicId = ''
    if (segments[0]?.startsWith('~')) {
        group = normalizeGroup(segments[0])
        // /~group/{id}/{slug}
        if (segments[1]) topicId = segments[1]
        if (segments[2]) slug = segments[2]
    }
    const topicsIdx = segments.indexOf('topics')
    if (topicsIdx !== -1 && segments[topicsIdx + 1]) {
        slug = segments[topicsIdx + 1]
    } else if (!slug && segments.length) {
        slug = segments[segments.length - 1]
    }
    return {group, slug, topicId}
}

/** @param {string | null | undefined} html */
export function htmlToMarkdown(html) {
    if (!html) return ''
    return nhm.translate(html).trim()
}

/**
 * @param {import('./service.js').TildesTopic} topic
 * @param {string} [groupOverride]
 */
export async function buildPostFromTopic(topic, groupOverride) {
    const {group: parsedGroup, slug} = parseCommentsUrl(topic.comments_url)
    const subreddit = normalizeGroup(groupOverride || topic.group || parsedGroup)
    const subredditNamePrefixed = subreddit ? `r/${subreddit}` : ''
    const permalink = subreddit
        ? `/r/${subreddit}/comments/${topic.id}/${slug || '_'}`
        : `/comments/${topic.id}`
    const serviceOrigin = getServicePublicOrigin()
    const createdUtc = Math.floor(new Date(topic.created_at).getTime() / 1000)
    const isSelf = !topic.url
    const selftext = isSelf ? htmlToMarkdown(topic.text_html) : ''
    const url = isSelf ? `${serviceOrigin}${permalink}` : topic.url

    const post = Everything.post({
        id: topic.id,
        name: `${Kind.Post}_${topic.id}`,
        title: topic.title,
        url,
        subreddit,
        subreddit_name_prefixed: subredditNamePrefixed,
        num_comments: topic.comment_count ?? 0,
        permalink,
        author: topic.posted_by_user,
        author_fullname: `${Kind.User}_${topic.posted_by_user}`,
        ups: topic.vote_count ?? 0,
        score: topic.vote_count ?? 0,
        created_utc: createdUtc,
        created: createdUtc,
        is_self: isSelf,
        selftext,
        selftext_html: topic.text_html || '',
        domain: topic.source_site_name || linkDomain(topic.url) || subreddit,
        over_18: topic.tags?.includes('nsfw') ?? false,
    })

    if (typeof post.data.buildMetadata === 'function') {
        await post.data.buildMetadata()
    }
    return post
}

/**
 * @param {import('./service.js').TildesComment} comment
 * @param {string} topicId
 * @param {string} subreddit
 * @param {number} [depth]
 */
export function buildCommentFromTildes(comment, topicId, subreddit, depth = comment.depth ?? 0, parentId) {
    const body = htmlToMarkdown(comment.rendered_html)
    const createdUtc = Math.floor(new Date(comment.created_at).getTime() / 1000)
    const author = comment.author || '[deleted]'
    const resolvedParent =
        parentId ??
        (depth === 0 ? `${Kind.Post}_${topicId}` : `${Kind.Comment}_`)

    return Everything.comment({
        id: comment.id,
        name: `${Kind.Comment}_${comment.id}`,
        parent_id: resolvedParent,
        link_id: `${Kind.Post}_${topicId}`,
        subreddit,
        subreddit_name_prefixed: subreddit ? `r/${subreddit}` : '',
        author,
        author_fullname: comment.author ? `${Kind.User}_${comment.author}` : undefined,
        body,
        body_html: comment.rendered_html || '',
        score: comment.votes ?? 0,
        ups: comment.votes ?? 0,
        created_utc: createdUtc,
        created: createdUtc,
        depth,
        collapsed: comment.collapsed ?? false,
        is_submitter: comment.by_op ?? false,
    })
}

/**
 * @param {import('./service.js').TildesComment[]} comments
 * @param {string} topicId
 * @param {string} subreddit
 */
export function nestTildesComments(comments, topicId, subreddit, parentKind = Kind.Post, parentRef = topicId) {
    const parentId = parentKind === Kind.Post ? `${Kind.Post}_${parentRef}` : `${Kind.Comment}_${parentRef}`
    return comments.map((comment) => {
        const built = buildCommentFromTildes(comment, topicId, subreddit, comment.depth ?? 0, parentId)
        if (comment.children?.length) {
            built.data.replies = Everything.list({
                children: nestTildesComments(comment.children, topicId, subreddit, Kind.Comment, comment.id),
            })
        }
        return built
    })
}

/** @param {import('./service.js').TildesComment[]} comments @param {string} commentId */
export function findCommentSubtree(comments, commentId) {
    for (const comment of comments) {
        if (comment.id === commentId) {
            return [comment]
        }
        if (comment.children?.length) {
            const found = findCommentSubtree(comment.children, commentId)
            if (found) return found
        }
    }
    return null
}