import { app } from 'electron'
import path from 'node:path'
import { mergeAndWriteYaml, readYamlObject } from './yamlStore'
import type { Provider } from '@shared/models'

export const HARUKOTO_ROOT_DIR = path.join(app.getPath('appData'), 'Harukoto Project')
export const ROOT_CONFIG_PATH = path.join(HARUKOTO_ROOT_DIR, 'config.yml')

interface RootConfig {
  anthropic_api_key?: string
  openai_api_key?: string
  local_api_key?: string
}

const API_KEY_FIELD: Record<Provider, keyof RootConfig> = {
  anthropic: 'anthropic_api_key',
  openai: 'openai_api_key',
  local: 'local_api_key'
}

export type ApiKeys = Record<Provider, string>

export async function getApiKeys(): Promise<ApiKeys> {
  const config = (await readYamlObject(ROOT_CONFIG_PATH)) as RootConfig
  return {
    anthropic: typeof config.anthropic_api_key === 'string' ? config.anthropic_api_key : '',
    openai: typeof config.openai_api_key === 'string' ? config.openai_api_key : '',
    local: typeof config.local_api_key === 'string' ? config.local_api_key : ''
  }
}

export async function getApiKey(provider: Provider): Promise<string> {
  const keys = await getApiKeys()
  return keys[provider]
}

export async function setApiKey(provider: Provider, apiKey: string): Promise<void> {
  await mergeAndWriteYaml(ROOT_CONFIG_PATH, { [API_KEY_FIELD[provider]]: apiKey })
}
