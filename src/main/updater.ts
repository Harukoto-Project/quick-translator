import { app, Notification } from 'electron'
import electronUpdater from 'electron-updater'
import type { UpdateStatusMessage } from '@shared/types'

// electron-updater is CommonJS; its named exports aren't statically analyzable
// under Node ESM, so pull autoUpdater off the default export instead.
const { autoUpdater } = electronUpdater

type UpdaterCallbacks = {
  onBeforeInstall?: () => void
  onStateChange?: (status: UpdateStatusMessage) => void
}

let currentStatus: UpdateStatusMessage = { status: 'idle' }
let callbacks: UpdaterCallbacks = {}
let initialized = false
let pendingManualCheck = false

function setStatus(status: UpdateStatusMessage): void {
  currentStatus = status
  callbacks.onStateChange?.(status)
}

function notify(title: string, body: string, onClick?: () => void): void {
  if (!Notification.isSupported()) return
  const notification = new Notification({ title, body, silent: false })
  if (onClick) {
    notification.on('click', onClick)
  }
  notification.show()
}

export function getAppVersion(): string {
  return app.getVersion()
}

export function getUpdateStatus(): UpdateStatusMessage {
  return currentStatus
}

export function installUpdateNow(): void {
  if (currentStatus.status !== 'ready') return
  callbacks.onBeforeInstall?.()
  autoUpdater.quitAndInstall(false, true)
}

export async function checkForUpdates(manual = false): Promise<UpdateStatusMessage> {
  if (!app.isPackaged) {
    const status: UpdateStatusMessage = {
      status: 'error',
      message: '開発モードでは更新確認は利用できません。'
    }
    setStatus(status)
    if (manual) {
      notify('Quick Translator', status.message)
    }
    return status
  }

  pendingManualCheck = manual
  setStatus({ status: 'checking' })

  try {
    const result = await autoUpdater.checkForUpdates()
    if (!result) {
      const status: UpdateStatusMessage = {
        status: 'error',
        message: '更新サーバーに接続できませんでした。'
      }
      setStatus(status)
      if (manual) notify('Quick Translator', status.message)
      pendingManualCheck = false
      return status
    }
    return currentStatus
  } catch (error) {
    pendingManualCheck = false
    const message = error instanceof Error ? error.message : String(error)
    const status: UpdateStatusMessage = {
      status: 'error',
      message: `更新の確認に失敗しました: ${message}`
    }
    setStatus(status)
    if (manual) notify('Quick Translator - 更新エラー', status.message)
    return status
  }
}

export function setupAutoUpdater(options: UpdaterCallbacks = {}): void {
  callbacks = options
  if (initialized || !app.isPackaged) return
  initialized = true

  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.allowPrerelease = false

  autoUpdater.on('checking-for-update', () => {
    setStatus({ status: 'checking' })
  })

  autoUpdater.on('update-available', (info) => {
    setStatus({ status: 'available', version: info.version })
    if (pendingManualCheck) {
      notify('Quick Translator', `新しいバージョン ${info.version} をダウンロードしています...`)
    }
  })

  autoUpdater.on('download-progress', (progress) => {
    const version =
      currentStatus.status === 'available' || currentStatus.status === 'downloading'
        ? currentStatus.version
        : undefined
    setStatus({
      status: 'downloading',
      percent: Math.round(progress.percent),
      version
    })
  })

  autoUpdater.on('update-not-available', () => {
    setStatus({ status: 'not-available' })
    if (pendingManualCheck) {
      notify('Quick Translator', '最新バージョンを利用中です。')
    }
    pendingManualCheck = false
  })

  autoUpdater.on('update-downloaded', (info) => {
    pendingManualCheck = false
    setStatus({ status: 'ready', version: info.version })
    notify(
      'Quick Translator - 更新の準備ができました',
      `バージョン ${info.version} をインストールするにはクリックして再起動してください。`,
      () => installUpdateNow()
    )
  })

  autoUpdater.on('error', (error) => {
    const failedDuringDownload =
      currentStatus.status === 'available' || currentStatus.status === 'downloading'
    const wasManualCheck = pendingManualCheck
    pendingManualCheck = false
    const message = error?.message ?? String(error)
    setStatus({
      status: 'error',
      message
    })
    if (wasManualCheck && failedDuringDownload) {
      notify('Quick Translator - 更新エラー', message)
    }
  })

  void checkForUpdates(false)
}
