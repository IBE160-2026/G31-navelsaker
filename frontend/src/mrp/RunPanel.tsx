import { type ReactNode, useState } from "react";
import type { MrpRun } from "../api/mrp";
import { PageTitle } from "../components/PageTitle";
import { clockTime, formatRunTime } from "./proposals";
import { RunMrpButton } from "./RunMrpButton";
import type { LatestRun } from "./useLatestRun";
import "./RunPanel.css";

type RunPanelProps = {
  /** Sidens H1. */
  title: string;
  /** Dokumenttittelen, se `PageTitle`. */
  documentTitle?: string;
  /** Siste kjøring fra `useLatestRun`, som siden selv eier. */
  latest: LatestRun;
};

/**
 * Den felles toppen på sidene med «Kjør MRP» (FR-9, UX-DR6, UX-DR8): H1 med siste kjøring,
 * knappen, feillinjen med «Prøv igjen» og bekreftelsen «MRP er kjørt kl. HH:MM.».
 */
export function RunPanel({ title, documentTitle, latest }: RunPanelProps) {
  const [runError, setRunError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  function handleStart() {
    setRunError(null);
    setConfirmation(null);
  }

  function handleSuccess(run: MrpRun) {
    latest.showRun(run);
    setConfirmation(`MRP er kjørt kl. ${clockTime(run.created_at)}.`);
  }

  function handleError(message: string | null) {
    setConfirmation(null);
    setRunError(message);
  }

  const { run } = latest;
  const showRetry = latest.error !== null;
  const error = runError ?? latest.error;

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
        </div>
        <RunMrpButton
          onStart={handleStart}
          onSuccess={handleSuccess}
          onError={handleError}
        />
      </div>

      <div className="run-panel__live" aria-live="assertive">
        {error && (
          <div className="error-banner error-banner--with-action">
            <p>{error}</p>
            {showRetry && (
              <button
                className="button-secondary"
                type="button"
                onClick={latest.reload}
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
