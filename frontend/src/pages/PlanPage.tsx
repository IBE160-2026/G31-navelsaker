import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import {
  createMpsLine,
  createScheduledReceipt,
  deleteMpsLine,
  deleteScheduledReceipt,
  type Item,
  listItems,
  listMpsLines,
  listScheduledReceipts,
  type MpsLine,
  patchOnHand,
  replaceMpsLine,
  replaceScheduledReceipt,
  type ScheduledReceipt,
} from "../api/plan";
import { LoadError } from "../components/LoadError";
import { itemPath } from "../mrp/mrpTable";
import { errorText, weekLabel } from "../mrp/proposals";
import { RunPanel } from "../mrp/RunPanel";
import { useLatestRun } from "../mrp/useLatestRun";
import { usePendingChanges } from "../mrp/usePendingChanges";
import { usePageRun } from "../mrp/useRunFeedback";
import { type Cell, EditRow } from "../plan/EditRow";
import { intInput, saveErrors } from "../plan/fields";
import { ResetPanel } from "../plan/ResetPanel";
import { useConfirmation } from "../plan/useConfirmation";
import "./PlanPage.css";

const TITLE = "MPS og lager";
const NEW = "ny";
const SAVED = "✓ Lagret.";
const DELETED = "✓ Slettet.";

type Table = "mps" | "receipts" | "items";

/** Raden som redigeres eller skal bekrefte sletting. Bare én på hele siden (UX-DR14). */
type Active = { table: Table; key: string; mode: "edit" | "delete" } | null;

type PlanData = {
  items: Item[];
  mps: MpsLine[];
  receipts: ScheduledReceipt[];
};

const LOADERS: { [T in Table]: () => Promise<PlanData[T]> } = {
  items: listItems,
  mps: listMpsLines,
  receipts: listScheduledReceipts,
};

const TABLES: Table[] = ["items", "mps", "receipts"];

const rowId = (table: Table, key: string | number) => `plan-${table}-${key}`;
const addId = (table: Table) => `plan-${table}-add`;

/**
 * MPS og lager, `/plan` (FR-5, FR-6, FR-7, FR-8, UX-DR14, UX-DR15, UX-DR17): hovedplan, åpne
 * ordre og lagerbeholdning under hverandre, med radredigering mot API-et fra story 4.1.
 */
export function PlanPage() {
  const latest = useLatestRun();
  const pending = usePendingChanges();
  const feedback = usePageRun(latest, pending);
  const [data, setData] = useState<PlanData | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [active, setActive] = useState<Active>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [mpsConfirmation, confirmMps] = useConfirmation();
  const [receiptsConfirmation, confirmReceipts] = useConfirmation();
  const [itemsConfirmation, confirmItems] = useConfirmation();
  const confirm: Record<Table, (message: string) => void> = {
    mps: confirmMps,
    receipts: confirmReceipts,
    items: confirmItems,
  };

  // Ett nummer per tabell. Bare svar på siste henting av en tabell brukes, så `loadAll` fra
  // «Prøv igjen» ikke overskriver en tabell som `reload` har hentet etterpå (R4, vedtak 4 i
  // tiltak 19). `loadAll` tar hver tabell for seg: de som er hentet, vises, og en feil vises
  // bare for en tabell som ikke er hentet på nytt siden.
  const generation = useRef<Record<Table, number>>({
    items: 0,
    mps: 0,
    receipts: 0,
  });

  const loadAll = useCallback(() => {
    const started = { ...generation.current };
    for (const table of TABLES) started[table] = ++generation.current[table];
    setLoadError(null);
    Promise.allSettled(TABLES.map((table) => LOADERS[table]())).then(
      (results) => {
        const fresh: Partial<PlanData> = {};
        let failure: { reason: unknown } | null = null;
        for (const [index, table] of TABLES.entries()) {
          const result = results[index];
          if (generation.current[table] !== started[table]) continue;
          if (result.status === "fulfilled")
            Object.assign(fresh, { [table]: result.value });
          else failure ??= { reason: result.reason };
        }
        setData((existing) => {
          if (existing !== undefined) return { ...existing, ...fresh };
          // Første henting: tabellene vises bare når alle tre er hentet.
          return TABLES.every((table) => table in fresh)
            ? (fresh as PlanData)
            : undefined;
        });
        if (failure) setLoadError(errorText(failure.reason));
      },
    );
  }, []);

  useEffect(() => {
    loadAll();
    const counters = generation.current;
    return () => {
      for (const table of TABLES) counters[table]++;
    };
  }, [loadAll]);

  useEffect(() => {
    if (focusId === null) return;
    // Nullstilles også når elementet mangler (henting feilet), så fokus ikke hopper senere.
    document.getElementById(focusId)?.focus();
    setFocusId(null);
  });

  /** Henter én tabell på nytt etter lagring eller sletting. */
  async function reload(table: Table) {
    const started = ++generation.current[table];
    try {
      const rows = await LOADERS[table]();
      if (generation.current[table] !== started) return;
      setData((current) => current && { ...current, [table]: rows });
      setLoadError(null);
    } catch (caught: unknown) {
      if (generation.current[table] === started)
        setLoadError(errorText(caught));
    }
  }

  async function finish(table: Table, message: string, focus: string) {
    pending.reload();
    await reload(table);
    setActive(null);
    setDeleteError(null);
    confirm[table](message);
    setFocusId(focus);
  }

  function startEdit(table: Table, key: string) {
    setDeleteError(null);
    setActive({ table, key, mode: "edit" });
  }

  function cancelEdit() {
    if (!active) return;
    const { table, key } = active;
    setActive(null);
    setFocusId(key === NEW ? addId(table) : `${rowId(table, key)}-edit`);
  }

  function startDelete(table: Table, key: string) {
    setDeleteError(null);
    setActive({ table, key, mode: "delete" });
    setFocusId(`${rowId(table, key)}-no`);
  }

  function cancelDelete() {
    if (!active) return;
    const { table, key } = active;
    setActive(null);
    setDeleteError(null);
    setFocusId(`${rowId(table, key)}-delete`);
  }

  async function confirmDelete(table: Table, remove: () => Promise<void>) {
    try {
      await remove();
    } catch (caught: unknown) {
      setDeleteError(saveErrors(caught, []).row);
      return;
    }
    await finish(table, DELETED, addId(table));
  }

  /**
   * Etter tilbakestilling: tabellene og siste kjøring hentes på nytt (FR-3), og «MRP er kjørt
   * kl. …» fjernes (story 4.3). `RunPanel` monteres ikke på nytt, så vakten mot to kjøringer
   * står (vedtak 3 i tiltak 19).
   */
  function afterReset() {
    feedback.clear();
    latest.reload();
    pending.reload();
    loadAll();
  }

  if (data === undefined) {
    return (
      <div className="page plan">
        <RunPanel
          title={TITLE}
          latest={latest}
          pending={pending}
          feedback={feedback}
          notice="line"
        />
        {loadError === null ? (
          <p className="muted">Henter …</p>
        ) : (
          <LoadError
            message={loadError}
            onRetry={loadAll}
            className="plan__load-error"
          />
        )}
      </div>
    );
  }

  const itemName = new Map(data.items.map((item) => [item.id, item.name]));
  const vessel = data.items.find((item) => item.level_zero);
  const locked = active !== null;
  const isActive = (table: Table, key: string, mode: "edit" | "delete") =>
    active?.table === table && active.key === key && active.mode === mode;

  function itemLabel(id: string) {
    return (
      <>
        <strong>{id}</strong> {itemName.get(id) ?? ""}
      </>
    );
  }

  /** Varen som lenke til MRP-tabellen, i radene som vises (epic 4, UX). */
  function itemLink(id: string) {
    return <Link to={itemPath(id)}>{itemLabel(id)}</Link>;
  }

  function actions(
    table: Table,
    key: string,
    prompt: string | null,
    remove: (() => Promise<void>) | null,
  ) {
    const id = rowId(table, key);
    if (remove && isActive(table, key, "delete")) {
      return (
        <td className="plan__actions">
          <span>{prompt}</span>
          <button
            id={`${id}-yes`}
            className="button-text"
            type="button"
            onClick={() => void confirmDelete(table, remove)}
            onKeyDown={(event) => {
              if (event.key === "Escape") cancelDelete();
            }}
          >
            Ja
          </button>
          <span aria-hidden="true">/</span>
          <button
            id={`${id}-no`}
            className="button-text"
            type="button"
            onClick={cancelDelete}
            onKeyDown={(event) => {
              if (event.key === "Escape") cancelDelete();
            }}
          >
            Nei
          </button>
        </td>
      );
    }
    return (
      <td className="plan__actions">
        <button
          id={`${id}-edit`}
          className="button-text"
          type="button"
          disabled={locked}
          onClick={() => startEdit(table, key)}
        >
          Endre
        </button>
        {remove && (
          <>
            <span aria-hidden="true">·</span>
            <button
              id={`${id}-delete`}
              className="button-text"
              type="button"
              disabled={locked}
              onClick={() => startDelete(table, key)}
            >
              Slett
            </button>
          </>
        )}
      </td>
    );
  }

  function deleteErrorRow(table: Table, key: string, columns: number) {
    if (deleteError === null || !isActive(table, key, "delete")) return null;
    return (
      <tr key={`${key}-error`} className="plan__row-error">
        <td colSpan={columns}>
          <p className="error-banner" role="alert">
            {deleteError}
          </p>
        </td>
      </tr>
    );
  }

  function addButton(table: Table, text: string) {
    return (
      <button
        id={addId(table)}
        className="button-text plan__add"
        type="button"
        disabled={locked}
        onClick={() => startEdit(table, NEW)}
      >
        {text}
      </button>
    );
  }

  // Hovedplan (FR-5)

  const nextHullNo = Math.max(0, ...data.mps.map((line) => line.hull_no)) + 1;
  const addingMps = isActive("mps", NEW, "edit");

  function mpsRow(line: MpsLine) {
    const key = String(line.id);
    const name = `byggenr. ${line.hull_no}`;
    if (isActive("mps", key, "edit")) {
      return (
        <EditRow
          key={key}
          rowId={rowId("mps", key)}
          cells={[
            { kind: "text", content: `Byggenr. ${line.hull_no}` },
            { kind: "input", field: "week", label: `Leveringsuke for ${name}` },
            {
              kind: "input",
              field: "quantity",
              label: `Antall for ${name}`,
              className: "numeric",
            },
          ]}
          initial={{ week: String(line.week), quantity: String(line.quantity) }}
          onSave={async (values) => {
            await replaceMpsLine(line.id, {
              item: line.item,
              hull_no: line.hull_no,
              week: intInput(values.week),
              quantity: intInput(values.quantity),
            });
            await finish("mps", SAVED, `${rowId("mps", key)}-edit`);
          }}
          onCancel={cancelEdit}
        />
      );
    }
    return [
      <tr key={key}>
        <td>Byggenr. {line.hull_no}</td>
        <td>{weekLabel(line.week)}</td>
        <td className="numeric">{line.quantity}</td>
        {actions("mps", key, `Slette ${name}?`, () => deleteMpsLine(line.id))}
      </tr>,
      deleteErrorRow("mps", key, 4),
    ];
  }

  const newMpsRow = addingMps && (
    <EditRow
      key={NEW}
      rowId={rowId("mps", NEW)}
      cells={[
        { kind: "input", field: "hull_no", label: "Byggenummer for ny linje" },
        { kind: "input", field: "week", label: "Leveringsuke for ny linje" },
        {
          kind: "input",
          field: "quantity",
          label: "Antall for ny linje",
          className: "numeric",
        },
      ]}
      initial={{ hull_no: String(nextHullNo), week: "", quantity: "1" }}
      onSave={async (values) => {
        const created = await createMpsLine({
          item: vessel?.id ?? "",
          hull_no: intInput(values.hull_no),
          week: intInput(values.week),
          quantity: intInput(values.quantity),
        });
        await finish("mps", SAVED, `${rowId("mps", created.id)}-edit`);
      }}
      onCancel={cancelEdit}
    />
  );

  // Åpne ordre (FR-7)

  const addingReceipt = isActive("receipts", NEW, "edit");

  function receiptRow(receipt: ScheduledReceipt) {
    const key = String(receipt.id);
    if (isActive("receipts", key, "edit")) {
      return (
        <EditRow
          key={key}
          rowId={rowId("receipts", key)}
          cells={[
            { kind: "text", content: itemLabel(receipt.item) },
            {
              kind: "input",
              field: "week",
              label: `Mottak for ${receipt.item}`,
            },
            {
              kind: "input",
              field: "quantity",
              label: `Antall for ${receipt.item}`,
              className: "numeric",
            },
          ]}
          initial={{
            week: String(receipt.week),
            quantity: String(receipt.quantity),
          }}
          onSave={async (values) => {
            // PUT erstatter hele raden, så notatet sendes med (AD-7, vedtak 2).
            await replaceScheduledReceipt(receipt.id, {
              item: receipt.item,
              week: intInput(values.week),
              quantity: intInput(values.quantity),
              note: receipt.note,
            });
            await finish("receipts", SAVED, `${rowId("receipts", key)}-edit`);
          }}
          onCancel={cancelEdit}
        />
      );
    }
    const prompt = `Slette åpen ordre for ${receipt.item} i ${weekLabel(receipt.week)}?`;
    return [
      <tr key={key}>
        <td>{itemLink(receipt.item)}</td>
        <td>{weekLabel(receipt.week)}</td>
        <td className="numeric">{receipt.quantity}</td>
        {actions("receipts", key, prompt, () =>
          deleteScheduledReceipt(receipt.id),
        )}
      </tr>,
      deleteErrorRow("receipts", key, 4),
    ];
  }

  const itemCells: Cell[] = [
    {
      kind: "select",
      field: "item",
      label: "Vare for ny åpen ordre",
      options: data.items.map((item) => ({
        value: item.id,
        label: `${item.id} ${item.name}`,
      })),
    },
    { kind: "input", field: "week", label: "Mottak for ny åpen ordre" },
    {
      kind: "input",
      field: "quantity",
      label: "Antall for ny åpen ordre",
      className: "numeric",
    },
  ];

  const newReceiptRow = addingReceipt && (
    <EditRow
      key={NEW}
      rowId={rowId("receipts", NEW)}
      cells={itemCells}
      initial={{ item: data.items[0]?.id ?? "", week: "", quantity: "" }}
      onSave={async (values) => {
        const created = await createScheduledReceipt({
          item: values.item,
          week: intInput(values.week),
          quantity: intInput(values.quantity),
          note: "",
        });
        await finish(
          "receipts",
          SAVED,
          `${rowId("receipts", created.id)}-edit`,
        );
      }}
      onCancel={cancelEdit}
    />
  );

  // Lagerbeholdning (FR-6)

  function itemRow(item: Item) {
    const key = item.id;
    if (isActive("items", key, "edit")) {
      return (
        <EditRow
          key={key}
          rowId={rowId("items", key)}
          cells={[
            { kind: "text", content: itemLabel(item.id) },
            {
              kind: "input",
              field: "on_hand",
              label: `Beholdning for ${item.id}`,
              className: "numeric",
            },
          ]}
          initial={{ on_hand: String(item.on_hand) }}
          onSave={async (values) => {
            await patchOnHand(item.id, intInput(values.on_hand));
            await finish("items", SAVED, `${rowId("items", key)}-edit`);
          }}
          onCancel={cancelEdit}
        />
      );
    }
    return (
      <tr key={key}>
        <td>{itemLink(item.id)}</td>
        <td className="numeric">{item.on_hand}</td>
        {actions("items", key, null, null)}
      </tr>
    );
  }

  return (
    <div className="page plan">
      <RunPanel
        title={TITLE}
        latest={latest}
        pending={pending}
        feedback={feedback}
        notice="line"
      />
      {loadError !== null && (
        <LoadError
          message={loadError}
          onRetry={loadAll}
          className="plan__load-error"
        />
      )}

      <section className="plan__section" aria-labelledby="plan-mps-heading">
        <h2 id="plan-mps-heading" className="section-title">
          Hovedplan (MPS)
          {vessel && (
            <span className="muted">
              {" "}
              · {vessel.id} {vessel.name}
            </span>
          )}
        </h2>
        {data.mps.length === 0 && !addingMps ? (
          <div className="empty-state">
            <p>Ingen byggenummer i planen. MRP gir da ingen behov.</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Byggenummer</th>
                <th scope="col">Leveringsuke</th>
                <th scope="col" className="numeric">
                  Antall
                </th>
                <th scope="col">
                  <span className="visually-hidden">Handlinger</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.mps.map(mpsRow)}
              {newMpsRow}
            </tbody>
          </table>
        )}
        {addButton("mps", "+ Legg til byggenummer")}
        <Confirmation message={mpsConfirmation} />
      </section>

      <section
        className="plan__section"
        aria-labelledby="plan-receipts-heading"
      >
        <h2 id="plan-receipts-heading" className="section-title">
          Åpne ordre
        </h2>
        {data.receipts.length === 0 && !addingReceipt ? (
          <div className="empty-state">
            <p>Ingen åpne ordre.</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Vare</th>
                <th scope="col">Mottak</th>
                <th scope="col" className="numeric">
                  Antall
                </th>
                <th scope="col">
                  <span className="visually-hidden">Handlinger</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.receipts.map(receiptRow)}
              {newReceiptRow}
            </tbody>
          </table>
        )}
        {addButton("receipts", "+ Legg til åpen ordre")}
        <Confirmation message={receiptsConfirmation} />
      </section>

      <section className="plan__section" aria-labelledby="plan-items-heading">
        <h2 id="plan-items-heading" className="section-title">
          Lagerbeholdning <span className="muted">· ved start av uke 1</span>
        </h2>
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Vare</th>
              <th scope="col" className="numeric">
                Beholdning
              </th>
              <th scope="col">
                <span className="visually-hidden">Handlinger</span>
              </th>
            </tr>
          </thead>
          <tbody>{data.items.map(itemRow)}</tbody>
        </table>
        <Confirmation message={itemsConfirmation} />
      </section>

      <ResetPanel disabled={locked || feedback.running} onReset={afterReset} />
    </div>
  );
}

/** Grønn «✓ Lagret.» eller «✓ Slettet.» i seksjonen som ble endret (UX-DR17). */
function Confirmation({ message }: { message: string | null }) {
  return (
    <div className="plan__live" aria-live="polite">
      {message && <p className="plan__confirmation">{message}</p>}
    </div>
  );
}
