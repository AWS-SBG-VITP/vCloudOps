import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import convertHeic from 'heic-convert'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sourceDir = path.join(root, 'src/planets/mars/assets/crew/source')
const outputDir = path.join(root, 'src/planets/mars/assets/crew/processed/framed')
const members = [
  ['aditya-katare', 'Aditya Katare', .8, .02, .5],
  ['aryan-khade', 'Aryan Khade', .94, 0, .5],
  ['sarthak-gapate', 'Sarthak Gapate', .55, .03, .5],
  ['ruturaj', 'Ruturaj', .76, .025, .5],
  ['mayank-anand', 'Mayank Anand', .76, .035, .5],
  ['aryan-durgude', 'Aryan Durgude', .78, .015, .5],
  ['mrugesh-kulkarni', 'Mrugesh Kulkarni', .8, .015, .5],
  ['prayag-lohakare', 'Prayag Lohakare', .8, .015, .5],
  ['pruthvi-gangapure', 'Pruthvi Gangapure', .8, .015, .5],
  ['sanskar-dhonde', 'Sanskar Dhonde', .72, .04, .5],
  ['sara-tamboli', 'Sara Tamboli', .8, .02, .5],
  ['arnav-agarwal', 'Arnav Agarwal', .62, .025, .5],
]

await fs.mkdir(outputDir, { recursive: true })
const cellW = 260
const cellH = 325
const labelH = 45
const gap = 24
const columns = 4
const rows = Math.ceil(members.length / columns)
const sheetW = columns * cellW + (columns + 1) * gap
const sheetH = rows * (cellH + labelH) + (rows + 1) * gap
const previews = []

for (const [id, name, widthFactor, topFactor, xFactor] of members) {
  let input
  const pngPath = path.join(sourceDir, `${id}.png`)
  try {
    input = await fs.readFile(pngPath)
  } catch {
    const heic = await fs.readFile(path.join(sourceDir, `${id}.heic`))
    input = Buffer.from(await convertHeic({ buffer: heic, format: 'PNG' }))
  }
  const image = sharp(input)
  const meta = await image.metadata()
  const width = Math.min(meta.width, Math.floor(meta.height * .8), Math.floor(meta.width * widthFactor))
  const height = Math.floor(width * 1.25)
  const left = Math.round((meta.width - width) * xFactor)
  const maxTop = Math.max(0, meta.height - height)
  const top = Math.round(Math.min(maxTop, Math.max(0, meta.height * topFactor)))
  const framed = await image.extract({ left, top, width, height }).resize(1200, 1500, { fit: 'fill' })
    .webp({ quality: 91, effort: 5, smartSubsample: true }).toBuffer()
  await fs.writeFile(path.join(outputDir, `${id}.webp`), framed)
  const preview = await sharp(framed).resize(cellW, cellH, { fit: 'fill' }).png().toBuffer()
  previews.push({ id, name, preview })
  console.log(`Prepared 4:5 framed portrait: ${name}`)
}

for (const [background, suffix] of [['#eee8dc', 'light'], ['#131415', 'dark']]) {
  const ink = background === '#131415' ? '#eee8dc' : '#131415'
  const canvas = sharp({ create: { width: sheetW, height: sheetH, channels: 3, background } })
  const layers = []
  for (let i = 0; i < previews.length; i += 1) {
    const { name, preview } = previews[i]
    const x = gap + (i % columns) * cellW
    const y = gap + Math.floor(i / columns) * (cellH + labelH)
    const label = Buffer.from(`<svg width="${cellW}" height="${labelH}"><text x="4" y="28" fill="${ink}" font-family="Arial,sans-serif" font-size="16">${name}</text></svg>`)
    layers.push({ input: preview, left: x, top: y }, { input: label, left: x, top: y + cellH })
  }
  await canvas.composite(layers).png().toFile(path.join(root, `artifacts/mars-crew/contact-framed-${suffix}.png`))
}
