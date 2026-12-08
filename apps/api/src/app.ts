import fastifySwagger from "@fastify/swagger";
import fastifySwaggerUi from "@fastify/swagger-ui";
import Fastify, { type FastifyInstance } from "fastify";
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
} from "fastify-type-provider-zod";
import { registerErrorHandling } from "./adapters/http/error-handler.ts";
import { healthRoutes } from "./adapters/http/health-routes.ts";
import { registerWebApp } from "./adapters/http/static-routes.ts";
import type { ReadinessProbe } from "./application/ports/readiness.ts";
import type { AppConfig } from "./config.ts";

export type AppDependencies = {
  config: AppConfig;
  readiness: ReadinessProbe;
};

export async function buildApp({ config, readiness }: AppDependencies): Promise<FastifyInstance> {
  const app = Fastify({ logger: { level: config.logLevel } });
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  registerErrorHandling(app, { serveAppShell: config.webDistDir !== undefined });

  await app.register(fastifySwagger, {
    openapi: {
      openapi: "3.1.0",
      info: { title: "International mobility platform API", version: "0.0.0" },
    },
    transform: jsonSchemaTransform,
  });
  if (config.nodeEnv !== "production") {
    await app.register(fastifySwaggerUi, { routePrefix: "/api/docs" });
  }

  await app.register(healthRoutes, { prefix: "/api", readiness });
  if (config.webDistDir !== undefined) {
    await registerWebApp(app, config.webDistDir);
  }
  return app;
}
