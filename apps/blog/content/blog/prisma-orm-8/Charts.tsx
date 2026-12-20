import "./visuals.css";

type Bar = { name: string; value: number; label: string };
type Chart = { title: string; hint: string; bars: Bar[]; placeholder: string };

const CHARTS: Chart[] = [
  {
    title: "Requests per second",
    hint: "Higher is better",
    placeholder: "June figures",
    bars: [
      { name: "PostgreSQL driver", value: 14350, label: "14,350" },
      { name: "Prisma ORM 8", value: 12500, label: "12,500" },
      { name: "Prisma 7", value: 8300, label: "8,300" },
    ],
  },
  {
    title: "99% of requests finish within",
    hint: "Lower is better",
    placeholder: "June figures",
    bars: [
      { name: "PostgreSQL driver", value: 4.3, label: "4.3 ms" },
      { name: "Prisma ORM 8", value: 8.9, label: "8.9 ms" },
      { name: "Prisma 7", value: 116.7, label: "116.7 ms" },
    ],
  },
  {
    title: "Bundle size, compressed",
    hint: "Lower is better",
    placeholder: "Measure again",
    bars: [
      { name: "Prisma ORM 8", value: 300, label: "300 KB" },
      { name: "Prisma 7", value: 1700, label: "1.7 MB" },
    ],
  },
];

/** Speed and bundle size. Charts marked as placeholders use June's figures. */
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
                <span className="o8-placeholder">{chart.placeholder}</span>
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
          <span className="o8-placeholder">To add</span> What was measured, and under what load.
        </p>
      </div>
    </figure>
  );
}
