import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useLocation, useNavigationType } from "react-router";
import type { MrpRun } from "../api/mrp";
import { type LatestRun, useLatestRun } from "./useLatestRun";
import { type PendingChanges, usePendingChanges } from "./usePendingChanges";
import { type RunFeedback, useRunFeedback } from "./useRunFeedback";

export type RunState = {
  latest: LatestRun;
  pending: PendingChanges;
  feedback: RunFeedback;
};

const RunContext = createContext<RunState | null>(null);

/**
 * Kjørestatusen over rutene (tiltak 16): siste kjøring, antallet ikke-kjørte endringer og
 * kjøringen fra «Kjør MRP» med vakten, «Kjører …», feillinjen og bekreftelsen. Ligger i
 * `AppLayout`, så en kjøring som er startet på én side, fortsetter når brukeren går til en
 * annen, og svaret vises der.
 *
 * Når kjøringen lykkes, vises den nye kjøringen med en gang, og antallet settes til 0 før det
 * hentes på nytt, så statuslinjen ikke blinker (tiltak 21).
 *
 * Bekreftelsen og feillinjen fjernes ved hver ny adresse, også en annen vare på `/mrp`, men
 * ikke ved videresendingen fra `/mrp` til første vare (vedtak 1).
 */
export function RunProvider({ children }: { children: ReactNode }) {
  const latest = useLatestRun();
  const pending = usePendingChanges();
  const { showRun } = latest;
  const { settle } = pending;
  const onRun = useCallback(
    (run: MrpRun) => {
      showRun(run);
      settle();
    },
    [showRun, settle],
  );
  const feedback = useRunFeedback(onRun);
  const { clear } = feedback;

  const location = useLocation();
  const navigationType = useNavigationType();
  const previous = useRef({ key: location.key, pathname: location.pathname });
  useEffect(() => {
    const from = previous.current;
    if (from.key === location.key) return;
    previous.current = { key: location.key, pathname: location.pathname };
    const redirectFromMrp =
      from.pathname === "/mrp" && navigationType === "REPLACE";
    if (!redirectFromMrp) clear();
  }, [location.key, location.pathname, navigationType, clear]);

  const value = useMemo(
    () => ({ latest, pending, feedback }),
    [latest, pending, feedback],
  );
  return <RunContext.Provider value={value}>{children}</RunContext.Provider>;
}

/** Kjørestatusen fra `RunProvider`. Kaster utenfor provideren. */
export function useRun(): RunState {
  const state = useContext(RunContext);
  if (!state) throw new Error("useRun må brukes inne i RunProvider");
  return state;
}

/**
 * Kjørestatusen for en side. Når siden monteres, hentes siste kjøring og antallet ikke-kjørte
 * endringer på nytt (tiltak 16). `/` viser ikke antallet, og `/bom` viser ikke siste kjøring,
 * så de henter bare det de viser. Et varebytte på `/mrp` monterer ikke siden på nytt og henter
 * ingenting.
 */
export function useRunPage({
  latest: fetchLatest = true,
  pending: fetchPending = true,
}: {
  latest?: boolean;
  pending?: boolean;
} = {}): RunState {
  const state = useRun();
  const reloadLatest = state.latest.reload;
  const reloadPending = state.pending.reload;
  // Bare ved montering: valgene og `reload` endres ikke.
  const mounted = useRef({ fetchLatest, fetchPending });
  useEffect(() => {
    if (mounted.current.fetchLatest) reloadLatest();
    if (mounted.current.fetchPending) reloadPending();
  }, [reloadLatest, reloadPending]);
  return state;
}
