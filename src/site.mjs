import express from 'express';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { statusHtml } from './pages/status.mjs';
import { helpPage } from './pages/help.mjs';
import { apiOrigin, gateway } from './lib/gateway.mjs';

const client = fileURLToPath(new URL('./client/', import.meta.url));
const home = readFileSync(new URL('./pages/home.html', import.meta.url), 'utf8');
const dashboard = readFileSync(new URL('./pages/index.html', import.meta.url), 'utf8');
const admin = readFileSync(new URL('./pages/admin.html', import.meta.url), 'utf8');
const docs = helpPage('Documentation', readFileSync(new URL('./pages/docs.html', import.meta.url), 'utf8'));
const changelog = helpPage('Changelog', readFileSync(new URL('./pages/changelog.html', import.meta.url), 'utf8'));
const policy = "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'";

export function createSite(api = process.env.OVERLINE_API_ORIGIN, app = express(), configuredOrigin = process.env.OVERLINE_APP_ORIGIN) {
  const appOrigin = configuredOrigin ? apiOrigin(configuredOrigin) : null;
  const workspace = appOrigin
    ? dashboard.replace('<body>', '<body data-app-origin="' + appOrigin + '">')
    : dashboard;
  const forward = !api && process.env.VERCEL_ENV === 'preview'
    ? (_, res) => res.status(503).json({error: 'No preview API configured'})
    : gateway(apiOrigin(api), appOrigin);
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set({
      'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
      'Content-Security-Policy': policy
    });
    next();
  });
  app.get('/', (req, res) => {
    res.vary('Accept');
    return req.get('accept')?.includes('text/html') ? res.send(home) : forward(req, res);
  });
  app.get('/app', (_, res) => res.send(workspace));
  app.get('/demo', (_, res) => {
    res.set('Content-Security-Policy', policy + "; connect-src 'none'");
    res.send(dashboard.replace('<body>', '<body data-demo>').replace('Overline · Workspace', 'Overline · Interactive demo'));
  });
  app.get('/docs', (_, res) => res.send(docs));
  app.get('/changelog', (_, res) => res.send(changelog));
  app.get('/admin', (req, res) => forward(req, res, () => res.send(admin)));
  app.get('/admin/workspace/:visit', (req, res) => forward(req, res, () =>
    res.send(dashboard.replace('<body>', '<body data-visit>'))));
  app.get(/^\/status\/([a-z][a-z0-9-]{2,39})\/?$/, (req, res) => forward(req, res, async response =>
    res.send(statusHtml(await response.json(), req.params[0]))));
  app.use('/app', express.static(client, {redirect:false, index:false}));
  for (const [path, file] of Object.entries({
    '/theme.css':'styles/theme.css', '/status.css':'styles/status.css',
    '/status-history.js':'pages/status-history.js', '/overline.svg':'assets/overline.svg'
  })) app.get(path, (_, res) => res.sendFile(file, {root:client}));
  app.use((req, res) => forward(req, res));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    res.status(502).json({error:'Overline API unavailable.'});
  });
  return app;
}
