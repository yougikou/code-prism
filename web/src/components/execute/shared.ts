import i18n from '../../i18n'
import type { RepoInfo } from '@/services/data'

export interface RefSelection {
  type: 'branch' | 'commit'
  value: string
  label: string
  timestamp?: number
  short_hash?: string
}

export type StepState = 'done' | 'active' | 'pending'
export type ScanMode = 'snapshot' | 'diff'

export function formatDate(ts: number): string {
  const d = new Date(ts * 1000)
  return d.toLocaleDateString(i18n.language || 'zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function classNames(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}

export function shortUrl(gitUrl: string): string {
  const cleaned = gitUrl.trim().replace(/[?#].*$/, '').replace(/\/+$/, '')
  if (/^https?:\/\/[^/]+$/i.test(cleaned)) return ''
  return cleaned.split(/[/:]/).filter(Boolean).pop()?.replace(/\.git$/i, '') || ''
}

export function localRepoName(path: string): string {
  const cleaned = path.trim().replace(/[\\/]+$/, '')
  return cleaned.split(/[\\/]/).filter(Boolean).pop() || ''
}

export function repoDisplayName(repo: RepoInfo | undefined): string {
  if (!repo) return ''
  return repo.git_url ? shortUrl(repo.git_url) || repo.git_url : localRepoName(repo.path) || repo.path
}

export function refShort(ref: RefSelection): string {
  return ref.short_hash ?? (ref.type === 'commit' ? ref.value.slice(0, 7) : ref.value)
}

export function isSameRef(a: RefSelection | null, b: RefSelection | null): boolean {
  return !!a && !!b && a.type === b.type && a.value === b.value
}

export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

export const inputClass =
  'h-9 w-full px-3 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-50 disabled:cursor-not-allowed'

export const btnBase =
  'h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-lg text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50 disabled:cursor-not-allowed shrink-0'

export const btnSecondary =
  `${btnBase} border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700`

export const btnPrimary = `${btnBase} bg-sky-600 text-white hover:bg-sky-700`

export const btnDanger =
  `${btnBase} border border-red-200 dark:border-red-900/60 bg-white dark:bg-slate-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20`

export const chipTarget = 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
export const chipBase = 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'

export interface ScanMeta {
  mode: ScanMode
  target: string
  base?: string
  startedAt: number
}
