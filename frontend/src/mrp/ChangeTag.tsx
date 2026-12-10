/**
 * En endring fra forrige kjøring (UX-DR19): «ny», «borte», «Endret …» eller en retning.
 * `tone` `null` er nøytral: tekstfarge og tynn kant, uten fyll.
 */
export type ChangeLabel = {
  text: string;
  tone: "danger" | "success" | null;
  /** «▲» eller «▼» foran teksten. Skjult for skjermleser, som leser bare teksten. */
  arrow?: "▲" | "▼";
};

/** Merkelappen for en endring, brukt på meldingskortene og i forslagstabellen. */
export function ChangeTag({ change }: { change: ChangeLabel }) {
  const tone = change.tone ? `tag--${change.tone}` : "tag--change";
  return (
    <span className={`tag ${tone}`}>
      {change.arrow && <span aria-hidden="true">{change.arrow} </span>}
      {change.text}
    </span>
  );
}
