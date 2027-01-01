import { Link } from "react-router";
import { PageBand } from "../components/page-band.tsx";
import { Button } from "../components/ui/button.tsx";

export function NotFoundPage() {
  return (
    <PageBand
      title="Page not found"
      lead="The page you asked for does not exist. Check the address, or start again from the home page."
    >
      <Button asChild size="lg">
        <Link to="/">Back to the home page</Link>
      </Button>
    </PageBand>
  );
}
