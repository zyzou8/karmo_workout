/**
 * Calls Google's Gemini API straight from the app (there is no Karmo server).
 * The key comes from EXPO_PUBLIC_GEMINI_API_KEY. It ships inside the app, so in Google Cloud
 * it must be restricted to this iOS bundle ID and the Generative Language API, with a quota cap.
 */
export const GEMINI_MODEL = 'gemini-2.5-flash'
const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || ''
const BUNDLE_ID = 'com.karmo.workout'
const BASE = 'https://generativelanguage.googleapis.com/v1beta/models'

export class AiError extends Error {
  kind: 'network' | 'timeout' | 'http' | 'config'
  status?: number
  constructor(message: string, kind: AiError['kind'], status?: number) {
    super(message)
    this.kind = kind
    this.status = status
  }
}

export type Part = { text: string } | { inlineData: { data: string; mimeType: string } }
export interface Content { role: 'user' | 'model'; parts: Part[] }

export interface GenerateOptions {
  system: string
  contents: Content[]
  maxOutputTokens: number
  temperature?: number
  responseJsonSchema?: object
}

function body(o: GenerateOptions) {
  return JSON.stringify({
    systemInstruction: { parts: [{ text: o.system }] },
    contents: o.contents,
    generationConfig: {
      maxOutputTokens: o.maxOutputTokens,
      ...(o.temperature != null ? { temperature: o.temperature } : {}),
      ...(o.responseJsonSchema ? { responseMimeType: 'application/json', responseJsonSchema: o.responseJsonSchema } : {}),
      thinkingConfig: { thinkingBudget: 0 },
    },
  })
}

function headers() {
  if (!API_KEY) throw new AiError('Missing EXPO_PUBLIC_GEMINI_API_KEY', 'config')
  // The bundle-ID header lets Google enforce the key's "iOS apps" restriction.
  return { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY, 'X-Ios-Bundle-Identifier': BUNDLE_ID }
}

function errorMessage(text: string, status: number) {
  try { return JSON.parse(text)?.error?.message || `HTTP ${status}` } catch { return text || `HTTP ${status}` }
}

const textOf = (chunk: { candidates?: { content?: { parts?: { text?: string }[] } }[] }) =>
  chunk.candidates?.[0]?.content?.parts?.map(p => p.text ?? '').join('') ?? ''

/**
 * Streams the answer, calling onChunk with the full text so far. React Native's fetch has no
 * readable body stream, so this reads the server-sent events from XMLHttpRequest's growing responseText.
 */
export function streamGenerate(o: GenerateOptions, onChunk: (full: string) => void, timeoutMs = 60000): Promise<string> {
  return new Promise((resolve, reject) => {
    let h: Record<string, string>
    try { h = headers() } catch (e) { reject(e); return }
    const xhr = new XMLHttpRequest()
    let consumed = 0
    let full = ''
    let buffer = ''

    const drain = () => {
      buffer += xhr.responseText.slice(consumed)
      consumed = xhr.responseText.length
      let nl: number
      while ((nl = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, nl).trim()
        buffer = buffer.slice(nl + 1)
        if (!line.startsWith('data:')) continue
        try {
          const piece = textOf(JSON.parse(line.slice(5)))
          if (piece) { full += piece; onChunk(full) }
        } catch { /* partial or keep-alive line */ }
      }
    }

    xhr.open('POST', `${BASE}/${GEMINI_MODEL}:streamGenerateContent?alt=sse`)
    Object.entries(h).forEach(([k, v]) => xhr.setRequestHeader(k, v))
    xhr.timeout = timeoutMs
    xhr.onreadystatechange = () => {
      if (xhr.readyState === XMLHttpRequest.LOADING && xhr.status >= 200 && xhr.status < 300) drain()
      if (xhr.readyState === XMLHttpRequest.DONE) {
        if (xhr.status >= 200 && xhr.status < 300) {
          buffer += '\n'
          drain()
          resolve(full)
        } else if (xhr.status > 0) {
          reject(new AiError(errorMessage(xhr.responseText, xhr.status), 'http', xhr.status))
        }
      }
    }
    xhr.ontimeout = () => reject(new AiError('Request timed out', 'timeout'))
    xhr.onerror = () => reject(new AiError('Network error', 'network'))
    xhr.send(body(o))
  })
}

/** One-shot request returning the whole answer (used for the JSON video analysis). */
export async function generate(o: GenerateOptions, timeoutMs = 120000): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  let res: Response
  try {
    res = await fetch(`${BASE}/${GEMINI_MODEL}:generateContent`, { method: 'POST', headers: headers(), body: body(o), signal: controller.signal })
  } catch (e) {
    if (e instanceof AiError) throw e
    throw new AiError('Network error', controller.signal.aborted ? 'timeout' : 'network')
  } finally {
    clearTimeout(timer)
  }
  const text = await res.text()
  if (!res.ok) throw new AiError(errorMessage(text, res.status), 'http', res.status)
  return textOf(JSON.parse(text))
}

/** Reads a local file (photo/video picked on the phone) as base64. */
export async function fileToBase64(uri: string): Promise<string> {
  const blob = await (await fetch(uri)).blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.onload = () => {
      const result = String(reader.result || '')
      resolve(result.slice(result.indexOf(',') + 1))
    }
    reader.readAsDataURL(blob)
  })
}
