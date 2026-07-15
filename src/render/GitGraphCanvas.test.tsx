import { render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { createBranch, createInitialModel } from "@/model/operations"
import { GitProvider } from "@/store/GitProvider"
import { GitGraphCanvas } from "./GitGraphCanvas"

function renderCanvas(props: React.ComponentProps<typeof GitGraphCanvas> = {}) {
  return render(
    <GitProvider>
      <GitGraphCanvas {...props} />
    </GitProvider>,
  )
}

// The `zoom === 1 ? undefined : { zoom }` guard in GitGraphCanvas is the exact line
// that keeps the desktop canvas DOM free of an inline `zoom` (desktop never sets a
// zoom != 1), while letting the mobile zoom controls scale the SVG. Guard both ways.
describe("GitGraphCanvas zoom", () => {
  it("applies no inline zoom at the default (desktop stays untouched)", () => {
    renderCanvas()
    expect(screen.getByTestId("git-graph-canvas").style.zoom).toBe("")
  })

  it("treats an explicit zoom of 1 as a no-op", () => {
    renderCanvas({ zoom: 1 })
    expect(screen.getByTestId("git-graph-canvas").style.zoom).toBe("")
  })

  it("applies CSS zoom when zoomed in", () => {
    renderCanvas({ zoom: 1.5 })
    expect(screen.getByTestId("git-graph-canvas").style.zoom).toBe("1.5")
  })
})

describe("GitGraphCanvas view options", () => {
  it("uses an explicit branchColors prop for the dot fill", () => {
    renderCanvas({ branchColors: new Map([["main", "#654321"]]) })
    const dot = screen.getByTestId("git-graph-canvas").querySelector("circle") as SVGCircleElement
    expect(dot.getAttribute("fill")).toBe("#654321")
  })
})

describe("GitGraphCanvas playback reveal", () => {
  // main(c1) · feature(c2, from c1) → 2 commits
  function twoCommitModel() {
    return createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "start",
    })
  }

  afterEach(() => vi.restoreAllMocks())

  it("limits drawn commits to revealUpTo", () => {
    renderCanvas({ model: twoCommitModel(), revealUpTo: 1 })
    const canvas = screen.getByTestId("git-graph-canvas")
    expect(canvas.querySelectorAll("circle").length).toBe(1)
  })

  it("draws all commits when revealUpTo is omitted", () => {
    renderCanvas({ model: twoCommitModel() })
    const canvas = screen.getByTestId("git-graph-canvas")
    expect(canvas.querySelectorAll("circle").length).toBe(2)
  })

  it("scrolls the current commit into view during playback", () => {
    const spy = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {})
    renderCanvas({ model: twoCommitModel(), revealUpTo: 1 })
    expect(spy).toHaveBeenCalled()
  })

  it("does not auto-scroll when revealUpTo is undefined", () => {
    const spy = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {})
    renderCanvas({ model: twoCommitModel() })
    expect(spy).not.toHaveBeenCalled()
  })
})
