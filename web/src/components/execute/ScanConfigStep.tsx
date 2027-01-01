import { useTranslation } from 'react-i18next'
import { Code2Icon, GitForkIcon, InfoIcon } from 'lucide-react'
import {
  chipBase,
  chipTarget,
  classNames,
  inputClass,
  type RefSelection,
  type ScanMode,
  type StepState,
} from './shared'
import { StepCard } from './ui'
import RefSlots from './RefSlots'

export interface ScanConfigStepProps {
  state: StepState
  ref1: RefSelection | null
  ref2: RefSelection | null
  scanMode: ScanMode | null
  projectName: string
  disabled: boolean
  onClearRef: (slot: 1 | 2) => void
  onSwapRefs: () => void
  onChangeProjectName: (name: string) => void
}

export default function ScanConfigStep({
  state,
  ref1,
  ref2,
  scanMode,
  projectName,
  disabled,
  onClearRef,
  onSwapRefs,
  onChangeProjectName,
}: ScanConfigStepProps) {
  const { t } = useTranslation()

  const modeBadge = scanMode ? (
    <span className={classNames(
      'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium',
      scanMode === 'snapshot' ? chipTarget : chipBase,
    )}>
      {scanMode === 'snapshot' ? <Code2Icon className="w-3.5 h-3.5" /> : <GitForkIcon className="w-3.5 h-3.5" />}
      {scanMode === 'snapshot' ? t('execute.snapshotScan') : t('execute.diffScan')}
    </span>
  ) : undefined

  return (
    <StepCard
      index={4}
      title={t('executeUi.configTitle')}
      subtitle={t('executeUi.configSubtitle')}
      state={state}
      actions={modeBadge}
    >
      <div className="space-y-4">
        <RefSlots
          ref1={ref1}
          ref2={ref2}
          scanMode={scanMode}
          onClear={onClearRef}
          onSwap={onSwapRefs}
        />

        <div>
          <label htmlFor="exec-config-project" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            {t('execute.projectName')}
          </label>
          <input
            id="exec-config-project"
            type="text"
            placeholder={t('execute.projectPlaceholder')}
            value={projectName}
            onChange={e => onChangeProjectName(e.target.value)}
            className={inputClass}
            disabled={disabled}
          />
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t('executeUi.projectNameHint')}
          </p>
        </div>

        <details className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300">
          <summary className="cursor-pointer font-medium flex items-center gap-1.5 text-slate-700 dark:text-slate-200 select-none">
            <InfoIcon className="w-3.5 h-3.5 text-sky-500 shrink-0" />
            {t('executeUi.modeHelpTitle')}
          </summary>
          <div className="mt-2 space-y-1 pl-5 text-slate-500 dark:text-slate-400">
            <p>{t('execute.infoIntro')}</p>
            <p>{t('execute.infoSnapshot')}</p>
            <p>{t('execute.infoDiff')}</p>
            <p>{t('execute.infoOrder')}</p>
          </div>
        </details>
      </div>
    </StepCard>
  )
}
