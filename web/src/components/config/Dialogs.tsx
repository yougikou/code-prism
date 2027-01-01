import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { updateProjectConfig, type FullProjectConfig, type UnifiedProjectInfo } from '@/services/data'
import { ModalShell } from './ConfirmDialog'
import { useConfirm } from './confirmContext'

export function SaveTemplateDialog({ onSave, onClose }: {
  onSave: (name: string) => Promise<boolean>
  onClose: () => void
}) {
  const { t } = useTranslation()
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const submit = async () => {
    if (!name.trim()) return
    setSaving(true)
    try {
      if (await onSave(name.trim())) onClose()
    } finally {
      setSaving(false)
    }
  }
  return (
    <ModalShell title={t('templates.saveAsTemplate')} onClose={onClose}>
      <p className="text-sm text-slate-500 dark:text-slate-400">{t('configUi.saveTemplateHelp')}</p>
      <input
        type="text"
        value={name}
        onChange={e => setName(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') submit() }}
        placeholder={t('templates.templateNamePlaceholder')}
        aria-label={t('templates.templateNamePlaceholder')}
        className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-sky-500"
        autoFocus
      />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className="h-9 px-4 text-sm rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700">{t('execute.cancel')}</button>
        <button type="button" onClick={submit} disabled={!name.trim() || saving} className="h-9 px-4 text-sm rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40">
          {saving ? t('config.saving') : t('templates.saveAsTemplate')}
        </button>
      </div>
    </ModalShell>
  )
}

export function CopyToDialog({ config, projects, currentProject, onResult, onClose }: {
  config: FullProjectConfig
  projects: UnifiedProjectInfo[]
  currentProject: string
  onResult: (ok: boolean, text: string) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const [busy, setBusy] = useState('')
  const targets = projects.filter(p => p.name !== currentProject && !p.archived)

  const copy = async (p: UnifiedProjectInfo) => {
    if (!(await confirm({
      title: t('configUi.copy.confirmTitle', { name: p.name }),
      body: t(p.has_config ? 'configUi.copy.confirmOverwrite' : 'configUi.copy.confirmNew', { name: p.name }),
      confirmLabel: t('configUi.copy.confirmAction'),
      danger: p.has_config,
    }))) return
    setBusy(p.name)
    try {
      const withoutRepo = { ...config }
      delete withoutRepo.repo_path
      await updateProjectConfig(p.name, { ...withoutRepo, name: p.name })
      onResult(true, `${t('config.copySuccess')} "${p.name}"`)
      onClose()
    } catch (err) {
      onResult(false, err instanceof Error ? err.message : t('config.saveError'))
    } finally {
      setBusy('')
    }
  }

  return (
    <ModalShell title={t('configUi.copy.title', { name: currentProject })} onClose={onClose}>
      <p className="text-sm text-slate-500 dark:text-slate-400">{t('configUi.copy.help')}</p>
      <div className="max-h-60 overflow-y-auto space-y-1">
        {targets.map(p => (
          <button
            key={p.name}
            type="button"
            disabled={busy === p.name}
            onClick={() => copy(p)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors"
          >
            <span className="font-medium truncate">{p.name}</span>
            <span className={`text-xs ${p.has_config ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}`}>
              {busy === p.name ? t('config.saving') : p.has_config ? t('configUi.copy.willOverwrite') : t('configUi.copy.willCreate')}
            </span>
          </button>
        ))}
        {targets.length === 0 && <p className="text-sm text-slate-400 italic py-8 text-center">{t('config.noOtherProjects')}</p>}
      </div>
    </ModalShell>
  )
}
