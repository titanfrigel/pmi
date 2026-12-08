import { DomainError } from "@pmi/domain";
import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { buildTestApp } from "../../testing/app.ts";

let app: FastifyInstance | undefined;
afterEach(async () => {
  await app?.close();
});

async function appWithTestRoutes() {
  const instance = await buildTestApp();
  instance.get("/api/test/domain", async () => {
    throw new DomainError("x.y", "Bad thing");
  });
  instance.get("/api/test/crash", async () => {
    throw new Error("boom");
  });
  instance
    .withTypeProvider<ZodTypeProvider>()
    .post("/api/test/validate", { schema: { body: z.object({ email: z.email() }) } }, async () => ({
      ok: true,
    }));
  return instance;
}

describe("problem details", () => {
  it("answers unknown routes with 404 problem details", async () => {
    app = await appWithTestRoutes();
    const response = await app.inject({ method: "GET", url: "/api/nope" });
    expect(response.statusCode).toBe(404);
    expect(response.headers["content-type"]).toMatch(/^application\/problem\+json/);
    expect(response.json()).toEqual({ type: "about:blank", title: "Not Found", status: 404 });
  });

  it("maps a DomainError to 422 with its code", async () => {
    app = await appWithTestRoutes();
    const response = await app.inject({ method: "GET", url: "/api/test/domain" });
    expect(response.statusCode).toBe(422);
    expect(response.headers["content-type"]).toMatch(/^application\/problem\+json/);
    expect(response.json()).toEqual({
      type: "urn:pmi:problem:x.y",
      title: "Unprocessable Content",
      status: 422,
      detail: "Bad thing",
    });
  });

  it("maps a validation failure to 400 with field errors", async () => {
    app = await appWithTestRoutes();
    const response = await app.inject({
      method: "POST",
      url: "/api/test/validate",
      payload: { email: "nope" },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({
      type: "about:blank",
      title: "Bad Request",
      status: 400,
      errors: [{ field: "email", message: expect.any(String) }],
    });
  });

  it("hides the message of an unexpected error", async () => {
    app = await appWithTestRoutes();
    const response = await app.inject({ method: "GET", url: "/api/test/crash" });
    expect(response.statusCode).toBe(500);
    const body = response.json();
    expect(body).toEqual({ type: "about:blank", title: "Internal Server Error", status: 500 });
    expect(JSON.stringify(body)).not.toContain("boom");
  });
});
