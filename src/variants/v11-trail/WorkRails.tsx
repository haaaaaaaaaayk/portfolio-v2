/**
 * Two horizontal ways to show the work, studied from two portfolios (2026-12-03). Pick with ?work=rail | strip | wall,
 * or with the Work dial in development. Production stays on the wall until one is chosen.
 *
 * RAIL, after lucapfister.com: one row per section, full bleed, the cards start on the text column's left edge.
 *  - What makes it: each card is as wide as the reading column, and scroll-snap lands every card exactly under the
 *    words above it, so the page's left edge never breaks. The next card peeking off the right is the only scroll cue.
 *  - Luca: 540 card = 540 copy column, gap 36, cards top-aligned, snap x mandatory, scroll-padding = column edge,
 *    end padding = start padding, scrollbar hidden, overscroll-x contained, caption 8px under the frame.
 *  - Here: 560 card (the wall's two-column span), gap 36, column edge = the 912 boundary's content edge (24 on phones).
 *
 * STRIP, after bryceking.app: one strip on its own screen, images only, words only when you pick one.
 *  - What makes it: every card has the same area whatever its shape, centred on one line, so a tall piece and a wide
 *    piece weigh the same and the eye rides a straight axis. Picking one grows it in place to the left; its name and
 *    line fade in beside it; everything else blurs back.
 *  - Bryce: ~82k px² cards (257×324 portrait, 338×226 landscape), gap ~34, centred to the pixel; hover lifts with a
 *    soft two-layer shadow (160ms ease-out); focus 320ms cubic-bezier(.2,0,0,1), others blur(9px) saturate(.55) at
 *    20% opacity, detail 64px right of the card, fading from blur(4px) and scale .96 after 100ms.
 *  - Here the page scrolls down, so the strip pins for a while and the vertical scroll drives it sideways, 1:1
 *    (a sideways trackpad swipe drives it too). On phones it's a plain sideways scroller, no pin.
 */
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { DialRoot, useDialKit } from 'dialkit'
import 'dialkit/styles.css'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { SpinWord } from './SpinWord'
import { Work as Wall } from './Work'

const r4 = (n: number) => Math.round(n / 4) * 4

/* ── the pieces ───────────────────────────────────────────────────────────────────────────── */

type Piece = {
  id: string
  name: string
  line: string
  label: string
  href: string
  ratio: number // width / height
  kind: 'loop' | 'spin' | 'placeholder'
  media?: string
}
const base = import.meta.env.BASE_URL
const LIVE: Piece[] = [
  { id: 'fog', kind: 'loop', name: 'Foggy Shinagawa', line: 'Write on a fogged-up window in Tokyo.', label: 'Foggy Shinagawa: write on a fogged-up window in Tokyo', href: `${base}foggy_shinagawa/`, media: 'work/fogged-glass', ratio: 1 },
  { id: 'spin', kind: 'spin', name: 'Spin a word', line: '19 ways to animate your word.', label: 'Spin a word: nineteen ways to animate your word', href: `${base}spin/`, ratio: 3 / 4 },
  { id: 'halftone', kind: 'loop', name: 'Halftone Specimen', line: 'Turn any image into analog print.', label: 'Halftone Specimen: turn any image into analog print', href: `${base}halftone/`, media: 'work/halftone', ratio: 3 / 4 },
]
/* Preview only: empty tiles in the old wall's shapes, so the rhythm shows before the real projects exist. */
const LAND = 272 / 180
const PORT = 272 / 364
const SOON: Piece[] = [LAND, 1, PORT, LAND, 1].map((ratio, i) => ({
  id: `soon${i}`, kind: 'placeholder', name: 'Coming soon', line: 'Next project.', label: 'Coming soon', href: '#work', ratio,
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

function Head() {
  return (
    <>
      <p className="text-compact text-ink-muted">Work</p>
      <h2 className="mt-2 text-balance text-body text-ink sm:text-heading">Selected projects.</h2>
    </>
  )
}

/* ── switch ───────────────────────────────────────────────────────────────────────────────── */

export function WorkSwitch() {
  const fromUrl = new URLSearchParams(location.search).get('work')
  const v = useDialKit('Work', {
    layout: { type: 'select', options: ['rail', 'strip', 'wall'], default: fromUrl ?? (import.meta.env.DEV ? 'rail' : 'wall') },
    comingSoon: import.meta.env.DEV,
  })
  const pieces = v.comingSoon ? [...LIVE, ...SOON] : LIVE
  return (
    <>
      {v.layout === 'rail' && <Rail pieces={pieces} />}
      {v.layout === 'strip' && <Strip pieces={pieces} />}
      {v.layout === 'wall' && <Wall />}
      {import.meta.env.DEV && <DialRoot position="top-right" defaultOpen={false} />}
    </>
  )
}

/* ── A · Rail (after Luca Pfister) ────────────────────────────────────────────────────────── */

function Rail({ pieces }: { pieces: Piece[] }) {
  const d = useDialKit('Rail', {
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
    <section id="work" className="relative py-section sm:py-32">
      <div className="mx-auto w-full max-w-[912px] px-6 sm:px-8">
        <Head />
      </div>
      <div
        ref={scroller}
        tabIndex={0}
        role="region"
        aria-label="Selected projects. Scroll sideways for more."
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
                <a
                  href={p.href}
                  aria-label={p.label}
                  className="group relative block rounded-card outline-offset-4 focus-visible:outline-2 focus-visible:outline-ink"
                  style={{ height: h }}
                >
                  <PieceFill p={p} />
                </a>
                <p className="truncate pt-2 text-compact">
                  <span className="text-ink">{p.name}</span> <span className="text-ink-muted">{p.line}</span>
                </p>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

/* ── B · Strip (after Bryce King) ─────────────────────────────────────────────────────────── */

const EASES: Record<string, string> = {
  bryce: 'cubic-bezier(0.2, 0, 0, 1)',
  reading: 'cubic-bezier(0.22, 1, 0.36, 1)',
  open: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
}

function Strip({ pieces }: { pieces: Piece[] }) {
  const d = useDialKit('Strip', {
    size: [400, 280, 560, 4], // px: every card has the area of this square
    gap: [32, 16, 64, 4], // px between cards
    focus: [520, 400, 720, 4], // px: the picked card's width (portraits: its height); capped at the screen's height − 288
    Motion: {
      open: [320, 100, 800, 10], // ms: card grows, others blur back
      detail: [300, 100, 800, 10], // ms: name and line fade in, after a 100ms wait
      ease: { type: 'select', options: Object.keys(EASES), default: 'bryce' },
      blur: [9, 0, 24, 1], // px on the cards left behind
      dim: [0.2, 0, 1, 0.05], // their opacity
    },
  })
  const reduced = useReducedMotion()
  const wide = useWide()
  const section = useRef<HTMLElement>(null)
  const [stage, vw] = useWidth<HTMLDivElement>()
  const [track, tw] = useWidth<HTMLUListElement>()
  const [picked, setPicked] = useState<string | null>(null)
  const [byKey, setByKey] = useState(false) // focus moves into the open card only when it was opened from the keyboard
  const distance = wide ? Math.max(0, tw - vw) : 0

  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] })
  const x = useTransform(scrollYProgress, (p) => -p * distance)

  const size = (p: Piece) => ({ w: r4(d.size * Math.sqrt(p.ratio)), h: r4(d.size / Math.sqrt(p.ratio)) })
  const F = Math.min(d.focus, r4(innerHeight - 288))
  const focusSize = (p: Piece) => (p.ratio >= 1 ? { w: F, h: r4(F / p.ratio) } : { w: r4(F * p.ratio), h: F })
  const ms = (n: number) => (reduced ? 0 : n / 1000)
  const ease = EASES[d.Motion.ease]
  const bez = ease.match(/[\d.]+/g)!.map(Number) as [number, number, number, number]
  const current = pieces.find((p) => p.id === picked)

  // while one is picked the page holds still, as Bryce's does; Escape puts it back
  useEffect(() => {
    // (not overflow:hidden on <html>: body's overflow-x would then make body the scroller and unpin the strip)
    if (!picked) return
    const hold = (e: Event) => e.preventDefault()
    const SCROLL_KEYS = [' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown']
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPicked(null)
      else if (SCROLL_KEYS.includes(e.key)) e.preventDefault()
    }
    addEventListener('wheel', hold, { passive: false })
    addEventListener('touchmove', hold, { passive: false })
    addEventListener('keydown', key)
    return () => {
      removeEventListener('wheel', hold)
      removeEventListener('touchmove', hold)
      removeEventListener('keydown', key)
    }
  }, [picked])

  // a sideways trackpad swipe drives the pinned strip too
  const onWheel = (e: React.WheelEvent) => {
    if (!wide || picked) return
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) scrollBy({ top: e.deltaX })
  }

  const edge = wide ? COLUMN_EDGE : PHONE_EDGE
  const vars = { '--t': `${ms(d.Motion.open)}s`, '--e': ease } as CSSProperties

  return (
    <section
      id="work"
      ref={section}
      className="relative"
      style={{ height: wide ? `calc(100svh + ${distance}px)` : undefined, ...vars }}
    >
      <div
        ref={stage}
        onWheel={onWheel}
        className={wide ? 'sticky top-0 h-svh overflow-clip' : 'py-section'}
      >
        <div className={wide ? 'absolute inset-x-0 top-section' : ''}>
          <div className="mx-auto w-full max-w-[912px] px-6 sm:px-8">
            <Head />
          </div>
        </div>

        <div
          className={wide ? 'absolute inset-0 flex items-center' : 'mt-8 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'}
        >
          <motion.ul
            ref={track}
            style={{ x: wide ? x : 0, gap: d.gap, paddingLeft: edge, paddingRight: edge }}
            className="flex w-max items-center"
          >
            {pieces.map((p) => {
              const { w, h } = size(p)
              const isPicked = p.id === picked
              return (
                <li key={p.id} style={{ width: w, height: h }} className="relative">
                  {!isPicked && (
                    <motion.button
                      type="button"
                      layoutId={reduced ? undefined : `strip-${p.id}`}
                      transition={{ duration: ms(d.Motion.open), ease: bez }}
                      onClick={(e) => {
                        setByKey(e.detail === 0)
                        setPicked(p.id)
                      }}
                      aria-label={`${p.label}. Show details`}
                      className="group absolute inset-0 cursor-pointer rounded-card outline-offset-4 hover:shadow-[0_16px_40px_-16px_rgb(0_0_0/12%),0_4px_16px_-8px_rgb(0_0_0/7%)] focus-visible:outline-2 focus-visible:outline-ink"
                      style={{
                        transition: 'filter var(--t) var(--e), opacity var(--t) var(--e), box-shadow 160ms ease-out',
                        filter: picked ? `blur(${d.Motion.blur}px) saturate(0.55)` : 'none',
                        opacity: picked ? d.Motion.dim : 1,
                      }}
                    >
                      <PieceFill p={p} />
                    </motion.button>
                  )}
                </li>
              )
            })}
          </motion.ul>
        </div>

        {/* the picked card, grown to the column's left; its words to its right */}
        <AnimatePresence>
          {current && (
            <motion.div
              key="focus"
              className="absolute inset-0 z-10 flex items-center"
              onClick={(e) => e.target === e.currentTarget && setPicked(null)}
              style={{ paddingLeft: edge }}
            >
              <motion.button
                type="button"
                layoutId={reduced ? undefined : `strip-${current.id}`}
                transition={{ duration: ms(d.Motion.open), ease: bez }}
                onClick={() => setPicked(null)}
                aria-label={`Close ${current.name}`}
                className="group relative shrink-0 cursor-pointer rounded-card"
                style={{ width: focusSize(current).w, height: focusSize(current).h }}
                ref={(el) => {
                  if (byKey) el?.focus({ preventScroll: true })
                }}
              >
                <PieceFill p={current} />
              </motion.button>
              <motion.div
                initial={reduced ? false : { opacity: 0, filter: 'blur(4px)', scale: 0.96 }}
                animate={{ opacity: 1, filter: 'blur(0px)', scale: 1, transition: { delay: reduced ? 0 : 0.1, duration: ms(d.Motion.detail), ease: bez } }}
                exit={{ opacity: 0, filter: 'blur(4px)', scale: 0.96, transition: { duration: ms(160), ease: bez } }}
                className="ml-16 w-56 origin-left"
              >
                <p className="text-body text-ink">{current.name}</p>
                <p className="mt-2 text-compact text-ink-muted">{current.line}</p>
                {current.kind !== 'placeholder' && (
                  <a
                    href={current.href}
                    className="mt-6 inline-flex h-11 items-center rounded-full bg-ink px-5 text-compact text-white hover:bg-pressed"
                  >
                    Open ↗
                  </a>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}
