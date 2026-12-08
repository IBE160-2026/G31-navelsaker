import { Navigate, useParams } from "react-router";
import type { MrpRun } from "../api/mrp";
import { KEEP_FOCUS } from "../components/navigation";
import { ItemList } from "../mrp/ItemList";
import { MrpItemTable } from "../mrp/MrpItemTable";
import { itemGroups, itemPath } from "../mrp/mrpTable";
import { RunContent, RunPanel } from "../mrp/RunPanel";
import { useLatestRun } from "../mrp/useLatestRun";
import { usePendingChanges } from "../mrp/usePendingChanges";
import { usePageRun } from "../mrp/useRunFeedback";
import "./MrpPage.css";

const TITLE = "MRP-tabell";

/** Varen fra adressen hvis den finnes i kjøringen. */
function findItem(run: MrpRun | null | undefined, id: string | undefined) {
  const items = run?.result.items;
  if (!items || id === undefined || !Object.hasOwn(items, id)) return undefined;
  return items[id];
}

/**
 * MRP-tabell, `/mrp` og `/mrp/:vare` (FR-15, UX-DR9, UX-DR10): varelista til venstre og
 * tabellen for valgt vare til høyre, fra siste kjøring. `/mrp` sender videre til første vare.
 * Varenummeret leses med `useParams`, som allerede har dekodet det.
 */
export function MrpPage() {
  const { vare } = useParams();
  const latest = useLatestRun();
  const pending = usePendingChanges();
  const feedback = usePageRun(latest, pending);
  const item = findItem(latest.run, vare);
  const documentTitle = item
    ? `${TITLE}: ${vare} – Red Ball Express`
    : undefined;

  return (
    <div className="page mrp">
      <RunPanel
        title={TITLE}
        documentTitle={documentTitle}
        latest={latest}
        pending={pending}
        feedback={feedback}
        notice="status"
      />
      <RunContent latest={latest}>
        {(run) => {
          const groups = itemGroups(run.result);
          if (vare === undefined) {
            const first = groups[0]?.items[0]?.id;
            return first === undefined ? null : (
              <Navigate to={itemPath(first)} replace state={KEEP_FOCUS} />
            );
          }
          return (
            <div className="mrp__split">
              <ItemList groups={groups} selected={item ? vare : undefined} />
              <div className="mrp__content">
                {item ? (
                  <MrpItemTable key={vare} id={vare} item={item} />
                ) : (
                  <div className="empty-state">
                    <p>Fant ikke varen {vare}.</p>
                  </div>
                )}
              </div>
            </div>
          );
        }}
      </RunContent>
    </div>
  );
}
