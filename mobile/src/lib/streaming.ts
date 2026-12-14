import { AiError, fileToBase64, streamGenerate } from './ai/gemini'
import { TEXT_ROUTES } from './ai/prompts'

export class StreamError extends Error {
  kind: 'network' | 'timeout' | 'http'
  constructor(message: string, kind: 'network' | 'timeout' | 'http') {
    super(message)
    this.kind = kind
  }
}

const DEFAULT_TIMEOUT_MS = 60000

type FormPart = [string, string | { uri: string; type?: string; name?: string }]

/** React Native's FormData keeps its entries in _parts. */
function readForm(formData: FormData) {
  const parts = ((formData as unknown as { _parts?: FormPart[] })._parts) || []
  const fields: Record<string, string> = {}
  let image: { uri: string; type?: string } | null = null
  for (const [key, value] of parts) {
    if (typeof value === 'string') fields[key] = value
    else if (key === 'image' && value?.uri) image = value
  }
  return { fields, image }
}

const mimeFor = (uri: string, type?: string) => {
  if (type && type.startsWith('image/')) return type
  const ext = uri.split('?')[0].split('.').pop()?.toLowerCase()
  if (ext === 'png') return 'image/png'
  if (ext === 'webp') return 'image/webp'
  if (ext === 'heic' || ext === 'heif') return 'image/heic'
  return 'image/jpeg'
}

/**
 * Runs one of the app's AI analyses (same names as the old web routes) directly against
 * Gemini, streaming the text back through onChunk.
 */
export async function streamAnalysis(
  path: string,
  formData: FormData,
  onChunk: (fullText: string) => void,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<string> {
  const route = TEXT_ROUTES[path]
  if (!route) throw new StreamError(`Unknown analysis ${path}`, 'http')
  const { fields, image } = readForm(formData)
  try {
    const img = image ? { data: await fileToBase64(image.uri), mimeType: mimeFor(image.uri, image.type) } : null
    return await streamGenerate(route(fields, img), onChunk, timeoutMs)
  } catch (e) {
    if (e instanceof AiError) throw new StreamError(e.message, e.kind === 'network' || e.kind === 'timeout' ? e.kind : 'http')
    throw new StreamError(e instanceof Error ? e.message : String(e), 'http')
  }
}
