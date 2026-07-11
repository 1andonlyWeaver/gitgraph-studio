import { useLayoutEffect, useRef } from "react"
import { useGit } from "@/store/GitProvider"
import { renderModel } from "./renderModel"

interface Props {
  flaggedCommits?: Map<string, "warning" | "info">
}

export function GitGraphCanvas({ flaggedCommits }: Props) {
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

  return <div ref={containerRef} className="h-full w-full" data-testid="git-graph-canvas" />
}
