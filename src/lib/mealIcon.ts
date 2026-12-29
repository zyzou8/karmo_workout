/** Meal icons: a small SVG drawn by Gemini, or a JPEG thumbnail of the user's own photo. */

const SVG_MAX = 8000
const JPEG_MAX = 16000 // ~12 KB thumbnail, base64

const ALLOWED_TAGS = new Set(['svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'polygon', 'polyline', 'line', 'defs', 'lineargradient', 'radialgradient', 'stop'])

/** Returns a safe SVG string, or '' when the input contains anything outside a small drawing subset. */
export function cleanSvg(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  const m = raw.match(/<svg[\s\S]*<\/svg>/i)
  if (!m) return ''
  const svg = m[0].trim()
  if (svg.length > SVG_MAX) return ''
  // No scripts, links, external refs, text, images, event handlers or CSS.
  if (/<\s*(script|style|foreignobject|image|text|use|a|iframe)\b|\bon\w+\s*=|href|javascript:|url\s*\(|<!|<\?/i.test(svg)) return ''
  for (const tag of svg.matchAll(/<\/?\s*([a-zA-Z][\w-]*)/g)) {
    if (!ALLOWED_TAGS.has(tag[1].toLowerCase())) return ''
  }
  return svg
}

/** A post/meal icon: a clean SVG, or a small JPEG data URI. Anything else is dropped. */
export function cleanIcon(raw: unknown): string {
  if (typeof raw !== 'string' || !raw) return ''
  if (raw.startsWith('data:image/jpeg;base64,')) {
    const b64 = raw.slice('data:image/jpeg;base64,'.length)
    return raw.length <= JPEG_MAX && /^[A-Za-z0-9+/]+=*$/.test(b64) ? raw : ''
  }
  return cleanSvg(raw)
}
