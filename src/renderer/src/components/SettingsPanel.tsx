import { useCallback, useEffect, useMemo, useState, type JSX } from 'react'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Loader2, RefreshCw, Save, X } from 'lucide-react'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Textarea } from './ui/textarea'
import { Button } from './ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { LANGUAGE_LABELS, SUPPORTED_LANGUAGES, type LanguageCode } from '@shared/languages'
import {
  DEFAULT_MODEL_BY_PROVIDER,
  getModelsForProvider,
  MODEL_LABELS,
  PROVIDER_LABELS,
  PROVIDERS,
  type ModelId,
  type Provider
} from '@shared/models'
import type { AppSettings, AppSettingsPatch, UpdateStatusMessage } from '@shared/types'

interface SettingsPanelProps {
  settings: AppSettings
  reducedMotion: boolean
  onSettingsChange: (settings: AppSettings) => void
  onClose: () => void
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error'

const API_KEY_LABEL: Record<Provider, string> = {
  anthropic: 'Anthropic APIキー',
  openai: 'OpenAI APIキー',
  local: 'APIキー (任意)'
}

const API_KEY_PLACEHOLDER: Record<Provider, string> = {
  anthropic: 'sk-ant-...',
  openai: 'sk-...',
  local: '未設定可 (サーバー側で不要な場合)'
}

export default function SettingsPanel({
  settings,
  reducedMotion,
  onSettingsChange,
  onClose
}: SettingsPanelProps): JSX.Element {
  const [provider, setProvider] = useState<Provider>(settings.provider)
  const [anthropicApiKey, setAnthropicApiKey] = useState(settings.anthropicApiKey)
  const [openaiApiKey, setOpenaiApiKey] = useState(settings.openaiApiKey)
  const [localApiKey, setLocalApiKey] = useState(settings.localApiKey)
  const [showApiKey, setShowApiKey] = useState(false)
  const [source, setSource] = useState<LanguageCode>(settings.source)
  const [target, setTarget] = useState<LanguageCode>(settings.target)
  const [prompt, setPrompt] = useState(settings.prompt)
  const [model, setModel] = useState<ModelId>(settings.model)
  const [localBaseUrl, setLocalBaseUrl] = useState(settings.localBaseUrl)
  const [localModel, setLocalModel] = useState(settings.localModel)
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [appVersion, setAppVersion] = useState('')
  const [updateStatus, setUpdateStatus] = useState<UpdateStatusMessage>({ status: 'idle' })

  useEffect(() => {
    void window.api.getAppVersion().then(setAppVersion)
    void window.api.getUpdateStatus().then(setUpdateStatus)
    return window.api.onUpdateStatus(setUpdateStatus)
  }, [])

  const apiKeyByProvider: Record<Provider, string> = {
    anthropic: anthropicApiKey,
    openai: openaiApiKey,
    local: localApiKey
  }
  const setApiKeyByProvider: Record<Provider, (value: string) => void> = {
    anthropic: setAnthropicApiKey,
    openai: setOpenaiApiKey,
    local: setLocalApiKey
  }

  const handleProviderChange = useCallback(
    (value: Provider): void => {
      setProvider(value)
      if (value !== 'local' && !getModelsForProvider(value).includes(model)) {
        setModel(DEFAULT_MODEL_BY_PROVIDER[value])
      }
    },
    [model]
  )

  const isDirty = useMemo(
    () =>
      provider !== settings.provider ||
      anthropicApiKey !== settings.anthropicApiKey ||
      openaiApiKey !== settings.openaiApiKey ||
      localApiKey !== settings.localApiKey ||
      source !== settings.source ||
      target !== settings.target ||
      prompt !== settings.prompt ||
      model !== settings.model ||
      localBaseUrl !== settings.localBaseUrl ||
      localModel !== settings.localModel,
    [
      provider,
      anthropicApiKey,
      openaiApiKey,
      localApiKey,
      source,
      target,
      prompt,
      model,
      localBaseUrl,
      localModel,
      settings
    ]
  )

  const handleSave = useCallback(async (): Promise<void> => {
    setSaveState('saving')
    try {
      const patch: AppSettingsPatch = {}
      if (provider !== settings.provider) patch.provider = provider
      if (anthropicApiKey !== settings.anthropicApiKey) patch.anthropicApiKey = anthropicApiKey
      if (openaiApiKey !== settings.openaiApiKey) patch.openaiApiKey = openaiApiKey
      if (localApiKey !== settings.localApiKey) patch.localApiKey = localApiKey
      if (source !== settings.source) patch.source = source
      if (target !== settings.target) patch.target = target
      if (prompt !== settings.prompt) patch.prompt = prompt
      if (model !== settings.model) patch.model = model
      if (localBaseUrl !== settings.localBaseUrl) patch.localBaseUrl = localBaseUrl
      if (localModel !== settings.localModel) patch.localModel = localModel

      const next = await window.api.saveSettings(patch)
      onSettingsChange(next)
      setSaveState('saved')
      setTimeout(() => setSaveState('idle'), 1500)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : String(error))
      setSaveState('error')
    }
  }, [
    provider,
    anthropicApiKey,
    openaiApiKey,
    localApiKey,
    source,
    target,
    prompt,
    model,
    localBaseUrl,
    localModel,
    settings,
    onSettingsChange
  ])

  const availableModels = provider === 'local' ? [] : getModelsForProvider(provider)

  const updateStatusLabel = useMemo((): string => {
    switch (updateStatus.status) {
      case 'checking':
        return '更新を確認中...'
      case 'available':
        return `v${updateStatus.version} をダウンロード準備中`
      case 'downloading':
        return `ダウンロード中... ${updateStatus.percent}%`
      case 'ready':
        return `v${updateStatus.version} の準備完了`
      case 'not-available':
        return '最新バージョンです'
      case 'error':
        return updateStatus.message
      default:
        return ''
    }
  }, [updateStatus])

  const isUpdateBusy =
    updateStatus.status === 'checking' || updateStatus.status === 'downloading'

  return (
    <motion.div
      key="settings-panel"
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -8 }}
      animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -6 }}
      transition={
        reducedMotion ? { duration: 0.15, ease: 'linear' } : { type: 'spring', damping: 22, stiffness: 260 }
      }
      style={{ transformOrigin: 'top right' }}
      className="mx-2 mb-2 flex flex-1 flex-col gap-4 overflow-y-auto rounded-xl border border-border bg-popover/70 p-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-tight">設定</h2>
        <Button
          size="icon"
          variant="ghost"
          className="size-7 rounded-full"
          onClick={onClose}
          aria-label="閉じる"
        >
          <X className="size-4" />
        </Button>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>翻訳エンジン</Label>
        <Select value={provider} onValueChange={(value) => handleProviderChange(value as Provider)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PROVIDERS.map((providerId) => (
              <SelectItem key={providerId} value={providerId}>
                {PROVIDER_LABELS[providerId]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="provider-api-key">{API_KEY_LABEL[provider]}</Label>
        <div className="relative">
          <Input
            id="provider-api-key"
            type={showApiKey ? 'text' : 'password'}
            value={apiKeyByProvider[provider]}
            onChange={(event) => setApiKeyByProvider[provider](event.target.value)}
            placeholder={API_KEY_PLACEHOLDER[provider]}
            className="pr-9"
            autoComplete="off"
          />
          <button
            type="button"
            onClick={() => setShowApiKey((prev) => !prev)}
            className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            aria-label={showApiKey ? 'APIキーを隠す' : 'APIキーを表示'}
          >
            {showApiKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        {provider === 'local' ? (
          <p className="text-xs text-muted-foreground">
            Ollama / LM Studio などOpenAI互換のローカルLLMサーバーに接続します。APIキーが不要な場合は空欄でも構いません。
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            %appdata%\Harukoto Project\config.yml に保存され、他のHarukoto Projectアプリと共有されます。
          </p>
        )}
      </div>

      {provider === 'local' ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="local-base-url">エンドポイントURL</Label>
            <Input
              id="local-base-url"
              value={localBaseUrl}
              onChange={(event) => setLocalBaseUrl(event.target.value)}
              placeholder="http://localhost:11434/v1"
              autoComplete="off"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="local-model">モデル名</Label>
            <Input
              id="local-model"
              value={localModel}
              onChange={(event) => setLocalModel(event.target.value)}
              placeholder="例: llama3.1"
              autoComplete="off"
            />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <Label>モデル</Label>
          <Select value={model} onValueChange={(value) => setModel(value)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableModels.map((modelId) => (
                <SelectItem key={modelId} value={modelId}>
                  {MODEL_LABELS[modelId] ?? modelId}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label>翻訳元</Label>
          <Select value={source} onValueChange={(value) => setSource(value as LanguageCode)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SUPPORTED_LANGUAGES.map((lang) => (
                <SelectItem key={lang} value={lang}>
                  {LANGUAGE_LABELS[lang]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>翻訳先</Label>
          <Select value={target} onValueChange={(value) => setTarget(value as LanguageCode)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SUPPORTED_LANGUAGES.map((lang) => (
                <SelectItem key={lang} value={lang}>
                  {LANGUAGE_LABELS[lang]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5">
        <Label htmlFor="custom-prompt">カスタムプロンプト</Label>
        <Textarea
          id="custom-prompt"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="口調や表現の指定 (任意)"
          className="min-h-24 flex-1 resize-none"
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        {saveState === 'error' ? (
          <p className="text-xs text-destructive">{errorMessage}</p>
        ) : (
          <span className="text-xs text-muted-foreground">
            {saveState === 'saved' ? '保存しました' : ''}
          </span>
        )}
        <Button
          onClick={() => void handleSave()}
          disabled={!isDirty || saveState === 'saving'}
          className="gap-2"
        >
          {saveState === 'saving' ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          保存
        </Button>
      </div>

      <div className="flex flex-col gap-2 border-t border-border pt-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium">バージョン {appVersion || '...'}</p>
            {updateStatusLabel && (
              <p
                className={
                  updateStatus.status === 'error'
                    ? 'truncate text-[11px] text-destructive'
                    : 'truncate text-[11px] text-muted-foreground'
                }
              >
                {updateStatusLabel}
              </p>
            )}
          </div>
          {updateStatus.status === 'ready' ? (
            <Button size="sm" className="shrink-0 gap-1.5" onClick={() => window.api.installUpdate()}>
              <RefreshCw className="size-3.5" />
              再起動して更新
            </Button>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              className="shrink-0 gap-1.5"
              disabled={isUpdateBusy}
              onClick={() => void window.api.checkForUpdates()}
            >
              {isUpdateBusy ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <RefreshCw className="size-3.5" />
              )}
              更新を確認
            </Button>
          )}
        </div>
      </div>
    </motion.div>
  )
}
