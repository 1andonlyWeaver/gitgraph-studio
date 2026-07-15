import { useEffect, useMemo, useState } from "react"
import { ActionBar } from "@/components/ActionBar"
import { CanvasZoomControls } from "@/components/CanvasZoomControls"
import { AddCommitDialog } from "@/components/dialogs/AddCommitDialog"
import { BranchColorDialog } from "@/components/dialogs/BranchColorDialog"
import { CreateBranchDialog } from "@/components/dialogs/CreateBranchDialog"
import { DeleteConfirmDialog } from "@/components/dialogs/DeleteConfirmDialog"
import { EditCommitDialog } from "@/components/dialogs/EditCommitDialog"
import { MergeBranchDialog } from "@/components/dialogs/MergeBranchDialog"
import { RenameBranchDialog } from "@/components/dialogs/RenameBranchDialog"
import { GraphWarningsMenu } from "@/components/GraphWarningsMenu"
import { GraphWarningsPanel } from "@/components/GraphWarningsPanel"
import { PlaybackBar } from "@/components/PlaybackBar"
import { Toast, type ToastState, type ToastVariant } from "@/components/Toast"
import { Toolbar } from "@/components/Toolbar"
import { ViewMenu } from "@/components/ViewMenu"
import { TooltipProvider } from "@/components/ui/tooltip"
import { downloadBlob, downloadGraphJson, graphBaseName, openGraphInNewTab, readGraphFile } from "@/lib/graphFile"
import { computeBranchColors } from "@/lib/palette"
import { encodeGraphToHash } from "@/lib/shareUrl"
import { applyTheme, getInitialTheme, type Theme } from "@/lib/theme"
import { useIsMobile } from "@/lib/useIsMobile"
import { usePlayback } from "@/lib/usePlayback"
import { analyzeGraph, WARNING_TYPES, type WarningType } from "@/model/analysis"
import {
  branchOfCommit,
  canMoveBranch,
  defaultBranchPoint,
  findCommit,
  mergeTargets,
  selectedCommit,
} from "@/model/helpers"
import { applyBranchVisibility } from "@/model/filter"
import { canMove, deleteBranch, deleteCommit } from "@/model/operations"
import { GitGraphCanvas } from "@/render/GitGraphCanvas"
import { exportPngBlob, exportSvgString } from "@/render/exportImage"
import { useGit } from "@/store/GitProvider"

type ModalName = "createBranch" | "addCommit" | "merge" | "edit" | "rename" | "color"
type DeleteTarget = "commit" | "branch" | null

const ZOOM_MIN = 0.5
const ZOOM_MAX = 2.5
const ZOOM_STEP = 0.25
/** Snap to the nearest step and clamp to the allowed range. */
const clampZoom = (z: number) =>
  Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z / ZOOM_STEP) * ZOOM_STEP))

/** True when the active element is a text input, textarea, or contenteditable
 * region — used to let native undo/redo in text fields take priority over the
 * app-level history shortcuts. */
function isEditingText(el: Element | null): boolean {
  if (!el) return false
  if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") return true
  return (el as HTMLElement).isContentEditable === true
}

export default function App() {
  const { model, dispatch, canUndo, canRedo } = useGit()
  const isMobile = useIsMobile()
  const [modal, setModal] = useState<ModalName | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null)
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const selected = selectedCommit(model)
  // The commit a new branch would spring from: the selected commit if one is
  // selected, else the default base branch's tip. Always resolves — the seed
  // commit is never removed in v1 — so CreateBranchDialog is always renderable.
  const originCommit = selected ?? findCommit(model, defaultBranchPoint(model))
  const close = () => setModal(null)

  const [showNotes, setShowNotes] = useState(true)
  const [showTags, setShowTags] = useState(true)
  const [hiddenBranches, setHiddenBranches] = useState<Set<string>>(() => new Set())
  const toggleBranch = (name: string, visible: boolean) => {
    const next = new Set(hiddenBranches)
    if (visible) next.delete(name)
    else next.add(name)
    setHiddenBranches(next)
    // If hiding this branch removes the selected commit from view (directly or via
    // cascade), drop the selection so the action bar can't act on an invisible commit.
    if (
      model.selectedCommitId &&
      !applyBranchVisibility(model, next).commits.some((c) => c.id === model.selectedCommitId)
    ) {
      dispatch({ type: "DESELECT_COMMIT" })
    }
  }

  // Final colors (overrides applied) computed from the FULL branch set, so filtering
  // never recolors survivors. `selectedAutoColor` is the selected branch's color with
  // only its OWN override stripped (ancestors' kept) — the dialog's reset-to-auto
  // baseline. `visibleModel` is the view-only filtered graph.
  const branchColors = useMemo(() => computeBranchColors(model.branches), [model.branches])
  const selectedBranch = selected?.branch
  const selectedAutoColor = useMemo(() => {
    if (!selectedBranch) return undefined
    const stripped = model.branches.map((b) =>
      b.name === selectedBranch && b.color !== undefined
        ? { name: b.name, from: b.from, fromCommit: b.fromCommit }
        : b,
    )
    return computeBranchColors(stripped).get(selectedBranch)
  }, [model.branches, selectedBranch])
  const visibleModel = useMemo(
    () => applyBranchVisibility(model, hiddenBranches),
    [model, hiddenBranches],
  )
  const playback = usePlayback(visibleModel.commits.length)
  const { active: isPlaying, next: playNext, prev: playPrev, restart: playRestart, exit: playExit } =
    playback
  const view = { branchColors, showNotes, showTags }

  const [toast, setToast] = useState<ToastState | null>(null)
  const showToast = (message: string, variant: ToastVariant = "success") => setToast({ message, variant })

  const onCopyShareLink = async () => {
    const { url, tooLarge } = encodeGraphToHash(model)
    if (tooLarge) {
      showToast("Graph is too large for a link — use Download JSON to share it.", "error")
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      showToast("Share link copied to clipboard")
    } catch {
      showToast("Couldn't copy — clipboard unavailable in this context.", "error")
    }
  }
  const onImportFile = async (file: File) => {
    let imported
    try {
      imported = await readGraphFile(file)
    } catch {
      showToast("That file isn't a valid gitgraph-studio graph.", "error")
      return
    }
    if (!openGraphInNewTab(imported)) {
      showToast("Allow pop-ups to open the imported graph in a new tab.", "error")
    }
  }
  const onDownloadJson = () => downloadGraphJson(model)
  const onDownloadSvg = () => {
    try {
      downloadBlob(
        new Blob([exportSvgString(visibleModel, view)], { type: "image/svg+xml" }),
        `${graphBaseName(model)}.svg`,
      )
    } catch {
      showToast("SVG export failed.", "error")
    }
  }
  const onDownloadPng = async () => {
    try {
      downloadBlob(await exportPngBlob(visibleModel, view), `${graphBaseName(model)}.png`)
    } catch {
      showToast("PNG export failed.", "error")
    }
  }

  const [zoom, setZoom] = useState(1)
  const zoomIn = () => setZoom((z) => clampZoom(z + ZOOM_STEP))
  const zoomOut = () => setZoom((z) => clampZoom(z - ZOOM_STEP))
  const resetZoom = () => setZoom(1)

  const [warningsEnabled, setWarningsEnabled] = useState(true)
  const [enabledTypes, setEnabledTypes] = useState<Set<WarningType>>(() => new Set(WARNING_TYPES))
  const toggleType = (type: WarningType, value: boolean) =>
    setEnabledTypes((prev) => {
      const next = new Set(prev)
      if (value) next.add(type)
      else next.delete(type)
      return next
    })

  const allWarnings = useMemo(() => analyzeGraph(model), [model])
  const activeWarnings = useMemo(
    () => (warningsEnabled ? allWarnings.filter((w) => enabledTypes.has(w.type)) : []),
    [allWarnings, warningsEnabled, enabledTypes],
  )
  const flaggedCommits = useMemo(() => {
    const map = new Map<string, "warning" | "info">()
    for (const w of activeWarnings) {
      if (w.severity === "warning" || !map.has(w.commitId)) map.set(w.commitId, w.severity)
    }
    return map
  }, [activeWarnings])

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      // Playback owns the keyboard while active (arrows / space / page keys / Home / Esc),
      // and suspends the app's undo/redo shortcuts.
      if (isPlaying) {
        if (isEditingText(document.activeElement)) return
        switch (e.key) {
          case "ArrowRight":
          case "PageDown":
          case " ":
            e.preventDefault()
            playNext()
            return
          case "ArrowLeft":
          case "PageUp":
            e.preventDefault()
            playPrev()
            return
          case "Home":
            e.preventDefault()
            playRestart()
            return
          case "Escape":
            e.preventDefault()
            playExit()
            return
          default:
            return
        }
      }

      if (e.key === "Escape") {
        if (model.selectedCommitId && !isEditingText(document.activeElement)) {
          dispatch({ type: "DESELECT_COMMIT" })
        }
        return
      }

      const isModified = e.ctrlKey || e.metaKey
      if (!isModified || isEditingText(document.activeElement)) return

      const key = e.key.toLowerCase()
      if (key === "z" && !e.shiftKey) {
        e.preventDefault()
        dispatch({ type: "UNDO" })
      } else if ((key === "z" && e.shiftKey) || key === "y") {
        e.preventDefault()
        dispatch({ type: "REDO" })
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [dispatch, model.selectedCommitId, isPlaying, playNext, playPrev, playRestart, playExit])

  const deleteCount = selected
    ? deleteTarget === "branch"
      ? model.commits.length -
        deleteBranch(model, branchOfCommit(model, selected.id)!).commits.length
      : model.commits.length - deleteCommit(model, selected.id).commits.length
    : 0

  return (
    <TooltipProvider delayDuration={300}>
    <div className="flex h-screen w-screen flex-col overflow-hidden font-mono">
      <Toolbar
        title={model.title}
        orientation={model.orientation}
        canUndo={canUndo}
        canRedo={canRedo}
        theme={theme}
        onTitleChange={(title) => dispatch({ type: "SET_TITLE", title })}
        onTranspose={() => dispatch({ type: "TOGGLE_ORIENTATION" })}
        onUndo={() => dispatch({ type: "UNDO" })}
        onRedo={() => dispatch({ type: "REDO" })}
        onNewGraph={() => dispatch({ type: "NEW_GRAPH" })}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        onPlay={() => {
          dispatch({ type: "DESELECT_COMMIT" })
          playback.start()
        }}
        canPlay={visibleModel.commits.length > 0}
        presenting={playback.active}
        onCopyShareLink={onCopyShareLink}
        onImportFile={onImportFile}
        onDownloadJson={onDownloadJson}
        onDownloadPng={onDownloadPng}
        onDownloadSvg={onDownloadSvg}
        warningsControl={
          <GraphWarningsMenu
            enabled={warningsEnabled}
            enabledTypes={enabledTypes}
            totalCount={activeWarnings.length}
            onToggleEnabled={setWarningsEnabled}
            onToggleType={toggleType}
          />
        }
        viewControl={
          <ViewMenu
            showNotes={showNotes}
            showTags={showTags}
            branches={model.branches}
            hiddenBranches={hiddenBranches}
            branchColors={branchColors}
            onToggleNotes={setShowNotes}
            onToggleTags={setShowTags}
            onToggleBranch={toggleBranch}
          />
        }
      />

      <div className="animate-rise relative flex-1 overflow-hidden [animation-delay:70ms]">
        <div className="canvas-surface h-full overflow-auto p-8 max-sm:p-4">
          <GitGraphCanvas
            model={visibleModel}
            branchColors={branchColors}
            showNotes={showNotes}
            showTags={showTags}
            flaggedCommits={playback.active ? undefined : flaggedCommits}
            zoom={zoom}
            revealUpTo={playback.active ? playback.step : undefined}
          />
        </div>
        <CanvasZoomControls
          zoom={zoom}
          min={ZOOM_MIN}
          max={ZOOM_MAX}
          onZoomIn={zoomIn}
          onZoomOut={zoomOut}
          onReset={resetZoom}
        />
        {warningsEnabled && !playback.active && (
          <GraphWarningsPanel
            warnings={activeWarnings}
            defaultCollapsed={isMobile}
            onSelect={(commitId) => dispatch({ type: "SELECT_COMMIT", commitId })}
          />
        )}
      </div>

      {playback.active ? (
        <PlaybackBar
          step={playback.step}
          total={playback.total}
          canPrev={playback.canPrev}
          canNext={playback.canNext}
          onRestart={playback.restart}
          onPrev={playback.prev}
          onNext={playback.next}
          onExit={playback.exit}
        />
      ) : (
        <ActionBar
          model={model}
          selected={selected}
          canMoveUp={selected ? canMove(model, selected.id, "up") : false}
          canMoveDown={selected ? canMove(model, selected.id, "down") : false}
          canMoveBranchLeft={selected ? canMoveBranch(model, selected.branch, "left") : false}
          canMoveBranchRight={selected ? canMoveBranch(model, selected.branch, "right") : false}
          onCreateBranch={() => setModal("createBranch")}
          onAddCommit={() => setModal("addCommit")}
          onMerge={() => setModal("merge")}
          onEdit={() => setModal("edit")}
          onMoveUp={() => dispatch({ type: "MOVE_COMMIT", direction: "up" })}
          onMoveDown={() => dispatch({ type: "MOVE_COMMIT", direction: "down" })}
          onDelete={() => setDeleteTarget("commit")}
          onRenameBranch={() => setModal("rename")}
          onChangeColor={() => setModal("color")}
          onDeleteBranch={() => setDeleteTarget("branch")}
          onDeselect={() => dispatch({ type: "DESELECT_COMMIT" })}
          onMoveBranchLeft={() => dispatch({ type: "MOVE_BRANCH", direction: "left" })}
          onMoveBranchRight={() => dispatch({ type: "MOVE_BRANCH", direction: "right" })}
        />
      )}

      {originCommit && (
        <CreateBranchDialog
          open={modal === "createBranch"}
          onOpenChange={(o) => (o ? setModal("createBranch") : close())}
          model={model}
          originCommit={originCommit}
          onCreate={({ branchName, firstCommitMessage }) =>
            dispatch({
              type: "CREATE_BRANCH",
              input: { branchName, fromCommitId: originCommit.id, firstCommitMessage },
            })
          }
        />
      )}

      {selected && (
        <AddCommitDialog
          open={modal === "addCommit"}
          onOpenChange={(o) => (o ? setModal("addCommit") : close())}
          branchName={selected.branch}
          onAdd={(message) => dispatch({ type: "ADD_COMMIT", message })}
        />
      )}

      {selected && (
        <MergeBranchDialog
          open={modal === "merge"}
          onOpenChange={(o) => (o ? setModal("merge") : close())}
          originBranch={selected.branch}
          targetOptions={mergeTargets(model, selected.branch)}
          onMerge={(targetBranch) => dispatch({ type: "MERGE_BRANCH", targetBranch })}
        />
      )}

      {selected && (
        <RenameBranchDialog
          open={modal === "rename"}
          onOpenChange={(o) => (o ? setModal("rename") : close())}
          model={model}
          currentName={selected.branch}
          onRename={(newName) => dispatch({ type: "RENAME_BRANCH", newName })}
        />
      )}

      {selected && (
        <EditCommitDialog
          open={modal === "edit"}
          onOpenChange={(o) => (o ? setModal("edit") : close())}
          initialMessage={selected.subject}
          initialTag={selected.tag ?? ""}
          initialBody={selected.body ?? ""}
          onEdit={(message, tag, body) => dispatch({ type: "EDIT_COMMIT", message, tag, body })}
        />
      )}

      {selected && (
        <BranchColorDialog
          open={modal === "color"}
          onOpenChange={(o) => (o ? setModal("color") : close())}
          branchName={selected.branch}
          currentColor={model.branches.find((b) => b.name === selected.branch)?.color}
          defaultColor={selectedAutoColor ?? "#718096"}
          onApply={(color) => dispatch({ type: "SET_BRANCH_COLOR", name: selected.branch, color })}
        />
      )}

      <DeleteConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        target={deleteTarget ?? "commit"}
        count={deleteCount}
        onConfirm={() => {
          dispatch(deleteTarget === "branch" ? { type: "DELETE_BRANCH" } : { type: "DELETE_COMMIT" })
          setDeleteTarget(null)
        }}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
    </TooltipProvider>
  )
}
