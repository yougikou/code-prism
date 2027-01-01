import { useTranslation } from 'react-i18next';
import { Box, Layers, GitGraph, Sun, Moon, ChevronDown, LayoutDashboard, Play, Settings, Check, Archive, FolderGit2 } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { Dropdown } from '@/components/ui/dropdown';
import { LanguageSwitcher } from './LanguageSwitcher';

const iconBtn = 'flex items-center justify-center h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 transition-colors';

export const Header: React.FC = () => {
  const { t } = useTranslation();
  const {
    currentPage, navigateTo,
    currentProject, setProject,
    projectList,
    viewMode, setViewMode,
    theme, toggleTheme,
  } = useApp();

  const activeProjects = projectList.filter(project => !project.archived);
  const archivedProjects = projectList.filter(project => project.archived);
  const current = projectList.find(p => p.name === currentProject);
  const projectName = currentProject || activeProjects[0]?.name || t('header.noProject');

  const pageNav = [
    { key: 'dashboard' as const, label: t('nav.dashboard'), hint: t('nav.dashboardHint'), Icon: LayoutDashboard },
    { key: 'execute' as const, label: t('nav.execute'), hint: t('nav.executeHint'), Icon: Play },
    { key: 'config' as const, label: t('nav.config'), hint: t('nav.configHint'), Icon: Settings },
  ];

  const modes = [
    { key: 'snapshot' as const, label: t('header.snapshot'), hint: t('header.snapshotHint'), Icon: Layers },
    { key: 'diff' as const, label: t('header.diff'), hint: t('header.diffHint'), Icon: GitGraph },
  ];

  const itemCls = (selected: boolean) =>
    `w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-slate-100 dark:hover:bg-slate-700 ${
      selected ? 'text-sky-600 dark:text-sky-400' : 'text-slate-700 dark:text-slate-100'}`;

  return (
    <header className="h-14 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-4 px-4 lg:px-6 shrink-0 z-[60] sticky top-0 backdrop-blur-md transition-colors">
      {/* Left: brand · project · page navigation */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400 text-lg font-bold shrink-0">
          <Box className="w-6 h-6" />
          <span className="hidden md:inline">CodePrism</span>
        </div>

        <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 shrink-0" />

        {/* Project selector: always a visible, labelled control */}
        <Dropdown
          label={t('header.switchProject')}
          triggerClassName="flex items-center gap-2 h-9 max-w-[220px] pl-2.5 pr-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          trigger={() => (
            <>
              <FolderGit2 className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="flex flex-col items-start leading-tight min-w-0">
                <span className="text-[10px] uppercase tracking-wide text-slate-400">{t('header.projectLabel')}</span>
                <span className="font-medium text-slate-800 dark:text-slate-100 truncate max-w-[140px]">{projectName}</span>
              </span>
              {current?.archived && <Archive className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </>
          )}
        >
          {close => (
            <>
              {activeProjects.length === 0 && (
                <div className="px-3 py-2 text-sm text-slate-500">{t('header.noProject')}</div>
              )}
              {activeProjects.map(p => (
                <button key={p.name} role="menuitemradio" aria-checked={p.name === currentProject}
                  onClick={() => { setProject(p.name); close(); }} className={itemCls(p.name === currentProject)}>
                  <span className="flex-1 truncate">{p.name}</span>
                  {p.name === currentProject && <Check className="w-4 h-4" />}
                </button>
              ))}
              {archivedProjects.length > 0 && (
                <div className="mt-1 pt-1 border-t border-slate-200 dark:border-slate-700">
                  <div className="px-3 py-1 text-[10px] uppercase tracking-wide text-slate-400">{t('config.archived')}</div>
                  {archivedProjects.map(p => (
                    <button key={p.name} role="menuitemradio" aria-checked={p.name === currentProject}
                      onClick={() => { setProject(p.name); close(); }}
                      className={`${itemCls(p.name === currentProject)} !text-amber-600 dark:!text-amber-400`}>
                      <Archive className="w-3.5 h-3.5" />
                      <span className="flex-1 truncate">{p.name}</span>
                      {p.name === currentProject && <Check className="w-4 h-4" />}
                    </button>
                  ))}
                </div>
              )}
              <div className="mt-1 pt-1 border-t border-slate-200 dark:border-slate-700">
                <button onClick={() => { navigateTo('config'); close(); }} className={itemCls(false)}>
                  <Settings className="w-4 h-4" />
                  {t('header.manageProjects')}
                </button>
              </div>
            </>
          )}
        </Dropdown>

        <nav aria-label={t('header.mainNav')} className="flex items-center gap-1">
          {pageNav.map(({ key, label, hint, Icon }) => (
            <button
              key={key}
              onClick={() => navigateTo(key)}
              title={hint}
              aria-current={currentPage === key ? 'page' : undefined}
              className={`flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm font-medium transition-colors ${
                currentPage === key
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Right: view mode (dashboard only) · language · theme */}
      <div className="flex items-center gap-2 shrink-0">
        {currentPage === 'dashboard' && (
          <div role="radiogroup" aria-label={t('header.viewMode')}
            className="flex items-center gap-0.5 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
            <span className="hidden lg:inline pl-2 pr-1 text-xs text-slate-400">{t('header.viewMode')}</span>
            {modes.map(({ key, label, hint, Icon }) => (
              <button
                key={key}
                role="radio"
                aria-checked={viewMode === key}
                title={hint}
                onClick={() => setViewMode(key)}
                className={`flex items-center gap-1.5 h-8 px-2.5 rounded-md text-sm font-medium transition-all ${
                  viewMode === key
                    ? 'bg-white dark:bg-sky-500 text-sky-600 dark:text-slate-900 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>
        )}

        <LanguageSwitcher />

        <button
          onClick={toggleTheme}
          className={iconBtn}
          aria-label={theme === 'dark' ? t('header.switchToLight') : t('header.switchToDark')}
          title={theme === 'dark' ? t('header.switchToLight') : t('header.switchToDark')}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
