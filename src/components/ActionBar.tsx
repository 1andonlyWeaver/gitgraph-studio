import { GitBranchPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import type { CommitNode, GraphModel } from "@/model/types"
import { CommitInspector } from "./CommitInspector"

interface Props {
  model: GraphModel
  selected: CommitNode | undefined
  canMoveUp: boolean
  canMoveDown: boolean
  canMoveBranchLeft: boolean
  canMoveBranchRight: boolean
  onCreateBranch: () => void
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

export function ActionBar({
  model,
  selected,
  canMoveUp,
  canMoveDown,
  canMoveBranchLeft,
  canMoveBranchRight,
  onCreateBranch,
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
  return (
    <div className="animate-rise flex h-16 shrink-0 items-center gap-3 overflow-x-auto border-t bg-muted px-4 [animation-delay:140ms] max-sm:h-auto max-sm:min-h-16 max-sm:flex-col max-sm:items-stretch max-sm:gap-2 max-sm:overflow-x-visible max-sm:py-2.5">
      <Button
        size="sm"
        onClick={onCreateBranch}
        className="shrink-0 gap-1.5 max-sm:h-11 max-sm:w-full max-sm:justify-center max-sm:text-sm"
      >
        <GitBranchPlus className="size-4" />
        Create Branch
      </Button>
      <Separator orientation="vertical" className="h-6 max-sm:hidden" />
      {selected ? (
        <CommitInspector
          model={model}
          commit={selected}
          canMoveUp={canMoveUp}
          canMoveDown={canMoveDown}
          canMoveBranchLeft={canMoveBranchLeft}
          canMoveBranchRight={canMoveBranchRight}
          onAddCommit={onAddCommit}
          onMerge={onMerge}
          onEdit={onEdit}
          onMoveUp={onMoveUp}
          onMoveDown={onMoveDown}
          onDelete={onDelete}
          onRenameBranch={onRenameBranch}
          onChangeColor={onChangeColor}
          onDeleteBranch={onDeleteBranch}
          onDeselect={onDeselect}
          onMoveBranchLeft={onMoveBranchLeft}
          onMoveBranchRight={onMoveBranchRight}
        />
      ) : (
        <p className="text-sm text-muted-foreground max-sm:px-1 max-sm:text-center">
          Select a commit dot to edit it — or create a branch to grow the graph.
        </p>
      )}
    </div>
  )
}
