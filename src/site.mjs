import { guides } from './lib/guides.mjs';
import {readFileSync} from 'node:fs';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { appHtml, helpHtml, homeHtml, statusHtml } from '../dist/render.mjs';
import { apiOrigin, gateway } from './lib/gateway.mjs';

const assets = fileURLToPath(new URL('../public/assets/', import.meta.url));
const machineInstallers = [
  ['/enroll.sh',readFileSync(new URL('./enroll/machine.sh', import.meta.url),'utf8')],
  ['/enroll.ps1',readFileSync(new URL('./enroll/machine.ps1', import.meta.url),'utf8')],
];
const home = homeHtml();
const docs = helpHtml('docs');
const machineGuides = guides(docs);
const changelog = helpHtml('changelog');
const demo = appHtml('demo');
const admin = appHtml('admin');
const visit = appHtml('visit');
const policy = "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'";

export function createSite(api = process.env.OVERLINE_API_ORIGIN, app = express(), configuredOrigin = process.env.OVERLINE_APP_ORIGIN) {
  const appOrigin = configuredOrigin ? apiOrigin(configuredOrigin) : null;
  const workspace = appHtml('workspace', appOrigin ?? undefined);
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
  app.get(/^\/radar(?:\/[a-z0-9-]{1,40})?\/?$/, (req, res) => res.send(homeHtml(req.path.replace(/\/$/, ''))));
  app.get('/app', (_, res) => res.send(workspace));
  app.get('/connect', (_, res) => {
    res.set('Content-Security-Policy', policy + "; connect-src 'self' http://127.0.0.1:*/connect/");
    res.send(appHtml('connect', appOrigin ?? undefined));
  });
  app.get('/demo', (_, res) => {
    res.set('Content-Security-Policy', policy + "; connect-src 'none'");
    res.send(demo);
  });
  for (const [path, content] of machineInstallers) {
    app.get(path, (_,res) => res.type('text/plain').send(content));
  }
  for (const [path, content] of machineGuides) {
    app.get(path, (_, res) => res.type(path.endsWith('.md') ? 'text/markdown' : 'text/plain').send(content));
  }
  app.get('/skills', (_, res) => res.redirect('/docs#skills'));
  app.get('/docs', (_, res) => res.send(docs));
  app.get('/changelog', (_, res) => res.send(changelog));
  app.get('/admin', (req, res) => forward(req, res, () => res.send(admin)));
  app.get('/admin/workspace/:visit', (req, res) => forward(req, res, () => res.send(visit)));
  app.get(/^\/status\/([a-z][a-z0-9-]{2,39})\/?$/, (req, res) => forward(req, res, async response =>
    res.send(statusHtml(await response.json(), req.params[0]))));
  app.use('/assets', express.static(assets, {
    redirect: false, index: false,
    setHeaders(res, path) {
      if (/[-/][A-Z0-9]{8}\./.test(path) || /\/chunks\//.test(path)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    },
  }));
  app.get('/overline.svg', (_, res) => res.sendFile('down-bad.svg', { root: assets }));
  app.use((req, res) => forward(req, res));
  app.use((error, req, res, next) => {
    if (res.destroyed) return;
    if (res.headersSent) return next(error);
    res.status(502).json({error:'down bad API unavailable.'});
  });
  return app;
}
