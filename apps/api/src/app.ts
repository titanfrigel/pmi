import fastifySwagger from "@fastify/swagger";
import fastifySwaggerUi from "@fastify/swagger-ui";
import type { BetterAuthOptions } from "better-auth";
import Fastify, { type FastifyInstance } from "fastify";
import {
  jsonSchemaTransform,
  jsonSchemaTransformObject,
  serializerCompiler,
  validatorCompiler,
} from "fastify-type-provider-zod";
import { registerAuth } from "./adapters/auth/auth.ts";
import { destinationRoutes } from "./adapters/http/destination-routes.ts";
import { registerErrorHandling } from "./adapters/http/error-handler.ts";
import { healthRoutes } from "./adapters/http/health-routes.ts";
import { registerWebApp } from "./adapters/http/static-routes.ts";
import type { DestinationStore } from "./application/ports/destinations.ts";
import type { ReadinessProbe } from "./application/ports/readiness.ts";
import type { AppConfig } from "./config.ts";
import type { Destination } from "./contracts/destination.ts";

export type AppDependencies = {
  config: AppConfig;
  readiness: ReadinessProbe;
  destinations: DestinationStore<Destination>;
  accounts: BetterAuthOptions["database"];
};

export async function buildApp({
  config,
  readiness,
  destinations,
  accounts,
}: AppDependencies): Promise<FastifyInstance> {
  const app = Fastify({
    // PostgreSQL puts the conflicting value, which can be an email, in the detail of an error.
    logger: { level: config.logLevel, redact: ["err.detail"] },
  });
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  registerErrorHandling(app, { serveAppShell: config.webDistDir !== undefined });

  await app.register(fastifySwagger, {
    openapi: {
      openapi: "3.1.0",
      info: { title: "International mobility platform API", version: "0.0.0" },
    },
    transform: jsonSchemaTransform,
    transformObject: jsonSchemaTransformObject,
  });
  if (config.nodeEnv !== "production") {
    await app.register(fastifySwaggerUi, { routePrefix: "/api/docs" });
  }

  registerAuth(app, config, accounts);
  await app.register(healthRoutes, { prefix: "/api", readiness });
  await app.register(destinationRoutes, { prefix: "/api", destinations });
  if (config.webDistDir !== undefined) {
    await registerWebApp(app, config.webDistDir);
  }
  return app;
}
