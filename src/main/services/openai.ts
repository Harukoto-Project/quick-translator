import OpenAI from 'openai'
import type { LanguageCode } from '@shared/languages'
import type { ModelId } from '@shared/models'
import type { ChatTranslationEntry } from '@shared/types'
import { TranslationError, VisionTranslationError } from './errors'
import { buildTextSystemPrompt, buildVisionSystemPrompt, parseChatTranslationEntries } from './promptBuilder'

const MAX_OUTPUT_TOKENS = 400
const MAX_VISION_OUTPUT_TOKENS = 1536
const LOCAL_PLACEHOLDER_API_KEY = 'not-needed'

function createClient(apiKey: string, baseUrl?: string): OpenAI {
  return new OpenAI({
    apiKey: apiKey.trim() ? apiKey.trim() : LOCAL_PLACEHOLDER_API_KEY,
    ...(baseUrl?.trim() ? { baseURL: baseUrl.trim() } : {})
  })
}

function serviceLabel(baseUrl?: string): string {
  return baseUrl?.trim() ? 'Local LLM' : 'ChatGPT'
}

export async function translateText(params: {
  text: string
  source: LanguageCode
  target: LanguageCode
  prompt: string
  apiKey: string
  model: ModelId
  baseUrl?: string
}): Promise<string> {
  const { text, source, target, prompt, apiKey, model, baseUrl } = params

  if (!baseUrl?.trim() && !apiKey.trim()) {
    throw new TranslationError('OpenAI APIキーが設定されていません。設定画面から登録してください。')
  }
  if (!model.trim()) {
    throw new TranslationError('モデルが設定されていません。設定画面から指定してください。')
  }

  const client = createClient(apiKey, baseUrl)

  try {
    const response = await client.chat.completions.create({
      model: model.trim(),
      max_tokens: MAX_OUTPUT_TOKENS,
      messages: [
        { role: 'system', content: buildTextSystemPrompt(source, target, prompt) },
        { role: 'user', content: text }
      ]
    })

    const translated = response.choices[0]?.message?.content?.trim() ?? ''

    if (!translated) {
      throw new TranslationError('翻訳結果が空でした。')
    }

    return translated
  } catch (error) {
    if (error instanceof TranslationError) throw error
    const message = error instanceof Error ? error.message : String(error)
    throw new TranslationError(`${serviceLabel(baseUrl)} APIの呼び出しに失敗しました: ${message}`)
  }
}

export async function translateScreenshot(params: {
  imagePng: Buffer
  source: LanguageCode
  target: LanguageCode
  prompt: string
  apiKey: string
  model: ModelId
  baseUrl?: string
}): Promise<ChatTranslationEntry[]> {
  const { imagePng, source, target, prompt, apiKey, model, baseUrl } = params

  if (!baseUrl?.trim() && !apiKey.trim()) {
    throw new VisionTranslationError('OpenAI APIキーが設定されていません。設定画面から登録してください。')
  }
  if (!model.trim()) {
    throw new VisionTranslationError('モデルが設定されていません。設定画面から指定してください。')
  }

  const client = createClient(apiKey, baseUrl)

  try {
    const response = await client.chat.completions.create({
      model: model.trim(),
      max_tokens: MAX_VISION_OUTPUT_TOKENS,
      messages: [
        { role: 'system', content: buildVisionSystemPrompt(source, target, prompt) },
        {
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: `data:image/png;base64,${imagePng.toString('base64')}` } },
            { type: 'text', text: '画面内のチャット表示を抽出・翻訳してください。' }
          ]
        }
      ]
    })

    const rawText = response.choices[0]?.message?.content ?? ''

    return parseChatTranslationEntries(rawText)
  } catch (error) {
    if (error instanceof VisionTranslationError) throw error
    const message = error instanceof Error ? error.message : String(error)
    throw new VisionTranslationError(`${serviceLabel(baseUrl)} Vision APIの呼び出しに失敗しました: ${message}`)
  }
}
