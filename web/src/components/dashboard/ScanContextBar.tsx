import React from 'react';
import { useTranslation } from 'react-i18next';
import { Clock, FolderGit2, GitBranch, GitCommit, GitGraph, History, Layers, Play } from 'lucide-react';

export interface ScanContextRun {
  id: string;
  hash: string;
  date: string;
  commit_timestamp?: number;
  base_commit_hash?: string;
}

interface ScanContextBarProps {
  project: string;
  mode: 'snapshot' | 'diff';
  run: ScanContextRun | undefined;
  runCount: number;
  isLatest: boolean;
  onGoToExecute: () => void;
}

const formatTime = (value: string | number | undefined, seconds = false): string | null => {
  if (value === undefined || value === '') return null;
  const d = new Date(seconds ? Number(value) * 1000 : value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString();
};

const Fact: React.FC<{ icon: React.ReactNode; label: string; title?: string; children: React.ReactNode }> = ({ icon, label, title, children }) => (
  <div className="flex items-center gap-2 min-w-0" title={title}>
    <span className="text-slate-400 shrink-0">{icon}</span>
    <span className="flex flex-col leading-tight min-w-0">
      <span className="text-[10px] uppercase tracking-wide text-slate-400">{label}</span>
      <span className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">{children}</span>
    </span>
  </div>
);

/** Shows which project / scan / commit / mode every number on the page belongs to. */
export const ScanContextBar: React.FC<ScanContextBarProps> = ({ project, mode, run, runCount, isLatest, onGoToExecute }) => {
  const { t } = useTranslation();
  const ModeIcon = mode === 'diff' ? GitGraph : Layers;
  const commitTime = run ? formatTime(run.commit_timestamp, true) : null;
  const scanTime = run ? formatTime(run.date) : null;

  return (
    <section
      aria-label={t('dashboardUi.scanContext')}
      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-3"
    >
      <Fact icon={<FolderGit2 className="w-4 h-4" />} label={t('dashboardUi.project')}>{project}</Fact>
      <Fact
        icon={<ModeIcon className="w-4 h-4" />}
        label={t('dashboardUi.mode')}
        title={mode === 'diff' ? t('dashboardUi.modeDiffHint') : t('dashboardUi.modeSnapshotHint')}
      >
        <span className={`inline-flex items-center px-1.5 rounded text-xs ${mode === 'diff' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300' : 'bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-300'}`}>
          {mode === 'diff' ? t('header.diff') : t('header.snapshot')}
        </span>
      </Fact>
      {run ? (
        <>
          <Fact icon={<GitCommit className="w-4 h-4" />} label={t('dashboardUi.commit')} title={t('dashboardUi.commitHint')}>
            <span className="font-mono">{run.hash}</span>
            {isLatest && (
              <span className="ml-2 px-1.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                {t('dashboardUi.latest')}
              </span>
            )}
          </Fact>
          {mode === 'diff' && run.base_commit_hash && (
            <Fact icon={<GitBranch className="w-4 h-4" />} label={t('dashboardUi.baseCommit')} title={t('dashboardUi.baseCommitHint')}>
              <span className="font-mono">{run.base_commit_hash.substring(0, 7)}</span>
            </Fact>
          )}
          {commitTime && <Fact icon={<Clock className="w-4 h-4" />} label={t('dashboardUi.commitTime')}>{commitTime}</Fact>}
          {scanTime && <Fact icon={<Clock className="w-4 h-4" />} label={t('dashboardUi.scannedAt')} title={t('dashboardUi.scannedAtHint')}>{scanTime}</Fact>}
        </>
      ) : (
        <span className="text-sm text-slate-500 dark:text-slate-400">{t('dashboardUi.noRunSelected')}</span>
      )}
      <Fact icon={<History className="w-4 h-4" />} label={t('dashboardUi.scanCount')}>{runCount}</Fact>

      <button
        type="button"
        onClick={onGoToExecute}
        title={t('dashboardUi.goToScanHint')}
        className="ml-auto h-9 px-3 inline-flex items-center gap-2 rounded-lg border border-sky-600 text-sky-700 dark:text-sky-300 dark:border-sky-500 text-sm font-medium hover:bg-sky-50 dark:hover:bg-sky-900/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
      >
        <Play className="w-4 h-4" />
        {t('dashboardUi.goToScan')}
      </button>
    </section>
  );
};
