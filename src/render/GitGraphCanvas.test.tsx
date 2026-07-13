import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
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
