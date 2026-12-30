import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const inputDir = path.join(root, 'artifacts/mars-crew/segmented')
const outputDir = path.join(root, 'src/planets/mars/assets/crew/processed')
const members = [
  ['aditya-katare', 'Aditya Katare'], ['aryan-khade', 'Aryan Khade'], ['sarthak-gapate', 'Sarthak Gapate'],
  ['ruturaj', 'Ruturaj'], ['mayank-anand', 'Mayank Anand'], ['aryan-durgude', 'Aryan Durgude'],
  ['mrugesh-kulkarni', 'Mrugesh Kulkarni'], ['prayag-lohakare', 'Prayag Lohakare'], ['pruthvi-gangapure', 'Pruthvi Gangapure'],
  ['sanskar-dhonde', 'Sanskar Dhonde'], ['sara-tamboli', 'Sara Tamboli'], ['arnav-agarwal', 'Arnav Agarwal'],
]

await fs.mkdir(path.join(outputDir, 'master'), { recursive: true })
for (const [id, name] of members) {
  const source = path.join(inputDir, `${id}.png`)
  const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  let left = info.width
  let top = info.height
  let right = -1
  let bottom = -1
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      if (data[(y * info.width + x) * 4 + 3] > 0) {
        left = Math.min(left, x)
        top = Math.min(top, y)
        right = Math.max(right, x)
        bottom = Math.max(bottom, y)
      }
    }
  }
  if (right < left || bottom < top) throw new Error(`Segmentation returned an empty portrait for ${name}`)
  const padX = Math.round((right - left + 1) * .025)
  const padY = Math.round((bottom - top + 1) * .025)
  left = Math.max(0, left - padX)
  top = Math.max(0, top - padY)
  right = Math.min(info.width - 1, right + padX)
  bottom = Math.min(info.height - 1, bottom + padY)
  const trimmed = sharp(source).extract({ left, top, width: right - left + 1, height: bottom - top + 1 }).png()
  await trimmed.clone().webp({ lossless: true, effort: 5, alphaQuality: 100 }).toFile(path.join(outputDir, 'master', `${id}.webp`))
  await trimmed.resize({ width: 1600, height: 2200, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 91, effort: 5, alphaQuality: 100 }).toFile(path.join(outputDir, `${id}.webp`))
  console.log(`Optimized ${name}`)
}

const cellWidth = 250
const cellHeight = 330
const gap = 22
const columns = 4
const rows = Math.ceil(members.length / columns)
for (const [background, suffix] of [['#131415', 'dark'], ['#eee8dc', 'light']]) {
  const canvas = sharp({ create: {
    width: columns * cellWidth + (columns + 1) * gap,
    height: rows * (cellHeight + 42) + (rows + 1) * gap,
    channels: 4,
    background,
  } })
  const ink = background === '#131415' ? '#eee8dc' : '#131415'
  const composites = []
  for (let i = 0; i < members.length; i += 1) {
    const [id, name] = members[i]
    const x = gap + (i % columns) * cellWidth
    const y = gap + Math.floor(i / columns) * (cellHeight + 42)
    const image = await sharp(path.join(outputDir, `${id}.webp`))
      .resize(cellWidth, cellHeight, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png().toBuffer()
    const label = Buffer.from(`<svg width="${cellWidth}" height="42"><text x="4" y="27" fill="${ink}" font-family="Arial,sans-serif" font-size="16">${name}</text></svg>`)
    composites.push({ input: image, left: x, top: y }, { input: label, left: x, top: y + cellHeight })
  }
  await canvas.composite(composites).png().toFile(path.join(root, `artifacts/mars-crew/contact-${suffix}.png`))
}
console.log('Wrote light and dark contact sheets to artifacts/mars-crew')
