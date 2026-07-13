import { describe, expect, it } from "vitest"
import { createInitialModel } from "@/model/operations"
import { createInitialHistory, gitReducer, historyReducer } from "./reducer"

describe("gitReducer", () => {
  it("CREATE_BRANCH adds a branch + commit", () => {
    const state = gitReducer(createInitialModel(), {
      type: "CREATE_BRANCH",
      input: { branchName: "feature", fromCommitId: "c1", firstCommitMessage: "x" },
    })
    expect(state.branches.map((b) => b.name)).toEqual(["main", "feature"])
  })

  it("SELECT_COMMIT then ADD_COMMIT commits onto the selected commit's branch", () => {
    let state = gitReducer(createInitialModel(), { type: "SELECT_COMMIT", commitId: "c1" })
    state = gitReducer(state, { type: "ADD_COMMIT", message: "second" })
    expect(state.commits[1]).toMatchObject({ branch: "main", subject: "second" })
  })

  it("ADD_COMMIT is a no-op with no selection", () => {
    const model = createInitialModel()
    expect(gitReducer(model, { type: "ADD_COMMIT", message: "x" })).toBe(model)
  })

  it("MERGE_BRANCH merges the selected commit's branch into the target", () => {
    let state = gitReducer(createInitialModel(), {
      type: "CREATE_BRANCH",
      input: { branchName: "feature", fromCommitId: "c1", firstCommitMessage: "x" },
    })
    state = gitReducer(state, { type: "SELECT_COMMIT", commitId: "c2" }) // c2 is on feature
    state = gitReducer(state, { type: "MERGE_BRANCH", targetBranch: "main" })
    expect(state.commits[state.commits.length - 1]).toMatchObject({
      branch: "main",
      kind: "merge",
      mergeFrom: "feature",
    })
  })

  it("EDIT_COMMIT edits the selected commit", () => {
    let state = gitReducer(createInitialModel(), { type: "SELECT_COMMIT", commitId: "c1" })
    state = gitReducer(state, { type: "EDIT_COMMIT", message: "edited" })
    expect(state.commits[0].subject).toBe("edited")
  })

  it("DESELECT_COMMIT clears the selection", () => {
    let state = gitReducer(createInitialModel(), { type: "SELECT_COMMIT", commitId: "c1" })
    state = gitReducer(state, { type: "DESELECT_COMMIT" })
    expect(state.selectedCommitId).toBeUndefined()
  })

  it("DELETE_COMMIT deletes the selected commit", () => {
    let state = gitReducer(createInitialModel(), {
      type: "CREATE_BRANCH",
      input: { branchName: "feature", fromCommitId: "c1", firstCommitMessage: "x" },
    })
    state = gitReducer(state, { type: "SELECT_COMMIT", commitId: "c2" })
    state = gitReducer(state, { type: "DELETE_COMMIT" })
    expect(state.commits.map((c) => c.id)).toEqual(["c1"])
  })

  it("DELETE_COMMIT is a no-op with no selection", () => {
    const model = createInitialModel()
    expect(gitReducer(model, { type: "DELETE_COMMIT" })).toBe(model)
  })

  it("DELETE_BRANCH deletes the selected commit's branch", () => {
    let state = gitReducer(createInitialModel(), {
      type: "CREATE_BRANCH",
      input: { branchName: "feature", fromCommitId: "c1", firstCommitMessage: "x" },
    })
    state = gitReducer(state, { type: "SELECT_COMMIT", commitId: "c2" })
    state = gitReducer(state, { type: "DELETE_BRANCH" })
    expect(state.branches.map((b) => b.name)).toEqual(["main"])
  })

  it("MOVE_COMMIT moves the selected commit", () => {
    let state = gitReducer(createInitialModel(), { type: "ADD_COMMIT", message: "should be no-op" })
    // select main's tip, add another commit so there are two same-branch commits to swap
    state = gitReducer(state, { type: "SELECT_COMMIT", commitId: "c1" })
    state = gitReducer(state, { type: "ADD_COMMIT", message: "second" })
    state = gitReducer(state, { type: "SELECT_COMMIT", commitId: "c2" })
    state = gitReducer(state, { type: "MOVE_COMMIT", direction: "up" })
    expect(state.commits.map((c) => c.id)).toEqual(["c2", "c1"])
  })

  it("MOVE_COMMIT is a no-op with no selection", () => {
    const model = createInitialModel()
    expect(gitReducer(model, { type: "MOVE_COMMIT", direction: "up" })).toBe(model)
  })

  it("RENAME_BRANCH renames the selected commit's branch", () => {
    let state = gitReducer(createInitialModel(), { type: "SELECT_COMMIT", commitId: "c1" })
    state = gitReducer(state, { type: "RENAME_BRANCH", newName: "trunk" })
    expect(state.branches.map((b) => b.name)).toEqual(["trunk"])
    expect(state.commits[0].branch).toBe("trunk")
  })

  it("RENAME_BRANCH is a no-op with no selection", () => {
    const model = createInitialModel()
    expect(gitReducer(model, { type: "RENAME_BRANCH", newName: "trunk" })).toBe(model)
  })

  it("TOGGLE_ORIENTATION flips orientation", () => {
    const state = gitReducer(createInitialModel(), { type: "TOGGLE_ORIENTATION" })
    expect(state.orientation).toBe("horizontal")
  })

  it("SET_TITLE sets the title", () => {
    const state = gitReducer(createInitialModel(), { type: "SET_TITLE", title: "My Graph" })
    expect(state.title).toBe("My Graph")
  })

  it("NEW_GRAPH resets to a fresh initial model", () => {
    let state = gitReducer(createInitialModel(), {
      type: "CREATE_BRANCH",
      input: { branchName: "feature", fromCommitId: "c1", firstCommitMessage: "x" },
    })
    state = gitReducer(state, { type: "NEW_GRAPH" })
    expect(state).toEqual(createInitialModel())
  })

  it("MOVE_BRANCH reorders the selected commit's branch", () => {
    let state = gitReducer(createInitialModel(), {
      type: "CREATE_BRANCH",
      input: { branchName: "feature", fromCommitId: "c1", firstCommitMessage: "x" },
    })
    state = gitReducer(state, { type: "SELECT_COMMIT", commitId: "c2" }) // c2 is on feature
    state = gitReducer(state, { type: "MOVE_BRANCH", direction: "left" })
    expect(state.branches.map((b) => b.name)).toEqual(["feature", "main"])
  })

  it("MOVE_BRANCH is a no-op with no selection", () => {
    const model = createInitialModel()
    expect(gitReducer(model, { type: "MOVE_BRANCH", direction: "left" })).toBe(model)
  })
})

describe("historyReducer — SET_BRANCH_COLOR", () => {
  it("sets a branch color and records an undoable history entry", () => {
    const initial = createInitialHistory()
    const set = historyReducer(initial, { type: "SET_BRANCH_COLOR", name: "main", color: "#ff0000" })
    expect(set.present.branches.find((b) => b.name === "main")?.color).toBe("#ff0000")
    expect(set.past.length).toBe(1)
  })

  it("clears a branch color when color is undefined", () => {
    const initial = createInitialHistory()
    const set = historyReducer(initial, { type: "SET_BRANCH_COLOR", name: "main", color: "#ff0000" })
    const cleared = historyReducer(set, { type: "SET_BRANCH_COLOR", name: "main", color: undefined })
    expect(cleared.present.branches.find((b) => b.name === "main")).not.toHaveProperty("color")
  })
})
