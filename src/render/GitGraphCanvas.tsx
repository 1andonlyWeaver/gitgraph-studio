import { useLayoutEffect, useRef } from "react"
import type { GraphModel } from "@/model/types"
import { useGit } from "@/store/GitProvider"
import { renderModel } from "./renderModel"

interface Props {
  /** The model to render. Defaults to the store model (keeps standalone usage working). */
  model?: GraphModel
  branchColors?: Map<string, string>
  showNotes?: boolean
  showTags?: boolean
  flaggedCommits?: Map<string, "warning" | "info">
  /** Playback reveal: draw only the first N commits. Undefined renders the full graph. */
  revealUpTo?: number
  /** Rendering zoom factor. Applied as CSS `zoom` (layout-affecting), so the
   * scroll/pan area and commit-dot hit-testing scale together. `1` is a no-op —
   * the desktop canvas never sets it. */
  zoom?: number
}

export function GitGraphCanvas({
  model: modelProp,
  branchColors,
  showNotes,
  showTags,
  flaggedCommits,
  zoom = 1,
  revealUpTo,
}: Props) {
  const { model: storeModel, dispatch } = useGit()
  const model = modelProp ?? storeModel
  const containerRef = useRef<HTMLDivElement>(null)

  // The swimlane renderer sizes the SVG deterministically from character counts
  // (Roboto Mono is monospace), so a single render always fits — no font-load
  // re-measure needed. Re-render whenever the model changes.
  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return
    renderModel(
      container,
      model,
      (commitId) => dispatch({ type: "SELECT_COMMIT", commitId }),
      flaggedCommits,
      { branchColors, showNotes, showTags, revealUpTo },
    )
    // During playback, keep the newly revealed commit centered as the graph builds.
    if (revealUpTo !== undefined) {
      container
        .querySelector('[data-current="true"]')
        ?.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" })
    }
    return () => {
      container.innerHTML = ""
    }
  }, [model, dispatch, flaggedCommits, branchColors, showNotes, showTags, revealUpTo])

  // `zoom` (not `transform: scale`) so the parent's scrollable area grows with
  // the zoomed SVG and pointer coordinates stay in sync for commit selection.
  return (
    <div
      ref={containerRef}
      className="h-full w-full"
      style={zoom === 1 ? undefined : { zoom }}
      data-testid="git-graph-canvas"
    />
  )
}
