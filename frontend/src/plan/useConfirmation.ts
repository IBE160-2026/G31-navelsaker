import { useCallback, useEffect, useRef, useState } from "react";

/** Hvor lenge «✓ Lagret.» og «✓ Slettet.» står (UX-DR17). */
export const CONFIRMATION_MS = 5000;

/**
 * En grønn bekreftelse som forsvinner etter fem sekunder (UX-DR17). En ny bekreftelse starter
 * tiden på nytt.
 */
export function useConfirmation(): [string | null, (message: string) => void] {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const show = useCallback((next: string) => {
    clearTimeout(timer.current);
    setMessage(next);
    timer.current = setTimeout(() => setMessage(null), CONFIRMATION_MS);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return [message, show];
}
