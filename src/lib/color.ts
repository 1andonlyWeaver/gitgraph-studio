/**
 * Parse a user-entered color into a canonical lowercase `#rrggbb` string, or
 * `null` when invalid. Accepts hex (`#rgb` / `#rrggbb`) and `rgb(r, g, b)` only.
 * Alpha and non-hex/rgb color spaces are rejected so every stored/exported branch
 * color stays a portable sRGB hex value (see the export-portability note in
 * src/render/exportImage.ts). Since alpha is unsupported, rgb→hex is lossless.
 */
export function parseColor(input: string): string | null {
  const s = input.trim().toLowerCase()

  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(s)
  if (hex) {
    const h = hex[1]
    const full = h.length === 3 ? h[0] + h[0] + h[1] + h[1] + h[2] + h[2] : h
    return `#${full}`
  }

  const rgb = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/.exec(s)
  if (rgb) {
    const parts = [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])]
    if (parts.some((n) => n > 255)) return null
    return `#${parts.map((n) => n.toString(16).padStart(2, "0")).join("")}`
  }

  return null
}

export function isValidColor(input: string): boolean {
  return parseColor(input) !== null
}
