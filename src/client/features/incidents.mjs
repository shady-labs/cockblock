import { demo, api } from '../lib/api.mjs';
import { incidentStates, impactNames, items } from '../lib/session.mjs';
import { dialog, escape, time, option } from '../components/elements.mjs';
import { toast, modal, formError, footer, selectOptions } from '../components/dialogs.mjs';
import { refresh } from '../pages/dashboard.mjs';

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


export { incidentDetails, incidentForm };
