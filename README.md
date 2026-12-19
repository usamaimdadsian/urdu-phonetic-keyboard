# phonetic-urdu-keyboard

Phonetic Urdu input for the web: **type Latin letters and Urdu Unicode appears.**
Works in `<input>`, `<textarea>` and contenteditable editors (TipTap, ProseMirror,
plain `contenteditable`). Ships a floating on-screen Urdu keyboard popup, a
word-level Roman→Urdu converter, and optional React adapters.

[![npm version](https://img.shields.io/npm/v/@usamaimdadsian/phonetic-urdu-keyboard.svg)](https://www.npmjs.com/package/@usamaimdadsian/phonetic-urdu-keyboard)
[![license: MIT](https://img.shields.io/npm/l/@usamaimdadsian/phonetic-urdu-keyboard.svg)](./LICENSE)
[![zero dependencies](https://img.shields.io/badge/dependencies-zero-brightgreen)](./package.json)
[![GitHub repository](https://img.shields.io/badge/repo-GitHub-181717?logo=github)](https://github.com/usamaimdadsian/urdu-phonetic-keyboard)

The transliteration engine is a 1:1 port of the classic UrduBar-style mapping
used by the tvpms portal, plus the standard "Normal" Urdu QWERTY chart
(InPage / Pakistani schools) as both a physical-keyboard layout and the
on-screen popup.

![The floating Urdu keyboard popup](./docs/keyboard-popup.jpg)

## Features

- **Phonetic typing** — type Latin, get Urdu, in any focused field. Only
  *mapped* keys convert; spaces, Enter, arrows and IME composition pass
  through untouched.
- **Standard Urdu QWERTY chart** as both a physical-keyboard layout and an
  on-screen popup, with the retroflex/diacritic Shift layer (ٹ ڑ ں ۃ …).
- **Floating on-screen keyboard** — draggable, anchors to your caret and
  follows it as you move, flashes the key you press (click *or* physical
  keyboard), EN/اردو board toggle, Shift layer.
- **App-wide React layer** — `<UrduInputProvider>` with a floating draggable
  settings widget, persisted enable/disable switches, auto-show-while-writing,
  and opt-out for sensitive forms.
- **Word converter** — `toUrdu("assalam o alaikum")` for bulk Roman→Urdu.
- **Zero dependencies** — framework-agnostic core; the React adapters are an
  optional peer dependency.
- **Themeable** — self-contained CSS driven by `--puk-*` variables, with a
  neutral default look (no opinionated branding).

## See it working

**Phonetic typing** — Latin keys turn into Urdu as you type (`a`→ا, `s`→س,
`l`→ل, `m`→م…), and the on-screen board lights up each key as you press it:

![Phonetic typing demo](./docs/demo-phonetic.gif)

**On-screen keyboard** — click keys to insert at the caret, Shift for the
retroflex/diacritic layer (ٹ، ڑ، زبر…), space and ⌫, and an EN/اردو board
toggle:

![Keyboard popup demo](./docs/demo-popup.gif)

## Install

```sh
npm install @usamaimdadsian/phonetic-urdu-keyboard
# or
pnpm add @usamaimdadsian/phonetic-urdu-keyboard
```

## Quick start

### Vanilla JS

```ts
import { attachUrduPhonetic } from '@usamaimdadsian/phonetic-urdu-keyboard'

const el = document.querySelector('textarea')!
const detach = attachUrduPhonetic(el)          // mode: 'phonetic' (default)
// …later
detach()
```

Only *mapped* keys are converted — spaces, Enter, arrows, Backspace and
modifier shortcuts pass through untouched, and IME composition (a real Urdu
keyboard) is never intercepted.

### React

```tsx
import { useRef } from 'react'
import { useUrduPhonetic } from '@usamaimdadsian/phonetic-urdu-keyboard/react'

function Excerpt() {
  const ref = useRef<HTMLTextAreaElement>(null)
  useUrduPhonetic(ref, { enabled: true })      // attach/detach + re-attach on toggle
  return <textarea ref={ref} />
}
```

### TipTap

```tsx
import { useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { urduPhoneticChar, isUrduPhoneticEvent } from '@usamaimdadsian/phonetic-urdu-keyboard'

const editor = useEditor({
  extensions: [StarterKit],
  editorProps: {
    handleKeyDown(view, event) {
      if (!isUrduPhoneticEvent(event)) return false
      const ch = urduPhoneticChar(event.key)
      if (ch === undefined) return false
      view.dispatch(view.state.tr.insertText(ch))
      return true
    },
  },
})
```

### App-wide: provider + settings widget

Wrap the app in `<UrduInputProvider>` and **every** editable surface (inputs,
textareas, contenteditable editors) gets phonetic input and the popup — no
per-field wiring. The provider also renders the board when it's open and owns
two persisted settings (localStorage):

```tsx
import { UrduInputProvider } from '@usamaimdadsian/phonetic-urdu-keyboard/react'
import '@usamaimdadsian/phonetic-urdu-keyboard/keyboard.css'

<UrduInputProvider>
  <App />
</UrduInputProvider>
```

That's all you need. The provider:

- listens for phonetic input in **every** focused field,
- **auto-shows the keyboard while writing** — focusing any input/textarea/
  contenteditable opens the board; focusing a non-editable control closes it,
- renders a **floating draggable widget** (a keyboard icon, bottom-right by
  default) whose menu holds the enable/disable switches:
  - **Phonetic typing** (persisted) — type Latin, get Urdu.
  - **On-screen keyboard** (persisted) — make the board available.
  - **Show / Hide keyboard** — toggle the board right now.

Drag the widget anywhere; its position persists. The default glyph is a
keyboard icon (inline SVG, no icon-library dependency) — pass your own node to
customize it:

```tsx
<UrduInputProvider widget={<UrduInputWidget icon={<YourIcon />} />}>
```

Opt a form out entirely (e.g. login/credential fields) with
`data-urdu-input="off"` on the element or an ancestor — passwords are never
converted or popped over regardless.

Prefer an inline button instead of the floating widget? Render
`<UrduInputControl />` anywhere and pass `widget={false}` to the provider.

Inside the provider, `useUrduInput()` exposes everything:

```tsx
const {
  phonetic, setPhonetic,     // persisted switch
  popup, setPopup,           // persisted switch
  popupOpen, setPopupOpen,   // board shown
  setInsertHandler,          // editor registers its own insert (e.g. TipTap)
  insertChar, deleteBackward,
} = useUrduInput()
```

Rich editors should register their insert handler so board clicks go through
the editor's pipeline:

```tsx
useEffect(() => {
  setInsertHandler((ch) => editor.commands.insertContent(ch))
  return () => setInsertHandler(null)
}, [editor, setInsertHandler])
```

### The popup keyboard

```tsx
import { useState } from 'react'
import { UrduKeyboard, UrduKeyboardToggle } from '@usamaimdadsian/phonetic-urdu-keyboard/react'
import '@usamaimdadsian/phonetic-urdu-keyboard/keyboard.css'   // once, app-wide

function Editor({ editor }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <UrduKeyboardToggle open={open} onToggle={setOpen} />
      {open && (
        <UrduKeyboard
          anchor={editor.view.dom}
          onInsert={(ch) => editor.commands.insertContent(ch)}
          onDelete={() => editor.commands.deleteSelection()}
        />
      )}
    </>
  )
}
```

Keys insert at the caret of whatever field has focus (the board never steals
focus). It anchors to the caret and follows it as you move through the text —
unless you drag it somewhere, in which case your placement wins. It stays open
while you keep writing (clicks that move the caret keep it) and closes on
Escape, ✕, or when focus leaves the field for good. The physical Shift key
lights up the board's Shift layer while held, and every press — click or
physical — flashes the matching on-screen key.

Vanilla, without React:

```ts
import { createUrduKeyboard } from '@usamaimdadsian/phonetic-urdu-keyboard'
import '@usamaimdadsian/phonetic-urdu-keyboard/keyboard.css'

const kb = createUrduKeyboard({
  anchor: document.querySelector('#editor')!,
  onInsert: (ch) => insertTextAtCaret(el, ch),
  onDelete: () => deleteBackwardAtCaret(el),
  onClose: () => kb.destroy(),
})
```

## What's inside

| Export | From | What it does |
| --- | --- | --- |
| `urduPhoneticChar(key)` | `.` | Latin `KeyboardEvent.key` → Urdu char (case-sensitive, with lowercase fallback so Shift/Caps letters still map). `undefined` for unmapped keys. |
| `isUrduPhoneticEvent(e)` | `.` | Guard: not composing, no modifiers, key has a mapping. |
| `URDU_PHONETIC_MAP` | `.` | The full char map. |
| `URDU_LAYOUT`, `URDU_BY_CODE`, `LATIN_HINT`, `chartChar(code, shift)` | `.` | The standard Urdu QWERTY chart (physical keys, Shift layer). |
| `toUrdu(roman)` | `.` | Word-level Roman→Urdu converter ("assalam o alaikum" → "اسلام العلیکم"), for bulk-convert use. |
| `insertTextAtCaret(el, text)` / `deleteBackwardAtCaret(el)` | `.` | Caret-aware insert/delete for input/textarea/contenteditable, firing native `input` events so controlled components update. |
| `attachUrduPhonetic(el, opts?)` | `.` | Wire the engine into any editable element; returns a detach fn. `opts.mode`: `'phonetic'` (default) or `'chart'`. |
| `createUrduKeyboard(opts)` | `.` | The floating draggable popup (vanilla). |
| `useUrduPhonetic(ref, opts)` | `./react` | Hook: attach/detach + re-attach on `enabled`/`mode` change. |
| `<UrduKeyboard>` / `<UrduKeyboardToggle>` | `./react` | React wrappers for the popup. |
| `<UrduInputProvider>` / `useUrduInput()` | `./react` | App-wide layer: global phonetic listener, auto-show-while-writing, persisted enable/disable switches, globally-rendered board + floating widget. |
| `<UrduInputWidget icon?>` | `./react` | The floating draggable keyboard-icon button (rendered automatically by the provider; `widget={false}` to opt out, `icon` to customize). |
| `<UrduInputControl>` | `./react` | Inline ا▾ settings button with the same switches. |

## The phonetic map

| Key | Urdu | Key | Urdu | Key | Urdu |
| --- | --- | --- | --- | --- | --- |
| `a` | ا | `A` | آ | `b` | ب |
| `p` | پ | `t` | ت | `T` | ٹ |
| `C` | ث | `j` | ج | `c` | چ |
| `H` | ح | `K` | خ | `d` | د |
| `D` | ڈ | `Z` | ذ | `r` | ر |
| `R` | ڑ | `z` | ز | `X` | ژ |
| `s` | س | `x` | ش | `S` | ص |
| `J` | ض | `v` | ط | `V` | ظ |
| `e` | ع | `G` | غ | `f` | ف |
| `q` | ق | `k` | ک | `g` | گ |
| `l` | ل | `m` | م | `n` | ن |
| `N` | ں | `w` | و | `o` | ہ |
| `h` | ھ | `u` | ء | `U` | ئ |
| `i` | ی | `y` | ے | `.` | ۔ |
| `?` | ؟ | `;` | ؛ | `,` | ، |

Digits `0`–`9` map to Urdu numerals `۰`–`۹`. Lowercase and uppercase letters
map to *different* letters (e.g. `c`→چ but `C`→ث); a Shifted or Caps-locked
letter with no exact entry falls back to its lowercase mapping, so Latin never
leaks into Urdu text.

## Theming the popup

`keyboard.css` is self-contained (no Tailwind, no framework) and ships a
**neutral default look** — a light panel, soft gray keys, one indigo accent.
It deliberately carries no opinionated branding; apply your own style by
overriding the custom properties on `:root` (or any ancestor). For example,
a dark dashboard theme:

```css
:root {
  --puk-bg: hsl(222 47% 9%);
  --puk-fg: hsl(210 40% 98%);
  --puk-border: hsl(217 33% 20%);
  --puk-key-bg: hsl(217 33% 17%);
  --puk-key-fg: hsl(210 40% 98%);
  --puk-key-hover: hsl(217 33% 25%);
  --puk-accent: hsl(217 91% 60%);
  --puk-accent-fg: hsl(222 47% 7%);
  --puk-shadow: 0 12px 32px rgb(0 0 0 / 0.5);
  --puk-font-urdu: 'Nafees Web Naskh', 'Noto Nastaliq Urdu', serif;
}
```

The same variables style the board, the floating widget and its menu.

## Notes

- **RTL rendering**: this package produces Urdu *text*; pair it with your
  Nafees (Nafees Web Naskh) webfont and `dir="rtl"` styling for display.
- **Word converter is best-effort**: Roman Urdu is ambiguous; `toUrdu()` maps
  common patterns and a small phrase list. For live typing use the phonetic
  engine.
- The popup's ⌫ maps to `onDelete` — wire it to your editor's backspace
  (TipTap: `editor.commands.deleteSelection()` or a Range-based delete).

## Support

If this package saves you time, you can fuel more development with a
donation on Gumroad — pay whatever you want, $1 or more:

[![Support on Gumroad](https://img.shields.io/badge/Support-Gumroad-FF90E8?logo=gumroad&logoColor=white)](https://usamaimdadsian.gumroad.com/l/fdiild)

Every bit is appreciated — it keeps this package free, maintained and
dependency-free.

## Repository

Source code, issues and releases:
[github.com/usamaimdadsian/urdu-phonetic-keyboard](https://github.com/usamaimdadsian/urdu-phonetic-keyboard)

```sh
git clone https://github.com/usamaimdadsian/urdu-phonetic-keyboard.git
cd urdu-phonetic-keyboard
npm install
npm run build        # tsup → dist/ (ESM + CJS + .d.ts)
```

## License

[MIT](./LICENSE) © 2026 Usama Imdad