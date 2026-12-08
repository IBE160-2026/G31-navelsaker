import type { MouseEvent, Ref } from "react";

export type RunMrpButtonProps = {
  /** Kjøringen pågår, fra `useRunFeedback`. */
  running: boolean;
  /** Starter kjøringen, fra `useRunFeedback`. */
  onRun: () => void;
};

type Props = RunMrpButtonProps & {
  /** Den lille varianten i linjen om ikke-kjørte endringer (UX-DR16). */
  small?: boolean;
  /** Id-en til teksten som skiller knappen fra en annen «Kjør MRP» på siden. */
  describedBy?: string;
  ref?: Ref<HTMLButtonElement>;
};

/**
 * Primærknappen «Kjør MRP» (FR-9, UX-DR8). Kjøringen og vakten ligger i `useRunFeedback`, så
 * flere knapper på samme side deler dem.
 *
 * Mens kjøringen pågår, er knappen låst med `aria-disabled` og vakten, ikke med `disabled`,
 * så fokus blir stående på den og to raske trykk gir ett kall.
 */
export function RunMrpButton({
  running,
  onRun,
  small = false,
  describedBy,
  ref,
}: Props) {
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    onRun();
  }

  return (
    <button
      ref={ref}
      className={
        small ? "button-primary button-primary--small" : "button-primary"
      }
      type="button"
      aria-disabled={running}
      aria-describedby={describedBy}
      onClick={handleClick}
    >
      {running ? "Kjører …" : "Kjør MRP"}
    </button>
  );
}
