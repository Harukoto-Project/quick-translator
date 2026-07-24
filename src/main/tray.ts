import { app, Menu, Tray, type BrowserWindow } from 'electron'
import { getAppIcon } from './assets/icon'

export function createTray(widgetWindow: BrowserWindow, onQuit: () => void): Tray {
  const tray = new Tray(getAppIcon(32))
  tray.setToolTip('Quick Translator')

  const rebuildMenu = (): void => {
    const isVisible = widgetWindow.isVisible()
    tray.setContextMenu(
      Menu.buildFromTemplate([
        {
          label: isVisible ? 'ウィジェットを隠す' : 'ウィジェットを表示',
          click: () => (isVisible ? widgetWindow.hide() : widgetWindow.show())
        },
        { type: 'separator' },
        { label: '終了', click: onQuit }
      ])
    )
  }

  tray.on('click', () => {
    if (widgetWindow.isVisible()) {
      widgetWindow.hide()
    } else {
      widgetWindow.show()
    }
  })

  widgetWindow.on('show', rebuildMenu)
  widgetWindow.on('hide', rebuildMenu)
  rebuildMenu()

  app.on('before-quit', () => tray.destroy())

  return tray
}
