import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { FullProjectConfig, AggregationFunc } from '@/services/data'
import { Trash2, ChevronDown, ChevronRight } from 'lucide-react'
import { TagInput, SelectInput } from './shared'

const CHART_TYPES = [
  { value: '', label: 'config.views.chartTypes.default' },
  { value: 'bar_row', label: 'config.views.chartTypes.bar_row' },
  { value: 'bar_col', label: 'config.views.chartTypes.bar_col' },
  { value: 'pie', label: 'config.views.chartTypes.pie' },
  { value: 'line', label: 'config.views.chartTypes.line' },
  { value: 'stacked_bar', label: 'config.views.chartTypes.stacked_bar' },
  { value: 'heatmap', label: 'config.views.chartTypes.heatmap' },
  { value: 'radar', label: 'config.views.chartTypes.radar' },
  { value: 'gauge', label: 'config.views.chartTypes.gauge' },
  { value: 'table', label: 'config.views.chartTypes.table' },
  { value: 'card', label: 'config.views.chartTypes.card' },
]

const CHANGE_TYPE_MODES = [
  { value: '', label: 'config.views.changeTypeModes.none' },
  { value: 'all', label: 'config.views.changeTypeModes.all' },
  { value: 'switchable', label: 'config.views.changeTypeModes.switchable' },
]

const GROUP_BY_OPTIONS = ['tech_stack', 'category', 'metric_key', 'analyzer_id', 'extension', 'file_path']

const FUNC_TYPES = [
  { value: 'top_n', label: 'config.views.funcTypes.top_n' },
  { value: 'sum', label: 'config.views.funcTypes.sum' },
  { value: 'avg', label: 'config.views.funcTypes.avg' },
  { value: 'min', label: 'config.views.funcTypes.min' },
  { value: 'max', label: 'config.views.funcTypes.max' },
  { value: 'distribution', label: 'config.views.funcTypes.distribution' },
]

// Recommended aggregation function types per chart type
const CHART_RECOMMENDED_FUNCS: Record<string, string[]> = {
  '': ['top_n', 'sum', 'avg', 'min', 'max', 'distribution'],
  card: ['sum', 'avg', 'min', 'max'],
  gauge: ['sum', 'avg', 'min', 'max'],
  table: ['top_n', 'sum', 'avg', 'min', 'max', 'distribution'],
  bar_row: ['top_n', 'sum', 'avg', 'min', 'max', 'distribution'],
  bar_horizontal: ['top_n', 'sum', 'avg', 'min', 'max', 'distribution'],
  bar_col: ['top_n', 'sum', 'avg', 'min', 'max', 'distribution'],
  bar_vertical: ['top_n', 'sum', 'avg', 'min', 'max', 'distribution'],
  pie: ['sum', 'avg', 'min', 'max', 'distribution'],
  line: ['top_n', 'sum', 'avg', 'min', 'max', 'distribution'],
  stacked_bar: ['top_n', 'sum', 'avg', 'min', 'max'],
  heatmap: ['sum', 'avg'],
  radar: ['sum', 'avg'],
}


export function ViewsEditor({ config, onChange }: {
  config: FullProjectConfig;
  onChange: (c: FullProjectConfig) => void;
}) {
  const { t } = useTranslation()
  const [expandedViews, setExpandedViews] = useState<Set<string>>(new Set())
  const [viewRenameInput, setViewRenameInput] = useState<Record<string, string>>({})
  const [viewNameErrors, setViewNameErrors] = useState<Record<string, string>>({})

  const toggleView = (id: string) => {
    setExpandedViews(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const expandAllViews = () => {
    setExpandedViews(new Set(Object.keys(config.aggregation_views)))
  }

  const collapseAllViews = () => {
    setExpandedViews(new Set())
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

  const updateView = (id: string, field: string, value: string | number | boolean | string[] | undefined) => {
    const views = { ...config.aggregation_views }
    views[id] = { ...views[id], [field]: value }
    onChange({ ...config, aggregation_views: views })
  }

  const updateFunc = (id: string, field: string, value: string | string[] | number | number[] | undefined) => {
    const views = { ...config.aggregation_views }
    views[id] = { ...views[id], func: { ...views[id].func, [field]: value } }
    onChange({ ...config, aggregation_views: views })
  }

  const handleChartTypeChange = (id: string, chartType: string) => {
    const view = config.aggregation_views[id]
    const recommended = CHART_RECOMMENDED_FUNCS[chartType || ''] || CHART_RECOMMENDED_FUNCS['']
    const views = { ...config.aggregation_views }

    // Auto-switch func.type if current type is not recommended for this chart
    if (chartType && !recommended.includes(view.func.type)) {
      const newType = recommended[0]
      views[id] = {
        ...views[id],
        chart_type: chartType,
        func: {
          type: newType,
          analyzer_id: view.func.analyzer_id,
          tag_filters: view.func.tag_filters,
          ...(newType === 'distribution' ? { buckets: [] as number[] } : {}),
        } as AggregationFunc,
      }
    } else {
      views[id] = { ...views[id], chart_type: chartType || undefined }
    }

    onChange({ ...config, aggregation_views: views })
  }

  const handleFuncTypeChange = (id: string, newType: string) => {
    const view = config.aggregation_views[id]
    const views = { ...config.aggregation_views }

    views[id] = {
      ...views[id],
      func: {
        type: newType,
        analyzer_id: view.func.analyzer_id,
        tag_filters: view.func.tag_filters,
        ...(newType === 'distribution' ? { buckets: [] as number[] } : {}),
      } as AggregationFunc,
    }

    onChange({ ...config, aggregation_views: views })
  }

  const addView = () => {
    const key = `new_view_${Date.now()}`
    onChange({
      ...config,
      aggregation_views: {
        ...config.aggregation_views,
        [key]: { title: 'New View', tech_stacks: [], width: 2, func: { type: 'top_n' } },
      },
    })
  }

  const removeView = (id: string) => {
    const views = { ...config.aggregation_views }
    delete views[id]
    onChange({ ...config, aggregation_views: views })
    setExpandedViews(prev => {
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }

  const renameView = (oldId: string, newId: string) => {
    const trimmed = newId.trim()
    if (oldId === trimmed || !trimmed) return
    if (config.aggregation_views[trimmed]) {
      setViewNameErrors(prev => ({ ...prev, [oldId]: t('config.analyzers.nameDuplicate') }))
      return
    }
    setViewNameErrors(prev => { const next = { ...prev }; delete next[oldId]; return next })
    const views = { ...config.aggregation_views }
    views[trimmed] = views[oldId]
    delete views[oldId]
    onChange({ ...config, aggregation_views: views })
  }

  // ── Drag-to-reorder and keyboard reorder for views ──
  const [dragViewIndex, setDragViewIndex] = useState<number | null>(null)
  const [dragOverViewIndex, setDragOverViewIndex] = useState<number | null>(null)
  const viewEntries = Object.entries(config.aggregation_views)

  const handleViewDragStart = (index: number) => {
    setDragViewIndex(index)
  }

  const handleViewDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOverViewIndex(index)
  }

  const handleViewDragLeave = () => {
    setDragOverViewIndex(null)
  }

  const handleViewDrop = (index: number) => {
    if (dragViewIndex === null || dragViewIndex === index) return
    const entries = [...viewEntries]
    const [moved] = entries.splice(dragViewIndex, 1)
    entries.splice(index, 0, moved)
    onChange({ ...config, aggregation_views: Object.fromEntries(entries) })
    setDragViewIndex(null)
    setDragOverViewIndex(null)
  }

  const handleViewDragEnd = () => {
    setDragViewIndex(null)
    setDragOverViewIndex(null)
  }

  const handleViewKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (!e.altKey) return
    if (e.key === 'ArrowUp' && index > 0) {
      e.preventDefault()
      const entries = [...viewEntries]
      ;[entries[index - 1], entries[index]] = [entries[index], entries[index - 1]]
      onChange({ ...config, aggregation_views: Object.fromEntries(entries) })
    }
    if (e.key === 'ArrowDown' && index < viewEntries.length - 1) {
      e.preventDefault()
      const entries = [...viewEntries]
      ;[entries[index], entries[index + 1]] = [entries[index + 1], entries[index]]
      onChange({ ...config, aggregation_views: Object.fromEntries(entries) })
    }
  }

  return (
    <div className="space-y-4">
      {Object.keys(config.aggregation_views).length > 0 && (
        <div className="flex items-center gap-2">
          <button onClick={expandAllViews} className="text-xs px-2 py-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            {t('config.expandAll')}
          </button>
          <button onClick={collapseAllViews} className="text-xs px-2 py-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            {t('config.collapseAll')}
          </button>
        </div>
      )}
      {viewEntries.map(([id, view], idx) => (
        <Card
          key={id}
          draggable
          tabIndex={0}
          onDragStart={() => handleViewDragStart(idx)}
          onDragOver={e => handleViewDragOver(e, idx)}
          onDragLeave={handleViewDragLeave}
          onDrop={() => handleViewDrop(idx)}
          onDragEnd={handleViewDragEnd}
          onKeyDown={e => handleViewKeyDown(e, idx)}
          className={`${dragViewIndex === idx ? 'opacity-40' : ''} ${dragOverViewIndex === idx ? 'ring-2 ring-sky-400' : ''}`}
        >
          <button className="w-full text-left" onClick={() => toggleView(id)}>
            <CardHeader className={`flex flex-row items-center justify-between ${expandedViews.has(id) ? 'p-6 pb-2' : 'p-4'}`}>
              <span className="flex items-center gap-2 min-w-0">
                {expandedViews.has(id) ? <ChevronDown className="w-4 h-4 shrink-0 text-slate-400" /> : <ChevronRight className="w-4 h-4 shrink-0 text-slate-400" />}
                {expandedViews.has(id) ? (
                  <CardTitle className="text-base flex items-center gap-1.5 min-w-0">
                    <input
                      type="text"
                      value={viewRenameInput[id] ?? id}
                      onChange={e => setViewRenameInput(prev => ({ ...prev, [id]: e.target.value }))}
                      onFocus={() => setViewNameErrors(prev => { const n = { ...prev }; delete n[id]; return n })}
                      onBlur={() => {
                        const val = viewRenameInput[id]
                        if (val !== undefined) {
                          setViewRenameInput(prev => { const n = { ...prev }; delete n[id]; return n })
                          renameView(id, val)
                        }
                      }}
                      onKeyDown={e => {
                        if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                      }}
                      onClick={e => e.stopPropagation()}
                      className="w-28 px-1.5 py-0.5 text-sm border rounded bg-transparent border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-sky-500"
                    />
                    {viewNameErrors[id] && <span className="text-red-500 text-[10px] leading-tight shrink-0">{viewNameErrors[id]}</span>}
                    {view.title ? <><span className="text-slate-400 dark:text-slate-500 mx-1.5">—</span><span className="truncate">{view.title}</span></> : ''}
                  </CardTitle>
                ) : (
                  <CardTitle className="text-sm font-medium truncate">
                    {view.title || id}
                  </CardTitle>
                )}
              </span>
              <span className="flex items-center gap-2 shrink-0">
                {!expandedViews.has(id) && (
                  <span className="text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1">
                    {t(CHART_TYPES.find(ct => ct.value === view.chart_type)?.label || '') || view.chart_type || view.func.type}
                    <span className="text-slate-300 dark:text-slate-600">·</span>
                    w:{view.width ?? 2}
                  </span>
                )}
                <button
                  onClick={e => { e.stopPropagation(); removeView(id) }}
                  className="p-1.5 rounded text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  title={t('config.techStack.delete')}
                >
                  <Trash2 size={14} />
                </button>
              </span>
            </CardHeader>
          </button>
          <div className={`grid transition-all duration-200 ease-in-out ${expandedViews.has(id) ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
            <div className={`${expandedViews.has(id) ? '' : 'overflow-hidden'} min-h-0`}><CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('config.views.viewTitle')}</label>
                <input type="text" value={view.title} onChange={e => updateView(id, 'title', e.target.value)}
                  className="w-full px-3 py-2 text-sm border rounded-lg bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-sky-500 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('config.views.chartType')}</label>
                <SelectInput value={view.chart_type || ''} onChange={v => handleChartTypeChange(id, v)} options={CHART_TYPES} t={t} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('config.views.width')}</label>
                <SelectInput value={String(view.width ?? 2)} onChange={v => updateView(id, 'width', Number(v))} options={[
                  { value: '1', label: '1' },
                  { value: '2', label: '2' },
                  { value: '3', label: '3' },
                  { value: '4', label: '4' },
                ]} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('config.views.techStacks')}</label>
              <TagInput tags={view.tech_stacks || []} onChange={v => updateView(id, 'tech_stacks', v)} placeholder="Leave empty for Summary" suggestions={['All', ...config.tech_stacks.map(s => s.name)]} allowCustom={false} />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t('config.views.analyzerId')}</label>
              <TagInput tags={view.func.analyzer_id || []} onChange={v => updateFunc(id, 'analyzer_id', v.length > 0 ? v : undefined)} suggestions={validAnalyzerIds} allowCustom={false} placeholder="Select analyzer IDs..." />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('config.views.changeTypeMode')}</label>
                <SelectInput value={view.change_type_mode || ''} onChange={v => updateView(id, 'change_type_mode', v || undefined)} options={CHANGE_TYPE_MODES} t={t} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('config.views.groupBy')}</label>
                <TagInput tags={view.group_by || []} onChange={v => updateView(id, 'group_by', v)} suggestions={GROUP_BY_OPTIONS} allowCustom={false} placeholder="e.g. tech_stack, category" maxTags={2} />
              </div>
              <div className="flex items-start gap-2">
                <div className="w-36 shrink-0">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('config.views.funcType')}</label>
                  <SelectInput value={view.func.type} onChange={v => handleFuncTypeChange(id, v)} options={FUNC_TYPES} t={t} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('config.views.includeChildren')}</label>
                  <label className="relative inline-flex items-center cursor-pointer mt-2">
                    <input type="checkbox" checked={view.include_children !== false} onChange={e => updateView(id, 'include_children', e.target.checked)}
                      className="sr-only peer" />
                    <div className="w-9 h-5 bg-slate-300 dark:bg-slate-600 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-sky-500 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-sky-500"></div>
                  </label>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('config.views.showTrend')}</label>
                  <label className="relative inline-flex items-center cursor-pointer mt-2">
                    <input type="checkbox" checked={view.trend === true} onChange={e => updateView(id, 'trend', e.target.checked || undefined)}
                      className="sr-only peer" />
                    <div className="w-9 h-5 bg-slate-300 dark:bg-slate-600 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-sky-500 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-sky-500"></div>
                  </label>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('config.views.detailView', 'Detail View')}</label>
                  <label className="relative inline-flex items-center cursor-pointer mt-2">
                    <input type="checkbox" checked={view.detail_view === true} onChange={e => updateView(id, 'detail_view', e.target.checked || undefined)}
                      className="sr-only peer" />
                    <div className="w-9 h-5 bg-slate-300 dark:bg-slate-600 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-sky-500 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-sky-500"></div>
                  </label>
                </div>
              </div>
            </div>
            {view.func.type === 'distribution' && (
              <div>
                <label className="block text-xs text-slate-400 mb-1">{t('config.views.buckets')}</label>
                <input type="text" value={(view.func.buckets || []).join(',')} onChange={e => updateFunc(id, 'buckets', e.target.value.split(',').map(Number).filter(n => !isNaN(n)))}
                  placeholder="e.g. 0,10,50,100"
                  className="w-full px-3 py-2 text-sm border rounded-lg bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-sky-500" />
              </div>
            )}
          </CardContent></div>
          </div>
        </Card>
      ))}
      <button
        onClick={addView}
        className="w-full py-2 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:border-sky-400 hover:text-sky-500 transition-colors"
      >
        + {t('config.views.add')}
      </button>
    </div>
  )
}

