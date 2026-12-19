import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { urduPhoneticChar, isUrduPhoneticEvent } from '../core/phonetic'
import { insertTextAtCaret, deleteBackwardAtCaret } from '../core/caret'
import { UrduKeyboard } from './UrduKeyboard'
import { UrduInputWidget } from './UrduInputWidget'

/**
 * App-wide Urdu input layer.
 *
 * Wrap your app (or a subtree) in `<UrduInputProvider>` and every editable
 * surface gets phonetic Urdu input and the on-screen keyboard popup — inputs,
 * textareas and contenteditable editors alike — without per-field wiring:
 *
 * ```tsx
 * <UrduInputProvider>
 *   <App />
 * </UrduInputProvider>
 * ```
 *
 * The provider owns two persisted settings (localStorage):
 *  - `phonetic` — type Latin, get Urdu, in any focused field.
 *  - `popup`    — the on-screen keyboard is available.
 * plus `popupOpen` (board currently shown). Render `<UrduInputControl>`
 * anywhere to expose the enable/disable switches, and the board itself is
 * rendered by the provider when open — it inserts into the last focused
 * editable (or an editor-registered handler, e.g. TipTap's `insertContent`).
 */

const PHONETIC_KEY = 'puk:phonetic'
const POPUP_KEY = 'puk:popup'

function readStoredBool(key: string, fallback: boolean): boolean {
  try {
    const v = localStorage.getItem(key)
    return v === null ? fallback : v === '1'
  } catch {
    return fallback
  }
}

function storeBool(key: string, value: boolean) {
  try {
    localStorage.setItem(key, value ? '1' : '0')
  } catch {
    // Private mode / storage disabled — the setting just won't persist.
  }
}

/** Input types where typing text makes sense (for the phonetic layer). */
const TEXT_INPUT_TYPES = new Set([
  '',
  'text',
  'search',
  'url',
  'email',
  'tel',
  'password',
  'number',
])

function isEditable(el: Element | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false
  if (el.isContentEditable) return true
  if (el instanceof HTMLTextAreaElement) return true
  if (el instanceof HTMLInputElement) return TEXT_INPUT_TYPES.has(el.type)
  return false
}

export interface UrduInputContextValue {
  /** Phonetic typing on/off (persisted). */
  phonetic: boolean
  setPhonetic: (v: boolean) => void
  /** On-screen keyboard available on/off (persisted). */
  popup: boolean
  setPopup: (v: boolean) => void
  /** Whether the board is currently shown. */
  popupOpen: boolean
  setPopupOpen: (v: boolean) => void
  /**
   * Override where popup insertions go. Rich editors (TipTap/ProseMirror)
   * should register their own command so the board goes through the editor's
   * pipeline (history, selection, plugins); register `null` to fall back to
   * raw caret insertion into the focused field.
   */
  setInsertHandler: (h: ((ch: string) => void) | null) => void
  /** Override the board's backspace (see `setInsertHandler`). */
  setDeleteHandler: (h: (() => void) | null) => void
  /** Insert a character at the registered target or the focused field. */
  insertChar: (ch: string) => void
  /** Backspace at the registered target or the focused field. */
  deleteBackward: () => void
  /** Element the board anchors to: the last focused editable. */
  getAnchor: () => HTMLElement | null
}

const UrduInputContext = createContext<UrduInputContextValue | null>(null)

/** Whether an element opted out of the Urdu input layer entirely. */
function isOptedOut(el: Element | null): boolean {
  return !!el && typeof el.closest === 'function' && !!el.closest('[data-urdu-input="off"]')
}

export function UrduInputProvider({
  children,
  widget = true,
}: {
  children: ReactNode
  /**
   * The floating widget: `true` (default) renders `<UrduInputWidget />`,
   * `false` renders nothing, or pass your own node (e.g.
   * `<UrduInputWidget icon={...} />`) to customize it.
   */
  widget?: boolean | ReactNode
}) {
  const [phonetic, setPhoneticState] = useState(() => readStoredBool(PHONETIC_KEY, false))
  const [popup, setPopupState] = useState(() => readStoredBool(POPUP_KEY, true))
  const [popupOpen, setPopupOpen] = useState(false)
  // The element the board anchors to; kept in state so the board
  // re-anchors when focus moves between fields.
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)

  const insertRef = useRef<((ch: string) => void) | null>(null)
  const deleteRef = useRef<(() => void) | null>(null)
  const lastEditableRef = useRef<HTMLElement | null>(null)

  const setPhonetic = useCallback((v: boolean) => {
    setPhoneticState(v)
    storeBool(PHONETIC_KEY, v)
  }, [])
  const setPopup = useCallback((v: boolean) => {
    setPopupState(v)
    storeBool(POPUP_KEY, v)
    if (!v) setPopupOpen(false)
  }, [])
  const setInsertHandler = useCallback((h: ((ch: string) => void) | null) => {
    insertRef.current = h
  }, [])
  const setDeleteHandler = useCallback((h: (() => void) | null) => {
    deleteRef.current = h
  }, [])

  const focusedEditable = useCallback((): HTMLElement | null => {
    const active = document.activeElement
    return isEditable(active) ? active : lastEditableRef.current
  }, [])

  const insertChar = useCallback(
    (ch: string) => {
      if (insertRef.current) {
        insertRef.current(ch)
        return
      }
      const el = focusedEditable()
      if (el) insertTextAtCaret(el, ch)
    },
    [focusedEditable],
  )

  const deleteBackward = useCallback(() => {
    if (deleteRef.current) {
      deleteRef.current()
      return
    }
    const el = focusedEditable()
    if (el) deleteBackwardAtCaret(el)
  }, [focusedEditable])

  const getAnchor = useCallback(() => focusedEditable(), [focusedEditable])

  // Remember the last focused editable so the board can anchor to it (and
  // insert into it) even after focus moves to the board's own buttons.
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      if (isEditable(e.target as Element | null)) {
        lastEditableRef.current = e.target as HTMLElement
        setAnchorEl(e.target as HTMLElement)
      }
    }
    document.addEventListener('focusin', onFocusIn)
    return () => document.removeEventListener('focusin', onFocusIn)
  }, [])

  // Auto-show while writing: focusing any editable opens the board (when the
  // popup switch is on); focusing a non-editable control closes it. Fields
  // (or ancestors) marked data-urdu-input="off" never trigger it.
  useEffect(() => {
    if (!popup) return
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as Element | null
      // Focus inside the board or the widget must not close/reopen anything.
      if (target?.closest?.('.puk-panel, .puk-widget')) return
      if (isEditable(target) && !isOptedOut(target)) {
        setPopupOpen(true)
      } else if (target && target !== document.body && !isEditable(target)) {
        setPopupOpen(false)
      }
    }
    document.addEventListener('focusin', onFocusIn)
    return () => document.removeEventListener('focusin', onFocusIn)
  }, [popup])

  // Global phonetic listener: while `phonetic` is on, mapped Latin keys
  // convert in ANY focused editable. Editor-internal handlers (TipTap's
  // handleKeyDown, a controlled input's onKeyDown) run first and call
  // preventDefault, which this listener respects — so nothing double-converts.
  useEffect(() => {
    if (!phonetic) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const el = document.activeElement
      if (!isEditable(el)) return
      // Never touch passwords or opted-out fields.
      if (el instanceof HTMLInputElement && el.type === 'password') return
      if (isOptedOut(el)) return
      if (!isUrduPhoneticEvent(e)) return
      const ch = urduPhoneticChar(e.key)
      if (ch === undefined) return
      if (insertTextAtCaret(el, ch)) e.preventDefault()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [phonetic])

  const value = useMemo<UrduInputContextValue>(
    () => ({
      phonetic,
      setPhonetic,
      popup,
      setPopup,
      popupOpen,
      setPopupOpen,
      setInsertHandler,
      setDeleteHandler,
      insertChar,
      deleteBackward,
      getAnchor,
    }),
    [
      phonetic,
      setPhonetic,
      popup,
      setPopup,
      popupOpen,
      setInsertHandler,
      setDeleteHandler,
      insertChar,
      deleteBackward,
      getAnchor,
    ],
  )

  return (
    <UrduInputContext.Provider value={value}>
      {children}
      {popup && popupOpen && (
        <UrduKeyboard
          anchor={anchorEl}
          onInsert={insertChar}
          onDelete={deleteBackward}
          onClose={() => setPopupOpen(false)}
        />
      )}
      {widget === true ? <UrduInputWidget /> : widget}
    </UrduInputContext.Provider>
  )
}

/** Access the app-wide Urdu input settings and actions. */
export function useUrduInput(): UrduInputContextValue {
  const ctx = useContext(UrduInputContext)
  if (!ctx) {
    throw new Error('useUrduInput must be used within <UrduInputProvider>')
  }
  return ctx
}