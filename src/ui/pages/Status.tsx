import type { StatusSnapshot, Service } from '../shared/contracts';
import { stateNames } from '../shared/components';

const dayMs = 86400000;
const dateLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

function summary({ components, incidents }: StatusSnapshot) {
  const open = incidents.filter(item => item.state !== 'resolved');
  if (components.some(item => item.state === 'down') || open.some(item => item.impact === 'major')) return ['down', 'Service disruption'];
  if (components.some(item => item.state === 'degraded') || open.some(item => item.impact === 'minor')) return ['degraded', 'Some services are degraded'];
  if (components.some(item => item.state === 'maintenance') || open.some(item => item.impact === 'maintenance')) return ['maintenance', 'Maintenance in progress'];
  if (components.some(item => item.state === 'pending')) return ['pending', 'Waiting for service checks'];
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
      <strong>{item.uptime == null ? 'No check history' : percentage(item.uptime) + ' uptime · 90 days'}</strong><span>Today</span></div>
  </>;
}

export function Status({ page, slug }: { page: StatusSnapshot; slug: string }) {
  const today = Math.floor(Date.parse(page.updatedAt) / dayMs);
  const [tone, headline] = summary(page);
  const names = new Map(page.components.map(item => [item.id, item.name]));
  return <main>
    <header><h1 className="page-heading">{page.title}</h1>{page.description && <p>{page.description}</p>}</header>
    <div className={'summary ' + tone}><span aria-hidden="true" />{headline}</div>
    <section><h2 className="card-title">Services</h2>{page.components.length ? <ul>{page.components.map((item, index) =>
      <li className="component" key={item.id ?? index}><div className="service-name"><strong>{item.name}</strong>
        <span className={'pill ' + item.state}>{item.state === 'down' ? 'Unavailable' : stateNames[item.state] ?? item.state}</span></div>
        {item.source !== 'manual' && <History item={item} today={today} />}</li>)}</ul> : <p>No services published.</p>}</section>
    <section><h2 className="card-title">Incident history</h2>{page.incidents.length ? page.incidents.map((item, index) =>
      <article className="incident" key={item.id ?? index}><h3>{item.title}</h3>
        {item.componentId && names.has(item.componentId) && <p className="affected">Affected component · {names.get(item.componentId)}</p>}
        <ol>{item.updates.map((update, position) => {
          const stamp = new Date(update.time).toISOString();
          return <li key={stamp + ':' + position}><div className="update"><strong>{stateNames[update.state] ?? update.state}</strong>{' '}
            <time dateTime={stamp}>{stamp.replace('T', ' ').slice(0, 16)} UTC</time></div><p>{update.message}</p></li>;
        })}</ol>
      </article>) : <p>No incidents reported.</p>}</section>
    <footer><span className="signature">Powered by Down Bad</span><a href={'/status/' + encodeURIComponent(slug) + '/data'}>Status API</a></footer>
  </main>;
}
