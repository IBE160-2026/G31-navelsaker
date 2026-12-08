import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Bom, fetchBom } from "../api/bom";
import { BomTree } from "../bom/BomTree";
import { EditPanel } from "../bom/EditPanel";
import { bomSummary, buildTree, findNode, usesOf } from "../bom/tree";
import { LoadError } from "../components/LoadError";
import { PageTitle } from "../components/PageTitle";
import { PendingLine } from "../mrp/PendingLine";
import { errorText } from "../mrp/proposals";
import { RunMessages } from "../mrp/RunPanel";
import { usePendingChanges } from "../mrp/usePendingChanges";
import { useRunFeedback } from "../mrp/useRunFeedback";
import "./BomPage.css";

/**
 * BOM-tre, `/bom` (FR-4, FR-18, UX-DR12, UX-DR13): produktstrukturen med LLC fra backend (AD-7),
 * og redigeringspanelet til høyre for noden som er åpnet med klikk eller Enter (story 4.5).
 * Etter en lagring hentes treet på nytt, og det gamle treet står mens svaret kommer (vedtak 6).
 * «Kjør MRP» finnes her bare i linjen om ikke-kjørte endringer (EXPERIENCE.md, UX-DR16), som
 * hentes på nytt etter hver lagring og kjøring (story 4.6).
 */
export function BomPage() {
  const [bom, setBom] = useState<Bom | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [open, setOpen] = useState<{ key: string; request: number } | null>(
    null,
  );
  const header = useRef<HTMLDivElement>(null);
  const [treeFocus, setTreeFocus] = useState<{ key: string } | null>(null);
  const pending = usePendingChanges();
  const { running, run, runError, confirmation } = useRunFeedback(
    pending.reload,
  );

  // Bare svaret på siste henting brukes, så et eldre tre ikke overskriver et nyere når to
  // lagringer eller «Prøv igjen» og en lagring henter samtidig (R4, vedtak 4 i tiltak 19).
  const generation = useRef(0);

  const load = useCallback(() => {
    const current = ++generation.current;
    setLoadError(null);
    fetchBom().then(
      (next) => {
        if (generation.current === current) setBom(next);
      },
      (caught: unknown) => {
        if (generation.current === current) setLoadError(errorText(caught));
      },
    );
  }, []);

  useEffect(() => {
    load();
    return () => {
      generation.current++;
    };
  }, [load]);

  const afterSave = useCallback(() => {
    pending.reload();
    load();
  }, [pending.reload, load]);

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
      <div className="page-header" ref={header}>
        <div>
          <PageTitle title="BOM-tre" />
          {bom && <p className="page-header__status">{bomSummary(bom)}</p>}
        </div>
      </div>
      <PendingLine
        count={pending.count}
        running={running}
        onRun={run}
        onFocusLost={() =>
          header.current?.querySelector<HTMLElement>("h1")?.focus()
        }
      />
      <RunMessages error={runError} confirmation={confirmation} />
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
                onSaved={afterSave}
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
