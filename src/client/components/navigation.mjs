import { demo } from '../lib/api.mjs';
import { views, items, session } from '../lib/session.mjs';
import { byId } from './elements.mjs';

function updateNavigation() {
  for (const a of document.querySelectorAll('[data-view]')) {
    const active = a.dataset.view === session.activeView;
    if (active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  const link = byId('public-link');
  link.hidden = !items.page?.enabled;
  if (!link.hidden) link.href = demo ? '#status' : items.page.path;
}

function destination() {
  const tab = location.hash.slice(1);
  return Object.hasOwn(views, tab) ? tab : 'monitors';
}


export { destination, updateNavigation };
