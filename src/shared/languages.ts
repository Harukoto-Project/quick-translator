export const SUPPORTED_LANGUAGES = ['ja', 'en', 'ko', 'zh'] as const

export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number]

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  ja: '日本語',
  en: 'English',
  ko: '한국어',
  zh: '中文'
}

export const LANGUAGE_NAMES_FOR_PROMPT: Record<LanguageCode, string> = {
  ja: 'Japanese',
  en: 'English',
  ko: 'Korean',
  zh: 'Chinese'
}

export function isSupportedLanguage(value: string): value is LanguageCode {
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(value)
}
