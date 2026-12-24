import { api } from '../lib/api.mjs';
import { historyLimit, items, session } from '../lib/session.mjs';
import { byId, dialog, dialogBody, escape, pill, metric, time, button, title, icon, empty } from '../components/elements.mjs';
import { modal, formError, footer } from '../components/dialogs.mjs';
import { checkStrip, resourceChart } from '../components/charts.mjs';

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
  const current = servers.find(server => server.id === session.selectedServer) ?? servers[0];
  const choices = servers.map(server =>
    '<button class="server-choice" data-action="select-server" data-id="' + escape(server.id) +
    '" aria-pressed="' + (server === current) + '">' + icon('infrastructure') + '<span>' + escape(server.name) +
    '</span>' + pill(...serverLabels[server.state]) + '</button>'
  ).join('');
  return heading + '<div class="fleet"><section class="card server-list"><div class="table-header">' +
    '<h2 class="card-title">Servers</h2>' + metric(servers.length) + '</div>' + choices +
    '</section><section class="server-detail">' + serverDetails(current) + '</section></div>';
}

function serverForm(refresh) {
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
      session.selectedServer = server.id;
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

function removeServer(refresh, server) {
  modal('Remove ' + server.name + '?', '<form><p>This revokes the agent token and permanently removes its metrics. Stop the agent on the host and remove the overline-docker cron entry if enabled.</p>' +
    formError + footer('Remove server') + '</form>', async () => {
      await api('/servers/' + server.id, 'DELETE');
      dialog.close();
      await refresh(false);
    });
}


export { infrastructureView, removeServer, serverForm };
