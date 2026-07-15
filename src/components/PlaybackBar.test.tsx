import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { PlaybackBar } from "./PlaybackBar"

function setup(overrides: Partial<React.ComponentProps<typeof PlaybackBar>> = {}) {
  const props = {
    step: 2,
    total: 5,
    canPrev: true,
    canNext: true,
    onRestart: vi.fn(),
    onPrev: vi.fn(),
    onNext: vi.fn(),
    onExit: vi.fn(),
    ...overrides,
  }
  render(<PlaybackBar {...props} />)
  return props
}

describe("PlaybackBar", () => {
  it("shows the step counter", () => {
    setup({ step: 3, total: 8 })
    expect(screen.getByText("3 / 8")).toBeInTheDocument()
  })

  it("fires each control handler", () => {
    const p = setup()
    fireEvent.click(screen.getByRole("button", { name: /restart/i }))
    fireEvent.click(screen.getByRole("button", { name: /previous commit/i }))
    fireEvent.click(screen.getByRole("button", { name: /next commit/i }))
    fireEvent.click(screen.getByRole("button", { name: /exit playback/i }))
    expect(p.onRestart).toHaveBeenCalledOnce()
    expect(p.onPrev).toHaveBeenCalledOnce()
    expect(p.onNext).toHaveBeenCalledOnce()
    expect(p.onExit).toHaveBeenCalledOnce()
  })

  it("disables restart and previous at the first step", () => {
    setup({ step: 1, total: 5, canPrev: false })
    expect(screen.getByRole("button", { name: /restart/i })).toBeDisabled()
    expect(screen.getByRole("button", { name: /previous commit/i })).toBeDisabled()
    expect(screen.getByRole("button", { name: /next commit/i })).toBeEnabled()
  })

  it("disables next at the last step", () => {
    setup({ step: 5, total: 5, canNext: false })
    expect(screen.getByRole("button", { name: /next commit/i })).toBeDisabled()
  })
})
