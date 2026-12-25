import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BlockGraph, type GraphTone } from '../BlockGraph';

export type Point = {
  key?: string | number;
  marker?: boolean;
  level: number | null;
  tone: GraphTone;
  stamp: string;
  rows: [string, string | number][];
};
export function stamp(time: number, end?: number) {
  const format = (t: number) => new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
  return format(time) + (end ? ' – ' + format(end) : '');
}
export function Ranges<T extends string|number>({options,value,onChange}: {
  options: readonly (readonly [T,string])[]; value:T; onChange:(t:T)=>void;
}) {
  const primary = options.filter(([,label])=>options.length<=4 || ['Live','1h','24h','7d'].includes(label));
  const more = options.filter(o=>!primary.includes(o));
  return <div className="time-picker"  role="group" aria-label="Graph timeframe">
    {primary.map(([key,label]) => <button type="button" key={key} aria-pressed={value===key} onClick={()=>onChange(key)}>{label}</button>)}
    {!!more.length && <select aria-label="More timeframes" value={more.some(([v])=>v===value)?String(value):''}
      onChange={e=>{const option=more.find(([v])=>String(v)===e.target.value);if(option)onChange(option[0]);}}>
      <option value="" disabled>More</option>
      {more.map(([key,label])=><option key={key} value={key}>{label}</option>)}
    </select>}
  </div>;
}

export function Chart({points,label,className='',line=false,animate=false}: {
  points:Point[];label:string;className?:string;line?:boolean;animate?:boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const [active,setActive] = useState<number|null>(null);
  const last = points.length-1;
  const index = Math.max(0,Math.min(active ?? last,last));
  const point = points[index];
  const visible = active !== null && !!point;
  useLayoutEffect(()=>{
    if(!visible || !tip.current || !root.current) return;
    const node = root.current, box = tip.current;
    const fit = () => {
      const r = node.getBoundingClientRect();
      const x = r.left + r.width*(index+(line ? .5 : .375))/points.length;
      const y = r.top-box.offsetHeight-9;
      box.style.left = Math.max(8,Math.min(x-box.offsetWidth/2,innerWidth-box.offsetWidth-8))+'px';
      box.style.top = Math.max(8,Math.min(y >= 8 ? y : r.bottom+9,innerHeight-box.offsetHeight-8))+'px';
    };
    if(box.showPopover && !box.matches(':popover-open')) box.showPopover();
    fit();
    const dismiss = (e:Event) => { if(!node.contains(e.target as Node)) setActive(null); };
    document.addEventListener('pointerdown',dismiss);
    window.addEventListener('resize',fit);
    window.addEventListener('scroll',dismiss,true);
    return ()=>{
      document.removeEventListener('pointerdown',dismiss);
      window.removeEventListener('resize',fit);
      window.removeEventListener('scroll',dismiss,true);
    };
  },[visible,index,point,line,points.length]);
  if(!point) return <small>No readings</small>;
  const inspect = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect=e.currentTarget.getBoundingClientRect();
    setActive(Math.max(0,Math.min(last,Math.floor((e.clientX-rect.left)*points.length/rect.width))));
  };
  const x = (i:number) => (i+.5)*160/points.length;
  const y = (i:number) => 48-4.6*(points[i].level ?? 0);
  return <div ref={root} className={'inspect-chart '+className} tabIndex={0} role="slider" aria-label={label}
    aria-valuemin={1} aria-valuemax={last+1} aria-valuenow={index+1}
    aria-valuetext={[point.stamp,...point.rows.map(row=>row.join(' '))].join(', ')}
    onFocus={()=>setActive(v=>v ?? last)} onBlur={()=>setActive(null)}
    onPointerDown={inspect} onPointerMove={e=>{if(e.pointerType==='mouse')inspect(e)}}
    onPointerLeave={e=>{if(e.pointerType==='mouse')setActive(null)}}
    onKeyDown={e=>{
      const keys: Record<string,number> = {ArrowRight:index+1,ArrowUp:index+1,ArrowLeft:index-1,ArrowDown:index-1,Home:0,End:last};
      if(e.key==='Escape' && visible){e.preventDefault();setActive(null)}
      if(Object.hasOwn(keys,e.key)){e.preventDefault();setActive(Math.max(0,Math.min(last,keys[e.key])))}
    }}>
    {line ? <svg className="metric-line" viewBox="0 0 160 50" preserveAspectRatio="none" aria-hidden="true">
      {points.map((p,i)=> p.level==null ? null : <g key={i} data-tone={p.tone} opacity={visible && index!==i ? .56 : 1}>
        {i>0 && points[i-1].level!=null && <line x1={x(i-1)} y1={y(i-1)} x2={x(i)} y2={y(i)}/>}
        <circle cx={x(i)} cy={y(i)} r={visible && index===i?2:1.15}/>
      </g>)}
    </svg> : <BlockGraph columns={points} animate={animate} active={visible ? index : undefined}/>}
    {points.map((p,i)=>p.marker && <span key={i} aria-hidden="true" className="deployment-marker"
      style={{left:(i+.375)*100/points.length+'%'}}/>)}
    {visible && root.current && createPortal(<div className="reading-tip" popover="manual" ref={tip} aria-hidden="true">
      {point.stamp && <strong>{point.stamp}</strong>}
      {point.rows.map(([name,value])=><div key={name}><span>{name}</span><b>{value}</b></div>)}
    </div>, root.current.closest('dialog') ?? document.body)}
  </div>;
}
