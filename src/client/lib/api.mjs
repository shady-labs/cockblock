const demo = document.body.hasAttribute('data-demo')
  ? (await import('../pages/demo.mjs')).createDemo(new URLSearchParams(location.search).has('outage'))
  : null;

const visit = document.body.hasAttribute('data-visit') ? location.pathname.replace(/\/$/, '') : '';
const adminLogin = !demo && !visit && new URLSearchParams(location.search).has('admin-login');
async function request(path, method = 'GET', payload) {
  if (demo) return demo.request(path, method, payload);
  const response = await fetch(path, {
    method, credentials: 'same-origin', cache: 'no-store',
    headers: payload === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: payload === undefined ? undefined : JSON.stringify(payload)
  });
  if (visit && [401,403].includes(response.status) && response.headers.get('x-visit-ended')) {
    location.replace('/admin');
    throw new Error('Admin visit ended.');
  }
  const body = response.status !== 204 && response.headers.get('content-type')?.includes('json') ? await response.json() : null;
  if (!response.ok) throw Object.assign(new Error(body?.error || 'The request could not be completed.'), { status: response.status });
  return body;
}

const api = (path, method, data) => request((visit ? visit + '/api' : '/app/api') + path, method, data);
const auth = (path, method, data) => request('/app/auth' + path, method, data);

export { adminLogin, api, auth, demo, request, visit };
