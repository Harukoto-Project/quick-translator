export const PROVIDERS = ['anthropic', 'openai', 'local'] as const

export type Provider = (typeof PROVIDERS)[number]

export const PROVIDER_LABELS: Record<Provider, string> = {
  anthropic: 'Anthropic (Claude)',
  openai: 'OpenAI (ChatGPT)',
  local: 'Local LLM'
}

export function isSupportedProvider(value: string): value is Provider {
  return (PROVIDERS as readonly string[]).includes(value)
}

export const ANTHROPIC_MODELS = [
  'claude-sonnet-5',
  'claude-sonnet-4.6',
  'claude-haiku-4-5-20251001',
  'claude-opus-4-8'
] as const

export const OPENAI_MODELS = [
  'gpt-5.1',
  'gpt-5.1-mini',
  'gpt-4.1',
  'gpt-4.1-mini',
  'gpt-4o',
  'gpt-4o-mini'
] as const

export type ModelId = string

export const MODEL_LABELS: Record<string, string> = {
  'claude-sonnet-5': 'Claude Sonnet 5',
  'claude-sonnet-4.6': 'Claude Sonnet 4.6',
  'claude-haiku-4-5-20251001': 'Claude Haiku 4.5',
  'claude-opus-4-8': 'Claude Opus 4.8',
  'gpt-5.1': 'GPT-5.1',
  'gpt-5.1-mini': 'GPT-5.1 mini',
  'gpt-4.1': 'GPT-4.1',
  'gpt-4.1-mini': 'GPT-4.1 mini',
  'gpt-4o': 'GPT-4o',
  'gpt-4o-mini': 'GPT-4o mini'
}

export const DEFAULT_MODEL_BY_PROVIDER: Record<Provider, string> = {
  anthropic: 'claude-sonnet-5',
  openai: 'gpt-5.1',
  local: ''
}

export function getModelsForProvider(provider: Provider): readonly string[] {
  switch (provider) {
    case 'anthropic':
      return ANTHROPIC_MODELS
    case 'openai':
      return OPENAI_MODELS
    case 'local':
      return []
  }
}

export function isSupportedModel(provider: Provider, value: string): boolean {
  if (provider === 'local') return true
  return getModelsForProvider(provider).includes(value)
}
