import { BlockGraph, usageTone } from '../shared/BlockGraph';

export function FeatureTrace() {
  return <BlockGraph columns={Array.from({ length: 24 }, (_, index) => {
    const down = index === 7 || index === 8 || index === 16;
    return { level: down ? 1 : 10, tone: down ? 'down' : 'healthy' };
  })} />;
}

export function ResourceMeters() {
  return <div className="illustration" id="meters">{([['CPU', 32], ['Memory', 66], ['Disk', 48]] as const).map(([name, value]) =>
    <div className="meter" key={name}><b>{name}</b>
      <BlockGraph columns={Array.from({ length: 24 }, (_, index) => {
        const percent = value + (name === 'Disk' ? 0 : 10 * Math.sin((index - 23) * .6));
        return { level: percent / 10, tone: usageTone(percent) };
      })} />{value}%
    </div>)}</div>;
}
