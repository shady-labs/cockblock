import { useEffect, useState } from 'react';
import { usePreferences } from '../shared/preferences';

const examples = {
  monitors: [['Production API', 'HTTP', '84 ms'], ['Storefront', 'HTTP', '122 ms'], ['PostgreSQL', 'TCP', '36 ms'], ['Daily backup', 'Heartbeat', 'On time']],
  infrastructure: [['api-mumbai', 'CPU', '34%'], ['db-london', 'CPU', '52%'], ['cache-singapore', 'CPU', '28%'], ['jobs-berlin', 'CPU', '19%']],
  alerts: [['On-call', 'Webhook', 'Delivered'], ['Infrastructure', 'Webhook', 'Enabled'], ['Storefront', 'Webhook', 'Enabled'], ['Daily backup', 'Webhook', 'Enabled']],
  status: [['Production API', 'Monitor', 'Public'], ['Storefront', 'Monitor', 'Public'], ['File storage', 'Manual', 'Public'], ['Email delivery', 'Manual', 'Public']],
};
const labels = { monitors: 'Monitors', infrastructure: 'Servers', alerts: 'Alerts', status: 'Status' };
type Section = keyof typeof examples;
type Sample = { ms: number; failed: boolean };

function latency(index: number) {
  const base = 71 + 13 * Math.sin(index * 1.8) + 16 * Math.cos(index * .42) + 10 * Math.sin(index * .21);
  return Math.round(base + 139 * Math.exp(-((index % 60 - 18) ** 2) / 5) + 79 * Math.exp(-((index % 60 - 42) ** 2) / 13));
}

const initial = Array.from({ length: 60 }, (_, index) => ({ ms: latency(index), failed: false }));
function record(samples: Sample[], tick: number, failed: boolean, count = 1) {
  return [...samples.slice(count), ...Array.from({ length: count }, (_, index) => ({
    ms: failed ? 358 + (tick + index) % 9 * 7 : latency(60 + tick + index), failed,
  }))];
}

export function Preview() {
  const [section, setSection] = useState<Section>('monitors');
  const [trace, setTrace] = useState({ samples: initial, tick: 0, failed: false, notice: '' });
  const theme = usePreferences(state => state.theme);
  const setTheme = usePreferences(state => state.setTheme);
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      setTrace(current => ({ ...current, samples: record(current.samples, current.tick, current.failed), tick: current.tick + 1 }));
    }, 1800);
    return () => window.clearInterval(timer);
  }, []);
  const { samples, failed, notice } = trace;
  const last = samples[samples.length - 1];
  const scale = Math.max(240, ...samples.map(sample => sample.ms));
  return <section className="showcase" aria-label="Interactive product preview">
    <div className={failed ? 'stage outage' : 'stage'}>
      <div className="stage-top"><span><i /> orbit-labs / demo</span><div className="switch">
        <button aria-pressed={theme === 'light'} onClick={() => setTheme('light')}>Light</button>
        <button aria-pressed={theme === 'graphite'} onClick={() => setTheme('graphite')}>Graphite</button>
      </div></div>
      <div className="readout"><div>GET /health <span id="code">{failed ? '503 unavailable' : '200 OK'}</span></div><strong id="latency">{last.ms} ms</strong></div>
      <div className="graph" aria-hidden="true"><svg viewBox="0 0 600 128" preserveAspectRatio="none">
        {samples.map((sample, index) => <path key={index} className={sample.failed ? 'failed' : 'pass'} d={`M${index * 10 + 5} 128v-${Math.min(126, Math.max(6, Math.round(sample.ms / scale * 21) * 6))}`} />)}
      </svg></div>
      <div className="scale"><span>Last 60 checks</span><span>Simulated</span></div>
      <nav aria-label="Preview sections">{(Object.keys(labels) as Section[]).map(key =>
        <button key={key} aria-pressed={section === key} onClick={() => setSection(key)}>{labels[key]}</button>)}</nav>
      <div id="signals">{examples[section].map(([name, type, value], index) => {
        const issue = failed && index === 0;
        const status = section === 'alerts' ? (issue ? 'delivered' : 'enabled') : issue ? 'down' : 'up';
        const detail = issue ? { monitors: '503', infrastructure: '96%', alerts: 'Outage', status: 'Incident' }[section]
          : section === 'monitors' && index === 0 ? last.ms + ' ms' : value;
        return <div className={issue ? 'signal issue' : 'signal'} key={name}><strong><i />{name}</strong><small>{type}</small><span>{detail}</span><b>{status}</b></div>;
      })}</div>
      <div className="pane-footer"><button id="drill" onClick={() => setTrace(current => ({
        samples: record(current.samples, current.tick, !current.failed, 3),
        tick: current.tick + 3,
        failed: !current.failed,
        notice: current.failed ? 'API up → Recovery sent → Incident resolved' : 'API down → Alert sent → Incident opened',
      }))}>{failed ? 'Restore API' : 'Simulate outage'}</button><a href={`/demo${failed ? '?outage=1' : ''}#${section}`}>Full demo ↗</a></div>
    </div>
    <div id="result" role="status">{notice}</div>
  </section>;
}

export function FeatureTrace() {
  return <svg viewBox="0 0 440 54" aria-hidden="true" preserveAspectRatio="none">
    <path className="trace" d="M0 10H125L135 44H145L155 10H295L305 44L315 10H440" />
  </svg>;
}

export function ResourceMeters() {
  return <div className="illustration" id="meters">{[['CPU', 32], ['Memory', 66], ['Disk', 48]].map(([name, value]) =>
    <div className="meter" key={name}><b>{name}</b><svg viewBox="0 0 250 16" preserveAspectRatio="none" aria-hidden="true">
      <path stroke="var(--line-strong)" strokeWidth="16" strokeDasharray="3 2" d="M0 8H250" />
      <path stroke="currentColor" strokeWidth="16" strokeDasharray="3 2" d={`M0 8H${Number(value) * 2.5}`} />
    </svg>{value}%</div>)}</div>;
}
