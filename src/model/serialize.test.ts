import { describe, expect, it } from "vitest"
import type { GraphModel } from "./types"
import { APP_TAG, SCHEMA_VERSION, serializeGraph } from "./serialize"

const model: GraphModel = {
  branches: [
    { name: "main" },
    { name: "feature", from: "main", fromCommit: "c1" },
  ],
  commits: [
    { id: "c1", branch: "main", subject: "first", kind: "normal" },
    { id: "c2", branch: "feature", subject: "work", kind: "normal", tag: "v1", body: "note" },
    { id: "c3", branch: "main", subject: "Merge branch 'feature'", kind: "merge", mergeFrom: "feature" },
  ],
  selectedCommitId: "c2",
  orientation: "vertical",
  title: "Demo",
}

describe("serializeGraph", () => {
  it("emits the versioned envelope and drops view state", () => {
    const out = serializeGraph(model)
    expect(out.app).toBe(APP_TAG)
    expect(out.v).toBe(SCHEMA_VERSION)
    expect(out.title).toBe("Demo")
    expect(out.orientation).toBe("vertical")
    expect(out).not.toHaveProperty("selectedCommitId")
  })

  it("keeps only known branch/commit fields", () => {
    const out = serializeGraph(model)
    expect(out.branches).toEqual([
      { name: "main" },
      { name: "feature", from: "main", fromCommit: "c1" },
    ])
    expect(out.commits[1]).toEqual({
      id: "c2", branch: "feature", subject: "work", kind: "normal", tag: "v1", body: "note",
    })
    expect(out.commits[2]).toEqual({
      id: "c3", branch: "main", subject: "Merge branch 'feature'", kind: "merge", mergeFrom: "feature",
    })
  })

  it("omits absent optional fields entirely", () => {
    const out = serializeGraph({ ...model, title: undefined })
    expect(out).not.toHaveProperty("title")
    expect(out.commits[0]).toEqual({ id: "c1", branch: "main", subject: "first", kind: "normal" })
  })
})
