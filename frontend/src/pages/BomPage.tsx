import { useCallback, useEffect, useMemo, useState } from "react";
import { type Bom, fetchBom } from "../api/bom";
import { BomTree } from "../bom/BomTree";
import { EditPanel } from "../bom/EditPanel";
import { bomSummary, buildTree, findNode, usesOf } from "../bom/tree";
import { LoadError } from "../components/LoadError";
import { PageTitle } from "../components/PageTitle";
import { errorText } from "../mrp/proposals";
import "./BomPage.css";

/**
 * BOM-tre, `/bom` (FR-4, FR-18, UX-DR12, UX-DR13): produktstrukturen med LLC fra backend (AD-7),
 * og redigeringspanelet til høyre for noden som er åpnet med klikk eller Enter (story 4.5).
 * Etter en lagring hentes treet på nytt, og det gamle treet står mens svaret kommer (vedtak 6).
 * Ingen «Kjør MRP» her (EXPERIENCE.md).
 */
export function BomPage() {
  const [bom, setBom] = useState<Bom | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [open, setOpen] = useState<{ key: string; request: number } | null>(
    null,
  );
  const [treeFocus, setTreeFocus] = useState<{ key: string } | null>(null);

  const load = useCallback(() => {
    setLoadError(null);
    fetchBom().then(setBom, (caught: unknown) =>
      setLoadError(errorText(caught)),
    );
  }, []);

  useEffect(load, [load]);

  const roots = useMemo(() => (bom ? buildTree(bom) : []), [bom]);
  const found = open ? findNode(roots, open.key) : undefined;

  const openNode = useCallback((key: string) => {
    setOpen((previous) => ({ key, request: (previous?.request ?? 0) + 1 }));
  }, []);

  function closePanel() {
    if (open) setTreeFocus({ key: open.key });
    setOpen(null);
  }

  return (
    <div className="page bom">
      <div className="page-header">
        <div>
          <PageTitle title="BOM-tre" />
          {bom && <p className="page-header__status">{bomSummary(bom)}</p>}
        </div>
      </div>
      {bom ? (
        <>
          {loadError !== null && (
            <LoadError message={loadError} onRetry={load} alert />
          )}
          <div className="bom__layout">
            <BomTree bom={bom} onOpen={openNode} focusRequest={treeFocus} />
            {open && found && (
              <EditPanel
                key={open.key}
                node={found.node}
                parent={found.parent}
                uses={usesOf(bom, found.node.item.id)}
                openRequest={open.request}
                onSaved={load}
                onClose={closePanel}
              />
            )}
          </div>
        </>
      ) : loadError === null ? (
        <p className="muted">Henter …</p>
      ) : (
        <LoadError message={loadError} onRetry={load} alert />
      )}
    </div>
  );
}
