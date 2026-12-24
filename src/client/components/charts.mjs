import { historyLimit, checkStates } from '../lib/session.mjs';
import { escape, time } from './elements.mjs';
import { traceSvg } from './trace.mjs';

function checkStrip(checks, index) {
  if (!checks.length) {
    return '<div class="check-strip empty-strip"><span>Awaiting first check</span></div>';
  }
  const summary = Object.entries(checkStates).map(([state, label]) =>
    checks.filter(check => check.state === state).length + ' ' + label.toLowerCase()
  ).join(', ');
  const blanks = '<i data-check="empty"></i>'.repeat(Math.max(0, historyLimit - checks.length));
  const ordered = checks.slice().reverse();
  const levels = { operational: 10, degraded: 26, down: 44 };
  const points = Array(historyLimit - checks.length).fill(null).concat(ordered.map(check => levels[check.state] ?? null));
  const targets = ordered.map(check => {
    const state = Object.hasOwn(checkStates, check.state) ? check.state : 'pending';
    const latency = check.latency == null ? '' : ' · ' + check.latency + ' ms';
    return '<i data-check="' + state + '" title="' + escape(time(check.time) + ' · ' + checkStates[state] + latency) + '"></i>';
  }).join('');
  return '<div class="check-strip" role="img" aria-label="' +
    escape(checks.length + ' recent checks. ' + summary + '. Newest on the right.') + '">' + traceSvg(points, index) + blanks + targets + '</div>';
}

function resourceChart(id, name, samples, read, format, detail) {
  const values = samples.map(read);
  const max = id === 'network' ? Math.max(1, ...values) : 100;
  const points = [];
  const targets = [];
  samples.forEach((sample, index) => {
    if (index && sample.time - samples[index - 1].time > 90_000) {
      points.push(null);
      targets.push('<i></i>');
    }
    points.push(48 - 42 * values[index] / max);
    targets.push('<i title="' + escape(time(sample.time) + ' · ' + format(values[index])) + '"></i>');
  });
  const padding = Math.max(0, 60 - points.length);
  const graph = traceSvg(Array(padding).fill(null).concat(points), id, false);
  return '<section class="card resource ' + id + '"><h3>' + name + '</h3><strong>' +
    format(values.at(-1)) + '</strong><p>' + detail + '</p><div class="resource-chart" aria-hidden="true">' +
    graph + '<i></i>'.repeat(padding) + targets.join('') + '</div></section>';
}


export { checkStrip, resourceChart };
