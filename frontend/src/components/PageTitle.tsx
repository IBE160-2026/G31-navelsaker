import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router";
import { isInAppNavigation, keepsFocus } from "./navigation";

type PageTitleProps = {
  /** Sidens H1. */
  title: string;
  /** Dokumenttittelen. Standard er «{title} – Red Ball Express». */
  documentTitle?: string;
  className?: string;
};

/**
 * Sidens H1 (UX-DR21): setter dokumenttittelen og tar fokus ved hvert sidebytte i appen,
 * men ikke ved første lasting av dokumentet, og ikke når `location.state` er `KEEP_FOCUS`
 * (valg innenfor samme side). Tilbake/Fram (`POP`) er alltid et sidebytte, så der gjelder
 * ikke flagget.
 */
export function PageTitle({ title, documentTitle, className }: PageTitleProps) {
  const ref = useRef<HTMLHeadingElement>(null);
  const { key, state } = useLocation();
  const navigationType = useNavigationType();
  const keepFocus = keepsFocus(state) && navigationType !== "POP";
  const fullTitle = documentTitle ?? `${title} – Red Ball Express`;

  useEffect(() => {
    document.title = fullTitle;
  }, [fullTitle]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: skal bare kjøre ved nytt sidebytte (`key`).
  useEffect(() => {
    // Kalles alltid, så første sidebytte blir registrert også når fokus blir stående.
    if (isInAppNavigation(key) && !keepFocus) {
      ref.current?.focus();
    }
  }, [key]);

  return (
    <h1 ref={ref} className={className} tabIndex={-1}>
      {title}
    </h1>
  );
}
