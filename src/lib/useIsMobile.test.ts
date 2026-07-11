import { act, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { useIsMobile } from "./useIsMobile"

/** A controllable `matchMedia` stub whose `matches` can be flipped at runtime
 * to simulate crossing the breakpoint (rotation / resize). */
function mockMatchMedia(matches: boolean) {
  const listeners = new Set<() => void>()
  const mql = {
    matches,
    media: "(max-width: 639px)",
    onchange: null,
    addEventListener: (_type: string, cb: () => void) => listeners.add(cb),
    removeEventListener: (_type: string, cb: () => void) => listeners.delete(cb),
    dispatchEvent: () => false,
    set(next: boolean) {
      mql.matches = next
      listeners.forEach((cb) => cb())
    },
  }
  window.matchMedia = vi.fn().mockReturnValue(mql) as unknown as typeof window.matchMedia
  return mql
}

const realMatchMedia = window.matchMedia
afterEach(() => {
  window.matchMedia = realMatchMedia
})

describe("useIsMobile", () => {
  it("is false on a desktop-width viewport", () => {
    mockMatchMedia(false)
    const { result } = renderHook(() => useIsMobile())
    expect(result.current).toBe(false)
  })

  it("is true on a phone-width viewport", () => {
    mockMatchMedia(true)
    const { result } = renderHook(() => useIsMobile())
    expect(result.current).toBe(true)
  })

  it("updates live when the viewport crosses the breakpoint", () => {
    const mql = mockMatchMedia(false)
    const { result } = renderHook(() => useIsMobile())
    expect(result.current).toBe(false)
    act(() => mql.set(true))
    expect(result.current).toBe(true)
    act(() => mql.set(false))
    expect(result.current).toBe(false)
  })

  it("unsubscribes on unmount", () => {
    const mql = mockMatchMedia(true)
    const removeSpy = vi.spyOn(mql, "removeEventListener")
    const { unmount } = renderHook(() => useIsMobile())
    unmount()
    expect(removeSpy).toHaveBeenCalled()
  })
})
