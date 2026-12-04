import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { saveErrors } from "./fields";

export type Cell =
  | { kind: "text"; content: ReactNode; className?: string }
  | { kind: "input"; field: string; label: string; className?: string }
  | {
      kind: "select";
      field: string;
      label: string;
      options: { value: string; label: string }[];
    };

type EditRowProps = {
  /** Prefiks for id-ene i raden, for eksempel `plan-mps-2`. */
  rowId: string;
  cells: Cell[];
  /** Startverdiene per felt, som tekst. */
  initial: Record<string, string>;
  /**
   * Lagrer verdiene. Siden avslutter redigeringen når kallet lykkes. Kaster ved feil, og raden
   * viser da feilen og blir i redigering.
   */
  onSave: (values: Record<string, string>) => Promise<void>;
  onCancel: () => void;
};

/**
 * En rad i redigeringsmodus på `/plan` (UX-DR14, UX-DR15). Enter i et felt lagrer, Esc avbryter.
 * En feil med `loc` på et felt står under feltet, og fokus går til første felt med feil. Andre
 * feil står i en feillinje under raden, og fokus går til første felt. Verdiene beholdes.
 */
export function EditRow({
  rowId,
  cells,
  initial,
  onSave,
  onCancel,
}: EditRowProps) {
  const fields = cells.flatMap((cell) =>
    cell.kind === "text" ? [] : [cell.field],
  );
  const [values, setValues] = useState(initial);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [rowError, setRowError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // Et nytt objekt for hver feil, så fokus flyttes på nytt også til samme felt.
  const [focusRequest, setFocusRequest] = useState<{ field: string } | null>(
    null,
  );
  const savingRef = useRef(false);
  const mounted = useRef(true);
  const firstField = fields[0];

  const fieldId = (field: string) => `${rowId}-${field}`;
  const errorId = (field: string) => `${rowId}-${field}-error`;
  const rowErrorId = `${rowId}-error`;

  useEffect(() => {
    mounted.current = true;
    if (firstField) document.getElementById(`${rowId}-${firstField}`)?.focus();
    return () => {
      mounted.current = false;
    };
  }, [rowId, firstField]);

  useEffect(() => {
    if (focusRequest) {
      document.getElementById(`${rowId}-${focusRequest.field}`)?.focus();
    }
  }, [focusRequest, rowId]);

  async function save() {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await onSave(values);
    } catch (caught: unknown) {
      if (!mounted.current) return;
      const errors = saveErrors(caught, fields);
      setFieldErrors(errors.fields);
      setRowError(errors.row);
      const target =
        fields.find((field) => field in errors.fields) ?? firstField;
      if (target && (errors.row !== null || target in errors.fields)) {
        setFocusRequest({ field: target });
      }
    } finally {
      savingRef.current = false;
      if (mounted.current) setSaving(false);
    }
  }

  /** Avbryt virker ikke mens raden lagrer, ellers kunne et sent svar lukke en annen rad. */
  function cancel() {
    if (!savingRef.current) onCancel();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      cancel();
    } else if (
      event.key === "Enter" &&
      !(event.currentTarget instanceof HTMLButtonElement)
    ) {
      event.preventDefault();
      void save();
    }
  }

  function describedBy(field: string): string | undefined {
    const ids = [
      field in fieldErrors ? errorId(field) : null,
      rowError !== null && field === firstField ? rowErrorId : null,
    ].filter((id) => id !== null);
    return ids.length ? ids.join(" ") : undefined;
  }

  function renderCell(cell: Cell, index: number) {
    if (cell.kind === "text") {
      return (
        <td key={index} className={cell.className}>
          {cell.content}
        </td>
      );
    }
    const { field, label } = cell;
    const invalid = field in fieldErrors;
    const common = {
      id: fieldId(field),
      "aria-label": label,
      "aria-invalid": invalid ? (true as const) : undefined,
      "aria-describedby": describedBy(field),
      value: values[field] ?? "",
      onKeyDown: handleKeyDown,
    };
    return (
      <td
        key={index}
        className={cell.kind === "input" ? cell.className : undefined}
      >
        {cell.kind === "select" ? (
          <select
            {...common}
            className="plan__input plan__input--select"
            onChange={(event) =>
              setValues({ ...values, [field]: event.target.value })
            }
          >
            {cell.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            {...common}
            className="plan__input"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            onChange={(event) =>
              setValues({ ...values, [field]: event.target.value })
            }
          />
        )}
        {invalid && (
          <p id={errorId(field)} className="plan__field-error">
            {fieldErrors[field]}
          </p>
        )}
      </td>
    );
  }

  return (
    <>
      <tr className="plan__editing">
        {cells.map(renderCell)}
        <td className="plan__actions">
          <button
            className="button-primary plan__button"
            type="button"
            aria-disabled={saving}
            onClick={() => void save()}
            onKeyDown={handleKeyDown}
          >
            Lagre
          </button>
          <button
            className="button-secondary plan__button"
            type="button"
            aria-disabled={saving}
            onClick={cancel}
            onKeyDown={handleKeyDown}
          >
            Avbryt
          </button>
        </td>
      </tr>
      {rowError !== null && (
        <tr className="plan__row-error">
          <td colSpan={cells.length + 1}>
            <p id={rowErrorId} className="error-banner" role="alert">
              {rowError}
            </p>
          </td>
        </tr>
      )}
    </>
  );
}
