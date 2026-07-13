import { pruneToValid } from "./operations"
import type { GraphModel } from "./types"

/**
 * View-only branch filter: drop hidden branches and their commits, then prune the
 * remainder to a causally valid subset. Because a fork child's `fromCommit` and a
 * merge's origin both become unavailable once a branch's commits are gone, pruning
 * removes those dependents too — so hiding a branch cascades to everything
 * downstream of it. Returns the same reference when nothing is hidden.
 */
export function applyBranchVisibility(model: GraphModel, hidden: Set<string>): GraphModel {
  if (hidden.size === 0) return model
  const kept = model.commits.filter((c) => !hidden.has(c.branch))
  return pruneToValid(model, kept)
}
