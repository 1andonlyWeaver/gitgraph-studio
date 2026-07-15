import { describe, expect, it, vi } from "vitest"
import { addCommit, createBranch, createInitialModel, mergeBranch } from "@/model/operations"
import { renderModel } from "./renderModel"

// The swimlane renderer builds the whole SVG synchronously (no debounce), so every
// assertion can run immediately after renderModel returns.

describe("renderModel", () => {
  it("renders an <svg> with one circle dot per commit", () => {
    // main(c1) + feature(c2) + a second main commit(c3) => 3 commits
    let model = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "start",
    })
    model = addCommit(model, { branchName: "main", message: "second on main" })
    const container = document.createElement("div")

    renderModel(container, model, () => {})

    const svg = container.querySelector("svg")
    expect(svg).not.toBeNull()
    expect(container.querySelectorAll("circle").length).toBe(model.commits.length)
  })

  it("wires onSelect to each commit's onClick (clicking a dot selects that commit id)", () => {
    const model = createInitialModel()
    const onSelect = vi.fn()
    const container = document.createElement("div")
    renderModel(container, model, onSelect)

    // Each commit dot is a <circle> carrying the click handler.
    const dot = container.querySelector("circle") as SVGCircleElement
    dot.dispatchEvent(new MouseEvent("click", { bubbles: true }))
    expect(onSelect).toHaveBeenCalledWith("c1")
  })

  it("is idempotent: re-rendering into the same container yields one <svg>", () => {
    const model = createInitialModel()
    const container = document.createElement("div")
    renderModel(container, model, () => {})
    renderModel(container, model, () => {})
    expect(container.querySelectorAll("svg").length).toBe(1)
  })

  it("renders one <circle> per commit when orientation is horizontal", () => {
    let model = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "start",
    })
    model = addCommit(model, { branchName: "main", message: "second on main" })
    model = { ...model, orientation: "horizontal" }
    const container = document.createElement("div")

    renderModel(container, model, () => {})

    expect(container.querySelector("svg")).not.toBeNull()
    expect(container.querySelectorAll("circle").length).toBe(model.commits.length)
  })

  it("renders a commit's tag text in the SVG", () => {
    const base = createInitialModel()
    const model = {
      ...base,
      commits: base.commits.map((c) => (c.id === "c1" ? { ...c, tag: "v1.0" } : c)),
    }
    const container = document.createElement("div")

    renderModel(container, model, () => {})

    expect(container.textContent).toContain("v1.0")
  })

  it("renders a commit's annotation (body) text in the label", () => {
    const base = createInitialModel()
    const model = {
      ...base,
      commits: base.commits.map((c) => (c.id === "c1" ? { ...c, body: "an important note" } : c)),
    }
    const container = document.createElement("div")

    renderModel(container, model, () => {})

    expect(container.textContent).toContain("an important note")
  })

  it("renders without crashing when model.branches order differs from creation order", () => {
    let model = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "start",
    })
    // Swap lane order so "feature" comes before "main" in model.branches, even
    // though "feature" was created after (and from) "main".
    model = { ...model, branches: [model.branches[1], model.branches[0]] }
    const container = document.createElement("div")

    renderModel(container, model, () => {})

    expect(container.querySelector("svg")).not.toBeNull()
    expect(container.querySelectorAll("circle").length).toBe(model.commits.length)
  })

  it("renders without crashing when a branch's fromCommit is a mid-list commit (not the base branch's tip)", () => {
    // main: c1, c2 (tip). feature branches from the OLDER c1, not the tip c2.
    let model = addCommit(createInitialModel(), { branchName: "main", message: "second on main" })
    model = createBranch(model, {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "start feature",
    })
    const container = document.createElement("div")

    renderModel(container, model, () => {})

    expect(container.querySelector("svg")).not.toBeNull()
    expect(container.querySelectorAll("circle").length).toBe(model.commits.length)
  })

  it("does not extend a merged branch's lane past its last commit (no dangling tail)", () => {
    // main c1 · feature c2 (from c1) · feature c3 · merge feature→main c4
    let model = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "start",
    })
    model = addCommit(model, { branchName: "feature", message: "more" }) // c3, row 2
    model = mergeBranch(model, { originBranch: "feature", targetBranch: "main" }) // c4, row 3
    const container = document.createElement("div")
    renderModel(container, model, () => {})

    // Lifelines are straight vertical paths "M x y L x y"; connectors use "C".
    const verticals = [...container.querySelectorAll("path")]
      .map((p) => p.getAttribute("d") || "")
      .map((d) => d.match(/^M ([\d.]+) ([\d.]+) L ([\d.]+) ([\d.]+)$/))
      .filter((m): m is RegExpMatchArray => !!m && m[1] === m[3])
    const featureX = Math.max(...verticals.map((m) => Number(m[1]))) // feature lane is offset from main
    const featureLane = verticals.find((m) => Number(m[1]) === featureX)!
    const featureBottom = Math.max(Number(featureLane[2]), Number(featureLane[4]))

    // The merge dot is the last row → the greatest cy of all commit dots.
    const mergeDotY = Math.max(
      ...[...container.querySelectorAll("circle")].map((c) => Number(c.getAttribute("cy"))),
    )

    expect(featureBottom).toBeLessThan(mergeDotY) // lane stops above the merge row
  })

  it("keeps a merged branch's lane going when it has commits after the merge", () => {
    // main c1 · feature c2 · merge feature→main c3 · feature c4 (after the merge)
    let model = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "start",
    })
    model = mergeBranch(model, { originBranch: "feature", targetBranch: "main" }) // c3
    model = addCommit(model, { branchName: "feature", message: "post-merge" }) // c4, row 3
    const container = document.createElement("div")
    renderModel(container, model, () => {})

    const verticals = [...container.querySelectorAll("path")]
      .map((p) => p.getAttribute("d") || "")
      .map((d) => d.match(/^M ([\d.]+) ([\d.]+) L ([\d.]+) ([\d.]+)$/))
      .filter((m): m is RegExpMatchArray => !!m && m[1] === m[3])
    const featureX = Math.max(...verticals.map((m) => Number(m[1])))
    const featureLane = verticals.find((m) => Number(m[1]) === featureX)!
    const featureBottom = Math.max(Number(featureLane[2]), Number(featureLane[4]))

    // Feature's own dots sit at cx === featureX; the lane must reach the lowest one.
    const featureDotYs = [...container.querySelectorAll("circle")]
      .filter((c) => Number(c.getAttribute("cx")) === featureX)
      .map((c) => Number(c.getAttribute("cy")))
    expect(featureBottom).toBe(Math.max(...featureDotYs))
  })

  it("routes the merge connector from the origin's real tip, not the row above the merge", () => {
    // main c1 · feature c2 (from c1, row 1, feature's ONLY commit) · main c3
    // "interleaved" (row 2) · merge feature→main c4 (row 3). Feature's real tip is
    // row 1, but r-1 is row 2 — so a regression to r-1 would start on the wrong row.
    let model = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "start",
    })
    model = addCommit(model, { branchName: "main", message: "interleaved" }) // c3, row 2
    model = mergeBranch(model, { originBranch: "feature", targetBranch: "main" }) // c4, row 3
    const container = document.createElement("div")
    renderModel(container, model, () => {})

    const paths = [...container.querySelectorAll("path")].map((p) => p.getAttribute("d") || "")

    // Feature lane x = the max x among straight vertical lifelines "M x y L x y".
    const featureX = Math.max(
      ...paths
        .map((d) => d.match(/^M ([\d.]+) ([\d.]+) L ([\d.]+) ([\d.]+)$/))
        .filter((m): m is RegExpMatchArray => !!m && m[1] === m[3])
        .map((m) => Number(m[1])),
    )
    // Feature's tip dot is the (only) circle sitting at featureX → its cy is the tip row.
    const featureTipY = Math.max(
      ...[...container.querySelectorAll("circle")]
        .filter((c) => Number(c.getAttribute("cx")) === featureX)
        .map((c) => Number(c.getAttribute("cy"))),
    )

    // Both the fork and the merge are cubic paths (" C "). The merge connector is the
    // one that ENDS at the merge commit — the bottom-most dot (greatest cy).
    const mergeDotY = Math.max(
      ...[...container.querySelectorAll("circle")].map((c) => Number(c.getAttribute("cy"))),
    )
    const cubics = paths
      .map((d) => d.match(/^M ([\d.]+) ([\d.]+) C.* ([\d.]+) ([\d.]+)$/))
      .filter((m): m is RegExpMatchArray => !!m)
    const mergeConnector = cubics.find((m) => Number(m[4]) === mergeDotY)!
    expect(Number(mergeConnector[1])).toBe(featureX) // starts on the feature lane
    expect(Number(mergeConnector[2])).toBe(featureTipY) // …at feature's real tip row, NOT r-1
  })

  it("draws a warning badge on flagged commits (and only when flagged)", () => {
    const model = createInitialModel()
    const container = document.createElement("div")
    const bang = () => [...container.querySelectorAll("text")].filter((t) => t.textContent === "!").length

    renderModel(container, model, () => {})
    expect(bang()).toBe(0) // no badges without a flag map

    renderModel(container, model, () => {}, new Map<string, "warning" | "info">([["c1", "warning"]]))
    expect(bang()).toBe(1)
    // Badge glyph must not change the one-circle-per-commit invariant.
    expect(container.querySelectorAll("circle").length).toBe(model.commits.length)
  })

  it("places the warning badge clear of the selection ring on a selected+flagged commit", () => {
    const model = { ...createInitialModel(), selectedCommitId: "c1" }
    const container = document.createElement("div")
    renderModel(container, model, () => {}, new Map<string, "warning" | "info">([["c1", "warning"]]))

    const dot = [...container.querySelectorAll("circle")].find((c) => c.getAttribute("stroke")) as SVGCircleElement
    const cx = Number(dot.getAttribute("cx"))
    const cy = Number(dot.getAttribute("cy"))
    // Selection ring outer radius = DOT_R(7) + SELECT_STROKE_WIDTH(4)/2 = 9.
    const tri = [...container.querySelectorAll("path")].find((p) => p.getAttribute("fill") === "#D97706")!
    const nums = (tri.getAttribute("d") || "").match(/[\d.]+/g)!.map(Number)
    const verts: [number, number][] = [
      [nums[0], nums[1]],
      [nums[2], nums[3]],
      [nums[4], nums[5]],
    ]
    const minDist = Math.min(...verts.map(([vx, vy]) => Math.hypot(vx - cx, vy - cy)))
    expect(minDist).toBeGreaterThan(9)
  })

  it("reuses a merged branch's column for a later branch (same lane x)", () => {
    // main c1(0) · a c2(1) · merge a→main c3(2) · b from c3 → c4(3)
    let model = createBranch(createInitialModel(), {
      branchName: "a",
      fromCommitId: "c1",
      firstCommitMessage: "a1",
    })
    model = mergeBranch(model, { originBranch: "a", targetBranch: "main" }) // c3, row 2 (a ends)
    model = createBranch(model, { branchName: "b", fromCommitId: "c3", firstCommitMessage: "b1" }) // c4, row 3
    const container = document.createElement("div")
    renderModel(container, model, () => {})

    // rowPx(row) = PAD(22) + DOT_R(7) + row*ROW(52) = 29 + 52*row.
    const dotAt = (row: number) =>
      [...container.querySelectorAll("circle")].find((c) => Number(c.getAttribute("cy")) === 29 + 52 * row)!
    // a's only commit is row 1; b's is row 3. a ended (merged) before b started → same reused lane.
    expect(dotAt(1).getAttribute("cx")).toBe(dotAt(3).getAttribute("cx"))
    // main (rows 0 and 2) sits in a different lane.
    expect(dotAt(0).getAttribute("cx")).not.toBe(dotAt(1).getAttribute("cx"))
  })

  it("renders a commit's annotation as a distinct italic note element", () => {
    const base = createInitialModel()
    const model = {
      ...base,
      commits: base.commits.map((c) =>
        c.id === "c1" ? { ...c, subject: "fix parser", body: "handles nested quotes" } : c,
      ),
    }
    const container = document.createElement("div")
    renderModel(container, model, () => {})

    const texts = [...container.querySelectorAll("text")]
    const subjectEl = texts.find((t) => t.textContent === "fix parser")
    const bodyEl = texts.find((t) => t.textContent === "handles nested quotes")
    expect(subjectEl).toBeTruthy()
    expect(bodyEl).toBeTruthy()
    expect(bodyEl).not.toBe(subjectEl) // body is its own element, not concatenated into the subject
    expect((bodyEl as SVGElement).style.fontStyle).toBe("italic")
  })

  it("renders both a tag and a note chip when a commit has both", () => {
    const base = createInitialModel()
    const model = {
      ...base,
      commits: base.commits.map((c) =>
        c.id === "c1" ? { ...c, subject: "release", body: "ships auth", tag: "v1.0" } : c,
      ),
    }
    const container = document.createElement("div")
    renderModel(container, model, () => {})
    expect(container.textContent).toContain("ships auth")
    expect(container.textContent).toContain("v1.0")
  })

  it("keeps a merged branch's column reserved through its merge row", () => {
    // main c1(0) · a c2(1) · main c3(2) · b from c3 c4(3) · merge a→main c5(4).
    // b starts (row 3) after a's last commit (row 1) but BEFORE a's merge (row 4),
    // so a's column stays reserved through the merge and b must NOT reuse it.
    let model = createBranch(createInitialModel(), {
      branchName: "a",
      fromCommitId: "c1",
      firstCommitMessage: "a1",
    }) // c2, row 1
    model = addCommit(model, { branchName: "main", message: "spacer" }) // c3, row 2
    model = createBranch(model, { branchName: "b", fromCommitId: "c3", firstCommitMessage: "b1" }) // c4, row 3
    model = mergeBranch(model, { originBranch: "a", targetBranch: "main" }) // c5, row 4 (a merged)
    const container = document.createElement("div")
    renderModel(container, model, () => {})

    const dotAt = (row: number) =>
      [...container.querySelectorAll("circle")].find((c) => Number(c.getAttribute("cy")) === 29 + 52 * row)!
    // b (row 3) and a (row 1) must be on different lanes because a's column is reserved
    // through its merge at row 4.
    expect(dotAt(3).getAttribute("cx")).not.toBe(dotAt(1).getAttribute("cx"))
  })

  it("renders a horizontal commit's annotation as a distinct rotated italic element", () => {
    const base = createInitialModel()
    const model = {
      ...base,
      orientation: "horizontal" as const,
      commits: base.commits.map((c) =>
        c.id === "c1" ? { ...c, subject: "fix parser", body: "nested quotes" } : c,
      ),
    }
    const container = document.createElement("div")
    renderModel(container, model, () => {})

    const bodyEl = [...container.querySelectorAll("text")].find((t) => t.textContent === "nested quotes")
    expect(bodyEl).toBeTruthy()
    expect((bodyEl as SVGElement).style.fontStyle).toBe("italic")
    expect(bodyEl!.getAttribute("transform") ?? "").toContain("rotate(90")
  })
})

import { CSS_VAR_COLORS } from "./renderModel"

describe("renderModel export options", () => {
  const model = {
    branches: [{ name: "main" }],
    commits: [
      { id: "c1", branch: "main", subject: "with note", kind: "normal" as const, body: "a note", tag: "v1" },
    ],
    selectedCommitId: undefined,
    orientation: "vertical" as const,
  }

  it("exports CSS_VAR_COLORS for the live path", () => {
    expect(CSS_VAR_COLORS.card).toBe("var(--card)")
  })

  it("uses resolved colors instead of var() when colors are supplied", () => {
    const container = document.createElement("div")
    renderModel(container, model, () => {}, undefined, {
      colors: {
        card: "rgb(1, 2, 3)", muted: "rgb(4, 5, 6)", mutedForeground: "rgb(7, 8, 9)",
        border: "rgb(10, 11, 12)", foreground: "rgb(13, 14, 15)",
      },
      background: "rgb(20, 20, 20)",
      interactive: false,
      fontFaceCss: "@font-face{font-family:'Roboto Mono';}",
    })
    const svg = container.querySelector("svg")!
    const markup = svg.outerHTML
    expect(markup).not.toContain("var(--")
    expect(markup).toContain("rgb(1, 2, 3)")           // resolved card
    expect(svg.querySelector("defs style")?.textContent).toContain("@font-face")
    // Background rect is the first painted element, full-bleed.
    const firstRect = svg.querySelector("rect")!
    expect(firstRect.getAttribute("fill")).toBe("rgb(20, 20, 20)")
  })

  it("omits click cursor/handler when interactive is false", () => {
    const container = document.createElement("div")
    const onSelect = vi.fn()
    renderModel(container, model, onSelect, undefined, { interactive: false })
    const dot = container.querySelector("circle")!
    dot.dispatchEvent(new MouseEvent("click", { bubbles: true }))
    expect(onSelect).not.toHaveBeenCalled()
    expect(dot.style.cursor).toBe("")
  })

  it("omits body notes when showNotes is false", () => {
    const base = createInitialModel()
    const model = {
      ...base,
      commits: base.commits.map((c) => (c.id === "c1" ? { ...c, body: "a private note" } : c)),
    }
    const container = document.createElement("div")
    renderModel(container, model, () => {}, undefined, { showNotes: false })
    expect(container.textContent).not.toContain("a private note")
  })

  it("omits tags when showTags is false", () => {
    const base = createInitialModel()
    const model = {
      ...base,
      commits: base.commits.map((c) => (c.id === "c1" ? { ...c, tag: "v9.9" } : c)),
    }
    const container = document.createElement("div")
    renderModel(container, model, () => {}, undefined, { showTags: false })
    expect(container.textContent).not.toContain("v9.9")
  })

  it("uses a provided branchColors map for the dot fill", () => {
    const model = createInitialModel()
    const container = document.createElement("div")
    renderModel(container, model, () => {}, undefined, { branchColors: new Map([["main", "#123456"]]) })
    const dot = container.querySelector("circle") as SVGCircleElement
    expect(dot.getAttribute("fill")).toBe("#123456")
  })
})

import { SELECT_STROKE } from "@/lib/palette"

describe("renderModel revealUpTo (playback)", () => {
  // main(c1) · feature(c2, from c1) · main(c3) → 3 commits, rows 0..2
  function threeCommitModel() {
    let model = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "start",
    })
    model = addCommit(model, { branchName: "main", message: "second on main" })
    return model
  }

  it("draws only the first N commits", () => {
    const model = threeCommitModel()
    const container = document.createElement("div")
    renderModel(container, model, () => {}, undefined, { revealUpTo: 2 })
    expect(container.querySelectorAll("circle").length).toBe(2)
  })

  it("rings the current (last revealed) commit", () => {
    const model = threeCommitModel()
    const container = document.createElement("div")
    renderModel(container, model, () => {}, undefined, { revealUpTo: 2 })
    const ringed = [...container.querySelectorAll("circle")].filter((c) => c.getAttribute("stroke"))
    expect(ringed.length).toBe(1)
    expect(ringed[0].getAttribute("stroke")).toBe(SELECT_STROKE)
    // The ringed dot is also tagged as the current one (for auto-scroll).
    expect(ringed[0].getAttribute("data-current")).toBe("true")
  })

  it("keeps canvas dimensions equal to a full render (locked positions)", () => {
    const model = threeCommitModel()
    const full = document.createElement("div")
    const partial = document.createElement("div")
    renderModel(full, model, () => {})
    renderModel(partial, model, () => {}, undefined, { revealUpTo: 1 })
    const a = full.querySelector("svg")!
    const b = partial.querySelector("svg")!
    expect(b.getAttribute("width")).toBe(a.getAttribute("width"))
    expect(b.getAttribute("height")).toBe(a.getAttribute("height"))
  })

  it("hides a fork connector until the child's first commit is revealed", () => {
    // main(c1, row0) · feature(c2, row1, forks from c1)
    const model = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "start",
    })
    const cubics = (container: HTMLElement) =>
      [...container.querySelectorAll("path")].filter((p) => (p.getAttribute("d") || "").includes(" C ")).length

    const before = document.createElement("div")
    renderModel(before, model, () => {}, undefined, { revealUpTo: 1 })
    expect(before.querySelectorAll("circle").length).toBe(1)
    expect(cubics(before)).toBe(0) // fork not drawn yet

    const after = document.createElement("div")
    renderModel(after, model, () => {}, undefined, { revealUpTo: 2 })
    expect(after.querySelectorAll("circle").length).toBe(2)
    expect(cubics(after)).toBeGreaterThanOrEqual(1) // fork appears with the child commit
  })

  it("draws all commits when revealUpTo is undefined (unchanged behavior)", () => {
    const model = threeCommitModel()
    const container = document.createElement("div")
    renderModel(container, model, () => {})
    expect(container.querySelectorAll("circle").length).toBe(3)
  })
})
