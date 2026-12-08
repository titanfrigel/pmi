import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { createApiClient } from "./index.js";

describe("createApiClient", () => {
  it("calls the API at the base URL and returns typed data", async () => {
    const fetch = vi.fn(async (_input: Request) => Response.json({ status: "ok" }));
    const client = createApiClient({ baseUrl: "http://x", fetch });

    const { data } = await client.GET("/api/health");

    expect(data).toEqual({ status: "ok" });
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch.mock.calls[0]?.[0].url).toBe("http://x/api/health");
    expectTypeOf(data).toEqualTypeOf<{ status: "ok" } | undefined>();
  });
});
