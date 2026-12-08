import { describe, expect, it } from "vitest";
import { DomainError } from "./errors.js";

describe("DomainError", () => {
  it("keeps its code and message and is an Error", () => {
    const error = new DomainError("wish.duplicate", "A destination appears twice.");
    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe("wish.duplicate");
    expect(error.message).toBe("A destination appears twice.");
    expect(error.name).toBe("DomainError");
  });
});
