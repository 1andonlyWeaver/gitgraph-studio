import type { GraphModel } from "@/model/types"
import { ROBOTO_MONO_FONT_FACE_CSS } from "./fontFace"
import { renderModel, type SurfaceColors } from "./renderModel"

/** Caller-supplied view options that must match the on-screen canvas exactly. */
export interface RenderView {
  branchColors?: Map<string, string>
  showNotes?: boolean
  showTags?: boolean
}

/** Paint a CSS color onto a 1px canvas and read the pixel back as an sRGB
 *  rgb()/rgba() string. A cross-engine way to normalize any valid color — modern
 *  engines keep the theme's colors in oklch() through getComputedStyle, and an
 *  oklch() fill would render in current browsers but not in older SVG viewers, so
 *  exports carry portable rgb/rgba instead. Alpha is preserved. */
function toSrgb(cssColor: string): string {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext("2d")
  if (!ctx) return cssColor
  ctx.clearRect(0, 0, 1, 1)
  ctx.fillStyle = cssColor
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
  return a === 255 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${+(a / 255).toFixed(3)})`
}

/** Resolve a CSS custom property to a concrete, portable sRGB rgb()/rgba() string,
 *  capturing the current theme (light/dark) and preserving alpha. A probe element
 *  resolves the var to the theme's computed color; `toSrgb` then normalizes it. */
function resolveVar(token: string): string {
  const probe = document.createElement("span")
  probe.style.color = `var(${token})`
  probe.style.position = "absolute"
  probe.style.pointerEvents = "none"
  document.documentElement.appendChild(probe)
  const value = getComputedStyle(probe).color
  probe.remove()
  return toSrgb(value)
}

export function resolveSurfaceColors(): { colors: SurfaceColors; background: string } {
  return {
    colors: {
      card: resolveVar("--card"),
      muted: resolveVar("--muted"),
      mutedForeground: resolveVar("--muted-foreground"),
      border: resolveVar("--border"),
      foreground: resolveVar("--foreground"),
    },
    background: resolveVar("--background"),
  }
}

/** Pure: render a static, self-contained SVG from explicit colors (no DOM probing). */
export function buildExportSvgWith(
  model: GraphModel,
  colors: SurfaceColors,
  background: string,
  fontFaceCss: string,
  view: RenderView = {},
): SVGSVGElement {
  const container = document.createElement("div")
  renderModel(container, { ...model, selectedCommitId: undefined }, () => {}, undefined, {
    colors,
    background,
    interactive: false,
    fontFaceCss,
    branchColors: view.branchColors,
    showNotes: view.showNotes,
    showTags: view.showTags,
  })
  return container.querySelector("svg")!
}

export function exportSvgStringWith(
  model: GraphModel,
  colors: SurfaceColors,
  background: string,
  fontFaceCss: string,
  view: RenderView = {},
): string {
  const svg = buildExportSvgWith(model, colors, background, fontFaceCss, view)
  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(svg)}`
}

/** Live-DOM convenience: resolve the current theme + embed the font. */
export function buildExportSvg(model: GraphModel, view: RenderView = {}): SVGSVGElement {
  const { colors, background } = resolveSurfaceColors()
  return buildExportSvgWith(model, colors, background, ROBOTO_MONO_FONT_FACE_CSS, view)
}

export function exportSvgString(model: GraphModel, view: RenderView = {}): string {
  const { colors, background } = resolveSurfaceColors()
  return exportSvgStringWith(model, colors, background, ROBOTO_MONO_FONT_FACE_CSS, view)
}

export function exportPngBlob(model: GraphModel, view: RenderView = {}, scale = 2): Promise<Blob> {
  const svg = buildExportSvg(model, view)
  const width = Number(svg.getAttribute("width"))
  const height = Number(svg.getAttribute("height"))
  const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement("canvas")
      canvas.width = Math.ceil(width * scale)
      canvas.height = Math.ceil(height * scale)
      const ctx = canvas.getContext("2d")
      if (!ctx) return reject(new Error("no 2d context"))
      ctx.scale(scale, scale)
      ctx.drawImage(img, 0, 0)
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("toBlob returned null"))), "image/png")
    }
    img.onerror = () => reject(new Error("SVG image load failed"))
    img.src = svgUrl
  })
}
