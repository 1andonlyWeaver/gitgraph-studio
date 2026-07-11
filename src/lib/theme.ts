export type Theme = "light" | "dark"

const STORAGE_KEY = "theme"

/** Reads the persisted theme preference, defaulting to "light". Safe to call without a DOM. */
export function getInitialTheme(): Theme {
  if (typeof localStorage === "undefined") return "light"
  return localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light"
}

/** Toggles the `dark` class on the document root and persists the choice. No-op without a DOM. */
export function applyTheme(theme: Theme): void {
  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("dark", theme === "dark")
  }
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(STORAGE_KEY, theme)
  }
}
