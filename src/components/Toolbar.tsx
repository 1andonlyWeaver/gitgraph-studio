import { useEffect, useState, type ReactNode } from "react"
import { Columns2, FilePlus2, GitBranch, Moon, Play, Redo2, Rows2, Sun, Undo2 } from "lucide-react"
import { IconButton } from "@/components/IconButton"
import { ShareMenu, type ShareHandlers } from "@/components/ShareMenu"
import { ToolbarOverflowMenu } from "@/components/ToolbarOverflowMenu"
import { Separator } from "@/components/ui/separator"
import type { Theme } from "@/lib/theme"
import { useIsMobile } from "@/lib/useIsMobile"
import type { Orientation } from "@/model/types"

interface Props extends ShareHandlers {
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
  onPlay?: () => void
  canPlay?: boolean
  presenting?: boolean
  warningsControl?: ReactNode
  viewControl?: ReactNode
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
  onPlay,
  canPlay = true,
  presenting = false,
  warningsControl,
  viewControl,
  onCopyShareLink,
  onImportFile,
  onDownloadJson,
  onDownloadPng,
  onDownloadSvg,
}: Props) {
  const [titleValue, setTitleValue] = useState(title ?? "")
  const isMobile = useIsMobile()

  // Keep local state in sync when the title changes externally (undo/redo, new graph).
  useEffect(() => {
    setTitleValue(title ?? "")
  }, [title])

  const nextOrientation = orientation === "vertical" ? "horizontal" : "vertical"
  const shareHandlers: ShareHandlers = {
    onCopyShareLink,
    onImportFile,
    onDownloadJson,
    onDownloadPng,
    onDownloadSvg,
  }

  if (presenting) {
    // Clean presentation stage: static title + theme toggle only.
    return (
      <header className="animate-rise flex h-12 shrink-0 items-center gap-2 border-b bg-background/90 px-3 backdrop-blur">
        <div className="flex shrink-0 select-none items-center gap-1.5 pr-1 text-sm">
          <GitBranch className="size-4 text-muted-foreground" />
          <span className="font-semibold tracking-tight max-sm:hidden">
            gitgraph<span className="text-muted-foreground">/studio</span>
          </span>
        </div>
        <Separator orientation="vertical" className="mx-1 h-5 max-sm:hidden" />
        <span className="min-w-0 flex-1 truncate px-2 py-1 text-sm text-muted-foreground">
          {title || "Untitled graph"}
        </span>
        <IconButton
          icon={theme === "dark" ? Sun : Moon}
          label="Toggle theme"
          onClick={onToggleTheme}
        />
      </header>
    )
  }

  return (
    <header className="animate-rise flex h-12 shrink-0 items-center gap-2 border-b bg-background/90 px-3 backdrop-blur">
      <div className="flex shrink-0 select-none items-center gap-1.5 pr-1 text-sm">
        <GitBranch className="size-4 text-muted-foreground" />
        {/* The wordmark yields its width to the title + controls on a phone. */}
        <span className="font-semibold tracking-tight max-sm:hidden">
          gitgraph<span className="text-muted-foreground">/studio</span>
        </span>
      </div>

      <Separator orientation="vertical" className="mx-1 h-5 max-sm:hidden" />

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
        // text-base on mobile keeps iOS from zoom-on-focus; min-w-0 lets it shrink.
        // Both are `max-sm:` overrides so desktop keeps its original text-sm sizing.
        className="min-w-[12ch] max-w-[28ch] flex-1 rounded-md bg-transparent px-2 py-1 text-sm outline-none transition-colors max-sm:min-w-0 max-sm:text-base placeholder:text-muted-foreground hover:bg-muted/60 focus-visible:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring/50"
      />

      {isMobile ? (
        <div className="ml-auto flex items-center gap-0.5">
          <IconButton icon={Undo2} label="Undo" onClick={onUndo} disabled={!canUndo} />
          <IconButton icon={Redo2} label="Redo" onClick={onRedo} disabled={!canRedo} />
          {onPlay && (
            <IconButton icon={Play} label="Play from start" onClick={onPlay} disabled={!canPlay} />
          )}
          {viewControl}
          {warningsControl}
          <ToolbarOverflowMenu
            orientation={orientation}
            theme={theme}
            onTranspose={onTranspose}
            onToggleTheme={onToggleTheme}
            onNewGraph={onNewGraph}
            {...shareHandlers}
          />
        </div>
      ) : (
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
          {onPlay && (
            <IconButton icon={Play} label="Play from start" onClick={onPlay} disabled={!canPlay} />
          )}
          {viewControl}
          {warningsControl}
          <Separator orientation="vertical" className="mx-1 h-5" />
          <ShareMenu {...shareHandlers} />
          <IconButton icon={FilePlus2} label="New graph" onClick={onNewGraph} />
        </div>
      )}
    </header>
  )
}
