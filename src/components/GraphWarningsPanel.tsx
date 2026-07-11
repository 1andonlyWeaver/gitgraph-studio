import { useState } from "react"
import { AlertTriangle, ChevronDown, Info } from "lucide-react"
import type { GraphWarning } from "@/model/analysis"

interface Props {
  warnings: GraphWarning[]
  onSelect: (commitId: string) => void
}

/** Collapsible card, pinned bottom-right of the canvas, listing structural warnings. */
export function GraphWarningsPanel({ warnings, onSelect }: Props) {
  const [collapsed, setCollapsed] = useState(false)
  if (warnings.length === 0) return null

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-medium shadow-md hover:bg-muted/60"
      >
        <AlertTriangle className="size-3.5 text-amber-500" />
        {warnings.length} {warnings.length === 1 ? "warning" : "warnings"}
      </button>
    )
  }

  return (
    <div className="absolute bottom-4 right-4 flex max-h-[60%] w-80 flex-col overflow-hidden rounded-lg border bg-card shadow-lg">
      <div className="flex items-center justify-between border-b px-3 py-2">
        <span className="text-sm font-semibold">Graph warnings ({warnings.length})</span>
        <button
          type="button"
          aria-label="Collapse warnings"
          onClick={() => setCollapsed(true)}
          className="rounded p-0.5 hover:bg-muted"
        >
          <ChevronDown className="size-4" />
        </button>
      </div>
      <ul className="overflow-y-auto">
        {warnings.map((w, i) => (
          <li key={`${w.type}-${w.commitId}-${i}`}>
            <button
              type="button"
              onClick={() => onSelect(w.commitId)}
              className="flex w-full items-start gap-2 border-b px-3 py-2 text-left last:border-b-0 hover:bg-muted/60"
            >
              {w.severity === "warning" ? (
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />
              ) : (
                <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              )}
              <span className="min-w-0">
                <span className="block text-xs font-medium">{w.title}</span>
                <span className="block text-xs text-muted-foreground">{w.detail}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
