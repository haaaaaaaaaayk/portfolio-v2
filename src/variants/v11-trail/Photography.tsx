/**
 * Photography: the same rail as Work, as Luca Pfister keeps his photos in the same row as his projects. Each photo
 * keeps its own shape inside the 560 box (landscapes 560 wide, portraits 560 tall), top-aligned, snapping under the
 * heading. No caption unless one is written in photos.json: a photo doesn't need words to be understood.
 *
 * Add photos with `npm run photos -- <folder>`: it turns them upright, fits them to 1440px, strips all metadata
 * (GPS too) and writes src/content/photos.json. Reorder or caption them there.
 * Until there are photos, development shows empty frames in typical shapes; production shows nothing.
 */
import photos from '../../content/photos.json'
import { Rail, type Piece } from './WorkRails'

type Photo = { file: string; caption: string; w: number; h: number }

const PHOTOS: Piece[] = (photos as Photo[]).map((p) => ({
  id: p.file,
  kind: 'photo',
  media: `photos/${p.file}`,
  ratio: p.w / p.h,
  name: '',
  line: p.caption,
  label: p.caption || 'Photograph',
  href: '',
}))

/* Luca's photo row mixes 4:3, 3:4 and square; these frames show that rhythm until real photos arrive. */
const FRAMES: Piece[] = [4 / 3, 3 / 4, 1, 4 / 3, 3 / 4, 3 / 2].map((ratio, i) => ({
  id: `frame${i}`, kind: 'placeholder', ratio, name: '', line: '', label: 'Photo to come', href: '#photography',
}))

export function Photography() {
  const pieces = PHOTOS.length ? PHOTOS : import.meta.env.DEV ? FRAMES : []
  if (!pieces.length) return null
  return <Rail id="photography" eyebrow="Photography" title="What I see on the way." pieces={pieces} />
}
