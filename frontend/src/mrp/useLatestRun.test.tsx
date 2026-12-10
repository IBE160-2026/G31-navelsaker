// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SERVER_ERROR_TEXT } from "./proposals";
import { scenarioARun } from "./scenarios.testdata";
import { useLatestRun } from "./useLatestRun";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("FR-9: useLatestRun når latest ikke gir en kjøring (R3)", () => {
  it("en kjøring som vises, står uendret når en ny henting gir index.html", async () => {
    const shown = scenarioARun(1);
    const responses = [
      new Response(JSON.stringify(shown), { status: 200 }),
      new Response("<!doctype html><html></html>", { status: 200 }),
    ];
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        const next = responses.shift();
        if (!next) throw new Error("uventet kall");
        return next;
      }),
    );
    const { result } = renderHook(() => useLatestRun());
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.run).toEqual(shown));

    act(() => result.current.reload());

    await waitFor(() => expect(result.current.error).toBe(SERVER_ERROR_TEXT));
    expect(result.current.run).toEqual(shown);
  });
});
