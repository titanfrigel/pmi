import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.ts";
import { renderRoute } from "../../test/render-route.tsx";

const student = { id: "1", name: "Ada", email: "ada@school.example", role: "student" };
let signedIn: boolean;
let signInStatus: number;

beforeEach(() => {
  signedIn = false;
  signInStatus = 204;
  vi.mocked(fetch).mockImplementation(async (request) => {
    const { pathname } = new URL((request as Request).url);
    if (pathname === "/api/me") return Response.json(student, { status: signedIn ? 200 : 401 });
    const status = pathname === "/api/auth/sign-out" ? 204 : signInStatus;
    if (status === 204) signedIn = pathname !== "/api/auth/sign-out";
    return new Response(status === 204 ? null : "{}", { status });
  });
});

async function submit() {
  fireEvent.change(await screen.findByLabelText("Email"), { target: { value: student.email } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret" } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

it("signs in, shows who is signed in, and signs out", async () => {
  const { container, router } = renderRoute("/sign-in");
  await screen.findByRole("link", { name: "Sign in" });
  await expectNoAxeViolations(container);

  await submit();
  expect(await screen.findByText("Ada")).toBeVisible();
  expect(router.state.location.pathname).toBe("/");

  const signOut = screen.getByRole("button", { name: "Sign out" });
  signOut.focus();
  fireEvent.click(signOut);
  expect(await screen.findByRole("link", { name: "Sign in" })).toBeVisible();
  expect(screen.getByRole("main")).toHaveFocus();
});

it.each([
  [400, "The email is not complete."],
  [401, "The email or the password is wrong."],
  [429, "Too many attempts."],
  [500, "Sign-in did not work."],
])("explains a %i answer and keeps the email", async (status, message) => {
  signInStatus = status;
  renderRoute("/sign-in");
  await submit();
  expect(await screen.findByRole("alert")).toHaveTextContent(message);
  expect(screen.getByLabelText("Email")).toHaveValue(student.email);
  expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", `${status === 400}`);
});

it("signs in while the first request for the user is still running", async () => {
  vi.mocked(fetch).mockReturnValueOnce(new Promise(() => {}));
  renderRoute("/sign-in");
  await submit();
  expect(await screen.findByText("Ada")).toBeVisible();
});
