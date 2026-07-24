import type { LanguageCode } from '@shared/languages'
import type { ModelId, Provider } from '@shared/models'
import type { ChatTranslationEntry } from '@shared/types'
import * as anthropicService from './anthropic'
import * as openaiService from './openai'
import { TranslationError, VisionTranslationError } from './errors'

export { TranslationError, VisionTranslationError }

export interface TranslateTextParams {
  text: string
  source: LanguageCode
  target: LanguageCode
  prompt: string
  provider: Provider
  model: ModelId
  apiKey: string
  baseUrl: string
}

export interface TranslateScreenshotParams {
  imagePng: Buffer
  source: LanguageCode
  target: LanguageCode
  prompt: string
  provider: Provider
  model: ModelId
  apiKey: string
  baseUrl: string
}

export async function translateText(params: TranslateTextParams): Promise<string> {
  const { provider, ...rest } = params

  switch (provider) {
    case 'anthropic':
      return anthropicService.translateText(rest)
    case 'openai':
      return openaiService.translateText(rest)
    case 'local':
      return openaiService.translateText(rest)
    default:
      throw new TranslationError(`未対応のプロバイダーです: ${provider}`)
  }
}

export async function translateScreenshot(params: TranslateScreenshotParams): Promise<ChatTranslationEntry[]> {
  const { provider, ...rest } = params

  switch (provider) {
    case 'anthropic':
      return anthropicService.translateScreenshot(rest)
    case 'openai':
      return openaiService.translateScreenshot(rest)
    case 'local':
      return openaiService.translateScreenshot(rest)
    default:
      throw new VisionTranslationError(`未対応のプロバイダーです: ${provider}`)
  }
}
