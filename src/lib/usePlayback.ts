import { useCallback, useEffect, useState } from "react"

/** Ephemeral playback (presentation) state: whether playback is active and how many
 *  commits are currently revealed. `step` is 1-based (1..total). Layout/reveal live in
 *  the renderer; this hook only owns the transport state. */
export interface Playback {
  active: boolean
  /** Number of commits revealed, 1..total. */
  step: number
  total: number
  canPrev: boolean
  canNext: boolean
  /** Enter playback at the first commit. No-op when there is nothing to play. */
  start: () => void
  exit: () => void
  next: () => void
  prev: () => void
  restart: () => void
}

export function usePlayback(total: number): Playback {
  const [active, setActive] = useState(false)
  const [step, setStep] = useState(1)

  // Keep step in [1, total] as total changes; drop out of playback if nothing is left.
  useEffect(() => {
    if (total <= 0) {
      setActive(false)
      return
    }
    setStep((s) => Math.min(Math.max(s, 1), total))
  }, [total])

  const start = useCallback(() => {
    if (total <= 0) return
    setStep(1)
    setActive(true)
  }, [total])
  const exit = useCallback(() => setActive(false), [])
  const next = useCallback(() => setStep((s) => Math.min(s + 1, total)), [total])
  const prev = useCallback(() => setStep((s) => Math.max(s - 1, 1)), [])
  const restart = useCallback(() => setStep(1), [])

  return {
    active,
    step,
    total,
    canPrev: step > 1,
    canNext: step < total,
    start,
    exit,
    next,
    prev,
    restart,
  }
}
