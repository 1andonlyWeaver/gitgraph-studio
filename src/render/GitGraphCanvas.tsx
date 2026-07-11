import { useLayoutEffect, useRef } from "react"
import { useGit } from "@/store/GitProvider"
import { renderModel } from "./renderModel"

interface Props {
  flaggedCommits?: Map<string, "warning" | "info">
  /** Rendering zoom factor. Applied as CSS `zoom` (layout-affecting), so the
   * scroll/pan area and commit-dot hit-testing scale together. `1` is a no-op —
   * the desktop canvas never sets it. */
  zoom?: number
}

export function GitGraphCanvas({ flaggedCommits, zoom = 1 }: Props) {
  const { model, dispatch } = useGit()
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
    )
    return () => {
      container.innerHTML = ""
    }
  }, [model, dispatch, flaggedCommits])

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
