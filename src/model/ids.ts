import type { GraphModel } from "./types"

/**
 * Next commit id: one greater than the highest existing `c<n>` id (0 when empty),
 * so ids stay unique even after commits are deleted.
 */
export function nextCommitId(model: GraphModel): string {
  const maxN = model.commits.reduce((max, c) => {
    const n = Number(c.id.slice(1))
    return Number.isFinite(n) && n > max ? n : max
  }, 0)
  return `c${maxN + 1}`
}
