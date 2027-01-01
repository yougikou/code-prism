import { useTranslation } from 'react-i18next'
import type { FullProjectConfig } from '@/services/data'
import { TagInput } from './shared'

export function GlobalExcludesEditor({ config, onChange }: {
  config: FullProjectConfig;
  onChange: (c: FullProjectConfig) => void;
}) {
  const { t } = useTranslation()
  return (
    <div>
      <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">{t('config.excludes.title')}</label>
      <TagInput
        tags={config.global_excludes}
        onChange={v => onChange({ ...config, global_excludes: v })}
        placeholder="e.g. node_modules/"
      />
    </div>
  )
}

