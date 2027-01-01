import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ChevronDownIcon,
  ChevronUpIcon,
  DownloadIcon,
  GitForkIcon,
  LoaderIcon,
  SearchIcon,
  XIcon,
} from 'lucide-react'
import type { BranchInfo } from '@/services/data'
import {
  btnSecondary,
  chipBase,
  chipTarget,
  classNames,
  inputClass,
  type RefSelection,
  type StepState,
} from './shared'
import { StepCard } from './ui'
import { SlotButton } from './CommitBrowser'

export interface BranchStepProps {
  state: StepState
  branches: BranchInfo[]
  currentBranch: string
  ref1: RefSelection | null
  ref2: RefSelection | null
  pulling: boolean
  checkoutLoading: string | null
  currentProjectArchived: boolean
  onPull: () => void
  onRequestCheckout: (branch: string, isRemote: boolean) => void
  onSetBranchRef: (slot: 1 | 2, branchName: string) => void
}

export default function BranchStep({
  state,
  branches,
  currentBranch,
  ref1,
  ref2,
  pulling,
  checkoutLoading,
  currentProjectArchived,
  onPull,
  onRequestCheckout,
  onSetBranchRef,
}: BranchStepProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(true)
  const [filter, setFilter] = useState('')

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase()
    if (!q) return branches
    return branches.filter(b => b.name.toLowerCase().includes(q))
  }, [branches, filter])

  const localBranches = useMemo(() => filtered.filter(b => !b.is_remote), [filtered])
  const remoteBranches = useMemo(() => filtered.filter(b => b.is_remote), [filtered])

  const actions = state !== 'pending' ? (
    <>
      <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
        {t('execute.branchesFound', { count: branches.length })}
      </span>
      <button
        type="button"
        onClick={onPull}
        disabled={pulling || currentProjectArchived}
        title={t('executeUi.pullTooltip')}
        className={btnSecondary}
      >
        <DownloadIcon className={classNames('w-4 h-4', pulling && 'animate-pulse')} />
        {pulling ? t('execute.pulling') : t('execute.pull')}
      </button>
      <button
        type="button"
        onClick={() => setIsOpen(v => !v)}
        aria-expanded={isOpen}
        aria-label={t('executeUi.branchTitle')}
        className={`${btnSecondary} !px-2`}
      >
        {isOpen ? <ChevronUpIcon className="w-4 h-4" /> : <ChevronDownIcon className="w-4 h-4" />}
      </button>
    </>
  ) : undefined

  return (
    <StepCard
      index={2}
      title={t('executeUi.branchTitle')}
      subtitle={t('executeUi.branchSubtitle')}
      state={state}
      actions={actions}
    >
      {isOpen && (
        <div className="space-y-3">
          {branches.length > 5 && (
            <div className="relative">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
              <input
                type="text"
                value={filter}
                onChange={e => setFilter(e.target.value)}
                placeholder={t('executeUi.branchFilter')}
                aria-label={t('executeUi.branchFilter')}
                className={`${inputClass} pl-9 ${filter ? 'pr-9' : ''}`}
              />
              {filter && (
                <button
                  type="button"
                  onClick={() => setFilter('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400"
                  title={t('executeUi.searchClear')}
                  aria-label={t('executeUi.searchClear')}
                >
                  <XIcon className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {filtered.length === 0 ? (
            <p className="text-center py-6 text-sm text-slate-500 dark:text-slate-400">
              {t('executeUi.noBranchMatch')}
            </p>
          ) : (
            <div className="max-h-72 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700/60">
              {localBranches.length > 0 && (
                <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/40">
                  {t('execute.localBranches')}
                </div>
              )}
              {localBranches.map(branch => {
                const isCurrent = branch.name === currentBranch
                const isTarget = ref1?.type === 'branch' && ref1.value === branch.name
                const isBase = ref2?.type === 'branch' && ref2.value === branch.name
                const isLoading = checkoutLoading === branch.name
                return (
                  <div
                    key={branch.name}
                    className={classNames(
                      'flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2 transition-colors',
                      isCurrent && 'bg-sky-50/70 dark:bg-sky-900/15',
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span className={classNames(
                        'w-2 h-2 rounded-full shrink-0',
                        isCurrent ? 'bg-sky-500' : 'bg-slate-300 dark:bg-slate-600',
                      )} />
                      <span className={classNames(
                        'text-sm truncate',
                        isCurrent ? 'font-semibold text-slate-900 dark:text-slate-100' : 'text-slate-700 dark:text-slate-300',
                      )} title={branch.name}>
                        {branch.name}
                      </span>
                      {isCurrent && (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300 shrink-0">
                          {t('executeUi.checkedOut')}
                        </span>
                      )}
                      {isTarget && (
                        <span className={`text-[11px] px-2 py-0.5 rounded-full hidden md:inline shrink-0 ${chipTarget}`}>
                          {t('executeUi.targetLabel')}
                        </span>
                      )}
                      {isBase && (
                        <span className={`text-[11px] px-2 py-0.5 rounded-full hidden md:inline shrink-0 ${chipBase}`}>
                          {t('executeUi.baselineLabel')}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isCurrent && (
                        <button
                          type="button"
                          onClick={() => onRequestCheckout(branch.name, false)}
                          disabled={isLoading || currentProjectArchived}
                          title={t('executeUi.checkoutTooltip')}
                          className="h-7 px-2.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          {isLoading ? <LoaderIcon className="w-3.5 h-3.5 animate-spin" /> : t('execute.checkout')}
                        </button>
                      )}
                      <SlotButton kind="target" active={isTarget} onClick={() => onSetBranchRef(1, branch.name)} />
                      <SlotButton kind="baseline" active={isBase} onClick={() => onSetBranchRef(2, branch.name)} />
                    </div>
                  </div>
                )
              })}

              {remoteBranches.length > 0 && (
                <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/40">
                  {t('execute.remoteBranches')}
                </div>
              )}
              {remoteBranches.map(branch => {
                const localName = branch.name.includes('/')
                  ? branch.name.substring(branch.name.indexOf('/') + 1)
                  : branch.name
                const isCurrent = localName === currentBranch
                const isTarget = ref1?.type === 'branch' && ref1.value === branch.name
                const isBase = ref2?.type === 'branch' && ref2.value === branch.name
                const isLoading = checkoutLoading === branch.name
                return (
                  <div
                    key={branch.name}
                    className={classNames(
                      'flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2 transition-colors',
                      (isTarget || isBase) && 'bg-sky-50/50 dark:bg-sky-900/10',
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <GitForkIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="text-sm text-slate-600 dark:text-slate-300 truncate" title={branch.name}>
                        {branch.name}
                      </span>
                      <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 shrink-0">
                        {t('execute.remote')}
                      </span>
                      {isTarget && (
                        <span className={`text-[11px] px-2 py-0.5 rounded-full hidden md:inline shrink-0 ${chipTarget}`}>
                          {t('executeUi.targetLabel')}
                        </span>
                      )}
                      {isBase && (
                        <span className={`text-[11px] px-2 py-0.5 rounded-full hidden md:inline shrink-0 ${chipBase}`}>
                          {t('executeUi.baselineLabel')}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isCurrent && (
                        <button
                          type="button"
                          onClick={() => onRequestCheckout(branch.name, true)}
                          disabled={isLoading || currentProjectArchived}
                          title={t('executeUi.checkoutTooltip')}
                          className="h-7 px-2.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          {isLoading ? <LoaderIcon className="w-3.5 h-3.5 animate-spin" /> : t('execute.checkout')}
                        </button>
                      )}
                      <SlotButton kind="target" active={isTarget} onClick={() => onSetBranchRef(1, branch.name)} />
                      <SlotButton kind="baseline" active={isBase} onClick={() => onSetBranchRef(2, branch.name)} />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </StepCard>
  )
}
