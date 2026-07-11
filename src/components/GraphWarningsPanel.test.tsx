import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import type { GraphWarning } from "@/model/analysis"
import { GraphWarningsPanel } from "./GraphWarningsPanel"

const WARNINGS: GraphWarning[] = [
  { type: "potential-conflict", severity: "warning", commitId: "c5", title: "Potential conflict", detail: "d1" },
  { type: "unmerged-branch", severity: "info", commitId: "c2", branch: "feature", title: "feature is never merged", detail: "d2" },
]

describe("GraphWarningsPanel", () => {
  it("renders nothing when there are no warnings", () => {
    const { container } = render(<GraphWarningsPanel warnings={[]} onSelect={() => {}} />)
    expect(container).toBeEmptyDOMElement()
  })

  it("lists warnings and selects a commit on click", () => {
    const onSelect = vi.fn()
    render(<GraphWarningsPanel warnings={WARNINGS} onSelect={onSelect} />)
    expect(screen.getByText("Potential conflict")).toBeInTheDocument()
    fireEvent.click(screen.getByText("Potential conflict"))
    expect(onSelect).toHaveBeenCalledWith("c5")
  })

  it("collapses to a summary pill", () => {
    render(<GraphWarningsPanel warnings={WARNINGS} onSelect={() => {}} />)
    fireEvent.click(screen.getByLabelText("Collapse warnings"))
    expect(screen.getByText(/2 warnings/)).toBeInTheDocument()
    expect(screen.queryByText("Potential conflict")).not.toBeInTheDocument()
  })

  it("starts collapsed when defaultCollapsed is set (mobile default)", () => {
    render(<GraphWarningsPanel warnings={WARNINGS} onSelect={() => {}} defaultCollapsed />)
    expect(screen.getByText(/2 warnings/)).toBeInTheDocument()
    expect(screen.queryByText("Potential conflict")).not.toBeInTheDocument()
  })

  it("can be expanded from the collapsed default", () => {
    render(<GraphWarningsPanel warnings={WARNINGS} onSelect={() => {}} defaultCollapsed />)
    fireEvent.click(screen.getByText(/2 warnings/))
    expect(screen.getByText("Potential conflict")).toBeInTheDocument()
  })
})
