import { type ReactNode, useState } from "react";
import type { MrpRun } from "../api/mrp";
import { PageTitle } from "../components/PageTitle";
import { PendingLine } from "./PendingLine";
import { clockTime, formatRunTime } from "./proposals";
import { RunMrpButton, type RunMrpButtonProps } from "./RunMrpButton";
import type { LatestRun } from "./useLatestRun";
import type { PendingChanges } from "./usePendingChanges";
import "./RunPanel.css";

export const STALE_INPUT = "Inndata er endret etter siste kjøring.";

type RunFeedback = RunMrpButtonProps & {
  /** Feilen fra siste trykk på «Kjør MRP», eller `null`. */
  runError: string | null;
  /** «MRP er kjørt kl. HH:MM.» etter siste vellykkede kjøring, eller `null`. */
  confirmation: string | null;
};

/**
 * Bekreftelsen og feillinjen for «Kjør MRP» (FR-9, UX-DR8), felles for alle knappene på en
 * side: på `/plan` gir knappen øverst og den i linjen samme tilbakemelding (vedtak 3 i 4.6).
 * `onRun` får den nye kjøringen.
 */
export function useRunFeedback(onRun: (run: MrpRun) => void): RunFeedback {
  const [runError, setRunError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  return {
    runError,
    confirmation,
    onStart() {
      setRunError(null);
      setConfirmation(null);
    },
    onSuccess(run: MrpRun) {
      onRun(run);
      setConfirmation(`MRP er kjørt kl. ${clockTime(run.created_at)}.`);
    },
    onError(message: string | null) {
      setConfirmation(null);
      setRunError(message);
    },
  };
}

/** Feillinjen (`assertive`, med «Prøv igjen» når `onRetry` er gitt) og bekreftelsen (`polite`). */
export function RunMessages({
  error,
  onRetry,
  confirmation,
}: {
  error: string | null;
  onRetry?: () => void;
  confirmation: string | null;
}) {
  return (
    <>
      <div className="run-panel__live" aria-live="assertive">
        {error && (
          <div className="error-banner error-banner--with-action">
            <p>{error}</p>
            {onRetry && (
              <button
                className="button-secondary"
                type="button"
                onClick={onRetry}
              >
                Prøv igjen
              </button>
            )}
          </div>
        )}
      </div>

      <div className="run-panel__live" aria-live="polite">
        {confirmation && <p className="card">{confirmation}</p>}
      </div>
    </>
  );
}

type RunPanelProps = {
  /** Sidens H1. */
  title: string;
  /** Dokumenttittelen, se `PageTitle`. */
  documentTitle?: string;
  /** Siste kjøring fra `useLatestRun`, som siden selv eier. */
  latest: LatestRun;
  /** Antallet ikke-kjørte endringer fra `usePendingChanges`, som siden selv eier. */
  pending: PendingChanges;
  /**
   * `"line"` på `/plan`: linjen om ikke-kjørte endringer med en liten «Kjør MRP».
   * `"status"` på resultatsidene: statuslinjen «Inndata er endret etter siste kjøring.»
   * (UX-DR16, story 4.6).
   */
  notice: "line" | "status";
};

/**
 * Den felles toppen på sidene med «Kjør MRP» (FR-9, UX-DR6, UX-DR8, UX-DR16): H1 med siste
 * kjøring, knappen, linjen eller statuslinjen om ikke-kjørte endringer, feillinjen med
 * «Prøv igjen» og bekreftelsen «MRP er kjørt kl. HH:MM.».
 */
export function RunPanel({
  title,
  documentTitle,
  latest,
  pending,
  notice,
}: RunPanelProps) {
  const feedback = useRunFeedback((run) => {
    latest.showRun(run);
    pending.reload();
  });
  const { runError, confirmation, ...button } = feedback;

  const { run } = latest;
  const stale = notice === "status" && run && (pending.count ?? 0) > 0;

  return (
    <>
      <div className="page-header">
        <div>
          <PageTitle title={title} documentTitle={documentTitle} />
          {run && (
            <p className="page-header__status">
              Siste kjøring: {formatRunTime(run.created_at, new Date())}
            </p>
          )}
          {stale && <p className="page-header__status">{STALE_INPUT}</p>}
        </div>
        <RunMrpButton {...button} />
      </div>

      {notice === "line" && <PendingLine count={pending.count} {...button} />}

      <RunMessages
        error={runError ?? latest.error}
        onRetry={latest.error !== null ? latest.reload : undefined}
        confirmation={confirmation}
      />
    </>
  );
}

/**
 * Innholdet etter `RunPanel`: «Henter …» til `latest` har svart (ingenting hvis den feilet),
 * tom tilstand uten kjøring, og ellers `children` med kjøringen.
 */
export function RunContent({
  latest,
  children,
}: {
  latest: LatestRun;
  children: (run: MrpRun) => ReactNode;
}) {
  const { run } = latest;
  if (run === undefined) {
    return latest.error !== null ? null : <p className="muted">Henter …</p>;
  }
  if (run === null) {
    return (
      <div className="empty-state">
        <p>
          <strong>Ingen MRP-kjøring ennå.</strong> Trykk Kjør MRP for å beregne.
        </p>
      </div>
    );
  }
  return children(run);
}
