// `?inline` forces Vite to base64-embed each woff2 as a data: URI at build time
// (the latin files exceed the 4 KB inline limit, so a plain import would emit a
// fetch-required path). Only the latin subset is imported — git text is ASCII —
// and only the weights/styles the renderer actually uses: 400 normal, 400 italic
// (body/note chips), 700 (badge glyph). Embedding keeps the SVG self-contained so
// PNG rasterization neither loses the font nor taints the canvas.
import mono400 from "@fontsource/roboto-mono/files/roboto-mono-latin-400-normal.woff2?inline"
import mono400i from "@fontsource/roboto-mono/files/roboto-mono-latin-400-italic.woff2?inline"
import mono700 from "@fontsource/roboto-mono/files/roboto-mono-latin-700-normal.woff2?inline"

/** @font-face CSS (family "Roboto Mono", matching renderModel.ts) for embedding in exported SVG. */
export const ROBOTO_MONO_FONT_FACE_CSS = [
  `@font-face{font-family:'Roboto Mono';font-style:normal;font-weight:400;src:url(${mono400}) format('woff2');}`,
  `@font-face{font-family:'Roboto Mono';font-style:italic;font-weight:400;src:url(${mono400i}) format('woff2');}`,
  `@font-face{font-family:'Roboto Mono';font-style:normal;font-weight:700;src:url(${mono700}) format('woff2');}`,
].join("\n")
