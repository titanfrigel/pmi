import type { ReactNode } from "react";
import { useOutletContext, useParams } from "react-router";
import { PageBand } from "../../components/page-band.tsx";
import { Button } from "../../components/ui/button.tsx";
import { Card, CardTitle } from "../../components/ui/card.tsx";
import { cn } from "../../lib/utils.ts";
import { NotFoundPage } from "../../pages/not-found-page.tsx";
import { type Destination, formatEuros, formatLevels } from "./destination.ts";

/** Plain text when there is no address. */
function TextLink({ href, text }: { href: string | null; text: string }) {
  if (!href) return <span>{text}</span>;
  return (
    <a
      href={href}
      className="inline-flex min-h-11 min-w-11 items-center text-primary-strong underline underline-offset-4"
    >
      {text}
    </a>
  );
}

const toLinks = (urls: string[]) =>
  urls.map((url) => (
    <TextLink key={url} href={url} text={new URL(url).hostname.replace("www.", "")} />
  ));

function Photo({ url, alt, author, license, licenseUrl, page }: Destination["photos"]["campus"]) {
  return (
    <figure>
      <img
        // Wikimedia also serves 960 px. The URLs without a width are originals of 1,920 px or less.
        src={url.replace("/1920px-", "/960px-")}
        alt={alt}
        className="aspect-3/2 w-full rounded-xl bg-border object-cover"
      />
      <figcaption className="flex flex-wrap items-center gap-x-3 text-caption text-muted-foreground">
        <span>Photo: {author}</span>
        <TextLink href={licenseUrl} text={license} />
        <TextLink href={page} text="Wikimedia Commons" />
      </figcaption>
    </figure>
  );
}

interface SectionProps {
  title: string;
  text: string;
  facts: [term: string, value: ReactNode][];
  className?: string;
}

function Section({ title, text, facts, className }: SectionProps) {
  return (
    <Card className={cn("gap-4 px-6", className)}>
      <CardTitle>
        <h2>{title}</h2>
      </CardTitle>
      <p className="max-w-prose">{text}</p>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(14rem,100%),1fr))] gap-x-8 gap-y-4">
        {facts.map(([term, value]) => (
          <div key={term}>
            <dt className="text-body-s font-semibold">{term}</dt>
            <dd className="flex flex-wrap gap-x-4">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

export function DestinationPage() {
  const { slug } = useParams();
  const destination = useOutletContext<Destination[]>().find((d) => d.slug === slug);
  if (!destination) return <NotFoundPage />;

  const { location, costOfLiving, photos, sources, fictional } = destination;
  const coordinates = `${location.latitude}, ${location.longitude}`;
  const { requirements, stay, extraFeesEurPerYear: fees } = fictional;
  return (
    <>
      <PageBand compact title={destination.name} lead={`${location.city}, ${location.country}`}>
        <Button asChild variant="outline">
          <a href={destination.website}>Visit the university website</a>
        </Button>
      </PageBand>
      <div className="page-width grid gap-6 py-8 lg:grid-cols-[2fr_1fr]">
        <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:col-span-2">
          <Photo {...photos.campus} />
          <Photo {...photos.city} />
        </div>
        <Section
          title="The university and the city"
          text={destination.description}
          facts={[
            ["Fields taught", destination.fieldsTaught.join(", ")],
            ["Taught in", destination.teachingLanguages.join(", ")],
            ["Local life", destination.localLife],
            [
              "GPS coordinates",
              <TextLink key="gps" href={sources.coordinates} text={coordinates} />,
            ],
            ["Sources", toLinks([sources.identity, ...sources.description])],
          ]}
        />
        <Section
          title={`Cost of living: ${formatEuros(costOfLiving.monthlyTotalEur)} a month`}
          text="An estimate for one student, from national price levels. Large cities can cost more."
          facts={[
            ["Housing", formatEuros(costOfLiving.housingEur)],
            ["Food", formatEuros(costOfLiving.foodEur)],
            ["Transport", formatEuros(costOfLiving.transportEur)],
            ["Sources", toLinks(sources.costOfLiving)],
          ]}
        />
        <Section
          title="Exchange conditions (fictional)"
          text="We invented these conditions for an educational project. The university has not agreed to them."
          className="border-transparent bg-brand-tint text-notice-text lg:col-span-2"
          facts={[
            ["Seats", fictional.seats],
            ["Minimum GPA", `${requirements.gpa.toFixed(1)} out of 4.0`],
            ["Minimum language level", formatLevels(requirements)],
            ["Length of stay", stay.duration],
            ["Period", stay.period],
            ["Extra fees", fees ? `${formatEuros(fees)} a year` : "None"],
          ]}
        />
      </div>
    </>
  );
}
