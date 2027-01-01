const rows = [20, 70, 120, 170];
/** The row on the right that each row on the left is paired with. */
const pairs = [2, 0, 3, 1];

/** The pairs of the logo, enlarged: students on the left, universities on the right. Decorative. */
export function PairsMotif() {
  return (
    <svg
      viewBox="0 0 400 190"
      aria-hidden="true"
      className="hidden w-full text-on-ink md:block"
      fill="currentColor"
    >
      {rows.map((y, index) => {
        const target = rows[pairs[index] ?? 0];
        return (
          <g key={y}>
            <line
              x1="21"
              y1={y}
              x2="379"
              y2={target}
              stroke="currentColor"
              strokeWidth="3"
              opacity="0.2"
            />
            <circle cx="12" cy={y} r="9" className="text-on-ink-muted" opacity="0.5" />
            <circle cx="388" cy={y} r="9" className="fill-brand-on-ink" />
          </g>
        );
      })}
    </svg>
  );
}
