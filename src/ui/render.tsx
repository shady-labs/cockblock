import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import type { ReactNode } from 'react';
import { brandName, brandTagline } from './shared/brand';
import { Brand, Loading } from './shared/components';
import type { StatusSnapshot, Theme } from './shared/contracts';
import Home from './pages/Home';
import { Documentation } from './pages/docs';
import { Changelog } from './pages/changelog';
import { Status } from './pages/Status';

type PageKind = 'home' | 'connect' | 'workspace' | 'demo' | 'admin' | 'visit';

function documentPage(title: string, body: ReactNode, options: {
  page?: PageKind; theme?: Theme; styles?: string[]; noindex?: boolean; guide?: boolean; status?: boolean; appOrigin?: string;
} = {}) {
  const theme = options.theme ?? 'graphite';
  const render = options.page === 'home' || options.status ? renderToString : renderToStaticMarkup;
  return '<!doctype html>' + render(
    <html lang="en" data-theme={theme}>
      <head>
        <meta charSet="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content={options.status ? (theme === 'graphite' ? 'dark' : 'light') : 'light dark'} />
        <title>{title}</title><link rel="icon" href="/assets/down-bad.svg" />
        {options.page === 'home' && <meta name="description" content={brandTagline} />}
        {options.page === 'home' && <link rel="license" href="/assets/geist-mono-LICENSE.txt" />}
        {options.noindex && <meta name="robots" content="noindex,nofollow" />}
        {options.status && <noscript><meta httpEquiv="refresh" content="60" /></noscript>}
        <link rel="stylesheet" href="/assets/theme.css" />
        {(options.styles ?? []).map(style => <link key={style} rel="stylesheet" href={'/assets/' + style + '.css'} />)}
        {!options.status && <script src="/assets/theme-init.js" />}
        {options.status && <script type="module" src="/assets/status-history.js" />}
        {options.guide && <script type="module" src="/assets/guide.js" />}
        {options.page && <script type="module" src="/assets/main.js" />}
      </head>
      <body data-app-origin={options.appOrigin} data-surface={options.status ? 'status' : options.guide ? 'guide' : options.page} className={options.guide ? 'guide' : options.page === 'admin' ? 'god' : undefined} data-demo={options.page === 'demo' ? '' : undefined}>
        {body}
      </body>
    </html>,
  );
}

export function homeHtml(radar?: string) {
  return documentPage(radar ? 'down bad radar · live availability' : brandName + ' · Uptime monitoring, server health and status pages',
    <div id="overline-root" data-page="home" data-radar={radar}><Home radar={radar} /></div>,
    { page: 'home', styles: ['app', 'home'] });
}

export function appHtml(page: Exclude<PageKind, 'home'>, appOrigin?: string) {
  const title = page === 'connect' ? 'Connect machine' : page === 'admin' ? 'God Mode' : page === 'demo' ? 'Interactive demo' : 'Workspace';
  return documentPage(title + ' · ' + brandName, <div id="overline-root" data-page={page}><Loading /></div>,
    { page, appOrigin, styles: ['app', 'workspace'], noindex: true });
}

export function helpHtml(page: 'docs' | 'changelog') {
  const title = page === 'docs' ? 'Documentation' : 'Changelog';
  return documentPage(title + ' · ' + brandName, <>
    <header><Brand /><nav><a href="/docs">Documentation</a><a href="/changelog">Changelog</a></nav>
      <a className="button primary" href="/app">Open app ↗</a></header>
    <main><h1 className="page-heading">{title}</h1>{page === 'docs' ? <>
      <nav className="start-guide" aria-label="Quick start">
        <a href="#monitors">Monitor a website →</a><a href="#servers">Connect a machine →</a><a href="#status">Publish service status →</a>
      </nav>
      <details><summary>Developer formats</summary><nav aria-label="AI documentation"><a href="/docs.md">View Markdown</a><a href="/llms.txt">Index</a><a href="/openapi.json">OpenAPI</a>
      <button type="button" className="button secondary compact" data-copy-guide="">Copy for AI</button><span role="status" /></nav></details>
      <article><Documentation /></article></> : <Changelog />}</main>
  </>, { guide: true, styles: ['app'] });
}

export function statusHtml(page: StatusSnapshot, slug: string) {
  return documentPage(page.title + ' · Service status', <div id="status-root" data-snapshot={JSON.stringify(page)} data-slug={slug}><Status page={page} slug={slug} /></div>,
    { theme: page.theme === 'graphite' ? 'graphite' : 'light', styles: ['status'], status: true });
}
