import { useEffect, useRef, useState } from 'react'
import { UrduInputMenu } from './UrduInputMenu'

/**
 * The floating Urdu-input widget: a draggable ا button fixed above all
 * content. Drag it anywhere (position persists); click it to open the
 * enable/disable switches menu.
 *
 * `<UrduInputProvider>` renders this automatically — you rarely need to
 * place it yourself.
 */

const POS_KEY = 'puk:widget-pos'
const SIZE = 44
const MENU_W = 236
const MENU_H = 200
const MARGIN = 12

interface Pos {
  x: number
  y: number
}

function clampPos(p: Pos): Pos {
  return {
    x: Math.min(Math.max(p.x, MARGIN), Math.max(MARGIN, window.innerWidth - SIZE - MARGIN)),
    y: Math.min(Math.max(p.y, MARGIN), Math.max(MARGIN, window.innerHeight - SIZE - MARGIN)),
  }
}

function readPos(): Pos {
  try {
    const raw = localStorage.getItem(POS_KEY)
    if (raw) {
      const p = JSON.parse(raw) as Partial<Pos>
      if (typeof p.x === 'number' && typeof p.y === 'number') return clampPos({ x: p.x, y: p.y })
    }
  } catch {
    // storage unavailable or corrupt — fall through to the default corner
  }
  return { x: window.innerWidth - SIZE - 16, y: window.innerHeight - SIZE - 16 }
}

/**
 * The default widget glyph: a keyboard icon (inline SVG so the package stays
 * dependency-free). Pass `icon` to use your own — an image, an icon-library
 * component, or any node.
 */
function KeyboardIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M6 14h.01M18 14h.01M9 14h6" />
    </svg>
  )
}

export function UrduInputWidget({ icon }: { icon?: React.ReactNode }) {
  const [pos, setPos] = useState<Pos>(readPos)
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuUp, setMenuUp] = useState(true)
  const [menuRight, setMenuRight] = useState(true)
  const posRef = useRef(pos)
  posRef.current = pos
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

  // Keep the widget in the viewport when the window resizes.
  useEffect(() => {
    const onResize = () => setPos((p) => clampPos(p))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const toggleMenu = () => {
    if (!menuOpen) {
      const { x, y } = posRef.current
      setMenuUp(y < MENU_H + SIZE + 12)
      setMenuRight(window.innerWidth - x < MENU_W + 12)
    }
    setMenuOpen((o) => !o)
  }

  // Drag to move; a press without movement is a click (opens the menu).
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    // Cancel the pointer event so no compatibility mousedown fires: the
    // field being written in keeps focus (and the board keeps its anchor).
    e.preventDefault()
    const startX = e.clientX
    const startY = e.clientY
    const origin = posRef.current
    let moved = false
    let latest = origin

    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - startX
      const dy = ev.clientY - startY
      if (!moved && Math.abs(dx) < 4 && Math.abs(dy) < 4) return
      moved = true
      latest = clampPos({ x: origin.x + dx, y: origin.y + dy })
      setPos(latest)
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      if (moved) {
        try {
          localStorage.setItem(POS_KEY, JSON.stringify(latest))
        } catch {
          // storage unavailable — position just won't persist
        }
      } else {
        toggleMenu()
      }
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  return (
    <div className="puk-widget" ref={ref} style={{ left: pos.x, top: pos.y }}>
      <button
        type="button"
        className="puk-widget-btn"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        title="Urdu input — drag to move, click for options"
        onPointerDown={onPointerDown}
      >
        {icon ?? <KeyboardIcon />}
      </button>

      {menuOpen && (
        <UrduInputMenu
          className={`${menuUp ? 'puk-menu-up' : ''}${menuRight ? ' puk-menu-right' : ''}`}
          onAction={() => setMenuOpen(false)}
        />
      )}
    </div>
  )
}