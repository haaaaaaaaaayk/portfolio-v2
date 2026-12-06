import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useDialKit } from 'dialkit'
import { X } from '../lib/icons'
import { close, open } from '../lib/motion'

/**
 * The module that opens over the page, from the Triptych concept: the page blurs behind a panel that rises into place,
 * with a light grey round × pinned to its top left (Esc closes it too). Case studies (CaseDialog) and live pieces
 * (Trail's Lately rail) both open in it.
 *
 * No shades: behind the panel the page blurs under the signature turquoise (--color-accent), strongest at one edge and
 * fading to nothing, and the panel itself is plain paper with no shadow. Tune it on the "Module" dial.
 */
export function GlassDialog({
  open: isOpen,
  label,
  onClose,
  children,
}: {
  open: boolean
  label: string
  onClose: () => void
  children: ReactNode
}) {
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const look = useDialKit('Module', {
    from: { type: 'select', options: ['bottom', 'top', 'centre'], default: 'bottom' }, // where the colour is strongest
    strength: [40, 0, 100, 4], // % of accent at the strong edge
    reach: [100, 40, 100, 4], // % of the screen the colour travels before it is gone
    blur: [24, 0, 64, 4], // px of page blur behind
  })
  const tint = `color-mix(in srgb, var(--color-accent) ${look.strength}%, transparent)`
  const backdrop =
    look.from === 'centre'
      ? `radial-gradient(closest-side at 50% 50%, ${tint}, transparent ${look.reach}%)`
      : `linear-gradient(to ${look.from === 'bottom' ? 'top' : 'bottom'}, ${tint}, transparent ${look.reach}%)`
  /* the latest onClose, so callers can pass an inline function without re-running the effect */
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  /* modal: Tab stays inside, Esc closes, and focus goes back to whatever opened it */
  useEffect(() => {
    if (!isOpen) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current()
      if (e.key !== 'Tab' || !dialogRef.current) return
      const items = dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select, textarea, iframe, [tabindex]:not([tabindex="-1"])',
      )
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      const inside = dialogRef.current.contains(document.activeElement)
      if (e.shiftKey && (document.activeElement === first || !inside)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    closeBtnRef.current?.focus()
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
      opener?.focus({ preventScroll: true })
    }
  }, [isOpen])

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="glass-overlay"
          className="fixed inset-0 z-[70] overflow-y-auto p-2 sm:p-4 lg:p-8"
          style={{ background: backdrop, backdropFilter: `blur(${look.blur}px)`, WebkitBackdropFilter: `blur(${look.blur}px)` }}
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1, transition: open }}
          exit={{ opacity: 0, transition: close }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose()
          }}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transition: open }}
            exit={{ opacity: 0, y: 8, transition: close }}
            className="mx-auto min-h-full max-w-5xl rounded-card bg-paper"
          >
            <div className="p-4 sm:p-8 lg:p-12">
              <div className="sticky top-2 z-10 flex justify-start sm:top-4">
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  aria-keyshortcuts="Escape"
                  title="Close (Esc)"
                  className="grid size-11 place-items-center rounded-full bg-control text-ink-muted outline-offset-2 transition-[background-color,color] duration-300 ease-fast hover:bg-control-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
                >
                  <X size={20} aria-hidden />
                </button>
              </div>
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
