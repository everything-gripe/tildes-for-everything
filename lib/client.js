/**
 * Tildes data client.
 *
 * Production tildes.net does not yet expose `/api/beta` (that API lives on
 * develop). Default path scrapes public HTML. Set TILDES_API_BASE to an
 * instance that serves `/api/beta` to prefer JSON when available.
 */

import {load as cheerioLoad} from 'cheerio'

export function getTildesSiteOrigin() {
    // Never fall back to TILDES_API_BASE — that may point at this adapter itself.
    const base = process.env.TILDES_SITE_ORIGIN || 'https://tildes.net'
    return base.replace(/\/$/, '')
}

/** @returns {string} */
export function getServicePublicOrigin() {
    if (process.env.EVERYTHING_SERVICE_ORIGIN) {
        return process.env.EVERYTHING_SERVICE_ORIGIN.replace(/\/$/, '')
    }
    // Prefer the stable public alias over ephemeral *.vercel.app URLs.
    if (process.env.VERCEL_ENV === 'production' || !process.env.VERCEL_URL) {
        return 'https://tildes.z.gripe'
    }
    return `https://${process.env.VERCEL_URL}`
}

function isProtectedEverythingHost(hostname) {
    const targetHost = hostname.toLowerCase()
    return (
        targetHost === 'gripe' ||
        targetHost.endsWith('.gripe') ||
        targetHost.endsWith('.vercel.app')
    )
}

/**
 * @param {string} pathOrUrl
 * @param {Record<string, string | number | undefined | null>} [searchParams]
 */
export async function fetchTildesHtml(pathOrUrl, searchParams = {}) {
    const origin = getTildesSiteOrigin()
    const url = pathOrUrl.startsWith('http')
        ? new URL(pathOrUrl)
        : new URL(pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`, `${origin}/`)

    for (const [key, value] of Object.entries(searchParams)) {
        if (value !== undefined && value !== null && value !== '') {
            url.searchParams.set(key, String(value))
        }
    }

    /** @type {Record<string, string>} */
    const headers = {
        accept: 'text/html,application/xhtml+xml',
        'user-agent': 'tildes-for-everything:0.2.0',
    }

    const bypassSecret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
    if (bypassSecret && isProtectedEverythingHost(url.hostname)) {
        headers['x-vercel-protection-bypass'] = bypassSecret
    }

    const response = await fetch(url.toString(), {headers})
    if (!response.ok) {
        const body = await response.text()
        throw new Error(`Tildes HTML ${response.status} ${url.pathname}: ${body.slice(0, 200)}`)
    }
    return response.text()
}

/**
 * Optional JSON beta API (not live on tildes.net production yet).
 * @param {string} apiPath
 * @param {Record<string, string | number | undefined | null>} [searchParams]
 */
export async function tildesBetaFetch(apiPath, searchParams = {}) {
    const base = (process.env.TILDES_API_BASE || '').replace(/\/$/, '')
    if (!base) {
        throw new Error('TILDES_API_BASE not set')
    }
    const url = new URL(apiPath.startsWith('/') ? apiPath : `/${apiPath}`, `${base}/`)
    for (const [key, value] of Object.entries(searchParams)) {
        if (value !== undefined && value !== null && value !== '') {
            url.searchParams.set(key, String(value))
        }
    }

    /** @type {Record<string, string>} */
    const headers = {
        accept: 'application/json',
        'user-agent': 'tildes-for-everything:0.2.0',
    }
    const bypassSecret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
    if (bypassSecret && isProtectedEverythingHost(url.hostname)) {
        headers['x-vercel-protection-bypass'] = bypassSecret
    }

    const response = await fetch(url.toString(), {headers})
    if (!response.ok) {
        const body = await response.text()
        throw new Error(`Tildes API ${response.status} ${url.pathname}: ${body.slice(0, 300)}`)
    }
    return response.json()
}

export function preferBetaApi() {
    return Boolean(process.env.TILDES_API_BASE && process.env.TILDES_USE_BETA !== '0')
}

/**
 * @param {string | null | undefined} link
 * @param {string} param
 */
export function extractQueryParam(link, param) {
    if (!link) return null
    try {
        const url = link.startsWith('http')
            ? new URL(link)
            : new URL(link, `${getTildesSiteOrigin()}/`)
        return url.searchParams.get(param)
    } catch {
        return null
    }
}

/** @param {import('cheerio').CheerioAPI} $ @param {import('cheerio').Element} el */
function scrapeTopicFromListing($, el) {
    const topicElm = $(el)
    const id = (topicElm.attr('id') || '').replace(/^topic-/, '')
    const titleAnchor = topicElm.find('.topic-title a').first()
    const groupText = topicElm.find('.topic-group a').first().text().replace(/^~/, '').trim()
    const commentsAnchor = topicElm.find('.topic-info-comments a').first()
    const commentsHref = commentsAnchor.attr('href') || ''
    const commentsLabel = commentsAnchor.find('span').first().text() || commentsAnchor.text()
    const commentCount = Number.parseInt(String(commentsLabel).replace(/[^\d]/g, ''), 10) || 0
    const votes = Number.parseInt(topicElm.find('.topic-voting-votes').first().text(), 10) || 0
    const created = topicElm.find('time.time-responsive').first().attr('datetime') || new Date().toISOString()
    const author = String(topicElm.attr('data-topic-posted-by') || '')
    const source = topicElm.find('.topic-info-source').attr('title') || topicElm.find('.topic-info-source').text().trim() || null
    const tags = topicElm
        .find('.topic-tags a')
        .map((_, a) => $(a).text().trim())
        .get()
        .filter(Boolean)

    const isSelf = topicElm.hasClass('topic-with-excerpt') || topicElm.find('.topic-text-excerpt').length > 0
    let url = null
    let textHtml = null
    if (isSelf) {
        textHtml = topicElm.find('.topic-text-excerpt').html() || null
    } else {
        const href = titleAnchor.attr('href') || ''
        url = href.startsWith('http') ? href : null
    }

    const commentsUrl = commentsHref.startsWith('http')
        ? commentsHref
        : `${getTildesSiteOrigin()}${commentsHref}`

    return {
        id,
        title: titleAnchor.text().trim(),
        text_html: textHtml,
        url,
        comments_url: commentsUrl,
        group: groupText,
        created_at: created,
        posted_by_user: author,
        vote_count: votes,
        comment_count: commentCount,
        tags,
        source_site_name: source,
    }
}

/**
 * @param {string} [group]
 * @param {{ order?: string, period?: string, after?: string, before?: string, limit?: number }} [opts]
 */
export async function scrapeTopicListing(group = '', opts = {}) {
    const path = group ? `/~${group.replace(/^~/, '')}` : '/'
    const html = await fetchTildesHtml(path, {
        order: opts.order,
        period: opts.period,
        after: opts.after,
        before: opts.before,
    })
    const $ = cheerioLoad(html)
    const topics = $('article.topic')
        .toArray()
        .map((el) => scrapeTopicFromListing($, el))
        .filter((t) => t.id)

    const limit = opts.limit || topics.length
    const slice = topics.slice(0, limit)
    const nextAfter = slice.length ? slice[slice.length - 1].id : null

    return {
        topics: slice,
        pagination: {
            next_link: nextAfter ? `?after=${encodeURIComponent(nextAfter)}` : null,
            prev_link: null,
        },
    }
}

/**
 * @param {import('cheerio').CheerioAPI} $
 * @param {import('cheerio').Element} article
 */
function scrapeCommentArticle($, article) {
    const el = $(article)
    const id = (el.attr('id') || el.attr('data-comment-id36') || '').replace(/^comment-/, '')
    const author = el.find('.comment-header .link-user').first().text().trim() || null
    const rendered = el.find('.comment-text').first().html() || el.find('.comment-excerpt').first().html() || null
    const created =
        el.find('time.comment-posted-time').attr('datetime') ||
        el.find('time.time-responsive').first().attr('datetime') ||
        new Date().toISOString()
    const votes =
        Number.parseInt(el.find('.comment-votes, .comment-voting-votes').first().text(), 10) || 0
    const depth = Number.parseInt(el.attr('data-comment-depth') || '0', 10) || 0
    const byOp = el.hasClass('is-comment-by-op') || el.find('.comment-user-info abbr[title*="Original Poster"]').length > 0
    const collapsed = el.hasClass('is-comment-collapsed')

    /** @type {any[]} */
    const children = []
    el.children('div.comment-tree-replies, ol.comment-tree-replies, ul.comment-tree-replies')
        .find('> .comment-tree-item > article.comment, > article.comment')
        .each((_, child) => {
            children.push(scrapeCommentArticle($, child))
        })

    // Nested trees are often siblings under .comment-tree-item
    if (!children.length) {
        el.find('> .comment-tree.comment-tree-replies article.comment').each((_, child) => {
            // only direct nested tree of this comment
            const parentArticle = $(child).closest('article.comment')
            if (parentArticle.attr('id') === el.attr('id')) return
        })
        const replyTree = el.find('> div.comment-tree.comment-tree-replies, > ol.comment-tree.comment-tree-replies')
        replyTree.find('> li.comment-tree-item > article.comment, > article.comment').each((_, child) => {
            children.push(scrapeCommentArticle($, child))
        })
    }

    return {
        id,
        topic_id: '',
        author,
        rendered_html: rendered,
        created_at: created,
        votes,
        removed: false,
        deleted: !author,
        depth,
        collapsed,
        by_op: byOp,
        children,
    }
}

/**
 * Build a nested comment tree from a topic page.
 * @param {import('cheerio').CheerioAPI} $
 * @param {string} topicId
 */
function scrapeCommentTree($, topicId) {
    const roots = []
    // Top-level comment articles inside the main comment tree
    $('.topic-comments .comment-tree > .comment-tree-item > article.comment, .topic-comments > .comment-tree > article.comment')
        .toArray()
        .forEach((el) => {
            const comment = scrapeCommentArticle($, el)
            comment.topic_id = topicId
            const assignTopic = (c) => {
                c.topic_id = topicId
                for (const child of c.children || []) assignTopic(child)
            }
            assignTopic(comment)
            roots.push(comment)
        })

    // Fallback: flat list if nesting selectors miss
    if (!roots.length) {
        $('article.comment')
            .toArray()
            .forEach((el) => {
                const comment = scrapeCommentArticle($, el)
                comment.topic_id = topicId
                comment.children = []
                roots.push(comment)
            })
        // rebuild nesting by depth
        const byDepth = roots
        const stack = []
        const nested = []
        for (const c of byDepth) {
            c.children = []
            while (stack.length && stack[stack.length - 1].depth >= c.depth) stack.pop()
            if (!stack.length) nested.push(c)
            else stack[stack.length - 1].children.push(c)
            stack.push(c)
        }
        return nested
    }
    return roots
}

/**
 * @param {string} topicId
 * @param {{ group?: string, slug?: string, order?: string }} [opts]
 */
export async function scrapeTopicDetail(topicId, opts = {}) {
    let path
    if (opts.group) {
        // Tildes accepts /~group/{id} without the slug.
        const group = opts.group.replace(/^~/, '')
        path = opts.slug
            ? `/~${group}/${topicId}/${opts.slug}`
            : `/~${group}/${topicId}`
    } else if (opts.commentsPath) {
        path = opts.commentsPath.replace(getTildesSiteOrigin(), '')
    } else {
        // Resolve group/slug from the frontpage (and a few common groups).
        const listing = await scrapeTopicListing('', {limit: 100})
        const match = listing.topics.find((t) => t.id === topicId)
        if (!match?.comments_url) throw new Error('Topic not found')
        path = match.comments_url.replace(getTildesSiteOrigin(), '') || match.comments_url
    }

    const html = await fetchTildesHtml(path, {order: opts.order})
    const $ = cheerioLoad(html)
    const topicFull = $('article.topic-full').first()
    if (!topicFull.length) {
        throw new Error('Topic not found')
    }

    const title = topicFull.find('h1').first().text().trim()
    const author = topicFull.find('.topic-full-byline .link-user').first().text().trim()
    const created =
        topicFull.find('.topic-full-byline time').attr('datetime') ||
        topicFull.find('time.time-responsive').first().attr('datetime') ||
        new Date().toISOString()
    const votes = Number.parseInt(topicFull.find('.topic-voting-votes').first().text(), 10) || 0
    const group =
        opts.group ||
        normalizeGroupFromPath(
            topicFull.find('.topic-full-group a, .topic-group a, a.link-group').first().attr('href') ||
                $('a.link-group').first().attr('href') ||
                '',
        )
    const tags = topicFull
        .find('.topic-full-tags a')
        .map((_, a) => $(a).text().trim())
        .get()
        .filter(Boolean)

    const linkAnchor = topicFull.find('.topic-full-link a').first()
    const linkHref = linkAnchor.attr('href') || null
    const isSelf = Boolean(topicFull.find('.topic-full-text').length) || !linkHref
    const textHtml = isSelf ? topicFull.find('.topic-full-text').html() : null
    const source =
        topicFull.find('.topic-full-link').text().replace(linkAnchor.text(), '').trim() ||
        (linkHref ? safeHost(linkHref) : null)

    const comments = scrapeCommentTree($, topicId)
    const commentsUrl = `${getTildesSiteOrigin()}${path.startsWith('/') ? path : `/${path}`}`

    return {
        topic: {
            id: topicId,
            title,
            text_html: textHtml,
            url: isSelf ? null : linkHref,
            comments_url: commentsUrl,
            group,
            created_at: created,
            posted_by_user: author,
            vote_count: votes,
            comment_count: countComments(comments),
            tags,
            source_site_name: source,
        },
        comments,
    }
}

function countComments(comments) {
    let n = 0
    for (const c of comments) {
        n += 1 + countComments(c.children || [])
    }
    return n
}

function normalizeGroupFromPath(href) {
    if (!href) return ''
    const m = href.match(/~([^/?#]+)/)
    return m ? m[1].toLowerCase() : ''
}

function safeHost(url) {
    try {
        return new URL(url).hostname.replace(/^www\./, '')
    } catch {
        return ''
    }
}

/**
 * @param {string} username
 * @param {{ limit?: number, after?: string, before?: string }} [opts]
 */
export async function scrapeUser(username, opts = {}) {
    const html = await fetchTildesHtml(`/user/${encodeURIComponent(username)}`, {
        after: opts.after,
        before: opts.before,
    })
    const $ = cheerioLoad(html)
    if ($('h1.heading-main').length === 0 && !$('title').text().toLowerCase().includes(username.toLowerCase())) {
        // soft check — tildes still renders a page for unknown users sometimes
    }

    const topics = $('article.topic')
        .toArray()
        .map((el) => scrapeTopicFromListing($, el))
        .filter((t) => t.id)

    // User page mixes topics + comments; collect comment articles not nested under topics for history
    const comments = $('article.comment')
        .toArray()
        .map((el) => {
            const c = scrapeCommentArticle($, el)
            c.children = []
            return c
        })
        .filter((c) => c.id)

    const limit = opts.limit || 25
    const history = []
    // Interleave by datetime descending roughly as page order
    const items = [
        ...topics.map((t) => ({kind: 'topic', item: t, at: t.created_at})),
        ...comments.map((c) => ({kind: 'comment', item: c, at: c.created_at})),
    ]
    // Keep document order (already recent activity)
    for (const entry of items) {
        if (history.length >= limit) break
        history.push(entry.item)
    }

    return {
        user: {username},
        topics: topics.slice(0, limit),
        comments: comments.slice(0, limit),
        history,
        pagination: {
            next_link: null,
            prev_link: null,
        },
    }
}
