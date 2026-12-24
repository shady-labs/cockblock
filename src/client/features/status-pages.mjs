import { demo, api } from '../lib/api.mjs';
import { componentStates, impactNames, items } from '../lib/session.mjs';
import { dialog, escape, pill, metric, time, button, title, empty } from '../components/elements.mjs';
import { table } from '../components/tables.mjs';
import { toast, modal, formError, footer, selectOptions } from '../components/dialogs.mjs';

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

function componentForm(refresh, component) {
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


export { componentForm, statusView };
