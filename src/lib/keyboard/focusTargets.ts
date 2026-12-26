/** Dialog content: the app's Modal, Radix dialogs and anything else marked as a modal dialog. */
export const MODAL_CONTENT_SELECTOR =
  '[data-alethe-modal-content], [role="dialog"], [aria-modal="true"]'

/** Whether a key event was aimed inside a dialog, whose own controls own the keyboard. */
export function isInsideModal(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(MODAL_CONTENT_SELECTOR) !== null
}
