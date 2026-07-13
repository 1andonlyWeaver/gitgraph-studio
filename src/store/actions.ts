import type { CreateBranchInput } from "@/model/types"

export type GitAction =
  | { type: "CREATE_BRANCH"; input: CreateBranchInput }
  | { type: "ADD_COMMIT"; message: string }
  | { type: "MERGE_BRANCH"; targetBranch: string }
  | { type: "EDIT_COMMIT"; message: string; tag?: string; body?: string }
  | { type: "DELETE_COMMIT" }
  | { type: "DELETE_BRANCH" }
  | { type: "MOVE_COMMIT"; direction: "up" | "down" }
  | { type: "MOVE_BRANCH"; direction: "left" | "right" }
  | { type: "RENAME_BRANCH"; newName: string }
  | { type: "SET_BRANCH_COLOR"; name: string; color?: string }
  | { type: "TOGGLE_ORIENTATION" }
  | { type: "SET_TITLE"; title: string }
  | { type: "NEW_GRAPH" }
  | { type: "SELECT_COMMIT"; commitId: string }
  | { type: "DESELECT_COMMIT" }
  | { type: "UNDO" }
  | { type: "REDO" }
