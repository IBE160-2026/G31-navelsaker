/**
 * Feillinja når en side ikke fikk hentet dataene sine, med «Prøv igjen» (`/plan`, `/bom`).
 * Med `alert` leses meldingen opp med en gang (`role="alert"`), for en side der feilen er det
 * eneste innholdet.
 */
export function LoadError({
  message,
  onRetry,
  className,
  alert = false,
}: {
  message: string;
  onRetry: () => void;
  className?: string;
  alert?: boolean;
}) {
  return (
    <div
      className={`error-banner error-banner--with-action${className ? ` ${className}` : ""}`}
      role={alert ? "alert" : undefined}
    >
      <p>{message}</p>
      <button className="button-secondary" type="button" onClick={onRetry}>
        Prøv igjen
      </button>
    </div>
  );
}
