import { describe, expect, it } from "vitest"
import { addCommit, createBranch, createInitialModel, editCommit, mergeBranch } from "./operations"
import { analyzeGraph } from "./analysis"
import type { WarningType } from "./analysis"

const types = (m: Parameters<typeof analyzeGraph>[0]) => analyzeGraph(m).map((w) => w.type)
const has = (m: Parameters<typeof analyzeGraph>[0], t: WarningType) => types(m).includes(t)

describe("analyzeGraph", () => {
  it("flags a divergent merge as a potential conflict", () => {
    let m = createBranch(createInitialModel(), {
      branchName: "develop",
      fromCommitId: "c1",
      firstCommitMessage: "s",
    })
    m = addCommit(m, { branchName: "main", message: "hotfix" }) // c3 — target advanced
    m = addCommit(m, { branchName: "develop", message: "work" }) // c4
    m = mergeBranch(m, { originBranch: "develop", targetBranch: "main" }) // c5
    expect(has(m, "potential-conflict")).toBe(true)
    expect(has(m, "stale-merge")).toBe(false)
  })

  it("escalates a far-diverged merge to stale-merge", () => {
    let m = createBranch(createInitialModel(), {
      branchName: "develop",
      fromCommitId: "c1",
      firstCommitMessage: "s",
    })
    for (const x of ["a", "b", "c", "d", "e"]) m = addCommit(m, { branchName: "main", message: x })
    m = mergeBranch(m, { originBranch: "develop", targetBranch: "main" })
    expect(has(m, "stale-merge")).toBe(true)
    expect(has(m, "potential-conflict")).toBe(false)
  })

  it("does not flag a clean fast-forward merge", () => {
    let m = createBranch(createInitialModel(), {
      branchName: "develop",
      fromCommitId: "c1",
      firstCommitMessage: "s",
    })
    m = addCommit(m, { branchName: "develop", message: "work" }) // only develop advances
    m = mergeBranch(m, { originBranch: "develop", targetBranch: "main" })
    expect(has(m, "potential-conflict")).toBe(false)
    expect(has(m, "stale-merge")).toBe(false)
  })

  it("flags a redundant re-merge", () => {
    let m = createBranch(createInitialModel(), {
      branchName: "develop",
      fromCommitId: "c1",
      firstCommitMessage: "s",
    })
    m = mergeBranch(m, { originBranch: "develop", targetBranch: "main" }) // c3
    m = mergeBranch(m, { originBranch: "develop", targetBranch: "main" }) // c4 — nothing new
    expect(analyzeGraph(m).some((w) => w.type === "redundant-merge" && w.commitId === "c4")).toBe(true)
  })

  it("flags criss-cross merges", () => {
    let m = createBranch(createInitialModel(), {
      branchName: "develop",
      fromCommitId: "c1",
      firstCommitMessage: "s",
    })
    m = mergeBranch(m, { originBranch: "develop", targetBranch: "main" }) // c3
    m = mergeBranch(m, { originBranch: "main", targetBranch: "develop" }) // c4
    expect(analyzeGraph(m).filter((w) => w.type === "criss-cross").length).toBeGreaterThanOrEqual(2)
  })

  it("flags a merge that spans many lanes as tangled", () => {
    let m = createInitialModel()
    m = createBranch(m, { branchName: "b1", fromCommitId: "c1", firstCommitMessage: "x" })
    m = createBranch(m, { branchName: "b2", fromCommitId: "c1", firstCommitMessage: "x" })
    m = createBranch(m, { branchName: "b3", fromCommitId: "c1", firstCommitMessage: "x" }) // lane 3
    m = mergeBranch(m, { originBranch: "b3", targetBranch: "main" }) // span |3-0| = 3
    expect(has(m, "tangled-merge")).toBe(true)
  })

  it("flags a branch merged into multiple targets", () => {
    let m = createBranch(createInitialModel(), {
      branchName: "develop",
      fromCommitId: "c1",
      firstCommitMessage: "s",
    })
    m = createBranch(m, { branchName: "b2", fromCommitId: "c1", firstCommitMessage: "s" })
    m = mergeBranch(m, { originBranch: "develop", targetBranch: "main" })
    m = mergeBranch(m, { originBranch: "develop", targetBranch: "b2" })
    expect(analyzeGraph(m).filter((w) => w.type === "multi-target-merge").length).toBeGreaterThanOrEqual(2)
  })

  it("flags an unmerged leaf branch", () => {
    const m = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "s",
    })
    expect(analyzeGraph(m).some((w) => w.type === "unmerged-branch" && w.branch === "feature")).toBe(true)
  })

  it("escalates a diverged unmerged branch to drift (suppressing plain unmerged)", () => {
    let m = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "s",
    })
    m = addCommit(m, { branchName: "feature", message: "w" }) // own = 2
    for (const x of ["a", "b", "c"]) m = addCommit(m, { branchName: "main", message: x }) // parent +3
    expect(analyzeGraph(m).some((w) => w.type === "branch-drift" && w.branch === "feature")).toBe(true)
    expect(has(m, "unmerged-branch")).toBe(false)
  })

  it("flags duplicate tags", () => {
    let m = createBranch(createInitialModel(), {
      branchName: "develop",
      fromCommitId: "c1",
      firstCommitMessage: "s",
    })
    m = editCommit(m, { commitId: "c1", message: "first commit message", tag: "v1.0" })
    m = editCommit(m, { commitId: "c2", message: "s", tag: "v1.0" })
    expect(analyzeGraph(m).filter((w) => w.type === "duplicate-tag").length).toBe(2)
  })

  it("keeps a just-below-stale merge as potential-conflict, not stale", () => {
    let m = createBranch(createInitialModel(), {
      branchName: "develop",
      fromCommitId: "c1",
      firstCommitMessage: "s",
    })
    for (const x of ["a", "b", "c", "d"]) m = addCommit(m, { branchName: "main", message: x }) // delta = 4 = staleThreshold - 1
    m = mergeBranch(m, { originBranch: "develop", targetBranch: "main" })
    expect(has(m, "potential-conflict")).toBe(true)
    expect(has(m, "stale-merge")).toBe(false)
  })

  it("does not flag a merge spanning fewer lanes than the tangled threshold", () => {
    let m = createInitialModel()
    m = createBranch(m, { branchName: "b1", fromCommitId: "c1", firstCommitMessage: "x" })
    m = createBranch(m, { branchName: "b2", fromCommitId: "c1", firstCommitMessage: "x" }) // lane 2
    m = mergeBranch(m, { originBranch: "b2", targetBranch: "main" }) // span |2-0| = 2 < 3
    expect(has(m, "tangled-merge")).toBe(false)
  })

  it("keeps an unmerged branch as unmerged (not drift) when the parent has barely advanced", () => {
    let m = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "s",
    })
    m = addCommit(m, { branchName: "feature", message: "w" }) // own = 2
    for (const x of ["a", "b"]) m = addCommit(m, { branchName: "main", message: x }) // parent +2 < driftThreshold(3)
    expect(has(m, "unmerged-branch")).toBe(true)
    expect(has(m, "branch-drift")).toBe(false)
  })
})
