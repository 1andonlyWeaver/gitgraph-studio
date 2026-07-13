import { describe, expect, it } from "vitest"
import type { GraphModel } from "./types"
import { createBranch, createInitialModel, setBranchColor } from "./operations"
import { APP_TAG, SCHEMA_VERSION, deserializeGraph, InvalidGraphError, serializeGraph } from "./serialize"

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

const valid = serializeGraph(model)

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

describe("deserializeGraph", () => {
  it("round-trips a valid graph and drops selection", () => {
    const back = deserializeGraph(valid)
    expect(back.branches).toEqual(model.branches)
    expect(back.commits).toEqual(model.commits)
    expect(back.orientation).toBe("vertical")
    expect(back.title).toBe("Demo")
    expect(back.selectedCommitId).toBeUndefined()
  })

  it("regenerates commit ids to c1..cN and rewrites fromCommit", () => {
    const shuffled = { ...valid, commits: valid.commits.map((c, i) => ({ ...c, id: `x${i}` })),
      branches: [{ name: "main" }, { name: "feature", from: "main", fromCommit: "x0" }] }
    const back = deserializeGraph(shuffled)
    expect(back.commits.map((c) => c.id)).toEqual(["c1", "c2", "c3"])
    expect(back.branches[1].fromCommit).toBe("c1")
  })

  it.each([
    ["not an object", 42],
    ["wrong app tag", { ...valid, app: "evil" }],
    ["unsupported version", { ...valid, v: 999 }],
    ["bad orientation", { ...valid, orientation: "diagonal" }],
    ["branches not array", { ...valid, branches: {} }],
    ["empty commits", { ...valid, commits: [] }],
    ["no root branch", { ...valid, branches: [{ name: "feature", from: "main", fromCommit: "c1" }] }],
    ["duplicate branch name", { ...valid, branches: [{ name: "main" }, { name: "main" }] }],
    ["dangling branch.from", { ...valid,
      branches: [{ name: "main" }, { name: "feature", from: "ghost", fromCommit: "c1" }] }],
    ["numeric commit id", { ...valid, commits: [{ ...valid.commits[0], id: 1 }] }],
    ["duplicate commit id", { ...valid,
      commits: [valid.commits[0], { ...valid.commits[0] }] }],
    ["commit on unknown branch", { ...valid,
      commits: [{ id: "c1", branch: "ghost", subject: "x", kind: "normal" }] }],
    ["null subject", { ...valid,
      commits: [{ id: "c1", branch: "main", subject: null, kind: "normal" }] }],
    ["self-merge", { ...valid,
      commits: [
        { id: "c1", branch: "main", subject: "x", kind: "normal" },
        { id: "c2", branch: "main", subject: "m", kind: "merge", mergeFrom: "main" },
      ] }],
    ["merge from unknown branch", { ...valid,
      commits: [
        { id: "c1", branch: "main", subject: "x", kind: "normal" },
        { id: "c2", branch: "main", subject: "m", kind: "merge", mergeFrom: "ghost" },
      ] }],
    ["causally invalid order", { ...valid,
      branches: [{ name: "main" }, { name: "feature", from: "main", fromCommit: "c9" }],
      commits: [
        { id: "c9x", branch: "feature", subject: "before origin", kind: "normal" },
        { id: "c1", branch: "main", subject: "x", kind: "normal" },
      ] }],
    ["branch with no commits", { ...valid,
      branches: [{ name: "main" }, { name: "feature", from: "main", fromCommit: "c1" }],
      commits: [{ id: "c1", branch: "main", subject: "x", kind: "normal" }] }],
    ["non-root branch missing fromCommit", { ...valid,
      branches: [{ name: "main" }, { name: "feature", from: "main" }],
      commits: [
        { id: "c1", branch: "main", subject: "x", kind: "normal" },
        { id: "c2", branch: "feature", subject: "y", kind: "normal" },
      ] }],
    ["root branch with spurious fromCommit", { ...valid,
      branches: [{ name: "main", fromCommit: "c1" }, { name: "feature", from: "main", fromCommit: "c1" }],
      commits: [
        { id: "c1", branch: "main", subject: "x", kind: "normal" },
        { id: "c2", branch: "feature", subject: "y", kind: "normal" },
      ] }],
  ])("rejects: %s", (_label, bad) => {
    expect(() => deserializeGraph(bad)).toThrow(InvalidGraphError)
  })

  it("strips unknown keys from the envelope, branches, and commits", () => {
    const dirty = {
      ...valid, hacked: true,
      branches: [{ name: "main", hacked: 1 }],
      commits: [{ id: "c1", branch: "main", subject: "x", kind: "normal", hacked: 1 }],
    }
    const back = deserializeGraph(dirty)
    expect(back).not.toHaveProperty("hacked")
    expect(back.branches[0]).toEqual({ name: "main" })
    expect(back.commits[0]).toEqual({ id: "c1", branch: "main", subject: "x", kind: "normal" })
  })
})

describe("color serialization", () => {
  it("round-trips a branch color override", () => {
    const base = createBranch(createInitialModel(), {
      branchName: "feature",
      fromCommitId: "c1",
      firstCommitMessage: "x",
    })
    const withColor = setBranchColor(base, { name: "feature", color: "#ff0000" })
    const restored = deserializeGraph(JSON.parse(JSON.stringify(serializeGraph(withColor))))
    expect(restored.branches.find((b) => b.name === "feature")?.color).toBe("#ff0000")
  })

  it("normalizes a stored color on the way in", () => {
    const payload = {
      app: "gitgraph-studio",
      v: 1,
      orientation: "vertical",
      branches: [{ name: "main", color: "#FFF" }],
      commits: [{ id: "c1", branch: "main", subject: "x", kind: "normal" }],
    }
    const restored = deserializeGraph(payload)
    expect(restored.branches[0].color).toBe("#ffffff")
  })

  it("rejects an invalid stored color", () => {
    const payload = {
      app: "gitgraph-studio",
      v: 1,
      orientation: "vertical",
      branches: [{ name: "main", color: "not-a-color" }],
      commits: [{ id: "c1", branch: "main", subject: "x", kind: "normal" }],
    }
    expect(() => deserializeGraph(payload)).toThrow(/invalid color/i)
  })
})
