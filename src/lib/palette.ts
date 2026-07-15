import type { BranchNode } from "@/model/types"

/** The original gitgraph-creator 8-color palette, in order. */
export const PALETTE = [
  "#718096",
  "#F6AD55",
  "#48BB78",
  "#ECC94B",
  "#0BC5EA",
  "#9F7AEA",
  "#38B2AC",
  "#ED64A6",
] as const

/** Selected-commit dot highlight (model-driven; replaces the original's DOM mutation). */
export const SELECT_STROKE = "#2563EB"
export const SELECT_STROKE_WIDTH = 4

/** Neutral slate trunk hue (main). */
const SLATE = { h: 215, s: 13, l: 52 }
/** Well-separated anchor hues for "line" branches (those with children). */
const LINE_HUES = [174, 262, 32, 322, 130, 200, 50, 292]

function hslToHex(h: number, s: number, l: number): string {
  const sN = s / 100
  const lN = l / 100
  const a = sN * Math.min(lN, 1 - lN)
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    const c = lN - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(255 * c)
      .toString(16)
      .padStart(2, "0")
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

/** Inverse of `hslToHex` for canonical `#rrggbb`. Returns h in degrees (0–360),
 *  s/l in 0–100. Falls back to SLATE for anything unexpected (overrides are always
 *  canonical). Used so a leaf can derive from its parent's overridden color. */
function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return { ...SLATE }
  const n = parseInt(m[1], 16)
  const r = ((n >> 16) & 255) / 255
  const g = ((n >> 8) & 255) / 255
  const b = (n & 255) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  let h = 0
  let s = 0
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1))
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return { h, s: s * 100, l: l * 100 }
}

/**
 * Color every branch from the `from` tree so color communicates lineage:
 * - the root (main) is a neutral slate trunk;
 * - a "line" (a non-root branch that has children) gets its own distinct anchor hue;
 * - a leaf inherits its parent's hue, set apart by lightness across leaf siblings.
 */
export function computeBranchColors(branches: BranchNode[]): Map<string, string> {
  const branchByName = new Map(branches.map((b) => [b.name, b]))
  const childrenOf = new Map<string, BranchNode[]>()
  const roots: BranchNode[] = []
  for (const b of branches) {
    if (b.from) {
      const arr = childrenOf.get(b.from)
      if (arr) arr.push(b)
      else childrenOf.set(b.from, [b])
    } else {
      roots.push(b)
    }
  }

  const hsl = new Map<string, { h: number; s: number; l: number }>()
  let lineCounter = 0
  let rootCounter = 0
  const queue = [...roots] // BFS so parents are colored before children

  while (queue.length) {
    const b = queue.shift()!
    const kids = childrenOf.get(b.name) ?? []
    const isLine = kids.length > 0

    if (!b.from) {
      hsl.set(
        b.name,
        rootCounter === 0
          ? { ...SLATE }
          : { h: LINE_HUES[lineCounter++ % LINE_HUES.length], s: 58, l: 52 },
      )
      rootCounter++
    } else if (isLine) {
      hsl.set(b.name, { h: LINE_HUES[lineCounter++ % LINE_HUES.length], s: 58, l: 52 })
    } else {
      // Derive from the parent's EFFECTIVE color: its override (if any) wins, so
      // recoloring a parent flows down to its leaf children; otherwise the parent's
      // computed lineage HSL, as before.
      const parentNode = branchByName.get(b.from)
      const parentHsl =
        (parentNode?.color ? hexToHsl(parentNode.color) : hsl.get(b.from)) ?? SLATE
      const leafSiblings = (childrenOf.get(b.from) ?? []).filter(
        (c) => (childrenOf.get(c.name) ?? []).length === 0,
      )
      const idx = Math.max(0, leafSiblings.findIndex((c) => c.name === b.name))
      // Offspring stay in the parent's colour family but shift HUE noticeably (an orange
      // parent yields yellow/red children) rather than only changing lightness. Siblings
      // fan to alternating sides with growing magnitude, so every leaf differs from its
      // parent and from each other; a lone leaf still shifts.
      const HUE_STEP = 26
      const dir = idx % 2 === 0 ? 1 : -1
      const magnitude = HUE_STEP + Math.floor(idx / 2) * 18
      const h = (parentHsl.h + dir * magnitude + 360) % 360
      // Floor the saturation so the hue reads even off the neutral (low-saturation) trunk.
      const s = Math.max(46, Math.round(parentHsl.s * 0.92))
      const l = Math.max(44, Math.min(68, parentHsl.l + 8))
      hsl.set(b.name, { h, s, l })
    }
    for (const k of kids) queue.push(k)
  }

  const out = new Map<string, string>()
  for (const [name, c] of hsl) out.set(name, hslToHex(c.h, c.s, c.l))
  // Orphan/cycle safety: any unreached branch falls back to slate.
  for (const b of branches) if (!out.has(b.name)) out.set(b.name, hslToHex(SLATE.h, SLATE.s, SLATE.l))
  // Per-branch overrides win last: an explicit color replaces the computed lineage
  // color for that branch only, without affecting how any other branch was computed.
  for (const b of branches) if (b.color) out.set(b.name, b.color)
  return out
}

/** Single-branch convenience; recomputes the map, so callers that need many colors
 *  should call `computeBranchColors` once instead. */
export function branchColor(branches: BranchNode[], name: string): string {
  return computeBranchColors(branches).get(name) ?? hslToHex(SLATE.h, SLATE.s, SLATE.l)
}

/** Curated on-theme branch-color presets (a slate neutral + 11 hues), generated at
 *  the app's own saturation/lightness profile so they read as part of the graph
 *  rather than the native picker's bright primaries. */
const PRESET_HSL: [number, number, number][] = [
  [215, 13, 52],
  [0, 58, 52],
  [30, 58, 52],
  [48, 58, 50],
  [130, 50, 44],
  [162, 55, 42],
  [190, 55, 45],
  [210, 58, 52],
  [245, 48, 56],
  [275, 50, 56],
  [300, 45, 52],
  [328, 52, 54],
]
export const BRANCH_COLOR_PRESETS: string[] = PRESET_HSL.map(([h, s, l]) => hslToHex(h, s, l))
