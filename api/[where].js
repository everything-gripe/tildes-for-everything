import handler, {queryGroup} from './util.js'

export default handler(async function (request, response, service) {
    const limit = Number(request.query.limit ?? 25)
    return service.getPosts({
        limit,
        page: request.query.after,
        before: request.query.before,
        sort: request.query.where,
        secondarySort: request.query.t,
        group: queryGroup(request),
    })
})