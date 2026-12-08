import { useId, useLayoutEffect, useRef } from "react";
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
  /**
   * Kalles når linjen forsvinner mens fokus er inne i den, så siden kan flytte fokus til et
   * element som finnes (R2, vedtak 5 i tiltak 19). Ellers ville fokus falt til `body`.
   */
  onFocusLost?: () => void;
};

/**
 * Linjen om ikke-kjørte endringer på `/bom` og `/plan` (UX-DR16, `pending-line` i DESIGN.md):
 * nøytral, uten farge, med en liten «Kjør MRP». Knappen beskrives av teksten i linjen, så den
 * kan skilles fra knappen øverst på `/plan`. Linjen leses ikke opp når den kommer, fordi
 * «✓ Lagret.» allerede sier fra om lagringen (vedtak 7).
 */
export function PendingLine({ count, ...rest }: PendingLineProps) {
  if (count === null || count < 1) return null;
  return <Line count={count} {...rest} />;
}

function Line({
  count,
  onFocusLost,
  ...button
}: Omit<PendingLineProps, "count"> & { count: number }) {
  const textId = useId();
  const ref = useRef<HTMLDivElement>(null);
  const onFocusLostRef = useRef(onFocusLost);
  onFocusLostRef.current = onFocusLost;

  // Oppryddingen kjører før React fjerner linjen fra DOM, så fokus kan fortsatt sjekkes.
  useLayoutEffect(() => {
    const line = ref.current;
    return () => {
      if (line?.contains(document.activeElement)) onFocusLostRef.current?.();
    };
  }, []);

  return (
    <div className="pending-line" ref={ref}>
      <p id={textId}>{pendingText(count)}</p>
      <RunMrpButton {...button} small describedBy={textId} />
    </div>
  );
}
