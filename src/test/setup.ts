import "@testing-library/jest-dom/vitest"

// jsdom ships no ResizeObserver, but Radix primitives (e.g. RadioGroupItem's indicator,
// via @radix-ui/react-use-size) construct one on mount. Stub a no-op implementation so
// Radix-based components (Dialog, RadioGroup, ...) can render under jsdom.
if (typeof globalThis.ResizeObserver === "undefined") {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.ResizeObserver = ResizeObserverStub
}

// jsdom has no pointer-capture or scroll implementation, but Radix primitives
// (Tooltip, DropdownMenu, ...) call these during pointer interaction. Stub them
// as no-ops so Radix components can open/close under jsdom.
if (typeof Element !== "undefined" && !("hasPointerCapture" in Element.prototype)) {
  // @ts-expect-error minimal jsdom stub
  Element.prototype.hasPointerCapture = () => false
}
if (typeof Element !== "undefined" && !("setPointerCapture" in Element.prototype)) {
  // @ts-expect-error minimal jsdom stub
  Element.prototype.setPointerCapture = () => {}
}
if (typeof Element !== "undefined" && !("releasePointerCapture" in Element.prototype)) {
  // @ts-expect-error minimal jsdom stub
  Element.prototype.releasePointerCapture = () => {}
}
if (typeof Element !== "undefined" && !("scrollIntoView" in Element.prototype)) {
  // @ts-expect-error minimal jsdom stub
  Element.prototype.scrollIntoView = () => {}
}

// jsdom ships no matchMedia, but the responsive layout (useIsMobile) queries it.
// Default to a desktop-sized, non-matching stub so component tests render the
// desktop layout unless they explicitly override window.matchMedia to simulate a
// phone. Listener methods are real enough for useIsMobile's subscribe/cleanup.
if (typeof window !== "undefined" && typeof window.matchMedia !== "function") {
  window.matchMedia = (queryStr: string) =>
    ({
      matches: false,
      media: queryStr,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList
}
