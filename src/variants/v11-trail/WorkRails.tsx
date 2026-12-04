/**
 * Work as a horizontal rail, chosen 2026-12-03 after studying lucapfister.com and bryceking.app. The old wall is still
 * reachable with ?work=wall or the Work dial in development.
 *
 * RAIL, after lucapfister.com: one row per section, full bleed, the cards start on the text column's left edge.
 *  - What makes it: each card is as wide as the reading column, and scroll-snap lands every card exactly under the
 *    words above it, so the page's left edge never breaks. The next card peeking off the right is the only scroll cue.
 *  - Luca: 540 card = 540 copy column, gap 36, cards top-aligned, snap x mandatory, scroll-padding = column edge,
 *    end padding = start padding, scrollbar hidden, overscroll-x contained, caption 8px under the frame.
 *  - Here: 560 card (the wall's two-column span), gap 36, column edge = the 912 boundary's content edge (24 on phones).
 *
 * The Strip variation (after bryceking.app: equal-area cards, pinned, click to focus) is saved at git tag `work-strip`.
 */
import { useReducedMotion } from 'framer-motion'
import { DialRoot, useDialKit } from 'dialkit'
import 'dialkit/styles.css'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { SpinWord } from './SpinWord'
import { Work as Wall } from './Work'

const r4 = (n: number) => Math.round(n / 4) * 4
export type { Piece }

/* ── the pieces ───────────────────────────────────────────────────────────────────────────── */

type Piece = {
  id: string
  name: string
  line: string
  label: string
  href: string
  ratio: number // width / height
  kind: 'loop' | 'spin' | 'placeholder' | 'photo'
  media?: string // loops: path without extension; photos: the file
}
const base = import.meta.env.BASE_URL
const LIVE: Piece[] = [
  { id: 'fog', kind: 'loop', name: 'Foggy Shinagawa', line: 'Write on a fogged-up window in Tokyo.', label: 'Foggy Shinagawa: write on a fogged-up window in Tokyo', href: `${base}foggy_shinagawa/`, media: 'work/fogged-glass', ratio: 16 / 9 },
  { id: 'spin', kind: 'spin', name: 'Spin a word', line: '19 ways to animate your word.', label: 'Spin a word: nineteen ways to animate your word', href: `${base}spin/`, ratio: 3 / 4 },
  { id: 'halftone', kind: 'loop', name: 'Halftone Specimen', line: 'Turn any image into analog print.', label: 'Halftone Specimen: turn any image into analog print', href: `${base}halftone/`, media: 'work/halftone', ratio: 1120 / 780 },
]
/* Preview only: empty tiles in the old wall's shapes, so the rhythm shows before the real projects exist. */
const LAND = 272 / 180
const PORT = 272 / 364
const SOON: Piece[] = [LAND, 1, PORT, LAND, 1].map((ratio, i) => ({
  id: `soon${i}`, kind: 'placeholder', name: 'Coming soon', line: 'Next project.', label: 'Coming soon', href: '#lately', ratio,
}))

const HELLOS = ['hello', 'բարև', 'hola', 'こんにちは', 'bonjour'] as const

/** What fills a card: the piece's loop, the spinning word, or an empty tile. Fills its parent. */
function PieceFill({ p }: { p: Piece }) {
  const ref = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const reduced = useReducedMotion()
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        setSeen(e.isIntersecting)
        const v = video.current
        if (!v || reduced) return
        if (e.isIntersecting) {
          if (!v.src) v.src = v.dataset.src!
          v.play().catch(() => {})
        } else v.pause()
      },
      { rootMargin: '0px 200px', threshold: 0.2 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [reduced])
  const zoom = 'transition-transform duration-[600ms] ease-reading group-hover:scale-[1.02] motion-reduce:transition-none'
  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden rounded-card bg-canvas">
      {p.kind === 'loop' && (
        <video
          ref={video}
          data-src={`${base}${p.media}.mp4`}
          poster={`${base}${p.media}.jpg`}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden
          className={`absolute inset-0 h-full w-full object-cover ${zoom}`}
        />
      )}
      {p.kind === 'spin' && (
        <span aria-hidden className={`absolute inset-0 grid place-items-center ${zoom}`}>
          <span className="scale-200 text-body text-ink">
            <SpinWord words={HELLOS} label="hello in five languages" driven={seen} silent />
          </span>
        </span>
      )}
      {p.kind === 'photo' && (
        <img src={`${base}${p.media}`} alt={p.label} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      )}
      {p.kind === 'placeholder' && (
        <span aria-hidden className="absolute inset-0 grid place-items-center text-compact text-ink-muted">
          Coming soon
        </span>
      )}
    </div>
  )
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, setW] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    setW(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

const useWide = () => {
  const q = '(min-width: 640px)'
  const [wide, setWide] = useState(() => matchMedia(q).matches)
  useEffect(() => {
    const m = matchMedia(q)
    const on = () => setWide(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return wide
}

/* The 912 boundary's content edge, as a length relative to a full-width box: 456 − 32 = 424 from the centre. */
const COLUMN_EDGE = 'max(32px, calc(50% - 424px))'
const PHONE_EDGE = '24px'

function Head({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <>
      <p className="text-compact text-ink-muted">{eyebrow}</p>
      <h2 className="mt-2 text-balance text-body text-ink sm:text-heading">{title}</h2>
    </>
  )
}

/* ── switch ───────────────────────────────────────────────────────────────────────────────── */

export function WorkSwitch() {
  const fromUrl = new URLSearchParams(location.search).get('work')
  const v = useDialKit('Work', {
    layout: { type: 'select', options: ['rail', 'wall'], default: fromUrl === 'wall' ? 'wall' : 'rail' },
    comingSoon: import.meta.env.DEV,
  })
  const pieces = v.comingSoon ? [...LIVE, ...SOON] : LIVE
  return (
    <>
      {v.layout === 'rail' && <Rail id="lately" eyebrow="Lately" title="Things I've been making for fun." pieces={pieces} />}
      {v.layout === 'wall' && <Wall />}
      {import.meta.env.DEV && <DialRoot position="top-right" defaultOpen={false} />}
    </>
  )
}

/* ── A · Rail (after Luca Pfister) ────────────────────────────────────────────────────────── */

type RailProps = { id: string; eyebrow: string; title: string; pieces: Piece[] }
export function Rail({ id, eyebrow, title, pieces }: RailProps) {
  const d = useDialKit(`${eyebrow} rail`, {
    card: [560, 400, 720, 4], // px: card width = the reading column
    gap: [36, 16, 64, 4], // px between cards
    snap: { type: 'select', options: ['mandatory', 'proximity', 'off'], default: 'mandatory' },
  })
  const wide = useWide()
  const [scroller, sw] = useWidth<HTMLDivElement>()
  const edge = wide ? COLUMN_EDGE : PHONE_EDGE
  // on phones the card leaves room for the next one to peek: viewport − both edges − one gap
  const W = wide ? d.card : Math.min(d.card, r4(sw - 48 - d.gap))
  const size = (p: Piece) => (p.ratio >= 1 ? { w: W, h: r4(W / p.ratio) } : { w: r4(W * p.ratio), h: W })

  return (
    <section id={id} className="relative py-section sm:py-32">
      <div className="mx-auto w-full max-w-[912px] px-6 sm:px-8">
        <Head eyebrow={eyebrow} title={title} />
      </div>
      <div
        ref={scroller}
        tabIndex={0}
        role="region"
        aria-label={`${eyebrow}. Scroll sideways for more.`}
        className="mt-8 overflow-x-auto overflow-y-hidden overscroll-x-contain outline-none [scrollbar-width:none] sm:mt-10 [&::-webkit-scrollbar]:hidden"
        style={{
          scrollSnapType: d.snap === 'off' ? 'none' : `x ${d.snap}`,
          scrollPaddingLeft: edge,
        }}
      >
        {/* end padding lets the last card reach the column edge too, as Luca's does */}
        <ul
          className="flex w-max items-start"
          style={{ gap: d.gap, paddingLeft: edge, paddingRight: wide ? sw - Math.max(32, sw / 2 - 424) - W : edge }}
        >
          {pieces.map((p) => {
            const { w, h } = size(p)
            return (
              <li key={p.id} className="snap-start" style={{ width: w }}>
                {/* a photo isn't a link: it has nowhere to go, so it gets no hover either */}
                {p.kind === 'photo' ? (
                  <div className="relative" style={{ height: h }}>
                    <PieceFill p={p} />
                  </div>
                ) : (
                  <a
                    href={p.href}
                    aria-label={p.label}
                    className="group relative block rounded-card outline-offset-4 focus-visible:outline-2 focus-visible:outline-ink"
                    style={{ height: h }}
                  >
                    <PieceFill p={p} />
                  </a>
                )}
                {(p.name || p.line) && (
                  <p className="truncate pt-2 text-compact">
                    <span className="text-ink">{p.name}</span> <span className="text-ink-muted">{p.line}</span>
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
