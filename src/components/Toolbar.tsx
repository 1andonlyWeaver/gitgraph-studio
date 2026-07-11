import { useEffect, useState, type ReactNode } from "react"
import { Columns2, FilePlus2, GitBranch, Moon, Redo2, Rows2, Sun, Undo2 } from "lucide-react"
import { IconButton } from "@/components/IconButton"
import { Separator } from "@/components/ui/separator"
import type { Theme } from "@/lib/theme"
import type { Orientation } from "@/model/types"

interface Props {
  title: string | undefined
  orientation: Orientation
  canUndo: boolean
  canRedo: boolean
  theme: Theme
  onTitleChange: (title: string) => void
  onTranspose: () => void
  onUndo: () => void
  onRedo: () => void
  onNewGraph: () => void
  onToggleTheme: () => void
  warningsControl?: ReactNode
}

export function Toolbar({
  title,
  orientation,
  canUndo,
  canRedo,
  theme,
  onTitleChange,
  onTranspose,
  onUndo,
  onRedo,
  onNewGraph,
  onToggleTheme,
  warningsControl,
}: Props) {
  const [titleValue, setTitleValue] = useState(title ?? "")

  // Keep local state in sync when the title changes externally (undo/redo, new graph).
  useEffect(() => {
    setTitleValue(title ?? "")
  }, [title])

  const nextOrientation = orientation === "vertical" ? "horizontal" : "vertical"

  return (
    <header className="animate-rise flex h-12 shrink-0 items-center gap-2 border-b bg-background/90 px-3 backdrop-blur">
      <div className="flex shrink-0 select-none items-center gap-1.5 pr-1 text-sm">
        <GitBranch className="size-4 text-muted-foreground" />
        <span className="font-semibold tracking-tight">
          gitgraph<span className="text-muted-foreground">/studio</span>
        </span>
      </div>

      <Separator orientation="vertical" className="mx-1 h-5" />

      <input
        value={titleValue}
        onChange={(e) => setTitleValue(e.target.value)}
        onBlur={() => onTitleChange(titleValue)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault()
            e.currentTarget.blur()
          }
        }}
        placeholder="Untitled graph"
        aria-label="Graph title"
        className="min-w-[12ch] max-w-[28ch] flex-1 rounded-md bg-transparent px-2 py-1 text-sm outline-none transition-colors placeholder:text-muted-foreground hover:bg-muted/60 focus-visible:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring/50"
      />

      <div className="ml-auto flex items-center gap-0.5">
        <IconButton icon={Undo2} label="Undo" onClick={onUndo} disabled={!canUndo} />
        <IconButton icon={Redo2} label="Redo" onClick={onRedo} disabled={!canRedo} />
        <Separator orientation="vertical" className="mx-1 h-5" />
        <IconButton
          icon={orientation === "vertical" ? Columns2 : Rows2}
          label={`Transpose to ${nextOrientation}`}
          onClick={onTranspose}
        />
        <IconButton icon={theme === "dark" ? Sun : Moon} label="Toggle theme" onClick={onToggleTheme} />
        {warningsControl}
        <Separator orientation="vertical" className="mx-1 h-5" />
        <IconButton icon={FilePlus2} label="New graph" onClick={onNewGraph} />
      </div>
    </header>
  )
}
