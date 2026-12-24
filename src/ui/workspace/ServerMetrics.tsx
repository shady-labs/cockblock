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

function Chart({ title, points, unit, detail, mode }: {
  title: string; points: Point[]; unit: string; detail: string; mode: Mode;
}) {
  const max = Math.max(unit === '%' ? 100 : 1, ...points.map(point => point.value));
  const latest = points.at(-1)?.value ?? 0;
  const segments = 10;
  return <section className="card metric-tile">
    <header><h3>{title}</h3><strong>{Math.round(latest)}{unit}</strong></header>
    <p className="hint">{detail}</p>
    {mode === 'blocks' ? <svg className="metric-plot" viewBox={`0 0 ${points.length * 8} 50`}
      preserveAspectRatio="none" role="img" aria-label={title + ' block graph, newest sample on the right'}>
      {points.map(({ time: stamp, value }, index) => {
        const filled = Math.min(segments, Math.max(0, Math.ceil(value / max * segments)));
        return <g key={stamp + ':' + points.slice(0, index).filter(point => point.time === stamp).length}
          className={index === points.length - 1 ? 'metric-blocks is-latest' : 'metric-blocks'}>
          <title>{time(stamp)} · {Math.round(value)}{unit}</title>
          {Array.from({ length: segments }, (_, row) => <rect key={row} x={index * 8} y={45 - row * 5}
            width={6} height={4} className={row < filled ? 'block-lit' : 'block-idle'} />)}
        </g>;
      })}
    </svg> : <svg className="metric-plot metric-line" viewBox="0 0 160 50" preserveAspectRatio="none"
      role="img" aria-label={title + ' line graph, newest sample on the right'}>
      <polyline points={points.map(({ value }, index) =>
        `${2 + index * 156 / Math.max(1, points.length - 1)},${48 - 46 * value / max}`).join(' ')} />
    </svg>}
    <footer><span>{points.length} samples</span><span>{time(points.at(-1)?.time)}</span></footer>
  </section>;
}

export function ServerMetrics({ sample, history }: { sample: ServerSample; history: ServerSample[] }) {
  const [mode, setMode] = useState<Mode>('blocks');
  const services = sample.services;
  const points = (value: (item: ServerSample) => number) => history.slice(-24).map(item => ({ time: item.time, value: value(item) }));
  const uptime = Math.floor(sample.uptime / 3600);
  return <>
    <div className="telemetry-header">
      <div><h3>Telemetry</h3><p className="hint">{systems[sample.os ?? 'linux'].label} {sample.kernel} · {sample.arch} · Up {uptime}h {Math.floor(sample.uptime / 60) % 60}m</p></div>
      <div className="chart-mode" role="group" aria-label="Graph style">
        <button className="button compact" aria-pressed={mode === 'blocks'} onClick={() => setMode('blocks')}>Blocks</button>
        <button className="button compact" aria-pressed={mode === 'line'} onClick={() => setMode('line')}>Line</button>
      </div>
    </div>
    <div className="telemetry-grid">
      <Chart title="CPU" points={points(item => item.cpu)} unit="%" detail="Processor utilization" mode={mode} />
      <Chart title="Memory" points={points(item => ratio(item.memoryUsed, item.memory))} unit="%" detail={`${bytes(sample.memoryUsed)} of ${bytes(sample.memory)}`} mode={mode} />
      <Chart title="Disk" points={points(item => ratio(item.diskUsed, item.disk))} unit="%" detail={`${bytes(sample.diskUsed)} of ${bytes(sample.disk)}`} mode={mode} />
      <Chart title="Network" points={points(item => (item.rx + item.tx) / 1000)} unit=" kB/s"
        detail={`↓ ${Math.round(sample.rx / 1000)} kB/s · ↑ ${Math.round(sample.tx / 1000)} kB/s`} mode={mode} />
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
