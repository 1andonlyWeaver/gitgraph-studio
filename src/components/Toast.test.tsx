import { act, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Toast } from "./Toast"

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe("Toast", () => {
  it("renders nothing when there is no message", () => {
    const { container } = render(<Toast toast={null} onDismiss={() => {}} />)
    expect(container).toBeEmptyDOMElement()
  })

  it("shows a success message as a status region", () => {
    render(<Toast toast={{ message: "Copied", variant: "success" }} onDismiss={() => {}} />)
    expect(screen.getByRole("status")).toHaveTextContent("Copied")
  })

  it("shows an error message as an alert", () => {
    render(<Toast toast={{ message: "Oops", variant: "error" }} onDismiss={() => {}} />)
    expect(screen.getByRole("alert")).toHaveTextContent("Oops")
  })

  it("auto-dismisses after the duration", () => {
    const onDismiss = vi.fn()
    render(<Toast toast={{ message: "Copied", variant: "success" }} onDismiss={onDismiss} durationMs={2500} />)
    act(() => vi.advanceTimersByTime(2500))
    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it("does not reset the timer when onDismiss identity changes on re-render", () => {
    const onDismiss = vi.fn()
    const toast = { message: "Copied", variant: "success" as const }
    const { rerender } = render(<Toast toast={toast} onDismiss={onDismiss} durationMs={2500} />)
    act(() => vi.advanceTimersByTime(2000))
    // New onDismiss identity (same toast ref) simulates App's inline callback — must NOT restart the countdown
    rerender(<Toast toast={toast} onDismiss={() => onDismiss()} durationMs={2500} />)
    act(() => vi.advanceTimersByTime(500))
    expect(onDismiss).toHaveBeenCalledOnce()
  })
})
