import { app, ipcMain, Notification } from 'electron'
import { getAppConfig, setAppConfig } from './config/appConfig'
import { getApiKeys, setApiKey } from './config/rootConfig'
import { TranslationError, translateText } from './services/translator'
import { OscSendError, sendChatboxMessage } from './services/osc'
import { setWidgetExpanded } from './windows/widgetWindow'
import { hideOverlay } from './windows/captureOverlayWindow'
import {
  checkForUpdates,
  getAppVersion,
  getUpdateStatus,
  installUpdateNow
} from './updater'
import type {
  AppSettings,
  AppSettingsPatch,
  TranslateSendResult,
  UpdateStatusMessage
} from '@shared/types'

async function buildSettingsSnapshot(): Promise<AppSettings> {
  const [appConfig, apiKeys] = await Promise.all([getAppConfig(), getApiKeys()])
  return {
    ...appConfig,
    anthropicApiKey: apiKeys.anthropic,
    openaiApiKey: apiKeys.openai,
    localApiKey: apiKeys.local
  }
}

function notifyError(message: string): void {
  if (!Notification.isSupported()) return
  new Notification({
    title: 'Quick Translator - 送信に失敗しました',
    body: message,
    silent: false
  }).show()
}

export function registerIpcHandlers(): void {
  ipcMain.handle('quick-translator:get-settings', (): Promise<AppSettings> => {
    return buildSettingsSnapshot()
  })

  ipcMain.handle(
    'quick-translator:save-settings',
    async (_event, patch: AppSettingsPatch): Promise<AppSettings> => {
      const { anthropicApiKey, openaiApiKey, localApiKey, ...appPatch } = patch
      const tasks: Promise<unknown>[] = []
      if (Object.keys(appPatch).length > 0) tasks.push(setAppConfig(appPatch))
      if (anthropicApiKey !== undefined) tasks.push(setApiKey('anthropic', anthropicApiKey))
      if (openaiApiKey !== undefined) tasks.push(setApiKey('openai', openaiApiKey))
      if (localApiKey !== undefined) tasks.push(setApiKey('local', localApiKey))
      await Promise.all(tasks)
      return buildSettingsSnapshot()
    }
  )

  ipcMain.handle(
    'quick-translator:translate-send',
    async (_event, text: string): Promise<TranslateSendResult> => {
      const trimmed = text.trim()
      if (!trimmed) {
        return { ok: false, error: 'テキストが入力されていません。' }
      }

      try {
        const [appConfig, apiKeys] = await Promise.all([getAppConfig(), getApiKeys()])
        const translated = await translateText({
          text: trimmed,
          source: appConfig.source,
          target: appConfig.target,
          prompt: appConfig.prompt,
          provider: appConfig.provider,
          model: appConfig.provider === 'local' ? appConfig.localModel : appConfig.model,
          apiKey: apiKeys[appConfig.provider],
          baseUrl: appConfig.provider === 'local' ? appConfig.localBaseUrl : ''
        })
        await sendChatboxMessage(translated)
        return { ok: true, translated }
      } catch (error) {
        const message =
          error instanceof TranslationError || error instanceof OscSendError
            ? error.message
            : error instanceof Error
              ? error.message
              : String(error)
        notifyError(message)
        return { ok: false, error: message }
      }
    }
  )

  ipcMain.handle('quick-translator:get-app-version', (): string => getAppVersion())

  ipcMain.handle('quick-translator:get-update-status', (): UpdateStatusMessage => getUpdateStatus())

  ipcMain.handle(
    'quick-translator:check-for-updates',
    (): Promise<UpdateStatusMessage> => checkForUpdates(true)
  )

  ipcMain.on('quick-translator:install-update', () => {
    installUpdateNow()
  })

  ipcMain.on(
    'quick-translator:set-expanded',
    (_event, expanded: boolean, reducedMotion: boolean) => {
      setWidgetExpanded(expanded, { reducedMotion })
    }
  )

  ipcMain.on('quick-translator:close-overlay', () => {
    hideOverlay()
  })

  ipcMain.on('quick-translator:quit', () => {
    app.quit()
  })
}
