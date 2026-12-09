import {Unimplemented} from 'everything-sdk'
import TildesService from '../lib/index.js'

/**
 * @param {function(import("@vercel/node").VercelRequest, import("@vercel/node").VercelResponse, import('../lib/service.js').default): Promise<any>} handlerFn
 */
export default function handler(handlerFn) {
    return async function (request, response) {
        try {
            const service = new TildesService().init()
            const result = await handlerFn(request, response, service)

            if (result instanceof Unimplemented) {
                response.status(result.status)
            }

            response.json(result)
        } catch (error) {
            const message = error?.message || String(error)
            const notFound = /not found/i.test(message)
            response.status(notFound ? 404 : 502).json({
                error: true,
                message,
            })
        }
    }
}

/** @param {import("@vercel/node").VercelRequest} request */
export function queryGroup(request) {
    return request.query.group ?? request.query.subreddit
}