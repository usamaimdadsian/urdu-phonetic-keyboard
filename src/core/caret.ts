/**
 * Caret-aware text insertion for the three kinds of editable surfaces the web
 * offers: `<input>`, `<textarea>` and contenteditable elements (TipTap,
 * ProseMirror, plain contenteditable divs).
 *
 * Insertion goes through the platform-native path so the host app's change
 * handling keeps working:
 *   - input/textarea: `setRangeText` (fires an `input` event, so React
 *     controlled components update through the normal onChange path).
 *   - contenteditable: the Range/Selection API, inserting a text node at the
 *     caret and restoring the selection after it.
 */

function isField(el: Element): el is HTMLInputElement | HTMLTextAreaElement {
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA'
}

/** Whether an element (or a descendant of it) is contenteditable. */
function isEditable(el: Element): el is HTMLElement {
  return el instanceof HTMLElement && el.isContentEditable
}

/**
 * Insert `text` at the caret of `el`, replacing the current selection.
 * Returns false if the element isn't editable or the insertion failed.
 */
export function insertTextAtCaret(el: Element, text: string): boolean {
  if (isField(el)) {
    const input = el as HTMLInputElement | HTMLTextAreaElement
    const start = input.selectionStart ?? 0
    const end = input.selectionEnd ?? 0
    input.setRangeText(text, start, end, 'end')
    // setRangeText fires `input`, but dispatch it explicitly for hosts that
    // listen only for native events (React's synthetic system picks it up).
    input.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  }

  if (isEditable(el)) {
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) return false
    const range = sel.getRangeAt(0).cloneRange()
    if (!el.contains(range.commonAncestorContainer)) return false
    if (range.collapsed) range.deleteContents()
    const node = document.createTextNode(text)
    range.insertNode(node)
    range.setStartAfter(node)
    range.setEndAfter(node)
    sel.removeAllRanges()
    sel.addRange(range)
    el.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  }

  return false
}

/**
 * Delete the character immediately before the caret in `el` (backspace
 * semantics: in Urdu RTL text that is the letter to the RIGHT of the caret,
 * i.e. the one typed last). Returns false on failure.
 */
export function deleteBackwardAtCaret(el: Element): boolean {
  if (isField(el)) {
    const input = el as HTMLInputElement | HTMLTextAreaElement
    const start = input.selectionStart ?? 0
    const end = input.selectionEnd ?? 0
    if (start === 0 && end === 0) return false
    if (start !== end) {
      input.setRangeText('', start, end, 'end')
    } else {
      input.setRangeText('', start - 1, start, 'end')
    }
    input.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  }

  if (isEditable(el)) {
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) return false
    let range = sel.getRangeAt(0).cloneRange()
    if (!el.contains(range.commonAncestorContainer)) return false
    if (!range.collapsed) {
      range.deleteContents()
    } else if (range.startOffset > 0) {
      range.setStart(range.startContainer, range.startOffset - 1)
      range.deleteContents()
    } else {
      // Caret at the start of this node: step into the previous sibling.
      const prev =
        range.startOffset > 0
          ? range.startContainer.childNodes[range.startOffset - 1]
          : range.startContainer.previousSibling
      if (!(prev instanceof Text)) return false
      range = document.createRange()
      range.selectNodeContents(prev)
      range.collapse(false)
      range.deleteContents()
    }
    sel.removeAllRanges()
    sel.addRange(range)
    el.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  }

  return false
}