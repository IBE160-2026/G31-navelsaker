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
 * nøytral, uten farge, med en liten «Kjør MRP» som oppfører seg som knappen øverst.
 */
export function PendingLine({ count, ...button }: PendingLineProps) {
  if (count === null || count < 1) return null;
  return (
    <div className="pending-line">
      <p>{pendingText(count)}</p>
      <RunMrpButton {...button} small />
    </div>
  );
}
