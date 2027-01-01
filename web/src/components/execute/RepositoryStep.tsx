import { useTranslation } from 'react-i18next'
import {
  CheckIcon,
  FolderGit2Icon,
  GitBranchIcon,
  InfoIcon,
  LoaderIcon,
  RefreshCwIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react'
import type { FullProjectConfig, RepoInfo } from '@/services/data'
import {
  btnDanger,
  btnPrimary,
  btnSecondary,
  classNames,
  inputClass,
  localRepoName,
  repoDisplayName,
  shortUrl,
  type StepState,
} from './shared'
import { StepCard } from './ui'

export interface RepositoryStepProps {
  state: StepState
  reposList: RepoInfo[]
  loadingRepos: boolean
  activeRepo: RepoInfo | undefined
  repoId: string | null
  showRepoPicker: boolean
  currentBranch: string
  repoSource: 'clone' | 'local'
  gitUrl: string
  localPath: string
  projectName: string
  currentProject: string
  existingProjectNames: string[]
  templates: Record<string, FullProjectConfig>
  selectedTemplate: string
  isCloning: boolean
  isAddingLocal: boolean
  currentProjectArchived: boolean
  cloneError: string | null
  cloneSuccess: string | null
  onChangeRepoSource: (source: 'clone' | 'local') => void
  onChangeGitUrl: (url: string) => void
  onChangeLocalPath: (path: string) => void
  onChangeProjectName: (name: string) => void
  onChangeTemplate: (name: string) => void
  onClone: () => void
  onAddLocal: () => void
  onSelectRepo: (repo: RepoInfo) => void
  onRequestDeleteRepo: (repo: RepoInfo) => void
  onSwitchRepo: () => void
  onCancelSwitch: () => void
}

export default function RepositoryStep({
  state,
  reposList,
  loadingRepos,
  activeRepo,
  repoId,
  showRepoPicker,
  currentBranch,
  repoSource,
  gitUrl,
  localPath,
  projectName,
  currentProject,
  existingProjectNames,
  templates,
  selectedTemplate,
  isCloning,
  isAddingLocal,
  currentProjectArchived,
  cloneError,
  cloneSuccess,
  onChangeRepoSource,
  onChangeGitUrl,
  onChangeLocalPath,
  onChangeProjectName,
  onChangeTemplate,
  onClone,
  onAddLocal,
  onSelectRepo,
  onRequestDeleteRepo,
  onSwitchRepo,
  onCancelSwitch,
}: RepositoryStepProps) {
  const { t } = useTranslation()
  const isCollapsedToSelected = Boolean(repoId && !showRepoPicker)
  const projectExists = Boolean(projectName && existingProjectNames.includes(projectName))

  const headerActions = isCollapsedToSelected ? (
    <button
      type="button"
      onClick={onSwitchRepo}
      className={btnSecondary}
      title={t('executeUi.switchRepoTooltip')}
    >
      <RefreshCwIcon className="w-4 h-4" />
      {t('executeUi.switchRepo')}
    </button>
  ) : repoId && showRepoPicker ? (
    <button
      type="button"
      onClick={onCancelSwitch}
      className={btnSecondary}
    >
      {t('common.cancel')}
    </button>
  ) : undefined

  return (
    <StepCard
      index={1}
      title={t('executeUi.repoTitle')}
      subtitle={isCollapsedToSelected && activeRepo ? (activeRepo.git_url || activeRepo.path) : t('executeUi.repoSubtitle')}
      state={state}
      actions={headerActions}
    >
      {isCollapsedToSelected && activeRepo ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-700 dark:text-slate-200">
            <span className="inline-flex items-center gap-2 font-medium min-w-0">
              <FolderGit2Icon className="w-4 h-4 text-sky-500 shrink-0" />
              <span className="truncate">{repoDisplayName(activeRepo)}</span>
            </span>
            {currentBranch && (
              <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300 font-medium">
                <GitBranchIcon className="w-3.5 h-3.5" />
                {currentBranch}
              </span>
            )}
          </div>

          {cloneSuccess && (
            <div role="status" className="p-3 rounded-lg border border-emerald-300 dark:border-emerald-700/60 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-200 text-sm flex items-center gap-2">
              <CheckIcon className="w-4 h-4 shrink-0" />
              <span>{cloneSuccess}</span>
            </div>
          )}
          {cloneError && (
            <div role="alert" className="p-3 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-200 text-sm flex items-center gap-2">
              <XIcon className="w-4 h-4 shrink-0" />
              <span>{cloneError}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {cloneSuccess && (
            <div role="status" className="p-3 rounded-lg border border-emerald-300 dark:border-emerald-700/60 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-200 text-sm flex items-center gap-2">
              <CheckIcon className="w-4 h-4 shrink-0" />
              <span>{cloneSuccess}</span>
            </div>
          )}

          {/* Registered repositories */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('executeUi.registered')}
            </h3>
            {loadingRepos ? (
              <div className="flex items-center justify-center py-6 text-slate-400">
                <LoaderIcon className="w-5 h-5 animate-spin" />
              </div>
            ) : reposList.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-3 px-3 rounded-lg border border-dashed border-slate-200 dark:border-slate-700">
                {t('executeUi.noRepos')}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-700/60 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                {reposList.map(repo => {
                  const name = repoDisplayName(repo)
                  const isCurrent = repo.repo_id === repoId
                  return (
                    <li
                      key={repo.repo_id}
                      className={classNames(
                        'flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-3.5 py-3 transition-colors',
                        isCurrent
                          ? 'bg-sky-50/70 dark:bg-sky-900/15'
                          : 'bg-white dark:bg-slate-800/40 hover:bg-slate-50 dark:hover:bg-slate-700/30',
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          {repo.git_url ? (
                            <GitBranchIcon className="w-4 h-4 text-sky-500 shrink-0" />
                          ) : (
                            <FolderGit2Icon className="w-4 h-4 text-sky-500 shrink-0" />
                          )}
                          <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {name}
                          </span>
                          {repo.current_branch && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
                              {repo.current_branch}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 pl-6" title={repo.git_url || repo.path}>
                          {repo.git_url || repo.path}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 pl-6 sm:pl-0">
                        <button
                          type="button"
                          onClick={() => onSelectRepo(repo)}
                          className={isCurrent ? btnSecondary : btnPrimary}
                        >
                          {isCurrent ? t('execute.selected') : t('execute.select')}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDeleteRepo(repo)}
                          disabled={currentProjectArchived}
                          className={`${btnDanger} !px-2.5`}
                          title={t('executeUi.removeTooltip')}
                          aria-label={t('executeUi.removeAria', { name })}
                        >
                          <Trash2Icon className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          {/* Add new repository */}
          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-700/60">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('executeUi.addNew')}
            </h3>

            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-900/60" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={repoSource === 'clone'}
                title={t('executeUi.cloneTooltip')}
                onClick={() => onChangeRepoSource('clone')}
                className={classNames(
                  'h-8 px-3 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors',
                  repoSource === 'clone'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200',
                )}
              >
                <GitBranchIcon className="w-3.5 h-3.5" />
                {t('execute.cloneTab')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={repoSource === 'local'}
                title={t('executeUi.localTooltip')}
                onClick={() => onChangeRepoSource('local')}
                className={classNames(
                  'h-8 px-3 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors',
                  repoSource === 'local'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200',
                )}
              >
                <FolderGit2Icon className="w-3.5 h-3.5" />
                {t('execute.localRepoTab')}
              </button>
            </div>

            {repoSource === 'clone' ? (
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  placeholder={t('execute.clonePlaceholder')}
                  aria-label={t('execute.cloneTab')}
                  value={gitUrl}
                  onChange={e => {
                    const value = e.target.value
                    const previousDerived = shortUrl(gitUrl)
                    onChangeGitUrl(value)
                    if (!projectName || projectName === previousDerived || projectName === currentProject) {
                      onChangeProjectName(shortUrl(value))
                    }
                  }}
                  onKeyDown={e => e.key === 'Enter' && onClone()}
                  className={inputClass}
                  disabled={isCloning || currentProjectArchived}
                />
                <button
                  type="button"
                  onClick={onClone}
                  disabled={isCloning || currentProjectArchived || !gitUrl.trim() || !projectName}
                  title={t('executeUi.cloneTooltip')}
                  className={btnPrimary}
                >
                  {isCloning ? (
                    <><LoaderIcon className="w-4 h-4 animate-spin" /> {t('execute.cloning')}</>
                  ) : (
                    <><GitBranchIcon className="w-4 h-4" /> {t('execute.clone')}</>
                  )}
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  placeholder={t('execute.localPathPlaceholder')}
                  aria-label={t('execute.localRepoTab')}
                  value={localPath}
                  onChange={e => {
                    const value = e.target.value
                    const previousDerived = localRepoName(localPath)
                    onChangeLocalPath(value)
                    if (!projectName || projectName === previousDerived || projectName === currentProject) {
                      onChangeProjectName(localRepoName(value))
                    }
                  }}
                  onKeyDown={e => e.key === 'Enter' && onAddLocal()}
                  className={inputClass}
                  disabled={isAddingLocal || currentProjectArchived}
                />
                <button
                  type="button"
                  onClick={onAddLocal}
                  disabled={isAddingLocal || currentProjectArchived || !localPath.trim() || !projectName}
                  title={t('executeUi.localTooltip')}
                  className={btnPrimary}
                >
                  {isAddingLocal ? (
                    <><LoaderIcon className="w-4 h-4 animate-spin" /> {t('execute.adding')}</>
                  ) : (
                    <><FolderGit2Icon className="w-4 h-4" /> {t('execute.addLocalRepo')}</>
                  )}
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="exec-project-alias" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t('execute.projectAlias')}
                </label>
                <input
                  id="exec-project-alias"
                  type="text"
                  value={projectName}
                  onChange={e => onChangeProjectName(e.target.value.trim())}
                  placeholder={t('execute.projectPlaceholder')}
                  className={inputClass}
                />
                {projectExists && (
                  <p className="mt-1 flex items-center gap-1 text-amber-600 dark:text-amber-400 text-xs">
                    <InfoIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('execute.projectAliasExists')}</span>
                  </p>
                )}
              </div>

              {Object.keys(templates).length > 0 && (
                <div>
                  <label htmlFor="exec-template-select" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t('templates.selectTemplate')}
                  </label>
                  <select
                    id="exec-template-select"
                    value={selectedTemplate}
                    onChange={e => onChangeTemplate(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">{t('templates.noTemplate')}</option>
                    {Object.keys(templates).map(name => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {cloneError && (
              <div role="alert" className="p-3 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-200 text-sm flex items-center gap-2">
                <XIcon className="w-4 h-4 shrink-0" />
                <span>{cloneError}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </StepCard>
  )
}
