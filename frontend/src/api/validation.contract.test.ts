/**
 * Kontrakten for valideringsfeil (FR-8, AD-7, story 4.2): typen `ValidationError` og lesingen i
 * `apiFetch` har formen i `testdata/validation-error-shape.json`. Backendtesten
 * `test_fr8_detail_matches_contract_file` sjekker det ekte svaret mot den samme fila.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import contract from "../../../testdata/validation-error-shape.json";
import { ApiError, apiFetch, type ValidationError } from "./client";

/**
 * Alle nøklene i `ValidationError`. `satisfies` gjør at typesjekken i `npm run build` feiler hvis
 * typen og lista spriker. Testen under binder lista til fila.
 */
const KEYS = {
  type: true,
  loc: true,
  msg: true,
} satisfies Record<keyof ValidationError, true>;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("FR-8: kontrakten for valideringsfeil (testdata/validation-error-shape.json)", () => {
  it("typen ValidationError har nøklene i fila", () => {
    expect(Object.keys(KEYS).sort()).toEqual([...contract.keys].sort());
  });

  it("eksempelet i fila har nøklene i fila", () => {
    for (const error of contract.example) {
      expect(Object.keys(error).sort()).toEqual([...contract.keys].sort());
    }
  });

  it("apiFetch gir eksempelet tilbake i errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ detail: contract.example }), {
            status: 422,
            headers: { "Content-Type": "application/json" },
          }),
      ),
    );
    const error = await apiFetch("/api/mps-lines/2", {
      method: "PUT",
      body: {},
    }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).errors).toEqual(contract.example);
  });
});
