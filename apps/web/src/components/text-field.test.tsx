import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { expectNoAxeViolations } from "../test/axe.ts";
import { TextField } from "./text-field.tsx";

const error = { message: "This address is incomplete.", fix: "Add the part after @." };

describe("TextField", () => {
  it("names the input with its label and describes it with its hint", () => {
    render(<TextField label="Email address" hint="Your school address." type="email" />);
    const input = screen.getByRole("textbox", { name: "Email address" });
    expect(input).toHaveAccessibleDescription("Your school address.");
    expect(input).toBeValid();
  });

  it("links the error and its fix to the input, after the hint", async () => {
    const { container } = render(
      <TextField label="Email address" hint="Your school address." error={error} />,
    );
    const input = screen.getByRole("textbox", { name: "Email address" });
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription(
      "Your school address. Error: This address is incomplete. Add the part after @.",
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Error: This address is incomplete. Add the part after @.",
    );
    await expectNoAxeViolations(container);
  });

  it("describes nothing without a hint or an error", () => {
    render(<TextField label="Email address" />);
    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-describedby");
  });

  it("keeps two fields with the same label apart", () => {
    render(
      <>
        <TextField label="City" />
        <TextField label="City" error={error} />
      </>,
    );
    const [first, second] = screen.getAllByRole("textbox", { name: "City" });
    expect(first).toBeValid();
    expect(second).toBeInvalid();
  });
});
