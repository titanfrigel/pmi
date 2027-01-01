import { DomainError } from "@pmi/domain";
import type { FastifyError, FastifyInstance } from "fastify";
import { hasZodFastifySchemaValidationErrors } from "fastify-type-provider-zod";
import { rootCause } from "../../root-cause.ts";
import { type FieldError, sendProblem } from "./problem-details.ts";
import { sendAppShell, wantsAppShell } from "./static-routes.ts";

function fieldName(instancePath: string): string {
  return instancePath.replace(/^\//, "").replaceAll("/", ".");
}

export type ErrorHandlingOptions = { serveAppShell: boolean };

/**
 * Maps every error and unknown route to RFC 9457 problem details. When the web app is served,
 * unknown non-API GET routes receive its shell so client-side routing can take over.
 */
export function registerErrorHandling(app: FastifyInstance, options: ErrorHandlingOptions): void {
  app.setNotFoundHandler((request, reply) => {
    if (options.serveAppShell && wantsAppShell(request)) return sendAppShell(reply);
    return sendProblem(reply, { type: "about:blank", title: "Not Found", status: 404 });
  });

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (hasZodFastifySchemaValidationErrors(error)) {
      const errors: FieldError[] = error.validation.map((issue) => ({
        field: fieldName(issue.instancePath),
        message: issue.message ?? "Invalid value",
      }));
      return sendProblem(reply, { type: "about:blank", title: "Bad Request", status: 400, errors });
    }

    if (error instanceof DomainError) {
      return sendProblem(reply, {
        type: `urn:pmi:problem:${error.code}`,
        title: "Unprocessable Content",
        status: 422,
        detail: error.message,
      });
    }

    const status = error.statusCode;
    if (status !== undefined && status >= 400 && status < 500) {
      return sendProblem(reply, {
        type: "about:blank",
        title: reasonPhrase(status),
        status,
        detail: error.message,
      });
    }

    request.log.error({ err: rootCause(error) }, "Unhandled error");
    return sendProblem(reply, { type: "about:blank", title: "Internal Server Error", status: 500 });
  });
}

const reasonPhrases: Record<number, string> = {
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  405: "Method Not Allowed",
  409: "Conflict",
  413: "Content Too Large",
  415: "Unsupported Media Type",
  429: "Too Many Requests",
};

function reasonPhrase(status: number): string {
  return reasonPhrases[status] ?? "Client Error";
}
