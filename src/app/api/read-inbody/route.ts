import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/server/session'
import { generateContent } from '@/lib/gemini'

export const runtime = 'nodejs'

/**
 * Read an InBody result sheet from a photo (SolidRep weight log). Ported from the Formory
 * prototype's readInBody, using Gemini instead of Grok. Body: multipart `image`.
 * Returns { read } or { error } with a message the app shows as-is.
 */

type InBodySegments = { rightArm: number | null; leftArm: number | null; trunk: number | null; rightLeg: number | null; leftLeg: number | null }
type InBodyRead = { unit: 'lb' | 'kg' | null; weight: number | null; skeletalMuscle: number | null; bodyFatPercent: number | null; lean: InBodySegments; fat: InBodySegments }

const PROMPT = `Read this InBody result sheet. Return one JSON object and nothing else:
{"unit":"lb"|"kg"|null,"weight":number|null,"skeletalMuscle":number|null,"bodyFatPercent":number|null,"lean":{"rightArm":number|null,"leftArm":number|null,"trunk":number|null,"rightLeg":number|null,"leftLeg":number|null},"fat":{"rightArm":number|null,"leftArm":number|null,"trunk":number|null,"rightLeg":number|null,"leftLeg":number|null}}
Rules: copy printed numbers only. If a number is not visible, use null. Do not estimate.
skeletalMuscle is Skeletal Muscle Mass, not lean body mass.
bodyFatPercent is percent body fat, not fat mass.
lean and fat are the segmental masses for right arm, left arm, trunk, right leg, and left leg.
unit is the mass unit printed on the sheet.`;

function num(value: unknown, max: number): number | null {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(n) || n < 0 || n > max) return null;
  return n;
}

function segments(value: unknown, max: number): InBodySegments {
  const row = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    rightArm: num(row.rightArm, max),
    leftArm: num(row.leftArm, max),
    trunk: num(row.trunk, max),
    rightLeg: num(row.rightLeg, max),
    leftLeg: num(row.leftLeg, max),
  };
}

function parseRead(text: string): InBodyRead | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
  const unit = raw.unit === "lb" || raw.unit === "kg" ? raw.unit : null;
  return {
    unit,
    weight: num(raw.weight, 800),
    skeletalMuscle: num(raw.skeletalMuscle, 400),
    bodyFatPercent: num(raw.bodyFatPercent, 70),
    lean: segments(raw.lean, 400),
    fat: segments(raw.fat, 400),
  };
}

const MAX_BYTES = 8 * 1024 * 1024

export async function POST(req: Request) {
  const user = await currentUser()
  if (!user) return NextResponse.json({ error: 'Sign in to read a photo.' }, { status: 401 })
  let image: File | null = null
  try {
    const form = await req.formData()
    const f = form.get('image')
    image = f instanceof File ? f : null
  } catch { /* handled below */ }
  if (!image || !image.type.startsWith('image/')) return NextResponse.json({ error: 'Upload a photo of the InBody sheet.' }, { status: 400 })
  if (image.size > MAX_BYTES) return NextResponse.json({ error: 'That photo is too large. Crop it closer and try again.' }, { status: 400 })

  try {
    const data = Buffer.from(await image.arrayBuffer()).toString('base64')
    const res = await generateContent({
      contents: [{ role: 'user', parts: [{ inlineData: { data, mimeType: image.type } }, { text: PROMPT }] }],
      config: { responseMimeType: 'application/json', maxOutputTokens: 1024, temperature: 0 },
    })
    const read = parseRead(res.text)
    const any = read && (read.weight != null || read.skeletalMuscle != null || read.bodyFatPercent != null ||
      Object.values(read.lean).some(n => n != null) || Object.values(read.fat).some(n => n != null))
    if (!read || !any) return NextResponse.json({ error: 'No numbers were readable on that photo. Type them in.' }, { status: 422 })
    return NextResponse.json({ read })
  } catch (e) {
    console.error('inbody read failed', e)
    return NextResponse.json({ error: 'Photo reading is not available right now. Type the numbers.' }, { status: 502 })
  }
}
