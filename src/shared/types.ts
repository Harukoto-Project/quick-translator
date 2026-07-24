import type { LanguageCode } from './languages'
import type { ModelId, Provider } from './models'

export interface AppSettings {
  provider: Provider
  source: LanguageCode
  target: LanguageCode
  prompt: string
  model: ModelId
  localBaseUrl: string
  localModel: string
  anthropicApiKey: string
  openaiApiKey: string
  localApiKey: string
}

export interface AppSettingsPatch {
  provider?: Provider
  source?: LanguageCode
  target?: LanguageCode
  prompt?: string
  model?: ModelId
  localBaseUrl?: string
  localModel?: string
  anthropicApiKey?: string
  openaiApiKey?: string
  localApiKey?: string
}

export type TranslateSendResult =
  | { ok: true; translated: string }
  | { ok: false; error: string }

export interface ChatTranslationEntry {
  speaker: string | null
  original: string
  translated: string
}

export type CaptureStatusMessage =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'done'; entries: ChatTranslationEntry[] }

export type UpdateStatusMessage =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'available'; version: string }
  | { status: 'downloading'; percent: number; version?: string }
  | { status: 'ready'; version: string }
  | { status: 'not-available' }
  | { status: 'error'; message: string }
