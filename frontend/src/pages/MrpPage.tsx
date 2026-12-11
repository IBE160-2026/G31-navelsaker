import { useState } from "react";
import { Navigate, useParams } from "react-router";
import type { MrpRun } from "../api/mrp";
import { KEEP_FOCUS } from "../components/navigation";
import { ItemList } from "../mrp/ItemList";
import { MrpItemTable } from "../mrp/MrpItemTable";
import { itemChangedCells, itemGroups, itemPath } from "../mrp/mrpTable";
import { RunContent, RunPanel } from "../mrp/RunPanel";
import { useRunPage } from "../mrp/RunProvider";
import "./MrpPage.css";

const TITLE = "MRP-tabell";

/** Varen fra adressen hvis den finnes i kjøringen. */
function findItem(run: MrpRun | null | undefined, id: string | undefined) {
  const items = run?.result.items;
  if (!items || id === undefined || !Object.hasOwn(items, id)) return undefined;
  return items[id];
}

/**
 * MRP-tabell, ruten `/mrp/:vare?` (FR-15, UX-DR9, UX-DR10): varelista til venstre og tabellen
 * for valgt vare til høyre, fra siste kjøring. `/mrp` sender videre til første vare.
 * Varenummeret leses med `useParams`, som allerede har dekodet det. Avkrysningsboksen «Vis
 * verdier fra forrige kjøring» eies her, over `RunContent` og utenfor `key={vare}`, så den
 * står ved varebytte og gjennom en ny kjøring, og nullstilles når siden forlates (vedtak 2 i
 * story 5.3). Én rute for `/mrp` og `/mrp/:vare` gjør at et klikk på «MRP-tabell» i menyen
 * fra en vare ikke monterer siden på nytt: boksen står, og ingenting hentes på nytt
 * (vedtak 6 i story 6.1).
 */
export function MrpPage() {
  const { vare } = useParams();
  const { latest, pending, feedback } = useRunPage();
  const [showPrevious, setShowPrevious] = useState(false);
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
                  <MrpItemTable
                    key={vare}
                    id={vare}
                    item={item}
                    createdAt={run.created_at}
                    changedCells={itemChangedCells(run.changes.cells, vare)}
                    showPrevious={showPrevious}
                    onShowPreviousChange={setShowPrevious}
                  />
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
