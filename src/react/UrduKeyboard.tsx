import { useEffect, useRef } from 'react'
import { createUrduKeyboard } from '../popup/keyboard'

export interface UrduKeyboardProps {
  /**
   * The element the board anchors to. Pass a ref's `.current` target or an
   * element; when omitted the board opens at a default spot. In TipTap apps
   * pass the editor's view DOM (e.g. `editor.view.dom`).
   */
  anchor?: HTMLElement | null
  /** Called when a chart key inserts a character. */
  onInsert: (ch: string) => void
  /** Called when the backspace key is pressed. */
  onDelete?: () => void
  /** Called when the board closes. */
  onClose?: () => void
  /** Start on the English board instead of the Urdu chart. */
  boardLang?: 'ur' | 'en'
  /** Panel width in px. */
  width?: number
}

/**
 * The floating on-screen Urdu keyboard as a React component. Mount it (or
 * render it conditionally) to show the draggable QWERTY chart; it inserts at
 * the caret of whatever field has focus.
 *
 * Import the stylesheet once in your app:
 *   import '@usamaimdadsian/phonetic-urdu-keyboard/keyboard.css'
 */
export function UrduKeyboard({
  anchor,
  onInsert,
  onDelete,
  onClose,
  boardLang,
  width,
}: UrduKeyboardProps) {
  // Keep the latest callbacks without re-creating the board on every render.
  const handlers = useRef({ onInsert, onDelete, onClose })
  handlers.current = { onInsert, onDelete, onClose }

  useEffect(() => {
    const keyboard = createUrduKeyboard({
      anchor,
      boardLang,
      width,
      onInsert: (ch) => handlers.current.onInsert(ch),
      onDelete: () => handlers.current.onDelete?.(),
      onClose: () => handlers.current.onClose?.(),
    })
    return () => keyboard.destroy()
    // Re-create only when the anchor element identity changes; callbacks are
    // read through the ref, so prop changes don't rebuild the board.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor, boardLang, width])

  // The panel lives in document.body; the component renders nothing.
  return null
}

export interface UrduKeyboardToggleProps {
  /** Whether the board is currently shown. */
  open: boolean
  /** Toggle the board. */
  onToggle: (open: boolean) => void
  /** Label shown next to the icon (hidden on small screens by default). */
  children?: React.ReactNode
  /** Extra class names for the button. */
  className?: string
}

/**
 * A small button that toggles the floating keyboard. Pair it with
 * `<UrduKeyboard>`:
 *
 * ```tsx
 * const [kbOpen, setKbOpen] = useState(false)
 * return (
 *   <>
 *     <UrduKeyboardToggle open={kbOpen} onToggle={setKbOpen} />
 *     {kbOpen && <UrduKeyboard anchor={editor.view.dom} onInsert={insert} />}
 *   </>
 * )
 * ```
 */
export function UrduKeyboardToggle({ open, onToggle, children, className }: UrduKeyboardToggleProps) {
  return (
    <button
      type="button"
      aria-pressed={open}
      title={open ? 'Hide the Urdu keyboard' : 'Show the Urdu keyboard'}
      onClick={() => onToggle(!open)}
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        border: '1px solid currentColor',
        borderRadius: 8,
        padding: '4px 10px',
        background: open ? 'rgba(127,127,127,0.18)' : 'transparent',
        color: 'inherit',
        font: 'inherit',
        cursor: 'pointer',
      }}
    >
      <span dir="rtl" style={{ fontFamily: "'Nafees Web Naskh', serif", fontSize: 15, lineHeight: 1 }}>
        ا
      </span>
      {children}
    </button>
  )
}