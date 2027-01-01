import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle2, Cpu, FileSearch, FileText, PlayCircle, Puzzle, XCircle } from 'lucide-react';
import type { ExecutionOutcome, ScanSummary } from '@/services/data';

type Tone = 'neutral' | 'ok' | 'warn' | 'bad';

const TONE: Record<Tone, string> = {
  neutral: 'border-slate-200 dark:border-slate-700 text-sky-600 dark:text-sky-400',
  ok: 'border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400',
  warn: 'border-amber-300 dark:border-amber-700 bg-amber-50/60 dark:bg-amber-900/10 text-amber-600 dark:text-amber-400',
  bad: 'border-red-300 dark:border-red-700 bg-red-50/60 dark:bg-red-900/10 text-red-600 dark:text-red-400',
};

const Kpi: React.FC<{ icon: React.ReactNode; label: string; value: number; hint: string; tone: Tone }> = ({ icon, label, value, hint, tone }) => (
  <div title={hint} className={`rounded-xl border bg-white dark:bg-slate-800/50 p-3 ${TONE[tone]}`}>
    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
      {icon}
      <span className="truncate">{label}</span>
    </div>
    <div className="mt-1 text-2xl font-bold tabular-nums">{value.toLocaleString()}</div>
  </div>
);

const countProblems = (summary: ScanSummary | null, outcomes: ExecutionOutcome[]) =>
  (summary ? summary.total_errors + summary.load_errors.length : 0) + outcomes.length;

interface KpiProps {
  summary: ScanSummary | null;
  outcomes: ExecutionOutcome[];
}

/** Key scan metrics at a glance; problem counters turn red/amber when non-zero. */
export const ScanKpiStrip: React.FC<KpiProps> = ({ summary, outcomes }) => {
  const { t } = useTranslation();
  if (!summary) {
    return (
      <p className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-sm text-center text-slate-500 dark:text-slate-400">
        {t('dashboard.noSummary')}
      </p>
    );
  }
  return (
    <section aria-label={t('dashboardUi.keyMetrics')} className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
      <Kpi icon={<FileSearch className="w-3.5 h-3.5" />} label={t('dashboard.totalFiles')} value={summary.total_files_scanned} hint={t('dashboardUi.hintFiles')} tone="neutral" />
      <Kpi icon={<Puzzle className="w-3.5 h-3.5" />} label={t('dashboard.analyzersLoaded')} value={summary.total_analyzers_loaded} hint={t('dashboardUi.hintAnalyzersLoaded')} tone="neutral" />
      <Kpi icon={<Cpu className="w-3.5 h-3.5" />} label={t('dashboard.analyzersExecuted')} value={summary.total_analyzers_executed} hint={t('dashboardUi.hintAnalyzersExecuted')} tone="neutral" />
      <Kpi icon={<PlayCircle className="w-3.5 h-3.5" />} label={t('dashboard.totalExecutions')} value={summary.total_analyzer_executions} hint={t('dashboardUi.hintExecutions')} tone="neutral" />
      <Kpi icon={<XCircle className="w-3.5 h-3.5" />} label={t('dashboard.totalErrors')} value={summary.total_errors} hint={t('dashboardUi.hintErrors')} tone={summary.total_errors > 0 ? 'bad' : 'ok'} />
      <Kpi icon={<AlertTriangle className="w-3.5 h-3.5" />} label={t('dashboard.incompleteAnalyses')} value={outcomes.length} hint={t('dashboardUi.hintIncomplete')} tone={outcomes.length > 0 ? 'warn' : 'ok'} />
    </section>
  );
};

/** Prominent banner shown on every tab when the scan reported problems. */
export const ScanProblemBanner: React.FC<KpiProps & { onShowDetails: () => void }> = ({ summary, outcomes, onShowDetails }) => {
  const { t } = useTranslation();
  const problems = countProblems(summary, outcomes);
  if (!summary || problems === 0) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-4 py-3">
      <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
      <div className="flex-1 min-w-[12rem]">
        <div className="text-sm font-semibold text-red-700 dark:text-red-300">{t('dashboardUi.problemsTitle', { count: problems })}</div>
        <div className="text-xs text-red-600 dark:text-red-400">
          {t('dashboardUi.problemsBreakdown', { errors: summary.total_errors, load: summary.load_errors.length, incomplete: outcomes.length })}
        </div>
      </div>
      <button
        type="button"
        onClick={onShowDetails}
        title={t('dashboardUi.showProblemsHint')}
        className="h-9 px-3 inline-flex items-center gap-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
      >
        <FileText className="w-4 h-4" />
        {t('dashboardUi.showProblems')}
      </button>
    </div>
  );
};

/** Load errors, incomplete analyses and the per-analyzer table. */
export const ScanDiagnostics: React.FC<KpiProps> = ({ summary, outcomes }) => {
  const { t } = useTranslation();
  const healthy = summary !== null && countProblems(summary, outcomes) === 0;
  return (
    <section id="scan-diagnostics" aria-label={t('dashboard.scanSummary')} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 scroll-mt-20">
      <header className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-700/50">
        <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200">{t('dashboard.scanSummary')}</h2>
        {healthy && (
          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
            {t('dashboardUi.noProblems')}
          </span>
        )}
      </header>
      <div className="p-4 space-y-4">
        {!summary ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-4">{t('dashboard.noSummary')}</p>
        ) : (
          <>
            {summary.load_errors.length > 0 && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 text-sm">
                <div className="font-medium text-red-700 dark:text-red-400 mb-1">{t('dashboard.loadErrors')} ({summary.load_errors.length})</div>
                <ul className="list-disc list-inside text-red-600 dark:text-red-300 space-y-1">
                  {summary.load_errors.map((err, i) => <li key={i} className="text-xs break-all">{err}</li>)}
                </ul>
              </div>
            )}
            {outcomes.length > 0 && (
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3 text-sm">
                <div className="font-medium text-amber-800 dark:text-amber-300 mb-2">{t('dashboard.executionOutcomes')} ({outcomes.length})</div>
                <div className="max-h-56 overflow-auto space-y-2">
                  {outcomes.map((outcome, index) => (
                    <div key={`${outcome.file_path}-${outcome.analyzer_id}-${index}`} className="text-xs text-amber-800 dark:text-amber-200 break-all">
                      <span className="font-mono font-semibold">{outcome.kind}</span>{' · '}
                      <span className="font-mono">{outcome.analyzer_id}</span>{' · '}
                      <span className="font-mono">{outcome.file_path}</span>{' — '}{outcome.message}
                      {outcome.limit && <span>{` (${t('dashboard.limit')}: ${outcome.limit})`}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {summary.analyzer_stats.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-slate-700 dark:text-slate-300">
                  <thead className="text-xs text-slate-600 dark:text-slate-400 uppercase bg-slate-100 dark:bg-slate-800/50">
                    <tr>
                      <th scope="col" className="px-3 py-2">{t('dashboard.analyzerId')}</th>
                      <th scope="col" className="px-3 py-2 text-right">{t('dashboard.filesAnalyzed')}</th>
                      <th scope="col" className="px-3 py-2 text-right">{t('dashboard.executionErrors')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...summary.analyzer_stats].sort((a, b) => a.analyzer_id.localeCompare(b.analyzer_id)).map(stat => (
                      <tr key={stat.analyzer_id} className="border-b border-slate-200 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/20">
                        <td className="px-3 py-2 font-mono text-xs font-medium">{stat.analyzer_id}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{stat.files_analyzed.toLocaleString()}</td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {stat.execution_errors > 0
                            ? <span className="text-red-500 font-medium">{stat.execution_errors}</span>
                            : <span className="text-emerald-500">0</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};
