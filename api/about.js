import handler, {queryGroup} from './util.js'

export default handler(async function (request, response, service) {
    return service.getGroup({group: queryGroup(request)})
})