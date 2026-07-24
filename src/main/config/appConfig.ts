import path from 'node:path'
import { mergeAndWriteYaml, readYamlObject } from './yamlStore'
import { isSupportedLanguage, type LanguageCode } from '@shared/languages'
import {
  DEFAULT_MODEL_BY_PROVIDER,
  isSupportedModel,
  isSupportedProvider,
  type ModelId,
  type Provider
} from '@shared/models'
import { HARUKOTO_ROOT_DIR } from './rootConfig'

export const APP_CONFIG_DIR = path.join(HARUKOTO_ROOT_DIR, 'Quick Translator')
export const APP_CONFIG_PATH = path.join(APP_CONFIG_DIR, 'config.yml')

export interface QuickTranslatorConfig {
  provider: Provider
  source: LanguageCode
  target: LanguageCode
  prompt: string
  model: ModelId
  localBaseUrl: string
  localModel: string
}

const DEFAULT_CONFIG: QuickTranslatorConfig = {
  provider: 'anthropic',
  source: 'ja',
  target: 'ko',
  prompt: '',
  model: DEFAULT_MODEL_BY_PROVIDER.anthropic,
  localBaseUrl: 'http://localhost:11434/v1',
  localModel: ''
}

export async function getAppConfig(): Promise<QuickTranslatorConfig> {
  const raw = await readYamlObject(APP_CONFIG_PATH)

  const provider =
    typeof raw.provider === 'string' && isSupportedProvider(raw.provider) ? raw.provider : DEFAULT_CONFIG.provider
  const source = typeof raw.source === 'string' && isSupportedLanguage(raw.source) ? raw.source : DEFAULT_CONFIG.source
  const target = typeof raw.target === 'string' && isSupportedLanguage(raw.target) ? raw.target : DEFAULT_CONFIG.target
  const prompt = typeof raw.prompt === 'string' ? raw.prompt : DEFAULT_CONFIG.prompt
  const model =
    typeof raw.model === 'string' && isSupportedModel(provider, raw.model)
      ? raw.model
      : DEFAULT_MODEL_BY_PROVIDER[provider]
  const localBaseUrl = typeof raw.localBaseUrl === 'string' ? raw.localBaseUrl : DEFAULT_CONFIG.localBaseUrl
  const localModel = typeof raw.localModel === 'string' ? raw.localModel : DEFAULT_CONFIG.localModel

  return { provider, source, target, prompt, model, localBaseUrl, localModel }
}

export async function setAppConfig(
  patch: Partial<QuickTranslatorConfig>
): Promise<QuickTranslatorConfig> {
  await mergeAndWriteYaml(APP_CONFIG_PATH, patch)
  return getAppConfig()
}
