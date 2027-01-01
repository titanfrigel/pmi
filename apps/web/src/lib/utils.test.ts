import { describe, expect, it } from "vitest";
import { cn } from "./utils.ts";

describe("cn", () => {
  it("keeps one of our text sizes next to a text colour", () => {
    expect(cn("text-body text-foreground")).toBe("text-body text-foreground");
  });

  it("lets the last text size win", () => {
    expect(cn("text-body", "text-heading-2")).toBe("text-heading-2");
  });
});
