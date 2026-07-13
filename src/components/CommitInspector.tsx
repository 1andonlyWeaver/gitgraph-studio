import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  GitBranch,
  GitMerge,
  Palette,
  Pencil,
  PenLine,
  Plus,
  Trash2,
  X,
} from "lucide-react"
import { IconButton } from "@/components/IconButton"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { branchColor } from "@/lib/palette"
import { canMerge } from "@/model/helpers"
import type { CommitNode, GraphModel } from "@/model/types"

interface Props {
  model: GraphModel
  commit: CommitNode
  canMoveUp: boolean
  canMoveDown: boolean
  canMoveBranchLeft: boolean
  canMoveBranchRight: boolean
  onAddCommit: () => void
  onMerge: () => void
  onEdit: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  onDelete: () => void
  onRenameBranch: () => void
  onChangeColor: () => void
  onDeleteBranch: () => void
  onDeselect: () => void
  onMoveBranchLeft: () => void
  onMoveBranchRight: () => void
}

export function CommitInspector({
  model,
  commit,
  canMoveUp,
  canMoveDown,
  canMoveBranchLeft,
  canMoveBranchRight,
  onAddCommit,
  onMerge,
  onEdit,
  onMoveUp,
  onMoveDown,
  onDelete,
  onRenameBranch,
  onChangeColor,
  onDeleteBranch,
  onDeselect,
  onMoveBranchLeft,
  onMoveBranchRight,
}: Props) {
  const color = branchColor(model.branches, commit.branch)
  const mergeable = canMerge(model)
  const canReorderBranches = model.branches.length > 1
  const horizontal = model.orientation === "horizontal"
  const MoveBranchBackIcon = horizontal ? ArrowUp : ArrowLeft
  const MoveBranchForwardIcon = horizontal ? ArrowDown : ArrowRight
  const moveBranchBackLabel = horizontal ? "Move branch up" : "Move branch left"
  const moveBranchForwardLabel = horizontal ? "Move branch down" : "Move branch right"

  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 max-sm:flex-col max-sm:items-stretch max-sm:gap-2.5">
      {/* Selected-commit identity */}
      <div className="flex min-w-0 items-center gap-2.5 max-sm:w-full">
        <span
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium"
          style={{
            borderColor: `color-mix(in oklch, ${color} 55%, transparent)`,
            backgroundColor: `color-mix(in oklch, ${color} 16%, transparent)`,
          }}
        >
          <span className="size-2 rounded-full" style={{ backgroundColor: color }} />
          {commit.branch}
        </span>
        <span className="min-w-0 truncate text-sm text-muted-foreground" title={commit.subject}>
          {commit.subject}
        </span>
        {commit.tag && (
          <span className="shrink-0 rounded border bg-muted px-1.5 py-0.5 text-[11px] font-medium text-foreground/80">
            {commit.tag}
          </span>
        )}
      </div>

      {/* Actions — wrap into a finger-sized grid on phones. */}
      <div className="ml-auto flex shrink-0 items-center gap-0.5 max-sm:ml-0 max-sm:w-full max-sm:flex-wrap max-sm:justify-start max-sm:gap-1.5">
        <IconButton icon={Plus} label="Add commit" onClick={onAddCommit} variant="outline" />
        <IconButton icon={Pencil} label="Edit commit" onClick={onEdit} />
        <Separator orientation="vertical" className="mx-1 h-5 max-sm:hidden" />
        <IconButton icon={ArrowUp} label="Move up" onClick={onMoveUp} disabled={!canMoveUp} />
        <IconButton icon={ArrowDown} label="Move down" onClick={onMoveDown} disabled={!canMoveDown} />
        <IconButton
          icon={Trash2}
          label="Delete commit"
          onClick={onDelete}
          className="text-destructive hover:text-destructive"
        />
        <Separator orientation="vertical" className="mx-1 h-5 max-sm:hidden" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="gap-1 max-sm:h-11 max-sm:px-3">
              <GitBranch className="size-4" />
              Branch
              <ChevronDown className="size-3.5 opacity-60" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="min-w-44"
            onCloseAutoFocus={(e) => e.preventDefault()}
          >
            {mergeable && (
              <DropdownMenuItem onSelect={onMerge}>
                <GitMerge className="size-4" />
                Merge…
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onSelect={onRenameBranch}>
              <PenLine className="size-4" />
              Rename branch…
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onChangeColor}>
              <Palette className="size-4" />
              Change color…
            </DropdownMenuItem>
            {canReorderBranches && (
              <>
                <DropdownMenuItem onSelect={onMoveBranchLeft} disabled={!canMoveBranchLeft}>
                  <MoveBranchBackIcon className="size-4" />
                  {moveBranchBackLabel}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onMoveBranchRight} disabled={!canMoveBranchRight}>
                  <MoveBranchForwardIcon className="size-4" />
                  {moveBranchForwardLabel}
                </DropdownMenuItem>
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={onDeleteBranch}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="size-4" />
              Delete branch…
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Separator orientation="vertical" className="mx-1 h-5 max-sm:hidden" />
        <IconButton icon={X} label="Deselect" onClick={onDeselect} />
      </div>
    </div>
  )
}
