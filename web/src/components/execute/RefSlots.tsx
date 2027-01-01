import { useTranslation } from 'react-i18next'
import { AlertTriangleIcon, ArrowLeftRightIcon, XIcon } from 'lucide-react'
import {
  btnSecondary, chipBase, chipTarget, classNames, formatDate, refShort,
  type RefSelection, type ScanMode,
} from './shared'

function Slot({ kind, value, onClear }: { kind: 'target' | 'baseline'; value: RefSelection | null; onClear: () => void }) {
  const { t } = useTranslation()
  const isTarget = kind === 'target'
  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 p-3 min-w-0">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span
          className={classNames('text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full', isTarget ? chipTarget : chipBase)}
          title={isTarget ? t('executeUi.targetTooltip') : t('executeUi.baselineTooltip')}
        >
          {isTarget ? t('executeUi.targetLabel') : t('executeUi.baselineLabel')}
        </span>
        {value && (
          <button
            type="button"
            onClick={onClear}
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500"
            title={t('execute.clear')}
            aria-label={`${t('execute.clear')}: ${isTarget ? t('executeUi.targetLabel') : t('executeUi.baselineLabel')}`}
          >
            <XIcon className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      {value ? (
        <>
          <div className="text-sm font-mono text-slate-900 dark:text-slate-100 truncate" title={value.value}>
            {value.type === 'commit' ? refShort(value) : value.value}
            {value.type === 'branch' && value.short_hash && <span className="text-slate-500"> @ {value.short_hash}</span>}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {value.type === 'commit' ? value.label.replace(/^\S+ - /, '') : t('execute.branchLabel')}
            {value.timestamp != null && ` · ${formatDate(value.timestamp)}`}
          </div>
        </>
      ) : (
        <div className="text-sm text-slate-500 dark:text-slate-400">
          {isTarget ? t('executeUi.targetHint') : t('executeUi.baselineHint')}
        </div>
      )}
    </div>
  )
}

export default function RefSlots({ ref1, ref2, scanMode, onClear, onSwap }: {
  ref1: RefSelection | null
  ref2: RefSelection | null
  scanMode: ScanMode | null
  onClear: (slot: 1 | 2) => void
  onSwap: () => void
}) {
  const { t } = useTranslation()
  const hasTs = ref1?.timestamp != null && ref2?.timestamp != null
  const targetOlder = scanMode === 'diff' && hasTs && ref1!.timestamp! < ref2!.timestamp!

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-stretch">
        <Slot kind="baseline" value={ref2} onClear={() => onClear(2)} />
        <div className="flex sm:flex-col items-center justify-center gap-2">
          <button
            type="button"
            onClick={onSwap}
            disabled={!ref1 || !ref2}
            className={`${btnSecondary} !px-2`}
            title={t('executeUi.swapTip')}
            aria-label={t('executeUi.swapTip')}
          >
            <ArrowLeftRightIcon className="w-4 h-4" />
          </button>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 text-center max-w-28">{t('executeUi.direction')}</span>
        </div>
        <Slot kind="target" value={ref1} onClear={() => onClear(1)} />
      </div>
      {targetOlder && (
        <div role="alert" className="p-3 rounded-lg border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-900/20 text-xs text-amber-800 dark:text-amber-200 space-y-1">
          <p className="font-medium flex items-center gap-1.5">
            <AlertTriangleIcon className="w-3.5 h-3.5" /> {t('execute.diffOrderWarningTitle')}
          </p>
          <p>{t('execute.diffOrderWarningDesc')}</p>
          <p>{t('execute.diffOrderSuggestion')}</p>
          <button type="button" onClick={onSwap} className={`${btnSecondary} mt-1`}>
            <ArrowLeftRightIcon className="w-4 h-4" /> {t('execute.diffSwapRefs')}
          </button>
        </div>
      )}
    </div>
  )
}
