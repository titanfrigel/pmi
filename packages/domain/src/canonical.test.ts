import { describe, expect, it } from "vitest";
import { canonicalJson, contentHash } from "./canonical.ts";

describe("canonicalJson", () => {
  it("sorts object keys at every level and keeps the order of arrays", () => {
    expect(canonicalJson({ b: [{ d: 1, c: 2 }, 3], a: null })).toBe(
      '{"a":null,"b":[{"c":2,"d":1},3]}',
    );
    expect(canonicalJson([2, 1])).not.toBe(canonicalJson([1, 2]));
  });
});

describe("contentHash", () => {
  it("is the SHA-256 of the canonical JSON", () => {
    // printf '{"a":1}' | sha256sum
    expect(contentHash({ a: 1 })).toBe(
      "015abd7f5cc57a2dd94b7590f04ad8084273905ee33ec5cebeae62276a97f862",
    );
  });

  it("survives a JSON round trip", () => {
    const value = { score: 64_500, rate: 0.1, gpa: 3.35, name: "é", none: null, list: [1.5, -0] };
    expect(contentHash(JSON.parse(JSON.stringify(value)))).toBe(contentHash(value));
  });
});
