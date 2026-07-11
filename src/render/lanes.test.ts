import { describe, expect, it } from "vitest"
import { packLanes } from "./lanes"

type B = { name: string; from?: string }

describe("packLanes", () => {
  it("keeps the root (main) in lane 0", () => {
    const branches: B[] = [{ name: "main" }, { name: "feature", from: "main" }]
    const start = new Map([["main", 0], ["feature", 1]])
    const end = new Map([["main", 5], ["feature", 5]])
    expect(packLanes(branches, start, end).get("main")).toBe(0)
  })

  it("gives overlapping branches distinct lanes (and off the reserved root lane)", () => {
    const branches: B[] = [{ name: "main" }, { name: "a", from: "main" }, { name: "b", from: "main" }]
    const start = new Map([["main", 0], ["a", 1], ["b", 2]])
    const end = new Map([["main", 9], ["a", 6], ["b", 7]]) // a and b overlap in rows
    const lanes = packLanes(branches, start, end)
    expect(lanes.get("a")).not.toBe(lanes.get("b"))
    expect(lanes.get("a")).not.toBe(0)
    expect(lanes.get("b")).not.toBe(0)
  })

  it("reuses a lane for a branch that starts after an earlier one ended", () => {
    const branches: B[] = [{ name: "main" }, { name: "early", from: "main" }, { name: "late", from: "main" }]
    const start = new Map([["main", 0], ["early", 1], ["late", 6]])
    const end = new Map([["main", 9], ["early", 3], ["late", 8]]) // early ends at 3, late starts at 6
    expect(packLanes(branches, start, end).get("early")).toBe(
      packLanes(branches, start, end).get("late"),
    )
  })

  it("uses fewer lanes than branches when lanes are reused", () => {
    const branches: B[] = [{ name: "main" }, { name: "early", from: "main" }, { name: "late", from: "main" }]
    const start = new Map([["main", 0], ["early", 1], ["late", 6]])
    const end = new Map([["main", 9], ["early", 3], ["late", 8]])
    const lanes = packLanes(branches, start, end)
    expect(new Set(lanes.values()).size).toBeLessThan(branches.length)
  })

  it("pins the root to lane 0 even when it appears later in the array", () => {
    // "feature" is listed before "main"; main is still the root (no `from`) → lane 0.
    const branches: B[] = [{ name: "feature", from: "main" }, { name: "main" }]
    const start = new Map([["main", 0], ["feature", 1]])
    const end = new Map([["main", 9], ["feature", 5]])
    const lanes = packLanes(branches, start, end)
    expect(lanes.get("main")).toBe(0)
    expect(lanes.get("feature")).not.toBe(0)
  })

  it("does not share a lane when one branch ends exactly where another starts", () => {
    const branches: B[] = [{ name: "main" }, { name: "a", from: "main" }, { name: "b", from: "main" }]
    const start = new Map([["main", 0], ["a", 1], ["b", 3]])
    const end = new Map([["main", 9], ["a", 3], ["b", 8]]) // a ends at 3, b starts at 3 → row 3 is shared
    const lanes = packLanes(branches, start, end)
    expect(lanes.get("a")).not.toBe(lanes.get("b"))
  })

  it("reuses a lane for non-overlapping branches regardless of array order", () => {
    // "earlyInArray" is listed first but starts LATER (row 6); "lateInArray" starts at row 1.
    // They don't overlap, so they must share a lane no matter the processing order.
    const branches: B[] = [
      { name: "main" },
      { name: "earlyInArray", from: "main" },
      { name: "lateInArray", from: "main" },
    ]
    const start = new Map([["main", 0], ["earlyInArray", 6], ["lateInArray", 1]])
    const end = new Map([["main", 9], ["earlyInArray", 8], ["lateInArray", 3]])
    const lanes = packLanes(branches, start, end)
    expect(lanes.get("earlyInArray")).toBe(lanes.get("lateInArray"))
  })

  it("orders overlapping branches by array position (move-branch priority)", () => {
    const start = new Map([["main", 0], ["a", 1], ["b", 2]])
    const end = new Map([["main", 9], ["a", 9], ["b", 9]]) // a and b both overlap each other
    const first = packLanes(
      [{ name: "main" }, { name: "a", from: "main" }, { name: "b", from: "main" }],
      start,
      end,
    )
    const second = packLanes(
      [{ name: "main" }, { name: "b", from: "main" }, { name: "a", from: "main" }],
      start,
      end,
    )
    // Swapping the array order swaps a's and b's lanes.
    expect(first.get("a")).toBe(second.get("b"))
    expect(first.get("b")).toBe(second.get("a"))
  })
})
