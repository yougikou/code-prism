import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { FullProjectConfig, FullTechStack } from '@/services/data'
import { Trash2, ChevronDown, ChevronRight } from 'lucide-react'
import { TagInput } from './shared'

export function TechStacksEditor({ config, onChange }: {
  config: FullProjectConfig;
  onChange: (c: FullProjectConfig) => void;
}) {
  const { t } = useTranslation()
  const [expandedStacks, setExpandedStacks] = useState<Set<number>>(new Set())
  const [stackRenameInput, setStackRenameInput] = useState<Record<number, string>>({})

  const toggleStack = (index: number) => {
    setExpandedStacks(prev => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  const expandAllStacks = () => {
    setExpandedStacks(new Set(config.tech_stacks.map((_, i) => i)))
  }

  const collapseAllStacks = () => {
    setExpandedStacks(new Set())
  }

  const validAnalyzerIds = useMemo(() => {
    const ids = new Set<string>(['file_count', 'char_count'])
    for (const key of Object.keys(config.custom_regex_analyzers || {})) ids.add(key)
    for (const key of Object.keys(config.custom_impl_analyzers || {})) ids.add(key)
    for (const key of Object.keys(config.external_analyzers || {})) ids.add(key)
    for (const key of Object.keys(config.custom_cross_file_analyzers || {})) {
      ids.add(key)
      ids.add(key + '_aggregated')
    }
    return Array.from(ids).sort()
  }, [config.custom_regex_analyzers, config.custom_impl_analyzers, config.external_analyzers, config.custom_cross_file_analyzers])

  const updateStack = <K extends keyof FullTechStack>(index: number, field: K, value: FullTechStack[K]) => {
    if (field === 'name') {
      const oldName = config.tech_stacks[index].name
      const newName = value as string
      // Cascade: update tech_stack references in aggregation views
      const views = Object.fromEntries(
        Object.entries(config.aggregation_views).map(([id, view]) => [
          id,
          {
            ...view,
            tech_stacks: view.tech_stacks?.map(ts => ts === oldName ? newName : ts),
          },
        ])
      )
      const stacks = [...config.tech_stacks]
      stacks[index] = { ...stacks[index], name: newName }
      onChange({ ...config, tech_stacks: stacks, aggregation_views: views })
      return
    }
    const stacks = [...config.tech_stacks]
    stacks[index] = { ...stacks[index], [field]: value }
    onChange({ ...config, tech_stacks: stacks })
  }

  const addStack = () => {
    onChange({
      ...config,
      tech_stacks: [...config.tech_stacks, { name: '', extensions: [], analyzers: [], paths: [], excludes: [], category: '' }],
    })
  }

  const removeStack = (index: number) => {
    onChange({ ...config, tech_stacks: config.tech_stacks.filter((_, i) => i !== index) })
    setExpandedStacks(prev => {
      const next = new Set<number>()
      for (const i of prev) {
        if (i === index) continue
        next.add(i > index ? i - 1 : i)
      }
      return next
    })
  }

  // ── Drag-to-reorder and keyboard reorder for tech stacks ──
  const [dragStackIndex, setDragStackIndex] = useState<number | null>(null)
  const [dragOverStackIndex, setDragOverStackIndex] = useState<number | null>(null)

  const handleStackDragStart = (index: number) => {
    setDragStackIndex(index)
  }

  const handleStackDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOverStackIndex(index)
  }

  const handleStackDragLeave = () => {
    setDragOverStackIndex(null)
  }

  const handleStackDrop = (index: number) => {
    if (dragStackIndex === null || dragStackIndex === index) return
    const stacks = [...config.tech_stacks]
    const [moved] = stacks.splice(dragStackIndex, 1)
    stacks.splice(index, 0, moved)
    onChange({ ...config, tech_stacks: stacks })
    setDragStackIndex(null)
    setDragOverStackIndex(null)
  }

  const handleStackDragEnd = () => {
    setDragStackIndex(null)
    setDragOverStackIndex(null)
  }

  const handleStackKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (!e.altKey) return
    if (e.key === 'ArrowUp' && index > 0) {
      e.preventDefault()
      const stacks = [...config.tech_stacks]
      ;[stacks[index - 1], stacks[index]] = [stacks[index], stacks[index - 1]]
      onChange({ ...config, tech_stacks: stacks })
    }
    if (e.key === 'ArrowDown' && index < config.tech_stacks.length - 1) {
      e.preventDefault()
      const stacks = [...config.tech_stacks]
      ;[stacks[index], stacks[index + 1]] = [stacks[index + 1], stacks[index]]
      onChange({ ...config, tech_stacks: stacks })
    }
  }

  return (
    <div className="space-y-4">
      {config.tech_stacks.length > 0 && (
        <div className="flex items-center gap-2">
          <button onClick={expandAllStacks} className="text-xs px-2 py-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            {t('config.expandAll')}
          </button>
          <button onClick={collapseAllStacks} className="text-xs px-2 py-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            {t('config.collapseAll')}
          </button>
        </div>
      )}
      {config.tech_stacks.map((stack, i) => (
        <Card
          key={i}
          draggable
          tabIndex={0}
          onDragStart={() => handleStackDragStart(i)}
          onDragOver={e => handleStackDragOver(e, i)}
          onDragLeave={handleStackDragLeave}
          onDrop={() => handleStackDrop(i)}
          onDragEnd={handleStackDragEnd}
          onKeyDown={e => handleStackKeyDown(e, i)}
          className={`${dragStackIndex === i ? 'opacity-40' : ''} ${dragOverStackIndex === i ? 'ring-2 ring-sky-400' : ''}`}
        >
          <button className="w-full text-left" onClick={() => toggleStack(i)}>
            <CardHeader className={`flex flex-row items-center justify-between ${expandedStacks.has(i) ? 'p-6 pb-2' : 'p-4'}`}>
              <span className="flex items-center gap-2 min-w-0">
                {expandedStacks.has(i) ? <ChevronDown className="w-4 h-4 shrink-0 text-slate-400" /> : <ChevronRight className="w-4 h-4 shrink-0 text-slate-400" />}
                {expandedStacks.has(i) ? (
                  <CardTitle className="text-base flex items-center gap-1.5 min-w-0">
                    <input
                      type="text"
                      value={(stackRenameInput[i] ?? stack.name) || `#${i + 1}`}
                      onChange={e => setStackRenameInput(prev => ({ ...prev, [i]: e.target.value }))}
                      onBlur={() => {
                        const val = stackRenameInput[i]
                        if (val !== undefined) {
                          setStackRenameInput(prev => { const n = { ...prev }; delete n[i]; return n })
                          if (val.trim() && val.trim() !== stack.name) {
                            updateStack(i, 'name', val.trim())
                          }
                        }
                      }}
                      onKeyDown={e => {
                        if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                      }}
                      onClick={e => e.stopPropagation()}
                      className="w-36 px-1.5 py-0.5 text-sm border rounded bg-transparent border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-sky-500"
                    />
                  </CardTitle>
                ) : (
                  <CardTitle className="text-sm font-medium truncate">
                    {stack.name || `#${i + 1}`}
                  </CardTitle>
                )}
              </span>
              <span className="flex items-center gap-2 shrink-0">
                {!expandedStacks.has(i) && (
                  <span className="text-xs text-slate-400 dark:text-slate-500">
                    {[stack.extensions?.length > 0 && `${stack.extensions.length} ext`, stack.analyzers?.length > 0 && `${stack.analyzers.length} anl`].filter(Boolean).join(' · ')}
                  </span>
                )}
                <button
                  onClick={e => { e.stopPropagation(); removeStack(i) }}
                  className="p-1.5 rounded text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  title={t('config.techStack.delete')}
                >
                  <Trash2 size={14} />
                </button>
              </span>
            </CardHeader>
          </button>
          <div className={`grid transition-all duration-200 ease-in-out ${expandedStacks.has(i) ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
            <div className="overflow-hidden min-h-0"><CardContent className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('config.techStack.category')}</label>
              <input
                type="text"
                value={stack.category || ''}
                onChange={e => updateStack(i, 'category', e.target.value || undefined)}
                className="w-full px-3 py-2 text-sm border rounded-lg bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-sky-500 focus:border-transparent outline-none"
                placeholder="e.g. Frontend"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('config.techStack.extensions')}</label>
              <TagInput tags={stack.extensions} onChange={v => updateStack(i, 'extensions', v)} placeholder="e.g. .rs" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('config.techStack.analyzers')}</label>
              <TagInput tags={stack.analyzers} onChange={v => updateStack(i, 'analyzers', v)} placeholder="e.g. file_count" suggestions={validAnalyzerIds} allowCustom={false} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('config.techStack.paths')}</label>
              <TagInput tags={stack.paths} onChange={v => updateStack(i, 'paths', v)} placeholder="e.g. src/" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('config.techStack.excludes')}</label>
              <TagInput tags={stack.excludes} onChange={v => updateStack(i, 'excludes', v)} placeholder="e.g. node_modules/" />
            </div>
          </CardContent></div>
          </div>
        </Card>
      ))}
      <button
        onClick={addStack}
        className="w-full py-2 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:border-sky-400 hover:text-sky-500 transition-colors"
      >
        + {t('config.techStack.add')}
      </button>
    </div>
  )
}

