/**
 * Work as a horizontal rail, chosen 2026-12-03 after studying lucapfister.com and bryceking.app. The old wall is still
 * reachable with ?work=wall or the Work dial in development.
 *
 * RAIL, after lucapfister.com: one row per section, full bleed, the cards start on the text column's left edge.
 *  - What makes it: each card is as wide as the reading column, and scroll-snap lands every card exactly under the
 *    words above it, so the page's left edge never breaks. The next card peeking off the right is the only scroll cue.
 *  - Luca: 540 card = 540 copy column, gap 36, cards top-aligned, snap x mandatory, scroll-padding = column edge,
 *    end padding = start padding, scrollbar hidden, overscroll-x contained, caption 8px under the frame.
 *  - Here: 584 card, gap 36, 20 radius (all three on the dial), column edge = the 912 boundary's content edge (24 on phones).
 *
 * The Strip variation (after bryceking.app: equal-area cards, pinned, click to focus) is saved at git tag `work-strip`.
 */
import { useReducedMotion } from 'framer-motion'
import { DialRoot, useDialKit } from 'dialkit'
import 'dialkit/styles.css'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { GlassDialog } from '../../components/GlassDialog'
import { SpinWord } from './SpinWord'
import { LatelyGrid } from './LatelyGrid'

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
  /** opens the live piece in the glass module (from Triptych) over the page, instead of leaving it */
  opens?: 'module'
  /** the page the module shows; index.html spelled out, since the dev server answers a bare folder with the portfolio */
  embed?: string
  /** a fixed square side in px at the dial's card width (it scales with the card on phones), instead of filling the card */
  side?: number
}
const base = import.meta.env.BASE_URL
/* Bump when a loop in public/work is replaced: the file names stay the same, so without this a returning visitor's
   browser keeps playing the old video from its cache. */
const MEDIA_VERSION = '2026-12-03'
export const LIVE: Piece[] = [
  { id: 'fog', kind: 'loop', name: 'Foggy Shinagawa', line: 'Write on a fogged-up window in Tokyo.', label: 'Foggy Shinagawa: write on a fogged-up window in Tokyo', href: `${base}foggy_shinagawa/`, media: 'work/fogged-glass', ratio: 16 / 9 },
  { id: 'spin', kind: 'spin', name: 'Spin a word', line: '19 ways to animate your word.', label: 'Spin a word: nineteen ways to animate your word', href: `${base}spin/`, ratio: 1, opens: 'module', embed: `${base}spin/index.html` },
  { id: 'halftone', kind: 'loop', name: 'Halftone Specimen', line: 'Turn any image into analog print.', label: 'Halftone Specimen: turn any image into analog print', href: `${base}halftone/`, media: 'work/halftone', ratio: 1120 / 780 },
]

const HELLOS = ['hello', 'բարև', 'hola', 'こんにちは', 'bonjour'] as const

/** What fills a card: the piece's loop, the spinning word, a photo, or an empty frame (Photography until photos arrive). Fills its parent. */
export function PieceFill({ p }: { p: Piece }) {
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
    <div ref={ref} className="absolute inset-0 overflow-hidden rounded-[var(--rail-radius)] bg-canvas">
      {p.kind === 'loop' && (
        <video
          ref={video}
          data-src={`${base}${p.media}.mp4?v=${MEDIA_VERSION}`}
          poster={`${base}${p.media}.jpg?v=${MEDIA_VERSION}`}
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

export function Head({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <>
      <p className="text-compact text-ink-muted">{eyebrow}</p>
      <h2 className="mt-2 text-balance text-body text-ink sm:text-heading">{title}</h2>
    </>
  )
}

/** A piece that opens in the glass module (from Triptych) over the page. The card stays a real link, so a new tab or
    no JavaScript still gets the page; a plain click opens the module instead. */
export function usePieceModule() {
  const [opened, setOpened] = useState<Piece | null>(null)
  const openInModule = (p: Piece) => (e: React.MouseEvent) => {
    if (p.opens !== 'module' || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    setOpened(p)
  }
  const dialog = (
    <GlassDialog open={!!opened} label={opened?.label ?? ''} onClose={() => setOpened(null)}>
      {opened && (
        /* the piece itself, live; Esc inside it closes the module too (same origin, so its keys can be heard).
           Height fills the screen: 100svh less the overlay's and panel's padding, the Close button and its gap */
        <iframe
          src={opened.embed ?? opened.href}
          title={opened.label}
          onLoad={(e) =>
            e.currentTarget.contentWindow?.addEventListener('keydown', (k) => k.key === 'Escape' && setOpened(null))
          }
          className="mt-4 block h-[max(480px,calc(100svh-220px))] w-full rounded-card bg-paper"
        />
      )}
    </GlassDialog>
  )
  return { openInModule, dialog }
}

/* ── switch ───────────────────────────────────────────────────────────────────────────────── */

export function WorkSwitch() {
  /* Lately is a regular grid now (the sideways rail is kept for Photography); pick a grid on the dial */
  return (
    <>
      <LatelyGrid />
      {import.meta.env.DEV && <DialRoot position="top-right" defaultOpen={false} />}
    </>
  )
}

/* ── A · Rail (after Luca Pfister) ────────────────────────────────────────────────────────── */

type RailProps = { id: string; eyebrow: string; title: string; pieces: Piece[] }
export type RailLook = { card: number; gap: number; radius: number; snap: string }

/** A rail with its own dial panel (Photography). Lately drives RailView from its own panel instead. */
export function Rail(props: RailProps) {
  const d = useDialKit(`${props.eyebrow} rail`, {
    card: [584, 400, 720, 4], // px: card width
    gap: [36, 16, 64, 4], // px between cards
    radius: [20, 0, 48, 4], // px: card corners (20 = the --radius-card token); the focus ring follows
    snap: { type: 'select', options: ['mandatory', 'proximity', 'off'], default: 'mandatory' },
  })
  return <RailView {...props} look={d} />
}

export function RailView({ id, eyebrow, title, pieces, look: d }: RailProps & { look: RailLook }) {
  const wide = useWide()
  const [scroller, sw] = useWidth<HTMLDivElement>()
  const edge = wide ? COLUMN_EDGE : PHONE_EDGE
  // on phones the card leaves room for the next one to peek: viewport − both edges − one gap
  const W = wide ? d.card : Math.min(d.card, r4(sw - 48 - d.gap))
  const { openInModule, dialog } = usePieceModule()
  const size = (p: Piece) => {
    if (p.side) {
      const side = r4((p.side * W) / d.card)
      return { w: side, h: side }
    }
    return p.ratio >= 1 ? { w: W, h: r4(W / p.ratio) } : { w: r4(W * p.ratio), h: W }
  }

  return (
    <section id={id} className="relative py-section sm:py-32" style={{ '--rail-radius': `${d.radius}px` } as React.CSSProperties}>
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
                    aria-haspopup={p.opens === 'module' ? 'dialog' : undefined}
                    onClick={openInModule(p)}
                    className="group relative block rounded-[var(--rail-radius)] outline-offset-4 focus-visible:outline-2 focus-visible:outline-ink"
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
      {dialog}
    </section>
  )
}
