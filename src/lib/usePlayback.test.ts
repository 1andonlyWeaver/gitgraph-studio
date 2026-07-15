import { act, renderHook } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { usePlayback } from "./usePlayback"

describe("usePlayback", () => {
  it("is inactive until started", () => {
    const { result } = renderHook(() => usePlayback(5))
    expect(result.current.active).toBe(false)
    expect(result.current.total).toBe(5)
  })

  it("starts at step 1 and activates", () => {
    const { result } = renderHook(() => usePlayback(5))
    act(() => result.current.start())
    expect(result.current.active).toBe(true)
    expect(result.current.step).toBe(1)
    expect(result.current.canPrev).toBe(false)
    expect(result.current.canNext).toBe(true)
  })

  it("advances and retreats within bounds", () => {
    const { result } = renderHook(() => usePlayback(3))
    act(() => result.current.start())
    act(() => result.current.next())
    expect(result.current.step).toBe(2)
    act(() => result.current.next())
    act(() => result.current.next()) // clamp at total
    expect(result.current.step).toBe(3)
    expect(result.current.canNext).toBe(false)
    act(() => result.current.prev())
    expect(result.current.step).toBe(2)
  })

  it("prev clamps at 1", () => {
    const { result } = renderHook(() => usePlayback(3))
    act(() => result.current.start())
    act(() => result.current.prev())
    expect(result.current.step).toBe(1)
    expect(result.current.canPrev).toBe(false)
  })

  it("restart returns to step 1", () => {
    const { result } = renderHook(() => usePlayback(4))
    act(() => result.current.start())
    act(() => result.current.next())
    act(() => result.current.next())
    act(() => result.current.restart())
    expect(result.current.step).toBe(1)
  })

  it("exit deactivates", () => {
    const { result } = renderHook(() => usePlayback(4))
    act(() => result.current.start())
    act(() => result.current.exit())
    expect(result.current.active).toBe(false)
  })

  it("re-clamps step when total shrinks", () => {
    const { result, rerender } = renderHook(({ total }) => usePlayback(total), {
      initialProps: { total: 5 },
    })
    act(() => result.current.start())
    act(() => result.current.next())
    act(() => result.current.next())
    act(() => result.current.next()) // step 4
    expect(result.current.step).toBe(4)
    rerender({ total: 2 })
    expect(result.current.step).toBe(2)
  })

  it("start is a no-op when there is nothing to play", () => {
    const { result } = renderHook(() => usePlayback(0))
    act(() => result.current.start())
    expect(result.current.active).toBe(false)
  })
})
