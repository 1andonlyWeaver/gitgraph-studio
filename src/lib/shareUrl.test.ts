import { describe, expect, it } from "vitest"
import type { GraphModel } from "@/model/types"
import { decodeGraphFromHash, encodeGraphToHash, MAX_SHARE_PAYLOAD } from "./shareUrl"

const model: GraphModel = {
  branches: [{ name: "main" }],
  commits: [{ id: "c1", branch: "main", subject: "first", kind: "normal" }],
  selectedCommitId: undefined,
  orientation: "vertical",
}

describe("share URL codec", () => {
  it("round-trips a model through encode → decode", () => {
    const { url } = encodeGraphToHash(model)
    const hash = url.slice(url.indexOf("#"))
    const back = decodeGraphFromHash(hash)
    expect(back).toEqual(model)
  })

  it("produces a #g= URL on the current origin", () => {
    const { url } = encodeGraphToHash(model)
    expect(url.startsWith(location.origin)).toBe(true)
    expect(url).toContain("#g=")
  })

  it("flags oversized graphs but still returns a URL", () => {
    const big: GraphModel = {
      branches: [{ name: "main" }],
      commits: Array.from({ length: 5000 }, (_, i) => ({
        id: `c${i + 1}`, branch: "main", subject: `commit number ${i} with some text`, kind: "normal" as const,
      })),
      selectedCommitId: undefined,
      orientation: "vertical",
    }
    const { payload, tooLarge } = encodeGraphToHash(big)
    expect(payload.length).toBeGreaterThan(MAX_SHARE_PAYLOAD)
    expect(tooLarge).toBe(true)
  })

  it("returns null for a non-#g= or garbage hash", () => {
    expect(decodeGraphFromHash("#other")).toBeNull()
    expect(decodeGraphFromHash("#g=not-valid-lz")).toBeNull()
  })
})
