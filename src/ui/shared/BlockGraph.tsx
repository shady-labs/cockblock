export type GraphTone = 'healthy' | 'degraded' | 'down' | 'neutral';

export function usageTone(percent: number): GraphTone {
  if (!Number.isFinite(percent) || percent < 0) return 'neutral';
  return percent >= 90 ? 'down' : percent >= 70 ? 'degraded' : 'healthy';
}

type Column = {
  level: number | null;
  title?: string;
  tone: GraphTone;
  key?: string | number;
};

// PR #3 geometry. One column per observation, six units of ink in an eight-unit slot.
const stacks = Array.from({ length: 11 }, (_, count) =>
  Array.from({ length: count }, (_, row) => 'M0 ' + (45 - row * 5) + 'h6v4H0Z').join(''));

export function BlockGraph({ columns, label, active, className = '', animate = false }: {
  columns: Column[];
  label?: string;
  active?: number;
  className?: string;
  animate?: boolean;
}) {
  return <svg className={'block-graph ' + className} viewBox={'0 0 ' + Math.max(1, columns.length) * 8 + ' 50'}
    preserveAspectRatio="none" role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label || undefined}>
    {columns.map(({ level, tone, title, key }, index) => {
      if (level == null) return null;
      const latest = index === columns.length - 1;
      const count = Math.min(10, Math.max(0, Math.ceil(level)));
      return <g key={key ?? index} transform={'translate(' + index * 8 + ' 0)'}
        className={latest ? 'is-latest' + (animate ? ' drop' : '') : undefined} data-tone={tone} opacity={active !== undefined && index !== active ? .53 : undefined}>
        {title && <title>{title}</title>}
        <path className="block-idle" d={stacks[10]} />
        <path className="block-lit" d={stacks[count]} />
      </g>;
    })}
  </svg>;
}
