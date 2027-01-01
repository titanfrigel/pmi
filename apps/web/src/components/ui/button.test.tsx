import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "./button.tsx";

describe("Button", () => {
  it("renders a link, not a button, when it wraps one", () => {
    render(
      <Button asChild>
        <a href="/destinations">Browse destinations</a>
      </Button>,
    );
    expect(screen.getByRole("link", { name: "Browse destinations" })).toHaveClass("bg-primary");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("takes no more room than its text as a link in a sentence", () => {
    render(<Button variant="link">how places are given</Button>);
    const link = screen.getByRole("button");
    expect(link).toHaveClass("min-h-0", "p-0", "underline");
    expect(link).not.toHaveClass("min-h-11");
  });
});
