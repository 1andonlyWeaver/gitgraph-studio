import type { CommitNode, GraphModel } from "./types"

export function branchNames(model: GraphModel): string[] {
  return model.branches.map((b) => b.name)
}

export function branchExists(model: GraphModel, name: string): boolean {
  return model.branches.some((b) => b.name === name)
}

export function findCommit(model: GraphModel, id: string): CommitNode | undefined {
  return model.commits.find((c) => c.id === id)
}

export function branchOfCommit(model: GraphModel, id: string): string | undefined {
  return findCommit(model, id)?.branch
}

export function selectedCommit(model: GraphModel): CommitNode | undefined {
  return model.selectedCommitId ? findCommit(model, model.selectedCommitId) : undefined
}

export function branchOfSelected(model: GraphModel): string | undefined {
  return model.selectedCommitId ? branchOfCommit(model, model.selectedCommitId) : undefined
}

/** Merge is offered only when more than one branch exists (faithful to the original). */
export function canMerge(model: GraphModel): boolean {
  return model.branches.length > 1
}

/** Default base branch for the create-branch form: selected commit's branch, else the last branch. */
// Assumes model.branches is non-empty (the seeded `main` is never removed in v1);
// otherwise this returns undefined despite the `string` return type.
export function defaultBaseBranch(model: GraphModel): string {
  const selBranch = branchOfSelected(model)
  if (selBranch) return selBranch
  const names = branchNames(model)
  return names[names.length - 1]
}

/** Merge targets = every branch except the origin (the selected commit's branch). */
export function mergeTargets(model: GraphModel, originBranch: string): string[] {
  return branchNames(model).filter((n) => n !== originBranch)
}

/** True iff the named branch has a neighbor lane in `direction` to swap with. */
export function canMoveBranch(model: GraphModel, name: string, direction: "left" | "right"): boolean {
  const i = model.branches.findIndex((b) => b.name === name)
  if (i === -1) return false
  const j = direction === "left" ? i - 1 : i + 1
  return j >= 0 && j < model.branches.length
}

/** Id of the last commit on the named branch, or undefined if it has none. */
export function tipCommitId(model: GraphModel, branchName: string): string | undefined {
  for (let i = model.commits.length - 1; i >= 0; i--) {
    if (model.commits[i].branch === branchName) return model.commits[i].id
  }
  return undefined
}

/**
 * Default origin commit for the create-branch form: the selected commit if it
 * resolves, else the default base branch's tip, else the last commit's id.
 */
export function defaultBranchPoint(model: GraphModel): string {
  if (model.selectedCommitId && findCommit(model, model.selectedCommitId)) {
    return model.selectedCommitId
  }
  const tip = tipCommitId(model, defaultBaseBranch(model))
  if (tip) return tip
  return model.commits[model.commits.length - 1].id
}
