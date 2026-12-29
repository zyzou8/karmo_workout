import { NextResponse } from 'next/server'
import { generateContent, GEMINI_MODEL } from '@/lib/gemini'
import { currentUser } from '@/lib/server/session'
import { cleanSvg } from '@/lib/mealIcon'

export const runtime = 'nodejs'
export const maxDuration = 60

const SYSTEM = `You draw small food icons for a meal tracker.
Reply with ONLY one <svg> element: no markdown, no explanation.
viewBox="0 0 64 64". Flat illustration with soft, natural colors. The food sits in a light plate, bowl, cup or wrapper that suits it, and must be recognizable at 48 px.
Transparent background (no full-size background rectangle). No text or letters.
Use only svg, g, path, circle, ellipse, rect, polygon, polyline, line, linearGradient, radialGradient and stop elements, with fill/stroke colors as attributes. No style, no href, no filters.
Keep it under 2500 characters.`

/** POST {description, mealType} → {svg}. One unique icon per meal, drawn from its description. */
export async function POST(req: Request) {
  const user = await currentUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const body = (await req.json().catch(() => null)) as { description?: unknown; mealType?: unknown } | null
  const description = typeof body?.description === 'string' ? body.description.replace(/\s+/g, ' ').trim().slice(0, 200) : ''
  const mealType = typeof body?.mealType === 'string' ? body.mealType.slice(0, 20) : 'meal'
  if (!description) return NextResponse.json({ error: 'noDescription' }, { status: 400 })
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await generateContent({
        model: GEMINI_MODEL,
        contents: [{ role: 'user', parts: [{ text: `${mealType}: ${description}` }] }],
        config: { systemInstruction: SYSTEM, maxOutputTokens: 3000, temperature: 0.6 },
      })
      const svg = cleanSvg(res.text)
      if (svg) return NextResponse.json({ svg })
    } catch {
      // try once more, then give up
    }
  }
  return NextResponse.json({ error: 'failed' }, { status: 502 })
}
