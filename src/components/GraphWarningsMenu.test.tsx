import { type ComponentProps } from "react"
import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { TooltipProvider } from "@/components/ui/tooltip"
import { WARNING_TYPES } from "@/model/analysis"
import { GraphWarningsMenu } from "./GraphWarningsMenu"

function setup(overrides: Partial<ComponentProps<typeof GraphWarningsMenu>> = {}) {
  const props = {
    enabled: true,
    enabledTypes: new Set(WARNING_TYPES),
    totalCount: 3,
    onToggleEnabled: vi.fn(),
    onToggleType: vi.fn(),
    ...overrides,
  }
  render(
    <TooltipProvider>
      <GraphWarningsMenu {...props} />
    </TooltipProvider>,
  )
  return props
}

// Radix DropdownMenu opens on pointerdown; jsdom needs a pointer sequence.
function openMenu() {
  const trigger = screen.getByLabelText("Graph warnings")
  fireEvent.pointerDown(trigger, { button: 0, isPrimary: true })
  fireEvent.pointerUp(trigger, { button: 0, isPrimary: true })
  fireEvent.click(trigger)
}

describe("GraphWarningsMenu", () => {
  it("shows the active warning count on the trigger", () => {
    setup({ totalCount: 3 })
    expect(screen.getByLabelText("Graph warnings")).toHaveTextContent("3")
  })

  it("toggles a warning type", () => {
    const props = setup()
    openMenu()
    fireEvent.click(screen.getByText("Duplicate tag"))
    expect(props.onToggleType).toHaveBeenCalledWith("duplicate-tag", false)
  })

  it("toggles the master switch", () => {
    const props = setup()
    openMenu()
    fireEvent.click(screen.getByText("Show graph warnings"))
    expect(props.onToggleEnabled).toHaveBeenCalledWith(false)
  })
})
