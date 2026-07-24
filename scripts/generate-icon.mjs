import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = dirname(fileURLToPath(import.meta.url))
const projectRoot = join(__dirname, '..')

const SVG_PATH = join(projectRoot, 'images/QuickTranslator.svg')
const SVG_VIEWBOX_PX = 822.14
const BASE_RENDER_SIZE = 1024
const ICO_SIZES = [16, 32, 48, 256]
const APP_ICON_SIZE = 512

function createIco(entries) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(entries.length, 4)

  const dirEntries = []
  const dataParts = []
  let offset = 6 + 16 * entries.length

  for (const { size, buffer } of entries) {
    const dirEntry = Buffer.alloc(16)
    dirEntry[0] = size >= 256 ? 0 : size
    dirEntry[1] = size >= 256 ? 0 : size
    dirEntry[2] = 0
    dirEntry[3] = 0
    dirEntry.writeUInt16LE(1, 4)
    dirEntry.writeUInt16LE(32, 6)
    dirEntry.writeUInt32LE(buffer.length, 8)
    dirEntry.writeUInt32LE(offset, 12)
    dirEntries.push(dirEntry)
    dataParts.push(buffer)
    offset += buffer.length
  }

  return Buffer.concat([header, ...dirEntries, ...dataParts])
}

async function main() {
  const svgBuffer = readFileSync(SVG_PATH)

  // Rasterize once at high resolution so every smaller size is a clean downscale
  // instead of re-rendering the SVG (and re-paying librsvg's density cost) per size.
  const density = Math.round(96 * (BASE_RENDER_SIZE / SVG_VIEWBOX_PX))
  const baseIcoPng = await sharp(svgBuffer, { density })
    .resize(BASE_RENDER_SIZE, BASE_RENDER_SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer()

  const icoEntries = await Promise.all(
    ICO_SIZES.map(async (size) => ({
      size,
      buffer: await sharp(baseIcoPng).resize(size, size).png().toBuffer()
    }))
  )

  mkdirSync(join(projectRoot, 'build'), { recursive: true })
  writeFileSync(join(projectRoot, 'build/icon.ico'), createIco(icoEntries))
  console.log('Generated build/icon.ico')

  const appIconPng = await sharp(baseIcoPng).resize(APP_ICON_SIZE, APP_ICON_SIZE).png().toBuffer()
  mkdirSync(join(projectRoot, 'resources'), { recursive: true })
  writeFileSync(join(projectRoot, 'resources/icon.png'), appIconPng)
  console.log('Generated resources/icon.png')
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
