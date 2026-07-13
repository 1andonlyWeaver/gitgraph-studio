import { describe, expect, it } from "vitest"
import type { GraphModel } from "@/model/types"
import { createInitialHistory, historyReducer } from "./reducer"

describe("historyReducer", () => {
  it("an edit pushes the prior present onto past", () => {
    const initial = createInitialHistory()
    const state = historyReducer(initial, {
      type: "CREATE_BRANCH",
      input: { branchName: "feature", fromCommitId: "c1", firstCommitMessage: "x" },
    })
    expect(state.past).toEqual([initial.present])
    expect(state.present.branches.map((b) => b.name)).toEqual(["main", "feature"])
    expect(state.future).toEqual([])
  })

  it("UNDO restores the exact prior present and moves current present to future", () => {
    const initial = createInitialHistory()
    const afterEdit = historyReducer(initial, {
      type: "CREATE_BRANCH",
      input: { branchName: "feature", fromCommitId: "c1", firstCommitMessage: "x" },
    })
    const afterUndo = historyReducer(afterEdit, { type: "UNDO" })
    expect(afterUndo.present).toEqual(initial.present)
    expect(afterUndo.past).toEqual([])
    expect(afterUndo.future).toEqual([afterEdit.present])
  })

  it("REDO reverses an UNDO", () => {
    const initial = createInitialHistory()
    const afterEdit = historyReducer(initial, {
      type: "CREATE_BRANCH",
      input: { branchName: "feature", fromCommitId: "c1", firstCommitMessage: "x" },
    })
    const afterUndo = historyReducer(afterEdit, { type: "UNDO" })
    const afterRedo = historyReducer(afterUndo, { type: "REDO" })
    expect(afterRedo).toEqual(afterEdit)
  })

  it("a no-op action adds no history entry", () => {
    const initial = createInitialHistory()
    // ADD_COMMIT with no selection is a no-op in gitReducer
    const state = historyReducer(initial, { type: "ADD_COMMIT", message: "x" })
    expect(state).toBe(initial)
    expect(state.past).toEqual([])
  })

  it("SELECT_COMMIT updates present but adds no history entry", () => {
    const initial = createInitialHistory()
    const state = historyReducer(initial, { type: "SELECT_COMMIT", commitId: "c1" })
    expect(state.present.selectedCommitId).toBe("c1")
    expect(state.past).toEqual([])
    expect(state.future).toEqual([])
  })

  it("DESELECT_COMMIT updates present but adds no history entry", () => {
    const initial = createInitialHistory()
    const selected = historyReducer(initial, { type: "SELECT_COMMIT", commitId: "c1" })
    const deselected = historyReducer(selected, { type: "DESELECT_COMMIT" })
    expect(deselected.present.selectedCommitId).toBeUndefined()
    expect(deselected.past).toEqual([])
    expect(deselected.future).toEqual([])
  })

  it("UNDO at the start of the stack is a no-op", () => {
    const initial = createInitialHistory()
    const state = historyReducer(initial, { type: "UNDO" })
    expect(state).toBe(initial)
  })

  it("REDO at the end of the stack is a no-op", () => {
    const initial = createInitialHistory()
    const state = historyReducer(initial, { type: "REDO" })
    expect(state).toBe(initial)
  })

  it("a new edit after UNDO clears the future", () => {
    const initial = createInitialHistory()
    const afterEdit1 = historyReducer(initial, {
      type: "CREATE_BRANCH",
      input: { branchName: "feature", fromCommitId: "c1", firstCommitMessage: "x" },
    })
    const afterUndo = historyReducer(afterEdit1, { type: "UNDO" })
    expect(afterUndo.future).toHaveLength(1)
    const afterEdit2 = historyReducer(afterUndo, { type: "SET_TITLE", title: "New Title" })
    expect(afterEdit2.future).toEqual([])
    expect(afterEdit2.past).toEqual([afterUndo.present])
    expect(afterEdit2.present.title).toBe("New Title")
  })
})

describe("createInitialHistory seeding", () => {
  const seed: GraphModel = {
    branches: [{ name: "main" }],
    commits: [{ id: "c1", branch: "main", subject: "seeded", kind: "normal" }],
    selectedCommitId: undefined,
    orientation: "horizontal",
  }

  it("uses the seed as present with empty history", () => {
    const state = createInitialHistory(seed)
    expect(state.present).toEqual(seed)
    expect(state.past).toEqual([])
    expect(state.future).toEqual([])
  })

  it("falls back to the default model without a seed", () => {
    const state = createInitialHistory()
    expect(state.present.branches.map((b) => b.name)).toEqual(["main"])
  })
})
