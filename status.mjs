
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = value => String(value ?? '').replace(/[&<>"']/g, character => entities[character]);
const labels = {
  operational: 'Operational', degraded: 'Degraded', down: 'Unavailable', maintenance: 'Under maintenance',
  paused: 'Paused', pending: 'Awaiting checks', investigating: 'Investigating',
  identified: 'Identified', monitoring: 'Monitoring', resolved: 'Resolved'
};

function summary({ components, incidents }) {
  const reports = incidents.filter(item => item.state !== 'resolved');
  if (components.some(item => item.state === 'down') || reports.some(item => item.impact === 'major')) {
    return ['down', 'Service disruption'];
  }
  if (components.some(item => item.state === 'degraded') || reports.some(item => item.impact === 'minor')) {
    return ['degraded', 'Some services are degraded'];
  }
  if (components.some(item => item.state === 'maintenance') || reports.some(item => item.impact === 'maintenance')) {
    return ['maintenance', 'Maintenance in progress'];
  }
  if (components.some(item => item.state === 'pending')) return ['pending', 'Waiting for service checks'];
  if (components.some(item => item.state === 'operational')) return ['operational', 'All services operational'];
  return ['pending', 'Service status unavailable'];
}

function timestamp(value) {
  return new Date(value).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
}

export function statusHtml(page, slug) {
  const theme = page.theme === 'graphite' ? 'graphite' : 'light';
  const scheme = theme === 'light' ? 'light' : 'dark';
  const [tone, headline] = summary(page);
  const componentNames = new Map(page.components.map(item => [item.id, item.name]));
  const components = page.components.map(item => {
    const uptime = item.uptime == null ? 'No check history' :
      esc(item.uptime === 100 ? '100%' : item.uptime.toFixed(2) + '%') + ' uptime over the last 90 days';
    const meter = item.uptime == null ? '' :
      '<meter class="uptime-meter" min="0" max="100" value="' +
      esc(item.uptime) + '" aria-label="90-day uptime"></meter>';
    return '<li class="component"><div><strong>' + esc(item.name) + '</strong>' +
      (item.source === 'manual' ? '' : '<small>' + uptime + '</small>' + meter) +
      '</div><span class="pill ' + esc(item.state) + '">' + esc(labels[item.state] ?? item.state) + '</span></li>';
  }).join('');
  const incidents = page.incidents.map(item => {
    const component = componentNames.get(item.componentId);
    return '<article class="incident"><h3>' + esc(item.title) + '</h3>' +
      (component ? '<p class="affected">Affected component · ' + esc(component) + '</p>' : '') + '<ol>' +
      item.updates.map(update =>
        '<li><div class="update"><strong>' + esc(labels[update.state]) + '</strong> <time datetime="' +
        new Date(update.time).toISOString() + '">' + timestamp(update.time) + '</time></div><p>' + esc(update.message) + '</p></li>'
      ).join('') + '</ol></article>';
  }).join('');
  return '<!doctype html><html lang="en" data-theme="' + theme + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<meta name="color-scheme" content="' + scheme + '"><meta http-equiv="refresh" content="60"><title>' + esc(page.title) + ' · Service status</title>' +
    '<link rel="stylesheet" href="/theme.css"><link rel="stylesheet" href="/status.css"></head><body><main>' +
    '<header><h1 class="page-heading">' + esc(page.title) + '</h1>' + (page.description ? '<p>' + esc(page.description) + '</p>' : '') + '</header>' +
    '<div class="summary ' + tone + '"><span aria-hidden="true"></span>' + headline + '</div>' +
    '<section><h2 class="card-title">Services</h2>' + (components ? '<ul>' + components + '</ul>' : '<p>No services published.</p>') + '</section>' +
    '<section><h2 class="card-title">Incident history</h2>' + (incidents || '<p>No incidents reported.</p>') + '</section>' +
    '<footer><span>Powered by Overline</span><a href="/status/' + esc(slug) + '/data">Status API</a></footer>' +
    '</main></body></html>';
}
