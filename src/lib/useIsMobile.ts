import { useEffect, useState } from "react"

/** Viewport width below which the app switches to its touch-first layout.
 * Matches Tailwind's `sm` breakpoint (640px): `max-sm:` CSS overrides and this
 * hook stay in lockstep, so the JS-driven and CSS-driven responsive behavior
 * flip at exactly the same width. */
export const MOBILE_MEDIA_QUERY = "(max-width: 639px)"

function query(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false
  }
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches
}

/** True when the viewport is phone-sized. Subscribes to viewport changes so the
 * layout re-flows live on rotation / resize. SSR-safe (returns false when there
 * is no `window`/`matchMedia`, e.g. under jsdom without the stub). */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(query)

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return
    }
    const mql = window.matchMedia(MOBILE_MEDIA_QUERY)
    const onChange = () => setIsMobile(mql.matches)
    // Re-sync once on mount in case the viewport changed between the initial
    // render and the effect firing.
    onChange()
    mql.addEventListener("change", onChange)
    return () => mql.removeEventListener("change", onChange)
  }, [])

  return isMobile
}
