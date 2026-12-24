import { demo, api } from '../lib/api.mjs';
import { eventNames, items } from '../lib/session.mjs';
import { byId, dialog, dialogBody, escape, pill, metric, time, button, option, title, empty } from '../components/elements.mjs';
import { table } from '../components/tables.mjs';
import { toast, modal, formError, footer } from '../components/dialogs.mjs';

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

function alertForm(refresh, infrastructure = false) {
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


export { alertForm, alertsView };
