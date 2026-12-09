/**
 * HTTP client for the Tildes /api/beta JSON API.
 */

export function getTildesApiBase() {
    const base = process.env.TILDES_API_BASE || 'https://tildes.z.gripe'
    return base.replace(/\/$/, '')
}

/** @returns {string} */
export function getServicePublicOrigin() {
    if (process.env.EVERYTHING_SERVICE_ORIGIN) {
        return process.env.EVERYTHING_SERVICE_ORIGIN.replace(/\/$/, '')
    }
    if (process.env.VERCEL_URL) {
        return `https://${process.env.VERCEL_URL}`
    }
    return 'https://tildes.z.gripe'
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
 * @param {string} apiPath path beginning with /api/beta/...
 * @param {Record<string, string | number | undefined | null>} [searchParams]
 */
export async function tildesBetaFetch(apiPath, searchParams = {}) {
    const base = getTildesApiBase()
    const url = new URL(apiPath.startsWith('/') ? apiPath : `/${apiPath}`, `${base}/`)

    for (const [key, value] of Object.entries(searchParams)) {
        if (value !== undefined && value !== null && value !== '') {
            url.searchParams.set(key, String(value))
        }
    }

    /** @type {Record<string, string>} */
    const headers = {
        accept: 'application/json',
        'user-agent': 'tildes-for-everything:0.0.1',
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

/**
 * @param {string | null | undefined} link
 * @param {string} param
 * @returns {string | null}
 */
export function extractQueryParam(link, param) {
    if (!link) return null
    try {
        const url = link.startsWith('http') ? new URL(link) : new URL(link, `${getTildesApiBase()}/`)
        return url.searchParams.get(param)
    } catch {
        return null
    }
}