import { parseColor } from "@/lib/color"
import { isValidOrder } from "./operations"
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
  if (b.color !== undefined) out.color = b.color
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

export class InvalidGraphError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "InvalidGraphError"
  }
}

function isObject(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x)
}
function isNonEmptyString(x: unknown): x is string {
  return typeof x === "string" && x.length > 0
}
function isOptionalString(x: unknown): x is string | undefined {
  return x === undefined || typeof x === "string"
}
function fail(message: string): never {
  throw new InvalidGraphError(message)
}

function parseBranches(raw: unknown[]): { branches: BranchNode[]; names: Set<string> } {
  const names = new Set<string>()
  const branches = raw.map((b) => {
    if (!isObject(b)) fail("branch must be an object")
    if (!isNonEmptyString(b.name)) fail("branch name must be a non-empty string")
    if (names.has(b.name)) fail(`duplicate branch name: ${b.name}`)
    names.add(b.name)
    if (!isOptionalString(b.from)) fail("branch.from must be a string")
    if (!isOptionalString(b.fromCommit)) fail("branch.fromCommit must be a string")
    const node: BranchNode = { name: b.name }
    if (b.from !== undefined) node.from = b.from
    if (b.fromCommit !== undefined) node.fromCommit = b.fromCommit
    if (b.color !== undefined) {
      const parsed = typeof b.color === "string" ? parseColor(b.color) : null
      if (parsed === null) fail(`branch ${b.name} has an invalid color`)
      node.color = parsed
    }
    return node
  })
  if (!branches.some((b) => b.from === undefined)) fail("graph has no root branch")
  for (const b of branches) {
    if (b.from !== undefined && !names.has(b.from)) fail(`branch ${b.name} has unknown parent ${b.from}`)
  }
  assertAcyclic(branches)
  return { branches, names }
}

function assertAcyclic(branches: BranchNode[]): void {
  const parentOf = new Map(branches.map((b) => [b.name, b.from]))
  for (const start of branches) {
    const seen = new Set<string>()
    let cur: string | undefined = start.name
    while (cur !== undefined) {
      if (seen.has(cur)) fail(`cycle in branch parent chain at ${cur}`)
      seen.add(cur)
      cur = parentOf.get(cur)
    }
  }
}

function parseCommits(raw: unknown[], branchNames: Set<string>): CommitNode[] {
  if (raw.length === 0) fail("graph must have at least one commit")
  const ids = new Set<string>()
  return raw.map((c) => {
    if (!isObject(c)) fail("commit must be an object")
    if (!isNonEmptyString(c.id)) fail("commit id must be a non-empty string")
    if (ids.has(c.id)) fail(`duplicate commit id: ${c.id}`)
    ids.add(c.id)
    if (!isNonEmptyString(c.branch)) fail("commit branch must be a non-empty string")
    if (!branchNames.has(c.branch)) fail(`commit ${c.id} references unknown branch ${c.branch}`)
    if (typeof c.subject !== "string") fail("commit subject must be a string")
    if (!isOptionalString(c.tag)) fail("commit tag must be a string")
    if (!isOptionalString(c.body)) fail("commit body must be a string")
    const base = { id: c.id, branch: c.branch, subject: c.subject }
    const extras: { tag?: string; body?: string } = {}
    if (c.tag !== undefined) extras.tag = c.tag
    if (c.body !== undefined) extras.body = c.body
    if (c.kind === "normal") return { ...base, kind: "normal", ...extras }
    if (c.kind === "merge") {
      if (!isNonEmptyString(c.mergeFrom)) fail("merge mergeFrom must be a non-empty string")
      if (!branchNames.has(c.mergeFrom)) fail(`merge ${c.id} references unknown branch ${c.mergeFrom}`)
      if (c.mergeFrom === c.branch) fail("merge cannot originate from its own branch")
      return { ...base, kind: "merge", mergeFrom: c.mergeFrom, ...extras }
    }
    return fail("commit kind must be 'normal' or 'merge'")
  })
}

function regenerateIds(model: GraphModel): GraphModel {
  const idMap = new Map(model.commits.map((c, i) => [c.id, `c${i + 1}`]))
  return {
    ...model,
    commits: model.commits.map((c) => ({ ...c, id: idMap.get(c.id)! })),
    branches: model.branches.map((b) =>
      b.fromCommit !== undefined ? { ...b, fromCommit: idMap.get(b.fromCommit) ?? b.fromCommit } : b,
    ),
  }
}

/** Validate untrusted data into a clean, causally-valid GraphModel or throw InvalidGraphError. */
export function deserializeGraph(data: unknown): GraphModel {
  if (!isObject(data)) fail("payload must be an object")
  if (data.app !== APP_TAG) fail("not a gitgraph-studio graph")
  if (typeof data.v !== "number") fail("missing schema version")
  if (data.v !== SCHEMA_VERSION) fail(`unsupported schema version: ${data.v}`)
  if (data.orientation !== "vertical" && data.orientation !== "horizontal") fail("invalid orientation")
  if (!isOptionalString(data.title)) fail("title must be a string")
  if (!Array.isArray(data.branches)) fail("branches must be an array")
  if (!Array.isArray(data.commits)) fail("commits must be an array")

  const { branches, names } = parseBranches(data.branches)
  const commits = parseCommits(data.commits, names)

  // Cross-validate branch<->commit invariants against the ORIGINAL (pre-regeneration)
  // ids. isValidOrder alone misses these: it only checks a branch's fromCommit when it
  // meets that branch's first commit, so a commitless branch with a dangling fromCommit,
  // or a non-root branch missing fromCommit (treated as a root), would slip through.
  const commitIds = new Set(commits.map((c) => c.id))
  const branchesWithCommits = new Set(commits.map((c) => c.branch))
  for (const b of branches) {
    // Model invariant: from & fromCommit are set together; both absent only for the root.
    if ((b.from === undefined) !== (b.fromCommit === undefined)) {
      fail(`branch ${b.name} must set both or neither of from/fromCommit`)
    }
    if (b.fromCommit !== undefined && !commitIds.has(b.fromCommit)) {
      fail(`branch ${b.name} has unknown fromCommit ${b.fromCommit}`)
    }
    if (!branchesWithCommits.has(b.name)) fail(`branch ${b.name} has no commits`)
  }

  const candidate: GraphModel = {
    branches,
    commits,
    orientation: data.orientation,
    selectedCommitId: undefined,
  }
  if (data.title !== undefined) candidate.title = data.title
  if (!isValidOrder(candidate)) fail("commits are not in a causally valid order")

  return regenerateIds(candidate)
}
