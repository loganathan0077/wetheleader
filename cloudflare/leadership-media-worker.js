export default {
  async fetch(request, env) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    const url = new URL(request.url);
    const key = decodeURIComponent(url.pathname.replace(/^\/+/, ''));

    // Strictly allow ONLY public leadership/ and activities/ prefixes; block complaints/ and everything else
    if (
      !key ||
      (!key.startsWith('leadership/') && !key.startsWith('activities/')) ||
      key.includes('..')
    ) {
      return new Response('Forbidden', { status: 403 });
    }

    const object = await env.WTL_UPLOADS.get(key);
    if (!object) {
      return new Response('Not Found', { status: 404 });
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set('etag', object.httpEtag);
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    headers.set('Access-Control-Allow-Origin', '*');

    return new Response(request.method === 'HEAD' ? null : object.body, {
      status: 200,
      headers,
    });
  },
};
