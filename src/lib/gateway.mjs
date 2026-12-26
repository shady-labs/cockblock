import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

export function apiOrigin(value) {
  if (!value && process.env.VERCEL) throw new Error('Set OVERLINE_API_ORIGIN');
  const url = new URL(value || 'http://127.0.0.1:4388');
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (!(url.protocol === 'https:' || (local && url.protocol === 'http:')) ||
      url.pathname !== '/' || url.username || url.password || url.search || url.hash) {
    throw new Error('Expected a credential-free API origin');
  }
  return url.origin;
}

// Preserve browser origin, cookies and payload. Never forward arbitrary destinations
// or follow redirects with a user's credentials.
export function gateway(origin, appOrigin) {
  return async function forward(req, res, render) {
    const path = req.originalUrl;
    const target = new URL(origin + path);
    const installer = req.method === 'HEAD' && /^\/cli\/install\.(?:ps1|sh)$/.test(path);
    if (installer) {
      const result = await fetch(target, {method:'HEAD',redirect:'error',signal:AbortSignal.timeout(5000)});
      return res.status(result.status === 200 ? 200 : 503).end();
    }
    if (target.origin !== origin || target.pathname !== path.split('?')[0] ||
        !/^\/(?:$|health$|mcp$|openapi\.json$|install\.sh$|v1\/|heartbeat\/|status\/|admin(?:\/|$)|app\/(?:auth|api)\/)/.test(target.pathname)) {
      return res.sendStatus(404);
    }
    const headers = new Headers();
    for (const key of ['accept', 'origin', 'content-type', 'authorization','mcp-protocol-version']) {
      if (req.headers[key]) headers.set(key, req.headers[key]);
    }
    if (target.pathname === '/v1/agent/report' && req.method === 'POST' && req.headers['downbad-agent']) {
      headers.set('downbad-agent', req.headers['downbad-agent']);
    }
    if ((target.pathname.startsWith('/app/api/') || target.pathname.startsWith('/v1/') ||
        target.pathname === '/mcp') && req.headers['x-downbad-workspace'] !== undefined) {
      headers.set('x-downbad-workspace', req.headers['x-downbad-workspace']);
    }
    const cookies = (req.headers.cookie || '').split(/;\s*/).filter(pair =>
      /^(?:__Host-)?overline-(session|challenge)=/.test(pair));
    if (cookies.length && target.pathname !== '/mcp' && !target.pathname.startsWith('/v1/')) headers.set('cookie', cookies.join('; '));
    const hasBody = !['GET','HEAD'].includes(req.method);
    // Radar requests are disposable when a visitor leaves mid-poll.
    const radar = target.pathname === '/v1/radar' && req.method === 'GET';
    const controller = new AbortController();
    if (radar) res.once('close', () => {
      if (!res.writableEnded) controller.abort();
    });
    const response = await fetch(target, {
      headers, method: req.method, redirect: 'manual', signal: radar ? AbortSignal.any([controller.signal, AbortSignal.timeout(8500)]) : AbortSignal.timeout(55000),
      ...(hasBody ? {body:req, duplex:'half'} : {})
    });
    // A tab may have left before the API sent headers. Do not attach a
    // Node readable to a closed response. Its later timeout could go unhandled.
    if (res.destroyed || res.writableEnded) {
      await response.body?.cancel();
      return;
    }
    if (render && response.ok) return render(response);
    res.status(response.status);
    for (const key of ['content-type','location','www-authenticate','x-visit-ended','retry-after','x-downbad-correlation']) {
      if (response.headers.has(key)) res.set(key, response.headers.get(key));
    }
    if (appOrigin && response.status === 302 && response.headers.get('location') === '/app?admin-login') {
      res.set('Location', appOrigin + '/app?admin-login');
    }
    for (const cookie of response.headers.getSetCookie()) res.append('Set-Cookie', cookie);
    if (!response.body) return res.end();
    // The capped public snapshot is small. Finish reading it before sending
    // headers so a timeout never streams partial JSON or leaves an orphan pipe.
    if (radar) return res.end(Buffer.from(await response.arrayBuffer()));
    await pipeline(Readable.fromWeb(response.body), res);
  };
}
