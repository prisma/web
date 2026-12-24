import "./visuals.css";

type Bar = { name: string; value: number; label: string };
type Chart = { title: string; hint: string; bars: Bar[] };

const CHARTS: Chart[] = [
  {
    title: "Requests per second",
    hint: "Higher is better",
    bars: [
      { name: "PostgreSQL driver", value: 14579, label: "14,579" },
      { name: "Prisma ORM 8", value: 13336, label: "13,336" },
      { name: "Prisma 7", value: 9393, label: "9,393" },
    ],
  },
  {
    title: "99% of requests finish within",
    hint: "Lower is better",
    bars: [
      { name: "PostgreSQL driver", value: 3.0, label: "3.0 ms" },
      { name: "Prisma ORM 8", value: 4.6, label: "4.6 ms" },
      { name: "Prisma 7", value: 71.4, label: "71.4 ms" },
    ],
  },
  {
    title: "Bundle size, compressed",
    hint: "Lower is better",
    bars: [
      { name: "Prisma ORM 8", value: 268.5, label: "270 KB" },
      { name: "Prisma 7", value: 1352, label: "1.3 MB" },
    ],
  },
];

/** Speed and bundle size, from the benchmark run of 21 December 2026. */
export function SpeedAndSize() {
  return (
    <figure className="o8 not-prose">
      <div className="o8-card o8-charts">
        {CHARTS.map((chart) => {
          const max = Math.max(...chart.bars.map((bar) => bar.value));
          return (
            <section key={chart.title} className="o8-chart">
              <div className="o8-chart-head">
                <h3>{chart.title}</h3>
                <p>{chart.hint}</p>
              </div>
              <dl>
                {chart.bars.map((bar) => (
                  <div key={bar.name} className="o8-chart-row">
                    <dt>{bar.name}</dt>
                    <dd data-ours={bar.name === "Prisma ORM 8" ? "" : undefined}>
                      <span
                        style={{
                          width: `calc((100% - 4.75rem) * ${bar.value / max} * var(--grown, 1))`,
                        }}
                      />
                      {bar.label}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          );
        })}
        <p className="o8-chart-note">
          A mix of single records, records with their relations, and paged lists, on PostgreSQL.
          Prisma ORM 8 ran prepared queries built with the SQL query builder, and Prisma 7 used
          client methods such as <code>findMany</code>. Latency was measured at 6,000 to 7,000
          requests per second. This was one run on a laptop, with a release candidate.
        </p>
      </div>
    </figure>
  );
}
