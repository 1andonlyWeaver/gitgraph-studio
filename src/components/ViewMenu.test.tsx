import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import type { BranchNode } from "@/model/types"
import { ViewMenu } from "./ViewMenu"

const branches: BranchNode[] = [
  { name: "main" },
  { name: "feature", from: "main", fromCommit: "c1" },
]

function setup(overrides = {}) {
  const props = {
    showNotes: true,
    showTags: true,
    branches,
    hiddenBranches: new Set<string>(),
    branchColors: new Map([
      ["main", "#111111"],
      ["feature", "#222222"],
    ]),
    onToggleNotes: vi.fn(),
    onToggleTags: vi.fn(),
    onToggleBranch: vi.fn(),
    ...overrides,
  }
  render(<ViewMenu {...props} />)
  return props
}

// Radix DropdownMenu opens on a pointerdown/up + click sequence under jsdom.
function openMenu() {
  const trigger = screen.getByLabelText("View options")
  fireEvent.pointerDown(trigger, { button: 0, isPrimary: true })
  fireEvent.pointerUp(trigger, { button: 0, isPrimary: true })
  fireEvent.click(trigger)
}

describe("ViewMenu", () => {
  it("toggles notes off", () => {
    const props = setup()
    openMenu()
    fireEvent.click(screen.getByText("Show notes"))
    expect(props.onToggleNotes).toHaveBeenCalledWith(false)
  })

  it("toggles tags off", () => {
    const props = setup()
    openMenu()
    fireEvent.click(screen.getByText("Show tags"))
    expect(props.onToggleTags).toHaveBeenCalledWith(false)
  })

  it("toggles a non-root branch's visibility off", () => {
    const props = setup()
    openMenu()
    fireEvent.click(screen.getByText("feature"))
    expect(props.onToggleBranch).toHaveBeenCalledWith("feature", false)
  })

  it("disables hiding the root branch", () => {
    setup()
    openMenu()
    const mainItem = screen.getByText("main").closest("[role='menuitemcheckbox']")
    expect(mainItem).toHaveAttribute("data-disabled")
  })
})
