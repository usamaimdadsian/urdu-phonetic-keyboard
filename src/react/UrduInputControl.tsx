import { useEffect, useRef, useState } from 'react'
import { UrduInputMenu } from './UrduInputMenu'

/** Approximate menu height, for the open-upward flip decision. */
const MENU_HEIGHT = 190

/**
 * Inline Urdu input settings button: a small ا▾ control with a popover
 * holding the enable/disable switches —
 *
 *  - **Phonetic typing** — type Latin, get Urdu, in any focused field.
 *  - **On-screen keyboard** — make the floating keyboard available.
 *  - **Show/Hide keyboard** — toggle the board right now.
 *
 * Render it anywhere inside `<UrduInputProvider>` (a toolbar, a sidebar, a
 * page header). For a floating, draggable version use `<UrduInputWidget>`
 * (rendered automatically by the provider). Both switches persist.
 */
export function UrduInputControl({ className }: { className?: string }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuUp, setMenuUp] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Close the menu on outside click.
  useEffect(() => {
    if (!menuOpen) return
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setMenuOpen(false)
    }
    window.addEventListener('mousedown', onClick)
    return () => window.removeEventListener('mousedown', onClick)
  }, [menuOpen])

  const toggleMenu = () => {
    if (!menuOpen && ref.current) {
      // Flip the menu above the button when there isn't room below.
      const rect = ref.current.getBoundingClientRect()
      setMenuUp(window.innerHeight - rect.bottom < MENU_HEIGHT)
    }
    setMenuOpen((o) => !o)
  }

  return (
    <div className={`puk-control${className ? ` ${className}` : ''}`} ref={ref}>
      <button
        type="button"
        className="puk-control-btn"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        title="Urdu input — phonetic typing & on-screen keyboard"
        // Keep focus in whatever field the user was typing in.
        onMouseDown={(e) => e.preventDefault()}
        onClick={toggleMenu}
      >
        <span dir="rtl" aria-hidden="true" className="puk-control-glyph">
          ا
        </span>
        <span aria-hidden="true" className="puk-control-caret">
          ▾
        </span>
      </button>

      {menuOpen && (
        <UrduInputMenu className={menuUp ? 'puk-menu-up' : ''} onAction={() => setMenuOpen(false)} />
      )}
    </div>
  )
}