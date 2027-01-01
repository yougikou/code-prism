import { useTranslation } from 'react-i18next'
import {
  AlertTriangleIcon, ArrowRightIcon, CheckIcon, Code2Icon, FolderGit2Icon, GitBranchIcon, GitForkIcon,
  LoaderIcon, PlayIcon, XIcon,
} from 'lucide-react'
import type { ScanProgress } from '@/hooks/useScanJob'
import {
  btnBase, btnSecondary, chipBase, chipTarget, classNames, formatElapsed, refShort,
  type RefSelection, type ScanMeta, type ScanMode,
} from './shared'

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 text-sm">
      <dt className="text-slate-500 dark:text-slate-400 shrink-0">{label}</dt>
      <dd className="text-slate-900 dark:text-slate-100 min-w-0 text-right break-words">{children}</dd>
    </div>
  )
}

function refText(ref: RefSelection | null) {
  if (!ref) return null
  return (
    <span className="font-mono" title={ref.value}>
      {ref.type === 'commit' ? refShort(ref) : ref.value}
      {ref.type === 'branch' && ref.short_hash ? <span className="text-slate-500"> @ {ref.short_hash}</span> : null}
    </span>
  )
}

export default function SummaryPanel({
  repoName, currentBranch, scanMode, ref1, ref2, projectName, disabledReason, isScanning,
  scanProgress, eta, elapsedMs, meta, onStart, onCancel, onDashboard, onDismiss,
}: {
  repoName: string
  currentBranch: string
  scanMode: ScanMode | null
  ref1: RefSelection | null
  ref2: RefSelection | null
  projectName: string
  disabledReason: string | null
  isScanning: boolean
  scanProgress: ScanProgress
  eta: string | null
  elapsedMs: number
  meta: ScanMeta | null
  onStart: () => void
  onCancel: () => void
  onDashboard: (project: string) => void
  onDismiss: () => void
}) {
  const { t } = useTranslation()
  const running = scanProgress.status === 'loading'
  const finished = scanProgress.status === 'success' || scanProgress.status === 'error'
  const notSet = <span className="text-slate-400 dark:text-slate-500">{t('executeUi.notSet')}</span>

  return (
    <aside aria-label={t('executeUi.summaryTitle')} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700/60">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t('executeUi.summaryTitle')}</h2>
      </div>

      <dl className="px-4 py-2 divide-y divide-slate-100 dark:divide-slate-700/60">
        <Row label={t('executeUi.summaryRepo')}>
          {repoName ? <span className="inline-flex items-center gap-1.5"><FolderGit2Icon className="w-3.5 h-3.5 text-sky-500 shrink-0" />{repoName}</span> : notSet}
        </Row>
        <Row label={t('executeUi.summaryBranch')}>
          {currentBranch ? <span className="inline-flex items-center gap-1.5"><GitBranchIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />{currentBranch}</span> : notSet}
        </Row>
        <Row label={t('executeUi.summaryMode')}>
          {scanMode ? (
            <span className="inline-flex flex-col items-end gap-0.5">
              <span className={classNames('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium', scanMode === 'snapshot' ? chipTarget : chipBase)}>
                {scanMode === 'snapshot' ? <Code2Icon className="w-3 h-3" /> : <GitForkIcon className="w-3 h-3" />}
                {scanMode === 'snapshot' ? t('execute.snapshotScan') : t('execute.diffScan')}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {scanMode === 'snapshot' ? t('executeUi.modeSnapshotDesc') : t('executeUi.modeDiffDesc')}
              </span>
            </span>
          ) : <span className="text-slate-400 dark:text-slate-500">{t('executeUi.modeNone')}</span>}
        </Row>
        <Row label={t('executeUi.targetLabel')}>{refText(ref1) ?? notSet}</Row>
        <Row label={t('executeUi.baselineLabel')}>{refText(ref2) ?? <span className="text-slate-400 dark:text-slate-500">{t('executeUi.noBaseline')}</span>}</Row>
        <Row label={t('executeUi.summaryProject')}>{projectName || notSet}</Row>
      </dl>

      <div className="px-4 pb-4 pt-2 space-y-2">
        <button
          type="button"
          onClick={onStart}
          disabled={!!disabledReason}
          aria-describedby="exec-start-reason"
          className={classNames(btnBase, '!h-11 w-full text-base bg-sky-600 text-white hover:bg-sky-700')}
        >
          {isScanning ? <LoaderIcon className="w-4 h-4 animate-spin" /> : <PlayIcon className="w-4 h-4" />}
          {isScanning ? t('executeUi.starting') : t('executeUi.startScan')}
        </button>
        <p id="exec-start-reason" className={classNames('text-xs flex items-start gap-1.5', disabledReason ? 'text-amber-700 dark:text-amber-300' : 'text-emerald-700 dark:text-emerald-300')}>
          {disabledReason
            ? <><AlertTriangleIcon className="w-3.5 h-3.5 mt-0.5 shrink-0" />{disabledReason}</>
            : <><CheckIcon className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              {scanMode === 'diff' && ref1 && ref2
                ? t('executeUi.readyDiff', { base: refShort(ref2), target: refShort(ref1) })
                : ref1 ? t('executeUi.readySnapshot', { target: refShort(ref1) }) : ''}</>}
        </p>
      </div>

      {(running || finished) && (
        <div className="border-t border-slate-100 dark:border-slate-700/60 px-4 py-3 space-y-2" aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {running ? t('executeUi.progressTitle') : t('executeUi.lastResult')}
            </h3>
            <span className={classNames(
              'inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full',
              running && 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
              scanProgress.status === 'success' && 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
              scanProgress.status === 'error' && 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
            )}>
              {running ? <LoaderIcon className="w-3 h-3 animate-spin" /> : scanProgress.status === 'success' ? <CheckIcon className="w-3 h-3" /> : <XIcon className="w-3 h-3" />}
              {running ? t('executeUi.statusRunning') : scanProgress.status === 'success' ? t('executeUi.statusSucceeded') : t('executeUi.statusFailed')}
            </span>
          </div>

          {running && (
            <>
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{t('execute.scanProgress')}</span>
                <span>{scanProgress.progress ?? 0}%</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={scanProgress.progress ?? 0}>
                <div className="bg-sky-500 h-2 rounded-full transition-all duration-500 ease-out" style={{ width: `${scanProgress.progress ?? 0}%` }} />
              </div>
            </>
          )}

          <p className={classNames('text-sm break-words', scanProgress.status === 'error' ? 'text-red-700 dark:text-red-300' : 'text-slate-700 dark:text-slate-200')}>
            {scanProgress.status === 'success' && <span className="font-medium">{t('executeUi.resultSuccess')}. </span>}
            {scanProgress.status === 'error' && <span className="font-medium">{t('executeUi.resultFailed')}: </span>}
            {scanProgress.message}
          </p>

          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            {meta && <span>{running ? t('executeUi.elapsed', { time: formatElapsed(elapsedMs) }) : t('executeUi.tookTime', { time: formatElapsed(elapsedMs) })}</span>}
            {running && eta && <span>{t('execute.eta', { time: eta })}</span>}
            {running && scanProgress.jobId != null && <span>{t('executeUi.jobId', { id: scanProgress.jobId })}</span>}
            {scanProgress.status === 'success' && scanProgress.scanId != null && <span>{t('executeUi.scanId', { id: scanProgress.scanId })}</span>}
            {meta && <span>{meta.mode === 'diff' ? t('execute.diffScan') : t('execute.snapshotScan')}</span>}
          </div>
          {finished && meta && (
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono break-all">
              {t('executeUi.resultTarget', { target: meta.target })}
              {meta.base && <><br />{t('executeUi.resultBaseline', { base: meta.base })}</>}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            {running && scanProgress.jobId != null && (
              <button type="button" onClick={onCancel} className={btnSecondary} title={t('executeUi.cancelTooltip')}>
                <XIcon className="w-4 h-4" /> {t('executeUi.cancelScan')}
              </button>
            )}
            {scanProgress.status === 'success' && scanProgress.projectName && (
              <button type="button" onClick={() => onDashboard(scanProgress.projectName!)} className={classNames(btnBase, 'bg-emerald-600 text-white hover:bg-emerald-700')}>
                <ArrowRightIcon className="w-4 h-4" /> {t('execute.viewDashboard')}
              </button>
            )}
            {finished && (
              <button type="button" onClick={onDismiss} className={btnSecondary}>{t('executeUi.dismiss')}</button>
            )}
          </div>
        </div>
      )}
    </aside>
  )
}
