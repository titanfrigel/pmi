import { type ReactNode, useEffect } from "react";
import { cn } from "../lib/utils.ts";
import { PairsMotif } from "./pairs-motif.tsx";

interface PageBandProps {
  title: string;
  lead: string;
  /** A lower band without the motif, so that a list or a record starts higher on the page. */
  compact?: boolean;
  /** Buttons or links under the lead: one primary action at most. */
  children?: ReactNode;
}

/** The navy band that opens every page, with its level-1 heading, which also names the browser tab. */
export function PageBand({ title, lead, compact = false, children }: PageBandProps) {
  useEffect(() => {
    document.title = `${title.replace(/\.$/, "")} | Gale Institute`;
  }, [title]);

  return (
    <div className="on-ink overflow-hidden">
      <div
        className={cn(
          "page-width grid items-center gap-10 pt-8 pb-12",
          !compact && "md:grid-cols-[3fr_2fr] md:pt-16 md:pb-20",
        )}
      >
        <div>
          <h1
            className={cn(
              "font-display text-balance",
              compact ? "text-heading-1 md:text-display-l" : "text-display-l md:text-display-xl",
            )}
          >
            {title}
          </h1>
          <p className="mt-4 max-w-prose text-body-l text-muted-foreground">{lead}</p>
          {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
        </div>
        {!compact && <PairsMotif />}
      </div>
    </div>
  );
}
