import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Navigate } from "react-router";
import { PageBand } from "../../components/page-band.tsx";
import { TextField } from "../../components/text-field.tsx";
import { Button } from "../../components/ui/button.tsx";
import { Card } from "../../components/ui/card.tsx";
import { FieldError } from "../../components/ui/field.tsx";
import { api } from "../../lib/api.ts";
import { userQuery, useUser } from "./user.ts";

const failed = "Sign-in did not work. Try again in a few minutes.";
const incompleteEmail = {
  message: "The email is not complete.",
  fix: "Enter it in full, such as name@school.example.",
};
const problems: Record<number, string | typeof incompleteEmail> = {
  400: incompleteEmail,
  401: "The email or the password is wrong. Check both, then try again.",
  429: "Too many attempts. Wait 10 seconds, then try again.",
};

export function SignInPage() {
  const { data: user } = useUser();
  const queryClient = useQueryClient();
  /** Gives the problem to show, if any. */
  const signIn = useMutation({
    mutationFn: async (form: FormData) => {
      const body = { email: `${form.get("email")}`, password: `${form.get("password")}` };
      const { response } = await api.POST("/api/auth/sign-in/email", { body });
      if (response.status !== 204) return problems[response.status] ?? failed;
      // A request from before the sign-in would say that nobody is signed in.
      await queryClient.cancelQueries(userQuery);
      return (await queryClient.fetchQuery(userQuery)) ? undefined : failed;
    },
  });
  if (user) return <Navigate to="/" replace />;

  const problem = signIn.isError ? failed : signIn.data;
  return (
    <>
      <PageBand compact title="Sign in" lead="Use the email and password of your account." />
      <div className="page-width py-8">
        <Card className="max-w-md px-6">
          <form
            className="grid gap-6"
            onSubmit={(event) => {
              event.preventDefault();
              if (!signIn.isPending) signIn.mutate(new FormData(event.currentTarget));
            }}
          >
            <TextField
              label="Email"
              name="email"
              type="email"
              autoComplete="username"
              required
              error={typeof problem === "object" ? problem : undefined}
            />
            <TextField
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
            {typeof problem === "string" && <FieldError>Error: {problem}</FieldError>}
            <Button type="submit">Sign in</Button>
          </form>
        </Card>
      </div>
    </>
  );
}
