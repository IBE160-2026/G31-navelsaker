import { useEffect, useRef, useState } from "react";
import { ApiError } from "../api/client";
import { resetToFixture } from "../api/plan";
import { errorText } from "../mrp/proposals";
import { useConfirmation } from "./useConfirmation";

export const RESET_DONE = "✓ Testdata er lastet inn på nytt.";

/**
 * Teksten når tilbakestillingen feilet. Ved 500 med `detail` står meldingen fra backend, for
 * eksempel at fasitfila mangler (vedtak 5). Ellers som andre kall, og `null` ved 401.
 */
export function resetErrorText(error: unknown): string | null {
  if (error instanceof ApiError && error.status === 500 && error.detail) {
    return error.detail;
  }
  return errorText(error);
}

type ResetPanelProps = {
  /**
   * Låst mens en rad redigeres eller skal bekrefte sletting (vedtak 3, UX-DR14), og mens en
   * kjøring pågår (R1, vedtak 3 i tiltak 19).
   */
  disabled: boolean;
  /** Kalles etter vellykket tilbakestilling, så siden kan hente alt på nytt. */
  onReset: () => void;
};

/**
 * Boksen «Testdata» nederst på `/plan` med «Tilbakestill til testdata …» (FR-3, vedtak 2),
 * appens eneste dialog (UX-DR18, vedtak 1) og bekreftelsen etterpå (UX-DR17).
 *
 * Dialogen er nettleserens `<dialog>` med `showModal()`: nettleseren holder fokus inne og gjør
 * resten av siden inert. Esc gir hendelsen `cancel`, som lukker gjennom `close` her, så
 * tilstanden følger med. Fokus går tilbake til knappen når dialogen lukkes.
 */
export function ResetPanel({ disabled, onReset }: ResetPanelProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, confirm] = useConfirmation();
  const [returnFocus, setReturnFocus] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    // StrictMode kjører effekten to ganger, og eldre nettlesere kaster på en åpen dialog.
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    cancelRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!returnFocus) return;
    openerRef.current?.focus();
    setReturnFocus(false);
  }, [returnFocus]);

  function close() {
    dialogRef.current?.close();
    setOpen(false);
    setReturnFocus(true);
  }

  function openDialog() {
    setError(null);
    setOpen(true);
  }

  async function reset() {
    setBusy(true);
    try {
      await resetToFixture();
    } catch (caught: unknown) {
      setError(resetErrorText(caught));
      return;
    } finally {
      setBusy(false);
      close();
    }
    confirm(RESET_DONE);
    onReset();
  }

  return (
    <section className="plan__section reset" aria-labelledby="reset-heading">
      <div className="reset__box">
        <div>
          <h2 id="reset-heading" className="reset__title">
            Testdata
          </h2>
          <p className="muted reset__text">
            Setter alle inndata tilbake til testfartøyet i fasiten og sletter
            tidligere MRP-kjøringer.
          </p>
        </div>
        <button
          ref={openerRef}
          className="button-secondary"
          type="button"
          disabled={disabled}
          onClick={openDialog}
        >
          Tilbakestill til testdata …
        </button>
      </div>
      {error && (
        <p className="error-banner reset__error" role="alert">
          {error}
        </p>
      )}
      <div className="plan__live" aria-live="polite">
        {confirmation && <p className="plan__confirmation">{confirmation}</p>}
      </div>
      {open && (
        <dialog
          ref={dialogRef}
          className="dialog"
          aria-labelledby="reset-dialog-title"
          aria-describedby="reset-dialog-text"
          onCancel={(event) => {
            // Esc: lukk her, så tilstanden følger med. Mens kallet pågår, gjør Esc ingenting.
            event.preventDefault();
            if (!busy) close();
          }}
        >
          <h2 id="reset-dialog-title" className="dialog__title">
            Tilbakestille til testdata?
          </h2>
          <p id="reset-dialog-text">
            Alle endringer i hovedplan, lager, åpne ordre, mengde per og
            varedata går tapt, og tidligere MRP-kjøringer slettes. Dette kan
            ikke angres.
          </p>
          <div className="dialog__buttons">
            <button
              ref={cancelRef}
              className="button-secondary"
              type="button"
              disabled={busy}
              onClick={close}
            >
              Avbryt
            </button>
            <button
              className="button-danger"
              type="button"
              disabled={busy}
              onClick={() => void reset()}
            >
              Tilbakestill
            </button>
          </div>
        </dialog>
      )}
    </section>
  );
}
