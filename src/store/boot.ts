import { consumeHandoffGraph } from "@/lib/graphFile"
import { decodeGraphFromHash, HASH_PREFIX } from "@/lib/shareUrl"
import type { GraphModel } from "@/model/types"

/**
 * Compute the graph to seed at app startup: a #g= share link (honored once, then
 * stripped) or a one-time file-import handoff, else undefined. Synchronous so the
 * seed is present before first paint. Side effects (hash strip, handoff consume)
 * run here — call exactly once from main.tsx module scope, never inside React
 * (StrictMode double-invokes React initializers/effects).
 */
export function readInitialModel(): GraphModel | undefined {
  if (typeof window === "undefined") return undefined

  const hash = window.location.hash
  if (hash.startsWith(HASH_PREFIX)) {
    const model = decodeGraphFromHash(hash)
    window.history.replaceState(null, "", window.location.pathname + window.location.search)
    return model ?? undefined
  }

  return consumeHandoffGraph() ?? undefined
}
