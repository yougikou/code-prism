import React from 'react';
import { useTranslation } from 'react-i18next';
import { BarChart3, FileText, ListTree, Maximize2, SlidersHorizontal, TrendingUp } from 'lucide-react';
import { PillGroup } from './PillGroup';
import { TOPN_OPTIONS } from './constants';

interface ViewCardProps {
  title: string;
  /** Compact cards (single metric) hide secondary button labels. */
  compact?: boolean;
  isTrend: boolean;
  onSetTrend: (trend: boolean) => void;
  onExpand?: () => void;
  onDetails?: () => void;
  onRawResults?: () => void;
  onAdjustScans?: () => void;
  changeType?: { value: string; onChange: (v: string) => void };
  topN?: { value: number; onChange: (v: number) => void };
  /** Human readable description of the range a trend is showing. */
  trendCaption?: string;
  className?: string;
  front: React.ReactNode;
  back: React.ReactNode;
}

const iconBtn =
  'h-8 px-2 inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-sky-600 dark:hover:text-sky-400 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500';

export const ViewCard: React.FC<ViewCardProps> = ({
  title, compact, isTrend, onSetTrend, onExpand, onDetails, onRawResults, onAdjustScans,
  changeType, topN, trendCaption, className = '', front, back,
}) => {
  const { t } = useTranslation();
  const label = (text: string) => <span className={compact ? 'hidden' : 'hidden sm:inline'}>{text}</span>;

  return (
    <article
      aria-label={title}
      className={`rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 shadow-sm flex flex-col min-w-0 ${className}`}
    >
      <header className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-100 dark:border-slate-700/50">
        <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 truncate min-w-0" title={title}>{title}</h3>
        <div className="flex flex-wrap items-center gap-1">
          {changeType && (
            <PillGroup
              label={t('dashboardUi.changeType')}
              title={t('dashboardUi.changeTypeHint')}
              value={changeType.value}
              onChange={changeType.onChange}
              options={[
                { value: 'A', label: 'A', title: t('dashboardUi.changeAdded'), activeClass: 'bg-emerald-600 text-white' },
                { value: 'M', label: 'M', title: t('dashboardUi.changeModified'), activeClass: 'bg-sky-600 text-white' },
                { value: 'D', label: 'D', title: t('dashboardUi.changeDeleted'), activeClass: 'bg-red-600 text-white' },
              ]}
            />
          )}
          <PillGroup
            label={t('dashboardUi.displayMode')}
            value={isTrend ? 'trend' : 'current'}
            onChange={v => onSetTrend(v === 'trend')}
            options={[
              { value: 'current', label: <><BarChart3 className="w-3.5 h-3.5" />{label(t('dashboardUi.current'))}</>, title: t('dashboardUi.currentHint') },
              { value: 'trend', label: <><TrendingUp className="w-3.5 h-3.5" />{label(t('dashboardUi.trend'))}</>, title: t('dashboardUi.trendHint') },
            ]}
          />
          {isTrend && onAdjustScans && (
            <button type="button" onClick={onAdjustScans} className={iconBtn} title={t('dashboardUi.adjustScansHint')} aria-label={t('trend.adjustScans')}>
              <SlidersHorizontal className="w-4 h-4" />
              {label(t('trend.adjustScans'))}
            </button>
          )}
          {!isTrend && onDetails && (
            <button type="button" onClick={onDetails} className={iconBtn} title={t('dashboardUi.detailsHint')} aria-label={t('dashboard.details')}>
              <ListTree className="w-4 h-4" />
              {label(t('dashboard.details'))}
            </button>
          )}
          {!isTrend && onRawResults && (
            <button type="button" onClick={onRawResults} className={iconBtn} title={t('dashboardUi.rawResultsHint')} aria-label={t('dashboard.viewRawResults')}>
              <FileText className="w-4 h-4" />
              {label(t('dashboard.viewRawResults'))}
            </button>
          )}
          {onExpand && (
            <button type="button" onClick={onExpand} className={iconBtn} title={t('dashboardUi.expandHint')} aria-label={t('dashboard.expand')}>
              <Maximize2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      <div className="p-4 flex-1">
        <div className="flip-card">
          <div className={`flip-card-inner ${isTrend ? 'flipped' : ''}`}>
            <div className="flip-card-front">{front}</div>
            <div className="flip-card-back">{back}</div>
          </div>
        </div>
        {isTrend && trendCaption && (
          <p className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/50 text-xs text-center text-slate-500 dark:text-slate-400">{trendCaption}</p>
        )}
        {topN && (
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/50 flex justify-center">
            <PillGroup
              label={t('dashboard.showTop')}
              caption={t('dashboard.showTop')}
              title={t('dashboardUi.topNHint')}
              value={topN.value}
              onChange={topN.onChange}
              options={TOPN_OPTIONS.map(n => ({ value: n as number, label: n === 0 ? t('dashboard.unlimited') : String(n) }))}
            />
          </div>
        )}
      </div>
    </article>
  );
};
