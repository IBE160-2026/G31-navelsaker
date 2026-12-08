import { afterEach, describe, expect, it, vi } from "vitest";
import { getPendingChanges } from "./pendingChanges";

function stubBody(body: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(JSON.stringify(body), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    ),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AD-6: getPendingChanges (story 4.6)", () => {
  it.each([0, 3])("gir antallet %s", async (count) => {
    stubBody({ count });
    await expect(getPendingChanges()).resolves.toBe(count);
  });

  it.each([
    ["tekst", { count: "2" }],
    ["negativ", { count: -1 }],
    ["desimal", { count: 1.5 }],
    ["uten count", {}],
    ["null", null],
  ])("avviser et svar som ikke er et heltall ≥ 0 (%s)", async (_, body) => {
    stubBody(body);
    await expect(getPendingChanges()).rejects.toThrow(
      "Uventet svar fra /api/pending-changes.",
    );
  });
});
