/**
 * Nedlasting av en fil laget i nettleseren (FR-19, vedtak 1 i story 7.1). Ingen kall til
 * backend: teksten pakkes i en `Blob`, og et midlertidig `<a download>` klikkes.
 */
export function downloadCsv(fileName: string, text: string): void {
  const url = URL.createObjectURL(
    new Blob([text], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  // Et sekund etter klikket: enkelte nettlesere avbryter nedlastingen hvis adressen frigis
  // før den har startet.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
