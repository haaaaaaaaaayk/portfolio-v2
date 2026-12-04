#!/usr/bin/env node
/**
 * Adds photos to the Photography rail: `npm run photos -- <folder or files>`
 *
 * For each image (jpg, jpeg, png, heic, webp, tif):
 *  - turns it the right way up (ffmpeg applies the camera's EXIF orientation)
 *  - fits it inside 1440px on its long side (2× the 560px card plus room), never upscaling
 *  - saves it as WebP (cwebp), quality 82, with ALL metadata dropped, GPS location included
 *  - writes public/photos/<name>.webp
 * Then rebuilds src/content/photos.json from what's in public/photos, keeping any caption you wrote,
 * in the order: existing entries first (as you arranged them), new ones after.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, extname, join, resolve } from 'node:path'

const OUT = resolve('public/photos')
const JSON_PATH = resolve('src/content/photos.json')
const EXT = /\.(jpe?g|png|heic|webp|tiff?)$/i

const args = process.argv.slice(2)
if (!args.length) {
  console.error('usage: npm run photos -- <folder or image files>')
  process.exit(1)
}
const inputs = args.flatMap((a) =>
  statSync(a).isDirectory() ? readdirSync(a).filter((f) => EXT.test(f)).sort().map((f) => join(a, f)) : [a],
)
mkdirSync(OUT, { recursive: true })

const slug = (f) =>
  basename(f, extname(f)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'photo'

for (const src of inputs) {
  const out = join(OUT, `${slug(src)}.webp`)
  const tmp = join(tmpdir(), `photo-${process.pid}.png`)
  // ffmpeg: upright + resized, metadata dropped; cwebp: encode, keeping no metadata at all
  execFileSync('ffmpeg', [
    '-v', 'error', '-y', '-i', src,
    '-vf', "scale='if(gte(iw,ih),min(1440,iw),-2)':'if(gte(iw,ih),-2,min(1440,ih))'",
    '-map_metadata', '-1', '-frames:v', '1', tmp,
  ])
  execFileSync('cwebp', ['-quiet', '-q', '82', '-metadata', 'none', tmp, '-o', out])
  rmSync(tmp)
  console.log('added', basename(out))
}

const size = (file) => {
  const [w, h] = execFileSync('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file,
  ]).toString().trim().split(',').map(Number)
  return { w, h }
}

const old = existsSync(JSON_PATH) ? JSON.parse(readFileSync(JSON_PATH, 'utf8')) : []
const files = readdirSync(OUT).filter((f) => f.endsWith('.webp'))
const kept = old.filter((p) => files.includes(p.file))
const added = files.filter((f) => !kept.some((p) => p.file === f)).sort().map((file) => ({ file, caption: '' }))
const list = [...kept, ...added].map((p) => ({ ...p, ...size(join(OUT, p.file)) }))
writeFileSync(JSON_PATH, JSON.stringify(list, null, 2) + '\n')
console.log(`${list.length} photos in src/content/photos.json`)
