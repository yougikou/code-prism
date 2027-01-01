import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Archive, ArchiveRestore, ArrowRightCircle, Check, FolderGit2, GitBranch, Plus, Trash2 } from 'lucide-react'
import {
  fetchProjectDeletionPreview,
  permanentlyDeleteProject,
  type UnifiedProjectInfo,
} from '@/services/data'
import { ModalShell } from './ConfirmDialog'
import { useConfirm } from './confirmContext'

type DeletionPreview = Awaited<ReturnType<typeof fetchProjectDeletionPreview>>

const badge = 'inline-flex items-center gap-1 h-5 px-1.5 rounded text-[11px] font-medium'
const actionBtn = 'inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed'

export function ProjectsSection({ projectList, currentProject, dirty, onSelect, onAddRepository, onArchive, onDeleted }: {
  projectList: UnifiedProjectInfo[]
  currentProject: string
  /** Switching projects discards unsaved edits, so the UI warns first. */
  dirty: boolean
  onSelect: (name: string) => void
  onAddRepository: (name: string) => void
  onArchive: (name: string, archived: boolean) => Promise<void>
  onDeleted: (name: string) => void
}) {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const [busy, setBusy] = useState<string | null>(null)
  const [preview, setPreview] = useState<DeletionPreview | null>(null)
  const [previewError, setPreviewError] = useState('')
  const [confirmName, setConfirmName] = useState('')
  const [removeFiles, setRemoveFiles] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const sorted = [...projectList].sort((a, b) => Number(a.archived) - Number(b.archived) || a.name.localeCompare(b.name))
  const archivedCount = projectList.filter(p => p.archived).length

  const handleSelect = async (name: string) => {
    if (dirty && !(await confirm({
      title: t('configUi.projects.switchConfirmTitle', { name }),
      body: t('configUi.projects.switchConfirmBody'),
      confirmLabel: t('configUi.projects.switchConfirmAction'),
      danger: true,
    }))) return
    onSelect(name)
  }

  const handleArchive = async (p: UnifiedProjectInfo) => {
    if (!p.archived && !(await confirm({
      title: t('configUi.projects.archiveConfirmTitle', { name: p.name }),
      body: t('configUi.projects.archiveConfirmBody'),
      confirmLabel: t('configUi.projects.archiveConfirmAction'),
      danger: true,
    }))) return
    setBusy(p.name)
    try { await onArchive(p.name, !p.archived) } finally { setBusy(null) }
  }

  const openDelete = async (name: string) => {
    setBusy(name)
    setPreviewError('')
    setConfirmName('')
    setRemoveFiles(false)
    try {
      setPreview(await fetchProjectDeletionPreview(name))
    } catch (error) {
      setPreview(null)
      setPreviewError(error instanceof Error ? error.message : String(error))
    } finally {
      setBusy(null)
    }
  }

  const closeDelete = () => { setPreview(null); setPreviewError('') }

  const doDelete = async () => {
    if (!preview) return
    setDeleting(true)
    try {
      await permanentlyDeleteProject(preview.project_name, removeFiles)
      const name = preview.project_name
      setPreview(null)
      onDeleted(name)
    } catch (error) {
      setPreviewError(error instanceof Error ? error.message : String(error))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        {t('configUi.projects.summary', { active: projectList.length - archivedCount, archived: archivedCount })}
      </p>

      {sorted.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-600 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          {t('configUi.projects.empty')}
        </div>
      )}

      <ul className="space-y-3" aria-label={t('configUi.nav.projects')}>
        {sorted.map(p => {
          const isCurrent = p.name === currentProject
          return (
            <li
              key={p.name}
              className={`rounded-xl border bg-white dark:bg-slate-800 p-4 ${isCurrent ? 'border-sky-400 dark:border-sky-600 ring-1 ring-sky-200 dark:ring-sky-900' : 'border-slate-200 dark:border-slate-700'} ${p.archived ? 'opacity-80' : ''}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <FolderGit2 className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">{p.name}</span>
                    {isCurrent && (
                      <span className={`${badge} bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300`} title={t('configUi.projects.currentHint')}>
                        <Check className="w-3 h-3" />{t('configUi.projects.current')}
                      </span>
                    )}
                    {p.archived && (
                      <span className={`${badge} bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300`} title={t('configUi.projects.archivedHint')}>
                        <Archive className="w-3 h-3" />{t('config.archived')}
                      </span>
                    )}
                    <span
                      className={`${badge} ${p.has_config ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'}`}
                      title={t(p.has_config ? 'configUi.projects.configuredHint' : 'configUi.projects.noConfigHint')}
                    >
                      {t(p.has_config ? 'configUi.projects.configured' : 'configUi.projects.noConfig')}
                    </span>
                  </div>
                  <dl className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-1" title={t('configUi.projects.repoHint')}>
                      <GitBranch className="w-3.5 h-3.5" />
                      <dt className="sr-only">{t('configUi.projects.repo')}</dt>
                      <dd>{p.has_cached_repo ? (p.cached_repo_branch || t('configUi.projects.cachedRepo')) : p.config_repo_path ? t('configUi.projects.localRepo') : t('configUi.projects.noRepo')}</dd>
                    </div>
                    <div><dt className="inline">{t('configUi.projects.scans')}: </dt><dd className="inline">{p.total_scans > 0 ? p.total_scans : t('configUi.projects.none')}</dd></div>
                    <div><dt className="inline">{t('configUi.projects.lastScan')}: </dt><dd className="inline">{p.last_scan_time ? new Date(p.last_scan_time).toLocaleString() : t('configUi.projects.none')}</dd></div>
                    {p.scan_modes?.length > 0 && <div><dt className="inline">{t('configUi.projects.modes')}: </dt><dd className="inline">{p.scan_modes.join(', ')}</dd></div>}
                  </dl>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!isCurrent && (
                    <button type="button" onClick={() => handleSelect(p.name)} className={`${actionBtn} border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-900/20`} title={t('configUi.projects.switchHint')}>
                      <ArrowRightCircle className="w-4 h-4" />{t('configUi.projects.switchTo')}
                    </button>
                  )}
                  {!p.has_config && (
                    <button type="button" onClick={() => onAddRepository(p.name)} disabled={p.archived} className={`${actionBtn} border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700`} title={t('configUi.projects.addRepoHint')}>
                      <Plus className="w-4 h-4" />{t('config.addRepository')}
                    </button>
                  )}
                  <button type="button" onClick={() => handleArchive(p)} disabled={busy === p.name} className={`${actionBtn} border-slate-200 dark:border-slate-700 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-900/20`} title={t(p.archived ? 'configUi.projects.unarchiveHint' : 'configUi.projects.archiveHint')}>
                    {p.archived ? <ArchiveRestore className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
                    {t(p.archived ? 'config.unarchiveProject' : 'config.archiveProject')}
                  </button>
                  <button type="button" onClick={() => openDelete(p.name)} disabled={busy === p.name} className={`${actionBtn} border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20`} title={t('configUi.projects.deleteHint')}>
                    <Trash2 className="w-4 h-4" />{t('configUi.projects.delete')}
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      {(preview || previewError) && (
        <ModalShell title={t('config.permanentDelete')} onClose={closeDelete} z="z-[85]">
          <div className="space-y-3 overflow-y-auto">
            {previewError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{previewError}</p>}
            {preview && (
              <>
                <p className="text-sm text-slate-600 dark:text-slate-300">{t('config.deletePreviewScans', { count: preview.scan_count })}</p>
                <ul className="max-h-36 overflow-auto text-xs font-mono space-y-1 text-slate-600 dark:text-slate-300">
                  {preview.repo_paths.map(repo => <li key={repo.repo_id} className="break-all">{repo.path} · {repo.source}</li>)}
                </ul>
                {preview.blockers.length > 0 && <p className="text-xs text-amber-700 dark:text-amber-300">{preview.blockers.join('; ')}</p>}
                {preview.can_remove_managed_files && (
                  <label className="flex gap-2 text-sm text-red-700 dark:text-red-300">
                    <input type="checkbox" checked={removeFiles} onChange={e => setRemoveFiles(e.target.checked)} />
                    {t('config.deleteManagedFiles')}
                  </label>
                )}
                <label className="block text-sm text-slate-700 dark:text-slate-200">
                  {t('config.typeProjectName', { name: preview.project_name })}
                  <input
                    value={confirmName}
                    onChange={e => setConfirmName(e.target.value)}
                    className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm outline-none focus:ring-2 focus:ring-red-500"
                  />
                </label>
              </>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={closeDelete} className="h-9 px-4 text-sm rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700">{t('execute.cancel')}</button>
            {preview && (
              <button type="button" disabled={confirmName !== preview.project_name || deleting} onClick={doDelete} className="h-9 px-4 text-sm rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-40">
                {deleting ? t('configUi.working') : t('config.permanentDelete')}
              </button>
            )}
          </div>
        </ModalShell>
      )}
    </div>
  )
}
