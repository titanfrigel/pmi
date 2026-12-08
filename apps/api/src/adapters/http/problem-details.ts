import type { FastifyReply } from "fastify";

export type FieldError = { field: string; message: string; suggestion?: string };

/** RFC 9457 problem details body. */
export type ProblemDetails = {
  type: string;
  title: string;
  status: number;
  detail?: string;
  errors?: FieldError[];
};

const PROBLEM_CONTENT_TYPE = "application/problem+json";

export function sendProblem(reply: FastifyReply, problem: ProblemDetails): FastifyReply {
  return reply.status(problem.status).type(PROBLEM_CONTENT_TYPE).send(problem);
}
