import { urduPhoneticChar, isUrduPhoneticEvent } from './phonetic'
import { chartChar } from './chart'
import { insertTextAtCaret } from './caret'

export interface AttachOptions {
  /**
   * Which mapping converts physical keys:
   *  - `'phonetic'` (default): the letter-level map (`a`→ا, `T`→ٹ), keyed by
   *    `KeyboardEvent.key`. This is the tvpms-portal behaviour.
   *  - `'chart'`: the standard Urdu QWERTY chart (`KeyQ`→ق, Shift+`KeyR`→ڑ),
   *    keyed by `KeyboardEvent.code`. This is the tvpms-next behaviour.
   */
  mode?: 'phonetic' | 'chart'
  /** Start disabled (attach later by re-calling with `enabled: true`). */
  enabled?: boolean
}

/**
 * Wire phonetic Urdu input into any editable element (`<input>`,
 * `<textarea>` or contenteditable). Returns a detach function.
 *
 * Only mapped keys are converted; spaces, Enter, arrows, Backspace and
 * modifier shortcuts pass through untouched. IME composition (a real Urdu
 * keyboard) is never intercepted.
 */
export function attachUrduPhonetic(el: Element, options: AttachOptions = {}): () => void {
  const mode = options.mode ?? 'phonetic'
  let enabled = options.enabled !== false

  function onKeyDown(e: KeyboardEvent) {
    if (!enabled) return
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return

    let ch: string | undefined
    if (mode === 'chart') {
      // The chart layer has its own Shift handling; don't double-convert.
      if (e.key === 'Shift') return
      ch = chartChar(e.code, e.shiftKey)
    } else {
      if (!isUrduPhoneticEvent(e)) return
      ch = urduPhoneticChar(e.key)
    }
    if (ch === undefined) return

    if (insertTextAtCaret(el, ch)) {
      e.preventDefault()
    }
  }

  // `ElementEventMap` doesn't list `keydown`, so go through the string
  // overload with an explicit cast.
  const listener = onKeyDown as EventListener
  el.addEventListener('keydown', listener)
  return () => {
    enabled = false
    el.removeEventListener('keydown', listener)
  }
}