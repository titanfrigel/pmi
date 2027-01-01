import { expect, it } from "vitest";
import type { Destination } from "../../contracts/destination.ts";
import { buildTestApp } from "../../testing/app.ts";

it("returns the destinations as stored, to anyone", async () => {
  const stored = [{ id: 1, addedByANewerVersion: true }] as unknown as Destination[];
  const app = await buildTestApp(
    undefined,
    {},
    {
      destinations: { list: async () => stored },
    },
  );
  try {
    const response = await app.inject({ method: "GET", url: "/api/destinations" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(stored);
  } finally {
    await app.close();
  }
});
