import { branchExists, branchOfCommit } from "./helpers"
import type { CreateBranchErrors, CreateBranchInput, GraphModel } from "./types"

export function validateCreateBranch(
  model: GraphModel,
  input: CreateBranchInput,
): CreateBranchErrors | null {
  const errors: CreateBranchErrors = {}
  const baseBranch = branchOfCommit(model, input.fromCommitId)

  const branchName = input.branchName.trim()
  if (!branchName) {
    errors.branchName = "required"
  } else if (branchName === baseBranch) {
    errors.branchName = "branch name cannot be equal to base branch"
  } else if (branchExists(model, branchName)) {
    errors.branchName = "a branch with that name already exists"
  }

  if (!input.firstCommitMessage.trim()) {
    errors.firstCommitMessage = "required"
  }

  return Object.keys(errors).length > 0 ? errors : null
}

export function validateRenameBranch(
  model: GraphModel,
  currentName: string,
  newName: string,
): string | null {
  const name = newName.trim()
  if (!name) return "required"
  if (name === currentName) return null // no change is allowed (becomes a no-op)
  if (branchExists(model, name)) return "a branch with that name already exists"
  return null
}
