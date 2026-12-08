import type { FastifyInstance } from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import { buildTestApp } from "../../testing/app.js";

let app: FastifyInstance | undefined;
afterEach(async () => {
  await app?.close();
});

describe("health routes", () => {
  it("reports the process as alive", async () => {
    app = await buildTestApp();
    const response = await app.inject({ method: "GET", url: "/api/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok" });
  });
});
