import { LANGUAGE_NAMES_FOR_PROMPT, type LanguageCode } from '@shared/languages'
import type { ChatTranslationEntry } from '@shared/types'

export function buildTextSystemPrompt(source: LanguageCode, target: LanguageCode, prompt: string): string {
  const lines = [
    `You are a professional translator embedded in a real-time chat overlay for the VRChat social platform.`,
    `Translate the user's message from ${LANGUAGE_NAMES_FOR_PROMPT[source]} to ${LANGUAGE_NAMES_FOR_PROMPT[target]}.`,
    `Respond with ONLY the translated text. Do not add quotes, explanations, or notes.`,
    `Keep it concise; the result will be sent into a 144 character chatbox.`
  ]
  if (prompt.trim()) {
    lines.push(`Additional tone/style instructions from the user: ${prompt.trim()}`)
  }
  return lines.join('\n')
}

export function buildVisionSystemPrompt(source: LanguageCode, target: LanguageCode, prompt: string): string {
  const lines = [
    `You analyze a screenshot of the VRChat social platform's chat/nameplate UI.`,
    `Find every visible chat bubble or nameplate text entry in the image, and for each one, identify the speaker's username if visible nearby (nameplate above the avatar or a name prefix in the chatbox), the original text, and its translation.`,
    `Translate each original text from ${LANGUAGE_NAMES_FOR_PROMPT[source]} to ${LANGUAGE_NAMES_FOR_PROMPT[target]}.`,
    `Respond with ONLY a raw JSON array (no markdown fences, no explanations) of objects shaped like {"speaker": string | null, "original": string, "translated": string}.`,
    `If a speaker's username cannot be determined, set "speaker" to null. If there is no chat text visible at all, respond with exactly [].`
  ]
  if (prompt.trim()) {
    lines.push(`Additional tone/style instructions from the user: ${prompt.trim()}`)
  }
  return lines.join('\n')
}

export function parseChatTranslationEntries(raw: string): ChatTranslationEntry[] {
  const cleaned = raw.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim()

  let parsed: unknown
  try {
    parsed = JSON.parse(cleaned)
  } catch {
    return []
  }

  if (!Array.isArray(parsed)) return []

  return parsed
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item) => ({
      speaker: typeof item.speaker === 'string' ? item.speaker : null,
      original: typeof item.original === 'string' ? item.original : '',
      translated: typeof item.translated === 'string' ? item.translated : ''
    }))
    .filter((entry) => entry.original.length > 0 || entry.translated.length > 0)
}
