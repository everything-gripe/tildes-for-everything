import handler from '../../util.js'

export default handler(async function (request, response, service) {
    return service.getGroup({group: request.query.subreddit})
})