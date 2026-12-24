import { demo, api } from '../lib/api.mjs';
import { items, session } from '../lib/session.mjs';
import { view, dialog, workspaceActions, button } from '../components/elements.mjs';
import { toast, modal, formError, footer } from '../components/dialogs.mjs';
import { monitorForm, monitorDetails } from '../features/monitors.mjs';
import { infrastructureView, serverForm, removeServer } from '../features/infrastructure.mjs';
import { alertForm } from '../features/alerts.mjs';
import { componentForm } from '../features/status-pages.mjs';
import { incidentForm, incidentDetails } from '../features/incidents.mjs';
import { pageSettingsForm, linkWorkspace } from '../features/settings.mjs';
import { refresh } from './dashboard.mjs';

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
    if (!demo) return serverForm(refresh);
    modal('Add simulated server', '<form><label>Server name<input name="name" maxlength="64" required placeholder="web-01"></label>' +
      '<p class="hint">Explore a sample Linux server with Docker and private checks. No installer runs.</p>' +
      formError + footer('Add server') + '</form>', async data => {
        session.selectedServer = (await api('/servers', 'POST', { name: data.get('name') })).id;
        dialog.close();
        await refresh(false);
      });
  }
  if (action === 'select-server') {
    session.selectedServer = id;
    view.innerHTML = infrastructureView();
    view.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  }
  if (action === 'remove-server') removeServer(refresh, items.servers.find(server => server.id === id));
  if (action === 'new-monitor') monitorForm(refresh);
  if (action === 'edit-monitor' && monitor) monitorForm(refresh, monitor);
  if (action === 'monitor-details' && monitor) await monitorDetails(monitor);
  if (action === 'infra-alert') alertForm(refresh, true);
  if (action === 'new-alert') alertForm(refresh);
  if (action === 'link' && !demo) {
    workspaceActions.open = false;
    workspaceActions.querySelector('summary').focus();
    linkWorkspace();
  }
  if (action === 'delete-monitor' && monitor) confirmDelete('monitor', id);
  if (action === 'delete-alert' && hook) confirmDelete('webhook', id);
  if (action === 'new-component') componentForm(refresh);
  if (action === 'edit-component' && component) componentForm(refresh, component);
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

export { runAction };
