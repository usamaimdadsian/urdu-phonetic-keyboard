/**
 * @usamaimdadsian/phonetic-urdu-keyboard
 *
 * Phonetic Urdu input for the web: type Latin letters and Urdu Unicode
 * appears. Framework-agnostic core, a floating on-screen keyboard popup, a
 * word-based Roman→Urdu converter, and optional React adapters.
 *
 * ```ts
 * import { attachUrduPhonetic } from '@usamaimdadsian/phonetic-urdu-keyboard'
 * attachUrduPhonetic(document.querySelector('textarea')!, { mode: 'phonetic' })
 * ```
 */

// Character-level phonetic engine (the tvpms-portal behaviour).
export {
  URDU_PHONETIC_MAP,
  urduPhoneticChar,
  isUrduPhoneticEvent,
} from './core/phonetic'

// The standard Urdu QWERTY chart (the tvpms-next behaviour).
export {
  URDU_LAYOUT,
  URDU_BY_CODE,
  LATIN_HINT,
  chartChar,
  type KeyDef,
} from './core/chart'

// Word-level Roman→Urdu converter.
export { toUrdu } from './core/words'

// Caret-aware insertion / deletion.
export { insertTextAtCaret, deleteBackwardAtCaret } from './core/caret'

// Framework-agnostic attach helper + floating popup keyboard.
export { attachUrduPhonetic, type AttachOptions } from './core/attach'
export {
  createUrduKeyboard,
  type UrduKeyboard,
  type UrduKeyboardOptions,
} from './popup/keyboard'