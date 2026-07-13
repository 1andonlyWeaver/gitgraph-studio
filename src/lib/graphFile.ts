import { deserializeGraph, serializeGraph } from "@/model/serialize"
import type { GraphModel } from "@/model/types"
import { baseAppUrl } from "./shareUrl"

const HANDOFF_KEY = "gitgraph:import-handoff"
const HANDOFF_MAX_AGE_MS = 30_000

/** Slug (no extension) for a download filename, derived from the title. */
export function graphBaseName(model: GraphModel): string {
  const slug = (model.title ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
  return slug || "gitgraph"
}

export function graphToJsonBlob(model: GraphModel): Blob {
  return new Blob([JSON.stringify(serializeGraph(model), null, 2)], { type: "application/json" })
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function downloadGraphJson(model: GraphModel): void {
  downloadBlob(graphToJsonBlob(model), `${graphBaseName(model)}.json`)
}

/** Read + validate a picked file. Rejects on bad JSON or an invalid graph. */
export async function readGraphFile(file: File): Promise<GraphModel> {
  return deserializeGraph(JSON.parse(await file.text()))
}

export function stashGraphForNewTab(model: GraphModel): void {
  localStorage.setItem(HANDOFF_KEY, JSON.stringify({ at: Date.now(), graph: serializeGraph(model) }))
}

/** Read + clear the one-time handoff entry, ignoring stale/invalid ones. */
export function consumeHandoffGraph(): GraphModel | null {
  const raw = localStorage.getItem(HANDOFF_KEY)
  if (raw === null) return null
  localStorage.removeItem(HANDOFF_KEY)
  try {
    const entry = JSON.parse(raw)
    if (!entry || typeof entry.at !== "number" || Date.now() - entry.at > HANDOFF_MAX_AGE_MS) return null
    return deserializeGraph(entry.graph)
  } catch {
    return null
  }
}

/** Stash the graph and open a fresh tab that seeds it at boot. Returns false if the
 *  browser blocked the pop-up. No `noopener` so the return value is meaningful — the
 *  tab is our own same-origin app, so `window.opener` access is not a concern. */
export function openGraphInNewTab(model: GraphModel): boolean {
  stashGraphForNewTab(model)
  const tab = window.open(baseAppUrl(), "_blank")
  if (tab === null) {
    localStorage.removeItem(HANDOFF_KEY) // pop-up blocked; don't leave a stale handoff
    return false
  }
  return true
}
