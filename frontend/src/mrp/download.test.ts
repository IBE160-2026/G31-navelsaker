// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadCsv } from "./download";

// URL-funksjonene byttes med `vi.spyOn`, så `restoreAllMocks` setter dem tilbake og de ikke
// lekker til andre tester (tiltak 26, R5).
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("FR-19: nedlasting", () => {
  it("Blob med text/csv, klikk på <a download>, og revokeObjectURL etter klikket", () => {
    vi.useFakeTimers();
    const create = vi
      .spyOn(URL, "createObjectURL")
      .mockImplementation((_blob: Blob | MediaSource) => "blob:test");
    const revoke = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => {});
    const clicked: { href: string; download: string; inDocument: boolean }[] =
      [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push({
        href: this.href,
        download: this.download,
        inDocument: document.body.contains(this),
      });
    });

    downloadCsv("fil.csv", "a;b\r\n");

    expect(create).toHaveBeenCalledTimes(1);
    const blob = create.mock.calls[0][0] as Blob;
    expect(blob.type).toBe("text/csv;charset=utf-8");
    expect(clicked).toEqual([
      { href: "blob:test", download: "fil.csv", inDocument: true },
    ]);
    expect(document.querySelector("a[download]")).toBeNull();
    expect(revoke).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(revoke).toHaveBeenCalledWith("blob:test");
  });
});
