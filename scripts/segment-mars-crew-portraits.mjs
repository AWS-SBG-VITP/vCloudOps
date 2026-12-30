import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import convertHeic from 'heic-convert'
import { removeBackground } from '@imgly/background-removal-node'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sourceDir = path.join(root, 'src/planets/mars/assets/crew/source')
const outputDir = path.join(root, 'artifacts/mars-crew/segmented')
const members = [
  ['aditya-katare', 'Aditya Katare'], ['aryan-khade', 'Aryan Khade'], ['sarthak-gapate', 'Sarthak Gapate'],
  ['ruturaj', 'Ruturaj'], ['mayank-anand', 'Mayank Anand'], ['aryan-durgude', 'Aryan Durgude'],
  ['mrugesh-kulkarni', 'Mrugesh Kulkarni'], ['prayag-lohakare', 'Prayag Lohakare'], ['pruthvi-gangapure', 'Pruthvi Gangapure'],
  ['sanskar-dhonde', 'Sanskar Dhonde'], ['sara-tamboli', 'Sara Tamboli'], ['arnav-agarwal', 'Arnav Agarwal'],
]

await fs.mkdir(outputDir, { recursive: true })
for (const [id, name] of members) {
  let input
  try {
    input = await fs.readFile(path.join(sourceDir, `${id}.png`))
  } catch {
    const heic = await fs.readFile(path.join(sourceDir, `${id}.heic`))
    input = Buffer.from(await convertHeic({ buffer: heic, format: 'PNG' }))
  }
  const foreground = await removeBackground(new Blob([input], { type: 'image/png' }), {
    model: 'medium',
    output: { format: 'image/png', type: 'foreground', quality: 1 },
    debug: false,
  })
  await fs.writeFile(path.join(outputDir, `${id}.png`), Buffer.from(await foreground.arrayBuffer()))
  console.log(`Segmented ${name}`)
}
