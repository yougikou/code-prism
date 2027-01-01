import type { FullProjectConfig } from '@/services/data'

export type ConfigSection = 'projects' | 'tech_stacks' | 'global_excludes' | 'analyzers' | 'views'

export interface ConfigIssue {
  section: ConfigSection
  severity: 'error' | 'warning'
  /** i18n key under configUi.validation */
  key: string
  params: Record<string, string | number>
}

const BUILTIN_ANALYZERS = ['file_count', 'char_count']

export function analyzerIds(config: FullProjectConfig): Set<string> {
  const ids = new Set<string>(BUILTIN_ANALYZERS)
  for (const k of Object.keys(config.custom_regex_analyzers || {})) ids.add(k)
  for (const k of Object.keys(config.custom_impl_analyzers || {})) ids.add(k)
  for (const k of Object.keys(config.external_analyzers || {})) ids.add(k)
  for (const k of Object.keys(config.custom_cross_file_analyzers || {})) { ids.add(k); ids.add(`${k}_aggregated`) }
  return ids
}

/** Pure client-side validation. Errors block saving; warnings are informational. */
export function validateConfig(config: FullProjectConfig): ConfigIssue[] {
  const issues: ConfigIssue[] = []

  // Analyzer names must be unique across all custom categories (same rule as before).
  const seen = new Set<string>()
  const dups = new Set<string>()
  for (const group of [config.custom_regex_analyzers, config.custom_impl_analyzers, config.external_analyzers, config.custom_cross_file_analyzers]) {
    for (const name of Object.keys(group || {})) {
      if (seen.has(name)) dups.add(name)
      else seen.add(name)
    }
  }
  for (const name of dups) issues.push({ section: 'analyzers', severity: 'error', key: 'dupAnalyzer', params: { name } })

  const known = analyzerIds(config)
  const stackNames = new Map<string, number>()
  config.tech_stacks.forEach((stack, i) => {
    const name = stack.name.trim()
    if (!name) {
      issues.push({ section: 'tech_stacks', severity: 'error', key: 'stackNameEmpty', params: { index: i + 1 } })
      return
    }
    stackNames.set(name, (stackNames.get(name) ?? 0) + 1)
    if (!stack.extensions || stack.extensions.length === 0) {
      issues.push({ section: 'tech_stacks', severity: 'warning', key: 'stackNoExt', params: { name } })
    }
    for (const a of stack.analyzers || []) {
      if (!known.has(a)) issues.push({ section: 'tech_stacks', severity: 'warning', key: 'stackUnknownAnalyzer', params: { name, analyzer: a } })
    }
  })
  for (const [name, count] of stackNames) {
    if (count > 1) issues.push({ section: 'tech_stacks', severity: 'error', key: 'stackNameDup', params: { name } })
  }

  for (const [id, view] of Object.entries(config.aggregation_views || {})) {
    for (const stack of view.tech_stacks || []) {
      if (stack !== 'All' && !stackNames.has(stack)) {
        issues.push({ section: 'views', severity: 'warning', key: 'viewUnknownStack', params: { view: id, stack } })
      }
    }
  }
  return issues
}

/** Sections whose slice of the config differs from the saved snapshot. */
export function dirtySections(config: FullProjectConfig, original: FullProjectConfig): ConfigSection[] {
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
  const out: ConfigSection[] = []
  if (!same(config.tech_stacks, original.tech_stacks)) out.push('tech_stacks')
  if (!same(config.global_excludes, original.global_excludes)) out.push('global_excludes')
  if (!same(
    [config.custom_regex_analyzers, config.custom_impl_analyzers, config.external_analyzers, config.custom_cross_file_analyzers],
    [original.custom_regex_analyzers, original.custom_impl_analyzers, original.external_analyzers, original.custom_cross_file_analyzers],
  )) out.push('analyzers')
  if (!same(config.aggregation_views, original.aggregation_views)) out.push('views')
  return out
}

export function nextAvailableKey(prefix: string, existing: Record<string, unknown> | undefined): string {
  const keys = existing ?? {}
  let index = 1
  while (`${prefix}_${index}` in keys) index += 1
  return `${prefix}_${index}`
}
