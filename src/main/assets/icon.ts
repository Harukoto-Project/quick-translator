import { nativeImage, type NativeImage } from 'electron'
import { join } from 'node:path'

// Generated from images/QuickTranslator.svg via `npm run icon` (scripts/generate-icon.mjs).
const ICON_PNG_PATH = join(__dirname, '../../resources/icon.png')

export function getAppIcon(size?: number): NativeImage {
  const image = nativeImage.createFromPath(ICON_PNG_PATH)
  if (!size || image.isEmpty()) return image
  return image.resize({ width: size, height: size, quality: 'best' })
}
