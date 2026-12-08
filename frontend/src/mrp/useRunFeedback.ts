import { useCallback, useRef, useState } from "react";
import { createRun, type MrpRun } from "../api/mrp";
import { clockTime, errorText } from "./proposals";
import type { LatestRun } from "./useLatestRun";
import type { PendingChanges } from "./usePendingChanges";

export type RunFeedback = {
  /** Kjøringen pågår. Alle knappene på siden viser «Kjører …» og er låst. */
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
 * Kjøringen fra «Kjør MRP» (FR-9, UX-DR8), felles for alle knappene på en side. På `/plan` gir
 * knappen øverst og den i linjen om ikke-kjørte endringer samme bekreftelse og feillinje
 * (vedtak 3 i 4.6), og de deler én vakt, så to trykk på to knapper gir ett kall. `onRun` får
 * den nye kjøringen.
 */
export function useRunFeedback(onRun: (run: MrpRun) => void): RunFeedback {
  const [running, setRunning] = useState(false);
  const runningRef = useRef(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  async function run() {
    if (runningRef.current) return;
    runningRef.current = true;
    setRunning(true);
    setRunError(null);
    setConfirmation(null);
    try {
      const created = await createRun();
      onRun(created);
      setConfirmation(`MRP er kjørt kl. ${clockTime(created.created_at)}.`);
    } catch (caught: unknown) {
      setRunError(errorText(caught));
    } finally {
      runningRef.current = false;
      setRunning(false);
    }
  }

  const clear = useCallback(() => {
    setRunError(null);
    setConfirmation(null);
  }, []);

  return { running, run, runError, confirmation, clear };
}

/**
 * Kjøringen på en side med `RunPanel` (vedtak 3 i tiltak 19): den nye kjøringen vises med en
 * gang, og antallet ikke-kjørte endringer hentes på nytt. Siden eier kjøringen, så `/plan` kan
 * låse tilbakestillingen mens den pågår uten å montere `RunPanel` på nytt. `/bom` har ingen
 * `RunPanel` og ingen siste kjøring, så den bruker `useRunFeedback` direkte.
 */
export function usePageRun(
  latest: LatestRun,
  pending: PendingChanges,
): RunFeedback {
  const { showRun } = latest;
  const { reload } = pending;
  return useRunFeedback((run) => {
    showRun(run);
    reload();
  });
}
