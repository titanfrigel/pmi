/** Port checked by the readiness route; resolves when the service can take traffic. */
export type ReadinessProbe = {
  check(): Promise<void>;
};
