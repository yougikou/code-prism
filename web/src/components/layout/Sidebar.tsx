import React, { useState, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { GitCommit, Clock, ChevronLeft, ChevronRight } from 'lucide-react';

interface Run {
  id: string;
  hash: string;
  date: string;
  commit_timestamp?: number;
  message?: string;
}

interface SidebarProps {
  runs: Run[];
  selectedRunId: string | null;
  onRunSelect: (runId: string) => void;
  width: number;
  isCollapsed: boolean;
  onWidthChange: (width: number) => void;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  runs,
  selectedRunId,
  onRunSelect,
  width,
  isCollapsed,
  onWidthChange,
  onToggleCollapse,
}) => {
  const { t } = useTranslation();
  const [isResizing, setIsResizing] = useState(false);

  const startResizing = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  const stopResizing = useCallback(() => setIsResizing(false), []);

  const resize = useCallback(
    (ev: MouseEvent) => {
      if (isResizing && ev.clientX > 180 && ev.clientX < 600) onWidthChange(ev.clientX);
    },
    [isResizing, onWidthChange]
  );

  useEffect(() => {
    window.addEventListener('mousemove', resize);
    window.addEventListener('mouseup', stopResizing);
    return () => {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
    };
  }, [resize, stopResizing]);

  const fullDate = (run: Run) =>
    run.commit_timestamp ? new Date(run.commit_timestamp * 1000).toLocaleString() : run.date;

  return (
    <aside
      aria-label={t('sidebar.runHistory')}
      className="bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 flex flex-col shrink-0 h-full relative transition-[width] duration-200"
      style={{ width: isCollapsed ? 64 : width }}
    >
      <button
        onClick={onToggleCollapse}
        aria-label={isCollapsed ? t('sidebar.expand') : t('sidebar.collapse')}
        title={isCollapsed ? t('sidebar.expand') : t('sidebar.collapse')}
        className="absolute -right-3 top-4 z-50 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-full p-1 text-slate-500 dark:text-slate-300 hover:text-sky-500 dark:hover:text-white shadow-md transition-colors"
      >
        {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>

      {/* Title + count */}
      <div className={`px-4 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2 text-slate-500 dark:text-slate-400 ${isCollapsed ? 'justify-center px-2' : ''}`}>
        <Clock className="w-4 h-4 shrink-0" />
        {!isCollapsed && (
          <>
            <span className="text-xs font-bold uppercase tracking-wider">{t('sidebar.runHistory')}</span>
            <span className="ml-auto text-xs rounded-full bg-slate-100 dark:bg-slate-700 px-2 py-0.5 tabular-nums">{runs.length}</span>
          </>
        )}
      </div>

      <ul className="flex-1 overflow-y-auto px-2 py-2 space-y-1 custom-scrollbar overflow-x-hidden">
        {runs.length === 0 && !isCollapsed && (
          <li className="px-3 py-6 text-center text-xs text-slate-400">{t('sidebar.empty')}</li>
        )}
        {runs.map((run, idx) => {
          const selected = selectedRunId === run.id;
          return (
            <li key={run.id}>
              <button
                onClick={() => onRunSelect(run.id)}
                aria-current={selected ? 'true' : undefined}
                title={`${run.hash}${run.message ? ` — ${run.message}` : ''}\n${fullDate(run)}`}
                className={`w-full text-left rounded-lg border transition-colors ${isCollapsed ? 'p-2 flex justify-center' : 'p-2.5'} ${
                  selected
                    ? 'bg-sky-50 dark:bg-sky-500/10 border-sky-300 dark:border-sky-500/50 border-l-4'
                    : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-700/50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <GitCommit className={`w-4 h-4 shrink-0 ${selected ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400'}`} />
                  {!isCollapsed && (
                    <>
                      <span className={`font-mono text-sm font-semibold truncate ${selected ? 'text-sky-900 dark:text-sky-100' : 'text-slate-700 dark:text-slate-300'}`}>
                        {run.hash}
                      </span>
                      {idx === 0 && (
                        <span className="text-[10px] rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5">
                          {t('sidebar.latest')}
                        </span>
                      )}
                      <span className="ml-auto text-xs text-slate-400 shrink-0">
                        {run.commit_timestamp ? new Date(run.commit_timestamp * 1000).toLocaleDateString() : ''}
                      </span>
                    </>
                  )}
                </div>
                {!isCollapsed && run.message && (
                  <p className="mt-1 pl-6 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{run.message}</p>
                )}
                {!isCollapsed && (
                  <p className="mt-0.5 pl-6 text-[11px] text-slate-400 dark:text-slate-500 truncate">{run.date}</p>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {!isCollapsed && (
        <div
          role="separator"
          aria-orientation="vertical"
          className="absolute right-0 top-0 bottom-0 w-1 cursor-ew-resize hover:bg-sky-500/50 transition-colors z-40"
          onMouseDown={startResizing}
        />
      )}
    </aside>
  );
};
