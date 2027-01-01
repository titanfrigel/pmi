import { Link } from "react-router";
import { PageBand } from "../components/page-band.tsx";
import { Button } from "../components/ui/button.tsx";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card.tsx";

const steps = [
  {
    title: "Rank five destinations",
    text: "Put first the place you want most. You can change your wishes until they close.",
  },
  {
    title: "The school assigns the places",
    text: "Your profile is checked against what each university asks for and the places it has.",
  },
  {
    title: "Read your result",
    text: "You see where you are going, and why you did not get the wishes you ranked higher.",
  },
];

export function HomePage() {
  return (
    <>
      <PageBand
        title="Find your place."
        lead="Choose where you will spend your fourth year abroad."
      >
        <Button asChild size="lg">
          <Link to="/destinations">Browse destinations</Link>
        </Button>
      </PageBand>
      <div className="page-width py-10 md:py-14">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>How places are given</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="grid gap-8 md:grid-cols-3">
              {steps.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span
                    aria-hidden="true"
                    className="flex size-11 shrink-0 items-center justify-center rounded-md bg-brand-tint font-display text-heading-2 text-notice-text"
                  >
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="font-display text-heading-3">{step.title}</h3>
                    <p className="mt-1 text-muted-foreground">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
