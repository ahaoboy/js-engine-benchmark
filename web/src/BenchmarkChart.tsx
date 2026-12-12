import { barX, defineChart, lineY } from "@tanstack/charts";
import { Chart } from "@tanstack/charts/react/tooltip";
import { EngineLabel } from "./EngineLogo";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleUtc } from "@tanstack/charts/scales/time";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { tooltip } from "@tanstack/charts/tooltip";
import { colour, format, reading, latest } from "./data";
import type { DataItem } from "./types";

const axis = { line: false, ticks: { size: 0, padding: 10 } };
const dates = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});
const theme = {
  foreground: "var(--ink)",
  muted: "var(--ink)",
  grid: "var(--border)",
  background: "var(--paper)",
};

export function BenchmarkChart({
  runs,
  names,
  kind,
  ranking,
  rows,
}: {
  runs: DataItem[];
  names: string[];
  kind: string;
  ranking: boolean;
  rows: ReturnType<typeof latest>;
}) {
  const numeric = {
    scale: scaleLinear,
    nice: true,
    grid: { strokeOpacity: 0.85 },
    axis: {
      line: false,
      ticks: {
        ...axis.ticks,
        spacing: 70,
        format: (n: number) => format(kind, n),
      },
    },
  };
  if (ranking && rows.length) {
    const definition = defineChart({
      theme,
      marks: [
        barX(rows, {
          x: "value",
          y: "name",
          fill: (d) => colour(d.name),
          radius: 4,
          maxThickness: 30,
        }),
      ],
      scales: {
        x: numeric,
        y: { scale: () => scaleBand<string>().padding(0.25), axis },
      },
      tooltip: {
        use: tooltip,
        className: "run-tooltip",
      },
    });
    return (
      <Chart
        definition={definition}
        renderTooltipBody={({ points }) => {
          const d = points[0]?.datum;
          if (!d) return null;
          return (
            <div className="tooltip-card">
              <div className="readings">
                <div className="reading">
                  <EngineLabel name={d.name} />
                  <span>
                    {rows[0].value
                      ? ((100 * d.value) / rows[0].value).toFixed(1) + "%"
                      : "—"}
                  </span>
                  <b>{format(kind, d.value)}</b>
                </div>
              </div>
            </div>
          );
        }}
        ariaLabel={kind + " ranking"}
        height={Math.max(240, rows.length * 35 + 50)}
      />
    );
  }
  const series = names
    .map((name) => runs.map((run) => reading(run, name, kind)))
    .filter((points) => points.some((p) => p.value !== null));
  if (ranking || !series.length)
    return (
      <p className="empty">
        {names.length
          ? "No measurements for this selection."
          : "Select an engine to see its results."}
      </p>
    );
  const order = new Map(names.map((name, i) => [name, i]));
  const definition = defineChart({
    theme,
    marks: series.map((points) =>
      lineY(points, {
        id: points[0].name,
        z: "name",
        x: "time",
        y: "value",
        stroke: colour(points[0].name),
        strokeWidth: 2.4,
        points: points.filter((p) => p.value !== null).length === 1,
      }),
    ),
    scales: {
      x: {
        scale: scaleUtc().domain([runs[0].time, runs[runs.length - 1].time]),
        axis: {
          line: false,
          ticks: {
            ...axis.ticks,
            spacing: 100,
            format: (date: Date) => dates.format(date),
          },
        },
      },
      y: numeric,
    },
    focus: "group-x",
    tooltip: {
      use: tooltip,
      className: "run-tooltip",
      sticky: true,
    },
  });
  return (
    <Chart
      renderTooltipBody={({ points }) => (
        <div className="tooltip-card">
          <strong>
            {points[0]?.datum.time.toLocaleDateString("en-GB", {
              dateStyle: "medium",
            })}
          </strong>
          <div className="readings">
            {[...points]
              .sort(
                (a, b) => order.get(a.datum.name)! - order.get(b.datum.name)!,
              )
              .map(({ datum: d }) => (
                <div className="reading" key={d.name}>
                  <EngineLabel name={d.name} />
                  <span>{d.version || "—"}</span>
                  <b>{format(kind, d.value!)}</b>
                </div>
              ))}
          </div>
        </div>
      )}
      ariaLabel={kind + " over time"}
      definition={definition}
      height={355}
    />
  );
}
