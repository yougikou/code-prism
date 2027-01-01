import React from 'react';

export interface PillOption<T extends string | number> {
  value: T;
  label: React.ReactNode;
  title?: string;
  /** Tailwind classes applied when this option is the selected one. */
  activeClass?: string;
}

interface PillGroupProps<T extends string | number> {
  /** Accessible name of the whole group (also shown as visible caption when `caption` is set). */
  label: string;
  caption?: string;
  options: PillOption<T>[];
  value: T;
  onChange: (value: T) => void;
  title?: string;
}

const DEFAULT_ACTIVE = 'bg-sky-600 text-white shadow-sm';

/**
 * Compact segmented control. The selected option is exposed with aria-pressed
 * and is visually filled so the active state is never ambiguous.
 */
export function PillGroup<T extends string | number>({ label, caption, options, value, onChange, title }: PillGroupProps<T>) {
  return (
    <div className="flex items-center gap-2" role="group" aria-label={label} title={title}>
      {caption && <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">{caption}</span>}
      <div className="inline-flex flex-wrap items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
        {options.map(opt => {
          const selected = opt.value === value;
          return (
            <button
              key={String(opt.value)}
              type="button"
              aria-pressed={selected}
              title={opt.title}
              onClick={() => onChange(opt.value)}
              className={`h-7 min-w-[1.75rem] px-2 inline-flex items-center justify-center gap-1 text-xs font-medium rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                selected
                  ? opt.activeClass ?? DEFAULT_ACTIVE
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
