/**
 * Assign each branch a lane (column index) by first-fit interval packing, so a branch
 * whose row-interval is disjoint from an earlier one can share (reuse) its lane. Branches
 * are placed roots-first, then in array order (the move-branch priority, which decides
 * which lane overlapping branches take). A branch joins the lowest lane holding no
 * interval that overlaps its own — checking every interval in the lane, not just the
 * last, so an ended branch's column is reliably reused. This is greedy first-fit in
 * array order: it always yields a valid, non-overlapping layout, but does not guarantee
 * the theoretical-minimum lane count for complex multi-branch overlap chains.
 * `start`/`end` are the first and last-reserved row per branch (inclusive).
 */
export function packLanes(
  branches: { name: string; from?: string }[],
  start: Map<string, number>,
  end: Map<string, number>,
): Map<string, number> {
  const lane = new Map<string, number>()
  const laneIntervals: [number, number][][] = [] // per lane: the [start, end] intervals it holds
  const roots = branches.filter((b) => !b.from)
  const rest = branches.filter((b) => b.from)
  for (const b of [...roots, ...rest]) {
    const s = start.get(b.name)
    if (s === undefined) continue // a branch with no commits is never rendered
    const e = end.get(b.name) ?? s
    // Fit into the lowest lane whose every interval is disjoint from [s, e]
    // (disjoint = the occupant ends before s, or starts after e).
    let assigned = laneIntervals.findIndex((intervals) =>
      intervals.every(([is, ie]) => e < is || s > ie),
    )
    if (assigned === -1) {
      assigned = laneIntervals.length
      laneIntervals.push([[s, e]])
    } else {
      laneIntervals[assigned].push([s, e])
    }
    lane.set(b.name, assigned)
  }
  return lane
}
