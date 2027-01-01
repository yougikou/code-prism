import { useState } from 'react'

// ─── Tag Input ──────────────────────────────────────────────────────────────

export function TagInput({ tags, onChange, placeholder, suggestions, allowCustom = true, maxTags }: {
  tags: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  suggestions?: string[];
  allowCustom?: boolean;
  maxTags?: number;
}) {
  const [input, setInput] = useState('')
  const [showDropdown, setShowDropdown] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)

  const filtered = suggestions
    ? suggestions.filter(s => !tags.includes(s) && s.toLowerCase().includes(input.toLowerCase()))
    : []

  const addTag = (val?: string) => {
    if (maxTags !== undefined && tags.length >= maxTags) return
    const value = val || input.trim()
    if (!value) return
    if (suggestions && !allowCustom && !suggestions.includes(value)) return
    if (!tags.includes(value)) {
      onChange([...tags, value])
    }
    setInput('')
    setShowDropdown(false)
    setActiveIndex(-1)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (activeIndex >= 0 && filtered[activeIndex]) {
        addTag(filtered[activeIndex])
      } else {
        addTag()
      }
      return
    }
    if (e.key === ',' && input.trim()) {
      e.preventDefault()
      addTag()
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex(i => Math.min(i + 1, filtered.length - 1))
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex(i => Math.max(i - 1, 0))
      return
    }
    if (e.key === 'Escape') {
      setShowDropdown(false)
      setActiveIndex(-1)
    }
  }

  return (
    <div className="relative">
      <div className="flex flex-wrap gap-1.5 p-2 border rounded-lg bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 min-h-[42px]">
        {tags.map(tag => (
          <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium rounded-md bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300">
            {tag}
            <button onClick={() => onChange(tags.filter(t => t !== tag))} className="hover:text-red-500 ml-0.5">&times;</button>
          </span>
        ))}
        <input
          value={input}
          onChange={e => { setInput(e.target.value); setShowDropdown(true); setActiveIndex(-1) }}
          onKeyDown={handleKeyDown}
          onFocus={() => setShowDropdown(true)}
          onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
          placeholder={tags.length === 0 ? (placeholder || 'Type and press Enter...') : ''}
          className="flex-1 min-w-[100px] outline-none bg-transparent text-sm text-slate-700 dark:text-slate-300 placeholder-slate-400"
          disabled={maxTags !== undefined && tags.length >= maxTags}
        />
        {maxTags !== undefined && (
          <span className="text-xs text-slate-400 dark:text-slate-500 ml-1 self-center">{tags.length}/{maxTags}</span>
        )}
      </div>
      {showDropdown && filtered.length > 0 && (
        <div className="absolute z-20 top-full mt-1 left-0 right-0 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg max-h-48 overflow-y-auto">
          {filtered.map((s, i) => (
            <button
              key={s}
              onMouseDown={e => { e.preventDefault(); addTag(s) }}
              className={`w-full text-left px-3 py-1.5 text-sm transition-colors ${
                i === activeIndex
                  ? 'bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Select Input ───────────────────────────────────────────────────────────

export function SelectInput({ value, onChange, options, label, t }: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  label?: string;
  t?: (s: string) => string;
}) {
  const _t = t || ((s: string) => s)
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="w-full px-3 py-2 text-sm border rounded-lg bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-sky-500 focus:border-transparent outline-none"
    >
      {label && <option value="" disabled>{_t(label)}</option>}
      {options.map(o => (
        <option key={o.value} value={o.value}>{_t(o.label)}</option>
      ))}
    </select>
  )
}

