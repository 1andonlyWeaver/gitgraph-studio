import { afterEach, describe, expect, it } from "vitest"
import { encodeGraphToHash } from "@/lib/shareUrl"
import { stashGraphForNewTab } from "@/lib/graphFile"
import type { GraphModel } from "@/model/types"
import { readInitialModel } from "./boot"

const model: GraphModel = {
  branches: [{ name: "main" }],
  commits: [{ id: "c1", branch: "main", subject: "seeded", kind: "normal" }],
  selectedCommitId: undefined,
  orientation: "vertical",
}

afterEach(() => {
  localStorage.clear()
  window.history.replaceState(null, "", "/")
})

describe("readInitialModel", () => {
  it("decodes a #g= share link and strips the hash", () => {
    const { url } = encodeGraphToHash(model)
    window.location.hash = url.slice(url.indexOf("#"))
    const seed = readInitialModel()
    expect(seed?.commits[0].subject).toBe("seeded")
    expect(window.location.hash).toBe("")
  })

  it("consumes a file-import handoff when there is no hash", () => {
    stashGraphForNewTab(model)
    expect(readInitialModel()?.commits[0].subject).toBe("seeded")
  })

  it("returns undefined with neither hash nor handoff", () => {
    expect(readInitialModel()).toBeUndefined()
  })

  it("returns undefined and strips the hash for a garbage link", () => {
    window.location.hash = "#g=broken"
    expect(readInitialModel()).toBeUndefined()
    expect(window.location.hash).toBe("")
  })
})
