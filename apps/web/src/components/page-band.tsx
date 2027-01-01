import type { ReactNode } from "react";
import { PairsMotif } from "./pairs-motif.tsx";

interface PageBandProps {
  title: string;
  lead: string;
  /** Buttons or links under the lead: one primary action at most. */
  children?: ReactNode;
}

/** The navy band that opens every page, with its level-1 heading. */
export function PageBand({ title, lead, children }: PageBandProps) {
  return (
    <div className="on-ink overflow-hidden">
      <div className="page-width grid items-center gap-10 pt-8 pb-12 md:grid-cols-[3fr_2fr] md:pt-16 md:pb-20">
        <div>
          <h1 className="font-display text-display-l text-balance md:text-display-xl">{title}</h1>
          <p className="mt-4 max-w-prose text-body-l text-muted-foreground">{lead}</p>
          {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
        </div>
        <PairsMotif />
      </div>
    </div>
  );
}
