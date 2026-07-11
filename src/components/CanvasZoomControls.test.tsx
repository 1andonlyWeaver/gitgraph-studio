import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { CanvasZoomControls } from "./CanvasZoomControls"

function setup(overrides: Partial<React.ComponentProps<typeof CanvasZoomControls>> = {}) {
  const props = {
    zoom: 1,
    min: 0.5,
    max: 2.5,
    onZoomIn: vi.fn(),
    onZoomOut: vi.fn(),
    onReset: vi.fn(),
    ...overrides,
  }
  render(<CanvasZoomControls {...props} />)
  return props
}

describe("CanvasZoomControls", () => {
  it("shows the current zoom as a percentage on the reset control", () => {
    setup({ zoom: 1.5 })
    expect(screen.getByRole("button", { name: /reset zoom/i })).toHaveTextContent("150%")
  })

  it("fires zoom in / out / reset handlers", () => {
    const p = setup()
    fireEvent.click(screen.getByRole("button", { name: /zoom in/i }))
    fireEvent.click(screen.getByRole("button", { name: /zoom out/i }))
    fireEvent.click(screen.getByRole("button", { name: /reset zoom/i }))
    expect(p.onZoomIn).toHaveBeenCalledOnce()
    expect(p.onZoomOut).toHaveBeenCalledOnce()
    expect(p.onReset).toHaveBeenCalledOnce()
  })

  it("disables zoom-in at the maximum", () => {
    setup({ zoom: 2.5 })
    expect(screen.getByRole("button", { name: /zoom in/i })).toBeDisabled()
    expect(screen.getByRole("button", { name: /zoom out/i })).toBeEnabled()
  })

  it("disables zoom-out at the minimum", () => {
    setup({ zoom: 0.5 })
    expect(screen.getByRole("button", { name: /zoom out/i })).toBeDisabled()
    expect(screen.getByRole("button", { name: /zoom in/i })).toBeEnabled()
  })
})
