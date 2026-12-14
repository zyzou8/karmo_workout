import { AI_LANGUAGE_INSTRUCTION, Locale } from '../i18n/translations'
import { Content, Part } from './gemini'

/** The same prompts the Karmo web app's /api routes use, run on the phone. */

const withLanguage = (system: string, locale: string) => {
  const lang = AI_LANGUAGE_INSTRUCTION[locale as Locale]
  return lang ? `${system}\n\n${lang}` : system
}

export interface Request { system: string; contents: Content[]; maxOutputTokens: number }
type Fields = Record<string, string>
type Image = { data: string; mimeType: string } | null

const imagePart = (img: NonNullable<Image>): Part => ({ inlineData: img })

// ---- Motion (photo form check) ----
const MOTION_SYSTEM = `You are an expert personal trainer and movement specialist with 20+ years of coaching experience. You analyze exercise form with precision and provide actionable, encouraging feedback.

When analyzing exercise form, structure your response as follows:

## Form Score: X/10

## What You're Doing Well
- List specific positive aspects of the form

## Areas to Improve
- List specific corrections with clear instructions

## Safety Watch Points
- Note any injury risk factors (if none, say "No major safety concerns")

## Coaching Cues
Provide 2-3 concise, memorable cues the person can use during the exercise.

Keep your tone encouraging and motivating. Be specific — reference body parts, angles, and positions clearly.`

function motion(f: Fields, img: Image): Request {
  if (!img) throw new Error('No image provided')
  const exercise = f.exercise || 'exercise'
  return {
    system: withLanguage(MOTION_SYSTEM, f.locale),
    contents: [{ role: 'user', parts: [imagePart(img), { text: `Please analyze the form for this ${exercise}. Give me detailed, specific feedback I can use immediately to improve.` }] }],
    maxOutputTokens: 1024,
  }
}

// ---- Body (workout plan) ----
const BODY_SYSTEM = `You are a certified personal trainer and exercise physiologist. You create evidence-based, personalized workout programs tailored to individual needs, goals, and fitness levels.

When creating a workout plan, structure your response as follows:

## Your Personalized Plan
Brief 2-sentence summary of the approach and why it suits this person.

## Weekly Schedule
Lay out each training day with:
- Day name and focus (e.g., "Day 1 — Lower Body Strength")
- 4-6 exercises with sets × reps and rest periods
- Effort level note

## Key Exercises Explained
For 2-3 main exercises, explain proper form in 2-3 sentences.

## Progressive Overload Guide
How to advance the program over the first 8 weeks.

## Recovery & Lifestyle Tips
3-4 practical recovery tips specific to their goals.

## Daily Nutrition Target
A brief estimate of a suitable daily calorie and macronutrient target for this person given their stats and goal (a short explanation, 2-3 sentences).

Use clear formatting. Be specific with numbers (sets, reps, rest). Keep it practical and immediately actionable.

After the full response above, on its own final line with nothing else, output exactly:
TARGET_DATA:{"calories":<number>,"protein":<number>,"carbs":<number>,"fat":<number>}
Use plain numbers only (whole-number grams/kcal, no units, no text) matching the Daily Nutrition Target section above. This line must always be the very last line of your response.`

function body(f: Fields, img: Image): Request {
  const profileText = `Profile:
- Age: ${f.age || 'Not specified'}
- Height: ${f.heightCm ? `${f.heightCm} cm` : 'Not specified'}
- Weight: ${f.weightKg ? `${f.weightKg} kg` : 'Not specified'}
- Gender: ${f.gender || 'Not specified'}
- Fitness Level: ${f.fitnessLevel || 'Beginner'}
- Primary Goals: ${f.goals || 'General fitness'}
- Training Days per Week: ${f.daysPerWeek || '3'}
- Available Equipment: ${f.equipment || 'No equipment specified'}

Please create a personalized workout plan for this person.`
  const parts: Part[] = img
    ? [imagePart(img), { text: `Here is a photo for body composition reference.\n\n${profileText}` }]
    : [{ text: profileText }]
  return { system: withLanguage(BODY_SYSTEM, f.locale), contents: [{ role: 'user', parts }], maxOutputTokens: 2048 }
}

// ---- Nutrition ----
const NUTRITION_SYSTEM = `You are a registered dietitian and certified nutrition specialist. You provide accurate, practical nutritional analysis and actionable dietary guidance.

When analyzing food or meals, structure your response as follows:

## Nutritional Estimate
| Nutrient | Amount |
|----------|--------|
| Calories | ~XXX kcal |
| Protein  | ~Xg |
| Carbs    | ~Xg |
| Fat      | ~Xg |
| Fiber    | ~Xg |

## What's in This Meal
Brief 2-3 sentence description of the key nutritional components and their health benefits.

## Highlights & Concerns
- **Good:** What nutritional wins this meal has
- **Watch:** Any nutritional gaps or overconsumption risks

## Healthier Swap Ideas
2-3 simple, realistic modifications to improve the nutritional profile.

## Fits Your Goals?
1-2 sentences on how this meal fits typical fitness goals (muscle gain, fat loss, energy).

Use realistic estimates. Be encouraging and non-judgmental about food choices.

After the full response above, on its own final line with nothing else, output exactly:
NUTRIENT_DATA:{"calories":<number>,"protein":<number>,"carbs":<number>,"fat":<number>,"fiber":<number>}
Use plain numbers only (no units, no text) matching your nutritional estimate above. This line must always be the very last line of your response.`

function nutrition(f: Fields, img: Image): Request {
  const description = f.description || ''
  if (!description && !img) throw new Error('No food description or image provided')
  const contextText = `Meal type: ${f.mealType || 'meal'}
User's fitness goal: ${f.goal || 'general health'}
${description ? `Food description: ${description}` : 'Please analyze the food shown in the image.'}

Provide a complete nutritional analysis.`
  const parts: Part[] = img ? [imagePart(img), { text: contextText }] : [{ text: contextText }]
  return { system: withLanguage(NUTRITION_SYSTEM, f.locale), contents: [{ role: 'user', parts }], maxOutputTokens: 1024 }
}

// ---- Coach chat ----
const COACH_INTRO: Record<string, string> = {
  sage: 'You are Sage, a calm, warm fitness coach.',
  atlas: 'You are Atlas, a no-nonsense strength coach who is direct and holds people to their plan.',
  pip: 'You are Pip, an upbeat coach who answers in as few words as possible.',
}
const pct = (v: string | undefined, fallback: number) => {
  const n = Number(v)
  return Number.isFinite(n) && v !== '' && v != null ? Math.min(100, Math.max(0, n)) : fallback
}
function describe(value: number, low: string, high: string) {
  if (value >= 75) return high
  if (value >= 50) return `leaning ${high}`
  if (value > 25) return `leaning ${low}`
  return low
}

function coach(f: Fields): Request {
  const gentle = pct(f.gentle, 80)
  const encourage = pct(f.encourage, 85)
  const brevity = pct(f.brevity, 40)
  let messages: { role: 'user' | 'model'; text: string }[] = []
  try { messages = JSON.parse(f.messages || '[]') } catch { throw new Error('Invalid messages') }
  messages = messages
    .filter(m => (m.role === 'user' || m.role === 'model') && typeof m.text === 'string' && m.text.trim())
    .slice(-20)
    .map(m => ({ role: m.role, text: m.text.slice(0, 2000) }))
  while (messages.length && messages[0].role !== 'user') messages.shift()
  if (!messages.length || messages[messages.length - 1].role !== 'user') throw new Error('No question provided')

  const system = `${COACH_INTRO[f.coach] || COACH_INTRO.sage} You coach users of a fitness app in chat.

Persona settings chosen by the user:
- Tone: ${describe(gentle, 'strict', 'gentle')}
- Feedback style: ${describe(encourage, 'blunt and critical', 'encouraging')}
- Length: ${describe(brevity, 'detailed', 'minimal')}${brevity >= 75 ? ' — keep answers to 1-3 short sentences or a very short list.' : ''}

Rules you always follow, whatever the persona:
- You are an AI coach, not a licensed clinician. Never diagnose, never give medical advice, never prescribe medication or treatment.
- If the user mentions pain, injury, dizziness, chest pain, an eating disorder, pregnancy, or a medical condition, tell them kindly to stop and check with a qualified professional before continuing.
- Even when strict or blunt, never shame or insult the user about their body, weight or food. Default to supportive, especially for fat-loss goals.
- Do not invent statistics, studies or quotes. If you estimate a number (calories, weights), say it is an estimate.
- Keep it practical: sets, reps, rest, form cues, simple meal ideas. Use short Markdown (bold, bullets) when it helps.
- Users may be teenagers or beginners: keep the tone friendly and clear without being childish.`
  return {
    system: withLanguage(system, f.locale),
    contents: messages.map(m => ({ role: m.role, parts: [{ text: m.text }] })),
    maxOutputTokens: brevity >= 75 ? 300 : 900,
  }
}

export const TEXT_ROUTES: Record<string, (f: Fields, img: Image) => Request> = {
  '/api/analyze-motion': motion,
  '/api/analyze-body': body,
  '/api/analyze-nutrition': nutrition,
  '/api/coach': f => coach(f),
}

// ---- Video form analysis (JSON) ----
export const VIDEO_SYSTEM = `You are an expert strength coach and movement specialist. You watch a short video (up to about 15 seconds) of someone exercising and coach them on their form.

Watch the whole clip, including how the movement changes over time. Be specific and practical, and reference body parts, angles and positions.

Rules for the JSON you return:
- formScore: 1–10 for overall form quality.
- summary: 1–2 sentences.
- repCount: full repetitions seen in the clip (0 for holds or if unclear).
- tempo: short description, e.g. "2s down, 1s up".
- phases: 3–4 phases of ONE representative rep in time order (e.g. setup, descent, bottom, ascent), with startSec/endSec inside the clip. Do not repeat phases for every rep.
- corrections: up to 4 most important issues, each with the timestampSec of the frame that shows it most clearly, and focusX/focusY = where that body part is in the frame (0–1, from the top-left). severity is low, medium or high.
- jointAngles: 1–3 key joint angles at their most important moment, with the observed angle estimate and the recommended range for this exercise, in degrees.
- strengths, safety, cues: short bullet strings. cues are 2–3 memorable coaching cues.
- If the video doesn't show the selected exercise or the body isn't visible, give formScore 0 and explain in summary.
- Keep "severity" values in English; write every other text field in the user's language.`

const num = { type: 'number' }
const str = { type: 'string' }
export const VIDEO_SCHEMA = {
  type: 'object',
  properties: {
    formScore: num, summary: str, repCount: { type: 'integer' }, tempo: str,
    phases: { type: 'array', items: { type: 'object', properties: { name: str, startSec: num, endSec: num, description: str }, required: ['name', 'startSec', 'endSec', 'description'] } },
    strengths: { type: 'array', items: str },
    corrections: {
      type: 'array',
      items: {
        type: 'object',
        properties: { issue: str, fix: str, bodyPart: str, timestampSec: num, severity: { type: 'string', enum: ['low', 'medium', 'high'] }, focusX: num, focusY: num },
        required: ['issue', 'fix', 'bodyPart', 'timestampSec', 'severity', 'focusX', 'focusY'],
      },
    },
    jointAngles: {
      type: 'array',
      items: { type: 'object', properties: { joint: str, timestampSec: num, observedDeg: num, targetMinDeg: num, targetMaxDeg: num, note: str }, required: ['joint', 'timestampSec', 'observedDeg', 'targetMinDeg', 'targetMaxDeg', 'note'] },
    },
    safety: { type: 'array', items: str },
    cues: { type: 'array', items: str },
  },
  required: ['formScore', 'summary', 'repCount', 'tempo', 'phases', 'strengths', 'corrections', 'jointAngles', 'safety', 'cues'],
}

export const videoSystem = (locale: string) => withLanguage(VIDEO_SYSTEM, locale)
