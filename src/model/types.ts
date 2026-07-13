export type CommitKind = "normal" | "merge"
export type Orientation = "vertical" | "horizontal"

export interface BranchNode {
  name: string
  /** Base branch this was created from. Undefined only for the root branch (main). */
  from?: string
  /** Id of the commit this branch was created from. Undefined only for the root branch (main). */
  fromCommit?: string
  /** Explicit color override (canonical `#rrggbb`); undefined uses the computed lineage color. */
  color?: string
}

interface CommitBase {
  id: string
  /** Name of the branch whose tip this commit extends. */
  branch: string
  subject: string
  /** Short label rendered as a gitgraph tag flag (e.g. "v1.0"). */
  tag?: string
  /** Longer annotation rendered under the subject. */
  body?: string
}

export type CommitNode =
  | (CommitBase & { kind: "normal" })
  /** For merge commits: `mergeFrom` is the origin branch that was merged in. */
  | (CommitBase & { kind: "merge"; mergeFrom: string })

export interface GraphModel {
  branches: BranchNode[]
  commits: CommitNode[]
  selectedCommitId?: string
  orientation: Orientation
  title?: string
}

export interface CreateBranchInput {
  branchName: string
  fromCommitId: string
  firstCommitMessage: string
}

export interface CreateBranchErrors {
  branchName?: string
  firstCommitMessage?: string
}

export interface EditCommitInput {
  commitId: string
  message: string
  tag?: string
  body?: string
}
