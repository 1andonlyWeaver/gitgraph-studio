import { afterEach, describe, expect, it } from "vitest"
import { serializeGraph } from "@/model/serialize"
import type { GraphModel } from "@/model/types"
import { consumeHandoffGraph, graphBaseName, graphToJsonBlob, readGraphFile, stashGraphForNewTab } from "./graphFile"

const model: GraphModel = {
  branches: [{ name: "main" }],
  commits: [{ id: "c1", branch: "main", subject: "first", kind: "normal" }],
  selectedCommitId: undefined,
  orientation: "vertical",
  title: "My Graph!",
}

afterEach(() => localStorage.clear())

describe("graphBaseName", () => {
  it("slugifies the title", () => expect(graphBaseName(model)).toBe("my-graph"))
  it("falls back to gitgraph when untitled", () =>
    expect(graphBaseName({ ...model, title: undefined })).toBe("gitgraph"))
})

describe("graphToJsonBlob + readGraphFile", () => {
  it("round-trips a model through a file", async () => {
    const blob = graphToJsonBlob(model)
    const file = new File([await blob.text()], "g.json", { type: "application/json" })
    const back = await readGraphFile(file)
    expect(back.commits).toEqual(model.commits)
    expect(back.title).toBe("My Graph!")
  })

  it("rejects a non-JSON file", async () => {
    await expect(readGraphFile(new File(["nonsense{"], "g.json"))).rejects.toBeTruthy()
  })
})

describe("new-tab handoff", () => {
  it("stashes and consumes a graph exactly once", () => {
    stashGraphForNewTab(model)
    expect(consumeHandoffGraph()?.title).toBe("My Graph!")
    expect(consumeHandoffGraph()).toBeNull() // consumed
  })

  it("ignores a stale handoff entry", () => {
    localStorage.setItem("gitgraph:import-handoff", JSON.stringify({ at: 0, graph: serializeGraph(model) }))
    expect(consumeHandoffGraph()).toBeNull()
  })
})
