import { useId } from "react";
import { RunMrpButton, type RunMrpButtonProps } from "./RunMrpButton";
import "./PendingLine.css";

/** «1 endring» i entall og «N endringer» ellers. */
export function pendingText(count: number): string {
  const changes = count === 1 ? "1 endring" : `${count} endringer`;
  return `Du har ${changes} som ikke er tatt med i MRP ennå.`;
}

type PendingLineProps = RunMrpButtonProps & {
  /** Antallet fra `usePendingChanges`. Ingen linje ved 0 eller `null`. */
  count: number | null;
};

/**
 * Linjen om ikke-kjørte endringer på `/bom` og `/plan` (UX-DR16, `pending-line` i DESIGN.md):
 * nøytral, uten farge, med en liten «Kjør MRP». Knappen beskrives av teksten i linjen, så den
 * kan skilles fra knappen øverst på `/plan`. Linjen leses ikke opp når den kommer, fordi
 * «✓ Lagret.» allerede sier fra om lagringen (vedtak 7).
 */
export function PendingLine({ count, ...button }: PendingLineProps) {
  const textId = useId();
  if (count === null || count < 1) return null;
  return (
    <div className="pending-line">
      <p id={textId}>{pendingText(count)}</p>
      <RunMrpButton {...button} small describedBy={textId} />
    </div>
  );
}
