// Vercel only. The backend rejects unknown browser origins, so the site calls
// its own /api and this function forwards the request without the Origin header
// (the Vite proxy does the same in dev).
const TARGET = process.env.API_PROXY_TARGET || 'https://retail-api.zenxpos.com'
const FORWARD = ['accept', 'authorization', 'content-type', 'user-agent', 'x-forwarded-for']

export default {
  async fetch(request) {
    const url = new URL(request.url)
    // vercel.json sends /api/<path> here with the path in __path.
    const path = url.searchParams.get('__path')
    url.searchParams.delete('__path')
    const uploads = url.searchParams.get('__uploads')
    url.searchParams.delete('__uploads')
    const pathname = uploads ? `/uploads/${uploads}` : path ? `/api/${path}` : url.pathname

    const headers = new Headers()
    for (const name of FORWARD) {
      const value = request.headers.get(name)
      if (value) headers.set(name, value)
    }

    try {
      const response = await fetch(new URL(pathname + url.search, TARGET), {
        method: request.method,
        headers,
        body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer(),
        redirect: 'manual',
      })
      // fetch already unpacked the body, so the original encoding and length no longer apply.
      const replyHeaders = new Headers(response.headers)
      replyHeaders.delete('content-encoding')
      replyHeaders.delete('content-length')
      return new Response(response.body, { status: response.status, headers: replyHeaders })
    } catch (error) {
      console.error('API proxy failed:', error.message)
      return Response.json({ errors: 'Unable to reach the server. Please try again.' }, { status: 502 })
    }
  },
}
