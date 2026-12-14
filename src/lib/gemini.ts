import { GoogleGenAI } from '@google/genai'

export const GEMINI_MODEL = 'gemini-2.5-flash'

let client: GoogleGenAI | null = null
/**
 * GEMINI_API_KEY set → Gemini API with that key (production on Cloud Run; the key stays on the server).
 * Otherwise → Vertex AI with Google credentials (GOOGLE_APPLICATION_CREDENTIALS / service account).
 */
export function getClient() {
  if (!client) {
    client = process.env.GEMINI_API_KEY
      ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
      : new GoogleGenAI({
          vertexai: true,
          project: process.env.GOOGLE_CLOUD_PROJECT,
          location: process.env.GOOGLE_CLOUD_LOCATION || 'us-central1',
        })
  }
  return client
}
