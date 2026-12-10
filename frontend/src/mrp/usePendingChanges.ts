import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getPendingChanges } from "../api/pendingChanges";

export type PendingChanges = {
  /**
   * Antall ikke-kjørte endringer, eller `null` til svaret kommer og når hentingen feilet.
   * Ved feil vises verken linjen eller statuslinjen, og ingen feilmelding (vedtak 5).
   */
  count: number | null;
  /** Henter antallet på nytt, etter en lagring, sletting, tilbakestilling eller kjøring. */
  reload: () => void;
  /**
   * Etter en vellykket kjøring: antallet settes til 0 med en gang og hentes så på nytt, så
   * linjen om endrede inndata ikke blinker ved siden av den nye kjøringen (tiltak 21). Et
   * eldre svar forkastes.
   */
  settle: () => void;
};

/**
 * Antallet fra `GET /api/pending-changes` (AD-6, UX-DR16, story 4.6). Eies av `RunProvider`,
 * og hentes når en side monteres (`useRunPage`), ikke når hooken monteres.
 */
export function usePendingChanges(): PendingChanges {
  const [count, setCount] = useState<number | null>(null);
  // Bare svaret på siste henting brukes, så et eldre svar ikke overskriver et nyere.
  const generation = useRef(0);

  const reload = useCallback(() => {
    const current = ++generation.current;
    getPendingChanges().then(
      (next) => {
        if (generation.current === current) setCount(next);
      },
      () => {
        // 401 håndteres av `AuthProvider` gjennom `apiFetch`.
        if (generation.current === current) setCount(null);
      },
    );
  }, []);

  const settle = useCallback(() => {
    setCount(0);
    reload();
  }, [reload]);

  useEffect(() => {
    return () => {
      generation.current++;
    };
  }, []);

  return useMemo(() => ({ count, reload, settle }), [count, reload, settle]);
}
