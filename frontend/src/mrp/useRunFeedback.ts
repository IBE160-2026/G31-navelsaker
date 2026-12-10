import { useCallback, useMemo, useRef, useState } from "react";
import { createRun, type MrpRun } from "../api/mrp";
import { clockTime, errorText } from "./proposals";

export type RunFeedback = {
  /** Kjøringen pågår. Alle knappene viser «Kjører …» og er låst. */
  running: boolean;
  /** Starter en kjøring med `POST /api/mrp-runs`, eller gjør ingenting hvis en pågår. */
  run: () => void;
  /** Feilen fra siste kjøring, eller `null` (også ved 401, der `AuthProvider` tar over). */
  runError: string | null;
  /** «MRP er kjørt kl. HH:MM.» etter siste vellykkede kjøring, eller `null`. */
  confirmation: string | null;
  /** Fjerner feillinjen og bekreftelsen, for eksempel etter tilbakestilling. Vakten står. */
  clear: () => void;
};

/**
 * Kjøringen fra «Kjør MRP» (FR-9, UX-DR8), felles for alle knappene i appen. Eies av
 * `RunProvider`, så kjøringen og vakten står når brukeren bytter side (tiltak 16). På `/plan`
 * gir knappen øverst og den i linjen om ikke-kjørte endringer samme bekreftelse og feillinje
 * (vedtak 3 i 4.6), og de deler én vakt, så to trykk på to knapper gir ett kall. `onRun` får
 * den nye kjøringen.
 */
export function useRunFeedback(onRun: (run: MrpRun) => void): RunFeedback {
  const [running, setRunning] = useState(false);
  const runningRef = useRef(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const onRunRef = useRef(onRun);
  onRunRef.current = onRun;

  const run = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    setRunning(true);
    setRunError(null);
    setConfirmation(null);
    try {
      const created = await createRun();
      onRunRef.current(created);
      setConfirmation(`MRP er kjørt kl. ${clockTime(created.created_at)}.`);
    } catch (caught: unknown) {
      setRunError(errorText(caught));
    } finally {
      runningRef.current = false;
      setRunning(false);
    }
  }, []);

  const clear = useCallback(() => {
    setRunError(null);
    setConfirmation(null);
  }, []);

  return useMemo(
    () => ({
      running,
      run: () => {
        void run();
      },
      runError,
      confirmation,
      clear,
    }),
    [running, run, runError, confirmation, clear],
  );
}
