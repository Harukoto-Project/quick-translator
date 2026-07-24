import { desktopCapturer, screen } from 'electron'

export class CaptureError extends Error {}

const CAPTURE_HEIGHT_PX = 720

export async function captureVRChatWindow(): Promise<Buffer> {
  const display = screen.getPrimaryDisplay()
  const thumbnailSize = { width: display.size.width, height: display.size.height }

  const sources = await desktopCapturer.getSources({
    types: ['window'],
    thumbnailSize,
    fetchWindowIcons: false
  })

  const vrchatSource = sources.find((source) => source.name.toLowerCase().includes('vrchat'))
  if (!vrchatSource) {
    throw new CaptureError('VRChatのウィンドウが見つかりません。起動して画面に表示してください。')
  }

  if (vrchatSource.thumbnail.isEmpty()) {
    throw new CaptureError('VRChatのウィンドウをキャプチャできませんでした。最小化されていないか確認してください。')
  }

  const resizedTo720p = vrchatSource.thumbnail.resize({ height: CAPTURE_HEIGHT_PX })
  return resizedTo720p.toPNG()
}
