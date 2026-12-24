import { systems } from './installation';
import { useState } from 'react';
import type { ServerSample } from '../shared/contracts';
import { Pill, Table, time } from '../shared/components';

type Mode = 'blocks' | 'line';
type Point = { time: number; value: number };

const ratio = (used: number, total: number) => total > 0 ? 100 * used / total : 0;
const bytes = (value: number) => new Intl.NumberFormat(undefined, {
  style: 'unit', unit: 'gigabyte', maximumFractionDigits: 1,
}).format(value / 1e9);

const windows = [{ label: '1 min', ms: 60_000 }, { label: '5 min', ms: 300_000 }, { label: '10 min', ms: 600_000 }];

function Chart({ title, points, latest, unit, detail, mode, now, span, live }: {
  title: string; points: Point[]; latest: number; unit: string; detail: string; mode: Mode;
  now: number; span: number; live: boolean;
}) {
  const max = Math.max(unit === '%' ? 100 : 1, latest, ...points.map(point => point.value));
  const x = (stamp: number) => Math.max(0, Math.min(196, (stamp - now + span) * 196 / span));
  const y = (value: number) => 48 - 46 * value / max;
  const blocks = (value: number, left: number) => {
    const count = Math.max(0, Math.min(10, Math.ceil(value / max * 10)));
    return Array.from({ length: 10 }, (_, row) => <rect key={row} x={left} y={45 - row * 5}
      width={4} height={4} className={row < count ? 'block-lit' : 'block-idle'} />);
  };
  return <section className="card metric-tile">
    <header><h3>{title}</h3><strong>{Math.round(latest)}{unit}</strong></header>
    <p className="hint">{detail}</p>
    {mode === 'blocks' ? <svg className="metric-plot" viewBox="0 0 214 50" preserveAspectRatio="none"
      role="img" aria-label={title + ' block graph with agent reports and a separate latest-value indicator'}>
      {points.map(({ time: stamp, value }, index) =>
        <g key={stamp + ':' + index} className="metric-blocks">
          <title>{time(stamp)} · {Math.round(value)}{unit}</title>{blocks(value, x(stamp))}
        </g>)}
      <path className="metric-cursor-divider" d="M204 0v50" />
      <g className={live ? 'metric-blocks metric-readout is-live' : 'metric-blocks metric-readout'}>
        <title>Latest reported value</title>{blocks(latest, 209)}
      </g>
    </svg> : <svg className="metric-plot metric-line" viewBox="0 0 200 50" preserveAspectRatio="none"
      role="img" aria-label={title + ' line graph of agent reports'}>
      <polyline points={points.map(point => `${x(point.time) + 2},${y(point.value)}`).join(' ')} />
      {points.at(-1) && <circle cx={x(points[points.length - 1].time) + 2} cy={y(points[points.length - 1].value)} r={2} />}
    </svg>}
    <footer><span>{points.length ? points.length + (points.length === 1 ? ' report' : ' reports') : 'No reports in this window'}</span>
      {mode === 'blocks' && <span>Right column · latest value</span>}</footer>
  </section>;
}

export function ServerMetrics({ sample, history, now, live }: {
  sample: ServerSample; history: ServerSample[]; now: number; live: boolean;
}) {
  const [mode, setMode] = useState<Mode>('blocks');
  const [span, setSpan] = useState(windows[0].ms);
  const services = sample.services;
  const inWindow = history.filter(item => item.time >= now - span && item.time <= now);
  const metrics = (value: (item: ServerSample) => number) => ({
    points: inWindow.map(item => ({ time: item.time, value: value(item) })),
    latest: value(sample), mode, now, span, live,
  });
  const uptime = Math.floor(sample.uptime / 3600);
  return <>
    <div className="telemetry-header">
      <div><h3>Telemetry</h3><p className="hint">{systems[sample.os ?? 'linux'].label} {sample.kernel} · {sample.arch} · Up {uptime}h {Math.floor(sample.uptime / 60) % 60}m</p></div>
      <div className="chart-mode" role="group" aria-label="Graph style">
        <button className="button compact" aria-pressed={mode === 'blocks'} onClick={() => setMode('blocks')}>Blocks</button>
        <button className="button compact" aria-pressed={mode === 'line'} onClick={() => setMode('line')}>Line</button>
      </div>
    </div>
    <div className="telemetry-window">
      <div className="chart-mode" role="group" aria-label="Chart time window">{windows.map(window =>
        <button type="button" key={window.ms} className="button compact" aria-pressed={span === window.ms}
          onClick={() => setSpan(window.ms)}>{window.label}</button>)}</div>
      <small className="hint">{live ? 'Checking every second' : 'Showing last received data'}</small>
    </div>
    <div className="telemetry-grid">
      <Chart title="CPU" {...metrics(item => item.cpu)} unit="%" detail="Processor utilization" />
      <Chart title="Memory" {...metrics(item => ratio(item.memoryUsed, item.memory))} unit="%" detail={`${bytes(sample.memoryUsed)} of ${bytes(sample.memory)}`} />
      <Chart title="Disk" {...metrics(item => ratio(item.diskUsed, item.disk))} unit="%" detail={`${bytes(sample.diskUsed)} of ${bytes(sample.disk)}`} />
      <Chart title="Network" {...metrics(item => (item.rx + item.tx) / 1000)} unit=" kB/s"
        detail={`↓ ${Math.round(sample.rx / 1000)} kB/s · ↑ ${Math.round(sample.tx / 1000)} kB/s`} />
    </div>
    {services ? <div className="service-stack">
      <details><summary><strong>Docker</strong><span>{services.containers.length} containers · {services.docker}</span></summary>
        <Table title="Docker containers" columns={['Container', 'State', 'Health']} rows={services.containers.map(item => ({
          id: item.name, cells: [item.name, item.state, item.health],
        }))} />
      </details>
      <details><summary><strong>Private checks</strong><span>{services.checks.length} checks · {services.config}</span></summary>
        <Table title="Private checks" columns={['Check', 'Protocol', 'Result', 'Latency']} rows={services.checks.map(item => ({
          id: item.name, cells: [item.name, item.type.toUpperCase(), <Pill state={item.up ? 'operational' : 'down'} />, item.latency + ' ms'],
        }))} />
      </details>
    </div> : <p><a className="link-inline" href="/docs#private">Agent setup for Docker and private checks</a></p>}
  </>;
}
