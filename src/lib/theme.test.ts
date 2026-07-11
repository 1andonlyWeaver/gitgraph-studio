import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { applyTheme, getInitialTheme } from "./theme"

describe("theme", () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove("dark")
  })
  afterEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove("dark")
  })

  describe("getInitialTheme", () => {
    it("defaults to light when nothing is stored", () => {
      expect(getInitialTheme()).toBe("light")
    })

    it("reads a stored 'dark' preference", () => {
      localStorage.setItem("theme", "dark")
      expect(getInitialTheme()).toBe("dark")
    })

    it("reads a stored 'light' preference", () => {
      localStorage.setItem("theme", "light")
      expect(getInitialTheme()).toBe("light")
    })

    it("falls back to light for a garbage stored value", () => {
      localStorage.setItem("theme", "not-a-theme")
      expect(getInitialTheme()).toBe("light")
    })
  })

  describe("applyTheme", () => {
    it("adds the dark class and persists 'dark'", () => {
      applyTheme("dark")
      expect(document.documentElement.classList.contains("dark")).toBe(true)
      expect(localStorage.getItem("theme")).toBe("dark")
    })

    it("removes the dark class and persists 'light'", () => {
      document.documentElement.classList.add("dark")
      applyTheme("light")
      expect(document.documentElement.classList.contains("dark")).toBe(false)
      expect(localStorage.getItem("theme")).toBe("light")
    })
  })
})
