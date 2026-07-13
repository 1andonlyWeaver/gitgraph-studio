import { branchOfSelected } from "@/model/helpers"
import {
  addCommit,
  createBranch,
  createInitialModel,
  deleteBranch,
  deleteCommit,
  deselectCommit,
  editCommit,
  mergeBranch,
  moveBranch,
  moveCommit,
  newGraph,
  renameBranch,
  selectCommit,
  setBranchColor,
  setTitle,
  toggleOrientation,
} from "@/model/operations"
import type { GraphModel } from "@/model/types"
import type { GitAction } from "./actions"

export function gitReducer(state: GraphModel, action: GitAction): GraphModel {
  switch (action.type) {
    case "CREATE_BRANCH":
      return createBranch(state, action.input)
    case "ADD_COMMIT": {
      const branch = branchOfSelected(state)
      return branch ? addCommit(state, { branchName: branch, message: action.message }) : state
    }
    case "MERGE_BRANCH": {
      const origin = branchOfSelected(state)
      return origin
        ? mergeBranch(state, { originBranch: origin, targetBranch: action.targetBranch })
        : state
    }
    case "EDIT_COMMIT": {
      const id = state.selectedCommitId
      return id
        ? editCommit(state, { commitId: id, message: action.message, tag: action.tag, body: action.body })
        : state
    }
    case "DELETE_COMMIT": {
      const id = state.selectedCommitId
      return id ? deleteCommit(state, id) : state
    }
    case "DELETE_BRANCH": {
      const branch = branchOfSelected(state)
      return branch ? deleteBranch(state, branch) : state
    }
    case "MOVE_COMMIT": {
      const id = state.selectedCommitId
      return id ? moveCommit(state, id, action.direction) : state
    }
    case "MOVE_BRANCH": {
      const b = branchOfSelected(state)
      return b ? moveBranch(state, { name: b, direction: action.direction }) : state
    }
    case "RENAME_BRANCH": {
      const old = branchOfSelected(state)
      return old ? renameBranch(state, { oldName: old, newName: action.newName }) : state
    }
    case "SET_BRANCH_COLOR":
      return setBranchColor(state, { name: action.name, color: action.color })
    case "TOGGLE_ORIENTATION":
      return toggleOrientation(state)
    case "SET_TITLE":
      return setTitle(state, action.title)
    case "NEW_GRAPH":
      return newGraph()
    case "SELECT_COMMIT":
      return selectCommit(state, action.commitId)
    case "DESELECT_COMMIT":
      return deselectCommit(state)
    default:
      return state
  }
}

export interface HistoryState {
  past: GraphModel[]
  present: GraphModel
  future: GraphModel[]
}

const VIEW_ACTIONS = new Set(["SELECT_COMMIT", "DESELECT_COMMIT"])

export function createInitialHistory(seed?: GraphModel): HistoryState {
  return { past: [], present: seed ?? createInitialModel(), future: [] }
}

export function historyReducer(state: HistoryState, action: GitAction): HistoryState {
  if (action.type === "UNDO") {
    if (state.past.length === 0) return state
    const previous = state.past[state.past.length - 1]
    return { past: state.past.slice(0, -1), present: previous, future: [state.present, ...state.future] }
  }
  if (action.type === "REDO") {
    if (state.future.length === 0) return state
    const next = state.future[0]
    return { past: [...state.past, state.present], present: next, future: state.future.slice(1) }
  }
  const present = gitReducer(state.present, action)
  if (present === state.present) return state
  if (VIEW_ACTIONS.has(action.type)) return { ...state, present }
  return { past: [...state.past, state.present], present, future: [] }
}
