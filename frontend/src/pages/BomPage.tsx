import { useCallback, useEffect, useState } from "react";
import { type Bom, fetchBom } from "../api/bom";
import { BomTree } from "../bom/BomTree";
import { bomSummary } from "../bom/tree";
import { LoadError } from "../components/LoadError";
import { PageTitle } from "../components/PageTitle";
import { errorText } from "../mrp/proposals";
import "./BomPage.css";

/**
 * BOM-tre, `/bom` (FR-4, UX-DR12, story 4.4): produktstrukturen med LLC fra backend (AD-7).
 * Ingen «Kjør MRP» her (EXPERIENCE.md). Redigeringspanelet kommer til høyre for treet i 4.5.
 */
export function BomPage() {
  const [bom, setBom] = useState<Bom | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoadError(null);
    fetchBom().then(setBom, (caught: unknown) =>
      setLoadError(errorText(caught)),
    );
  }, []);

  useEffect(load, [load]);

  return (
    <div className="page bom">
      <div className="page-header">
        <div>
          <PageTitle title="BOM-tre" />
          {bom && <p className="page-header__status">{bomSummary(bom)}</p>}
        </div>
      </div>
      {bom ? (
        <BomTree bom={bom} />
      ) : loadError === null ? (
        <p className="muted">Henter …</p>
      ) : (
        <LoadError message={loadError} onRetry={load} alert />
      )}
    </div>
  );
}
