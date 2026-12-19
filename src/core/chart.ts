/**
 * The standard "Normal" Urdu keyboard chart (InPage / Pakistani schools):
 * Urdu letters sit on the US QWERTY positions, with a Shift layer for
 * retroflex letters (ٹ، ڈ، ڑ…) and diacritics (زبر، زیر، پیش…).
 *
 * The same table drives both the on-screen popup keyboard and physical
 * keyboard mapping: pressing Q writes ق, Shift+R writes ڑ, etc.
 *
 * `code` is the physical key (`KeyboardEvent.code`), `n` the normal-layer
 * character, `s` the Shift-layer character.
 */

export interface KeyDef {
  /** Physical key code, e.g. "KeyQ", "Digit1". */
  code: string
  /** Normal-layer character (no Shift). */
  n: string
  /** Shift-layer character, if any. */
  s?: string
  /** Render smaller (number row / symbols). */
  small?: boolean
}

/** The chart rows, top to bottom. */
export const URDU_LAYOUT: KeyDef[][] = [
  // Number row (Urdu digits; Shift keeps the usual symbols).
  [
    { code: 'Digit1', n: '۱', s: '!', small: true },
    { code: 'Digit2', n: '۲', s: '@', small: true },
    { code: 'Digit3', n: '۳', s: '#', small: true },
    { code: 'Digit4', n: '۴', s: '؁', small: true },
    { code: 'Digit5', n: '۵', s: '٪', small: true },
    { code: 'Digit6', n: '۶', s: '^', small: true },
    { code: 'Digit7', n: '۷', s: '&', small: true },
    { code: 'Digit8', n: '۸', s: '*', small: true },
    { code: 'Digit9', n: '۹', s: '(', small: true },
    { code: 'Digit0', n: '۰', s: ')', small: true },
    { code: 'Minus', n: '-', s: 'ـ', small: true },
    { code: 'Equal', n: '=', s: '+', small: true },
  ],
  // Tab row: q w e r t y u i o p
  [
    { code: 'KeyQ', n: 'ق', s: 'ْ' },
    { code: 'KeyW', n: 'و', s: 'ّ' },
    { code: 'KeyE', n: 'ع', s: 'ٰ' },
    { code: 'KeyR', n: 'ر', s: 'ڑ' },
    { code: 'KeyT', n: 'ت', s: 'ٹ' },
    { code: 'KeyY', n: 'ے', s: 'َ' },
    { code: 'KeyU', n: 'ء', s: 'ئ' },
    { code: 'KeyI', n: 'ی', s: 'ِ' },
    { code: 'KeyO', n: 'ہ', s: 'ۃ' },
    { code: 'KeyP', n: 'پ', s: 'ُ' },
  ],
  // Caps row: a s d f g h j k l
  [
    { code: 'KeyA', n: 'ا', s: 'آ' },
    { code: 'KeyS', n: 'س', s: 'ص' },
    { code: 'KeyD', n: 'د', s: 'ڈ' },
    { code: 'KeyF', n: 'ف', s: 'ً' },
    { code: 'KeyG', n: 'گ', s: 'غ' },
    { code: 'KeyH', n: 'ح', s: 'ھ' },
    { code: 'KeyJ', n: 'ج', s: 'ض' },
    { code: 'KeyK', n: 'ک', s: 'خ' },
    { code: 'KeyL', n: 'ل', s: 'ٖ' },
    { code: 'Semicolon', n: '؛', s: ':' },
  ],
  // Bottom row: z x c v b n m , .
  [
    { code: 'KeyZ', n: 'ز', s: 'ذ' },
    { code: 'KeyX', n: 'ش', s: 'ژ' },
    { code: 'KeyC', n: 'چ', s: 'ث' },
    { code: 'KeyV', n: 'ط', s: 'ظ' },
    { code: 'KeyB', n: 'ب', s: 'ٓ' },
    { code: 'KeyN', n: 'ن', s: 'ں' },
    { code: 'KeyM', n: 'م', s: 'ٌ' },
    { code: 'Comma', n: '،', s: '<' },
    { code: 'Period', n: '۔', s: '>' },
    { code: 'Slash', n: '/', s: '؟' },
  ],
]

/** Physical-key lookup built from the chart. */
export const URDU_BY_CODE: ReadonlyMap<string, KeyDef> = new Map(
  URDU_LAYOUT.flat().map((k) => [k.code, k] as const),
)

/** The English key each Urdu key sits on, shown small on the on-screen key. */
export const LATIN_HINT: Readonly<Record<string, string>> = {
  Digit1: '1', Digit2: '2', Digit3: '3', Digit4: '4', Digit5: '5',
  Digit6: '6', Digit7: '7', Digit8: '8', Digit9: '9', Digit0: '0',
  Minus: '-', Equal: '=',
  KeyQ: 'Q', KeyW: 'W', KeyE: 'E', KeyR: 'R', KeyT: 'T', KeyY: 'Y',
  KeyU: 'U', KeyI: 'I', KeyO: 'O', KeyP: 'P',
  KeyA: 'A', KeyS: 'S', KeyD: 'D', KeyF: 'F', KeyG: 'G', KeyH: 'H',
  KeyJ: 'J', KeyK: 'K', KeyL: 'L', Semicolon: ';',
  KeyZ: 'Z', KeyX: 'X', KeyC: 'C', KeyV: 'V', KeyB: 'B', KeyN: 'N',
  KeyM: 'M', Comma: ',', Period: '.', Slash: '/',
}

/**
 * The chart character for a physical key and Shift state, or `undefined` if
 * the key isn't on the chart.
 */
export function chartChar(code: string, shift: boolean): string | undefined {
  const def = URDU_BY_CODE.get(code)
  if (!def) return undefined
  return shift ? def.s : def.n
}