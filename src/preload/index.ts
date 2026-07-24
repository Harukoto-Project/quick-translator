import { contextBridge, ipcRenderer } from 'electron'
import type {
  AppSettings,
  AppSettingsPatch,
  CaptureStatusMessage,
  TranslateSendResult,
  UpdateStatusMessage
} from '@shared/types'

const api = {
  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke('quick-translator:get-settings'),
  saveSettings: (patch: AppSettingsPatch): Promise<AppSettings> =>
    ipcRenderer.invoke('quick-translator:save-settings', patch),
  translateAndSend: (text: string): Promise<TranslateSendResult> =>
    ipcRenderer.invoke('quick-translator:translate-send', text),
  setExpanded: (expanded: boolean, reducedMotion: boolean): void => {
    ipcRenderer.send('quick-translator:set-expanded', expanded, reducedMotion)
  },
  onFocusInput: (callback: () => void): (() => void) => {
    const listener = (): void => callback()
    ipcRenderer.on('quick-translator:focus-input', listener)
    return () => ipcRenderer.removeListener('quick-translator:focus-input', listener)
  },
  onCaptureUpdate: (callback: (message: CaptureStatusMessage) => void): (() => void) => {
    const listener = (_event: unknown, message: CaptureStatusMessage): void => callback(message)
    ipcRenderer.on('quick-translator:capture-status', listener)
    return () => ipcRenderer.removeListener('quick-translator:capture-status', listener)
  },
  getAppVersion: (): Promise<string> => ipcRenderer.invoke('quick-translator:get-app-version'),
  getUpdateStatus: (): Promise<UpdateStatusMessage> =>
    ipcRenderer.invoke('quick-translator:get-update-status'),
  checkForUpdates: (): Promise<UpdateStatusMessage> =>
    ipcRenderer.invoke('quick-translator:check-for-updates'),
  installUpdate: (): void => {
    ipcRenderer.send('quick-translator:install-update')
  },
  onUpdateStatus: (callback: (status: UpdateStatusMessage) => void): (() => void) => {
    const listener = (_event: unknown, status: UpdateStatusMessage): void => callback(status)
    ipcRenderer.on('quick-translator:update-status', listener)
    return () => ipcRenderer.removeListener('quick-translator:update-status', listener)
  },
  closeOverlay: (): void => {
    ipcRenderer.send('quick-translator:close-overlay')
  },
  quit: (): void => {
    ipcRenderer.send('quick-translator:quit')
  }
}

contextBridge.exposeInMainWorld('api', api)

export type QuickTranslatorApi = typeof api
