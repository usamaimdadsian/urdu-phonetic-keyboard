import { useEffect } from 'react'
import { attachUrduPhonetic, type AttachOptions } from '../core/attach'

/**
 * Attach phonetic Urdu input to a ref'd editable element (`<input>`,
 * `<textarea>` or contenteditable). Re-attaches when `enabled` or `mode`
 * changes; detaches on unmount.
 *
 * ```tsx
 * const ref = useRef<HTMLTextAreaElement>(null)
 * useUrduPhonetic(ref, { enabled: isUrdu, mode: 'phonetic' })
 * return <textarea ref={ref} />
 * ```
 */
export function useUrduPhonetic(
  ref: React.RefObject<HTMLElement | null>,
  options: { enabled?: boolean; mode?: AttachOptions['mode'] } = {},
): void {
  const { enabled = true, mode } = options
  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    return attachUrduPhonetic(el, { enabled: true, mode })
  }, [ref, enabled, mode])
}