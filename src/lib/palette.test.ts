import { describe, expect, it } from "vitest"
import type { BranchNode } from "@/model/types"
import { branchColor, computeBranchColors } from "./palette"

// Canonical tree: main → develop → feature/alpha, and main → feature/beta.
const BRANCHES: BranchNode[] = [
  { name: "main" },
  { name: "develop", from: "main", fromCommit: "c1" },
  { name: "feature/alpha", from: "develop", fromCommit: "c2" },
  { name: "feature/beta", from: "main", fromCommit: "c3" },
]

// Hue of a #rrggbb color (0..360); undefined saturation → 0 for greys.
function hueOf(hex: string): number {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  if (d === 0) return 0
  let h: number
  if (max === r) h = ((g - b) / d) % 6
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return (h * 60 + 360) % 360
}

describe("computeBranchColors", () => {
  it("gives every branch a color", () => {
    const colors = computeBranchColors(BRANCHES)
    for (const b of BRANCHES) expect(colors.get(b.name)).toMatch(/^#[0-9a-f]{6}$/)
  })

  it("shifts a leaf into an analogous neighbour of its parent's hue", () => {
    const colors = computeBranchColors(BRANCHES)
    const develop = hueOf(colors.get("develop")!)
    const alpha = hueOf(colors.get("feature/alpha")!)
    const dAlpha = Math.abs(develop - alpha)
    expect(dAlpha).toBeGreaterThan(12) // noticeably shifted, not a near-copy of the parent
    expect(dAlpha).toBeLessThan(55) // but still in the same analogous family
    const main = hueOf(colors.get("main")!)
    const beta = hueOf(colors.get("feature/beta")!)
    const dBeta = Math.abs(main - beta)
    expect(dBeta).toBeGreaterThan(12)
    expect(dBeta).toBeLessThan(55)
  })

  it("gives a line (develop) a hue distinct from the trunk (main)", () => {
    const colors = computeBranchColors(BRANCHES)
    expect(Math.abs(hueOf(colors.get("develop")!) - hueOf(colors.get("main")!))).toBeGreaterThan(30)
  })

  it("is deterministic", () => {
    expect([...computeBranchColors(BRANCHES)]).toEqual([...computeBranchColors(BRANCHES)])
  })

  it("gives leaf siblings of one parent distinct colors", () => {
    const branches: BranchNode[] = [
      { name: "main" },
      { name: "f1", from: "main", fromCommit: "c1" },
      { name: "f2", from: "main", fromCommit: "c1" },
      { name: "f3", from: "main", fromCommit: "c1" },
    ]
    const colors = computeBranchColors(branches)
    const hexes = [colors.get("f1")!, colors.get("f2")!, colors.get("f3")!]
    expect(new Set(hexes).size).toBe(3) // all three siblings distinct
  })

  it("branchColor resolves a single branch's color", () => {
    expect(branchColor(BRANCHES, "develop")).toBe(computeBranchColors(BRANCHES).get("develop"))
  })

  it("lets an explicit branch color override the computed lineage color", () => {
    const overridden: BranchNode[] = BRANCHES.map((b) =>
      b.name === "develop" ? { ...b, color: "#ff0000" } : b,
    )
    const colors = computeBranchColors(overridden)
    expect(colors.get("develop")).toBe("#ff0000")
  })

  it("an override does not change how other branches are computed", () => {
    const overridden: BranchNode[] = BRANCHES.map((b) =>
      b.name === "develop" ? { ...b, color: "#ff0000" } : b,
    )
    const base = computeBranchColors(BRANCHES)
    const withOverride = computeBranchColors(overridden)
    expect(withOverride.get("feature/alpha")).toBe(base.get("feature/alpha"))
    expect(withOverride.get("main")).toBe(base.get("main"))
    expect(withOverride.get("feature/beta")).toBe(base.get("feature/beta"))
  })
})
