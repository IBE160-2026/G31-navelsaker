import { downloadCsv } from "./download";

/**
 * Sekundærknappen «Last ned som CSV» (FR-19, vedtak 5 i story 7.1). Teksten lages først når
 * knappen trykkes, fra kjøringen siden viser.
 */
export function DownloadCsvButton({
  fileName,
  csv,
  describedBy,
}: {
  fileName: string;
  csv: () => string;
  /** Id-en til overskriften, så skjermleseren hører hva som lastes ned. */
  describedBy: string;
}) {
  return (
    <button
      type="button"
      className="button-secondary"
      aria-describedby={describedBy}
      onClick={() => downloadCsv(fileName, csv())}
    >
      Last ned som CSV
    </button>
  );
}
