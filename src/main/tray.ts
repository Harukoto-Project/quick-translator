import { app, Menu, Tray, type BrowserWindow, type MenuItemConstructorOptions } from 'electron'
import { getAppIcon } from './assets/icon'
import { checkForUpdates, getUpdateStatus, installUpdateNow } from './updater'

export function createTray(
  widgetWindow: BrowserWindow,
  onQuit: () => void
): { tray: Tray; rebuildMenu: () => void } {
  const tray = new Tray(getAppIcon(32))
  tray.setToolTip('Quick Translator')

  const rebuildMenu = (): void => {
    const isVisible = widgetWindow.isVisible()
    const updateStatus = getUpdateStatus()
    const items: MenuItemConstructorOptions[] = [
      {
        label: isVisible ? 'ウィジェットを隠す' : 'ウィジェットを表示',
        click: () => (isVisible ? widgetWindow.hide() : widgetWindow.show())
      },
      { type: 'separator' },
      {
        label: '更新を確認',
        enabled: updateStatus.status !== 'checking' && updateStatus.status !== 'downloading',
        click: () => {
          void checkForUpdates(true)
        }
      }
    ]

    if (updateStatus.status === 'ready') {
      items.push({
        label: `再起動して v${updateStatus.version} を適用`,
        click: () => installUpdateNow()
      })
    } else if (updateStatus.status === 'downloading') {
      items.push({
        label: `ダウンロード中... ${updateStatus.percent}%`,
        enabled: false
      })
    }

    items.push({ type: 'separator' }, { label: '終了', click: onQuit })

    tray.setContextMenu(Menu.buildFromTemplate(items))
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

  return { tray, rebuildMenu }
}
