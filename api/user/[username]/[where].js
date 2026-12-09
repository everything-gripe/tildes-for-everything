import handler from '../../util.js'

export default handler(async function (request, response, service) {
    const limit = Number(request.query.limit ?? 25)
    return service.getUserDetails({
        limit,
        page: request.query.after,
        before: request.query.before,
        sort: request.query.sort,
        secondarySort: request.query.t,
        userDetail: request.query.where,
        username: request.query.username,
    })
})