import { type MouseEvent, useRef, useState } from "react";
import { createRun, type MrpRun } from "../api/mrp";
import { errorText } from "./proposals";

export type RunMrpButtonProps = {
  /** Kalles ved trykk, før kallet sendes. Siden fjerner da bekreftelse og feillinje. */
  onStart: () => void;
  /** Den nye kjøringen fra 201-svaret. */
  onSuccess: (run: MrpRun) => void;
  /** Feilteksten, eller `null` ved 401, der `AuthProvider` sender til innlogging. */
  onError: (message: string | null) => void;
};

type Props = RunMrpButtonProps & {
  /** Den lille varianten i linjen om ikke-kjørte endringer (UX-DR16). */
  small?: boolean;
};

/**
 * Primærknappen «Kjør MRP» (FR-9, UX-DR8). Kaller `POST /api/mrp-runs`.
 *
 * Mens kjøringen pågår, er knappen låst med `aria-disabled` og en vakt, ikke med `disabled`,
 * så fokus blir stående på den og to raske trykk gir ett kall.
 */
export function RunMrpButton({
  onStart,
  onSuccess,
  onError,
  small = false,
}: Props) {
  const [running, setRunning] = useState(false);
  const runningRef = useRef(false);

  async function handleClick(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    if (runningRef.current) return;
    runningRef.current = true;
    setRunning(true);
    onStart();
    try {
      onSuccess(await createRun());
    } catch (caught: unknown) {
      onError(errorText(caught));
    } finally {
      runningRef.current = false;
      setRunning(false);
    }
  }

  return (
    <button
      className={
        small ? "button-primary button-primary--small" : "button-primary"
      }
      type="button"
      aria-disabled={running}
      onClick={handleClick}
    >
      {running ? "Kjører …" : "Kjør MRP"}
    </button>
  );
}
