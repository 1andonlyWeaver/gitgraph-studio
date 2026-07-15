import { computeBranchColors, SELECT_STROKE, SELECT_STROKE_WIDTH } from "@/lib/palette"
import type { GraphModel } from "@/model/types"
import { packLanes } from "./lanes"

const SVGNS = "http://www.w3.org/2000/svg"

// Layout constants (px).
const LANE = 26 // spacing between branch lanes
const ROW = 52 // spacing between commit rows
const DOT_R = 7
const PAD = 22 // outer padding
const LABEL_GAP = 24 // gap between the last lane and the label column
const FONT = 13.5
const CHAR_W = FONT * 0.6 // Roboto Mono advance width (monospace → exact, so no clipping)
const PILL_PAD = 8
const PILL_H = 22
const GAP = 10 // gap between pill and subject / tag
const LINE_W = 3.5

function svgEl(tag: string, attrs: Record<string, string | number> = {}): SVGElement {
  const node = document.createElementNS(SVGNS, tag) as SVGElement
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v))
  return node
}

const textW = (s: string) => s.length * CHAR_W

export interface SurfaceColors {
  card: string
  muted: string
  mutedForeground: string
  border: string
  foreground: string
}

export interface RenderOptions {
  colors?: SurfaceColors
  background?: string
  interactive?: boolean
  fontFaceCss?: string
  /** Hide the italic body-note label when false (default true). */
  showNotes?: boolean
  /** Hide the tag flag when false (default true; vertical layout only). */
  showTags?: boolean
  /** Precomputed name→color map; when provided, used instead of computing from
   *  model.branches, so a filtered subset keeps colors stable. */
  branchColors?: Map<string, string>
  /** Playback reveal: draw only commits at row index < revealUpTo. Layout (and canvas
   *  size) is still computed from the full model, so positions never shift. The last
   *  revealed commit (row revealUpTo-1) gets the selection ring and a data-current flag.
   *  Undefined draws every commit (normal behavior). */
  revealUpTo?: number
}

/** Live-canvas colors: CSS variables the browser resolves at paint (keeps theme instant). */
export const CSS_VAR_COLORS: SurfaceColors = {
  card: "var(--card)",
  muted: "var(--muted)",
  mutedForeground: "var(--muted-foreground)",
  border: "var(--border)",
  foreground: "var(--foreground)",
}

/**
 * Bespoke "swimlane" renderer: each branch is a lane, each commit a row. A branch
 * diverges from its parent's lane at the row just above its first commit — so a
 * branch always sprouts where it was created, never tracing back to an old commit.
 * Deterministic sizing (Roboto Mono is monospace) means messages never clip.
 */
export function renderModel(
  container: HTMLElement,
  model: GraphModel,
  onSelect: (commitId: string) => void,
  flaggedCommits?: Map<string, "warning" | "info">,
  opts: RenderOptions = {},
): void {
  container.innerHTML = ""
  const colors = opts.colors ?? CSS_VAR_COLORS
  const interactive = opts.interactive ?? true
  const horizontal = model.orientation === "horizontal"
  const rowOf = new Map(model.commits.map((c, i) => [c.id, i]))
  const commitById = new Map(model.commits.map((c) => [c.id, c]))
  const branchColors = opts.branchColors ?? computeBranchColors(model.branches)
  const showNotes = opts.showNotes ?? true
  const showTags = opts.showTags ?? true
  const color = (name: string) => branchColors.get(name) ?? "#718096"

  // First row, lane-end row, and ascending commit rows per branch.
  const firstRow = new Map<string, number>()
  const laneEnd = new Map<string, number>()
  const branchRows = new Map<string, number[]>()
  model.commits.forEach((c, i) => {
    if (!firstRow.has(c.branch)) firstRow.set(c.branch, i)
    laneEnd.set(c.branch, i)
    const rows = branchRows.get(c.branch)
    if (rows) rows.push(i)
    else branchRows.set(c.branch, [i])
  })
  // Extend a parent lane down to a child's fork row so the fork connector has a lane
  // to sprout from. Merges do NOT extend the origin lane (the merge connector below
  // starts from the origin's tip commit instead), so a merged branch shows no tail.
  const bump = (name: string, row: number) =>
    laneEnd.set(name, Math.max(laneEnd.get(name) ?? row, row))
  for (const b of model.branches) {
    if (b.fromCommit && rowOf.has(b.fromCommit) && firstRow.has(b.name)) {
      bump(commitById.get(b.fromCommit)!.branch, firstRow.get(b.name)!)
    }
  }

  const numRows = model.commits.length
  // Playback reveal cutoff: draw rows [0, reveal). Defaults to everything.
  const reveal = opts.revealUpTo ?? numRows
  // The dot to ring: in reveal mode it's the current (last revealed) commit; otherwise
  // the model's selected commit (unchanged behavior).
  const ringId =
    opts.revealUpTo !== undefined ? model.commits[reveal - 1]?.id : model.selectedCommitId
  // Reserved-through row per branch: its drawn lane end, extended to any merge that
  // consumes it (so a reused column stays clear of the outgoing merge diagonal); roots
  // are pinned to the full height so the trunk column is never reused.
  const reserveEnd = new Map(laneEnd)
  for (const c of model.commits) {
    if (c.kind === "merge") {
      const r = rowOf.get(c.id)!
      reserveEnd.set(c.mergeFrom, Math.max(reserveEnd.get(c.mergeFrom) ?? r, r))
    }
  }
  for (const b of model.branches) {
    if (!b.from) reserveEnd.set(b.name, Math.max(reserveEnd.get(b.name) ?? 0, numRows - 1))
  }
  // Pack branches into lanes, reusing a freed column for a later non-overlapping branch.
  const laneOf = packLanes(model.branches, firstRow, reserveEnd)
  const numLanes = Math.max(1, ...Array.from(laneOf.values(), (l) => l + 1))
  const lanePx = (i: number) => PAD + DOT_R + i * LANE
  const rowPx = (r: number) => PAD + DOT_R + r * ROW
  const lanesExtent = lanePx(Math.max(numLanes - 1, 0)) + DOT_R
  // vertical: x = lane axis, y = row axis. horizontal: swapped.
  const px = (name: string, row: number) => (horizontal ? rowPx(row) : lanePx(laneOf.get(name)!))
  const py = (name: string, row: number) => (horizontal ? lanePx(laneOf.get(name)!) : rowPx(row))

  const labelStart = lanesExtent + LABEL_GAP

  const labelWidth = (branch: string, subject: string, body?: string, tag?: string) =>
    textW(branch) +
    2 * PILL_PAD +
    GAP +
    textW(subject) +
    (body ? GAP + textW(body) + 2 * PILL_PAD : 0) +
    (tag ? GAP + textW(tag) + 2 * PILL_PAD : 0)

  let maxLabelW = 0
  let maxHLabel = 0
  for (const c of model.commits) {
    const body = showNotes ? c.body : undefined
    const tag = showTags ? c.tag : undefined
    maxLabelW = Math.max(maxLabelW, labelWidth(c.branch, c.subject, body, tag))
    maxHLabel = Math.max(
      maxHLabel,
      textW(`${c.branch}: ${c.subject}`) + (body ? GAP + textW(body) : 0),
    )
  }

  const width = horizontal
    ? rowPx(Math.max(numRows - 1, 0)) + PAD + DOT_R
    : labelStart + maxLabelW + PAD
  const height = horizontal
    ? labelStart + maxHLabel + PAD
    : rowPx(Math.max(numRows - 1, 0)) + PAD + DOT_R

  const svg = svgEl("svg", { width, height, viewBox: `0 0 ${width} ${height}` })
  svg.setAttribute("style", `font-family: "Roboto Mono", ui-monospace, monospace`)
  if (opts.fontFaceCss) {
    const defs = svgEl("defs")
    const style = svgEl("style")
    style.textContent = opts.fontFaceCss
    defs.appendChild(style)
    svg.appendChild(defs)
  }
  if (opts.background) {
    svg.appendChild(svgEl("rect", { x: 0, y: 0, width, height, fill: opts.background }))
  }
  const lanesG = svgEl("g")
  const dotsG = svgEl("g")
  const labelsG = svgEl("g")
  const badgesG = svgEl("g")

  // Lifelines.
  for (const b of model.branches) {
    const fr = firstRow.get(b.name)
    if (fr === undefined || fr >= reveal) continue
    const lr = Math.min(laneEnd.get(b.name)!, reveal - 1)
    lanesG.appendChild(
      svgEl("path", {
        d: `M ${px(b.name, fr)} ${py(b.name, fr)} L ${px(b.name, lr)} ${py(b.name, lr)}`,
        stroke: color(b.name),
        "stroke-width": LINE_W,
        fill: "none",
        "stroke-linecap": "round",
      }),
    )
  }

  // A curved connector between two lane/row points.
  const connector = (
    fromName: string,
    fromRow: number,
    toName: string,
    toRow: number,
    col: string,
  ) => {
    const x1 = px(fromName, fromRow)
    const y1 = py(fromName, fromRow)
    const x2 = px(toName, toRow)
    const y2 = py(toName, toRow)
    const d = horizontal
      ? `M ${x1} ${y1} C ${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`
      : `M ${x1} ${y1} C ${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}`
    return svgEl("path", {
      d,
      stroke: col,
      "stroke-width": LINE_W,
      fill: "none",
      "stroke-linecap": "round",
    })
  }

  // Branch forks: from the parent lane at the *previous row* to the branch's first commit.
  for (const b of model.branches) {
    if (!b.fromCommit || !rowOf.has(b.fromCommit) || !firstRow.has(b.name)) continue
    const childFirst = firstRow.get(b.name)!
    if (childFirst >= reveal) continue
    const parent = commitById.get(b.fromCommit)!.branch
    lanesG.appendChild(connector(parent, Math.max(childFirst - 1, 0), b.name, childFirst, color(b.name)))
  }
  // Merges: from the origin branch's tip-at-merge-time into the merge commit.
  for (const c of model.commits) {
    if (c.kind !== "merge") continue
    const r = rowOf.get(c.id)!
    if (r >= reveal) continue
    const originRows = branchRows.get(c.mergeFrom) ?? []
    let originTip = Math.max(r - 1, 0) // fallback; overwritten when the origin has commits above r
    for (const row of originRows) {
      if (row < r) originTip = row
      else break
    }
    lanesG.appendChild(connector(c.mergeFrom, originTip, c.branch, r, color(c.mergeFrom)))
  }

  // Dots + labels.
  for (const c of model.commits) {
    const r = rowOf.get(c.id)!
    if (r >= reveal) continue
    const col = color(c.branch)
    const x = px(c.branch, r)
    const y = py(c.branch, r)

    const dotAttrs: Record<string, string | number> = {
      cx: x,
      cy: y,
      r: DOT_R,
      fill: col,
      "data-commit-id": c.id,
    }
    if (c.id === ringId) {
      dotAttrs.stroke = SELECT_STROKE
      dotAttrs["stroke-width"] = SELECT_STROKE_WIDTH
    }
    const dot = svgEl("circle", dotAttrs)
    if (opts.revealUpTo !== undefined && c.id === ringId) dot.setAttribute("data-current", "true")
    if (interactive) {
      dot.style.cursor = "pointer"
      dot.addEventListener("click", () => onSelect(c.id))
    }
    dotsG.appendChild(dot)

    if (flaggedCommits?.has(c.id)) {
      const sev = flaggedCommits.get(c.id)!
      // Stand the badge off far enough to clear the selection ring (radius
      // DOT_R + SELECT_STROKE_WIDTH/2 = 9) and draw it in the top-layer badgesG
      // (appended last) with a white halo, so it reads as a clean overlay rather
      // than notching the ring or an incoming connector.
      const bx = x + DOT_R + 7
      const by = y - DOT_R - 7
      const tri = svgEl("path", {
        d: `M ${bx} ${by - 5} L ${bx - 5} ${by + 4} L ${bx + 5} ${by + 4} Z`,
        fill: sev === "warning" ? "#D97706" : "#64748B",
        stroke: "#fff",
        "stroke-width": 1.5,
        "stroke-linejoin": "round",
      })
      const bang = svgEl("text", {
        x: bx,
        y: by + 2.5,
        "text-anchor": "middle",
        "font-size": 7,
        "font-weight": 700,
        fill: "#fff",
      })
      bang.textContent = "!"
      badgesG.appendChild(tri)
      badgesG.appendChild(bang)
    }

    if (horizontal) {
      // Rotate labels into vertical strips below each dot so they never overlap.
      const t = svgEl("text", {
        x,
        y: labelStart + 4,
        fill: col,
        "text-anchor": "start",
        "dominant-baseline": "central",
        "font-size": FONT,
        transform: `rotate(90 ${x} ${labelStart + 4})`,
      })
      t.textContent = `${c.branch}: ${c.subject}`
      labelsG.appendChild(t)
      if (c.body && showNotes) {
        const bodyLabel = svgEl("text", {
          x: x + textW(`${c.branch}: ${c.subject}`) + GAP,
          y: labelStart + 4,
          "text-anchor": "start",
          "dominant-baseline": "central",
          "font-size": FONT,
          transform: `rotate(90 ${x} ${labelStart + 4})`,
        })
        bodyLabel.style.fill = colors.mutedForeground
        bodyLabel.style.fontStyle = "italic"
        bodyLabel.textContent = c.body
        labelsG.appendChild(bodyLabel)
      }
      continue
    }

    // Vertical: pill (branch) + subject (+ tag) in a right-hand column.
    const ly = rowPx(r)
    let lx = labelStart
    const pillW = textW(c.branch) + 2 * PILL_PAD
    const pill = svgEl("rect", {
      x: lx,
      y: ly - PILL_H / 2,
      width: pillW,
      height: PILL_H,
      rx: 6,
      stroke: col,
    })
    pill.style.fill = colors.card
    labelsG.appendChild(pill)
    const pillText = svgEl("text", {
      x: lx + pillW / 2,
      y: ly,
      fill: col,
      "text-anchor": "middle",
      "dominant-baseline": "central",
      "font-size": FONT,
    })
    pillText.textContent = c.branch
    labelsG.appendChild(pillText)

    lx += pillW + GAP
    const subjText = svgEl("text", {
      x: lx,
      y: ly,
      fill: col,
      "dominant-baseline": "central",
      "font-size": FONT,
    })
    subjText.textContent = c.subject
    labelsG.appendChild(subjText)
    lx += textW(c.subject) + GAP

    if (c.body && showNotes) {
      const noteW = textW(c.body) + 2 * PILL_PAD
      const noteRect = svgEl("rect", { x: lx, y: ly - PILL_H / 2, width: noteW, height: PILL_H, rx: 6 })
      noteRect.style.fill = colors.muted
      noteRect.style.stroke = colors.border
      labelsG.appendChild(noteRect)
      const noteText = svgEl("text", {
        x: lx + noteW / 2,
        y: ly,
        "text-anchor": "middle",
        "dominant-baseline": "central",
        "font-size": FONT - 1,
      })
      noteText.style.fill = colors.mutedForeground
      noteText.style.fontStyle = "italic"
      noteText.textContent = c.body
      labelsG.appendChild(noteText)
      lx += noteW + GAP
    }

    if (c.tag && showTags) {
      const tagW = textW(c.tag) + 2 * PILL_PAD
      const tagRect = svgEl("rect", { x: lx, y: ly - PILL_H / 2, width: tagW, height: PILL_H, rx: 6 })
      tagRect.style.fill = colors.muted
      tagRect.style.stroke = colors.border
      labelsG.appendChild(tagRect)
      const tagText = svgEl("text", {
        x: lx + tagW / 2,
        y: ly,
        "text-anchor": "middle",
        "dominant-baseline": "central",
        "font-size": FONT - 1,
      })
      tagText.style.fill = colors.foreground
      tagText.textContent = c.tag
      labelsG.appendChild(tagText)
    }
  }

  svg.appendChild(lanesG)
  svg.appendChild(dotsG)
  svg.appendChild(labelsG)
  svg.appendChild(badgesG)
  container.appendChild(svg)
}
