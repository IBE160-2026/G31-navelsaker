/**
 * jsdom har `HTMLDialogElement`, men ikke `showModal()` og `close()` (vedtak 1 i story 4.3).
 * Stubben setter og fjerner bare `open`. Fokusfangen og Esc i nettleseren prøves i testplanen.
 */
export function stubDialog(): void {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
}
