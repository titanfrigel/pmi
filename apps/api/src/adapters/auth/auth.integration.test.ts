import type { FastifyInstance, InjectOptions } from "fastify";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { Role } from "../../application/roles.ts";
import type { AppConfig } from "../../config.ts";
import { buildTestApp } from "../../testing/app.ts";
import { createAccountStore, createDemoAccounts } from "../persistence/accounts.ts";
import { createDatabase, type Database } from "../persistence/database.ts";
import { runMigrations } from "../persistence/migrate.ts";
import { users } from "../persistence/schema/index.ts";

const url = process.env.DATABASE_URL;
const poolOptions = { onIdleClientError: () => {} };
const password = "only-for-tests";

describe.skipIf(url === undefined)("accounts (integration)", () => {
  let database: Database;
  let app: FastifyInstance;
  let addresses = 0;

  beforeAll(async () => {
    await runMigrations(url as string, poolOptions);
    database = createDatabase(url as string, poolOptions);
    await database.db.delete(users);
    await createDemoAccounts(database.db, password);
    // A second start, with another password, changes nothing.
    await createDemoAccounts(database.db, "another-password");
  });
  afterEach(() => app?.close());
  afterAll(async () => {
    await database?.db.delete(users);
    await database?.close();
  });

  async function openApp(config: Partial<AppConfig> = {}) {
    app = await buildTestApp(undefined, config, { accounts: createAccountStore(database.db) });
    app.get("/api/test/admin", { onRequest: app.requireRole("admin") }, async () => "ok");
  }

  /** Each call comes from its own client address, so only the rate limit test reaches the limit. */
  const post = (path: string, payload: object, headers: InjectOptions["headers"] = {}) =>
    app.inject({
      method: "POST",
      url: `/api/auth${path}`,
      payload,
      headers: { "cf-connecting-ip": `192.0.2.${++addresses}`, ...headers },
    });

  async function signIn(role: Role) {
    const response = await post("/sign-in/email", { email: `${role}@demo.example`, password });
    expect([response.statusCode, response.body]).toEqual([204, ""]);
    const [session] = response.cookies;
    return { cookie: `${session?.name}=${encodeURIComponent(session?.value ?? "")}` };
  }

  const get = (path: string, headers: InjectOptions["headers"] = {}) =>
    app.inject({ method: "GET", url: path, headers });

  it("signs in and tells who is signed in", async () => {
    await openApp();
    const response = await get("/api/me", await signIn("student"));
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      id: expect.any(String),
      name: "Demo student",
      email: "student@demo.example",
      role: "student",
    });
  });

  it.each([
    ["production", true],
    ["development", undefined],
  ] as const)("sets an HTTP-only, same-site session cookie in %s", async (nodeEnv, secure) => {
    await openApp({ nodeEnv });
    const response = await post("/sign-in/email", { email: "student@demo.example", password });
    expect(response.cookies).toHaveLength(1);
    expect(response.cookies[0]).toMatchObject({ httpOnly: true, sameSite: "Lax", path: "/" });
    expect(response.cookies[0]?.secure).toBe(secure);
  });

  it("answers a wrong password and an unknown email alike", async () => {
    await openApp();
    const wrong = await post("/sign-in/email", {
      email: "student@demo.example",
      password: "not-the-password",
    });
    const unknown = await post("/sign-in/email", { email: "nobody@demo.example", password });
    expect(wrong.headers["content-type"]).toMatch(/^application\/problem\+json/);
    expect(wrong.json()).toMatchObject({ status: 401, detail: "Invalid email or password" });
    expect(wrong.cookies).toEqual([]);
    expect([unknown.statusCode, unknown.body]).toEqual([401, wrong.body]);
  });

  it("refuses sign-up", async () => {
    await openApp();
    const newcomer = { name: "New", email: "new@demo.example", password };
    expect((await post("/sign-up/email", newcomer)).statusCode).toBe(404);
  });

  it("ends the session on the server at sign-out", async () => {
    await openApp();
    const cookie = await signIn("student");
    expect((await post("/sign-out", {}, cookie)).statusCode).toBe(204);
    expect((await get("/api/me", cookie)).statusCode).toBe(401);
  });

  it("opens an administrator route to administrators only", async () => {
    await openApp();
    expect((await get("/api/test/admin")).statusCode).toBe(401);
    expect((await get("/api/test/admin", await signIn("student"))).statusCode).toBe(403);
    expect((await get("/api/test/admin", await signIn("admin"))).statusCode).toBe(200);
  });

  it("limits sign-in attempts per client address, whatever X-Forwarded-For says", async () => {
    await openApp();
    const attempt = (address: string, forwarded: string) =>
      post(
        "/sign-in/email",
        { email: "nobody@demo.example", password },
        { "cf-connecting-ip": address, "x-forwarded-for": forwarded },
      );
    const statuses = [];
    for (const forwarded of ["203.0.113.1", "203.0.113.2", "203.0.113.3", "203.0.113.4"]) {
      statuses.push((await attempt("198.51.100.1", forwarded)).statusCode);
    }
    expect(statuses).toEqual([401, 401, 401, 429]);
    expect((await attempt("198.51.100.2", "203.0.113.4")).statusCode).toBe(401);
  });
});
