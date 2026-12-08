import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router";
import {
  type BomLineBody,
  type BomLineEdit,
  patchBomLine,
  patchItemData,
} from "../api/bom";
import type { Item } from "../api/plan";
import { itemPath } from "../mrp/mrpTable";
import { intInput, saveErrors } from "../plan/fields";
import { useConfirmation } from "../plan/useConfirmation";
import type { TreeNode } from "./tree";

type EditPanelProps = {
  node: TreeNode;
  /** Forelderen noden ble valgt under, `undefined` for rotnoden. */
  parent: TreeNode | undefined;
  /** Antall BOM-linjer varen er barn i. Teksten om stedene vises når den er minst 2. */
  uses: number;
  /** Øker for hver gang noden åpnes med klikk eller Enter, så fokus går til første felt. */
  openRequest: number;
  /** Kalles etter en vellykket lagring, så siden kan hente treet på nytt. */
  onSaved: () => void;
  onClose: () => void;
};

type Values = {
  qty_per: string;
  lead_time_weeks: string;
  lot_rule: string;
  lot_quantity: string;
};

const SAVED = "✓ Lagret.";
export const NO_CHANGES = "Ingen endringer å lagre.";

function initialValues(node: TreeNode): Values {
  return {
    qty_per: node.qtyPer === undefined ? "" : String(node.qtyPer),
    lead_time_weeks: String(node.item.lead_time_weeks),
    lot_rule: node.item.lot_rule === "FOQ" ? "FOQ" : "L4L",
    lot_quantity:
      node.item.lot_quantity === null ? "" : String(node.item.lot_quantity),
  };
}

/** Verdiene backend lagret, fra svaret på `PATCH` (vedtak 6). Rotnoden har ingen mengde per. */
function savedValues(saved: BomLineEdit | Item, previous: Values): Values {
  const item = "line" in saved ? saved.item : saved;
  return {
    qty_per: "line" in saved ? String(saved.line.qty_per) : previous.qty_per,
    lead_time_weeks: String(item.lead_time_weeks),
    lot_rule: item.lot_rule === "FOQ" ? "FOQ" : "L4L",
    lot_quantity: item.lot_quantity === null ? "" : String(item.lot_quantity),
  };
}

/**
 * Redigeringspanelet i BOM-treet (FR-18, UX-DR13, UX-DR15, story 4.5). «Denne BOM-linjen» har
 * mengde per på linjen fra forelderen, og «Varedata» har ledetid, partiregel og kvantum, som
 * gjelder varen overalt. Rotnoden har ingen linje og viser bare varedataene (vedtak 8).
 *
 * «Lagre» sender i ett kall bare feltene som er endret siden panelet åpnet eller siste lagring
 * (vedtak 1 i tiltak 19), så et panel som er åpnet fra et gammelt tre, ikke skriver gamle
 * varedata tilbake. Uten endringer sendes ikke noe kall, og «Ingen endringer å lagre.» står i
 * grått (vedtak 2 i tiltak 19). Etter lagring blir panelet stående med «✓ Lagret.», og fokus
 * går til «Lagre» (vedtak 6). En feil med `loc` på et felt står under feltet, og fokus
 * går til første felt med feil. Andre feil står i en feillinje. Verdiene beholdes. Esc og
 * «Avbryt» lukker uten kall. Siden gir panelet `key` etter noden, så ulagrede endringer
 * forkastes når en annen node åpnes (vedtak 7).
 */
export function EditPanel({
  node,
  parent,
  uses,
  openRequest,
  onSaved,
  onClose,
}: EditPanelProps) {
  const item = node.item;
  const [values, setValues] = useState<Values>(() => initialValues(node));
  // Verdiene ved åpning, eller det backend svarte ved siste lagring. Bare avvik fra dem sendes.
  const [baseline, setBaseline] = useState<Values>(values);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [panelError, setPanelError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [focusRequest, setFocusRequest] = useState<{ id: string } | null>(null);
  const [confirmation, confirm] = useConfirmation();
  const savingRef = useRef(false);
  const mounted = useRef(true);
  const prefix = useId();

  const fields = [
    ...(parent ? ["qty_per"] : []),
    "lead_time_weeks",
    "lot_rule",
    ...(values.lot_rule === "FOQ" ? ["lot_quantity"] : []),
  ];
  const firstField = fields[0];
  const fieldId = (field: string) => `${prefix}-${field}`;
  const errorId = (field: string) => `${prefix}-${field}-error`;
  const panelErrorId = `${prefix}-error`;
  const headingId = `${prefix}-heading`;
  const saveId = `${prefix}-save`;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Fokus til første felt hver gang noden åpnes (`openRequest` øker også når samme node åpnes).
  // biome-ignore lint/correctness/useExhaustiveDependencies: `openRequest` er utløseren.
  useEffect(() => {
    document.getElementById(fieldId(firstField))?.focus();
  }, [openRequest]);

  useEffect(() => {
    if (focusRequest) document.getElementById(focusRequest.id)?.focus();
  }, [focusRequest]);

  /**
   * Feltene som er endret. Regel og kvantum sendes sammen, fordi backend krever regelen når
   * kvantumet sendes. `lot_quantity` er `null` ved L4L og ved FOQ med tomt felt, så backend
   * gir meldingen.
   */
  function changes(): Partial<BomLineBody> {
    const body: Partial<BomLineBody> = {};
    if (parent && values.qty_per !== baseline.qty_per)
      body.qty_per = intInput(values.qty_per);
    if (values.lead_time_weeks !== baseline.lead_time_weeks)
      body.lead_time_weeks = intInput(values.lead_time_weeks);
    const foq = values.lot_rule === "FOQ";
    if (
      values.lot_rule !== baseline.lot_rule ||
      (foq && values.lot_quantity !== baseline.lot_quantity)
    ) {
      const quantity = values.lot_quantity.trim();
      body.lot_rule = values.lot_rule;
      body.lot_quantity =
        foq && quantity !== "" ? intInput(values.lot_quantity) : null;
    }
    return body;
  }

  async function save() {
    if (savingRef.current) return;
    const body = changes();
    if (Object.keys(body).length === 0) {
      setFieldErrors({});
      setPanelError(null);
      confirm(NO_CHANGES);
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      const saved = parent
        ? await patchBomLine(parent.item.id, item.id, body)
        : await patchItemData(item.id, body);
      // Treet hentes på nytt også når panelet er byttet til en annen node under lagringen.
      onSaved();
      if (!mounted.current) return;
      const next = savedValues(saved, values);
      setValues(next);
      setBaseline(next);
      setFieldErrors({});
      setPanelError(null);
      confirm(SAVED);
      setFocusRequest({ id: saveId });
    } catch (caught: unknown) {
      if (!mounted.current) return;
      const errors = saveErrors(caught, fields);
      setFieldErrors(errors.fields);
      setPanelError(errors.row);
      const target = fields.find((field) => field in errors.fields);
      if (target) setFocusRequest({ id: fieldId(target) });
      else if (errors.row !== null)
        setFocusRequest({ id: fieldId(firstField) });
    } finally {
      savingRef.current = false;
      if (mounted.current) setSaving(false);
    }
  }

  /** Avbryt virker ikke mens panelet lagrer, ellers kunne et sent svar komme til en lukket node. */
  function cancel() {
    if (!savingRef.current) onClose();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      cancel();
    }
  }

  function handleFieldKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      void save();
    }
  }

  /**
   * Kvantumet blir stående når regelen byttes til L4L, så det er der igjen hvis brukeren
   * bytter tilbake til FOQ før lagring (R7, tiltak 19e). Ved L4L vises og sendes det ikke.
   */
  function setValue(field: keyof Values, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
  }

  function describedBy(field: string): string | undefined {
    const ids = [
      field in fieldErrors ? errorId(field) : null,
      panelError !== null && field === firstField ? panelErrorId : null,
    ].filter((id) => id !== null);
    return ids.length ? ids.join(" ") : undefined;
  }

  function common(field: keyof Values) {
    return {
      id: fieldId(field),
      "aria-invalid": field in fieldErrors ? (true as const) : undefined,
      "aria-describedby": describedBy(field),
      value: values[field],
      onKeyDown: handleFieldKeyDown,
    };
  }

  function numberField(field: keyof Values, label: string) {
    return (
      <div className="bom-panel__field">
        <label htmlFor={fieldId(field)}>{label}</label>
        <input
          {...common(field)}
          className="bom-panel__input"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          onChange={(event) => setValue(field, event.target.value)}
        />
        {fieldError(field)}
      </div>
    );
  }

  function fieldError(field: string) {
    return (
      field in fieldErrors && (
        <p id={errorId(field)} className="bom-panel__field-error">
          {fieldErrors[field]}
        </p>
      )
    );
  }

  return (
    <section
      className="bom-panel"
      aria-labelledby={headingId}
      onKeyDown={handleKeyDown}
    >
      <h2 id={headingId} className="bom-panel__title">
        {item.id} {item.name}
      </h2>
      {parent && (
        <p className="bom-panel__subtitle">
          Valgt under {parent.item.id} {parent.item.name}
        </p>
      )}

      {parent && (
        <fieldset className="bom-panel__group">
          <legend>Denne BOM-linjen</legend>
          {numberField("qty_per", `Mengde per ${parent.item.id}`)}
        </fieldset>
      )}

      <fieldset className="bom-panel__group">
        <legend>
          Varedata
          {uses >= 2 && (
            <>
              {" "}
              <span className="bom-panel__uses">
                (gjelder alle {uses} steder varen brukes)
              </span>
            </>
          )}
        </legend>
        {numberField("lead_time_weeks", "Ledetid (uker)")}
        <div className="bom-panel__field">
          <label htmlFor={fieldId("lot_rule")}>Partiregel</label>
          <select
            {...common("lot_rule")}
            className="bom-panel__input"
            onChange={(event) => setValue("lot_rule", event.target.value)}
          >
            <option value="FOQ">FOQ (fast kvantum)</option>
            <option value="L4L">L4L (nøyaktig behov)</option>
          </select>
          {fieldError("lot_rule")}
        </div>
        {values.lot_rule === "FOQ" && numberField("lot_quantity", "Kvantum")}
      </fieldset>

      {panelError !== null && (
        <p id={panelErrorId} className="error-banner" role="alert">
          {panelError}
        </p>
      )}

      <div className="bom-panel__actions">
        <button
          id={saveId}
          className="button-primary"
          type="button"
          aria-disabled={saving}
          onClick={() => void save()}
        >
          Lagre
        </button>
        <button
          className="button-secondary"
          type="button"
          aria-disabled={saving}
          onClick={cancel}
        >
          Avbryt
        </button>
      </div>
      <div aria-live="polite">
        {confirmation && (
          <p
            className={
              confirmation === NO_CHANGES
                ? "bom-panel__note"
                : "bom-panel__confirmation"
            }
          >
            {confirmation}
          </p>
        )}
      </div>
      <Link to={itemPath(item.id)} className="bom-panel__link">
        Vis MRP-tabell
      </Link>
    </section>
  );
}
