import { visit, adminLogin, request, api, auth } from '../lib/api.mjs';
import { views, historyLimit, items, session } from '../lib/session.mjs';
import { byId, view, workspaceActions, escape, button, option, empty } from '../components/elements.mjs';
import { toast } from '../components/dialogs.mjs';
import { updateNavigation, destination } from '../components/navigation.mjs';
import { showAuth, selectAuth } from '../features/auth.mjs';
import { monitorsView } from '../features/monitors.mjs';
import { infrastructureView } from '../features/infrastructure.mjs';
import { alertsView } from '../features/alerts.mjs';
import { statusView } from '../features/status-pages.mjs';

async function refresh(showLoading = true) {
  if (!session.account) return;
  const revision = ++session.refreshNumber;
  if (showLoading) {
    view.innerHTML = '<div class="skeleton" role="status" aria-label="Loading ' + views[session.activeView] +
      '"><span></span><span></span><span></span></div>';
  }
  try {
    const endpoints = {
      status: '/status-page/components', infrastructure: '/servers',
      monitors: '/monitors?recentChecks=' + historyLimit, alerts: '/monitors'
    };
    const requestData = [api(endpoints[session.activeView]), api('/status-page')];
    if (session.activeView === 'status') requestData.push(api('/incidents?published=true'));
    if (session.activeView === 'alerts') requestData.push(api('/webhooks'), api('/deliveries'));
    const [resources, page, extra, deliveries] = await Promise.all(requestData);
    if (revision !== session.refreshNumber || !session.account) return;
    items.page = page;
    if (session.activeView === 'status') {
      items.components = resources.items;
      items.publishedMonitors = resources.monitors;
      items.incidents = extra.items;
    } else if (session.activeView === 'infrastructure') {
      items.servers = resources.items;
    } else {
      items.monitors = resources.items;
      if (extra) items.hooks = extra.items;
      if (deliveries) items.deliveries = deliveries.items;
    }
    updateNavigation();
    const render = { alerts: alertsView, status: statusView, monitors: monitorsView, infrastructure: infrastructureView };
    const focusedServer = view.contains(document.activeElement) && document.activeElement.dataset.action === 'select-server';
    view.innerHTML = render[session.activeView]();
    if (focusedServer) view.querySelector('.server-choice[aria-pressed="true"]')?.focus({ preventScroll: true });
    return true;
  } catch (error) {
    if (revision !== session.refreshNumber) return;
    if (error.status === 401) {
      showAuth();
      selectAuth('login');
    } else if (showLoading) {
      view.innerHTML = empty('Could not load this workspace', error.message, button('retry', 'Retry'));
    } else toast(error.message, true);
  }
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
    session.account = current;
    session.activeView = destination();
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


export { init, refresh };
