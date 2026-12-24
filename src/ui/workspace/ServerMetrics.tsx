import { BlockGraph, usageTone } from '../shared/BlockGraph';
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

function Chart({ title, points, latest, unit, detail, mode, live }: {
  title: string; points: Point[]; latest: number; unit: string; detail: string; mode: Mode; live: boolean;
}) {
  const max = Math.max(unit === '%' ? 100 : 1, latest, ...points.map(point => point.value));
  const tone = (value: number) => unit === '%' ? usageTone(value) : 'neutral';
  const format = (value: number) => (unit === '%' ? Math.floor(value * 10) / 10 : Math.round(value)) + unit;
  const state = { healthy: 'Normal', degraded: 'Warning', down: 'Critical', neutral: 'Rate' };
  const caption = (point: Point) => [time(point.time), format(point.value), state[tone(point.value)]].join(' · ');
  const x = (index: number) => 2 + index * 156 / Math.max(1, points.length - 1);
  const y = (value: number) => 48 - 46 * value / max;
  const label = title + ' · ' + format(latest) + ' · ' + state[tone(latest)] + ' · newest sample on the right';
  return <section className="card metric-tile">
    <header><h3>{title}</h3><strong data-tone={tone(latest)}>{format(latest)}</strong></header>
    <p className="hint">{detail}</p>
    {mode === 'blocks' ? <BlockGraph className="metric-plot" animate={live}
      label={label}
      columns={points.map((point, index) => ({
        key: point.time + ':' + points.slice(0, index).filter(other => other.time === point.time).length,
        title: caption(point), tone: tone(point.value), level: point.value / max * 10,
      }))} /> : <svg className="metric-plot metric-line" viewBox="0 0 160 50" preserveAspectRatio="none"
      role="img" aria-label={label}>
      {points.map((point, index) => <g key={index} data-tone={tone(point.value)}>
        <title>{caption(point)}</title>
        {index > 0 && <line x1={x(index - 1)} y1={y(points[index - 1].value)} x2={x(index)} y2={y(point.value)} />}
        <circle cx={x(index)} cy={y(point.value)} r={1.25} />
      </g>)}
    </svg>}
    <footer><span>{points.length} {points.length === 1 ? 'sample' : 'samples'}</span><span>{time(points.at(-1)?.time)}</span></footer>
  </section>;
}

export function ServerMetrics({ sample, history, live }: {
  sample: ServerSample; history: ServerSample[]; live: boolean;
}) {
  const [mode, setMode] = useState<Mode>('blocks');
  const [span, setSpan] = useState(0);
  const services = sample.services;
  const inWindow = span === 0 ? history.slice(-24) : history.filter(item => item.time >= sample.time - span && item.time <= sample.time);
  const metrics = (value: (item: ServerSample) => number) => ({
    points: inWindow.map(item => ({ time: item.time, value: value(item) })),
    latest: value(sample), mode, live,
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
    <div className="metric-key" aria-label="Graph colors">
      <span data-tone="healthy">Normal &lt;70%</span>
      <span data-tone="degraded">Warning 70–89.9%</span>
      <span data-tone="down">Critical ≥90%</span>
      <span data-tone="neutral">Network rate</span>
    </div>
    <div className="telemetry-grid">
      <Chart title="CPU" {...metrics(item => item.cpu)} unit="%" detail="Processor utilization" />
      <Chart title="Memory" {...metrics(item => ratio(item.memoryUsed, item.memory))} unit="%" detail={`${bytes(sample.memoryUsed)} of ${bytes(sample.memory)}`} />
      <Chart title="Disk" {...metrics(item => ratio(item.diskUsed, item.disk))} unit="%" detail={`${bytes(sample.diskUsed)} of ${bytes(sample.disk)}`} />
      <Chart title="Network" {...metrics(item => (item.rx + item.tx) / 1000)} unit=" kB/s"
        detail={`↓ ${Math.round(sample.rx / 1000)} kB/s · ↑ ${Math.round(sample.tx / 1000)} kB/s`} />
    </div>
    <div className="telemetry-window">
      <div className="chart-mode" role="group" aria-label="Chart time window">{[{ label: 'Last 24', ms: 0 }, ...windows].map(window =>
        <button type="button" key={window.ms} className="button compact" aria-pressed={span === window.ms}
          onClick={() => setSpan(window.ms)}>{window.label}</button>)}</div>
      <small className="hint">{live ? 'Newest on the right' : 'Showing last received data'}</small>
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
