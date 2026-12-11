import { downloadCsv } from "./download";

/**
 * Sekundærknappen «Last ned som CSV» (FR-19, vedtak 5 i story 7.1). Teksten lages først når
 * knappen trykkes, fra kjøringen siden viser.
 */
export function DownloadCsvButton({
  fileName,
  csv,
}: {
  fileName: string;
  csv: () => string;
}) {
  return (
    <button
      type="button"
      className="button-secondary"
      onClick={() => downloadCsv(fileName, csv())}
    >
      Last ned som CSV
    </button>
  );
}
