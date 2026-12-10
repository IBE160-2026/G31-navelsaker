// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { usePendingChanges } from "./usePendingChanges";

function json(count: number): Response {
  return new Response(JSON.stringify({ count }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("AD-6: usePendingChanges (story 4.6)", () => {
  it("bruker bare svaret på siste henting, også når et eldre svar kommer sist", async () => {
    const answers: ((response: Response) => void)[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            answers.push(resolve);
          }),
      ),
    );
    const { result } = renderHook(() => usePendingChanges());
    act(() => result.current.reload());
    await waitFor(() => expect(answers).toHaveLength(1));
    act(() => result.current.reload());
    await waitFor(() => expect(answers).toHaveLength(2));

    await act(async () => answers[1](json(2)));
    await waitFor(() => expect(result.current.count).toBe(2));
    await act(async () => answers[0](json(5)));
    expect(result.current.count).toBe(2);
  });
});
