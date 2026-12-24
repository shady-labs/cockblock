import { demo, visit, api, auth } from './lib/api.mjs';
import { views, items, session } from './lib/session.mjs';
import { byId, view, dialog, workspaceActions, escape, pill, icon } from './components/elements.mjs';
import { toast, modal } from './components/dialogs.mjs';
import { updateNavigation, destination } from './components/navigation.mjs';
import { showAuth, selectAuth, authenticate } from './features/auth.mjs';
import { refresh, init } from './pages/dashboard.mjs';
import { runAction } from './pages/actions.mjs';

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

document.addEventListener('click', async event => {
  if (workspaceActions.open && !workspaceActions.contains(event.target)) workspaceActions.open = false;
  const tab = event.target.closest('[data-auth-tab]');
  if (tab) selectAuth(tab.dataset.authTab);
  const control = event.target.closest('[data-action]');
  if (!control || !session.account || control.dataset.action === 'copy-heartbeat') return;
  control.disabled = true;
  try { await runAction(control); }
  catch (error) {
    if (dialog.open && control.dataset.action === 'monitor-details') dialog.close();
    toast(error.message, true);
  } finally { control.disabled = false; }
});

byId('signup').addEventListener('submit', event => { event.preventDefault(); void authenticate(event.currentTarget, 'register', init); });
byId('signin').addEventListener('submit', event => { event.preventDefault(); void authenticate(event.currentTarget, 'login', init); });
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
    control.value = session.account.workspace.slug;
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
  if (!session.account || dialog.open) return;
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
  if (session.account && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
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
  if (session.activeView !== page) {
    history.pushState(null, '', '#' + page);
    session.activeView = page;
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
  session.activeView = destination();
  window.scrollTo(0, 0);
  updateNavigationIfSignedIn();
});
function updateNavigationIfSignedIn() {
  if (!session.account) return;
  updateNavigation();
  void refresh();
}
setInterval(() => {
  if (session.account && !document.hidden && !dialog.open && !palette.open && session.activeView !== 'status') void refresh(false);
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
// The proxy and the direct hosting URL serve the same HTML. Only the browser
// knows which origin is in the address bar when it starts a passkey session.
const appOrigin = document.body.dataset.appOrigin;
if (appOrigin && location.origin !== appOrigin) {
  location.replace(appOrigin + '/app' + location.search + location.hash);
} else {
  void init();
}
