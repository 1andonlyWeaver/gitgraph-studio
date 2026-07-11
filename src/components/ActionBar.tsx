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
  onDeleteBranch,
  onDeselect,
  onMoveBranchLeft,
  onMoveBranchRight,
}: Props) {
  return (
    <div className="animate-rise flex h-16 shrink-0 items-center gap-3 overflow-x-auto border-t bg-muted px-4 [animation-delay:140ms]">
      <Button size="sm" onClick={onCreateBranch} className="shrink-0 gap-1.5">
        <GitBranchPlus className="size-4" />
        Create Branch
      </Button>
      <Separator orientation="vertical" className="h-6" />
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
          onDeleteBranch={onDeleteBranch}
          onDeselect={onDeselect}
          onMoveBranchLeft={onMoveBranchLeft}
          onMoveBranchRight={onMoveBranchRight}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          Select a commit dot to edit it — or create a branch to grow the graph.
        </p>
      )}
    </div>
  )
}
