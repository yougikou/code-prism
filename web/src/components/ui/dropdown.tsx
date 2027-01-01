import { useEffect, useRef, useState, type ReactNode } from 'react';

interface DropdownProps {
  /** Render the trigger button content. */
  trigger: (open: boolean) => ReactNode;
  /** Render the menu; call close() after an item is chosen. */
  children: (close: () => void) => ReactNode;
  align?: 'left' | 'right';
  label: string;
  triggerClassName?: string;
  menuClassName?: string;
}

/** Click-to-open menu with outside-click and Escape dismissal (keyboard and touch friendly). */
export const Dropdown: React.FC<DropdownProps> = ({
  trigger, children, align = 'left', label, triggerClassName = '', menuClassName = '',
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        title={label}
        onClick={() => setOpen(o => !o)}
        className={triggerClassName}
      >
        {trigger(open)}
      </button>
      {open && (
        <div
          role="menu"
          className={`absolute top-full mt-1.5 z-[70] min-w-[180px] max-h-80 overflow-y-auto py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xl ${align === 'right' ? 'right-0' : 'left-0'} ${menuClassName}`}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
};
