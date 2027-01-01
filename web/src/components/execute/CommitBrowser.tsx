import { useTranslation } from 'react-i18next'
import { LoaderIcon, SearchIcon, XIcon } from 'lucide-react'
import type { CommitInfo } from '@/services/data'
import {
  btnSecondary, chipBase, chipTarget, classNames, formatDate, inputClass, isSameRef,
  type RefSelection,
} from './shared'

function SlotButton({ active, kind, onClick }: { active: boolean; kind: 'target' | 'baseline'; onClick: () => void }) {
  const { t } = useTranslation()
  const isTarget = kind === 'target'
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={isTarget ? t('executeUi.setTargetTip') : t('executeUi.setBaselineTip')}
      className={classNames(
        'h-7 px-2 rounded-md text-xs font-medium border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500',
        active
          ? `border-transparent ${isTarget ? 'bg-sky-600 text-white' : 'bg-amber-500 text-white'}`
          : 'border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700',
      )}
    >
      {isTarget ? t('executeUi.useAsTarget') : t('executeUi.useAsBaseline')}
    </button>
  )
}

export default function CommitBrowser({
  commits, loading, error, hasMore, search, ref1, ref2, onSearch, onLoadMore, onSet,
}: {
  commits: CommitInfo[]
  loading: boolean
  error: string | null
  hasMore: boolean
  search: string
  ref1: RefSelection | null
  ref2: RefSelection | null
  onSearch: (value: string) => void
  onLoadMore: () => void
  onSet: (slot: 1 | 2, commit: CommitInfo) => void
}) {
  const { t } = useTranslation()
  const toRef = (c: CommitInfo): RefSelection => ({ type: 'commit', value: c.hash, label: c.short_hash })

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
          <input
            type="text"
            value={search}
            onChange={e => onSearch(e.target.value)}
            placeholder={t('execute.searchCommits')}
            aria-label={t('execute.searchCommits')}
            className={`${inputClass} pl-9 ${search ? 'pr-9' : ''}`}
          />
          {search && (
            <button type="button" onClick={() => onSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400" title={t('executeUi.searchClear')} aria-label={t('executeUi.searchClear')}>
              <XIcon className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0 hidden sm:inline">
          {hasMore ? t('executeUi.commitsLoadedMore', { count: commits.length }) : t('executeUi.commitsLoaded', { count: commits.length })}
        </span>
      </div>

      {error && <div role="alert" className="p-3 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-200 text-sm">{error}</div>}

      <ul className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700/60 rounded-lg border border-slate-200 dark:border-slate-700">
        {commits.length === 0 && !loading && !error && (
          <li className="text-center py-8 text-slate-500 dark:text-slate-400 text-sm">
            {search ? t('execute.noCommitsMatch') : t('execute.noCommitsFound')}
          </li>
        )}
        {commits.map(commit => {
          const r = toRef(commit)
          const isTarget = isSameRef(ref1, r)
          const isBase = isSameRef(ref2, r)
          return (
            <li key={commit.hash} className={classNames('flex items-center gap-3 px-3 py-2', (isTarget || isBase) && 'bg-sky-50 dark:bg-sky-900/15')}>
              <code className="text-xs font-mono text-sky-600 dark:text-sky-300 shrink-0" title={commit.hash}>{commit.short_hash}</code>
              <div className="min-w-0 flex-1">
                <div className="text-sm text-slate-800 dark:text-slate-200 truncate" title={commit.message}>{commit.message}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{commit.author} · {formatDate(commit.timestamp)}</div>
              </div>
              {isTarget && <span className={`text-[11px] px-2 py-0.5 rounded-full hidden md:inline ${chipTarget}`}>{t('executeUi.targetLabel')}</span>}
              {isBase && <span className={`text-[11px] px-2 py-0.5 rounded-full hidden md:inline ${chipBase}`}>{t('executeUi.baselineLabel')}</span>}
              <div className="flex items-center gap-1.5 shrink-0">
                <SlotButton kind="target" active={isTarget} onClick={() => onSet(1, commit)} />
                <SlotButton kind="baseline" active={isBase} onClick={() => onSet(2, commit)} />
              </div>
            </li>
          )
        })}
        {loading && (
          <li className="flex items-center justify-center py-4 text-slate-500 text-sm gap-2">
            <LoaderIcon className="w-4 h-4 animate-spin" /> {t('execute.loadingCommits')}
          </li>
        )}
      </ul>

      {hasMore && !loading && (
        <button type="button" onClick={onLoadMore} className={`${btnSecondary} w-full`}>{t('execute.loadMore')}</button>
      )}
    </div>
  )
}

export { SlotButton }
