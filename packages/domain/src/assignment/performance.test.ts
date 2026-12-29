import { describe, expect, it } from "vitest";
import { contentHash } from "../canonical.ts";
import { buildInput } from "../testing/cohorts.ts";
import { exampleConfiguration } from "../testing/configuration.ts";
import { type AssignmentResult, assignStudents } from "./assign.ts";
import type { Algorithm } from "./market.ts";
import { deriveRates } from "./metrics.ts";

const limitMs = 5_000; // NFR-1

describe.each(["balanced", "oversubscribed"] as const)("1,000 %s students", (scenario) => {
  const input = buildInput({ seed: 1, students: 1_000, destinations: 100, scenario });

  function measure(algorithm: Algorithm): AssignmentResult {
    const start = performance.now();
    const result = assignStudents(input, exampleConfiguration, algorithm);
    const elapsed = performance.now() - start;
    const { firstWishRate, unassignedRate, meanRank } = deriveRates(result.metrics);
    console.info(
      `${scenario} ${algorithm}: ${elapsed.toFixed(0)} ms, first wish ${percent(firstWishRate)}, ` +
        `unassigned ${percent(unassignedRate)}, mean rank ${meanRank?.toFixed(2)}, ` +
        `blocking pairs ${result.metrics.blockingPairs}`,
    );
    expect(elapsed).toBeLessThan(limitMs);
    return result;
  }

  it("are assigned in time, without blocking pairs with Gale-Shapley", () => {
    const galeShapley = measure("gale-shapley");
    const boston = measure("boston");
    expect(galeShapley.metrics.blockingPairs).toBe(0);
    if (scenario === "oversubscribed") {
      expect(boston.metrics.blockingPairs).toBeGreaterThan(0);
      expect(contentHash(galeShapley)).not.toBe(contentHash(boston));
    }
  });
});

function percent(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`;
}
