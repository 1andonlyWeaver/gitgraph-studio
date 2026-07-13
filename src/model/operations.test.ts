import { describe, expect, it } from "vitest"
import { createInitialModel } from "./operations"
import { createBranch } from "./operations"
import { addCommit } from "./operations"
import { mergeBranch } from "./operations"
import { editCommit } from "./operations"
import { deselectCommit, selectCommit } from "./operations"
import {
  canMove,
  deleteBranch,
  deleteCommit,
  isValidOrder,
  moveBranch,
  moveCommit,
  newGraph,
  renameBranch,
  setBranchColor,
  setTitle,
  toggleOrientation,
} from "./operations"
import type { GraphModel } from "./types"

describe("createInitialModel", () => {
  it("seeds a main branch with one 'first commit message' commit and no selection", () => {
    const model = createInitialModel()
    expect(model.branches).toEqual([{ name: "main" }])
    expect(model.commits).toEqual([
      { id: "c1", branch: "main", subject: "first commit message", kind: "normal" },
    ])
    expect(model.selectedCommitId).toBeUndefined()
    expect(model.orientation).toBe("vertical")
  })

  it("is serializable (round-trips through JSON unchanged)", () => {
    const model = createInitialModel()
    expect(JSON.parse(JSON.stringify(model))).toEqual(model)
  })
})

describe("createBranch", () => {
  it("adds a branch (with its base and origin commit) and its first commit", () => {
    const model = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "start feature",
    })
    expect(model.branches).toEqual([
      { name: "main" },
      { name: "feature", from: "main", fromCommit: "c1" },
    ])
    expect(model.commits).toEqual([
      { id: "c1", branch: "main", subject: "first commit message", kind: "normal" },
      { id: "c2", branch: "feature", subject: "start feature", kind: "normal" },
    ])
  })

  it("does not mutate the input model", () => {
    const before = createInitialModel()
    const snapshot = JSON.parse(JSON.stringify(before))
    createBranch(before, { branchName: "feature", fromCommitId: "c1", firstCommitMessage: "x" })
    expect(before).toEqual(snapshot)
  })

  it("stores the trimmed branch name for a padded, valid new name", () => {
    const model = createBranch(createInitialModel(), {
      branchName: "  hotfix  ",
      fromCommitId: "c1",
      firstCommitMessage: "x",
    })
    const newBranch = model.branches[model.branches.length - 1]
    expect(newBranch.name).toBe("hotfix")
    expect(model.commits[model.commits.length - 1].branch).toBe("hotfix")
  })

  it("is a no-op when the input is invalid (duplicate name)", () => {
    const model = createInitialModel()
    const result = createBranch(model, {
      branchName: "main",
      fromCommitId: "c1",
      firstCommitMessage: "x",
    })
    expect(result).toBe(model)
  })

  it("branches from a specific (older) commit, not just the base branch's tip", () => {
    // main: c1, c2 (tip is c2).
    const twoOnMain = addCommit(createInitialModel(), { branchName: "main", message: "second on main" })
    // Branch "feature" from the OLDER commit c1, not the tip c2.
    const model = createBranch(twoOnMain, {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "start feature",
    })
    const featureBranch = model.branches.find((b) => b.name === "feature")
    expect(featureBranch).toEqual({ name: "feature", from: "main", fromCommit: "c1" })
    expect(model.commits[model.commits.length - 1]).toMatchObject({ branch: "feature" })
  })
})

describe("addCommit", () => {
  it("appends a normal commit to the given branch", () => {
    const model = addCommit(createInitialModel(), { branchName: "main", message: "second" })
    expect(model.commits).toEqual([
      { id: "c1", branch: "main", subject: "first commit message", kind: "normal" },
      { id: "c2", branch: "main", subject: "second", kind: "normal" },
    ])
  })

  it("is a no-op for an empty message", () => {
    const model = createInitialModel()
    expect(addCommit(model, { branchName: "main", message: "" })).toBe(model)
  })

  it("is a no-op for an unknown branch", () => {
    const model = createInitialModel()
    expect(addCommit(model, { branchName: "ghost", message: "x" })).toBe(model)
  })
})

describe("mergeBranch", () => {
  const twoBranches = () =>
    createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "start feature",
    })

  it("appends a merge commit on the target branch recording the origin", () => {
    const model = mergeBranch(twoBranches(), { originBranch: "feature", targetBranch: "main" })
    const last = model.commits[model.commits.length - 1]
    expect(last).toEqual({
      id: "c3",
      branch: "main",
      subject: "Merge branch 'feature'",
      kind: "merge",
      mergeFrom: "feature",
    })
  })

  it("is a no-op when origin equals target", () => {
    const model = twoBranches()
    expect(mergeBranch(model, { originBranch: "main", targetBranch: "main" })).toBe(model)
  })

  it("is a no-op when a branch does not exist", () => {
    const model = twoBranches()
    expect(mergeBranch(model, { originBranch: "feature", targetBranch: "ghost" })).toBe(model)
  })
})

describe("editCommit", () => {
  it("changes the subject of the target commit only", () => {
    const model = editCommit(createInitialModel(), { commitId: "c1", message: "edited" })
    expect(model.commits[0].subject).toBe("edited")
  })

  it("is a no-op for an empty message", () => {
    const model = createInitialModel()
    expect(editCommit(model, { commitId: "c1", message: "" })).toBe(model)
  })

  it("is a no-op for an unknown commit id (returns the same reference)", () => {
    const model = createInitialModel()
    expect(editCommit(model, { commitId: "nope", message: "x" })).toBe(model)
  })

  it("sets tag and body when provided", () => {
    const model = editCommit(createInitialModel(), {
      commitId: "c1",
      message: "edited",
      tag: "v1.0",
      body: "release notes",
    })
    expect(model.commits[0]).toMatchObject({ tag: "v1.0", body: "release notes" })
  })

  it("trims tag and body", () => {
    const model = editCommit(createInitialModel(), {
      commitId: "c1",
      message: "edited",
      tag: "  v1.0  ",
      body: "  notes  ",
    })
    expect(model.commits[0]).toMatchObject({ tag: "v1.0", body: "notes" })
  })

  it("clears tag and body when given empty strings", () => {
    const tagged = editCommit(createInitialModel(), {
      commitId: "c1",
      message: "edited",
      tag: "v1.0",
      body: "notes",
    })
    const cleared = editCommit(tagged, { commitId: "c1", message: "edited again", tag: "", body: "" })
    expect(cleared.commits[0].tag).toBeUndefined()
    expect(cleared.commits[0].body).toBeUndefined()
  })

  it("treats an omitted tag/body the same as empty (clears them) since the input is the full triple", () => {
    const tagged = editCommit(createInitialModel(), {
      commitId: "c1",
      message: "edited",
      tag: "v1.0",
      body: "notes",
    })
    const again = editCommit(tagged, { commitId: "c1", message: "edited again" })
    expect(again.commits[0].tag).toBeUndefined()
    expect(again.commits[0].body).toBeUndefined()
  })
})

describe("selection", () => {
  it("selects an existing commit", () => {
    expect(selectCommit(createInitialModel(), "c1").selectedCommitId).toBe("c1")
  })

  it("ignores selecting a non-existent commit", () => {
    const model = createInitialModel()
    expect(selectCommit(model, "nope")).toBe(model)
  })

  it("deselects", () => {
    const selected = selectCommit(createInitialModel(), "c1")
    expect(deselectCommit(selected).selectedCommitId).toBeUndefined()
  })

  it("deselecting when nothing is selected is a no-op (returns the same reference)", () => {
    const model = createInitialModel()
    expect(deselectCommit(model)).toBe(model)
  })

  it("selecting the already-selected commit is a no-op (returns the same reference)", () => {
    const model = selectCommit(createInitialModel(), "c1")
    expect(selectCommit(model, "c1")).toBe(model)
  })
})

/** main c1; feature (from main) c2; merge feature->main c3. */
function mainFeatureMerged(): GraphModel {
  const branched = createBranch(createInitialModel(), {
    branchName: "feature",
    fromCommitId: "c1",
    firstCommitMessage: "start feature",
  })
  return mergeBranch(branched, { originBranch: "feature", targetBranch: "main" })
}

describe("isValidOrder", () => {
  it("is true for a normally-built model (create branch, add commits, merge)", () => {
    expect(isValidOrder(mainFeatureMerged())).toBe(true)
  })

  it("is false when a branch's first commit precedes its origin commit", () => {
    const model: GraphModel = {
      branches: [{ name: "main" }, { name: "feature", from: "main", fromCommit: "c1" }],
      // feature's first commit appears, but its origin ("c1", on main) never does.
      commits: [{ id: "c2", branch: "feature", subject: "x", kind: "normal" }],
      orientation: "vertical",
    }
    expect(isValidOrder(model)).toBe(false)
  })

  it("is false when a merge precedes its origin branch having a commit", () => {
    const model: GraphModel = {
      branches: [{ name: "main" }, { name: "feature", from: "main" }],
      commits: [
        { id: "c1", branch: "main", subject: "x", kind: "normal" },
        { id: "c2", branch: "main", subject: "merge", kind: "merge", mergeFrom: "feature" },
      ],
      orientation: "vertical",
    }
    expect(isValidOrder(model)).toBe(false)
  })
})

describe("moveCommit / canMove", () => {
  it("swaps two same-branch commits when the result stays valid", () => {
    const model = addCommit(createInitialModel(), { branchName: "main", message: "second" })
    const moved = moveCommit(model, "c2", "up")
    expect(moved.commits.map((c) => c.id)).toEqual(["c2", "c1"])
    expect(canMove(model, "c2", "up")).toBe(true)
  })

  it("refuses to move a branch's first commit above its base (returns the same reference)", () => {
    const model = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "start feature",
    })
    const result = moveCommit(model, "c2", "up")
    expect(result).toBe(model)
    expect(canMove(model, "c2", "up")).toBe(false)
  })

  it("refuses to move the first commit up or the last commit down (out of bounds)", () => {
    const model = createInitialModel()
    expect(moveCommit(model, "c1", "up")).toBe(model)
    expect(moveCommit(model, "c1", "down")).toBe(model)
    expect(canMove(model, "c1", "up")).toBe(false)
    expect(canMove(model, "c1", "down")).toBe(false)
  })

  it("is a no-op for an unknown commit id", () => {
    const model = createInitialModel()
    expect(moveCommit(model, "nope", "up")).toBe(model)
  })

  it("refuses to move a merge commit above its origin branch's commit (returns the same reference)", () => {
    // main c1; feature (from main) c2; merge feature->main c3 -> [c1, c2, c3].
    const model = mainFeatureMerged()
    // Swapping c3 up over c2 would put the merge before feature has any commit.
    const result = moveCommit(model, "c3", "up")
    expect(result).toBe(model)
    expect(canMove(model, "c3", "up")).toBe(false)
  })
})

describe("deleteCommit", () => {
  it("deletes a tip commit with no cascade", () => {
    const model = addCommit(createInitialModel(), { branchName: "main", message: "second" })
    const after = deleteCommit(model, "c2")
    expect(after.commits.map((c) => c.id)).toEqual(["c1"])
    expect(after.branches.map((b) => b.name)).toEqual(["main"])
  })

  it("cascades to dependents and prunes empty branches", () => {
    const model = mainFeatureMerged()
    // delete c2 (feature's only commit) -> feature empties -> merge c3 (mergeFrom feature) invalid -> removed; feature branch pruned
    const after = deleteCommit(model, "c2")
    expect(after.commits.map((c) => c.id)).toEqual(["c1"])
    expect(after.branches.map((b) => b.name)).toEqual(["main"])
  })

  it("deletes down to an empty graph", () => {
    const model = createInitialModel()
    const after = deleteCommit(model, "c1")
    expect(after.commits).toEqual([])
    expect(after.branches).toEqual([])
    expect(after.selectedCommitId).toBeUndefined()
  })

  it("clears selection when the selected commit is deleted", () => {
    const model = selectCommit(
      addCommit(createInitialModel(), { branchName: "main", message: "second" }),
      "c2",
    )
    expect(deleteCommit(model, "c2").selectedCommitId).toBeUndefined()
  })

  it("keeps selection when a different commit is deleted", () => {
    const model = selectCommit(
      addCommit(createInitialModel(), { branchName: "main", message: "second" }),
      "c1",
    )
    expect(deleteCommit(model, "c2").selectedCommitId).toBe("c1")
  })

  it("is a no-op for an unknown commit id (returns the same reference)", () => {
    const model = createInitialModel()
    expect(deleteCommit(model, "nope")).toBe(model)
  })

  it("does not reuse a commit id after a mid-list delete (regression: length-based ids collide)", () => {
    // main c1, c2, c3
    let m = addCommit(createInitialModel(), { branchName: "main", message: "b" })
    m = addCommit(m, { branchName: "main", message: "c" })
    expect(m.commits.map((c) => c.id)).toEqual(["c1", "c2", "c3"])
    // delete the middle commit -> [c1, c3] (length 2)
    m = deleteCommit(m, "c2")
    // a subsequent add must be c4, not c3 (which still exists)
    m = addCommit(m, { branchName: "main", message: "d" })
    const ids = m.commits.map((c) => c.id)
    expect(m.commits.find((c) => c.subject === "d")?.id).toBe("c4")
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe("deleteBranch", () => {
  it("removes the branch's commits and the branch itself, cascading to the merge that referenced it", () => {
    const model = mainFeatureMerged()
    const after = deleteBranch(model, "feature")
    expect(after.commits.map((c) => c.id)).toEqual(["c1"])
    expect(after.branches.map((b) => b.name)).toEqual(["main"])
  })

  it("deleting a base branch cascades to remove dependent branches (deleting main is allowed)", () => {
    const model = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "start feature",
    })
    const after = deleteBranch(model, "main")
    expect(after.commits).toEqual([])
    expect(after.branches).toEqual([])
  })

  it("is a no-op for an unknown branch name", () => {
    const model = createInitialModel()
    expect(deleteBranch(model, "ghost")).toBe(model)
  })

  it("cascades away a branch whose fromCommit (a mid-list commit) was deleted, even though its base branch survives", () => {
    // main: c1, c2 (tip). feature (from main's c1, a mid-commit, not the tip) -> c3.
    const twoOnMain = addCommit(createInitialModel(), { branchName: "main", message: "second on main" })
    const model = createBranch(twoOnMain, {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "start feature",
    })
    expect(model.commits.map((c) => c.id)).toEqual(["c1", "c2", "c3"])
    // Delete c1: main survives via c2, but feature's origin commit is gone -> feature cascades away.
    const after = deleteCommit(model, "c1")
    expect(after.commits.map((c) => c.id)).toEqual(["c2"])
    expect(after.branches.map((b) => b.name)).toEqual(["main"])
  })
})

describe("renameBranch", () => {
  /** main c1; feature (from main) c2; hotfix (from feature) c3; merge feature->main c4. */
  function withChildAndMerge(): GraphModel {
    const withFeature = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "start feature",
    })
    const withHotfix = createBranch(withFeature, {
      branchName: "hotfix",
      fromCommitId: "c2", // feature's first commit
      firstCommitMessage: "start hotfix",
    })
    return mergeBranch(withHotfix, { originBranch: "feature", targetBranch: "main" })
  }

  it("renames the branch entry, child branches' `from`, merge commits' `mergeFrom`, and every commit's `branch`", () => {
    const model = withChildAndMerge()
    const renamed = renameBranch(model, { oldName: "feature", newName: "develop" })

    expect(renamed.branches).toEqual([
      { name: "main" },
      { name: "develop", from: "main", fromCommit: "c1" },
      { name: "hotfix", from: "develop", fromCommit: "c2" },
    ])
    expect(renamed.commits.map((c) => c.branch)).toEqual(["main", "develop", "hotfix", "main"])
    const merge = renamed.commits[renamed.commits.length - 1]
    expect(merge).toMatchObject({ kind: "merge", mergeFrom: "develop" })
  })

  it("renaming main works", () => {
    const model = withChildAndMerge()
    const renamed = renameBranch(model, { oldName: "main", newName: "trunk" })
    expect(renamed.branches).toEqual([
      { name: "trunk" },
      { name: "feature", from: "trunk", fromCommit: "c1" },
      { name: "hotfix", from: "feature", fromCommit: "c2" },
    ])
    expect(renamed.commits[0].branch).toBe("trunk")
    expect(renamed.commits[renamed.commits.length - 1].branch).toBe("trunk")
  })

  it("trims the new name", () => {
    const model = createInitialModel()
    const renamed = renameBranch(model, { oldName: "main", newName: "  trunk  " })
    expect(renamed.branches).toEqual([{ name: "trunk" }])
  })

  it("is a no-op on collision (returns the same reference)", () => {
    const model = withChildAndMerge()
    expect(renameBranch(model, { oldName: "feature", newName: "hotfix" })).toBe(model)
  })

  it("is a no-op when new name equals old name (returns the same reference)", () => {
    const model = withChildAndMerge()
    expect(renameBranch(model, { oldName: "feature", newName: "feature" })).toBe(model)
  })

  it("is a no-op for an unknown branch (returns the same reference)", () => {
    const model = createInitialModel()
    expect(renameBranch(model, { oldName: "ghost", newName: "trunk" })).toBe(model)
  })

  it("is a no-op for an empty/whitespace new name (returns the same reference)", () => {
    const model = createInitialModel()
    expect(renameBranch(model, { oldName: "main", newName: "   " })).toBe(model)
  })

  it("does not mutate the input model", () => {
    const before = withChildAndMerge()
    const snapshot = JSON.parse(JSON.stringify(before))
    renameBranch(before, { oldName: "feature", newName: "develop" })
    expect(before).toEqual(snapshot)
  })
})

describe("toggleOrientation", () => {
  it("flips vertical to horizontal and back", () => {
    const model = createInitialModel()
    const horizontal = toggleOrientation(model)
    expect(horizontal.orientation).toBe("horizontal")
    expect(toggleOrientation(horizontal).orientation).toBe("vertical")
  })
})

describe("setTitle", () => {
  it("sets a trimmed title", () => {
    expect(setTitle(createInitialModel(), "  My Graph  ").title).toBe("My Graph")
  })

  it("clears the title for an empty/whitespace string", () => {
    const titled = setTitle(createInitialModel(), "My Graph")
    expect(setTitle(titled, "   ").title).toBeUndefined()
  })

  it("returns the same reference when the title is unchanged (no history churn)", () => {
    const titled = setTitle(createInitialModel(), "My Graph")
    expect(setTitle(titled, "My Graph")).toBe(titled)
    const untitled = createInitialModel()
    expect(setTitle(untitled, "  ")).toBe(untitled)
  })
})

describe("newGraph", () => {
  it("returns a fresh seeded model", () => {
    expect(newGraph()).toEqual(createInitialModel())
  })
})

describe("moveBranch", () => {
  const threeBranches = () => {
    const withFeature = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "start feature",
    })
    return createBranch(withFeature, {
      branchName: "hotfix",
      fromCommitId: "c1",
      firstCommitMessage: "start hotfix",
    })
  }

  it("swaps a branch with its left neighbor when moved left", () => {
    const model = threeBranches()
    const moved = moveBranch(model, { name: "hotfix", direction: "left" })
    expect(moved.branches.map((b) => b.name)).toEqual(["main", "hotfix", "feature"])
  })

  it("swaps a branch with its right neighbor when moved right", () => {
    const model = threeBranches()
    const moved = moveBranch(model, { name: "main", direction: "right" })
    expect(moved.branches.map((b) => b.name)).toEqual(["feature", "main", "hotfix"])
  })

  it("does not touch commits or other model fields", () => {
    const model = threeBranches()
    const moved = moveBranch(model, { name: "hotfix", direction: "left" })
    expect(moved.commits).toBe(model.commits)
  })

  it("is a no-op at the left bound (returns the same reference)", () => {
    const model = threeBranches()
    expect(moveBranch(model, { name: "main", direction: "left" })).toBe(model)
  })

  it("is a no-op at the right bound (returns the same reference)", () => {
    const model = threeBranches()
    expect(moveBranch(model, { name: "hotfix", direction: "right" })).toBe(model)
  })

  it("is a no-op for an unknown branch name (returns the same reference)", () => {
    const model = threeBranches()
    expect(moveBranch(model, { name: "ghost", direction: "left" })).toBe(model)
  })

  it("does not mutate the input model", () => {
    const before = threeBranches()
    const snapshot = JSON.parse(JSON.stringify(before))
    moveBranch(before, { name: "hotfix", direction: "left" })
    expect(before).toEqual(snapshot)
  })
})

describe("setBranchColor", () => {
  const model = createBranch(createInitialModel(), {
    branchName: "feature",
    fromCommitId: "c1",
    firstCommitMessage: "x",
  })

  it("sets a branch color override", () => {
    const next = setBranchColor(model, { name: "feature", color: "#ff0000" })
    expect(next.branches.find((b) => b.name === "feature")?.color).toBe("#ff0000")
  })

  it("clears the override when color is undefined (removes the key)", () => {
    const withColor = setBranchColor(model, { name: "feature", color: "#ff0000" })
    const cleared = setBranchColor(withColor, { name: "feature", color: undefined })
    expect(cleared.branches.find((b) => b.name === "feature")).not.toHaveProperty("color")
  })

  it("is a no-op (same reference) for a missing branch", () => {
    expect(setBranchColor(model, { name: "nope", color: "#fff" })).toBe(model)
  })

  it("normalizes a non-canonical color to #rrggbb", () => {
    const next = setBranchColor(model, { name: "feature", color: "rgb(255, 0, 0)" })
    expect(next.branches.find((b) => b.name === "feature")?.color).toBe("#ff0000")
  })

  it("ignores an invalid color (no-op)", () => {
    expect(setBranchColor(model, { name: "feature", color: "banana" })).toBe(model)
  })

  it("is a no-op (same reference) when the color is unchanged", () => {
    const withColor = setBranchColor(model, { name: "feature", color: "#ff0000" })
    expect(setBranchColor(withColor, { name: "feature", color: "#ff0000" })).toBe(withColor)
  })
})
