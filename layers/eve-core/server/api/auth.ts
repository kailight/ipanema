export default defineEventHandler( async (event) => {
  const params = await useParams(event) as any

  event.node.res.statusCode = 200
  event.node.res.setHeader('Auth-Status', 'OK')
  event.node.res.setHeader('Auth-Server', 'localhost')
  event.node.res.setHeader('Auth-Port',   '465')
  event.node.res.setHeader('Auth-Pass',   'plain-text-pass')

  // HTTP/1.0 200 OK
  // Auth-Status: OK
  // Auth-Server: 198.51.100.1
  // Auth-Port: 143
  // Auth-Pass: plain-text-pass

  // console.info('/api/auth', params);

  // return true
  return ''

})
