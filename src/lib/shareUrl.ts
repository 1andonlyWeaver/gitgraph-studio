import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from "lz-string"
import { deserializeGraph, serializeGraph } from "@/model/serialize"
import type { GraphModel } from "@/model/types"

export const HASH_PREFIX = "#g="
/** Soft ceiling on encoded payload length. Browsers hold far more, but some chat
 *  apps truncate ~2 KB; above this we steer the user to file export. */
export const MAX_SHARE_PAYLOAD = 8192

/** Absolute origin + Vite base ("/gitgraph-studio/") — the app's canonical URL. */
export function baseAppUrl(): string {
  return new URL(import.meta.env.BASE_URL, location.origin).href
}

export function encodeGraphToHash(model: GraphModel): { url: string; payload: string; tooLarge: boolean } {
  const payload = compressToEncodedURIComponent(JSON.stringify(serializeGraph(model)))
  return { url: `${baseAppUrl()}${HASH_PREFIX}${payload}`, payload, tooLarge: payload.length > MAX_SHARE_PAYLOAD }
}

export function decodeGraphFromHash(hash: string): GraphModel | null {
  if (!hash.startsWith(HASH_PREFIX)) return null
  const payload = hash.slice(HASH_PREFIX.length)
  if (!payload) return null
  try {
    const json = decompressFromEncodedURIComponent(payload)
    if (!json) return null
    return deserializeGraph(JSON.parse(json))
  } catch {
    return null
  }
}
