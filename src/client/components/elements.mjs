import { stateNames, session } from '../lib/session.mjs';

const byId = id => document.getElementById(id);
const view = byId('view');
const dialog = byId('dialog');
const dialogBody = byId('dialog-body');
const workspaceActions = byId('workspace-actions');
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pill = (state, label = stateNames[state] ?? state) => '<span class="pill ' + escape(Object.hasOwn(stateNames, state) ? state : 'pending') + '">' + escape(label) + '</span>';
const metric = value => '<span class="metric">' + escape(value) + '</span>';
const time = value => value ? new Date(value).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Waiting for check';
const interval = seconds => seconds % 60 === 0 ? (seconds / 60) + ' min' : seconds + ' sec';

function button(action, label, style = 'secondary', id = '') {
  return '<button class="button ' + style + '" type="button" data-action="' + escape(action) + '"' +
    (id ? ' data-id="' + escape(id) + '"' : '') + '>' + escape(label) + '</button>';
}
const option = (value, label, current) =>
  '<option value="' + escape(value) + '"' + (current === value ? ' selected' : '') + '>' + escape(label) + '</option>';

function title(heading, description, actions = '') {
  return '<div class="page-title"><div><h1 class="page-heading">' + escape(heading) + '</h1><p>' + escape(description) + '</p></div>' + actions + '</div>';
}

function icon(name) {
  return '<svg class="glyph" aria-hidden="true"><use href="#icon-' + name + '"/></svg>';
}

function empty(heading, description, action) {
  return '<section class="card empty"><div class="empty-icon">' + icon(session.activeView) + '</div><h2>' + escape(heading) + '</h2><p>' + escape(description) + '</p>' + (action ?? '') + '</section>';
}

function statistics(entries) {
  return '<div class="stats">' + entries.map(([label, value, tone]) =>
    '<section class="stat"' + (tone ? ' data-tone="' + tone + '"' : '') + '><span>' +
    escape(label) + '</span><strong>' + escape(value) + '</strong></section>').join('') + '</div>';
}


export { button, byId, dialog, dialogBody, empty, escape, icon, interval, metric, option, pill, statistics, time, title, view, workspaceActions };
