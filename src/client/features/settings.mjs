import { api, auth } from '../lib/api.mjs';
import { items } from '../lib/session.mjs';
import { dialog, escape } from '../components/elements.mjs';
import { toast, modal, formError, footer } from '../components/dialogs.mjs';
import { refresh, init } from '../pages/dashboard.mjs';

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


export { linkWorkspace, pageSettingsForm };
