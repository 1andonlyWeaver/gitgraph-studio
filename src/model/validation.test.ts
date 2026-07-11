import { describe, expect, it } from "vitest"
import { createBranch, createInitialModel } from "./operations"
import { validateCreateBranch, validateRenameBranch } from "./validation"

const base = () => createInitialModel() // has only "main"

describe("validateCreateBranch", () => {
  it("returns null when input is valid", () => {
    expect(
      validateCreateBranch(base(), {
        branchName: "feature",
        fromCommitId: "c1",
        firstCommitMessage: "create new branch",
      }),
    ).toBeNull()
  })

  it("requires a branch name", () => {
    const errors = validateCreateBranch(base(), {
      branchName: "  ",
      fromCommitId: "c1",
      firstCommitMessage: "x",
    })
    expect(errors?.branchName).toBe("required")
  })

  it("requires a first commit message", () => {
    const errors = validateCreateBranch(base(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "",
    })
    expect(errors?.firstCommitMessage).toBe("required")
  })

  it("rejects a branch name equal to the base branch", () => {
    const errors = validateCreateBranch(base(), {
      branchName: "main",
      fromCommitId: "c1",
      firstCommitMessage: "x",
    })
    expect(errors?.branchName).toBe("branch name cannot be equal to base branch")
  })

  it("rejects a duplicate branch name (typo fixed: 'already exists')", () => {
    const model = { ...base(), branches: [{ name: "main" }, { name: "feature" }] }
    const errors = validateCreateBranch(model, {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "x",
    })
    expect(errors?.branchName).toBe("a branch with that name already exists")
  })

  it("reports both fields when both are empty", () => {
    const errors = validateCreateBranch(base(), {
      branchName: "",
      fromCommitId: "c1",
      firstCommitMessage: "",
    })
    expect(errors).toEqual({ branchName: "required", firstCommitMessage: "required" })
  })

  it("trims the branch name before the duplicate check (whitespace cannot bypass it)", () => {
    const model = { ...base(), branches: [{ name: "main" }, { name: "feature" }] }
    const errors = validateCreateBranch(model, {
      branchName: "feature ",
      fromCommitId: "c1",
      firstCommitMessage: "x",
    })
    expect(errors?.branchName).toBe("a branch with that name already exists")
  })

  it("derives the base branch from the origin commit, not a fixed 'main'", () => {
    const model = createBranch(base(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "x",
    }) // branches: main (c1), feature (c2)
    // Branching from feature's own commit under the name "feature" collides with base.
    const errors = validateCreateBranch(model, {
      branchName: "feature",
      fromCommitId: "c2",
      firstCommitMessage: "x",
    })
    expect(errors?.branchName).toBe("branch name cannot be equal to base branch")
  })
})

describe("validateRenameBranch", () => {
  const twoBranches = () =>
    createBranch(base(), { branchName: "feature", fromCommitId: "c1", firstCommitMessage: "x" })

  it("returns null for a valid new name", () => {
    expect(validateRenameBranch(base(), "main", "trunk")).toBeNull()
  })

  it("requires a name", () => {
    expect(validateRenameBranch(base(), "main", "   ")).toBe("required")
  })

  it("rejects a duplicate branch name", () => {
    expect(validateRenameBranch(twoBranches(), "main", "feature")).toBe(
      "a branch with that name already exists",
    )
  })

  it("allows the current name unchanged (no-op)", () => {
    expect(validateRenameBranch(twoBranches(), "main", "main")).toBeNull()
  })

  it("trims before checking", () => {
    expect(validateRenameBranch(twoBranches(), "main", "  feature  ")).toBe(
      "a branch with that name already exists",
    )
    expect(validateRenameBranch(twoBranches(), "main", "  main  ")).toBeNull()
  })
})
