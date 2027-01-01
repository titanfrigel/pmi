import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import { Button } from "../../components/ui/button.tsx";
import { api } from "../../lib/api.ts";
import { userQuery, useUser } from "./user.ts";

/** The signed-in user's name with a sign-out button, or a link to the sign-in page. */
export function AccountMenu() {
  const { data: user, isPending } = useUser();
  const queryClient = useQueryClient();
  const signOut = useMutation({
    mutationFn: async () => {
      const { response } = await api.POST("/api/auth/sign-out");
      if (!response.ok) throw new Error(`POST /api/auth/sign-out: ${response.status}`);
    },
    onSuccess: async () => {
      // A request still running would bring the user back.
      await queryClient.cancelQueries(userQuery);
      // The button disappears: keep the focus on the page.
      document.getElementById("main")?.focus();
      queryClient.setQueryData(userQuery.queryKey, null);
    },
  });

  if (isPending) return null;
  if (!user) {
    return (
      <Button asChild variant="outline">
        <Link to="/sign-in">Sign in</Link>
      </Button>
    );
  }
  return (
    <>
      <span>{user.name}</span>
      <Button variant="outline" onClick={() => signOut.mutate()}>
        Sign out
      </Button>
      {signOut.isError && <p role="alert">You are still signed in. Try again.</p>}
    </>
  );
}
