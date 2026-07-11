import { describe, expect, it } from "vitest"
import {
  canMerge,
  canMoveBranch,
  defaultBaseBranch,
  defaultBranchPoint,
  mergeTargets,
  tipCommitId,
} from "./helpers"
import { addCommit, createBranch, createInitialModel, selectCommit } from "./operations"

describe("canMerge", () => {
  it("is false with one branch, true with more", () => {
    expect(canMerge(createInitialModel())).toBe(false)
    const two = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "x",
    })
    expect(canMerge(two)).toBe(true)
  })
})

describe("defaultBaseBranch", () => {
  it("is the last branch when nothing is selected", () => {
    const two = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "x",
    })
    expect(defaultBaseBranch(two)).toBe("feature")
  })

  it("is the selected commit's branch when a commit is selected", () => {
    const two = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "x",
    })
    expect(defaultBaseBranch({ ...two, selectedCommitId: "c1" })).toBe("main")
  })
})

describe("mergeTargets", () => {
  it("excludes the origin branch", () => {
    const two = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "x",
    })
    expect(mergeTargets(two, "feature")).toEqual(["main"])
  })
})

describe("canMoveBranch", () => {
  const two = () =>
    createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "x",
    })

  it("is false moving the leftmost branch left", () => {
    expect(canMoveBranch(two(), "main", "left")).toBe(false)
  })

  it("is true moving the leftmost branch right", () => {
    expect(canMoveBranch(two(), "main", "right")).toBe(true)
  })

  it("is true moving the rightmost branch left", () => {
    expect(canMoveBranch(two(), "feature", "left")).toBe(true)
  })

  it("is false moving the rightmost branch right", () => {
    expect(canMoveBranch(two(), "feature", "right")).toBe(false)
  })

  it("is false for an unknown branch name", () => {
    expect(canMoveBranch(two(), "ghost", "left")).toBe(false)
  })
})

describe("tipCommitId", () => {
  it("is the id of the last commit on the named branch", () => {
    const model = addCommit(createInitialModel(), { branchName: "main", message: "second" })
    expect(tipCommitId(model, "main")).toBe("c2")
  })

  it("is undefined for a branch with no commits", () => {
    expect(tipCommitId(createInitialModel(), "ghost")).toBeUndefined()
  })
})

describe("defaultBranchPoint", () => {
  it("is the selected commit's id when a commit is selected", () => {
    const model = selectCommit(createInitialModel(), "c1")
    expect(defaultBranchPoint(model)).toBe("c1")
  })

  it("falls back to the default base branch's tip when nothing is selected", () => {
    const two = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "x",
    })
    // defaultBaseBranch with no selection is the last branch ("feature"); its tip is c2.
    expect(defaultBranchPoint(two)).toBe("c2")
  })

  it("falls back to the last commit's id if the selected commit id does not resolve", () => {
    const model = { ...createInitialModel(), selectedCommitId: "nope" }
    expect(defaultBranchPoint(model)).toBe("c1")
  })
})
