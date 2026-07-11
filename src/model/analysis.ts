import type { CommitNode, GraphModel } from "./types"

export type WarningType =
  | "potential-conflict"
  | "stale-merge"
  | "redundant-merge"
  | "criss-cross"
  | "tangled-merge"
  | "multi-target-merge"
  | "unmerged-branch"
  | "branch-drift"
  | "duplicate-tag"

/** Every warning type, in display order. Source of truth for UI toggles. */
export const WARNING_TYPES: WarningType[] = [
  "potential-conflict",
  "stale-merge",
  "redundant-merge",
  "criss-cross",
  "tangled-merge",
  "multi-target-merge",
  "unmerged-branch",
  "branch-drift",
  "duplicate-tag",
]

export interface GraphWarning {
  type: WarningType
  severity: "warning" | "info"
  commitId: string
  branch?: string
  title: string
  detail: string
}

export interface AnalyzeOptions {
  staleThreshold?: number // default 5
  driftThreshold?: number // default 3
  crossThreshold?: number // default 3
}

type MergeCommit = Extract<CommitNode, { kind: "merge" }>

export function analyzeGraph(model: GraphModel, opts: AnalyzeOptions = {}): GraphWarning[] {
  const staleThreshold = opts.staleThreshold ?? 5
  const driftThreshold = opts.driftThreshold ?? 3
  const crossThreshold = opts.crossThreshold ?? 3

  const warnings: GraphWarning[] = []
  const rowOf = new Map(model.commits.map((c, i) => [c.id, i]))
  const laneOf = new Map(model.branches.map((b, i) => [b.name, i]))
  const branchMeta = new Map(model.branches.map((b) => [b.name, b]))

  const commitsByBranch = new Map<string, CommitNode[]>()
  for (const c of model.commits) {
    const arr = commitsByBranch.get(c.branch)
    if (arr) arr.push(c)
    else commitsByBranch.set(c.branch, [c])
  }
  const childrenOf = new Map<string, string[]>()
  for (const b of model.branches) {
    if (b.from) {
      const arr = childrenOf.get(b.from)
      if (arr) arr.push(b.name)
      else childrenOf.set(b.from, [b.name])
    }
  }

  const merges = model.commits.filter((c): c is MergeCommit => c.kind === "merge")
  const mergePairs = new Set(merges.map((m) => `${m.mergeFrom} ${m.branch}`))
  const targetsByOrigin = new Map<string, Set<string>>()
  const mergedOrigins = new Set<string>()
  for (const m of merges) {
    mergedOrigins.add(m.mergeFrom)
    const s = targetsByOrigin.get(m.mergeFrom) ?? new Set<string>()
    s.add(m.branch)
    targetsByOrigin.set(m.mergeFrom, s)
  }

  // Per-merge warnings.
  for (const m of merges) {
    // O = origin branch, T = target branch, r = the merge commit's row
    const O = m.mergeFrom
    const T = m.branch
    const r = rowOf.get(m.id)!
    const fork = branchMeta.get(O)?.fromCommit
    const forkRow = fork ? rowOf.get(fork) ?? -1 : -1
    const delta = (commitsByBranch.get(T) ?? []).filter((c) => {
      const cr = rowOf.get(c.id)!
      return cr > forkRow && cr < r
    }).length

    if (delta >= staleThreshold) {
      warnings.push({
        type: "stale-merge",
        severity: "warning",
        commitId: m.id,
        title: `Stale merge of '${O}'`,
        detail: `'${T}' gained ${delta} commits since '${O}' forked — a large, likely-conflicting 3-way merge.`,
      })
    } else if (delta >= 1) {
      warnings.push({
        type: "potential-conflict",
        severity: "warning",
        commitId: m.id,
        title: `Potential conflict merging '${O}'`,
        detail: `Both '${O}' and '${T}' advanced since they diverged — a 3-way merge that could conflict.`,
      })
    }

    const earlier = merges.filter((x) => x.mergeFrom === O && x.branch === T && rowOf.get(x.id)! < r)
    if (earlier.length) {
      const prevRow = Math.max(...earlier.map((x) => rowOf.get(x.id)!))
      const somethingNew = (commitsByBranch.get(O) ?? []).some((c) => {
        const cr = rowOf.get(c.id)!
        return cr > prevRow && cr < r
      })
      if (!somethingNew) {
        warnings.push({
          type: "redundant-merge",
          severity: "info",
          commitId: m.id,
          title: `Redundant merge of '${O}'`,
          detail: `'${O}' has no new commits since it was last merged into '${T}' — this merge changes nothing.`,
        })
      }
    }

    if (mergePairs.has(`${T} ${O}`)) {
      warnings.push({
        type: "criss-cross",
        severity: "warning",
        commitId: m.id,
        title: `Criss-cross merge`,
        detail: `'${O}' and '${T}' have merged into each other — tangled history that's hard to reason about.`,
      })
    }

    const laneSpan = Math.abs((laneOf.get(O) ?? 0) - (laneOf.get(T) ?? 0))
    if (laneSpan >= crossThreshold) {
      warnings.push({
        type: "tangled-merge",
        severity: "info",
        commitId: m.id,
        title: `Tangled merge`,
        detail: `This merge spans ${laneSpan} lanes — reordering branches would make it easier to follow.`,
      })
    }

    const targetCount = targetsByOrigin.get(O)?.size ?? 0
    if (targetCount >= 2) {
      warnings.push({
        type: "multi-target-merge",
        severity: "warning",
        commitId: m.id,
        title: `'${O}' merged into multiple branches`,
        detail: `'${O}' is merged into ${targetCount} different branches — the same work is integrated in multiple lines.`,
      })
    }
  }

  // Per-branch warnings: unmerged / drift.
  for (const b of model.branches) {
    if (!b.from) continue
    const isLeaf = (childrenOf.get(b.name) ?? []).length === 0
    const own = commitsByBranch.get(b.name) ?? []
    if (!isLeaf || mergedOrigins.has(b.name) || own.length === 0) continue
    const last = own[own.length - 1]
    const forkRow = b.fromCommit ? rowOf.get(b.fromCommit) ?? -1 : -1
    const parentAdvance = (commitsByBranch.get(b.from) ?? []).filter((c) => rowOf.get(c.id)! > forkRow).length
    if (own.length >= 2 && parentAdvance >= driftThreshold) {
      warnings.push({
        type: "branch-drift",
        severity: "warning",
        commitId: last.id,
        branch: b.name,
        title: `'${b.name}' has drifted`,
        detail: `'${b.name}' has ${own.length} commits and '${b.from}' advanced ${parentAdvance} since the fork, with no merge — the eventual merge will be large.`,
      })
    } else {
      warnings.push({
        type: "unmerged-branch",
        severity: "info",
        commitId: last.id,
        branch: b.name,
        title: `'${b.name}' is never merged`,
        detail: `'${b.name}' has commits but is never merged back and has no offshoots — a loose end.`,
      })
    }
  }

  // Graph-wide: duplicate tags.
  const byTag = new Map<string, string[]>()
  for (const c of model.commits) {
    if (!c.tag) continue
    const arr = byTag.get(c.tag)
    if (arr) arr.push(c.id)
    else byTag.set(c.tag, [c.id])
  }
  for (const [tag, ids] of byTag) {
    if (ids.length < 2) continue
    for (const id of ids) {
      warnings.push({
        type: "duplicate-tag",
        severity: "warning",
        commitId: id,
        title: `Duplicate tag '${tag}'`,
        detail: `Tag '${tag}' is used by ${ids.length} commits — tags should be unique.`,
      })
    }
  }

  return warnings
}
