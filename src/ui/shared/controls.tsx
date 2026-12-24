import { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import type { ComponentPropsWithRef, KeyboardEvent, ReactNode } from 'react';

export function Input({ className = '', ...props }: ComponentPropsWithRef<'input'>) {
  return <input {...props} className={'console-input ' + className} />;
}

export function Textarea({ className = '', ...props }: ComponentPropsWithRef<'textarea'>) {
  return <textarea {...props} className={'console-input console-textarea ' + className} />;
}

type Selection = { value: string; activeID?: string; choose(value: string): void };
const SelectionContext = createContext<Selection>({ value: '', choose() {} });

type DropdownProps = {
  children: ReactNode;
  name?: string;
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  'aria-label'?: string;
  onValueChange?(value: string): void;
};

export function Dropdown({ children, name, value, defaultValue = '', disabled, 'aria-label': label, onValueChange }: DropdownProps) {
  const [local, setLocal] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [text, setText] = useState('');
  const root = useRef<HTMLSpanElement>(null);
  const list = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const selected = value ?? local;
  const options = () => Array.from(list.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? []);
  useEffect(() => {
    setText(Array.from(list.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])
      .find(option => option.dataset.value === selected)?.textContent?.replace(/▪$/, '').trim() ?? '');
  }, [children, selected]);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  useEffect(() => {
    if (open && active >= 0) list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  function choose(next: string) {
    if (value === undefined) setLocal(next);
    onValueChange?.(next);
    setOpen(false);
    trigger.current?.focus();
  }

  function start(last = false) {
    const items = options();
    const current = items.findIndex(option => option.dataset.value === selected);
    setActive(current >= 0 ? current : last ? items.length - 1 : 0);
    setOpen(true);
  }

  function keyboard(event: KeyboardEvent<HTMLButtonElement>) {
    const items = options();
    if (event.key === 'Escape' && open) {
      event.stopPropagation();
      event.preventDefault();
      setOpen(false);
    } else if (event.key === 'Tab') setOpen(false);
    else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      if (!open) start(event.key === 'ArrowUp');
      else setActive(event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
        : Math.max(0, Math.min(items.length - 1, active + (event.key === 'ArrowUp' ? -1 : 1))));
    } else if (open && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      const next = items[active]?.dataset.value;
      if (next !== undefined) choose(next);
    } else if (event.key.length === 1 && event.key !== ' ' && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const index = items.findIndex(option => option.textContent?.trim().toLowerCase().startsWith(event.key.toLowerCase()));
      if (index >= 0) { event.preventDefault(); setActive(index); setOpen(true); }
    }
  }

  const activeID = open && active >= 0 ? options()[active]?.id : undefined;
  return <span className="console-select-wrap" ref={root}>
    <button ref={trigger} type="button" role="combobox" className="console-select" disabled={disabled}
      aria-label={label} aria-expanded={open} aria-controls={id} aria-activedescendant={activeID}
      onKeyDown={keyboard} onClick={() => open ? setOpen(false) : start()} onBlur={() => setOpen(false)}>
      <span>{text || 'Choose an option'}</span><span className="console-select-arrow" aria-hidden="true">▾</span>
    </button>
    {name && <input type="hidden" name={name} value={selected} disabled={disabled} />}
    <span ref={list} id={id} role="listbox" className="console-select-menu" hidden={!open}
      onPointerMove={event => {
        if (event.target instanceof HTMLElement) {
          const option = event.target.closest('[role="option"]');
          if (option) setActive(options().indexOf(option as HTMLElement));
        }
      }} data-active={activeID}>
      <SelectionContext.Provider value={{ value: selected, activeID, choose }}>{children}</SelectionContext.Provider>
    </span>
  </span>;
}

export function Option({ value, children }: { value: string; children: ReactNode }) {
  const id = useId();
  const selection = useContext(SelectionContext);
  return <span role="option" id={id} className="console-option" data-value={value} data-highlighted={selection.activeID === id ? '' : undefined}
    aria-selected={selection.value === value} onMouseDown={event => event.preventDefault()}
    onClick={event => { event.preventDefault(); selection.choose(value); }}>
    <span>{children}</span>{selection.value === value && <span aria-hidden="true">▪</span>}
  </span>;
}
