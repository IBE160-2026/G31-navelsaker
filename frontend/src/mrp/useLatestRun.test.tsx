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

describe("FR-9: useLatestRun når latest ikke gir en kjøring (R3, tiltak 23 R1)", () => {
  it("en kjøring som vises, fjernes når en ny henting gir index.html", async () => {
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
    expect(result.current.run).toBeUndefined();
  });

  it("forrige kjøring står mens hentingen pågår, og fjernes når den feiler", async () => {
    const shown = scenarioARun(1);
    let fail!: () => void;
    const responses: (() => Promise<Response>)[] = [
      async () => new Response(JSON.stringify(shown), { status: 200 }),
      () =>
        new Promise<Response>((_, reject) => {
          fail = () => reject(new TypeError("Failed to fetch"));
        }),
      async () =>
        new Response(JSON.stringify(scenarioARun(2)), { status: 200 }),
    ];
    vi.stubGlobal(
      "fetch",
      vi.fn(() => {
        const next = responses.shift();
        if (!next) throw new Error("uventet kall");
        return next();
      }),
    );
    const { result } = renderHook(() => useLatestRun());
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.run).toEqual(shown));

    act(() => result.current.reload());
    expect(result.current.run).toEqual(shown);
    expect(result.current.error).toBeNull();

    await act(async () => fail());
    await waitFor(() => expect(result.current.error).not.toBeNull());
    expect(result.current.run).toBeUndefined();

    act(() => result.current.reload());
    await waitFor(() => expect(result.current.run?.id).toBe(2));
    expect(result.current.error).toBeNull();
  });
});
