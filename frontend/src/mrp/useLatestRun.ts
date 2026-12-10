import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getLatestRun, type MrpRun } from "../api/mrp";
import { errorText } from "./proposals";

export type LatestRun = {
  /** `undefined` til `latest` har svart, så kjøringen eller `null` uten kjøring. */
  run: MrpRun | null | undefined;
  /** Feilteksten når `latest` feilet. Aldri satt ved 401, der `AuthProvider` tar over. */
  error: string | null;
  /** Henter siste kjøring på nytt (sidebesøk, «Prøv igjen», tilbakestilling). */
  reload: () => void;
  /**
   * Viser en kjøring siden selv har fått, som 201-svaret fra «Kjør MRP». Et `latest`-svar
   * som kommer etterpå, forkastes, så det ikke overskriver den nye kjøringen.
   */
  showRun: (run: MrpRun) => void;
};

/**
 * Siste kjøring fra `GET /api/mrp-runs/latest` (FR-9, FR-16). Eies av `RunProvider`, og
 * hentes når en side monteres (`useRunPage`), ikke når hooken monteres.
 */
export function useLatestRun(): LatestRun {
  const [run, setRun] = useState<MrpRun | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  // Hver henting og hver `showRun` får et nytt nummer. Bare svar på siste henting brukes.
  const generation = useRef(0);

  const reload = useCallback(() => {
    const current = ++generation.current;
    setError(null);
    getLatestRun().then(
      (latest) => {
        if (generation.current !== current) return;
        setRun(latest);
      },
      (caught: unknown) => {
        if (generation.current !== current) return;
        setError(errorText(caught));
      },
    );
  }, []);

  useEffect(() => {
    return () => {
      generation.current++;
    };
  }, []);

  const showRun = useCallback((next: MrpRun) => {
    generation.current++;
    setError(null);
    setRun(next);
  }, []);

  return useMemo(
    () => ({ run, error, reload, showRun }),
    [run, error, reload, showRun],
  );
}
