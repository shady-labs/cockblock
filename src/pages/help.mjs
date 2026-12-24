export function helpPage(title, content) {
  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} · Overline</title>
  <link rel="icon" href="/overline.svg">
  <link rel="stylesheet" href="/theme.css">
  <link rel="stylesheet" href="/app/styles/app.css">
  <script src="/app/appearance.js" defer></script>
</head>
<body class="guide">
  <header>
    <a href="/" class="brand"><span class="brand-mark" aria-hidden="true"></span>Overline</a>
    <nav><a href="/docs">Documentation</a><a href="/changelog">Changelog</a></nav>
    <a href="/app" class="button primary">Open app ↗</a>
  </header>
  <main><h1 class="page-heading">${title}</h1>${content}</main>
</body>
</html>`;
}
