import type { StatusSnapshot, Service, Incident } from '../shared/contracts';
import { stateNames } from '../shared/components';

const dayMs = 86400000;
const dateLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

function summary({ components, incidents }: StatusSnapshot) {
  const open = incidents.filter(item => item.state !== 'resolved');
  if (components.some(item => item.state === 'down') || open.some(item => item.impact === 'major')) return ['down', 'Service disruption'];
  if (components.some(item => item.state === 'degraded') || open.some(item => item.impact === 'minor')) return ['degraded', 'Some services are degraded'];
  if (components.some(item => item.state === 'maintenance') || open.some(item => item.impact === 'maintenance')) return ['maintenance', 'Maintenance in progress'];
  if (components.some(item => item.state === 'pending')) return ['pending', 'Waiting for service checks'];
  if (components.some(item => item.state === 'paused')) return ['pending', 'Some checks are paused'];
  if (components.some(item => item.state === 'operational')) return ['operational', 'All services operational'];
  return ['pending', 'Service status unavailable'];
}

function percentage(value: number) {
  return value === 100 ? '100%' : value > 99.995 ? '>99.99%' : value.toFixed(2) + '%';
}

function coordinates(values: (number | undefined)[]) {
  return values.reduce((path, value, index) => {
    if (value == null) return path;
    const x = index * 10;
    const y = Math.round(10 + 34 * Math.sqrt(1 - value / 100));
    const step = values[index - 1] == null ? 'M' + x + ',' + y : 'V' + y;
    return path + step + 'H' + (x + 10);
  }, '');
}

function History({ item, today }: { item: Service; today: number }) {
  const days = Array.from({ length: 90 }, (_, index) => today - 89 + index);
  const values = days.map(day => item.daily?.[day]);
  return <>
    <div className="history" aria-label={item.name + ' daily uptime'}>
      <svg aria-hidden="true" viewBox="0 0 900 54" preserveAspectRatio="none"><path className="trace" d={coordinates(values)} /></svg>
      {days.map((day, index) => <i key={day} data-info={dateLabel.format(day * dayMs) + ' UTC · ' +
        (values[index] == null ? 'No checks' : percentage(values[index]) + ' uptime')} />)}
      <span hidden aria-hidden="true" />
    </div>
    <div className="history-scale"><span>{dateLabel.format(days[0] * dayMs)}</span>
      <strong>{item.uptime == null ? 'No check history' : percentage(item.uptime) + ' uptime'}</strong><span>Today</span></div>
  </>;
}

function Timestamp({ time }: { time: number }) {
  const iso = new Date(time).toISOString();
  return <time dateTime={iso}>{dateLabel.format(time)}, {iso.slice(0, 4)} · {iso.slice(11, 16)} UTC</time>;
}

function Notice({ item, affected }: { item: Incident; affected?: string }) {
  const updates = [...item.updates].sort((a, b) => b.time - a.time);
  const id = item.id && 'incident-' + encodeURIComponent(item.id);
  const resolved = item.state === 'resolved';
  const timeline = <ol>{updates.map((update, index) =>
    <li key={index}>
      <div className="update"><strong>{stateNames[update.state] ?? update.state}</strong><Timestamp time={update.time} /></div>
      <p>{update.message}</p>
    </li>)}</ol>;
  return <article className="incident" id={id}>
    <div className="row">
      <h3>{id ? <a href={'#' + id}>{item.title}</a> : item.title}</h3>
      <span className={'pill ' + item.state}>{stateNames[item.state] ?? item.state}</span>
    </div>
    <div className="meta">
      {affected && <span>{'Affected component · ' + affected}</span>}
      {item.opened != null && <span>Opened <Timestamp time={item.opened} /></span>}
    </div>
    {updates.length > 0 && (resolved
      ? <details><summary>{updates.length} {updates.length === 1 ? 'update' : 'updates'}</summary>{timeline}</details>
      : timeline)}
  </article>;
}

export function Status({ page, slug }: { page: StatusSnapshot; slug: string }) {
  const timestamp = Date.parse(page.updatedAt);
  const today = Math.floor(timestamp / dayMs);
  const [tone, headline] = summary(page);
  const names = new Map(page.components.map(item => [item.id, item.name]));
  const active = page.incidents.filter(item => item.state !== 'resolved');
  const past = page.incidents.filter(item => item.state === 'resolved');
  const healthy = page.components.filter(item => item.state === 'operational').length;
  const notice = (item: Incident, index: number) =>
    <Notice key={item.id ?? index} item={item} affected={item.componentId ? names.get(item.componentId) : undefined} />;
  return <main>
    <header>
      <div className="row eyebrow"><span>Service status</span><div>Snapshot <Timestamp time={timestamp} /></div></div>
      <h1 className="page-heading">{page.title}</h1>
      {page.description && <p>{page.description}</p>}
    </header>
    <div className={'summary ' + tone}>
      <svg aria-hidden="true" viewBox="0 0 32 32" width="32" height="32">
        <path d="M0 17H8L12 5L18 27L23 13L26 17H32" fill="none" stroke="currentColor" strokeWidth="3" />
      </svg>
      <div><strong>{headline}</strong>
        <div className="counts">
          {page.components.length > 0 && <span>{healthy} of {page.components.length} operational</span>}
          <span>{active.length || 'No'} active {active.length === 1 ? 'incident' : 'incidents'}</span>
        </div>
      </div>
    </div>
    {active.length > 0 && <section>
      <h2 className="card-title">Active incidents</h2>{active.map(notice)}
    </section>}
    <section>
      <h2 className="card-title row">Services
        {page.components.some(item => item.source !== 'manual') && <small>90 days · UTC</small>}
      </h2>
      {page.components.length ? <ul>{page.components.map(item =>
        <li className="component" key={item.id}>
          <div className="row"><strong>{item.name}</strong>
            <span className={'pill ' + item.state}>{item.state === 'down' ? 'Unavailable' : stateNames[item.state] ?? item.state}</span>
          </div>
          {item.source !== 'manual' && <History item={item} today={today} />}
        </li>)}</ul> : <p>No services published.</p>}
    </section>
    <section>
      <h2 className="card-title">Incident history</h2>
      {past.length ? past.map(notice) : <p>No resolved incidents to show.</p>}
    </section>
    <footer><span className="signature">Powered by Down Bad</span>
      <a href={'/status/' + encodeURIComponent(slug) + '/data'}>Status API ↗</a></footer>
  </main>;
}
