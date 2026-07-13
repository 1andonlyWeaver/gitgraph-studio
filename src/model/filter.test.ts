import { describe, expect, it } from "vitest"
import { applyBranchVisibility } from "./filter"
import { createBranch, createInitialModel, mergeBranch } from "./operations"

describe("applyBranchVisibility", () => {
  it("returns the same reference when nothing is hidden", () => {
    const m = createInitialModel()
    expect(applyBranchVisibility(m, new Set())).toBe(m)
  })

  it("hides a branch and its commits", () => {
    const m = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "x",
    })
    const v = applyBranchVisibility(m, new Set(["feature"]))
    expect(v.branches.map((b) => b.name)).toEqual(["main"])
    expect(v.commits.every((c) => c.branch !== "feature")).toBe(true)
  })

  it("cascades: hiding a fork parent also hides its child branch", () => {
    let m = createBranch(createInitialModel(), {
      branchName: "develop",
      fromCommitId: "c1",
      firstCommitMessage: "d1",
    })
    const developFirst = m.commits.find((c) => c.branch === "develop")!.id
    m = createBranch(m, {
      branchName: "feature",
      fromCommitId: developFirst,
      firstCommitMessage: "f1",
    })
    const v = applyBranchVisibility(m, new Set(["develop"]))
    expect(v.branches.map((b) => b.name)).toEqual(["main"])
  })

  it("cascades: hiding a merge origin drops the merge commit", () => {
    let m = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "f1",
    })
    m = mergeBranch(m, { originBranch: "feature", targetBranch: "main" })
    expect(m.commits.some((c) => c.kind === "merge")).toBe(true)
    const v = applyBranchVisibility(m, new Set(["feature"]))
    expect(v.commits.some((c) => c.kind === "merge")).toBe(false)
    expect(v.branches.map((b) => b.name)).toEqual(["main"])
  })

  it("preserves a surviving branch's color override", () => {
    let m = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "x",
    })
    m = { ...m, branches: m.branches.map((b) => (b.name === "main" ? { ...b, color: "#abcdef" } : b)) }
    const v = applyBranchVisibility(m, new Set(["feature"]))
    expect(v.branches.find((b) => b.name === "main")?.color).toBe("#abcdef")
  })
})
