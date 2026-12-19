import { URDU_LAYOUT, LATIN_HINT } from '../core/chart'

/**
 * The floating on-screen Urdu keyboard popup — the tvpms-next "Normal" chart
 * laid out on QWERTY positions, anchored next to whatever text is focused and
 * draggable by its grip header.
 *
 * Keys insert Urdu directly at the caret: mousedown is prevented, so the page
 * element keeps focus and the caret. The physical Shift key lights up the
 * board's Shift layer (ٹ، ڑ، زبر…) while held; the ⇧ button toggles it.
 *
 * Framework-agnostic: build it with `createUrduKeyboard()` and wire the
 * `onInsert` / `onDelete` callbacks to whatever editor you use (a React
 * component wrapper lives in `../react`). Import `keyboard.css` once.
 */

export interface UrduKeyboardOptions {
  /** Element to anchor near; the board opens below it, flipping above when there is no room. */
  anchor?: HTMLElement | null
  /** Explicit position, overriding the anchor. */
  position?: { x: number; y: number }
  /** Called when a chart key inserts a character. */
  onInsert: (ch: string) => void
  /** Called when the backspace key is pressed. */
  onDelete?: () => void
  /** Called when the board closes (Escape, ✕, or a click outside). */
  onClose?: () => void
  /** Start on the English board instead of the Urdu chart. */
  boardLang?: 'ur' | 'en'
  /** Panel width in px (default 330). */
  width?: number
}

export interface UrduKeyboard {
  /** The panel element (already in the DOM). */
  element: HTMLDivElement
  /** Remove the panel and all listeners. */
  destroy(): void
  /** Move the panel (e.g. re-anchor when focus moves). */
  setPosition(x: number, y: number): void
}

const DEFAULT_WIDTH = 330
const DEFAULT_HEIGHT = 250

/** Clamp a position into the viewport, leaving room for the bottom bar. */
function clamp(x: number, y: number, w: number, h: number): { x: number; y: number } {
  return {
    x: Math.min(Math.max(x, 4), Math.max(4, window.innerWidth - w - 4)),
    y: Math.min(Math.max(y, 4), Math.max(4, window.innerHeight - 64)),
  }
}

export function createUrduKeyboard(options: UrduKeyboardOptions): UrduKeyboard {
  const width = options.width ?? DEFAULT_WIDTH
  let shift = false
  let boardLang: 'ur' | 'en' = options.boardLang ?? 'ur'
  let destroyed = false

  // ── Build the panel ────────────────────────────────────────────────────────
  const root = document.createElement('div')
  root.className = 'puk-panel'
  root.style.width = `${width}px`
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-label', 'Urdu keyboard')

  // Header: title + EN/اردو toggle + close.
  const header = document.createElement('div')
  header.className = 'puk-header'
  header.title = 'Drag to move'

  const title = document.createElement('span')
  title.className = 'puk-title'
  title.dir = 'rtl'

  const headerActions = document.createElement('span')
  headerActions.className = 'puk-header-actions'

  const langBtn = document.createElement('button')
  langBtn.type = 'button'
  langBtn.className = 'puk-lang'

  const closeBtn = document.createElement('button')
  closeBtn.type = 'button'
  closeBtn.className = 'puk-close'
  closeBtn.setAttribute('aria-label', 'Close keyboard')
  closeBtn.textContent = '✕'

  headerActions.append(langBtn, closeBtn)
  header.append(title, headerActions)

  // Board.
  const board = document.createElement('div')
  board.className = 'puk-board'
  board.dir = 'ltr'

  const rowsEl = document.createElement('div')
  rowsEl.className = 'puk-rows'

  const bottomEl = document.createElement('div')
  bottomEl.className = 'puk-bottom'

  const shiftBtn = document.createElement('button')
  shiftBtn.type = 'button'
  shiftBtn.className = 'puk-key puk-shift'
  shiftBtn.title = 'shift — ٹ، ڑ، زبر etc.'
  shiftBtn.textContent = '⇧'

  const spaceBtn = document.createElement('button')
  spaceBtn.type = 'button'
  spaceBtn.className = 'puk-key puk-space'
  spaceBtn.title = 'space'
  spaceBtn.textContent = 'space'

  const backspaceBtn = document.createElement('button')
  backspaceBtn.type = 'button'
  backspaceBtn.className = 'puk-key puk-backspace'
  backspaceBtn.title = 'backspace'
  backspaceBtn.textContent = '⌫'

  bottomEl.append(shiftBtn, spaceBtn, backspaceBtn)

  const hint = document.createElement('p')
  hint.className = 'puk-hint'

  board.append(rowsEl, bottomEl)
  root.append(header, board, hint)

  // ── Pressed-key feedback ───────────────────────────────────────────────────
  // Map from physical key code to its on-screen button, so a physical keypress
  // can light up the matching key. Rebuilt on every render.
  const keyButtons = new Map<string, HTMLButtonElement>()
  const flashTimers = new Map<HTMLButtonElement, ReturnType<typeof setTimeout>>()

  /** Briefly highlight a key (a "pressed" flash). */
  function flash(btn: HTMLButtonElement | undefined) {
    if (!btn || destroyed) return
    const prev = flashTimers.get(btn)
    if (prev) clearTimeout(prev)
    btn.classList.add('puk-key-pressed')
    flashTimers.set(
      btn,
      setTimeout(() => {
        btn.classList.remove('puk-key-pressed')
        flashTimers.delete(btn)
      }, 160),
    )
  }

  // ── Rendering ──────────────────────────────────────────────────────────────
  function render() {
    title.textContent = boardLang === 'ur' ? 'اردو کی بورڈ' : 'Keyboard'
    langBtn.textContent = boardLang === 'ur' ? 'EN' : 'اردو'
    langBtn.title =
      boardLang === 'ur' ? 'Switch to English keys' : 'اردو کی بورڈ پر switch کریں'
    shiftBtn.classList.toggle('puk-shift-on', shift)

    keyButtons.clear()
    rowsEl.replaceChildren()
    for (const row of URDU_LAYOUT) {
      const rowEl = document.createElement('div')
      rowEl.className = 'puk-row'
      for (const k of row) {
        const latin = LATIN_HINT[k.code] ?? ''
        const label =
          boardLang === 'en'
            ? shift
              ? latin.toUpperCase()
              : latin.toLowerCase()
            : shift && k.s
              ? k.s
              : k.n
        const lit = shift && (boardLang === 'en' || !!k.s)

        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = `puk-key${k.small ? ' puk-key-small' : ''}${lit ? ' puk-key-lit' : ''}`
        btn.title = `${latin} → ${label}`

        const main = document.createElement('span')
        main.textContent = label
        const sub = document.createElement('span')
        sub.className = 'puk-key-sub'
        sub.textContent = boardLang === 'en' ? k.n : latin

        btn.append(main, sub)
        // Prevent mousedown so the anchored field keeps focus and caret.
        btn.addEventListener('mousedown', (e) => e.preventDefault())
        btn.addEventListener('click', () => {
          flash(btn)
          options.onInsert(label)
        })
        keyButtons.set(k.code, btn)
        rowEl.append(btn)
      }
      rowsEl.append(rowEl)
    }

    keyButtons.set('Shift', shiftBtn)
    keyButtons.set('Space', spaceBtn)
    keyButtons.set('Backspace', backspaceBtn)

    hint.textContent =
      boardLang === 'ur'
        ? 'Same keys work on your physical keyboard — Q is ق, Shift+R is ڑ…'
        : 'English keys — press اردو to switch back to the Urdu chart.'
  }

  // Light up the matching on-screen key when a physical key is pressed.
  function onPhysicalKeyDown(e: KeyboardEvent) {
    if (destroyed || e.repeat) return
    let code = e.code
    if (code === 'ShiftLeft' || code === 'ShiftRight') code = 'Shift'
    const btn = keyButtons.get(code)
    if (btn) flash(btn)
  }

  // ── Positioning ────────────────────────────────────────────────────────────
  function setPosition(x: number, y: number) {
    if (destroyed) return
    const pos = clamp(x, y, width, DEFAULT_HEIGHT)
    root.style.left = `${pos.x}px`
    root.style.top = `${pos.y}px`
  }

  function anchorTo(el: HTMLElement | null | undefined) {
    if (!el) return
    // Prefer the caret (the selection) over the element's box: in tall editors
    // (a full-page contenteditable) the element's rect is huge and its bottom
    // is off-screen, which would pin the board far from where you're typing.
    // The caret rect is available for inputs, textareas and contenteditable.
    let ax = el.getBoundingClientRect().left
    let ay = el.getBoundingClientRect().bottom
    try {
      const sel = window.getSelection()
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0)
        if (el.contains(range.commonAncestorContainer)) {
          let rect = range.getBoundingClientRect()
          if (!rect || (rect.width === 0 && rect.height === 0)) {
            // Collapsed caret at the very start/end of a block: use the
            // caret element's own rect.
            const node =
              range.startContainer.nodeType === Node.TEXT_NODE
                ? range.startContainer.parentElement
                : (range.startContainer as Element)
            rect = node?.getBoundingClientRect?.() ?? rect
          }
          if (rect && (rect.width > 0 || rect.height > 0)) {
            ax = rect.left
            ay = rect.bottom
          }
        }
      }
    } catch {
      // Selection unavailable (e.g. detached node) — fall back to the element box.
    }
    let x = Math.min(Math.max(ax, 8), Math.max(8, window.innerWidth - width - 8))
    let y = ay + 10
    // Flip above the caret when there's no room below.
    if (y + DEFAULT_HEIGHT > window.innerHeight - 64) y = Math.max(8, ay - DEFAULT_HEIGHT - 10)
    setPosition(x, y)
  }

  // ── Dragging ───────────────────────────────────────────────────────────────
  function startDrag(e: PointerEvent) {
    const rect = root.getBoundingClientRect()
    const sx = e.clientX
    const sy = e.clientY
    const ox = rect.left
    const oy = rect.top
    const move = (ev: PointerEvent) => {
      userMoved = true
      setPosition(ox + ev.clientX - sx, oy + ev.clientY - sy)
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    e.preventDefault()
  }

  // ── Global listeners ───────────────────────────────────────────────────────
  function onDocKeyDown(e: KeyboardEvent) {
    // Light up the matching on-screen key while the physical key is held.
    onPhysicalKeyDown(e)
    if (e.key === 'Escape') {
      close()
      return
    }
    // Physical Shift lights up the board's Shift layer while held.
    if (e.key === 'Shift' && !shift) {
      shift = true
      render()
    }
  }
  function onDocKeyUp(e: KeyboardEvent) {
    if (e.key === 'Shift' && shift) {
      shift = false
      render()
    }
  }
  // Follow the caret: re-anchor to the selection as it moves through the
  // editor, unless the user has manually dragged the board somewhere.
  let userMoved = false
  function onSelectionChange() {
    if (userMoved || destroyed) return
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) return
    const range = sel.getRangeAt(0)
    if (options.anchor && options.anchor.contains(range.commonAncestorContainer)) {
      anchorTo(options.anchor)
    }
  }
  // Closing. The board stays open while the user keeps writing — including
  // clicks that move the caret inside the editor (rich editors like
  // ProseMirror don't even fire focusin for those, so a focus/mousedown-based
  // "outside click" test is unreliable). It closes when:
  //   - focus leaves the anchored editable for good (focusout with no new
  //     editable taking focus — e.g. a click on a button, or clicking away),
  //   - Escape is pressed, or the ✕ is clicked.
  // Board key clicks preventDefault their mousedown, so focus never leaves
  // the editable and the board survives them.
  function onDocFocusOut(e: FocusEvent) {
    const related = e.relatedTarget as Element | null
    // Focus moving into the board itself, or staying within the anchor, is fine.
    if (related && (root.contains(related) || (options.anchor && options.anchor.contains(related))))
      return
    // Focus moving to another editable: the provider re-anchors/re-opens, so
    // don't close here.
    if (
      related instanceof HTMLElement &&
      (related.isContentEditable ||
        related instanceof HTMLInputElement ||
        related instanceof HTMLTextAreaElement)
    ) {
      return
    }
    close()
  }

  function close() {
    if (destroyed) return
    destroy()
    options.onClose?.()
  }

  // ── Wire it up ─────────────────────────────────────────────────────────────
  header.addEventListener('pointerdown', startDrag)
  langBtn.addEventListener('click', () => {
    boardLang = boardLang === 'ur' ? 'en' : 'ur'
    render()
  })
  closeBtn.addEventListener('click', close)
  shiftBtn.addEventListener('mousedown', (e) => e.preventDefault())
  shiftBtn.addEventListener('click', () => {
    flash(shiftBtn)
    shift = !shift
    render()
  })
  spaceBtn.addEventListener('mousedown', (e) => e.preventDefault())
  spaceBtn.addEventListener('click', () => {
    flash(spaceBtn)
    options.onInsert(' ')
  })
  backspaceBtn.addEventListener('mousedown', (e) => e.preventDefault())
  backspaceBtn.addEventListener('click', () => {
    flash(backspaceBtn)
    options.onDelete?.()
  })

  const keyDownListener = onDocKeyDown as EventListener
  const keyUpListener = onDocKeyUp as EventListener
  const focusOutListener = onDocFocusOut as EventListener
  const selectionChangeListener = onSelectionChange as EventListener
  document.addEventListener('keydown', keyDownListener)
  document.addEventListener('keyup', keyUpListener)
  document.addEventListener('focusout', focusOutListener)
  document.addEventListener('selectionchange', selectionChangeListener)

  render()
  document.body.append(root)
  if (options.position) setPosition(options.position.x, options.position.y)
  else anchorTo(options.anchor)

  function destroy() {
    if (destroyed) return
    destroyed = true
    document.removeEventListener('keydown', keyDownListener)
    document.removeEventListener('keyup', keyUpListener)
    document.removeEventListener('focusout', focusOutListener)
    document.removeEventListener('selectionchange', selectionChangeListener)
    for (const t of flashTimers.values()) clearTimeout(t)
    flashTimers.clear()
    root.remove()
  }

  return { element: root, destroy, setPosition }
}