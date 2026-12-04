import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  apiFetch,
  NetworkError,
  setUnauthorizedHandler,
} from "./client";

function stubFetch(response: Response | Error) {
  const fetchMock = vi.fn(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  setUnauthorizedHandler(null);
});

describe("apiFetch", () => {
  it.each([502, 504])(
    "AD-11: %i fra proxyen gir NetworkError",
    async (status) => {
      stubFetch(new Response("", { status }));
      await expect(apiFetch("/api/health")).rejects.toBeInstanceOf(
        NetworkError,
      );
    },
  );

  it("AD-11: avvist fetch gir NetworkError", async () => {
    stubFetch(new TypeError("Failed to fetch"));
    await expect(apiFetch("/api/health")).rejects.toBeInstanceOf(NetworkError);
  });

  it.each(["/api/auth/login", "/api/auth/me"])(
    "FR-1: 401 på %s kaller ikke handleren for utløpt sesjon",
    async (path) => {
      const handler = vi.fn();
      setUnauthorizedHandler(handler);
      stubFetch(json(401, { detail: "Feil brukernavn eller passord." }));
      await expect(apiFetch(path)).rejects.toBeInstanceOf(ApiError);
      expect(handler).not.toHaveBeenCalled();
    },
  );

  it("FR-1: 401 på en annen sti kaller handleren og kaster ApiError med detail", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    stubFetch(json(401, { detail: "Du er ikke logget inn." }));
    const error = await apiFetch("/api/auth/logout", { method: "POST" }).catch(
      (caught: unknown) => caught,
    );
    expect(handler).toHaveBeenCalledOnce();
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(401);
    expect((error as ApiError).detail).toBe("Du er ikke logget inn.");
  });

  it("FR-8: liste-detail (422) gir errors som data og meldingene i detail", async () => {
    const week = {
      type: "value_error",
      loc: ["body", "week"],
      msg: "Uke må være mellom 1 og 16.",
    };
    const quantity = {
      type: "value_error",
      loc: ["body", "quantity"],
      msg: "Antall må være minst 1.",
    };
    stubFetch(
      json(422, {
        detail: [week, { loc: "body", msg: 1 }, null, "tekst", quantity],
      }),
    );
    const error = await apiFetch("/api/mps-lines/2", {
      method: "PUT",
      body: {},
    }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(422);
    expect((error as ApiError).errors).toEqual([week, quantity]);
    expect((error as ApiError).detail).toBe(
      "Uke må være mellom 1 og 16. Antall må være minst 1.",
    );
  });

  it("FR-8: tekst i detail gir tomme errors", async () => {
    stubFetch(json(404, { detail: "Fant ikke MPS-linjen 7." }));
    const error = await apiFetch("/api/mps-lines/7", {
      method: "DELETE",
    }).catch((caught: unknown) => caught);
    expect((error as ApiError).detail).toBe("Fant ikke MPS-linjen 7.");
    expect((error as ApiError).errors).toEqual([]);
  });

  it("FR-1: 204 med tom kropp gir undefined", async () => {
    stubFetch(new Response(null, { status: 204 }));
    await expect(
      apiFetch("/api/auth/logout", { method: "POST" }),
    ).resolves.toBeUndefined();
  });
});
