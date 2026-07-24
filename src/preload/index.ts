import { contextBridge, ipcRenderer } from 'electron'
import type {
  AppSettings,
  AppSettingsPatch,
  CaptureStatusMessage,
  TranslateSendResult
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
  closeOverlay: (): void => {
    ipcRenderer.send('quick-translator:close-overlay')
  },
  quit: (): void => {
    ipcRenderer.send('quick-translator:quit')
  }
}

contextBridge.exposeInMainWorld('api', api)

export type QuickTranslatorApi = typeof api
