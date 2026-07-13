import { parseColor } from "@/lib/color"
import { branchExists, branchOfCommit, findCommit } from "./helpers"
import { nextCommitId } from "./ids"
import { validateCreateBranch } from "./validation"
import type { CommitNode, CreateBranchInput, EditCommitInput, GraphModel } from "./types"

export function createInitialModel(): GraphModel {
  return {
    branches: [{ name: "main" }],
    commits: [{ id: "c1", branch: "main", subject: "first commit message", kind: "normal" }],
    selectedCommitId: undefined,
    orientation: "vertical",
  }
}

export function createBranch(model: GraphModel, input: CreateBranchInput): GraphModel {
  if (validateCreateBranch(model, input) !== null) return model

  const baseBranch = branchOfCommit(model, input.fromCommitId)
  const id = nextCommitId(model)
  const branchName = input.branchName.trim()
  return {
    ...model,
    branches: [
      ...model.branches,
      { name: branchName, from: baseBranch, fromCommit: input.fromCommitId },
    ],
    commits: [
      ...model.commits,
      { id, branch: branchName, subject: input.firstCommitMessage, kind: "normal" },
    ],
  }
}

export function addCommit(
  model: GraphModel,
  { branchName, message }: { branchName: string; message: string },
): GraphModel {
  if (!message.trim() || !branchExists(model, branchName)) return model

  const id = nextCommitId(model)
  return {
    ...model,
    commits: [...model.commits, { id, branch: branchName, subject: message, kind: "normal" }],
  }
}

export function mergeBranch(
  model: GraphModel,
  { originBranch, targetBranch }: { originBranch: string; targetBranch: string },
): GraphModel {
  if (originBranch === targetBranch) return model
  if (!branchExists(model, originBranch) || !branchExists(model, targetBranch)) return model

  const id = nextCommitId(model)
  return {
    ...model,
    commits: [
      ...model.commits,
      {
        id,
        branch: targetBranch,
        subject: `Merge branch '${originBranch}'`,
        kind: "merge",
        mergeFrom: originBranch,
      },
    ],
  }
}

export function editCommit(model: GraphModel, input: EditCommitInput): GraphModel {
  if (!input.message.trim() || !findCommit(model, input.commitId)) return model
  return {
    ...model,
    commits: model.commits.map((c) =>
      c.id === input.commitId
        ? {
            ...c,
            subject: input.message,
            tag: input.tag?.trim() || undefined,
            body: input.body?.trim() || undefined,
          }
        : c,
    ),
  }
}

export function selectCommit(model: GraphModel, commitId: string): GraphModel {
  if (!findCommit(model, commitId) || model.selectedCommitId === commitId) return model
  return { ...model, selectedCommitId: commitId }
}

export function deselectCommit(model: GraphModel): GraphModel {
  if (!model.selectedCommitId) return model
  return { ...model, selectedCommitId: undefined }
}

/**
 * True iff replaying commits in array order is causally valid:
 * a branch's first commit appears only after its origin commit (`fromCommit`)
 * has already appeared, and a merge appears only after its target (already
 * created) and origin branch both have commits.
 */
export function isValidOrder(model: GraphModel): boolean {
  const seenBranches = new Set<string>()
  const seenCommitIds = new Set<string>()
  const branchByName = new Map(model.branches.map((b) => [b.name, b]))
  for (const c of model.commits) {
    const meta = branchByName.get(c.branch)
    if (!meta) return false
    const firstOnBranch = !seenBranches.has(c.branch)
    if (firstOnBranch && meta.fromCommit && !seenCommitIds.has(meta.fromCommit)) return false
    if (c.kind === "merge" && (firstOnBranch || !seenBranches.has(c.mergeFrom))) return false
    seenBranches.add(c.branch)
    seenCommitIds.add(c.id)
  }
  return true
}

export function moveCommit(model: GraphModel, id: string, direction: "up" | "down"): GraphModel {
  const i = model.commits.findIndex((c) => c.id === id)
  if (i === -1) return model
  const j = direction === "up" ? i - 1 : i + 1
  if (j < 0 || j >= model.commits.length) return model
  const commits = [...model.commits]
  ;[commits[i], commits[j]] = [commits[j], commits[i]]
  const candidate: GraphModel = { ...model, commits }
  return isValidOrder(candidate) ? candidate : model
}

/**
 * True iff moving the commit `direction` yields a distinct (and therefore causally
 * valid) model. Kept here rather than in helpers.ts to avoid a circular import:
 * operations.ts already imports from helpers.ts.
 */
export function canMove(model: GraphModel, id: string, direction: "up" | "down"): boolean {
  return moveCommit(model, id, direction) !== model
}

/** Remove `kept` down to a causally valid set, prune empty branches, fix selection. */
export function pruneToValid(model: GraphModel, kept: CommitNode[]): GraphModel {
  for (;;) {
    const seenBranches = new Set<string>()
    const seenCommitIds = new Set<string>()
    const invalid = new Set<string>()
    const branchByName = new Map(model.branches.map((b) => [b.name, b]))
    for (const c of kept) {
      const meta = branchByName.get(c.branch)
      const firstOnBranch = !seenBranches.has(c.branch)
      const ok =
        !!meta &&
        !(firstOnBranch && meta.fromCommit && !seenCommitIds.has(meta.fromCommit)) &&
        !(c.kind === "merge" && (firstOnBranch || !seenBranches.has(c.mergeFrom)))
      if (!ok) {
        invalid.add(c.id)
        continue
      }
      seenBranches.add(c.branch)
      seenCommitIds.add(c.id)
    }
    if (invalid.size === 0) break
    kept = kept.filter((c) => !invalid.has(c.id))
  }
  const keptBranches = new Set(kept.map((c) => c.branch))
  const branches = model.branches.filter((b) => keptBranches.has(b.name))
  const selectedCommitId =
    model.selectedCommitId && kept.some((c) => c.id === model.selectedCommitId)
      ? model.selectedCommitId
      : undefined
  return { ...model, commits: kept, branches, selectedCommitId }
}

export function deleteCommit(model: GraphModel, id: string): GraphModel {
  if (!findCommit(model, id)) return model
  return pruneToValid(
    model,
    model.commits.filter((c) => c.id !== id),
  )
}

export function deleteBranch(model: GraphModel, name: string): GraphModel {
  if (!branchExists(model, name)) return model
  return pruneToValid(
    model,
    model.commits.filter((c) => c.branch !== name),
  )
}

export function renameBranch(
  model: GraphModel,
  { oldName, newName }: { oldName: string; newName: string },
): GraphModel {
  const trimmed = newName.trim()
  if (!trimmed || !branchExists(model, oldName)) return model
  if (trimmed === oldName) return model // no-op (same ref -> no history churn)
  if (branchExists(model, trimmed)) return model // collision -> no-op
  return {
    ...model,
    branches: model.branches.map((b) => ({
      ...b,
      name: b.name === oldName ? trimmed : b.name,
      from: b.from === oldName ? trimmed : b.from,
    })),
    commits: model.commits.map((c) => {
      const branch = c.branch === oldName ? trimmed : c.branch
      return c.kind === "merge"
        ? { ...c, branch, mergeFrom: c.mergeFrom === oldName ? trimmed : c.mergeFrom }
        : { ...c, branch }
    }),
  }
}

export function setBranchColor(
  model: GraphModel,
  { name, color }: { name: string; color?: string },
): GraphModel {
  const branch = model.branches.find((b) => b.name === name)
  if (!branch) return model
  // Normalize to the canonical `#rrggbb`; `undefined` clears the override. An
  // unparseable color is ignored (no-op) so the stored value is always canonical,
  // regardless of caller — the model layer owns this invariant, not just the dialog.
  const parsed = color === undefined ? undefined : parseColor(color)
  if (color !== undefined && parsed === null) return model
  const next: string | undefined = parsed ?? undefined
  if (branch.color === next) return model
  return {
    ...model,
    branches: model.branches.map((b) => {
      if (b.name !== name) return b
      if (next === undefined) {
        const copy = { ...b }
        delete copy.color
        return copy
      }
      return { ...b, color: next }
    }),
  }
}

/**
 * Swap a branch with its immediate left/right neighbor in `model.branches`.
 * Array order is the lane order (and, via `branchColor`, the color order) —
 * see the render-side `compareBranchesOrder` wiring in renderModel.ts. Purely
 * visual: no causality constraint, unlike `moveCommit`.
 */
export function moveBranch(
  model: GraphModel,
  { name, direction }: { name: string; direction: "left" | "right" },
): GraphModel {
  const i = model.branches.findIndex((b) => b.name === name)
  if (i === -1) return model
  const j = direction === "left" ? i - 1 : i + 1
  if (j < 0 || j >= model.branches.length) return model
  const branches = [...model.branches]
  ;[branches[i], branches[j]] = [branches[j], branches[i]]
  return { ...model, branches }
}

export function toggleOrientation(model: GraphModel): GraphModel {
  return { ...model, orientation: model.orientation === "vertical" ? "horizontal" : "vertical" }
}

export function setTitle(model: GraphModel, title: string): GraphModel {
  const next = title.trim() || undefined
  if (next === model.title) return model
  return { ...model, title: next }
}

export function newGraph(): GraphModel {
  return createInitialModel()
}
