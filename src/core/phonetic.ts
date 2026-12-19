/**
 * Character-level phonetic Urdu input — the same transliteration engine the
 * tvpms portal uses (`public/js/urdutextbox.js`, the classic "UrduBar"
 * approach), modernized for current browsers.
 *
 * Type Latin letters on a standard keyboard and Urdu Unicode appears:
 *   a → ا   b → ب   p → پ   t → ت   T → ٹ   s → س   S → ص
 *   h → ھ   i → ی   y → ے   u → ء   o → ہ   . → ۔   ? → ؟
 *   0-9 → ۰۱۲۳۴۵۶۷۸۹
 *
 * The mapping is keyed by `KeyboardEvent.key` (case-sensitive, matching the
 * portal's charCode-based behaviour): lowercase and uppercase letters map to
 * different Urdu letters (e.g. `c` → چ but `C` → ث).
 *
 * Only *mapped* keys are converted; everything else (unmapped letters, spaces,
 * Enter, shortcuts) passes through untouched. IME composition is never
 * intercepted, so users with a real Urdu keyboard are unaffected.
 */

/** Latin key → Urdu character. Ported 1:1 from urdutextbox.js. */
export const URDU_PHONETIC_MAP: Readonly<Record<string, string>> = {
  // ── Letters ──
  a: 'ا', // ALIF
  A: 'آ', // ALIF + madda
  b: 'ب', // BE
  p: 'پ', // PE
  t: 'ت', // TE
  T: 'ٹ', // TTE (retroflex)
  C: 'ث', // SE
  j: 'ج', // JEEM
  c: 'چ', // CHE
  H: 'ح', // HA
  K: 'خ', // KHA
  d: 'د', // DAL
  D: 'ڈ', // DAL + ddal (retroflex)
  Z: 'ذ', // ZAL
  r: 'ر', // RE
  R: 'ڑ', // RE + rral (retroflex)
  z: 'ز', // ZE
  X: 'ژ', // ZHE
  s: 'س', // SEEN
  x: 'ش', // SHEN
  S: 'ص', // SUAD
  J: 'ض', // ZUAD
  v: 'ط', // TOE
  V: 'ظ', // ZOAE
  e: 'ع', // AIN
  G: 'غ', // GHAIN
  f: 'ف', // FE
  q: 'ق', // QAF
  k: 'ک', // KAF
  g: 'گ', // GAF
  l: 'ل', // LAM
  m: 'م', // MEEM
  n: 'ن', // NOON
  N: 'ں', // NOON GHUNNA (arium)
  w: 'و', // WAOW
  o: 'ہ', // HEH GOAL
  h: 'ھ', // HEH DO-CHASHMI
  u: 'ء', // HAMZA
  U: 'ئ', // HAMZA-YE (ye)
  i: 'ی', // CHOTI YE (yeh)
  y: 'ے', // BARRI YE (barree hae)

  // ── Digits (Urdu numerals) ──
  '0': '۰',
  '1': '۱',
  '2': '۲',
  '3': '۳',
  '4': '۴',
  '5': '۵',
  '6': '۶',
  '7': '۷',
  '8': '۸',
  '9': '۹',

  // ── Punctuation ──
  "'": '\u2019', // right single quote
  '"': '\u201D', // right double quote
  '.': '۔', // ARABIC FULL STOP
  '?': '؟', // ARABIC QUESTION MARK
  ';': '؛', // ARABIC SEMICOLON
  ',': '،', // ARABIC COMMA
}

/**
 * The Urdu character for a Latin key, or `undefined` if the key isn't mapped.
 *
 * Falls back to the lowercase mapping when the exact (case-sensitive) key has
 * no entry. Every lowercase letter is mapped, so a Shifted or Caps-locked
 * letter (e.g. `B`, `E`, `Q`) still produces its Urdu letter instead of
 * leaking a Latin character into Urdu text. Non-letter keys (e.g. `@`,
 * `<`) have no lowercase mapping and pass through untouched.
 */
export function urduPhoneticChar(key: string): string | undefined {
  const exact = URDU_PHONETIC_MAP[key]
  if (exact !== undefined) return exact
  const lower = key.toLowerCase()
  if (lower !== key) return URDU_PHONETIC_MAP[lower]
  return undefined
}

/**
 * Whether a keyboard event should be converted to an Urdu character.
 *
 * Returns false for IME composition (a real Urdu keyboard is active), for
 * modifier combinations (so Ctrl+C etc. still work), and for keys with no
 * mapping (even after the lowercase fallback). Accepts both native and React
 * keyboard events structurally.
 */
export function isUrduPhoneticEvent(e: {
  key: string
  isComposing?: boolean
  ctrlKey?: boolean
  metaKey?: boolean
  altKey?: boolean
}): boolean {
  if (e.isComposing) return false
  if (e.ctrlKey || e.metaKey || e.altKey) return false
  return urduPhoneticChar(e.key) !== undefined
}