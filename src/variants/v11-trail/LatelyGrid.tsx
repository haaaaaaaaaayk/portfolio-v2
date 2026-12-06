/**
 * Lately as a regular grid, inside the page's 912 boundary (848 of content on desktop). Three ways to lay out the three
 * pieces, picked on the "Lately grid" dial:
 *
 *  - Three across: one row of equal tiles, 3 × 272 + 2 gaps. Shape on the dial (square, 4:3, 3:2). Nothing leads.
 *  - Lead + stack: Foggy Shinagawa over two columns, Spin a word and Halftone Specimen stacked beside it as squares.
 *    The lead grows to the stack's height, so both columns end level (the old wall's shape, captions under the tiles).
 *  - Lead on top: Foggy Shinagawa full width (848 × 476, 16:9 on the 4px grid), the other two side by side at 4:3.
 *  - Rail: the sideways scroll after lucapfister.com (WorkRails.tsx); Spin a word is a 328 square there.
 *    Every control is on this one panel: Gap and Radius work in all four layouts, Card and Snap in the rail.
 *
 * Below 1024px every option goes to one column (lead options: the pair sits side by side from 640px).
 * Captions sit 8px under each tile, the name over its line; Spin a word still opens in the glass module.
 */
import { useDialKit } from 'dialkit'
import type { CSSProperties } from 'react'
import { Head, LIVE, PieceFill, RailView, usePieceModule, type Piece } from './WorkRails'

const SHAPES = { square: 'aspect-square', '4:3': 'aspect-[4/3]', '3:2': 'aspect-[3/2]' } as const

export function LatelyGrid() {
  const d = useDialKit('Lately grid', {
    layout: { type: 'select', options: ['three across', 'lead + stack', 'lead on top', 'rail'], default: 'rail' }, // rail chosen 2026-12-06
    shape: { type: 'select', options: ['square', '4:3', '3:2'], default: '4:3' }, // three across only
    gap: [8, 8, 64, 4], // px between tiles, every layout
    radius: [0, 0, 48, 4], // px: tile corners, every layout (square corners chosen 2026-12-06; the token is 20)
    card: [584, 400, 720, 4], // rail only: card width
    spinSide: [328, 272, 584, 4], // rail only: Spin a word's square, 328 = Foggy Shinagawa's height (chosen 2026-12-06)
    snap: { type: 'select', options: ['mandatory', 'proximity', 'off'], default: 'mandatory' }, // rail only
  })
  const { openInModule, dialog } = usePieceModule()
  /* looked up here, not at load: WorkRails imports this file, so LIVE isn't ready while this module loads */
  const [FOG, SPIN, HALFTONE] = ['fog', 'spin', 'halftone'].map((id) => LIVE.find((p) => p.id === id)!)

  /* one tile: the piece, then its name and line 8px under it; `shape` is its aspect class (or flex-1 to stretch) */
  const tile = (p: Piece, shape: string, className = '') => (
    <div key={p.id} className={`flex flex-col ${className}`}>
      <a
        href={p.href}
        aria-label={p.label}
        aria-haspopup={p.opens === 'module' ? 'dialog' : undefined}
        onClick={openInModule(p)}
        className={`group relative block rounded-[var(--rail-radius)] outline-offset-4 focus-visible:outline-2 focus-visible:outline-ink ${shape}`}
      >
        <PieceFill p={p} />
      </a>
      {/* name over its line, so neither is cut off at a third of the column */}
      <p className="flex flex-col pt-2 text-compact">
        <span className="text-ink">{p.name}</span>
        <span className="text-ink-muted">{p.line}</span>
      </p>
    </div>
  )

  if (d.layout === 'rail') {
    const pieces = LIVE.map((p) => (p.id === 'spin' ? { ...p, side: d.spinSide } : p))
    return <RailView id="lately" eyebrow="Lately" title="Things I've been making for fun." pieces={pieces} look={d} />
  }

  const gap = { gap: d.gap } as CSSProperties
  return (
    <section
      id="lately"
      className="mx-auto w-full max-w-[912px] px-6 py-section sm:px-8 sm:py-32"
      style={{ '--rail-radius': `${d.radius}px` } as CSSProperties}
    >
      <Head eyebrow="Lately" title="Things I've been making for fun." />
      <div className="mt-8 sm:mt-10">
        {d.layout === 'three across' && (
          <div className="grid grid-cols-1 lg:grid-cols-3" style={gap}>
            {[FOG, SPIN, HALFTONE].map((p) => tile(p, SHAPES[d.shape as keyof typeof SHAPES]))}
          </div>
        )}

        {d.layout === 'lead + stack' && (
          <div className="grid grid-cols-1 lg:grid-cols-3" style={gap}>
            {/* the lead stretches to the stack's height on desktop; on smaller screens it keeps 16:9 */}
            {tile(FOG, 'aspect-video lg:aspect-auto lg:flex-1', 'lg:col-span-2')}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1" style={gap}>
              {tile(SPIN, 'aspect-square')}
              {tile(HALFTONE, 'aspect-square')}
            </div>
          </div>
        )}

        {d.layout === 'lead on top' && (
          <div className="flex flex-col" style={gap}>
            {tile(FOG, 'aspect-[848/476]')}
            <div className="grid grid-cols-1 sm:grid-cols-2" style={gap}>
              {tile(SPIN, 'aspect-[4/3]')}
              {tile(HALFTONE, 'aspect-[4/3]')}
            </div>
          </div>
        )}
      </div>
      {dialog}
    </section>
  )
}
