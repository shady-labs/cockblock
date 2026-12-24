import { traceSvg } from './trace.mjs';

const demo = document.body.hasAttribute('data-demo')
  ? (await import('./demo.mjs')).createDemo(new URLSearchParams(location.search).has('outage'))
  : null;

const visit = document.body.hasAttribute('data-visit') ? location.pathname.replace(/\/$/, '') : '';
const adminLogin = !demo && !visit && new URLSearchParams(location.search).has('admin-login');
const byId = id => document.getElementById(id);
const view = byId('view');
const dialog = byId('dialog');
const dialogBody = byId('dialog-body');
const workspaceActions = byId('workspace-actions');
const themeButtons = document.querySelectorAll('[data-theme-toggle]');
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  for (const button of themeButtons) {
    button.textContent = theme === 'light' ? 'Use graphite theme' : 'Use light theme';
  }
}

applyTheme(document.documentElement.dataset.theme);
for (const button of themeButtons) {
  button.addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'light' ? 'graphite' : 'light';
    applyTheme(theme);
    if (workspaceActions.open) {
      workspaceActions.open = false;
      workspaceActions.querySelector('summary').focus();
    }
    try {
      localStorage.setItem('overline.theme', theme);
    } catch {
      // The current page can still switch themes when storage is disabled.
    }
  });
}

const views = { monitors: 'Monitors', infrastructure: 'Infrastructure', alerts: 'Alerts', status: 'Status Pages' };
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const componentStates = { operational: 'Operational', degraded: 'Degraded', down: 'Down', maintenance: 'Under maintenance' };
const incidentStates = { investigating: 'Investigating', identified: 'Identified', monitoring: 'Monitoring', resolved: 'Resolved' };
const impactNames = { minor: 'Minor', major: 'Major', maintenance: 'Maintenance' };
const stateNames = { ...componentStates, ...incidentStates, pending: 'Pending', paused: 'Paused', delivered: 'Delivered', queued: 'Queued', failed: 'Failed' };
const typeNames = { http: 'HTTP', tcp: 'TCP', heartbeat: 'Heartbeat' };
const eventNames = { both: 'Outage and recovery', down: 'Outage', recovery: 'Recovery', test: 'Test', infrastructure: 'Infrastructure', infrastructure_recovery: 'All clear' };
const historyLimit = 20;
const checkStates = { operational: 'Operational', degraded: 'Degraded', down: 'Failed', pending: 'Pending' };
let selectedServer;
const items = { servers: [], monitors: [], hooks: [], deliveries: [], page: null, components: [], publishedMonitors: [], incidents: [] };
let account;
let activeView = 'monitors';
let refreshNumber = 0;
let toastTimer;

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
const pill = (state, label = stateNames[state] ?? state) => '<span class="pill ' + escape(Object.hasOwn(stateNames, state) ? state : 'pending') + '">' + escape(label) + '</span>';
const metric = value => '<span class="metric">' + escape(value) + '</span>';
const time = value => value ? new Date(value).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Waiting for check';
const interval = seconds => seconds % 60 === 0 ? (seconds / 60) + ' min' : seconds + ' sec';

function button(action, label, style = 'secondary', id = '') {
  return '<button class="button ' + style + '" type="button" data-action="' + escape(action) + '"' +
    (id ? ' data-id="' + escape(id) + '"' : '') + '>' + escape(label) + '</button>';
}
const option = (value, label, current) =>
  '<option value="' + escape(value) + '"' + (current === value ? ' selected' : '') + '>' + escape(label) + '</option>';

function toast(message, error = false) {
  clearTimeout(toastTimer);
  const node = byId('toast');
  node.textContent = message;
  node.classList.toggle('error', error);
  node.hidden = false;
  toastTimer = setTimeout(() => { node.hidden = true; }, 5000);
}

function showAuth() {
  palette.close();
  account = null;
  refreshNumber++;
  if (dialog.open) dialog.close();
  workspaceActions.open = false;
  byId('auth').hidden = false;
  byId('dashboard').hidden = true;
  byId('loading').hidden = true;
}

function selectAuth(tab) {
  byId('signup').hidden = tab !== 'create';
  byId('signin').hidden = tab !== 'login';
  byId('auth-error').hidden = true;
  for (const control of document.querySelectorAll('[data-auth-tab]')) {
    const selected = control.dataset.authTab === tab;
    control.classList.toggle('active', selected);
    control.setAttribute('aria-pressed', String(selected));
  }
}

function passkeyError(error) {
  if (error.name === 'NotAllowedError') return 'The passkey prompt was closed or timed out. Try again.';
  if (error.name === 'InvalidStateError') return 'This device already has a passkey for this account. Try signing in.';
  return error.message;
}

async function authenticate(form, action) {
  const submit = form.querySelector('[type=submit]');
  const errorBox = byId('auth-error');
  submit.disabled = true;
  errorBox.hidden = true;
  try {
    const credentialType = window.PublicKeyCredential;
    if (!credentialType?.parseCreationOptionsFromJSON || !credentialType?.parseRequestOptionsFromJSON || !navigator.credentials) {
      throw new Error('Open Overline in a current browser that supports passkeys.');
    }
    const data = action === 'register' ? Object.fromEntries(new FormData(form)) : {};
    const options = await auth('/' + action + '/options', 'POST', data);
    const credential = action === 'register'
      ? await navigator.credentials.create({ publicKey: credentialType.parseCreationOptionsFromJSON(options) })
      : await navigator.credentials.get({ publicKey: credentialType.parseRequestOptionsFromJSON(options) });
    if (!credential) throw new Error('A passkey was not selected. Try again.');
    await auth('/' + action + '/verify', 'POST', credential.toJSON());
    if (adminLogin) return location.replace('/admin');
    await init();
  } catch (error) {
    errorBox.textContent = passkeyError(error);
    errorBox.hidden = false;
  } finally {
    submit.disabled = false;
  }
}

function title(heading, description, actions = '') {
  return '<div class="page-title"><div><h1 class="page-heading">' + escape(heading) + '</h1><p>' + escape(description) + '</p></div>' + actions + '</div>';
}

function icon(name) {
  return '<svg class="glyph" aria-hidden="true"><use href="#icon-' + name + '"/></svg>';
}

function empty(heading, description, action) {
  return '<section class="card empty"><div class="empty-icon">' + icon(activeView) + '</div><h2>' + escape(heading) + '</h2><p>' + escape(description) + '</p>' + (action ?? '') + '</section>';
}

function statistics(entries) {
  return '<div class="stats">' + entries.map(([label, value, tone]) =>
    '<section class="stat"' + (tone ? ' data-tone="' + tone + '"' : '') + '><span>' +
    escape(label) + '</span><strong>' + escape(value) + '</strong></section>').join('') + '</div>';
}

function table(titleText, columns, rows, action = '') {
  const body = rows.map(cells => '<tr role="row">' + cells.map((cell, index) =>
    '<td role="cell"' + (columns[index] === 'Actions' ? ' class="action-col"' : '') +
    '><span class="cell-label" aria-hidden="true">' + escape(columns[index]) + '</span><div class="cell-value">' + cell + '</div></td>'
  ).join('') + '</tr>').join('');
  return '<section class="card"><div class="table-header"><h2 class="card-title">' + escape(titleText) + '</h2>' +
    action + '</div><div class="table-wrap"><table class="data-table" role="table" aria-label="' + escape(titleText) + '"><thead role="rowgroup"><tr role="row">' +
    columns.map(column => '<th role="columnheader" scope="col"' + (column === 'Actions' ? ' class="action-col"' : '') +
      '>' + escape(column) + '</th>').join('') +
    '</tr></thead><tbody role="rowgroup">' + body + '</tbody></table></div></section>';
}

function checkStrip(checks, index) {
  if (!checks.length) {
    return '<div class="check-strip empty-strip"><span>Awaiting first check</span></div>';
  }
  const summary = Object.entries(checkStates).map(([state, label]) =>
    checks.filter(check => check.state === state).length + ' ' + label.toLowerCase()
  ).join(', ');
  const blanks = '<i data-check="empty"></i>'.repeat(Math.max(0, historyLimit - checks.length));
  const ordered = checks.slice().reverse();
  const levels = { operational: 10, degraded: 26, down: 44 };
  const points = Array(historyLimit - checks.length).fill(null).concat(ordered.map(check => levels[check.state] ?? null));
  const targets = ordered.map(check => {
    const state = Object.hasOwn(checkStates, check.state) ? check.state : 'pending';
    const latency = check.latency == null ? '' : ' · ' + check.latency + ' ms';
    return '<i data-check="' + state + '" title="' + escape(time(check.time) + ' · ' + checkStates[state] + latency) + '"></i>';
  }).join('');
  return '<div class="check-strip" role="img" aria-label="' +
    escape(checks.length + ' recent checks. ' + summary + '. Newest on the right.') + '">' + traceSvg(points, index) + blanks + targets + '</div>';
}

function monitorsView() {
  const add = button('new-monitor', 'New monitor', 'primary');
  const monitors = items.monitors;
  const heading = title('Monitors', 'Check results for endpoints and scheduled jobs.', monitors.length ? add : '');
  if (!monitors.length) return heading + empty('Add your first monitor', 'Check a website or TCP port, or send heartbeats from a scheduled job. Results will appear here.', add);
  const attention = monitors.filter(item => ['down', 'degraded'].includes(item.status)).length;
  const summary = statistics([
    ['Configured monitors', monitors.length], ['Operational', monitors.filter(item => item.status === 'operational').length, 'good'],
    ['Needs attention', attention, attention ? 'attention' : null],
    ['On status page', monitors.filter(item => item.published).length]
  ]);
  const rows = monitors.map((m, index) => [
    '<strong>' + escape(m.name) + '</strong><small>' + metric(m.target ?? 'Scheduled job') + '</small>' +
      '<span class="monitor-tags">' + metric(typeNames[m.type]) + (m.published ? 'On status page' : 'Private') + '</span>',
    checkStrip(m.recentChecks ?? [], index),
    pill(m.status),
    metric(interval(m.intervalSeconds)) + '<small>' + metric(time(m.checkedAt)) + '</small>',
    button('monitor-details', 'Details', 'quiet compact', m.id) + button('edit-monitor', 'Edit', 'secondary compact', m.id)
  ]);
  const legend = '<div class="check-legend">' +
    Object.entries(checkStates).map(([state, label]) => '<span><i data-check="' + state + '"></i>' + label + '</span>').join('') +
    '</div>';
  return heading + summary + table('Check activity', ['Monitor', 'Recent checks', 'Status', 'Schedule', 'Actions'], rows, legend);
}

const serverLabels = {
  pending: ['pending', 'Waiting'], online: ['operational', 'Online'],
  attention: ['degraded', 'Needs attention'], warning: ['degraded', 'High usage'], offline: ['down', 'Offline']
};

function capacity(bytes) {
  const unit = bytes >= 2 ** 30 ? 'GiB' : 'MiB';
  return Number((bytes / (unit === 'GiB' ? 2 ** 30 : 2 ** 20)).toFixed(1)) + ' ' + unit;
}

function throughput(bytes) {
  return bytes >= 1_000_000 ? (bytes / 1_000_000).toFixed(2) + ' MB/s' : Math.round(bytes / 1000) + ' kB/s';
}

function resourceChart(id, name, samples, read, format, detail) {
  const values = samples.map(read);
  const max = id === 'network' ? Math.max(1, ...values) : 100;
  const points = [];
  const targets = [];
  samples.forEach((sample, index) => {
    if (index && sample.time - samples[index - 1].time > 90_000) {
      points.push(null);
      targets.push('<i></i>');
    }
    points.push(48 - 42 * values[index] / max);
    targets.push('<i title="' + escape(time(sample.time) + ' · ' + format(values[index])) + '"></i>');
  });
  const padding = Math.max(0, 60 - points.length);
  const graph = traceSvg(Array(padding).fill(null).concat(points), id, false);
  return '<section class="card resource ' + id + '"><h3>' + name + '</h3><strong>' +
    format(values.at(-1)) + '</strong><p>' + detail + '</p><div class="resource-chart" aria-hidden="true">' +
    graph + '<i></i>'.repeat(padding) + targets.join('') + '</div></section>';
}

function servicePanels(samples, offline) {
  const sample = samples.at(-1);
  const services = sample.services;
  if (!services) return '<p class="report-time"><a class="link-inline" href="/docs#private" target="_blank" rel="noopener">Upgrade the agent for Docker and private checks ↗</a></p>';
  const { checks, containers, docker, config } = services;
  const stale = ['stale', 'invalid'].includes(docker);
  const panel = (heading, list, hint, rows) =>
    '<section class="card service-panel"><div class="table-header"><h3 class="card-title">' + heading + '</h3>' +
    metric(offline ? 'Last known' : list.length) + '</div>' +
    (hint ? '<p class="hint">' + hint + '</p>' : '') + rows.join('') + '</section>';
  const activity = (check, index) => {
    const recent = samples.slice(-historyLimit).map(sample => {
      const result = sample.services?.checks.find(c => c.name === check.name && c.type === check.type);
      return { time: sample.time, state: !result ? 'pending' : result.up ? 'operational' : 'down', latency: result?.latency };
    });
    return checkStrip(recent.reverse(), 'private-' + index);
  };
  const row = (name, detail, tone, state, trace = '') => '<div class="service-item"><div><strong>' + escape(name) +
    '</strong>' + metric(detail) + '</div>' + trace + pill(offline ? 'pending' : tone, state) + '</div>';
  const guide = '<a class="link-inline" href="/docs#private" target="_blank" rel="noopener">Setup guide ↗</a>';
  const dockerHint = stale ? 'Snapshot unavailable. Check cron on the host.' :
    docker === 'limited' ? 'Showing the first 50 containers.' :
    docker === 'off' ? 'Docker monitoring is off. ' + guide : containers.length ? '' : 'No containers found.';
  const checkHint = config !== 'ok' ? 'Check the local configuration. ' + guide : checks.length ? '' : 'Add a local HTTP or TCP check. ' + guide;
  return '<div class="service-panels">' +
    panel('Docker', containers, dockerHint, containers.map(c => {
      const health = c.health === 'none' ? c.state : c.health;
      const status = c.state !== 'running' ? c.state : health;
      return row(c.name, c.health === 'none' ? 'No health check' : c.state,
        stale ? 'pending' : ['healthy', 'running'].includes(status) ? 'operational' :
        ['unhealthy', 'dead', 'exited', 'restarting'].includes(status) ? 'down' : 'pending',
        status[0].toUpperCase() + status.slice(1));
    })) +
    panel('Private checks', checks, checkHint, checks.map((c, i) => row(c.name,
      [c.type.toUpperCase(), c.code || null, c.latency + ' ms'].filter(Boolean).join(' · '),
      c.up ? 'operational' : 'down', c.up ? 'Up' : 'Down', activity(c, i)))) +
    '</div>';
}

function installOptions(data) {
  const lines = data.get('checks').trim().split(/\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length > 8) throw new Error('Use up to eight checks.');
  const names = new Set();
  for (const line of lines) {
    const [name, target, extra] = line.split(/\s+/);
    if (!/^[a-zA-Z0-9_.-]{1,48}$/.test(name) || names.has(name) || extra || !target || target.length > 512 ||
        !/^[\x20-\x7E]+$/.test(line)) throw new Error('Use a unique short name and one URL per line.');
    names.add(name);
    let url;
    try { url = new URL(target); } catch { throw new Error('Enter a valid HTTP, HTTPS or TCP URL.'); }
    const local = /^(localhost|127\..+|10\..+|192\.168\..+|172\.(1[6-9]|2\d|3[01])\..+|\[::1\]|\[f[cd][0-9a-f]{2}:.+\])$/;
    if (!/^(https?|tcp):\/\//.test(target) || !local.test(url.hostname) ||
        (!url.hostname.startsWith('[') && url.hostname !== 'localhost' && !/^\d+\.\d+\.\d+\.\d+$/.test(url.hostname)) ||
        /[@?#\\]/.test(target) || url.port === '0' || (url.protocol === 'tcp:' && (!url.port || url.pathname))) {
      throw new Error('Use localhost or a private IP, without credentials, queries or fragments. TCP needs a port.');
    }
  }
  return (data.has('docker') ? ' OVERLINE_DOCKER=1' : '') +
    (lines.length ? " OVERLINE_CHECKS='" + btoa(lines.join('\n')) + "'" : '');
}


function serverDetails(server) {
  const samples = server.history;
  const last = samples.at(-1);
  const header = '<div class="server-heading"><h2>' + escape(server.name) + '</h2>' + pill(...serverLabels[server.state]) +
    button('infra-alert','Set up alerts','secondary compact') + '</div>';
  const remove = button('remove-server', 'Remove server', 'quiet compact', server.id);
  if (!last) return header + '<p class="hint">Waiting for the Linux agent to send its first report.</p>' + remove;
  const hours = Math.floor(last.uptime / 3600);
  const uptime = hours >= 24 ? Math.floor(hours / 24) + 'd ' + hours % 24 + 'h' :
    hours + 'h ' + Math.floor(last.uptime / 60) % 60 + 'm';
  const percent = value => Math.floor(value) + '%';
  const used = key => sample => 100 * sample[key + 'Used'] / sample[key];
  const usage = key => capacity(last[key + 'Used']) + ' of ' + capacity(last[key]);
  const offline = server.state === 'offline';
  const high = ['cpu', 'memory', 'disk'].filter(key => (key === 'cpu' ? last.cpu : used(key)(last)) >= 90);
  return header + '<div class="server-meta">' + metric('Linux ' + last.kernel + ' · ' + last.arch) +
    metric('Uptime ' + uptime) + '</div><p class="report-time">' +
    (offline ? 'Offline · Last known metrics' : 'Last report') + ' · ' + escape(time(last.time)) + '</p>' +
    (server.state === 'warning' ? '<p class="usage-notice">At or above 90% · ' + high.join(', ').toUpperCase() + '</p>' : '') +
    '<div class="resources">' +
    resourceChart('cpu', 'CPU', samples, sample => sample.cpu, percent, last.cores + (last.cores === 1 ? ' logical core' : ' logical cores')) +
    resourceChart('memory', 'Memory', samples, used('memory'), percent, usage('memory')) +
    resourceChart('disk', 'Disk', samples, used('disk'), percent, usage('disk')) +
    resourceChart('network', 'Network', samples, sample => sample.rx + sample.tx, throughput,
      '↓ ' + throughput(last.rx) + '   ↑ ' + throughput(last.tx)) +
    '</div>' + servicePanels(samples, offline) + '<div class="server-footer"><span>' + samples.length + ' recent ' +
    (samples.length === 1 ? 'report' : 'reports') + ' · 30s interval</span>' + remove + '</div>';
}

function infrastructureView() {
  const servers = items.servers;
  const add = button('add-server', 'Add server', 'primary');
  const heading = title('Infrastructure', 'Linux servers, Docker containers and private services.', servers.length ? add : '');
  if (!servers.length) return heading + empty('Connect your first server',
    'Install the Overline agent to track CPU, memory, disk and network traffic. The agent sends reports over an outbound connection.', add);
  const current = servers.find(server => server.id === selectedServer) ?? servers[0];
  const choices = servers.map(server =>
    '<button class="server-choice" data-action="select-server" data-id="' + escape(server.id) +
    '" aria-pressed="' + (server === current) + '">' + icon('infrastructure') + '<span>' + escape(server.name) +
    '</span>' + pill(...serverLabels[server.state]) + '</button>'
  ).join('');
  return heading + '<div class="fleet"><section class="card server-list"><div class="table-header">' +
    '<h2 class="card-title">Servers</h2>' + metric(servers.length) + '</div>' + choices +
    '</section><section class="server-detail">' + serverDetails(current) + '</section></div>';
}

function serverForm() {
  if (location.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
    return modal('Add server', '<p>Open Overline over HTTPS to install an agent.</p>' + button('close-modal', 'Close'));
  }
  modal('Add server', '<form><label>Server name<input name="name" maxlength="64" placeholder="production-01" required></label>' +
    '<label class="checkbox"><input type="checkbox" name="docker">Monitor Docker containers</label>' +
    '<p class="hint">Requires cron. Adds a user job to collect container names, state and health every minute.</p>' +
    '<label>Private checks (optional)<textarea rows="3" name="checks" spellcheck="false" placeholder="api http://127.0.0.1:8080/health&#10;cache tcp://10.0.0.8:6379"></textarea></label>' +
    '<p class="hint">Up to 8 checks. Use a name and a private IP or localhost URL per line. Targets stay in the install command and on your server.</p>' +
    formError + footer('Get install command') + '</form>', async data => {
      const options = installOptions(data);
      const server = await api('/servers', 'POST', { name: data.get('name'), install: true });
      selectedServer = server.id;
      const command = `curl -qfsS '${location.origin}/install.sh' | OVERLINE_URL='${location.origin}' OVERLINE_CODE='${server.code}'${options} sh`;
      modal('Connect ' + server.name, '<p>Paste this command into your Linux terminal. Docker will build and start the agent.</p>' +
        '<label>Install command<textarea class="agent-run" readonly spellcheck="false" rows="5">' + escape(command) + '</textarea></label>' +
        '<p class="hint">Keep this command private. It works once, expires in 15 minutes and disappears when you close this window. <a class="link-inline" href="/docs#servers" target="_blank" rel="noopener">Setup guide</a></p>' +
        '<div class="actions end">' + button('close-modal', 'Done') +
        '<button class="button primary" id="copy-command">Copy command</button></div>');
      byId('copy-command').addEventListener('click', async event => {
        const button = event.currentTarget;
        try {
          await navigator.clipboard.writeText(command);
          button.textContent = 'Copied';
        } catch {
          dialogBody.querySelector('textarea').select();
          button.textContent = 'Copy manually';
        }
      });
      dialog.addEventListener('close', () => dialogBody.replaceChildren(), { once: true });
      await refresh(false);
    });
}

function removeServer(server) {
  modal('Remove ' + server.name + '?', '<form><p>This revokes the agent token and permanently removes its metrics. Stop the agent on the host and remove the overline-docker cron entry if enabled.</p>' +
    formError + footer('Remove server') + '</form>', async () => {
      await api('/servers/' + server.id, 'DELETE');
      dialog.close();
      await refresh(false);
    });
}

function alertsView() {
  const add = button('new-alert', 'New alert', 'primary');
  let html = title('Alerts', 'Send and verify webhook notifications for outages and recovery.', items.hooks.length ? add : '');
  if (!items.hooks.length) html += empty('Create your first alert', 'Connect a webhook to get outage and recovery notices. You can send a test before the first incident.', add);
  else {
    const rows = items.hooks.map(h => [
      '<strong>' + escape(h.name) + '</strong>',
      h.event === 'infrastructure' ? 'All servers' : escape(items.monitors.find(m => m.id === h.monitor)?.name ?? 'All monitors'), escape(eventNames[h.event] ?? h.event),
      h.enabled ? pill('operational', 'Enabled') : pill('paused', 'Disabled'),
      button('test-alert', 'Send test', 'secondary compact', h.id) +
        button('toggle-alert', h.enabled ? 'Disable' : 'Enable', 'quiet compact', h.id) +
        button('delete-alert', 'Delete', 'quiet compact', h.id)
    ]);
    html += table('Alert rules', ['Rule', 'Source', 'Events', 'State', 'Actions'], rows);
  }
  if (items.deliveries.length) {
    const rows = items.deliveries.slice(0, 25).map(d => [
      escape(items.hooks.find(h => h.id === d.subscription)?.name ?? 'Webhook'),
      escape(eventNames[d.event] ?? d.event), pill(d.state), metric(d.detail ?? 'Waiting'), metric(time(d.created))
    ]);
    html += table('Recent deliveries', ['Rule', 'Event', 'Result', 'Details', 'Time'], rows);
  }
  return html;
}

function statusView() {
  const p = items.page;
  const addComponent = button('new-component', 'Add component', 'secondary compact');
  const postIncident = button('new-incident', 'Post incident', 'primary');
  const componentRows = [
    ...items.components.map(item => [
      '<strong>' + escape(item.name) + '</strong>', pill(item.state), 'Manual',
      button('edit-component', 'Edit', 'secondary compact', item.id) + button('delete-component', 'Remove', 'quiet compact', item.id)
    ]),
    ...items.publishedMonitors.map(item => [
      '<strong>' + escape(item.name) + '</strong>', pill(item.state), 'Monitor',
      '<a class="link-inline" href="#monitors">Manage in Monitoring</a>'
    ])
  ];
  const incidentEntries = items.incidents.map(item =>
    '<li class="incident-entry"><div class="incident-entry-header">' + pill(item.state) +
    '<h3>' + escape(item.title) + '</h3></div><div class="incident-entry-meta">' +
    metric(impactNames[item.impact] + ' · ' + time(item.opened)) +
    button('incident-details', 'Details', 'quiet compact', item.id) + '</div></li>'
  );
  const components = componentRows.length ? table('Components', ['Component', 'Status', 'Source', 'Actions'], componentRows, addComponent) :
    empty('Add your first component', 'Start with a service like your API. Set its status manually or publish a monitor, then make the page public in Page settings.', addComponent);
  const incidents = '<section class="card"><div class="table-header"><h2 class="card-title">Incident log</h2></div>' +
    (incidentEntries.length ? '<ul class="incident-feed">' + incidentEntries.join('') + '</ul>' :
      '<p class="card-body hint">No incidents posted yet.</p>') + '</section>';
  const publishing = '<section class="publishing-strip" aria-label="Public status page"><div class="publishing-identity">' +
    '<h2>' + escape(p.title) + '</h2>' + metric(p.path) + '</div><div class="publishing-actions">' +
    (p.enabled ? pill('operational', demo ? 'Preview' : 'Published') : pill('paused', 'Draft')) +
    button('page-settings', 'Page settings', 'secondary compact') + '</div></section>';

  return title('Status Pages', 'Publish component status and keep visitors informed during incidents.', postIncident) +
    publishing + '<div class="status-layout">' + components + incidents + '</div>';
}

function updateNavigation() {
  for (const a of document.querySelectorAll('[data-view]')) {
    const active = a.dataset.view === activeView;
    if (active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  const link = byId('public-link');
  link.hidden = !items.page?.enabled;
  if (!link.hidden) link.href = demo ? '#status' : items.page.path;
}

async function refresh(showLoading = true) {
  if (!account) return;
  const revision = ++refreshNumber;
  if (showLoading) {
    view.innerHTML = '<div class="skeleton" role="status" aria-label="Loading ' + views[activeView] +
      '"><span></span><span></span><span></span></div>';
  }
  try {
    const endpoints = {
      status: '/status-page/components', infrastructure: '/servers',
      monitors: '/monitors?recentChecks=' + historyLimit, alerts: '/monitors'
    };
    const requestData = [api(endpoints[activeView]), api('/status-page')];
    if (activeView === 'status') requestData.push(api('/incidents?published=true'));
    if (activeView === 'alerts') requestData.push(api('/webhooks'), api('/deliveries'));
    const [resources, page, extra, deliveries] = await Promise.all(requestData);
    if (revision !== refreshNumber || !account) return;
    items.page = page;
    if (activeView === 'status') {
      items.components = resources.items;
      items.publishedMonitors = resources.monitors;
      items.incidents = extra.items;
    } else if (activeView === 'infrastructure') {
      items.servers = resources.items;
    } else {
      items.monitors = resources.items;
      if (extra) items.hooks = extra.items;
      if (deliveries) items.deliveries = deliveries.items;
    }
    updateNavigation();
    const render = { alerts: alertsView, status: statusView, monitors: monitorsView, infrastructure: infrastructureView };
    const focusedServer = view.contains(document.activeElement) && document.activeElement.dataset.action === 'select-server';
    view.innerHTML = render[activeView]();
    if (focusedServer) view.querySelector('.server-choice[aria-pressed="true"]')?.focus({ preventScroll: true });
    return true;
  } catch (error) {
    if (revision !== refreshNumber) return;
    if (error.status === 401) {
      showAuth();
      selectAuth('login');
    } else if (showLoading) {
      view.innerHTML = empty('Could not load this workspace', error.message, button('retry', 'Retry'));
    } else toast(error.message, true);
  }
}

function destination() {
  const tab = location.hash.slice(1);
  return Object.hasOwn(views, tab) ? tab : 'monitors';
}

async function init() {
  try {
    if (adminLogin) {
      showAuth();
      selectAuth('login');
      byId('signin').querySelector('h2').textContent = 'Confirm admin access';
      document.querySelector('.switcher').hidden = true;
      return;
    }
    const current = visit ? await request(visit + '/context') : await auth('/session');
    for (const link of document.querySelectorAll('[data-admin]')) link.hidden = !current.admin;
    if (visit) {
      byId('workspace-select').disabled = true;
      workspaceActions.querySelector('[data-action=link]').hidden = true;
      const banner = document.createElement('div');
      banner.className = 'admin-visit';
      banner.innerHTML = '<strong>God Mode · ' + escape(current.workspace.name) + '</strong><span>' +
        escape(current.workspace.slug) + ' · Changes are live and logged</span><button class="button compact secondary">Exit workspace</button>';
      byId('main-content').prepend(banner);
      const exit = async () => {
        try { await request('/admin/manage','POST',{action:'exit',target:visit.split('/').at(-1)}); }
        finally { location.replace('/admin'); }
      };
      banner.querySelector('button').onclick = exit;
      setTimeout(exit, Math.max(0, Number(current.expires)-Date.now()));
    }
    if (!current.user) {
      showAuth();
      if (new URLSearchParams(location.search).has('login')) selectAuth('login');
      return;
    }
    account = current;
    activeView = destination();
    byId('workspace-initials').textContent = current.workspace.name.trim().split(/\s+/)
      .slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase();
    byId('workspace-select').title = current.workspace.name;
    byId('workspace-select').innerHTML = current.workspaces.map(w => option(w.slug, w.name, current.workspace.slug)).join('');
    byId('loading').hidden = true;
    byId('auth').hidden = true;
    byId('dashboard').hidden = false;
    updateNavigation();
    await refresh();
  } catch (error) {
    showAuth();
    const node = byId('auth-error');
    node.textContent = error.message;
    node.hidden = false;
  }
}

function modal(heading, html, save) {
  byId('dialog-title').textContent = heading;
  dialogBody.innerHTML = html;
  if (!dialog.open) dialog.showModal();
  const form = dialogBody.querySelector('form');
  if (!form || !save) return;
  const message = dialogBody.querySelector('.error-message');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    if (message) message.hidden = true;
    try { await save(new FormData(form)); }
    catch (error) {
      if (message) {
        message.textContent = error.message;
        message.hidden = false;
      } else toast(error.message, true);
    } finally { submit.disabled = false; }
  });
}

const formError = '<p class="error-message" role="alert" hidden></p>';
const footer = label => '<div class="actions end">' + button('close-modal', 'Cancel', 'quiet') +
  '<button class="button primary" type="submit">' + escape(label) + '</button></div>';
const selectOptions = (options, current) => Object.entries(options).map(([value, label]) => option(value, label, current)).join('');

function pageSettingsForm(page) {
  modal('Page settings', '<form>' +
    '<label>Page title<input name="title" required maxlength="80" value="' + escape(page.title) + '"></label>' +
    '<label>Description<textarea name="description" maxlength="240" rows="3">' + escape(page.description) + '</textarea></label>' +
    '<fieldset class="theme-picker"><legend>Public page theme</legend>' +
    ['light', 'graphite'].map(theme =>
      '<label><input type="radio" name="theme" value="' + theme + '"' + (page.theme === theme ? ' checked' : '') + ' required>' +
      '<span class="theme-sample" data-sample="' + theme + '" aria-hidden="true">Aa</span>' +
      (theme === 'light' ? 'Light' : 'Graphite') + '</label>'
    ).join('') + '</fieldset>' +
    '<label class="checkbox"><input type="checkbox" name="enabled"' + (page.enabled ? ' checked' : '') + '>Publish this status page</label>' +
    formError + footer('Save settings') + '</form>', async data => {
      await api('/status-page', 'PATCH', { title: data.get('title'), description: data.get('description'), theme: data.get('theme'), enabled: data.has('enabled') });
      dialog.close();
      toast('Status page updated.');
      await refresh(false);
    });
}

function componentForm(component) {
  const path = '/status-page/components' + (component ? '/' + component.id : '');
  modal(component ? 'Edit component' : 'Add component', '<form>' +
    '<label>Name<input name="name" required maxlength="80" placeholder="Customer dashboard" value="' + escape(component?.name) + '"></label>' +
    '<label>Status<select name="state">' + selectOptions(componentStates, component?.state ?? 'operational') + '</select></label>' +
    formError + footer(component ? 'Save component' : 'Add component') + '</form>', async data => {
      await api(path, component ? 'PATCH' : 'POST', Object.fromEntries(data));
      dialog.close();
      toast(component ? 'Component updated.' : 'Component added.');
      await refresh(false);
    });
}

function incidentForm() {
  const components = items.components.map(item => option('component:' + item.id, item.name)).join('');
  const monitors = items.publishedMonitors.map(item => option('monitor:' + item.id, item.name)).join('');
  modal('Post incident', '<form>' +
    '<label>Title<input name="title" required maxlength="100" placeholder="Dashboard is unavailable"></label>' +
    '<label>Affected component<select name="affected"><option value="">Page-wide</option>' +
    (components ? '<optgroup label="Manual components">' + components + '</optgroup>' : '') +
    (monitors ? '<optgroup label="Published monitors">' + monitors + '</optgroup>' : '') + '</select></label>' +
    '<div class="two-fields"><label>Impact<select name="impact">' + selectOptions(impactNames, 'minor') + '</select></label>' +
    '<label>State<select name="state">' + selectOptions(incidentStates, 'investigating') + '</select></label></div>' +
    '<label>Message<textarea name="message" rows="4" required maxlength="1500"></textarea></label>' +
    '<p class="hint">' + (demo ? 'Updates appear only in your local demo.' : items.page.enabled ? 'This incident will appear on your public status page.' :
      'This incident will become public when you publish the page.') + '</p>' +
    formError + footer('Post incident') + '</form>', async data => {
      const { affected, ...incident } = Object.fromEntries(data);
      const [kind, id] = affected.split(':');
      if (kind === 'component') incident.componentId = id;
      if (kind === 'monitor') incident.monitorId = id;
      await api('/incidents', 'POST', { ...incident, published: true });
      dialog.close();
      toast('Incident posted.');
      await refresh(false);
    });
}

function incidentDetails(incident) {
  const timeline = '<ol class="incident-timeline">' + incident.updates.map(update =>
    '<li><strong>' + escape(incidentStates[update.state]) + '</strong> <small class="hint">' + escape(time(update.time)) +
    '</small><p>' + escape(update.message) + '</p></li>').join('') + '</ol>';
  if (incident.automatic) {
    modal(incident.title, timeline + '<p class="hint">This incident is updated automatically by Monitoring.</p>');
    return;
  }
  modal(incident.title, timeline + '<form><label>State<select name="state">' +
    selectOptions(incidentStates, incident.state) + '</select></label>' +
    '<label>New update<textarea name="message" rows="4" required maxlength="1500"></textarea></label>' +
    formError + footer('Post update') + '</form>', async data => {
      await api('/incidents/' + incident.id + '/updates', 'POST', Object.fromEntries(data));
      dialog.close();
      toast('Incident updated.');
      await refresh(false);
    });
}

function monitorForm(monitor) {
  const editing = Boolean(monitor);
  const kind = monitor?.type ?? 'http';
  const minimum = account.workspace.pilot ? 120 : 30;
  modal(editing ? 'Edit monitor' : 'New monitor', '<form><label>Name<input name="name" maxlength="80" placeholder="Production API" required value="' +
    escape(monitor?.name) + '"></label>' +
    (editing ? '' : '<label>Monitor type<select name="type" id="monitor-type">' + option('http','HTTP',kind) + option('tcp','TCP',kind) +
      option('heartbeat','Heartbeat',kind) + '</select></label>') +
    (demo ? '<p class="hint">Use sample values only. The demo never contacts endpoints.</p>' : '') +
    '<label id="monitor-target-label">Endpoint<input name="target" maxlength="400" placeholder="https://example.com/health" value="' +
    escape(monitor?.target) + '"></label><div class="two-fields"><label>Interval in seconds<input name="interval" type="number" min="' +
    minimum + '" max="86400" required value="' + (monitor?.intervalSeconds ?? Math.max(60, minimum)) +
    '"></label><label>Failures before alert<input name="threshold" type="number" min="1" max="10" required value="' +
    (monitor?.failureThreshold ?? 2) + '"></label></div>' +
    '<label class="checkbox"><input type="checkbox" name="published"' + (monitor?.published ? ' checked' : '') + '>Show on the public status page</label>' +
    (editing ? '<label class="checkbox"><input type="checkbox" name="paused"' + (monitor.paused ? ' checked' : '') + '>Pause checks</label>' : '') +
    formError + footer(editing ? 'Save monitor' : 'Create monitor') + '</form>', async data => {
      const type = data.get('type') ?? kind;
      const values = {
        name: data.get('name'), type, intervalSeconds: Number(data.get('interval')), failureThreshold: Number(data.get('threshold')),
        published: data.has('published'), paused: data.has('paused')
      };
      if (type !== 'heartbeat') values.target = data.get('target');
      const saved = editing ? await api('/monitors/' + monitor.id, 'PATCH', values) : await api('/monitors', 'POST', values);
      if (saved.heartbeatPath) {
        const url = new URL(saved.heartbeatPath, location.origin).href;
        modal('Heartbeat endpoint', '<p class="hint">Keep this URL private. Send a POST request to it whenever your scheduled job completes.</p>' +
          '<p><input aria-label="Heartbeat URL" readonly value="' + escape(url) + '"></p><div class="actions end">' +
          button('copy-heartbeat','Copy endpoint','secondary') + button('close-modal','Done','primary') + '</div>');
        const copy = dialogBody.querySelector('[data-action="copy-heartbeat"]');
        copy.addEventListener('click', async () => {
          try { await navigator.clipboard.writeText(url); toast('Heartbeat endpoint copied.'); }
          catch { toast('Select the endpoint to copy it.', true); }
        });
      } else dialog.close();
      toast(editing ? 'Monitor updated.' : 'Monitor created.');
      await refresh(false);
    });
  const target = byId('monitor-target-label');
  const select = byId('monitor-type');
  const sync = () => {
    const selected = select?.value ?? kind;
    target.hidden = selected === 'heartbeat';
    target.querySelector('input').required = selected !== 'heartbeat';
    target.querySelector('input').placeholder = selected === 'tcp' ? 'example.com:443' : 'https://example.com/health';
  };
  sync();
  select?.addEventListener('change', sync);
}

async function monitorDetails(monitor) {
  modal(monitor.name, '<div class="skeleton" role="status" aria-label="Loading checks"><span></span><span></span></div>');
  const result = await api('/monitors/' + monitor.id + '/checks?limit=' + historyLimit);
  if (!dialog.open || byId('dialog-title').textContent !== monitor.name) return;
  const checks = result.items;
  const content = checks.length ? '<div class="table-wrap"><table><thead><tr><th>Time</th><th>Status</th><th>Result</th></tr></thead><tbody>' +
    checks.map(c => '<tr><td>' + escape(time(c.time)) + '</td><td>' + pill(c.state) + '</td><td>' + escape(c.detail ?? '') + '</td></tr>').join('') +
    '</tbody></table></div>' : '<p class="hint">No checks have run yet.</p>';
  modal(monitor.name, '<div class="actions">' + pill(monitor.status) + '<small class="hint">Every ' +
    escape(interval(monitor.intervalSeconds)) + '</small></div><h3 class="card-title">Recent checks</h3>' +
    (checks.length ? checkStrip(checks, 'details') : '') + content +
    '<div class="actions end">' + button('delete-monitor','Delete monitor','quiet compact',monitor.id) +
    button('edit-monitor','Edit monitor','secondary compact',monitor.id) + '</div>');
}

function alertForm(infrastructure = false) {
  modal('New webhook alert', '<form><label>Name<input name="name" maxlength="80" placeholder="On-call notification" required></label>' +
    (demo ? '<p class="hint">Deliveries are simulated. No webhook will be sent.</p>' :
      '<label>Webhook URL<input name="url" type="url" placeholder="https://example.com/webhook" required></label>') +
    '<label>Source<select name="monitor">' + option('', 'All monitors', '') + option('servers', 'All servers', infrastructure ? 'servers' : '') +
    (infrastructure ? '' : items.monitors.map(m => option(m.id,m.name,'')).join('')) + '</select></label>' +
    '<label id="monitor-events">Events<select name="event">' + ['both','down','recovery'].map(value => option(value,eventNames[value],'both')).join('') +
    '</select></label><p id="infra-events" class="hint">Notify when CPU, memory or disk reaches 90%, a server goes offline, a private check fails, or a container fails or exits. Send updates when problems change and an all-clear on recovery.</p>' +
    formError + footer('Create alert') + '</form>', async data => {
    const servers = data.get('monitor') === 'servers';
    await api('/webhooks', 'POST', {
      name: data.get('name'), url: data.get('url'), monitorId: servers ? null : data.get('monitor') || null, event: servers ? 'infrastructure' : data.get('event')
    });
    dialog.close();
    toast('Alert created.');
    await refresh(false);
  });
  const source = dialogBody.querySelector('[name=monitor]');
  function updateEvents() {
    byId('monitor-events').hidden = source.value === 'servers';
    byId('infra-events').hidden = source.value !== 'servers';
  }
  source.addEventListener('change', updateEvents);
  updateEvents();
}

function linkWorkspace() {
  modal('Link an existing workspace', '<form><p class="hint">Enter its Overline workspace API key to manage it with this account.</p>' +
    '<label>Workspace API key<input type="password" autocomplete="off" name="key" required maxlength="47"></label>' +
    formError + footer('Link workspace') + '</form>', async data => {
    await auth('/workspace/link', 'POST', { key: data.get('key').trim() });
    dialog.close();
    items.page = null;
    await init();
    toast('Workspace linked.');
  });
}

function confirmDelete(kind, id) {
  const label = kind === 'webhook' ? 'alert' : kind;
  const path = { monitor: '/monitors/', webhook: '/webhooks/', component: '/status-page/components/' }[kind];
  const detail = kind === 'component' ? 'This removes the component from your status page. Posted incidents stay in the history.' :
    'This removes the ' + label + ' from your workspace.';
  modal('Delete ' + label + '?', '<form><p>' + detail + '</p>' + formError +
    '<div class="actions end">' + button('close-modal','Cancel','quiet') + '<button class="button danger" type="submit">Delete</button></div></form>', async () => {
    await api(path + id, 'DELETE');
    dialog.close();
    toast('Deleted.');
    await refresh(false);
  });
}

async function runAction(control) {
  const { action, id } = control.dataset;
  const monitor = items.monitors.find(m => m.id === id);
  const hook = items.hooks.find(h => h.id === id);
  const component = items.components.find(item => item.id === id);
  const incident = items.incidents.find(item => item.id === id);
  if (action === 'close-modal') dialog.close();
  if (action === 'retry') await refresh();
  if (action === 'add-server') {
    if (!demo) return serverForm();
    modal('Add simulated server', '<form><label>Server name<input name="name" maxlength="64" required placeholder="web-01"></label>' +
      '<p class="hint">Explore a sample Linux server with Docker and private checks. No installer runs.</p>' +
      formError + footer('Add server') + '</form>', async data => {
        selectedServer = (await api('/servers', 'POST', { name: data.get('name') })).id;
        dialog.close();
        await refresh(false);
      });
  }
  if (action === 'select-server') {
    selectedServer = id;
    view.innerHTML = infrastructureView();
    view.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  }
  if (action === 'remove-server') removeServer(items.servers.find(server => server.id === id));
  if (action === 'new-monitor') monitorForm();
  if (action === 'edit-monitor' && monitor) monitorForm(monitor);
  if (action === 'monitor-details' && monitor) await monitorDetails(monitor);
  if (action === 'infra-alert') alertForm(true);
  if (action === 'new-alert') alertForm();
  if (action === 'link' && !demo) {
    workspaceActions.open = false;
    workspaceActions.querySelector('summary').focus();
    linkWorkspace();
  }
  if (action === 'delete-monitor' && monitor) confirmDelete('monitor', id);
  if (action === 'delete-alert' && hook) confirmDelete('webhook', id);
  if (action === 'new-component') componentForm();
  if (action === 'edit-component' && component) componentForm(component);
  if (action === 'delete-component' && component) confirmDelete('component', id);
  if (action === 'new-incident') incidentForm();
  if (action === 'page-settings' && items.page) pageSettingsForm(items.page);
  if (action === 'incident-details' && incident) incidentDetails(incident);
  if (action === 'test-alert' && hook) {
    await api('/webhooks/' + id + '/test', 'POST');
    toast(demo ? 'Simulated delivery recorded.' : 'Test queued. Check Recent deliveries for the result.');
    await refresh(false);
  }
  if (action === 'toggle-alert' && hook) {
    await api('/webhooks/' + id, 'PATCH', { enabled: !hook.enabled });
    toast(hook.enabled ? 'Alert disabled.' : 'Alert enabled.');
    await refresh(false);
  }
}

document.addEventListener('click', async event => {
  if (workspaceActions.open && !workspaceActions.contains(event.target)) workspaceActions.open = false;
  const tab = event.target.closest('[data-auth-tab]');
  if (tab) selectAuth(tab.dataset.authTab);
  const control = event.target.closest('[data-action]');
  if (!control || !account || control.dataset.action === 'copy-heartbeat') return;
  control.disabled = true;
  try { await runAction(control); }
  catch (error) {
    if (dialog.open && control.dataset.action === 'monitor-details') dialog.close();
    toast(error.message, true);
  } finally { control.disabled = false; }
});

byId('signup').addEventListener('submit', event => { event.preventDefault(); void authenticate(event.currentTarget, 'register'); });
byId('signin').addEventListener('submit', event => { event.preventDefault(); void authenticate(event.currentTarget, 'login'); });
byId('skip-link').addEventListener('click', event => {
  event.preventDefault();
  byId('main-content').focus();
});
byId('dialog-close').addEventListener('click', () => dialog.close());
workspaceActions.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !workspaceActions.open) return;
  event.preventDefault();
  workspaceActions.open = false;
  workspaceActions.querySelector('summary').focus();
});
byId('signout').addEventListener('click', async () => {
  try {
    if (demo) return location.assign('/');
    if (visit) {
      await auth('/sign-out','POST');
      return location.replace('/app?login');
    }
    await auth('/sign-out', 'POST');
    showAuth();
    selectAuth('login');
  } catch (error) { toast(error.message, true); }
});
byId('workspace-select').addEventListener('change', async event => {
  const control = event.currentTarget;
  control.disabled = true;
  try {
    await auth('/workspace/select', 'POST', { slug: control.value });
    items.page = null;
    await init();
  } catch (error) {
    control.value = account.workspace.slug;
    toast(error.message, true);
  } finally { control.disabled = false; }
});

const palette = byId('palette');
const query = byId('query');
const commands = byId('commands');
const shortcuts = [
  ...Object.entries(views).map(([page, label]) => ({ page, label })),
  { page: 'monitors', label: 'New monitor', action: 'new-monitor' },
  { page: 'infrastructure', label: 'Add server', action: 'add-server' },
  { page: 'alerts', label: 'New alert', action: 'new-alert' },
  { page: 'status', label: 'Add component', action: 'new-component' },
  { page: 'status', label: 'Post incident', action: 'new-incident' },
  { page: 'status', label: 'Page settings', action: 'page-settings' }
];

function filterCommands() {
  const filter = query.value.trim().toLowerCase();
  commands.innerHTML = shortcuts.map(({ page, label, action }, index) => {
    if (!label.toLowerCase().includes(filter)) return '';
    const symbol = action && action !== 'page-settings' ? 'plus' : page;
    return '<button data-command="' + index + '">' + icon(symbol) + label +
      '<small>' + (action ? views[page] : 'Go to') + '</small></button>';
  }).join('') || '<p class="hint" role="status">No matching actions</p>';
}

function openPalette() {
  if (!account || dialog.open) return;
  workspaceActions.open = false;
  query.value = '';
  filterCommands();
  palette.showModal();
  query.focus();
}

byId('quick').addEventListener('click', openPalette);
byId('dismiss').addEventListener('click', () => palette.close());
query.addEventListener('input', filterCommands);
document.addEventListener('keydown', event => {
  if (account && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (palette.open) palette.close();
    else openPalette();
  }
});
palette.addEventListener('keydown', event => {
  if (event.key === 'Enter' && event.target === query) {
    event.preventDefault();
    commands.querySelector('button')?.click();
  }
  if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  const options = [query, ...commands.querySelectorAll('button')];
  const step = event.key === 'ArrowUp' ? -1 : 1;
  options[(options.indexOf(document.activeElement) + step + options.length) % options.length].focus();
});
commands.addEventListener('click', async event => {
  const control = event.target.closest('[data-command]');
  if (!control) return;
  const { page, action } = shortcuts[control.dataset.command];
  palette.close();
  if (activeView !== page) {
    history.pushState(null, '', '#' + page);
    activeView = page;
    updateNavigation();
    window.scrollTo(0, 0);
  }
  if (!await refresh() || dialog.open || palette.open) return;
  if (action) view.querySelector('[data-action="' + action + '"]')?.click();
  else byId('main-content').focus();
});

const collapse = byId('collapse');
function setCompact(compact) {
  byId('dashboard').classList.toggle('compact-rail', compact);
  collapse.title = compact ? 'Expand sidebar' : 'Collapse sidebar';
  collapse.setAttribute('aria-label', collapse.title);
}
try {
  setCompact(localStorage.getItem('overline.compact') === 'true');
} catch {
  setCompact(false);
}
collapse.addEventListener('click', () => {
  const compact = !byId('dashboard').classList.contains('compact-rail');
  setCompact(compact);
  try {
    localStorage.setItem('overline.compact', String(compact));
  } catch {
    // Use this layout for the current session.
  }
});
if (!navigator.platform.includes('Mac')) byId('quick').querySelector('kbd').textContent = 'Ctrl K';

addEventListener('hashchange', () => {
  activeView = destination();
  window.scrollTo(0, 0);
  updateNavigationIfSignedIn();
});
function updateNavigationIfSignedIn() {
  if (!account) return;
  updateNavigation();
  void refresh();
}
setInterval(() => {
  if (account && !document.hidden && !dialog.open && !palette.open && activeView !== 'status') void refresh(false);
}, demo ? 5000 : 20_000);

if (demo) {
  if (location.search) history.replaceState(null, '', '/demo' + location.hash);
  const banner = document.createElement('section');
  banner.className = 'demo-tools';
  banner.setAttribute('aria-label', 'Demo controls');
  banner.innerHTML = '<div><strong>Interactive demo</strong><small>Simulated data · Changes reset on reload</small></div>' +
    '<button class="button secondary compact" id="simulate"></button><a href="/demo" class="button quiet compact">Reset</a>' +
    '<a href="/app" class="button primary compact">Get started ↗</a>';
  byId('main-content').prepend(banner);
  byId('workspace-select').disabled = true;
  byId('workspace-select').setAttribute('aria-label', 'Demo workspace');
  byId('signout').textContent = 'Exit demo';
  workspaceActions.querySelector('[data-action=link]').hidden = true;
  const toggle = byId('simulate');
  const sync = () => { toggle.textContent = demo.outage ? 'Restore API' : 'Simulate outage'; };
  sync();
  toggle.onclick = async () => {
    demo.toggle();
    sync();
    await refresh(false);
    toast(demo.outage ? 'API down. Check Alerts and Status Pages.' : 'API restored. The incident is resolved.');
  };
  const preview = byId('public-link');
  preview.removeAttribute('target');
  preview.setAttribute('aria-label', 'Preview status page');
  preview.querySelector('span').textContent = 'Preview status page';
  preview.onclick = async event => {
    event.preventDefault();
    const {items:manual,monitors} = await api('/status-page/components');
    const {items:incidents} = await api('/incidents');
    const page = items.page;
    modal('Status page preview', '<section class="demo-preview" data-theme="' + escape(page.theme) + '"><h2>' +
      escape(page.title) + '</h2><p>' + escape(page.description) + '</p>' +
      [...manual,...monitors].map(c => '<div><strong>' + escape(c.name) + '</strong>' + pill(c.state) + '</div>').join('') +
      '<h3>Incident history</h3>' + (incidents.map(i => '<div>' + escape(i.title) + pill(i.state) + '</div><p>' +
        escape(i.updates.at(-1).message) + '</p>').join('') || '<p>No incidents reported.</p>') + '</section>');
  };
}
if (visit) addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
void init();
