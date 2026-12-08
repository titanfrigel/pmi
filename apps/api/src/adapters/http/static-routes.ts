import { resolve } from "node:path";
import fastifyStatic from "@fastify/static";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

/** Serves the built web app from webDistDir. */
export async function registerWebApp(app: FastifyInstance, webDistDir: string): Promise<void> {
  await app.register(fastifyStatic, { root: resolve(webDistDir), wildcard: false });
}

/** True when an unmatched request should receive the single-page app shell. */
export function wantsAppShell(request: FastifyRequest): boolean {
  const path = request.url.split("?")[0] ?? "";
  return request.method === "GET" && path !== "/api" && !path.startsWith("/api/");
}

export function sendAppShell(reply: FastifyReply): FastifyReply {
  return reply.type("text/html").sendFile("index.html");
}
