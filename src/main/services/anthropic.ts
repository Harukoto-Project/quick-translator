import Anthropic from '@anthropic-ai/sdk'
import type { ImageBlockParam, TextBlockParam } from '@anthropic-ai/sdk/resources/messages'
import type { LanguageCode } from '@shared/languages'
import type { ModelId } from '@shared/models'
import type { ChatTranslationEntry } from '@shared/types'
import { TranslationError, VisionTranslationError } from './errors'
import { buildTextSystemPrompt, buildVisionSystemPrompt, parseChatTranslationEntries } from './promptBuilder'

const MAX_OUTPUT_TOKENS = 400
const MAX_VISION_OUTPUT_TOKENS = 1536

function buildCachedSystem(text: string): Array<TextBlockParam> {
  return [{ type: 'text', text, cache_control: { type: 'ephemeral' } }]
}

export async function translateText(params: {
  text: string
  source: LanguageCode
  target: LanguageCode
  prompt: string
  apiKey: string
  model: ModelId
}): Promise<string> {
  const { text, source, target, prompt, apiKey, model } = params

  if (!apiKey) {
    throw new TranslationError('Anthropic APIキーが設定されていません。設定画面から登録してください。')
  }

  const client = new Anthropic({ apiKey })

  try {
    const response = await client.messages.create({
      model,
      max_tokens: MAX_OUTPUT_TOKENS,
      system: buildCachedSystem(buildTextSystemPrompt(source, target, prompt)),
      messages: [{ role: 'user', content: text }]
    })

    const translated = response.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('')
      .trim()

    if (!translated) {
      throw new TranslationError('翻訳結果が空でした。')
    }

    return translated
  } catch (error) {
    if (error instanceof TranslationError) throw error
    const message = error instanceof Error ? error.message : String(error)
    throw new TranslationError(`Claude APIの呼び出しに失敗しました: ${message}`)
  }
}

export async function translateScreenshot(params: {
  imagePng: Buffer
  source: LanguageCode
  target: LanguageCode
  prompt: string
  apiKey: string
  model: ModelId
}): Promise<ChatTranslationEntry[]> {
  const { imagePng, source, target, prompt, apiKey, model } = params

  if (!apiKey) {
    throw new VisionTranslationError('Anthropic APIキーが設定されていません。設定画面から登録してください。')
  }

  const client = new Anthropic({ apiKey })

  const imageBlock: ImageBlockParam = {
    type: 'image',
    source: { type: 'base64', media_type: 'image/png', data: imagePng.toString('base64') }
  }

  try {
    const response = await client.messages.create({
      model,
      max_tokens: MAX_VISION_OUTPUT_TOKENS,
      system: buildCachedSystem(buildVisionSystemPrompt(source, target, prompt)),
      messages: [
        {
          role: 'user',
          content: [imageBlock, { type: 'text', text: '画面内のチャット表示を抽出・翻訳してください。' }]
        }
      ]
    })

    const rawText = response.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('')

    return parseChatTranslationEntries(rawText)
  } catch (error) {
    if (error instanceof VisionTranslationError) throw error
    const message = error instanceof Error ? error.message : String(error)
    throw new VisionTranslationError(`Claude Vision APIの呼び出しに失敗しました: ${message}`)
  }
}
