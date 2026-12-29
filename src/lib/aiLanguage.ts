/**
 * Which language Gemini answers in.
 * Rule: match the language the user writes in (their question or meal description);
 * when there is no text of theirs, or it is unclear, use the language set in the app.
 * Accepts both the web app's locale ids (zh-TW, zh-CN …) and the iOS app's (zh-Hant, zh-Hans, pt …).
 */
const NAMES: Record<string, string> = {
  en: 'English',
  fr: 'French (Français)',
  de: 'German (Deutsch)',
  es: 'Spanish (Español)',
  ja: 'Japanese (日本語)',
  ko: 'Korean (한국어)',
  pt: 'Portuguese (Português)',
  'pt-BR': 'Portuguese (Português)',
  'zh-TW': 'Traditional Chinese (繁體中文)',
  'zh-Hant': 'Traditional Chinese (繁體中文)',
  'zh-HK': 'Traditional Chinese (繁體中文)',
  'zh-CN': 'Simplified Chinese (简体中文)',
  'zh-Hans': 'Simplified Chinese (简体中文)',
}

export function languageName(locale: unknown): string {
  const id = typeof locale === 'string' ? locale.trim() : ''
  return NAMES[id] ?? NAMES[id.split('-')[0]] ?? 'English'
}

/**
 * System-prompt line. `hasUserText` = the request includes words the user typed,
 * so their language should win over the app setting.
 */
export function languageRule(locale: unknown, hasUserText = false): string {
  const app = languageName(locale)
  return hasUserText
    ? `Language: reply in the same language the user writes in. If the user's language is unclear (for example only numbers or a brand name), reply in ${app}, the language set in their app. Keep any JSON keys and enum values in English.`
    : `Language: write every word of your reply in ${app}, the language set in the user's app. Keep any JSON keys and enum values in English.`
}
