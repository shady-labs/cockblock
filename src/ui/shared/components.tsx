import { Textarea } from './controls';
import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { brandName } from './brand';
import { errorMessage } from './http';

export const stateNames: Record<string, string> = {
  stale: 'Stale', operational: 'Operational', degraded: 'Degraded', down: 'Down', pending: 'Pending',
  maintenance: 'Under maintenance', paused: 'Paused', investigating: 'Investigating',
  identified: 'Identified', monitoring: 'Monitoring', resolved: 'Resolved', online: 'Online',
  offline: 'Offline', warning: 'High usage', attention: 'Needs attention',
};

export function Brand({ href = '/' }: { href?: string }) {
  return <a href={href} className="brand"><span className="brand-mark" aria-hidden="true" />{brandName}</a>;
}

export function Loading({ label, inline = false }: { label?: string; inline?: boolean }) {
  return <div className={'pixel-loader' + (inline ? ' inline-loader' : ' screen-loader')} role="status">
    <span className="pixel-bot" aria-hidden="true" />
    <span>{label ?? <><strong>{brandName}</strong> is loading…</>}</span>
  </div>;
}

export function Pill({ state, children }: { state: string; children?: ReactNode }) {
  const tone = { online: 'operational', offline: 'down', warning: 'degraded', attention: 'degraded' }[state] ?? state;
  return <span className={'pill ' + tone}>{children ?? stateNames[state] ?? state}</span>;
}

export function Heading({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return <header className="page-title"><div><h1 className="page-heading">{title}</h1><p>{description}</p></div>{children}</header>;
}

export function Table({ title, columns, rows }: {
  title: string; columns: string[]; rows: { id: string; cells: ReactNode[] }[];
}) {
  return <section className="card">
    <div className="table-header"><h2 className="card-title">{title}</h2><span className="metric">{rows.length}</span></div>
    {rows.length ? <div className="table-wrap"><table className="data-table" aria-label={title}>
      <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
      <tbody>{rows.map(({ id, cells }) => <tr key={id}>{cells.map((cell, index) => <td key={columns[index]}>
        <span className="cell-label">{columns[index]}</span><div className="cell-value">{cell}</div>
      </td>)}</tr>)}</tbody>
    </table></div> : <p className="card-body hint">No records yet.</p>}
  </section>;
}

export function Modal({ title, close, children }: { title: string; close(): void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const element = ref.current;
    element?.showModal();
    return () => { if (element?.open) element.close(); };
  }, []);
  return <dialog ref={ref} aria-labelledby={id} onCancel={event => { event.preventDefault(); close(); }}>
    <div className="dialog-header"><h2 id={id}>{title}</h2>
      <button className="icon-button" type="button" onClick={close} aria-label="Close">×</button></div>
    <div className="dialog-body">{children}</div>
  </dialog>;
}

export function ActionForm({ submit, label, children, close }: {
  submit(data: FormData): Promise<void>; label: string; children: ReactNode; close?(): void;
}) {
  const inFlight = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const data = new FormData(event.currentTarget);
    inFlight.current = true;
    setPending(true);
    setError('');
    try { await submit(data); }
    catch (failure) { setError(errorMessage(failure)); }
    finally { inFlight.current = false; setPending(false); }
  }
  return <form onSubmit={onSubmit}>
    {children}
    {error && <p className="error-message" role="alert">{error}</p>}
    <div className="actions end">
      {close && <button type="button" className="button quiet" onClick={close}>Cancel</button>}
      <button className="button primary" disabled={pending}>{pending ? 'Working…' : label}</button>
    </div>
  </form>;
}

export const field = (data: FormData, name: string) => String(data.get(name) ?? '');
export const time = (value?: number | null) => value ? new Date(Number(value)).toLocaleString() : 'Never';

export function CopyValue({ label, value }: { label: string; value: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [notice, setNotice] = useState('');
  return <><label>{label}<Textarea ref={ref} readOnly value={value} rows={3} /></label>
    <button className="button secondary" onClick={async () => {
      try { await navigator.clipboard.writeText(value); setNotice('Copied'); }
      catch { ref.current?.select(); setNotice('Select and copy this value manually.'); }
    }}>Copy</button> <span role="status">{notice}</span></>;
}
