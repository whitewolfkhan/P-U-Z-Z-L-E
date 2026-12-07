/**
 * One-off artwork import: converts the high-resolution source art in
 * `public/images 2` into web-ready JPEGs used by the game.
 *
 * - keeps the 1536x1024 canvas so SVG piece rendering stays crisp at board scale
 * - mozjpeg + progressive encoding keeps each file around 300-500 KB
 * - photographic PNG sources become .jpg, so update the ARTWORKS paths if you
 *   add new files
 *
 * Usage: node scripts/optimize-artwork.mjs
 */
import { mkdir, readdir, rm, stat } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const root = path.resolve(import.meta.dirname, '..')
// High-resolution originals are kept outside `public` so they are not shipped.
// Pass a directory as the first argument to override.
const sourceDir = path.resolve(process.argv[2] ?? path.join(root, 'artwork-source', 'images-2'))
const puzzleDir = path.join(sourceDir, 'puzzles')
const outPuzzles = path.join(root, 'public', 'images', 'puzzles')
const outImages = path.join(root, 'public', 'images')

const JPEG = { quality: 82, mozjpeg: true, progressive: true, chromaSubsampling: '4:2:0' }

await mkdir(outPuzzles, { recursive: true })

const files = (await readdir(puzzleDir)).filter((name) => /^art-\d+\.(jpe?g|png)$/i.test(name))
const results = []

for (const file of files.sort()) {
  const base = file.replace(/\.(jpe?g|png)$/i, '')
  const target = path.join(outPuzzles, `${base}.jpg`)
  await sharp(path.join(puzzleDir, file))
    .rotate()
    .jpeg(JPEG)
    .toFile(target)
  await rm(path.join(outPuzzles, `${base}.png`), { force: true })
  results.push({ target, bytes: (await stat(target)).size })
}

const hero = path.join(sourceDir, 'coastal-puzzle.png')
const heroTarget = path.join(outImages, 'coastal-puzzle.jpg')
await sharp(hero).rotate().jpeg(JPEG).toFile(heroTarget)
await rm(path.join(outImages, 'coastal-puzzle.png'), { force: true })
results.push({ target: heroTarget, bytes: (await stat(heroTarget)).size })

const total = results.reduce((sum, item) => sum + item.bytes, 0)
for (const item of results) {
  console.log(`${path.basename(item.target).padEnd(20)} ${Math.round(item.bytes / 1024)} KB`)
}
console.log(`total ${(total / 1024 / 1024).toFixed(1)} MB across ${results.length} files`)
