import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from "react"
import type { GraphModel } from "@/model/types"
import type { GitAction } from "./actions"
import { createInitialHistory, historyReducer } from "./reducer"

interface GitContextValue {
  model: GraphModel
  dispatch: Dispatch<GitAction>
  canUndo: boolean
  canRedo: boolean
}

const GitContext = createContext<GitContextValue | null>(null)

export function GitProvider({
  children,
  initialModel,
}: {
  children: ReactNode
  initialModel?: GraphModel
}) {
  const [state, dispatch] = useReducer(historyReducer, initialModel, createInitialHistory)
  const value: GitContextValue = {
    model: state.present,
    dispatch,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
  }
  return <GitContext.Provider value={value}>{children}</GitContext.Provider>
}

export function useGit(): GitContextValue {
  const ctx = useContext(GitContext)
  if (!ctx) throw new Error("useGit must be used within a GitProvider")
  return ctx
}
