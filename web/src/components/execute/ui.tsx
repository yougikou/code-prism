import { useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertTriangleIcon, CheckIcon } from 'lucide-react'
import { btnBase, btnSecondary, classNames, type StepState } from './shared'

export function StepBadge({ index, state }: { index: number; state: StepState }) {
  return (
    <span
      className={classNames(
        'flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold shrink-0',
        state === 'done' && 'bg-emerald-500 text-white',
        state === 'active' && 'bg-sky-600 text-white ring-4 ring-sky-500/20',
        state === 'pending' && 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400',
      )}
      aria-hidden="true"
    >
      {state === 'done' ? <CheckIcon className="w-3.5 h-3.5" /> : index}
    </span>
  )
}

export function StepCard({ index, title, subtitle, state, actions, children }: {
  index: number
  title: string
  subtitle?: string
  state: StepState
  actions?: ReactNode
  children?: ReactNode
}) {
  const { t } = useTranslation()
  const stateLabel = state === 'done' ? t('executeUi.stateDone') : state === 'active' ? t('executeUi.stateActive') : t('executeUi.statePending')
  return (
    <section
      aria-labelledby={`exec-step-${index}`}
      aria-current={state === 'active' ? 'step' : undefined}
      className={classNames(
        'rounded-xl border bg-white dark:bg-slate-800 shadow-sm',
        state === 'active' ? 'border-sky-300 dark:border-sky-700' : 'border-slate-200 dark:border-slate-700',
        state === 'pending' && 'opacity-70',
      )}
    >
      <header className="flex items-start gap-3 px-4 sm:px-5 py-3.5">
        <StepBadge index={index} state={state} />
        <div className="min-w-0 flex-1">
          <h2 id={`exec-step-${index}`} className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            {title}
            <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">· {stateLabel}</span>
          </h2>
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">{actions}</div>}
      </header>
      {children && state !== 'pending' && (
        <div className="px-4 sm:px-5 pb-4 border-t border-slate-100 dark:border-slate-700/60 pt-4">{children}</div>
      )}
    </section>
  )
}

export function ConfirmDialog({ title, tone = 'warning', confirmLabel, busy, onConfirm, onCancel, children }: {
  title: string
  tone?: 'warning' | 'danger'
  confirmLabel: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
  children: ReactNode
}) {
  const { t } = useTranslation()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onCancel() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [busy, onCancel])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="exec-confirm-title"
        className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl max-w-md w-full overflow-hidden"
      >
        <div className="p-5 flex items-start gap-4">
          <div className={classNames(
            'w-10 h-10 rounded-full flex items-center justify-center shrink-0',
            tone === 'danger' ? 'bg-red-500/15' : 'bg-amber-500/15',
          )}>
            <AlertTriangleIcon className={classNames('w-5 h-5', tone === 'danger' ? 'text-red-500' : 'text-amber-500')} />
          </div>
          <div className="min-w-0 flex-1 space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <h3 id="exec-confirm-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
            {children}
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 px-5 py-3 bg-slate-50 dark:bg-slate-900/40 border-t border-slate-200 dark:border-slate-700">
          <button type="button" onClick={onCancel} disabled={busy} className={btnSecondary} autoFocus>
            {t('execute.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={classNames(btnBase, 'text-white', tone === 'danger' ? 'bg-red-600 hover:bg-red-700' : 'bg-amber-600 hover:bg-amber-700')}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
