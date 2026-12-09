import handler from './util.js'

export default handler(async function (request, response, service) {
    return service.search({
        query: request.query.q || '',
        limit: Number(request.query.limit ?? 25),
        page: request.query.after,
        sort: request.query.sort,
        secondarySort: request.query.t,
        group: request.query.group ?? request.query.subreddit,
        searchType: request.query.type,
    })
})