import { useState, useEffect, useCallback } from 'react'
import type { TFunction } from 'i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { fetchTemplates, deleteTemplate, type FullProjectConfig } from '@/services/data'
import { Trash2 } from 'lucide-react'
import { ModalShell } from './ConfirmDialog'
import { useConfirm } from './confirmContext'

export function TemplateManagementModal({ onClose, currentProject, canApply, onApply, t }: {
  onClose: () => void
  currentProject: string
  canApply: boolean
  onApply: (name: string, config: FullProjectConfig) => Promise<void>
  t: TFunction
}) {
  const confirm = useConfirm()
  const [templateList, setTemplateList] = useState<Record<string, FullProjectConfig>>({})
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [applying, setApplying] = useState<string | null>(null)

  const loadTemplates = useCallback(async () => {
    setLoading(true)
    try {
      const list = await fetchTemplates()
      setTemplateList(list)
    } catch { /* ignore */ }
    setLoading(false)
  }, [])

  useEffect(() => { loadTemplates() }, [loadTemplates])

  const handleDelete = async (name: string) => {
    const ok = await confirm({
      title: t('configUi.deleteTemplateTitle', { name }),
      body: t('templates.deleteConfirm', { name }),
      confirmLabel: t('configUi.projects.delete'),
      danger: true,
    })
    if (!ok) return
    setDeleting(name)
    try {
      await deleteTemplate(name)
      setTemplateList(prev => {
        const next = { ...prev }
        delete next[name]
        return next
      })
    } catch (err) {
      console.error('Failed to delete template:', err)
    } finally {
      setDeleting(null)
    }
  }

  return (
    <ModalShell title={t('templates.title') || 'Templates'} onClose={onClose} wide>
      <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-500"></div>
            </div>
          ) : Object.keys(templateList).length === 0 ? (
            <div className="text-center py-20 text-slate-400">
              <p>{t('templates.noTemplates')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {Object.entries(templateList).map(([name, cfg]) => (
                <Card key={name}>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-base">{name}</CardTitle>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={async () => {
                          setApplying(name)
                          try { await onApply(name, cfg) } finally { setApplying(null) }
                        }}
                        disabled={!canApply || applying === name}
                        className="px-2.5 py-1 text-xs rounded bg-sky-600 text-white hover:bg-sky-700 transition-colors disabled:opacity-50"
                        title={t('templates.applyToProject', { project: currentProject })}
                      >
                        {applying === name ? t('config.saving') : t('templates.applyToProject')}
                      </button>
                      <button
                        onClick={() => handleDelete(name)}
                        disabled={deleting === name}
                        className="p-1.5 rounded text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-50"
                        title={t('config.techStack.delete')}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {cfg.tech_stacks.length} {t('templates.techStacks')} · {Object.keys(cfg.custom_regex_analyzers || {}).length} {t('templates.regexAnalyzers')} · {Object.keys(cfg.aggregation_views || {}).length} {t('templates.views')}{Object.keys(cfg.custom_cross_file_analyzers || {}).length > 0 && (
                        <> · {Object.keys(cfg.custom_cross_file_analyzers).length} {t('configUi.crossFileAnalyzersCount')}</>
                      )}
                    </p>
                    {cfg.tech_stacks.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {cfg.tech_stacks.map(ts => (
                          <span key={ts.name} className="px-2 py-0.5 text-xs rounded bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300">
                            {ts.name} ({ts.extensions.join(', ')})
                          </span>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
    </ModalShell>
  )
}
