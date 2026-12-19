import { useUrduInput } from './UrduInputContext'

/**
 * The settings menu body: the enable/disable switches and the show/hide
 * action. Shared by `<UrduInputControl>` (inline button) and
 * `<UrduInputWidget>` (floating draggable button).
 */
export function UrduInputMenu({
  className,
  onAction,
}: {
  /** Extra classes for the popover container (positioning, e.g. `.puk-menu-up`). */
  className?: string
  /** Called after the show/hide action, so the caller can close the menu. */
  onAction?: () => void
}) {
  const { phonetic, setPhonetic, popup, setPopup, popupOpen, setPopupOpen } = useUrduInput()

  return (
    <div className={`puk-menu${className ? ` ${className}` : ''}`} role="menu">
      <p className="puk-menu-title">Urdu input</p>

      <label className="puk-menu-row">
        <span className="puk-menu-label">
          Phonetic typing
          <span className="puk-menu-hint">Type Latin, get Urdu</span>
        </span>
        <input
          type="checkbox"
          className="puk-switch"
          checked={phonetic}
          onChange={(e) => setPhonetic(e.target.checked)}
        />
      </label>

      <label className="puk-menu-row">
        <span className="puk-menu-label">
          On-screen keyboard
          <span className="puk-menu-hint">Floating Urdu keyboard</span>
        </span>
        <input
          type="checkbox"
          className="puk-switch"
          checked={popup}
          onChange={(e) => setPopup(e.target.checked)}
        />
      </label>

      <button
        type="button"
        className="puk-menu-action"
        role="menuitem"
        disabled={!popup}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          setPopupOpen(!popupOpen)
          onAction?.()
        }}
      >
        {popupOpen ? 'Hide keyboard' : 'Show keyboard'}
      </button>
    </div>
  )
}