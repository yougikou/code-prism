import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import type { TechStackInfo } from '@/services/data';

interface TechStackTabsProps {
  techStacks: TechStackInfo[];
  selectedStack: string;
  onSelect: (stack: string) => void;
}

export const TechStackTabs: React.FC<TechStackTabsProps> = ({ techStacks, selectedStack, onSelect }) => {
  const { t } = useTranslation();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [openCategory, setOpenCategory] = useState<string | null>(null);
  const [dropdownPosition, setDropdownPosition] = useState<{
    top: number;
    left: number;
    minWidth: number;
  } | null>(null);

  const closeDropdown = useCallback(() => {
    setOpenCategory(null);
    setDropdownPosition(null);
  }, []);

  // Close dropdown on any scroll (capture phase catches <main> scroll), resize, or Escape
  useEffect(() => {
    if (!openCategory) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDropdown();
    };
    window.addEventListener('scroll', closeDropdown, { passive: true, capture: true });
    window.addEventListener('resize', closeDropdown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('scroll', closeDropdown, { capture: true });
      window.removeEventListener('resize', closeDropdown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openCategory, closeDropdown]);

  // Group techStacks by category
  const groups = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const ts of techStacks) {
      const cat = ts.category && ts.category.trim() ? ts.category : '\0other';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(ts.name);
    }
    const entries = Array.from(map.entries());
    entries.sort((a, b) => {
      if (a[0] === '\0other') return 1;
      if (b[0] === '\0other') return -1;
      return a[0].localeCompare(b[0]);
    });
    for (const [, stacks] of entries) {
      stacks.sort();
    }
    return entries;
  }, [techStacks]);

  const selectedCategory = useMemo(() => {
    if (selectedStack === 'Summary') return null;
    for (const [cat, stacks] of groups) {
      if (stacks.includes(selectedStack)) return cat;
    }
    return null;
  }, [selectedStack, groups]);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (el) {
      setCanScrollLeft(el.scrollLeft > 2);
      setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 2);
    }
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    updateScrollState();

    const observer = new ResizeObserver(updateScrollState);
    observer.observe(el);

    el.addEventListener('scroll', updateScrollState, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', updateScrollState);
    };
  }, [updateScrollState, techStacks]);

  const scroll = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (el) {
      el.scrollBy({ left: direction === 'left' ? -300 : 300, behavior: 'smooth' });
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    const el = scrollRef.current;
    if (el) {
      el.scrollBy({ left: e.deltaY, behavior: 'auto' });
    }
  };

  const handleCategorySelect = (stackName: string) => {
    onSelect(stackName);
    closeDropdown();
  };

  const handleSummarySelect = () => {
    onSelect('Summary');
    closeDropdown();
  };

  const isSelected = (stackName: string) => selectedStack === stackName;
  const isCategoryActive = (category: string) => selectedCategory === category;

  const openStacks = openCategory ? groups.find(([cat]) => cat === openCategory)?.[1] : undefined;

  return (
    <div className="min-w-0 flex-1">
      <style>{`
        .tech-stack-scroll::-webkit-scrollbar { display: none; }
        .tech-stack-scroll { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      <div className="flex items-center gap-1">
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => scroll('left')}
            className="shrink-0 p-1.5 rounded-md cursor-pointer text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        <div
          ref={scrollRef}
          onWheel={handleWheel}
          role="tablist"
          className="flex items-center gap-2 overflow-x-auto flex-nowrap flex-1 tech-stack-scroll"
        >
          {/* Summary tab */}
          <button
            type="button"
            role="tab"
            aria-selected={isSelected('Summary')}
            key="Summary"
            onClick={handleSummarySelect}
            className={`
              px-2.5 py-2.5 text-sm font-medium transition-colors relative whitespace-nowrap shrink-0 rounded-t-md focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500
              ${isSelected('Summary')
                ? 'text-sky-600 dark:text-sky-400'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/40 dark:hover:bg-slate-800/60'}
            `}
          >
            {t('dashboard.summary')}
            {isSelected('Summary') && (
              <div className="absolute bottom-0 left-0 w-full h-0.5 bg-sky-600 dark:bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.5)]" />
            )}
          </button>

          {/* Category tabs (direct tab if single identical stack; anchored dropdown otherwise) */}
          {groups.map(([category, stacks]) => {
            const displayName = category === '\0other' ? t('dashboard.otherCategory') : category;
            const isDirectTab = stacks.length === 1 && stacks[0] === displayName;
            const isActive = isCategoryActive(category);
            const isOpen = openCategory === category;

            if (isDirectTab) {
              const stackName = stacks[0];
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleCategorySelect(stackName)}
                  className={`
                    px-2.5 py-2.5 text-sm font-medium transition-colors relative whitespace-nowrap shrink-0 rounded-t-md focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500
                    ${isActive
                      ? 'text-sky-600 dark:text-sky-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/40 dark:hover:bg-slate-800/60'}
                  `}
                >
                  {displayName}
                  {isActive && (
                    <div className="absolute bottom-0 left-0 w-full h-0.5 bg-sky-600 dark:bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.5)]" />
                  )}
                </button>
              );
            }

            return (
              <div key={category} className="relative shrink-0">
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-haspopup="menu"
                  aria-expanded={isOpen}
                  onClick={event => {
                    if (isOpen) {
                      closeDropdown();
                      return;
                    }
                    const rect = event.currentTarget.getBoundingClientRect();
                    const minWidth = Math.max(Math.ceil(rect.width), 160);
                    const left = Math.max(8, Math.min(rect.left, window.innerWidth - minWidth - 8));
                    setDropdownPosition({
                      top: rect.bottom + 2,
                      left,
                      minWidth,
                    });
                    setOpenCategory(category);
                  }}
                  className={`
                    px-2.5 py-2.5 text-sm font-medium transition-colors relative whitespace-nowrap flex items-center gap-1.5 rounded-t-md focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500
                    ${isOpen
                      ? 'text-sky-600 dark:text-sky-400 bg-sky-50/80 dark:bg-sky-900/30'
                      : isActive
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/40 dark:hover:bg-slate-800/60'}
                  `}
                >
                  <span>{displayName}</span>
                  {isActive ? (
                    <span className="text-xs px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 font-medium">
                      {selectedStack}
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                      {stacks.length}
                    </span>
                  )}
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180 text-sky-600 dark:text-sky-400' : ''}`} />
                  {(isActive || isOpen) && (
                    <div className="absolute bottom-0 left-0 w-full h-0.5 bg-sky-600 dark:bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.5)]" />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {canScrollRight && (
          <button
            type="button"
            onClick={() => scroll('right')}
            className="shrink-0 p-1.5 rounded-md cursor-pointer text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Portal to document.body so ancestor backdrop-blur / sticky never offsets fixed viewport coords */}
      {openCategory && dropdownPosition && openStacks && createPortal(
        <>
          <div
            className="fixed inset-0 z-[70]"
            onClick={closeDropdown}
          />
          <div
            role="menu"
            className="fixed z-[75] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl py-1 max-h-[60vh] overflow-y-auto"
            style={{
              top: dropdownPosition.top,
              left: dropdownPosition.left,
              minWidth: dropdownPosition.minWidth,
            }}
          >
            {openStacks.map(stackName => {
              const active = isSelected(stackName);
              return (
                <button
                  key={stackName}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => handleCategorySelect(stackName)}
                  className={`
                    w-full flex items-center justify-between gap-3 text-left px-3 py-2 text-sm transition-colors whitespace-nowrap
                    ${active
                      ? 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-900/30 font-medium'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60'}
                  `}
                >
                  <span>{stackName}</span>
                  {active && <Check className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
          </div>
        </>,
        document.body
      )}
    </div>
  );
};
