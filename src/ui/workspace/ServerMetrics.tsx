import { systems } from './installation';
import { useState } from 'react';
import type { ServerSample } from '../shared/contracts';
import { Pill, Table, time } from '../shared/components';

type Mode = 'bars' | 'line';
type Point = { time: number; value: number };

const ratio = (used: number, total: number) => total > 0 ? 100 * used / total : 0;
const bytes = (value: number) => new Intl.NumberFormat(undefined, {
  style: 'unit', unit: 'gigabyte', maximumFractionDigits: 1,
}).format(value / 1e9);

const windows = [{ label: '1 min', ms: 60_000 }, { label: '5 min', ms: 300_000 }, { label: '10 min', ms: 600_000 }];

function Chart({ title, points, latest, unit, detail, mode }: {
  title: string; points: Point[]; latest: number; unit: string; detail: string; mode: Mode;
}) {
  const max = Math.max(unit === '%' ? 100 : 1, latest, ...points.map(point => point.value));
  const slot = 200 / Math.max(1, points.length);
  const width = Math.min(slot * .82, 32);
  const center = (index: number) => slot * (index + .5);
  const height = (value: number) => value <= 0 ? 0 : Math.max(.8, 44 * value / max);
  const first = points[0];
  const last = points.at(-1);
  return <section className="card metric-tile">
    <header><h3>{title}</h3><strong>{Math.round(latest)}{unit}</strong></header>
    <p className="hint">{detail}</p>
    <svg className="metric-plot" viewBox="0 0 200 50" preserveAspectRatio="none"
      role="img" aria-label={title + (mode === 'bars' ? ' bar chart' : ' line chart') + ' in report order'}>
      <path className="metric-gridlines" d="M0 4h200 M0 26h200 M0 48h200" />
      {mode === 'bars' ? points.map(({ time: stamp, value }, index) =>
        <rect key={stamp + ':' + index} className="metric-bar" x={center(index) - width / 2}
          y={48 - height(value)} width={width} height={height(value)} rx={.8}>
          <title>{time(stamp)} · {Math.round(value)}{unit}</title>
        </rect>) : <>
        <polyline className="metric-series" points={points.map((point, index) =>
          `${center(index)},${48 - height(point.value)}`).join(' ')} />
        {last && <circle className="metric-point" cx={center(points.length - 1)} cy={48 - height(last.value)} r={1.5} />}
      </>}
    </svg>
    <footer><span>{first ? time(first.time) : 'No reports in this window'}</span>
      {points.length > 1 && <span>{last && time(last.time)}</span>}</footer>
  </section>;
}

export function ServerMetrics({ sample, history, live }: {
  sample: ServerSample; history: ServerSample[]; live: boolean;
}) {
  const [mode, setMode] = useState<Mode>('bars');
  const [span, setSpan] = useState(windows[1].ms);
  const services = sample.services;
  const inWindow = history.filter(item => item.time >= sample.time - span && item.time <= sample.time);
  const metrics = (value: (item: ServerSample) => number) => ({
    points: inWindow.map(item => ({ time: item.time, value: value(item) })),
    latest: value(sample), mode,
  });
  const uptime = Math.floor(sample.uptime / 3600);
  return <>
    <div className="telemetry-header">
      <div><h3>Telemetry</h3><p className="hint">{systems[sample.os ?? 'linux'].label} {sample.kernel} · {sample.arch} · Up {uptime}h {Math.floor(sample.uptime / 60) % 60}m</p></div>
      <div className="chart-mode" role="group" aria-label="Graph style">
        <button className="button compact" aria-pressed={mode === 'bars'} onClick={() => setMode('bars')}>Bars</button>
        <button className="button compact" aria-pressed={mode === 'line'} onClick={() => setMode('line')}>Line</button>
      </div>
    </div>
    <div className="telemetry-window">
      <div className="chart-mode" role="group" aria-label="Chart time window">{windows.map(window =>
        <button type="button" key={window.ms} className="button compact" aria-pressed={span === window.ms}
          onClick={() => setSpan(window.ms)}>{window.label}</button>)}</div>
      <small className="hint">{live ? 'Agent reports in order' : 'Showing last received data'}</small>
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
