import handler, {queryGroup} from '../../../util.js'

export default handler(async function (request, response, service) {
    const limit = Number(request.query.limit ?? 25)

    return service.getNestedComments({
        ids: {
            postId: request.query.postId,
            commentId: request.query.commentId,
        },
        limit,
        sort: request.query.sort,
        group: queryGroup(request),
    })
})