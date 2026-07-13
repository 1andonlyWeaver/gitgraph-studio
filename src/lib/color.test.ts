import { describe, expect, it } from "vitest"
import { isValidColor, parseColor } from "./color"

describe("parseColor", () => {
  it("normalizes 3-digit hex to lowercase #rrggbb", () => {
    expect(parseColor("#FFF")).toBe("#ffffff")
    expect(parseColor("#0aF")).toBe("#00aaff")
  })

  it("normalizes 6-digit hex to lowercase", () => {
    expect(parseColor("#1A2B3C")).toBe("#1a2b3c")
  })

  it("converts rgb() to canonical hex", () => {
    expect(parseColor("rgb(255, 0, 128)")).toBe("#ff0080")
    expect(parseColor("rgb(0,0,0)")).toBe("#000000")
  })

  it("trims surrounding whitespace", () => {
    expect(parseColor("  #abcdef  ")).toBe("#abcdef")
  })

  it("rejects rgba / alpha", () => {
    expect(parseColor("rgba(0, 0, 0, 0.5)")).toBeNull()
  })

  it("rejects out-of-range rgb channels", () => {
    expect(parseColor("rgb(300, 0, 0)")).toBeNull()
  })

  it("rejects non-hex/rgb spaces and garbage", () => {
    expect(parseColor("hsl(0, 0%, 0%)")).toBeNull()
    expect(parseColor("oklch(0.5 0.1 200)")).toBeNull()
    expect(parseColor("banana")).toBeNull()
    expect(parseColor("#12")).toBeNull()
    expect(parseColor("")).toBeNull()
  })

  it("isValidColor mirrors parseColor", () => {
    expect(isValidColor("#fff")).toBe(true)
    expect(isValidColor("nope")).toBe(false)
  })
})
