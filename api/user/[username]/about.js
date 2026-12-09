import handler from '../../util.js'

export default handler(async function (request, response, service) {
    return service.getUser({username: request.query.username})
})