import { demo, api } from '../lib/api.mjs';
import { typeNames, historyLimit, checkStates, items, session } from '../lib/session.mjs';
import { byId, dialog, dialogBody, escape, pill, metric, time, interval, button, option, title, empty, statistics } from '../components/elements.mjs';
import { table } from '../components/tables.mjs';
import { toast, modal, formError, footer } from '../components/dialogs.mjs';
import { checkStrip } from '../components/charts.mjs';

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

function monitorForm(refresh, monitor) {
  const editing = Boolean(monitor);
  const kind = monitor?.type ?? 'http';
  const minimum = session.account.workspace.pilot ? 120 : 30;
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


export { monitorDetails, monitorForm, monitorsView };
