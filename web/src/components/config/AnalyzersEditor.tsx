import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { FullProjectConfig } from '@/services/data'
import { Trash2, ChevronDown, ChevronRight } from 'lucide-react'
import { nextAvailableKey } from './validation'

export function AnalyzersEditor({ config, onChange }: {
  config: FullProjectConfig;
  onChange: (c: FullProjectConfig) => void;
}) {
  const { t } = useTranslation()

  // Track temporary name field edits (for smooth controlled input while renaming)
  const [editValues, setEditValues] = useState<Record<string, string>>({})
  const [nameErrors, setNameErrors] = useState<Record<string, string>>({})
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set())

  const toggleSection = (section: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev)
      if (next.has(section)) next.delete(section)
      else next.add(section)
      return next
    })
  }

  const expandAllSections = () => {
    setExpandedSections(new Set(['builtin', 'regex', 'impl', 'external']))
  }

  const collapseAllSections = () => {
    setExpandedSections(new Set())
  }

  // Map analyzer name → tech stack names that reference it
  const analyzerRefMap = useMemo(() => {
    const map: Record<string, string[]> = {}
    for (const stack of config.tech_stacks) {
      if (!stack.analyzers) continue
      for (const a of stack.analyzers) {
        if (!map[a]) map[a] = []
        map[a].push(stack.name || '(unnamed)')
      }
    }
    return map
  }, [config.tech_stacks])

  const getAllAnalyzerNames = (excludeNames: string[] = []): Set<string> => {
    const names = new Set<string>()
    for (const key of Object.keys(config.custom_regex_analyzers || {})) { if (!excludeNames.includes(key)) names.add(key) }
    for (const key of Object.keys(config.custom_impl_analyzers || {})) { if (!excludeNames.includes(key)) names.add(key) }
    for (const key of Object.keys(config.external_analyzers || {})) { if (!excludeNames.includes(key)) names.add(key) }
    for (const key of Object.keys(config.custom_cross_file_analyzers || {})) { if (!excludeNames.includes(key)) names.add(key) }
    return names
  }

  // ── Regex Analyzers ──

  const updateRegex = (name: string, field: string, value: string) => {
    const analyzers = { ...config.custom_regex_analyzers }
    analyzers[name] = { ...analyzers[name], [field]: value }
    onChange({ ...config, custom_regex_analyzers: analyzers })
  }

  const addRegex = () => {
    const key = nextAvailableKey('new_regex', config.custom_regex_analyzers)
    onChange({
      ...config,
      custom_regex_analyzers: { ...config.custom_regex_analyzers, [key]: { pattern: '', metric_key: '' } },
    })
  }

  const removeRegex = (name: string) => {
    const analyzers = { ...config.custom_regex_analyzers }
    delete analyzers[name]
    onChange({ ...config, custom_regex_analyzers: analyzers })
  }

  const renameRegex = (oldName: string, newName: string) => {
    if (oldName === newName || !newName.trim()) return
    if (getAllAnalyzerNames([oldName]).has(newName)) {
      setNameErrors(prev => ({ ...prev, [`regex:${oldName}`]: t('config.analyzers.nameDuplicate') }))
      return
    }
    setNameErrors(prev => { const next = { ...prev }; delete next[`regex:${oldName}`]; return next })
    const analyzers = { ...config.custom_regex_analyzers }
    analyzers[newName] = analyzers[oldName]
    delete analyzers[oldName]

    // Cascade: update analyzer references in tech stacks and aggregation views
    const stacks = config.tech_stacks.map(stack => ({
      ...stack,
      analyzers: stack.analyzers.map(a => a === oldName ? newName : a),
    }))
    const views = Object.fromEntries(
      Object.entries(config.aggregation_views).map(([id, view]) => [
        id,
        {
          ...view,
          func: {
            ...view.func,
            analyzer_id: view.func.analyzer_id?.map(a => a === oldName ? newName : a),
          },
        },
      ])
    )
    onChange({ ...config, custom_regex_analyzers: analyzers, tech_stacks: stacks, aggregation_views: views })
  }

  // ── Impl Analyzers ──

  const updateImpl = (name: string, field: string, value: string | undefined) => {
    const analyzers = { ...config.custom_impl_analyzers }
    analyzers[name] = { ...analyzers[name], [field]: value || undefined }
    onChange({ ...config, custom_impl_analyzers: analyzers })
  }

  const addImpl = () => {
    const key = `py_file_name_no_ext_${Date.now()}`
    onChange({
      ...config,
      custom_impl_analyzers: { ...config.custom_impl_analyzers, [key]: {} },
    })
  }

  const addCf = () => {
    const key = `new_cf_${Date.now()}`
    onChange({
      ...config,
      custom_cross_file_analyzers: { ...config.custom_cross_file_analyzers, [key]: {} },
    })
  }

  const removeImpl = (name: string) => {
    const analyzers = { ...config.custom_impl_analyzers }
    delete analyzers[name]
    onChange({ ...config, custom_impl_analyzers: analyzers })
  }

  const renameImpl = (oldName: string, newName: string) => {
    if (oldName === newName || !newName.trim()) return
    if (getAllAnalyzerNames([oldName]).has(newName)) {
      setNameErrors(prev => ({ ...prev, [`impl:${oldName}`]: t('config.analyzers.nameDuplicate') }))
      return
    }
    setNameErrors(prev => { const next = { ...prev }; delete next[`impl:${oldName}`]; return next })
    const analyzers = { ...config.custom_impl_analyzers }
    analyzers[newName] = analyzers[oldName]
    delete analyzers[oldName]

    // Cascade: update analyzer references in tech stacks and aggregation views
    const stacks = config.tech_stacks.map(stack => ({
      ...stack,
      analyzers: stack.analyzers.map(a => a === oldName ? newName : a),
    }))
    const views = Object.fromEntries(
      Object.entries(config.aggregation_views).map(([id, view]) => [
        id,
        {
          ...view,
          func: {
            ...view.func,
            analyzer_id: view.func.analyzer_id?.map(a => a === oldName ? newName : a),
          },
        },
      ])
    )
    onChange({ ...config, custom_impl_analyzers: analyzers, tech_stacks: stacks, aggregation_views: views })
  }

  // ── External Analyzers ──

  const updateExternal = (name: string, value: string) => {
    const analyzers = { ...config.external_analyzers }
    analyzers[name] = value
    onChange({ ...config, external_analyzers: analyzers })
  }

  const addExternal = () => {
    const key = nextAvailableKey('new_external', config.external_analyzers)
    onChange({ ...config, external_analyzers: { ...config.external_analyzers, [key]: '' } })
  }

  const removeExternal = (name: string) => {
    const analyzers = { ...config.external_analyzers }
    delete analyzers[name]
    onChange({ ...config, external_analyzers: analyzers })
  }

  const renameExternal = (oldName: string, newName: string) => {
    if (oldName === newName || !newName.trim()) return
    if (getAllAnalyzerNames([oldName]).has(newName)) {
      setNameErrors(prev => ({ ...prev, [`external:${oldName}`]: t('config.analyzers.nameDuplicate') }))
      return
    }
    setNameErrors(prev => { const next = { ...prev }; delete next[`external:${oldName}`]; return next })
    const analyzers = { ...config.external_analyzers }
    analyzers[newName] = analyzers[oldName]
    delete analyzers[oldName]

    // Cascade: update analyzer references in tech stacks and aggregation views
    const stacks = config.tech_stacks.map(stack => ({
      ...stack,
      analyzers: stack.analyzers.map(a => a === oldName ? newName : a),
    }))
    const views = Object.fromEntries(
      Object.entries(config.aggregation_views).map(([id, view]) => [
        id,
        {
          ...view,
          func: {
            ...view.func,
            analyzer_id: view.func.analyzer_id?.map(a => a === oldName ? newName : a),
          },
        },
      ])
    )
    onChange({ ...config, external_analyzers: analyzers, tech_stacks: stacks, aggregation_views: views })
  }

  const hasAnyAnalyzers = true // built-in analyzers always present

  const renderCard = (
    section: string,
    titleKey: string,
    addLabelKey: string,
    onAdd: () => void,
    count: number,
    children: React.ReactNode,
  ) => {
    const expanded = expandedSections.has(section)
    return (
      <Card>
        <button className="w-full text-left" onClick={() => toggleSection(section)}>
          <CardHeader className={`flex flex-row items-center justify-between ${expanded ? 'p-6 pb-2' : 'p-4'}`}>
            <span className="flex items-center gap-2 min-w-0">
              {expanded ? <ChevronDown className="w-4 h-4 shrink-0 text-slate-400" /> : <ChevronRight className="w-4 h-4 shrink-0 text-slate-400" />}
              <CardTitle className={expanded ? 'text-base' : 'text-sm font-medium truncate'}>
                {t(titleKey)}
              </CardTitle>
            </span>
            {!expanded && (
              <span className="text-xs text-slate-400 dark:text-slate-500">
                {count}
              </span>
            )}
          </CardHeader>
        </button>
        <div className={`grid transition-all duration-200 ease-in-out ${expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
          <div className="overflow-hidden min-h-0">
            <CardContent className="space-y-3">
              {count === 0 && (
                <p className="text-sm text-slate-500 italic">{t('dashboard.noData')}</p>
              )}
              {children}
              {addLabelKey && (
                <button onClick={onAdd} className="text-xs px-3 py-1.5 rounded-md bg-sky-500 text-white hover:bg-sky-600 transition-colors">
                  + {t(addLabelKey)}
                </button>
              )}
            </CardContent>
          </div>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {hasAnyAnalyzers && (
        <div className="flex items-center gap-2">
          <button onClick={expandAllSections} className="text-xs px-2 py-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            {t('config.expandAll')}
          </button>
          <button onClick={collapseAllSections} className="text-xs px-2 py-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            {t('config.collapseAll')}
          </button>
        </div>
      )}

      {(() => {
        const builtinAnalyzers = [
          { name: 'file_count', metric_key: 'file_count', category: 'size', description: 'Counts the number of files analyzed' },
          { name: 'char_count', metric_key: 'char_count', category: 'size', description: 'Counts the total number of characters' },
        ]
        return renderCard('builtin', 'config.analyzers.builtinAnalyzers', '', () => {},
          builtinAnalyzers.length,
          builtinAnalyzers.map((analyzer, index) => (
            <div key={`builtin-${index}`} className="flex items-start gap-2 p-3 border rounded-lg dark:border-slate-700 bg-slate-50 dark:bg-slate-800/30">
              <div className="flex-1 grid grid-cols-10 gap-2">
                <div className="col-span-2 px-2 py-1 text-xs font-mono text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 leading-relaxed">{analyzer.name}</div>
                <div className="col-span-2 px-2 py-1 text-xs font-mono text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 leading-relaxed">{analyzer.metric_key}</div>
                <div className="col-span-2 px-2 py-1 text-xs text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 leading-relaxed">{analyzer.category}</div>
                <div className="col-span-4 px-2 py-1 text-xs text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 leading-relaxed">{analyzer.description}</div>
                {analyzerRefMap[analyzer.name]?.length > 0 && (
                  <div className="col-span-10 flex flex-wrap items-center gap-1">
                    <span className="text-[10px] text-slate-400 font-medium">{t('config.analyzers.usedBy')}</span>
                    {analyzerRefMap[analyzer.name].map(sn => (
                      <span key={sn} className="px-1.5 py-0.5 text-[10px] rounded bg-sky-50 dark:bg-sky-900/20 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800">{sn}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))
        )
      })()}

      {renderCard('regex', 'config.analyzers.regexAnalyzers', 'config.analyzers.addRegex', addRegex,
        Object.keys(config.custom_regex_analyzers || {}).length,
        Object.entries(config.custom_regex_analyzers).map(([name, analyzer], index) => {
          const displayName = editValues[`regex:${name}`] ?? name
          const error = nameErrors[`regex:${name}`]
          return (
          <div key={`regex-${index}`} className="flex items-start gap-2 p-3 border rounded-lg dark:border-slate-700">
            <div className="flex-1 grid grid-cols-10 gap-2">
              <div className="col-span-2 flex flex-col gap-0.5">
                <input type="text" value={displayName}
                  onChange={e => setEditValues(prev => ({ ...prev, [`regex:${name}`]: e.target.value }))}
                  onFocus={() => setNameErrors(prev => { const n = { ...prev }; delete n[`regex:${name}`]; return n })}
                  onBlur={() => {
                    const val = editValues[`regex:${name}`]
                    if (val !== undefined) {
                      setEditValues(prev => { const n = { ...prev }; delete n[`regex:${name}`]; return n })
                      renameRegex(name, val)
                    }
                  }}
                  placeholder="Analyzer name"
                  className="w-full px-2 py-1 text-xs border rounded bg-white dark:bg-slate-800 dark:border-slate-700 text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-sky-500"
                />
                {error && <span className="text-red-500 text-[10px] leading-tight">{error}</span>}
              </div>
              <input type="text" value={analyzer.metric_key} onChange={e => updateRegex(name, 'metric_key', e.target.value)} placeholder="Metric key" className="col-span-2 px-2 py-1 text-xs border rounded bg-white dark:bg-slate-800 dark:border-slate-700 text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-sky-500" />
              <input type="text" value={analyzer.category || ''} onChange={e => updateRegex(name, 'category', e.target.value)} placeholder="Category" className="col-span-2 px-2 py-1 text-xs border rounded bg-white dark:bg-slate-800 dark:border-slate-700 text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-sky-500" />
              <input type="text" value={analyzer.description || ''} onChange={e => updateRegex(name, 'description', e.target.value)} placeholder="Description" className="col-span-4 px-2 py-1 text-xs border rounded bg-white dark:bg-slate-800 dark:border-slate-700 text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-sky-500" />
              <input type="text" value={analyzer.pattern} onChange={e => updateRegex(name, 'pattern', e.target.value)} placeholder="Pattern" className="col-span-10 px-2 py-1 text-xs border rounded bg-white dark:bg-slate-800 dark:border-slate-700 text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-sky-500" />
              <div className="col-span-10 flex flex-wrap items-center gap-1">
                {analyzerRefMap[name]?.length > 0 && (
                  <>
                    <span className="text-[10px] text-slate-400 font-medium">{t('config.analyzers.usedBy')}</span>
                    {analyzerRefMap[name].map(sn => (
                      <span key={sn} className="px-1.5 py-0.5 text-[10px] rounded bg-sky-50 dark:bg-sky-900/20 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800">{sn}</span>
                    ))}
                  </>
                )}
                <button onClick={() => removeRegex(name)} className="ml-auto text-red-500 hover:text-red-700 p-0.5" title="Remove"><Trash2 size={12} /></button>
              </div>
            </div>
          </div>
          )
        })
      )}

      {renderCard('impl', 'config.analyzers.implAnalyzers', '', () => { },
        Object.keys(config.custom_impl_analyzers || {}).length + Object.keys(config.custom_cross_file_analyzers || {}).length,
        <>
        {/* Sub-section: Single-File Analyzers */}
        <div className="col-span-10 mb-2">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">{t('config.analyzers.singleFileAnalyzers') || 'Single-File Analyzers'}</p>
        </div>
        {Object.entries(config.custom_impl_analyzers).map(([name, analyzer], index) => {
          const displayName = editValues[`impl:${name}`] ?? name
          const error = nameErrors[`impl:${name}`]
          return (
          <div key={`impl-${index}`} className="flex items-start gap-2 p-3 border rounded-lg dark:border-slate-700">
            <div className="flex-1 grid grid-cols-10 gap-2">
              <div className="col-span-2 flex flex-col gap-0.5">
                <input type="text" value={displayName}
                  onChange={e => setEditValues(prev => ({ ...prev, [`impl:${name}`]: e.target.value }))}
                  onFocus={() => setNameErrors(prev => { const n = { ...prev }; delete n[`impl:${name}`]; return n })}
                  onBlur={() => {
                    const val = editValues[`impl:${name}`]
                    if (val !== undefined) {
                      setEditValues(prev => { const n = { ...prev }; delete n[`impl:${name}`]; return n })
                      renameImpl(name, val)
                    }
                  }}
                  placeholder={t('config.analyzers.implNamePlaceholder')}
                  className="w-full px-2 py-1 text-xs border rounded bg-white dark:bg-slate-800 dark:border-slate-700 text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-sky-500"
                />
                {error && <span className="text-red-500 text-[10px] leading-tight">{error}</span>}
              </div>
              <input type="text" value={analyzer.metric_key || ''} onChange={e => updateImpl(name, 'metric_key', e.target.value)} placeholder="Metric key" className="col-span-2 px-2 py-1 text-xs border rounded bg-white dark:bg-slate-800 dark:border-slate-700 text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-sky-500" />
              <input type="text" value={analyzer.category || ''} onChange={e => updateImpl(name, 'category', e.target.value)} placeholder="Category" className="col-span-2 px-2 py-1 text-xs border rounded bg-white dark:bg-slate-800 dark:border-slate-700 text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-sky-500" />
              <input type="text" value={analyzer.description || ''} onChange={e => updateImpl(name, 'description', e.target.value)} placeholder="Description" className="col-span-4 px-2 py-1 text-xs border rounded bg-white dark:bg-slate-800 dark:border-slate-700 text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-sky-500" />
              <div className="col-span-10 flex flex-wrap items-center gap-1">
                {analyzerRefMap[name]?.length > 0 && (
                  <>
                    <span className="text-[10px] text-slate-400 font-medium">{t('config.analyzers.usedBy')}</span>
                    {analyzerRefMap[name].map(sn => (
                      <span key={sn} className="px-1.5 py-0.5 text-[10px] rounded bg-sky-50 dark:bg-sky-900/20 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800">{sn}</span>
                    ))}
                  </>
                )}
                <button onClick={() => removeImpl(name)} className="ml-auto text-red-500 hover:text-red-700 p-0.5" title="Remove"><Trash2 size={12} /></button>
              </div>
            </div>
          </div>
          )
        })}

        <div className="col-span-10">
          <button onClick={addImpl} className="text-xs px-3 py-1.5 rounded-md bg-sky-500 text-white hover:bg-sky-600 transition-colors">
            + {t('config.analyzers.addImpl')}
          </button>
        </div>

        {/* Sub-section: Cross-File Analyzers */}
        <div className="col-span-10 mt-4 mb-2 pt-3 border-t border-slate-200 dark:border-slate-700">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">{t('config.analyzers.crossFileAnalyzers') || 'Cross-File Analyzers'}</p>
        </div>
        {Object.entries(config.custom_cross_file_analyzers || {}).map(([name, analyzer], index) => {
          const displayName = editValues[`cf:${name}`] ?? name
          const error = nameErrors[`cf:${name}`]
          const updateCfStr = (field: string, value: string | undefined) => {
            const analyzers = { ...config.custom_cross_file_analyzers }
            analyzers[name] = { ...analyzers[name], [field]: value || undefined }
            onChange({ ...config, custom_cross_file_analyzers: analyzers })
          }
          const removeCf = () => {
            const analyzers = { ...config.custom_cross_file_analyzers }
            delete analyzers[name]
            // Also remove references in tech stacks
            const stacks = config.tech_stacks.map(stack => ({
              ...stack,
              analyzers: stack.analyzers.filter(a => a !== name),
            }))
            onChange({ ...config, custom_cross_file_analyzers: analyzers, tech_stacks: stacks })
          }
          const renameCf = (oldName: string, newName: string) => {
            if (oldName === newName || !newName.trim()) return
            if (getAllAnalyzerNames([oldName]).has(newName)) {
              setNameErrors(prev => ({ ...prev, [`cf:${oldName}`]: t('config.analyzers.nameDuplicate') }))
              return
            }
            setNameErrors(prev => { const next = { ...prev }; delete next[`cf:${oldName}`]; return next })
            const analyzers = { ...config.custom_cross_file_analyzers }
            analyzers[newName] = analyzers[oldName]
            delete analyzers[oldName]

            // Cascade: update analyzer references in tech stacks and aggregation views
            const stacks = config.tech_stacks.map(stack => ({
              ...stack,
              analyzers: stack.analyzers.map(a => a === oldName ? newName : a),
            }))
            const views = Object.fromEntries(
              Object.entries(config.aggregation_views).map(([id, view]) => [
                id,
                {
                  ...view,
                  func: {
                    ...view.func,
                    analyzer_id: view.func.analyzer_id?.map(a => a === oldName ? newName : a),
                  },
                },
              ])
            )
            onChange({ ...config, custom_cross_file_analyzers: analyzers, tech_stacks: stacks, aggregation_views: views })
          }
          return (
          <div key={`cf-${index}`} className="flex items-start gap-2 p-3 border rounded-lg dark:border-slate-700">
            <div className="flex-1 grid grid-cols-10 gap-2">
              <div className="col-span-2 flex flex-col gap-0.5">
                <input type="text" value={displayName}
                  onChange={e => setEditValues(prev => ({ ...prev, [`cf:${name}`]: e.target.value }))}
                  onFocus={() => setNameErrors(prev => { const n = { ...prev }; delete n[`cf:${name}`]; return n })}
                  onBlur={() => {
                    const val = editValues[`cf:${name}`]
                    if (val !== undefined) {
                      setEditValues(prev => { const n = { ...prev }; delete n[`cf:${name}`]; return n })
                      renameCf(name, val)
                    }
                  }}
                  placeholder="Analyzer name"
                  className="w-full px-2 py-1 text-xs border rounded bg-white dark:bg-slate-800 dark:border-slate-700 text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-sky-500"
                />
                {error && <span className="text-red-500 text-[10px] leading-tight">{error}</span>}
              </div>
              <input type="text" value={analyzer.metric_key || ''} onChange={e => updateCfStr('metric_key', e.target.value)} placeholder="Metric key" className="col-span-2 px-2 py-1 text-xs border rounded bg-white dark:bg-slate-800 dark:border-slate-700 text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-sky-500" />
              <input type="text" value={analyzer.category || ''} onChange={e => updateCfStr('category', e.target.value)} placeholder="Category" className="col-span-2 px-2 py-1 text-xs border rounded bg-white dark:bg-slate-800 dark:border-slate-700 text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-sky-500" />
              <input type="text" value={analyzer.description || ''} onChange={e => updateCfStr('description', e.target.value)} placeholder="Description" className="col-span-4 px-2 py-1 text-xs border rounded bg-white dark:bg-slate-800 dark:border-slate-700 text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-sky-500" />
              <div className="col-span-10 flex items-center justify-between mt-1">
                {analyzerRefMap[name]?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-[10px] text-slate-400 font-medium">{t('config.analyzers.usedBy')}</span>
                    {analyzerRefMap[name].map(sn => (
                      <span key={sn} className="px-1.5 py-0.5 text-[10px] rounded bg-sky-50 dark:bg-sky-900/20 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800">{sn}</span>
                    ))}
                  </div>
                )}
                <button onClick={removeCf} className="ml-auto text-red-500 hover:text-red-700 p-0.5" title="Remove"><Trash2 size={12} /></button>
              </div>
            </div>
          </div>
          )
        })}
        <div className="col-span-10">
          <button onClick={addCf} className="text-xs px-3 py-1.5 rounded-md bg-sky-500 text-white hover:bg-sky-600 transition-colors">
            + {t('config.analyzers.addCrossFile')}
          </button>
        </div>
        </>
      )}

      {renderCard('external', 'config.analyzers.externalAnalyzers', 'config.analyzers.addExternal', addExternal,
        Object.keys(config.external_analyzers || {}).length,
        Object.entries(config.external_analyzers).map(([name, path], index) => {
          const displayName = editValues[`external:${name}`] ?? name
          const error = nameErrors[`external:${name}`]
          return (
          <div key={`external-${index}`} className="flex items-start gap-2 p-3 border rounded-lg dark:border-slate-700">
            <div className="flex-1 grid grid-cols-3 gap-2">
              <div className="flex flex-col gap-0.5">
                <input type="text" value={displayName}
                  onChange={e => setEditValues(prev => ({ ...prev, [`external:${name}`]: e.target.value }))}
                  onFocus={() => setNameErrors(prev => { const n = { ...prev }; delete n[`external:${name}`]; return n })}
                  onBlur={() => {
                    const val = editValues[`external:${name}`]
                    if (val !== undefined) {
                      setEditValues(prev => { const n = { ...prev }; delete n[`external:${name}`]; return n })
                      renameExternal(name, val)
                    }
                  }}
                  placeholder="Analyzer name"
                  className="px-2 py-1 text-xs border rounded bg-white dark:bg-slate-800 dark:border-slate-700 text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-sky-500"
                />
                {error && <span className="text-red-500 text-[10px] leading-tight">{error}</span>}
              </div>
              <input type="text" value={path} onChange={e => updateExternal(name, e.target.value)} placeholder="Path to WASM" className="col-span-1 px-2 py-1 text-xs border rounded bg-white dark:bg-slate-800 dark:border-slate-700 text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-sky-500" />
              <button onClick={() => removeExternal(name)} className="text-red-500 hover:text-red-700 p-0.5 justify-self-end" title="Remove"><Trash2 size={12} /></button>
              {analyzerRefMap[name]?.length > 0 && (
                <div className="col-span-3 flex flex-wrap items-center gap-1">
                  <span className="text-[10px] text-slate-400 font-medium">{t('config.analyzers.usedBy')}</span>
                  {analyzerRefMap[name].map(sn => (
                    <span key={sn} className="px-1.5 py-0.5 text-[10px] rounded bg-sky-50 dark:bg-sky-900/20 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800">{sn}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
          )
        })
      )}

    </div>
  )
}

