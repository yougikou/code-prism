import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertTriangle } from 'lucide-react'
import { ConfirmContext, type ConfirmFn, type ConfirmOptions } from './confirmContext'

export function ModalShell({ title, onClose, children, wide = false, z = 'z-[80]' }: {
  title: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
  z?: string
}) {
  const { t } = useTranslation()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className={`fixed inset-0 ${z} flex items-center justify-center bg-black/60 backdrop-blur-sm`} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl ${wide ? 'max-w-2xl' : 'max-w-md'} w-full mx-4 p-5 space-y-4 max-h-[85vh] flex flex-col`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('configUi.close')}
            title={t('configUi.close')}
            className="h-8 w-8 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const [state, setState] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null)
  const pendingRef = useRef<((ok: boolean) => void) | null>(null)

  const confirm = useCallback<ConfirmFn>(options => new Promise<boolean>(resolve => {
    pendingRef.current?.(false)
    pendingRef.current = resolve
    setState({ ...options, resolve })
  }), [])

  const close = (ok: boolean) => {
    pendingRef.current = null
    state?.resolve(ok)
    setState(null)
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state && (
        <ModalShell title={state.title} onClose={() => close(false)} z="z-[90]">
          {state.danger && (
            <div className="flex gap-2 text-sm text-red-700 dark:text-red-300">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <div className="text-slate-600 dark:text-slate-300">{state.body}</div>
            </div>
          )}
          {!state.danger && state.body && <div className="text-sm text-slate-600 dark:text-slate-300">{state.body}</div>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              autoFocus={state.danger}
              onClick={() => close(false)}
              className="h-9 px-4 text-sm rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              {t('execute.cancel')}
            </button>
            <button
              type="button"
              autoFocus={!state.danger}
              onClick={() => close(true)}
              className={`h-9 px-4 text-sm rounded-lg text-white transition-colors ${state.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-sky-600 hover:bg-sky-700'}`}
            >
              {state.confirmLabel}
            </button>
          </div>
        </ModalShell>
      )}
    </ConfirmContext.Provider>
  )
}
