/**
 * React adapters for @usamaimdadsian/phonetic-urdu-keyboard.
 *
 * ```tsx
 * import { useUrduPhonetic, UrduKeyboard, UrduKeyboardToggle } from '@usamaimdadsian/phonetic-urdu-keyboard/react'
 * import '@usamaimdadsian/phonetic-urdu-keyboard/keyboard.css'
 * ```
 */
export { useUrduPhonetic } from './useUrduPhonetic'
export {
  UrduKeyboard,
  UrduKeyboardToggle,
  type UrduKeyboardProps,
  type UrduKeyboardToggleProps,
} from './UrduKeyboard'
export {
  UrduInputProvider,
  useUrduInput,
  type UrduInputContextValue,
} from './UrduInputContext'
export { UrduInputControl } from './UrduInputControl'
export { UrduInputWidget } from './UrduInputWidget'