import type { BranchNode, CommitNode, GraphModel } from "./types"

export const APP_TAG = "gitgraph-studio"
export const SCHEMA_VERSION = 1

export interface SerializedGraph {
  app: typeof APP_TAG
  v: number
  title?: string
  orientation: GraphModel["orientation"]
  branches: BranchNode[]
  commits: CommitNode[]
}

function serializeBranch(b: BranchNode): BranchNode {
  const out: BranchNode = { name: b.name }
  if (b.from !== undefined) out.from = b.from
  if (b.fromCommit !== undefined) out.fromCommit = b.fromCommit
  return out
}

function serializeCommit(c: CommitNode): CommitNode {
  const base = { id: c.id, branch: c.branch, subject: c.subject }
  const extras: { tag?: string; body?: string } = {}
  if (c.tag !== undefined) extras.tag = c.tag
  if (c.body !== undefined) extras.body = c.body
  return c.kind === "merge"
    ? { ...base, kind: "merge", mergeFrom: c.mergeFrom, ...extras }
    : { ...base, kind: "normal", ...extras }
}

/** Canonical, view-state-free, versioned payload. */
export function serializeGraph(model: GraphModel): SerializedGraph {
  const out: SerializedGraph = {
    app: APP_TAG,
    v: SCHEMA_VERSION,
    orientation: model.orientation,
    branches: model.branches.map(serializeBranch),
    commits: model.commits.map(serializeCommit),
  }
  if (model.title !== undefined) out.title = model.title
  return out
}
