import { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/contexts/AppContext'
import { useToast } from '@/components/ui/toast'
import {
  fetchFullProjectConfig,
  updateProjectConfig,
  saveTemplate,
  reloadConfig,
  setProjectArchived,
  type FullProjectConfig,
} from '@/services/data'
import {
  AlertCircle, AlertTriangle, BookTemplate, CheckCircle2, Copy, Database, FileX2, FolderGit2, Layers, LineChart,
  Loader2, Puzzle, RefreshCw, Save, Save as SaveIcon, Undo2,
} from 'lucide-react'
import { GlobalExcludesEditor } from './config/GlobalExcludesEditor'
import { TechStacksEditor } from './config/TechStacksEditor'
import { AnalyzersEditor } from './config/AnalyzersEditor'
import { ViewsEditor } from './config/ViewsEditor'
import { TemplateManagementModal } from './config/TemplateManagementModal'
import { ProjectsSection } from './config/ProjectsSection'
import { CopyToDialog, SaveTemplateDialog } from './config/Dialogs'
import { ConfirmProvider } from './config/ConfirmDialog'
import { useConfirm } from './config/confirmContext'
import { dirtySections, validateConfig, type ConfigSection } from './config/validation'

const toolBtn = 'inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-sky-600 dark:hover:text-sky-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors'

export default function ConfigPage() {
  return (
    <ConfirmProvider>
      <ConfigPageInner />
    </ConfirmProvider>
  )
}

function ConfigPageInner() {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const toast = useToast()
  const { currentProject, setProject, navigateTo, triggerConfigRefresh, configVersion, projectList } = useApp()
  const current = projectList.find(p => p.name === currentProject)
  const archived = Boolean(current?.archived)
  const hasRepo = Boolean(current && (current.has_cached_repo || current.config_repo_path))

  const [config, setConfig] = useState<FullProjectConfig | null>(null)
  const [original, setOriginal] = useState<FullProjectConfig | null>(null)
  const [section, setSection] = useState<ConfigSection>('tech_stacks')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const [showSaveTemplate, setShowSaveTemplate] = useState(false)
  const [showTemplates, setShowTemplates] = useState(false)
  const [showCopyTo, setShowCopyTo] = useState(false)

  const load = (name: string) => {
    setLoading(true)
    setLoadError('')
    return fetchFullProjectConfig(name)
      .then(cfg => { setConfig(cfg); setOriginal(structuredClone(cfg)) })
      .catch((err: unknown) => setLoadError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false))
  }

  // Re-fetch when the project or server config changes.
  useEffect(() => {
    setLastSaved(null)
    if (!currentProject) {
      setConfig(null)
      setOriginal(null)
      setLoadError('')
      setLoading(false)
      return
    }
    void load(currentProject)
  }, [currentProject, configVersion])

  const hasChanges = Boolean(config && original && JSON.stringify(config) !== JSON.stringify(original))
  const changedSections = useMemo(() => (config && original ? dirtySections(config, original) : []), [config, original])
  const issues = useMemo(() => (config ? validateConfig(config) : []), [config])
  const errors = issues.filter(i => i.severity === 'error')
  const warnings = issues.filter(i => i.severity === 'warning')
  const readOnly = archived

  // Native warning for tab close / reload while there are unsaved edits.
  useEffect(() => {
    if (!hasChanges) return
    const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [hasChanges])

  const sectionLabel = (s: ConfigSection) => t(`configUi.nav.${s}`)

  const handleSave = async () => {
    if (!config || !currentProject || readOnly || errors.length > 0) return
    setSaving(true)
    try {
      const result = await updateProjectConfig(currentProject, config)
      setOriginal(structuredClone(config))
      setLastSaved(new Date())
      toast.success(result.message || t('config.savedSuccess'))
      triggerConfigRefresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('config.saveError'))
    } finally {
      setSaving(false)
    }
  }

  const handleDiscard = async () => {
    if (!currentProject || !hasChanges) return
    const ok = await confirm({
      title: t('configUi.discardConfirmTitle'),
      body: t('configUi.discardConfirmBody', { sections: changedSections.map(sectionLabel).join(', ') }),
      confirmLabel: t('configUi.discardConfirmAction'),
      danger: true,
    })
    if (ok) await load(currentProject)
  }

  const handleReloadFromDisk = async () => {
    if (hasChanges) {
      const ok = await confirm({
        title: t('configUi.reloadConfirmTitle'),
        body: t('configUi.reloadConfirmBody'),
        confirmLabel: t('configUi.reloadConfirmAction'),
        danger: true,
      })
      if (!ok) return
    }
    try {
      await reloadConfig()
      triggerConfigRefresh()
      toast.success(t('configUi.reloadedOk'))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('configUi.reloadFailed'))
    }
  }

  const handleSaveAsTemplate = async (name: string): Promise<boolean> => {
    if (!config) return false
    try {
      await saveTemplate(name, config)
      toast.success(t('templates.saved', { name }))
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('templates.saveError'))
      return false
    }
  }

  const handleApplyTemplate = async (templateName: string, templateConfig: FullProjectConfig) => {
    if (!currentProject || readOnly) return
    const ok = await confirm({
      title: t('configUi.applyTemplateTitle', { name: templateName }),
      body: t('templates.applyConfirm', { name: templateName, project: currentProject }),
      confirmLabel: t('configUi.applyTemplateAction'),
      danger: true,
    })
    if (!ok) return
    const applied: FullProjectConfig = {
      ...templateConfig,
      name: currentProject,
      // Never transfer a repository path from the template; keep this project's binding.
      repo_path: config?.repo_path,
    }
    setSaving(true)
    try {
      const result = await updateProjectConfig(currentProject, applied)
      setConfig(applied)
      setOriginal(structuredClone(applied))
      setLastSaved(new Date())
      triggerConfigRefresh()
      toast.success(result.message || t('templates.applied', { name: templateName, project: currentProject }))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('templates.applyError'))
    } finally {
      setSaving(false)
    }
  }

  const counts: Record<ConfigSection, number | null> = {
    projects: projectList.length,
    tech_stacks: config?.tech_stacks.length ?? null,
    global_excludes: config?.global_excludes.length ?? null,
    analyzers: config
      ? Object.keys(config.custom_regex_analyzers || {}).length + Object.keys(config.custom_impl_analyzers || {}).length
        + Object.keys(config.external_analyzers || {}).length + Object.keys(config.custom_cross_file_analyzers || {}).length
      : null,
    views: config ? Object.keys(config.aggregation_views || {}).length : null,
  }

  const navItems: { key: ConfigSection; Icon: typeof Layers }[] = [
    { key: 'projects', Icon: FolderGit2 },
    { key: 'tech_stacks', Icon: Layers },
    { key: 'global_excludes', Icon: FileX2 },
    { key: 'analyzers', Icon: Puzzle },
    { key: 'views', Icon: LineChart },
  ]

  const addRepoButton = (
    <button
      type="button"
      onClick={() => navigateTo('execute')}
      className="h-9 px-4 text-sm rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors"
    >
      {t('config.addRepository')}
    </button>
  )

  const renderEditor = () => {
    if (section === 'projects') {
      return (
        <ProjectsSection
          projectList={projectList}
          currentProject={currentProject}
          dirty={hasChanges}
          onSelect={name => setProject(name)}
          onAddRepository={name => { setProject(name); navigateTo('execute') }}
          onArchive={async (name, value) => {
            try {
              await setProjectArchived(name, value)
              toast.success(t(value ? 'configUi.projects.archivedOk' : 'configUi.projects.unarchivedOk', { name }))
              triggerConfigRefresh()
            } catch (err) {
              toast.error(err instanceof Error ? err.message : String(err))
            }
          }}
          onDeleted={name => { toast.success(t('configUi.projects.deletedOk', { name })); triggerConfigRefresh() }}
        />
      )
    }
    if (loading) {
      return (
        <div className="flex items-center justify-center py-20 text-sm text-slate-500" role="status">
          <Loader2 className="w-5 h-5 animate-spin text-sky-500 mr-2" />{t('config.loading')}
        </div>
      )
    }
    if (!currentProject || !config) {
      return (
        <div className="text-center py-16 space-y-4 text-slate-500 dark:text-slate-400">
          <Database className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600" />
          {loadError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{loadError}</p>}
          <p className="text-sm">{currentProject ? t('config.noRepositoryForProject', { project: currentProject }) : t('config.noRepository')}</p>
          {addRepoButton}
        </div>
      )
    }
    switch (section) {
      case 'tech_stacks': return <TechStacksEditor config={config} onChange={setConfig} />
      case 'global_excludes': return <GlobalExcludesEditor config={config} onChange={setConfig} />
      case 'analyzers': return <AnalyzersEditor config={config} onChange={setConfig} />
      case 'views': return <ViewsEditor config={config} onChange={setConfig} />
    }
  }

  const sectionIssues = issues.filter(i => i.section === section)
  const editing = section !== 'projects'

  return (
    <div className="h-full flex flex-col bg-slate-50 dark:bg-slate-900">
      {/* Page header: context + secondary tools */}
      <div className="shrink-0 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{t('config.title')}</h1>
              {currentProject && <span className="text-sm text-slate-500 dark:text-slate-400">· {currentProject}</span>}
              {archived && <span className="h-5 px-1.5 inline-flex items-center rounded text-[11px] font-medium bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300">{t('config.archived')}</span>}
              {hasChanges && <span className="h-5 px-1.5 inline-flex items-center rounded text-[11px] font-medium bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300">{t('configUi.unsaved')}</span>}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t('configUi.pageHelp')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={toolBtn} onClick={() => setShowTemplates(true)} title={t('configUi.templatesHint')}>
              <BookTemplate className="w-4 h-4" />{t('configUi.templates')}
            </button>
            <button type="button" className={toolBtn} disabled={!config || loading || !hasRepo} onClick={() => setShowSaveTemplate(true)} title={t('configUi.saveTemplateHint')}>
              <SaveIcon className="w-4 h-4" />{t('templates.saveAsTemplate')}
            </button>
            <button type="button" className={toolBtn} disabled={!config || loading || readOnly} onClick={() => setShowCopyTo(true)} title={t('configUi.copyHint')}>
              <Copy className="w-4 h-4" />{t('configUi.copyTo')}
            </button>
            <button type="button" className={toolBtn} onClick={handleReloadFromDisk} title={t('configUi.reloadHint')}>
              <RefreshCw className="w-4 h-4" />{t('configUi.reloadFromDisk')}
            </button>
          </div>
        </div>
      </div>

      {/* Body: section navigation + editor pane */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row max-w-7xl w-full mx-auto">
        <nav aria-label={t('configUi.navLabel')} className="shrink-0 md:w-60 p-3 md:p-4 md:border-r border-slate-200 dark:border-slate-700 flex md:flex-col gap-1 overflow-x-auto md:overflow-y-auto">
          {navItems.map(({ key, Icon }) => {
            const active = section === key
            const dirty = changedSections.includes(key)
            const secErrors = issues.filter(i => i.section === key && i.severity === 'error').length
            const secWarnings = issues.filter(i => i.section === key && i.severity === 'warning').length
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSection(key)}
                aria-current={active ? 'page' : undefined}
                title={t(`configUi.desc.${key}`)}
                className={`flex items-center gap-2 h-10 px-3 rounded-lg text-sm whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-sky-50 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 font-medium'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="flex-1 text-left">{sectionLabel(key)}</span>
                {dirty && <span className="w-2 h-2 rounded-full bg-sky-500" title={t('configUi.sectionModified')} aria-label={t('configUi.sectionModified')} />}
                {secErrors > 0 && <AlertCircle className="w-4 h-4 text-red-500" aria-label={t('configUi.hasErrors')} />}
                {secErrors === 0 && secWarnings > 0 && <AlertTriangle className="w-4 h-4 text-amber-500" aria-label={t('configUi.hasWarnings')} />}
                {counts[key] !== null && (
                  <span className="min-w-[1.5rem] text-center text-xs px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400">{counts[key]}</span>
                )}
              </button>
            )
          })}
        </nav>

        <main className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{sectionLabel(section)}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{t(`configUi.desc.${section}`)}</p>
          </div>

          {editing && readOnly && (
            <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              {t('config.archivedReadOnly')}
            </div>
          )}

          {editing && sectionIssues.length > 0 && (
            <ul className="space-y-1.5" aria-label={t('configUi.validation.title')}>
              {sectionIssues.map((issue, i) => (
                <li key={i} role={issue.severity === 'error' ? 'alert' : undefined} className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${
                  issue.severity === 'error'
                    ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300'
                    : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200'
                }`}>
                  {issue.severity === 'error' ? <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> : <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />}
                  <span>{t(`configUi.validation.${issue.key}`, issue.params)}</span>
                </li>
              ))}
            </ul>
          )}

          <fieldset disabled={editing && readOnly} className="min-w-0 disabled:opacity-80">
            {renderEditor()}
          </fieldset>
        </main>
      </div>

      {/* Sticky action bar: dirty state, validation state and the primary operations */}
      <div className="shrink-0 border-t border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm min-w-0" role="status" aria-live="polite">
            {!config ? (
              <span className="text-slate-400">{t('configUi.status.noConfig')}</span>
            ) : hasChanges ? (
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1.5 text-sky-700 dark:text-sky-300 font-medium">
                  <span className="w-2 h-2 rounded-full bg-sky-500" />{t('configUi.unsaved')}
                </span>
                <span className="text-slate-500 dark:text-slate-400">{t('configUi.status.modified', { sections: changedSections.map(sectionLabel).join(', ') })}</span>
                {errors.length > 0 && <span className="text-red-600 dark:text-red-400">{t('configUi.status.errors', { count: errors.length })}</span>}
                {warnings.length > 0 && <span className="text-amber-600 dark:text-amber-400">{t('configUi.status.warnings', { count: warnings.length })}</span>}
              </span>
            ) : (
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />{t('configUi.status.saved')}
                </span>
                {lastSaved && <span className="text-slate-500 dark:text-slate-400">{t('configUi.status.savedAt', { time: lastSaved.toLocaleTimeString() })}</span>}
                {errors.length > 0 && <span className="text-red-600 dark:text-red-400">{t('configUi.status.errors', { count: errors.length })}</span>}
                {warnings.length > 0 && <span className="text-amber-600 dark:text-amber-400">{t('configUi.status.warnings', { count: warnings.length })}</span>}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className={toolBtn} onClick={handleDiscard} disabled={!hasChanges || loading || saving} title={t('configUi.discardHint')}>
              <Undo2 className="w-4 h-4" />{t('configUi.discard')}
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!hasChanges || saving || loading || readOnly || errors.length > 0}
              title={errors.length > 0 ? t('configUi.saveBlocked') : readOnly ? t('config.archivedReadOnly') : t('configUi.saveHint')}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? t('config.saving') : t('configUi.saveChanges')}
            </button>
          </div>
        </div>
      </div>

      {showSaveTemplate && <SaveTemplateDialog onSave={handleSaveAsTemplate} onClose={() => setShowSaveTemplate(false)} />}
      {showCopyTo && config && (
        <CopyToDialog
          config={config}
          projects={projectList}
          currentProject={currentProject}
          onResult={(ok, text) => (ok ? toast.success(text) : toast.error(text))}
          onClose={() => setShowCopyTo(false)}
        />
      )}
      {showTemplates && (
        <TemplateManagementModal
          onClose={() => setShowTemplates(false)}
          currentProject={currentProject}
          canApply={!readOnly && hasRepo && !saving}
          onApply={handleApplyTemplate}
          t={t}
        />
      )}
    </div>
  )
}
