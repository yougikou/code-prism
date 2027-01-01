import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/contexts/AppContext'
import {
  cloneRepo,
  addLocalProject,
  listBranches,
  checkoutBranch,
  pullRepo,
  listCommits,
  listRepos,
  deleteRepo,
  executeScanWithRepo,
  fetchFullProjectConfig,
  updateProjectConfig,
  fetchTemplates,
  type BranchInfo,
  type CommitInfo,
  type RepoInfo,
  type FullProjectConfig,
} from '@/services/data'
import { useScanJob, type ScanProgress } from '@/hooks/useScanJob'
import { cancelScanJob } from '@/services/scan'
import {
  isSameRef,
  localRepoName,
  refShort,
  repoDisplayName,
  shortUrl,
  type RefSelection,
  type ScanMeta,
  type ScanMode,
  type StepState,
} from './execute/shared'
import { ConfirmDialog, StepBadge, StepCard } from './execute/ui'
import RepositoryStep from './execute/RepositoryStep'
import BranchStep from './execute/BranchStep'
import CommitBrowser from './execute/CommitBrowser'
import ScanConfigStep from './execute/ScanConfigStep'
import SummaryPanel from './execute/SummaryPanel'

export default function ExecutePage() {
  const { t } = useTranslation()
  const { currentProject, setProject, navigateTo, triggerConfigRefresh, projectList } = useApp()

  const projectAliasEdited = useRef(false)
  const autoSelectProject = useRef<string | null>(null)
  const [projectAlias, setProjectAlias] = useState(currentProject)

  // Keep the repository form aligned with explicit project selection until the user edits its alias.
  useEffect(() => {
    if (!projectAliasEdited.current) setProjectAlias(currentProject)
  }, [currentProject])

  // ── Repo list & selection state ──
  const [reposList, setReposList] = useState<RepoInfo[]>([])
  const [loadingRepos, setLoadingRepos] = useState(true)
  const [repoSource, setRepoSource] = useState<'clone' | 'local'>('clone')
  const [gitUrl, setGitUrl] = useState('')
  const [isCloning, setIsCloning] = useState(false)
  const [localPath, setLocalPath] = useState('')
  const [isAddingLocal, setIsAddingLocal] = useState(false)
  const [repoId, setRepoId] = useState<string | null>(null)
  const [showRepoPicker, setShowRepoPicker] = useState(false)
  const [cloneError, setCloneError] = useState<string | null>(null)
  const [cloneSuccess, setCloneSuccess] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<RepoInfo | null>(null)
  const [deletingRepo, setDeletingRepo] = useState(false)

  // ── Branch & commit state ──
  const [branches, setBranches] = useState<BranchInfo[]>([])
  const [currentBranch, setCurrentBranch] = useState('')
  const [selectedBranch, setSelectedBranch] = useState('')
  const [commits, setCommits] = useState<CommitInfo[]>([])
  const [commitsLoading, setCommitsLoading] = useState(false)
  const [commitsHasMore, setCommitsHasMore] = useState(false)
  const [commitOffset, setCommitOffset] = useState(0)
  const [commitSearch, setCommitSearch] = useState('')
  const [commitError, setCommitError] = useState<string | null>(null)
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null)
  const [checkoutConfirm, setCheckoutConfirm] = useState<{ branch: string; is_remote: boolean } | null>(null)
  const [pulling, setPulling] = useState(false)

  // ── Ref selection state ──
  const [ref1, setRef1] = useState<RefSelection | null>(null)
  const [ref2, setRef2] = useState<RefSelection | null>(null)

  // ── Scan state ──
  const [isScanning, setIsScanning] = useState(false)
  const [scanProgress, setScanProgress] = useState<ScanProgress>({ status: 'idle', message: '' })
  const [scanMeta, setScanMeta] = useState<ScanMeta | null>(null)
  const [elapsedMs, setElapsedMs] = useState(0)
  const eta = useScanJob(scanProgress, setScanProgress)

  // ── Template state ──
  const [templates, setTemplates] = useState<Record<string, FullProjectConfig>>({})
  const [selectedTemplate, setSelectedTemplate] = useState('')

  const commitSearchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const projectName = projectAlias
  const currentProjectArchived = projectList.some(project => project.name === projectName && project.archived)
  const existingProjectNames = useMemo(() => projectList.map(p => p.name), [projectList])
  const setProjectName = (name: string) => {
    projectAliasEdited.current = true
    setProjectAlias(name)
  }

  const activeRepo = useMemo(
    () => reposList.find(r => r.repo_id === repoId),
    [reposList, repoId],
  )
  const scanMode: ScanMode | null = ref1 && ref2 ? 'diff' : ref1 ? 'snapshot' : null
  const hasActiveRepo = Boolean(repoId && !showRepoPicker)

  // ── Elapsed timer while scan is running ──
  useEffect(() => {
    if (scanProgress.status !== 'loading' || !scanMeta) return
    const id = window.setInterval(() => {
      setElapsedMs(Date.now() - scanMeta.startedAt)
    }, 1000)
    return () => window.clearInterval(id)
  }, [scanProgress.status, scanMeta])

  // ── Load existing repos on mount ──
  const loadRepos = useCallback(async () => {
    setLoadingRepos(true)
    try {
      const repos = await listRepos()
      setReposList(repos)
    } catch {
      // ignore — server may not be ready
    } finally {
      setLoadingRepos(false)
    }
  }, [])

  useEffect(() => {
    loadRepos()
  }, [loadRepos])

  // ── Load templates ──
  useEffect(() => {
    fetchTemplates().then(setTemplates).catch(() => {})
  }, [])

  // ── Load commits for the selected branch ──
  const loadCommits = useCallback(async (
    targetRepoId: string,
    branch: string,
    offset: number,
    search: string,
    append: boolean,
  ) => {
    if (!targetRepoId) return
    setCommitsLoading(true)
    setCommitError(null)
    try {
      const res = await listCommits(targetRepoId, {
        ref: branch,
        offset,
        limit: 50,
        search: search || undefined,
      })
      if (append) {
        setCommits(prev => [...prev, ...res.commits])
      } else {
        setCommits(res.commits)
      }
      setCommitsHasMore(res.has_more)
      setCommitOffset(offset + res.commits.length)

      // Auto-attach HEAD commit hash to branch refs when commits first load
      if (!append && res.commits.length > 0) {
        const head = res.commits[0]
        const attachHead = (prev: RefSelection | null) => {
          if (prev?.type === 'branch' && prev.value === branch && !prev.short_hash) {
            return { ...prev, label: `${branch} @ ${head.short_hash}`, short_hash: head.short_hash, timestamp: head.timestamp }
          }
          return prev
        }
        setRef1(attachHead)
        setRef2(attachHead)
      }
    } catch (err) {
      setCommitError(err instanceof Error ? err.message : 'Failed to load commits')
    } finally {
      setCommitsLoading(false)
    }
  }, [])

  // When branch selection changes, reload commits
  useEffect(() => {
    if (repoId && selectedBranch) {
      setCommits([])
      setCommitOffset(0)
      loadCommits(repoId, selectedBranch, 0, commitSearch, false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repoId, selectedBranch])

  // Debounced commit search
  useEffect(() => {
    if (!repoId || !selectedBranch) return
    if (commitSearchTimer.current) clearTimeout(commitSearchTimer.current)
    commitSearchTimer.current = setTimeout(() => {
      setCommits([])
      setCommitOffset(0)
      loadCommits(repoId, selectedBranch, 0, commitSearch, false)
    }, 300)
    return () => {
      if (commitSearchTimer.current) clearTimeout(commitSearchTimer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [commitSearch])

  // ── Add local repo handler ──
  const handleAddLocal = async () => {
    if (!localPath.trim() || !projectName) return
    setIsAddingLocal(true)
    setCloneError(null)
    setCloneSuccess(null)
    try {
      const res = await addLocalProject(projectName, localPath.trim(), selectedTemplate || undefined)
      projectAliasEdited.current = false
      autoSelectProject.current = projectName
      setProject(projectName)
      setRepoId(res.repo_id)
      setShowRepoPicker(false)
      setBranches(res.branches)
      setCurrentBranch(res.current_branch)
      const initialBranch = res.current_branch || (res.branches[0]?.name ?? '')
      setSelectedBranch(initialBranch)
      setRef1({ type: 'branch', value: initialBranch, label: `${initialBranch} (branch)` })
      setRef2(null)
      setCloneSuccess(t('execute.localRepoAdded'))
      triggerConfigRefresh()
      loadRepos()
    } catch (err) {
      setCloneError(err instanceof Error ? err.message : 'Failed to add local repo')
    } finally {
      setIsAddingLocal(false)
    }
  }

  // ── Clone handler ──
  const handleClone = async () => {
    if (!gitUrl.trim()) return
    setIsCloning(true)
    setCloneError(null)
    setCloneSuccess(null)
    try {
      const res = await cloneRepo(gitUrl.trim(), projectName)
      projectAliasEdited.current = false
      autoSelectProject.current = projectName
      setProject(projectName)
      setRepoId(res.repo_id)
      setShowRepoPicker(false)
      setBranches(res.branches)
      setCurrentBranch(res.current_branch)
      const initialBranch = res.current_branch || (res.branches[0]?.name ?? '')
      setSelectedBranch(initialBranch)
      setRef1({ type: 'branch', value: initialBranch, label: `${initialBranch} (branch)` })
      setRef2(null)
      setCloneSuccess(t('execute.repoCloned', { branch: res.current_branch || 'unknown' }))
      if (projectName) {
        try {
          const existing = await fetchFullProjectConfig(projectName).catch(() => null)
          if (!existing) {
            if (selectedTemplate && templates[selectedTemplate]) {
              const appliedConfig: FullProjectConfig = {
                ...templates[selectedTemplate],
                name: projectName,
              }
              await updateProjectConfig(projectName, appliedConfig)
            } else {
              const defaultConfig: FullProjectConfig = {
                name: projectName,
                tech_stacks: [],
                global_excludes: [],
                custom_regex_analyzers: {},
                custom_impl_analyzers: {},
                external_analyzers: {},
                custom_cross_file_analyzers: {},
                aggregation_views: {},
              }
              await updateProjectConfig(projectName, defaultConfig)
            }
            triggerConfigRefresh()
          }
        } catch (err) {
          console.error('Failed to create project config after clone:', err)
        }
      }
      loadRepos()
    } catch (err) {
      setCloneError(err instanceof Error ? err.message : 'Clone failed')
    } finally {
      setIsCloning(false)
    }
  }

  // ── Select existing repo ──
  const handleSelectRepo = useCallback(async (repo: RepoInfo, projectNameOverride?: string) => {
    setRepoId(repo.repo_id)
    setShowRepoPicker(false)
    setCloneError(null)
    setCloneSuccess(null)
    projectAliasEdited.current = false
    const nextProject = projectNameOverride || repo.project_name || (repo.git_url ? shortUrl(repo.git_url) : localRepoName(repo.path))
    autoSelectProject.current = nextProject
    if (nextProject && nextProject !== currentProject) setProject(nextProject)
    try {
      const res = await listBranches(repo.repo_id)
      setBranches(res.branches)
      setCurrentBranch(res.current_branch)
      const initialBranch = res.current_branch || (res.branches[0]?.name ?? '')
      setSelectedBranch(initialBranch)
      setRef1({ type: 'branch', value: initialBranch, label: `${initialBranch} (branch)` })
      setRef2(null)
    } catch (err) {
      setCloneError(err instanceof Error ? err.message : t('execute.failedToLoadBranches'))
    }
  }, [currentProject, setProject, t])

  // Restore the repository associated with the globally selected project on page entry
  // and when the project changes elsewhere in the app.
  useEffect(() => {
    if (loadingRepos || autoSelectProject.current === currentProject) return

    if (!currentProject) {
      autoSelectProject.current = currentProject
      setRepoId(null)
      setShowRepoPicker(true)
      return
    }

    const project = projectList.find(item => item.name === currentProject)
    const matchingRepo = reposList.find(repo => repo.repo_id === project?.cached_repo_id)
      || reposList.find(repo => repo.project_name === currentProject)

    if (matchingRepo) {
      autoSelectProject.current = currentProject
      void handleSelectRepo(matchingRepo, currentProject)
    } else {
      setRepoId(null)
      setShowRepoPicker(true)
    }
  }, [currentProject, handleSelectRepo, loadingRepos, projectList, reposList])

  // ── Delete repo registration ──
  const handleConfirmDeleteRepo = async () => {
    if (!deleteTarget) return
    setDeletingRepo(true)
    setCloneError(null)
    setCloneSuccess(null)
    try {
      await deleteRepo(deleteTarget.repo_id)
      if (deleteTarget.repo_id === repoId) {
        setRepoId(null)
        setBranches([])
        setCurrentBranch('')
        setSelectedBranch('')
        setCommits([])
        setRef1(null)
        setRef2(null)
        setShowRepoPicker(true)
      }
      setDeleteTarget(null)
      setCloneSuccess(t('executeUi.repoRemoved'))
      loadRepos()
    } catch (err) {
      setCloneError(err instanceof Error ? err.message : t('execute.failedToDeleteRepo'))
      setDeleteTarget(null)
    } finally {
      setDeletingRepo(false)
    }
  }

  // ── Checkout handlers ──
  const confirmCheckout = async (branch: string) => {
    if (!repoId) return
    setCheckoutConfirm(null)
    setCheckoutLoading(branch)
    setCloneError(null)
    try {
      await checkoutBranch(repoId, branch)
      setCurrentBranch(branch)
      setSelectedBranch(branch)
      setRef1({ type: 'branch', value: branch, label: `${branch} (branch)` })
      setRef2(null)
      setCommits([])
      setCommitOffset(0)
      const res = await listBranches(repoId)
      setBranches(res.branches)
      setCurrentBranch(res.current_branch)
    } catch (err) {
      setCloneError(err instanceof Error ? err.message : 'Checkout failed')
    } finally {
      setCheckoutLoading(null)
    }
  }

  // ── Pull handler ──
  const handlePull = async () => {
    if (!repoId || pulling) return
    setPulling(true)
    setCloneError(null)
    try {
      const res = await pullRepo(repoId)
      setCloneSuccess(res.message)
      const branchesRes = await listBranches(repoId)
      setBranches(branchesRes.branches)
      setCurrentBranch(branchesRes.current_branch)
      if (selectedBranch) {
        setCommits([])
        setCommitOffset(0)
        loadCommits(repoId, selectedBranch, 0, commitSearch, false)
      }
    } catch (err) {
      setCloneError(err instanceof Error ? err.message : 'Pull failed')
    } finally {
      setPulling(false)
    }
  }

  // ── Ref selection handlers ──
  const handleSetBranchRef = (slot: 1 | 2, branchName: string) => {
    const headCommit = branchName === selectedBranch ? commits[0] : undefined
    const item: RefSelection = {
      type: 'branch',
      value: branchName,
      label: headCommit ? `${branchName} @ ${headCommit.short_hash}` : `${branchName} (branch)`,
      ...(headCommit ? { timestamp: headCommit.timestamp, short_hash: headCommit.short_hash } : {}),
    }
    if (slot === 1) {
      if (isSameRef(ref1, item)) {
        setRef1(null)
      } else {
        setRef1(item)
        if (isSameRef(ref2, item)) setRef2(null)
      }
    } else if (isSameRef(ref2, item)) {
      setRef2(null)
    } else {
      setRef2(item)
    }
  }

  const handleSetCommitRef = (slot: 1 | 2, commit: CommitInfo) => {
    const item: RefSelection = {
      type: 'commit',
      value: commit.hash,
      label: `${commit.short_hash} - ${commit.message.slice(0, 60)}`,
      timestamp: commit.timestamp,
      short_hash: commit.short_hash,
    }
    if (slot === 1) {
      if (isSameRef(ref1, item)) {
        setRef1(null)
      } else {
        setRef1(item)
        if (isSameRef(ref2, item)) setRef2(null)
      }
    } else if (isSameRef(ref2, item)) {
      setRef2(null)
    } else {
      setRef2(item)
    }
  }

  const handleClearRef = (slot: 1 | 2) => {
    if (slot === 1) setRef1(null)
    else setRef2(null)
  }

  const handleSwapRefs = () => {
    if (!ref1 || !ref2) return
    setRef1(ref2)
    setRef2(ref1)
  }

  // ── Scan handlers ──
  const handleScan = async () => {
    if (!repoId || !ref1 || !scanMode) return
    setIsScanning(true)
    const startedAt = Date.now()
    setElapsedMs(0)
    setScanMeta({
      mode: scanMode,
      target: refShort(ref1),
      base: ref2 ? refShort(ref2) : undefined,
      startedAt,
    })
    setScanProgress({ status: 'loading', message: t('execute.startingScan'), progress: 0 })
    const scanProjectName = projectName.trim()
      || activeRepo?.project_name
      || shortUrl(activeRepo?.git_url || '')
      || 'scanned_project'
    try {
      const response = await executeScanWithRepo({
        repo_id: repoId,
        ref_1: ref1.value,
        ref_2: ref2?.value,
        project_name: scanProjectName,
        scan_mode: scanMode,
      })
      setScanProgress({
        status: 'loading',
        message: t('execute.scanQueued', {
          project: scanProjectName,
          mode: scanMode === 'diff' ? t('execute.diffScan') : t('execute.snapshotScan'),
        }),
        projectName: scanProjectName,
        jobId: response.job_id,
        progress: 0,
      })
    } catch (err) {
      setScanProgress({
        status: 'error',
        message: err instanceof Error ? err.message : t('execute.scanFailed'),
      })
    } finally {
      setIsScanning(false)
    }
  }

  const handleCancelScan = async () => {
    if (!scanProgress.jobId) return
    try {
      await cancelScanJob(scanProgress.jobId)
      setScanProgress(previous => ({ ...previous, message: t('executeUi.cancelling') }))
    } catch (err) {
      setScanProgress(previous => ({
        ...previous,
        status: 'error',
        message: err instanceof Error ? err.message : t('executeUi.cancelFailed'),
      }))
    }
  }

  const goToDashboard = (project: string) => {
    setProject(project)
    navigateTo('dashboard')
  }

  const handleDismissResult = () => {
    setScanProgress({ status: 'idle', message: '' })
    setScanMeta(null)
    setElapsedMs(0)
  }

  const handleSwitchRepo = () => {
    setCloneError(null)
    setCloneSuccess(null)
    setShowRepoPicker(true)
    loadRepos()
  }

  // ── Step states & disabled reason ──
  const step1State: StepState = hasActiveRepo ? 'done' : 'active'
  const step2State: StepState = !hasActiveRepo ? 'pending' : (selectedBranch ? 'done' : 'active')
  const step3State: StepState = !hasActiveRepo || !selectedBranch ? 'pending' : (ref1 ? 'done' : 'active')
  const step4State: StepState = !hasActiveRepo ? 'pending' : 'active'

  const disabledReason = currentProjectArchived
    ? t('executeUi.reasonArchived')
    : (isScanning || scanProgress.status === 'loading')
      ? t('executeUi.reasonRunning')
      : !hasActiveRepo
        ? t('executeUi.reasonNoRepo')
        : !ref1
          ? t('executeUi.reasonNoTarget')
          : !projectName.trim()
            ? t('executeUi.reasonNoProject')
            : null

  const steps: Array<{ index: number; label: string; state: StepState }> = [
    { index: 1, label: t('executeUi.stepRepo'), state: step1State },
    { index: 2, label: t('executeUi.stepBranch'), state: step2State },
    { index: 3, label: t('executeUi.stepCommits'), state: step3State },
    { index: 4, label: t('executeUi.stepConfig'), state: step4State },
  ]

  const scrollToStep = (index: number) => {
    document.getElementById(`exec-step-${index}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        {/* Page Header + Stepper */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              {t('executeUi.title')}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {t('executeUi.subtitle')}
            </p>
          </div>
          <nav aria-label={t('executeUi.stepsAria')}>
            <ol className="flex flex-wrap items-center gap-2">
              {steps.map(step => (
                <li key={step.index}>
                  <button
                    type="button"
                    onClick={() => scrollToStep(step.index)}
                    className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <StepBadge index={step.index} state={step.state} />
                    <span>{step.label}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </div>

        {currentProjectArchived && (
          <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
            {t('config.archivedReadOnly')}
          </div>
        )}

        {/* Main 2-column grid: 4-step workflow + sticky SummaryPanel */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
          <div className="space-y-4 min-w-0">
            <RepositoryStep
              state={step1State}
              reposList={reposList}
              loadingRepos={loadingRepos}
              activeRepo={activeRepo}
              repoId={repoId}
              showRepoPicker={showRepoPicker}
              currentBranch={currentBranch}
              repoSource={repoSource}
              gitUrl={gitUrl}
              localPath={localPath}
              projectName={projectName}
              currentProject={currentProject}
              existingProjectNames={existingProjectNames}
              templates={templates}
              selectedTemplate={selectedTemplate}
              isCloning={isCloning}
              isAddingLocal={isAddingLocal}
              currentProjectArchived={currentProjectArchived}
              cloneError={cloneError}
              cloneSuccess={cloneSuccess}
              onChangeRepoSource={setRepoSource}
              onChangeGitUrl={setGitUrl}
              onChangeLocalPath={setLocalPath}
              onChangeProjectName={setProjectName}
              onChangeTemplate={setSelectedTemplate}
              onClone={handleClone}
              onAddLocal={handleAddLocal}
              onSelectRepo={repo => void handleSelectRepo(repo)}
              onRequestDeleteRepo={setDeleteTarget}
              onSwitchRepo={handleSwitchRepo}
              onCancelSwitch={() => setShowRepoPicker(false)}
            />

            <BranchStep
              state={step2State}
              branches={branches}
              currentBranch={currentBranch}
              ref1={ref1}
              ref2={ref2}
              pulling={pulling}
              checkoutLoading={checkoutLoading}
              currentProjectArchived={currentProjectArchived}
              onPull={() => void handlePull()}
              onRequestCheckout={(branch, isRemote) => setCheckoutConfirm({ branch, is_remote: isRemote })}
              onSetBranchRef={handleSetBranchRef}
            />

            <StepCard
              index={3}
              title={t('executeUi.commitsTitle')}
              subtitle={selectedBranch ? t('executeUi.commitsSubtitle', { branch: selectedBranch }) : undefined}
              state={step3State}
            >
              {repoId && selectedBranch && (
                <CommitBrowser
                  commits={commits}
                  loading={commitsLoading}
                  error={commitError}
                  hasMore={commitsHasMore}
                  search={commitSearch}
                  ref1={ref1}
                  ref2={ref2}
                  onSearch={setCommitSearch}
                  onLoadMore={() => void loadCommits(repoId, selectedBranch, commitOffset, commitSearch, true)}
                  onSet={handleSetCommitRef}
                />
              )}
            </StepCard>

            <ScanConfigStep
              state={step4State}
              ref1={ref1}
              ref2={ref2}
              scanMode={scanMode}
              projectName={projectName}
              disabled={isScanning || scanProgress.status === 'loading' || currentProjectArchived}
              onClearRef={handleClearRef}
              onSwapRefs={handleSwapRefs}
              onChangeProjectName={setProjectName}
            />
          </div>

          <div className="lg:sticky lg:top-6">
            <SummaryPanel
              repoName={hasActiveRepo ? repoDisplayName(activeRepo) : ''}
              currentBranch={hasActiveRepo ? currentBranch : ''}
              scanMode={hasActiveRepo ? scanMode : null}
              ref1={hasActiveRepo ? ref1 : null}
              ref2={hasActiveRepo ? ref2 : null}
              projectName={projectName}
              disabledReason={disabledReason}
              isScanning={isScanning}
              scanProgress={scanProgress}
              eta={eta}
              elapsedMs={elapsedMs}
              meta={scanMeta}
              onStart={() => void handleScan()}
              onCancel={() => void handleCancelScan()}
              onDashboard={goToDashboard}
              onDismiss={handleDismissResult}
            />
          </div>
        </div>
      </div>

      {/* Checkout Confirmation Modal */}
      {checkoutConfirm && (
        <ConfirmDialog
          title={t('execute.checkoutTitle')}
          tone="warning"
          confirmLabel={t('execute.confirmCheckout')}
          busy={checkoutLoading !== null}
          onConfirm={() => void confirmCheckout(checkoutConfirm.branch)}
          onCancel={() => setCheckoutConfirm(null)}
        >
          <p className="font-mono text-slate-900 dark:text-slate-100 break-all">
            {t('executeUi.checkoutBody', { branch: checkoutConfirm.branch })}
          </p>
          <div className="p-3 rounded-lg border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-900/20 text-xs text-amber-800 dark:text-amber-200 space-y-1">
            <p className="font-medium">{t('execute.checkoutCaution')}</p>
            <p>{t('execute.checkoutWarning')}</p>
            <p>{t('execute.checkoutConfirm')}</p>
          </div>
        </ConfirmDialog>
      )}

      {/* Remove Repository Registration Modal */}
      {deleteTarget && (
        <ConfirmDialog
          title={t('execute.deleteTitle')}
          tone="danger"
          confirmLabel={deletingRepo ? t('executeUi.removing') : t('execute.deleteConfirm')}
          busy={deletingRepo}
          onConfirm={() => void handleConfirmDeleteRepo()}
          onCancel={() => setDeleteTarget(null)}
        >
          <p className="font-medium text-slate-900 dark:text-slate-100 break-all">
            {t('executeUi.removeBody', { name: repoDisplayName(deleteTarget) })}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('execute.deleteWarning')}
          </p>
        </ConfirmDialog>
      )}
    </div>
  )
}
