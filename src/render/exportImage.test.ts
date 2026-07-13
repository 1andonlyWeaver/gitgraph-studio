import { describe, expect, it } from "vitest"
import { createInitialModel } from "@/model/operations"
import type { GraphModel } from "@/model/types"
import { buildExportSvgWith, exportSvgString, exportSvgStringWith } from "./exportImage"

const model: GraphModel = {
  branches: [{ name: "main" }],
  commits: [{ id: "c1", branch: "main", subject: "hi", kind: "normal", tag: "v1" }],
  selectedCommitId: "c1", // should be ignored (no selection ring in export)
  orientation: "vertical",
}
const colors = {
  card: "rgb(1,2,3)", muted: "rgb(4,5,6)", mutedForeground: "rgb(7,8,9)",
  border: "rgb(10,11,12)", foreground: "rgb(13,14,15)",
}

describe("image export builder", () => {
  it("builds a self-contained SVG: bg, font, resolved colors, no var()", () => {
    const svg = buildExportSvgWith(model, colors, "rgb(20,20,20)", "@font-face{font-family:'Roboto Mono';}")
    const markup = svg.outerHTML
    expect(markup).not.toContain("var(--")
    expect(svg.querySelector("rect")?.getAttribute("fill")).toBe("rgb(20,20,20)")
    expect(svg.querySelector("defs style")?.textContent).toContain("@font-face")
  })

  it("drops the selection ring (no stroke on the dot)", () => {
    const svg = buildExportSvgWith(model, colors, "rgb(20,20,20)", "")
    expect(svg.querySelector("circle")?.getAttribute("stroke")).toBeNull()
  })

  it("serializes to an XML string", () => {
    const str = exportSvgStringWith(model, colors, "rgb(20,20,20)", "")
    expect(str.startsWith("<?xml")).toBe(true)
    expect(str).toContain("<svg")
  })
})

describe("export view options", () => {
  it("omits a tag from the exported SVG when showTags is false", () => {
    const base = createInitialModel()
    const tagged = {
      ...base,
      commits: base.commits.map((c) => (c.id === "c1" ? { ...c, tag: "v9.9" } : c)),
    }
    expect(exportSvgString(tagged, { showTags: false })).not.toContain("v9.9")
    expect(exportSvgString(tagged)).toContain("v9.9")
  })

  it("uses a provided branchColors map for exported dots", () => {
    const svg = exportSvgString(createInitialModel(), { branchColors: new Map([["main", "#123456"]]) })
    expect(svg).toContain("#123456")
  })
})
