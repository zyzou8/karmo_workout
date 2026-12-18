import { GoogleAuth } from 'google-auth-library'

/**
 * Gemini on Google Cloud through the Interactions API (the Gemini / Agent Platform API), the
 * access path enabled for Karmo's company project. The older generateContent route is not
 * available to this project.
 *
 * Settings (Cloud Run env): GOOGLE_CLOUD_PROJECT, GOOGLE_CLOUD_LOCATION (global | us | eu),
 * GEMINI_MODEL. Credentials come from the runtime service account (Application Default Credentials).
 *
 * generateContentStream / generateContent accept the same request shape the routes used with
 * @google/genai, so each route only swaps the call.
 */

/** Model id; set GEMINI_MODEL on the server to switch without a code change. */
export const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash'

type Part = { text?: string; inlineData?: { data?: string; mimeType?: string } }
type Content = { role?: string; parts?: Part[] }

export interface GenerateRequest {
  model?: string
  contents: Content[] | Part[] | string
  config?: {
    systemInstruction?: string
    maxOutputTokens?: number
    temperature?: number
    responseMimeType?: string
    responseJsonSchema?: unknown
    /** Legacy budget setting; 0 maps to the lowest thinking level the model accepts. */
    thinkingConfig?: { thinkingBudget?: number }
  }
}

const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] })

function endpoint(): string {
  const project = process.env.GOOGLE_CLOUD_PROJECT
  if (!project) throw new Error('GOOGLE_CLOUD_PROJECT is not set')
  const loc = process.env.GOOGLE_CLOUD_LOCATION || 'global'
  const host = loc === 'global' ? 'aiplatform.googleapis.com' : `aiplatform.${loc}.rep.googleapis.com`
  return `https://${host}/v1/projects/${project}/locations/${loc}/interactions`
}

function mediaType(mime: string): 'image' | 'video' | 'audio' | 'document' {
  if (mime.startsWith('image/')) return 'image'
  if (mime.startsWith('video/')) return 'video'
  if (mime.startsWith('audio/')) return 'audio'
  return 'document'
}

type Block = { type: string; text?: string; data?: string; mime_type?: string }

function toBlocks(parts: Part[]): Block[] {
  return parts.flatMap((p): Block[] => {
    if (p.inlineData?.data) {
      const mime = p.inlineData.mimeType || 'application/octet-stream'
      return [{ type: mediaType(mime), data: p.inlineData.data, mime_type: mime }]
    }
    return typeof p.text === 'string' && p.text ? [{ type: 'text', text: p.text }] : []
  })
}

/** Translate the generateContent-style request into an Interactions body. */
function buildBody(req: GenerateRequest, stream: boolean) {
  const turns: Content[] =
    typeof req.contents === 'string' ? [{ role: 'user', parts: [{ text: req.contents }] }]
      : req.contents.length && 'parts' in (req.contents[0] as object) ? (req.contents as Content[])
        : [{ role: 'user', parts: req.contents as Part[] }]

  const input = turns.map(t => ({
    type: t.role === 'model' ? 'model_output' : 'user_input',
    content: toBlocks(t.parts ?? []),
  }))

  const c = req.config ?? {}
  const generation_config: Record<string, unknown> = { thinking_level: 'low' }
  if (c.maxOutputTokens) generation_config.max_output_tokens = c.maxOutputTokens
  if (c.temperature != null) generation_config.temperature = c.temperature

  const body: Record<string, unknown> = {
    model: req.model || GEMINI_MODEL,
    store: false,
    stream,
    input,
    generation_config,
  }
  if (c.systemInstruction) body.system_instruction = c.systemInstruction
  if (c.responseMimeType === 'application/json') {
    body.response_format = { type: 'text', mime_type: 'application/json', ...(c.responseJsonSchema ? { schema: c.responseJsonSchema } : {}) }
  }
  return body
}

async function post(body: object): Promise<Response> {
  const token = await auth.getAccessToken()
  const res = await fetch(endpoint(), {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`Gemini request failed (${res.status}): ${detail.slice(0, 500)}`)
  }
  return res
}

/** Streams text as it is generated. Rejects before streaming if the request itself fails. */
export async function generateContentStream(req: GenerateRequest): Promise<AsyncIterable<{ text: string }>> {
  const res = await post(buildBody(req, true))
  if (!res.body) throw new Error('Gemini returned no stream')
  const reader = res.body.getReader()
  const decoder = new TextDecoder()

  return {
    async *[Symbol.asyncIterator]() {
      let buffer = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (value) buffer += decoder.decode(value, { stream: true })
        // Server-sent events are separated by a blank line.
        let cut: number
        while ((cut = buffer.indexOf('\n\n')) !== -1) {
          const event = buffer.slice(0, cut)
          buffer = buffer.slice(cut + 2)
          const data = event.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).trim()).join('')
          if (!data || data === '[DONE]') continue
          let msg: { event_type?: string; delta?: { type?: string; text?: string }; error?: { message?: string } }
          try { msg = JSON.parse(data) } catch { continue }
          if (msg.event_type === 'error') throw new Error(msg.error?.message || 'Gemini stream error')
          if (msg.event_type === 'step.delta' && msg.delta?.type === 'text' && msg.delta.text) yield { text: msg.delta.text }
        }
        if (done) return
      }
    },
  }
}

/** One complete answer (non-streaming). `text` is the model's output text. */
export async function generateContent(req: GenerateRequest): Promise<{ text: string }> {
  const res = await post(buildBody(req, false))
  const json = (await res.json()) as { steps?: { type?: string; content?: { type?: string; text?: string }[] }[] }
  const text = (json.steps ?? [])
    .filter(s => s.type === 'model_output')
    .flatMap(s => s.content ?? [])
    .map(b => (b.type === 'text' || b.text ? b.text ?? '' : ''))
    .join('')
  return { text }
}
