import { useEffect, useMemo, useRef, useState } from "react";
import {
  parseAsArrayOf,
  parseAsString,
  parseAsStringLiteral,
  parseAsInteger,
  useQueryState,
} from "nuqs";
import {
  ChartNoAxesCombined,
  ChartBar,
  ChartLine,
  Download,
  Github,
  SlidersHorizontal,
} from "lucide-react";
import { downloadChartImage } from "@tanstack/charts/export";
import { BenchmarkChart } from "./BenchmarkChart";
import { EngineCheckboxes } from "./EngineCheckboxes";
import { OS, Kind, REPO_URL } from "./constants";
import { EngineLabel } from "./EngineLogo";
import { comparableRuns, format, getNames, latest, suiteVersion } from "./data";
import type { DataItem } from "./types";
import "@fontsource-variable/inter/index.css";
import "./style.css";

const platforms = {
  ubuntu: "Ubuntu",
  windows: "Windows",
  "macos-arm64": "macOS ARM64",
};
const metric = parseAsStringLiteral(Kind).withDefault("Score");
const date = (time: number | Date) =>
  new Date(time).toLocaleDateString("en-GB", { dateStyle: "medium" });

export default function App() {
  const [os, setOs] = useQueryState(
    "os",
    parseAsStringLiteral(OS).withDefault("ubuntu"),
  );
  const [kind, setKind] = useQueryState("kind", metric);
  const [sort, setSort] = useQueryState("sort", metric);
  const [chart, setChart] = useQueryState(
    "chart",
    parseAsStringLiteral(["trend", "ranking"] as const).withDefault("trend"),
  );
  const [count, setCount] = useQueryState(
    "maxCount",
    parseAsInteger.withDefault(60),
  );
  const [selection, setSelection] = useQueryState(
    "selectEngines",
    parseAsArrayOf(parseAsString),
  );
  const [{ data, platform }, setDataset] = useState<{
    data: DataItem[];
    platform: typeof os;
  }>({ data: [], platform: os });
  const switching = platform !== os;
  const [error, setError] = useState(false);
  const [open, setOpen] = useState(false);
  const plot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    setError(false);
    fetch(os + ".json", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((items) => {
        if (!items.length) throw Error();
        if (!controller.signal.aborted) setDataset({ data: items, platform: os });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setDataset({ data: [], platform: os });
          setError(true);
        }
      });
    return () => controller.abort();
  }, [os]);
  const history = useMemo(() => comparableRuns(data, kind), [data, kind]);
  const engines = useMemo(() => {
    const last = data.at(-1)?.data[sort];
    return getNames(history).sort(
      (a, b) => Number(last?.[b] || 0) - Number(last?.[a] || 0),
    );
  }, [data, history, sort]);
  useEffect(() => {
    if (engines.length && selection === null) setSelection(engines.slice(0, 3));
  }, [engines, selection, setSelection]);
  const selected = useMemo(
    () => [...new Set(selection ?? [])].filter((n) => engines.includes(n)),
    [selection, engines],
  );
  const rows = useMemo(
    () => latest(history, selected, kind),
    [history, selected, kind],
  );
  const runs = history.slice(-Math.max(2, count));
  const ranking = chart === "ranking";
  const max = rows[0]?.value;
  return (
    <>
      <header>
        <div className="row wrap">
          <span className="brand">
            <ChartNoAxesCombined />
          </span>
          <h1>JS Engine Benchmarks</h1>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub repository"
          >
            <Github /> <span>GitHub</span>
          </a>
        </div>
      </header>
      <main className="wrap">
        <div className={open ? "sidebar open" : "sidebar"} inert={switching}>
          <EngineCheckboxes
            engines={engines}
            selected={selected}
            onChange={setSelection}
            sort={sort}
            onSort={(value) => setSort(value as typeof sort)}
          />
        </div>
        <article>
          <div className="row toolbar">
            {" "}
            <button
              className="mobile"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              <SlidersHorizontal /> Engines ({selected.length})
            </button>
            <label>
              Platform
              <select
                value={os}
                onChange={(e) => setOs(e.target.value as typeof os)}
              >
                {OS.map((k) => (
                  <option value={k} key={k}>
                    {platforms[k]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Metric
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as typeof kind)}
              >
                {Kind.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            {!ranking && (
              <label>
                History
                <select
                  value={count}
                  onChange={(e) => setCount(+e.target.value)}
                >
                  {[20, 40, 60, 80, 100].map((n) => (
                    <option value={n} key={n}>
                      Last {n} runs
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="switch">
              <button aria-pressed={!ranking} onClick={() => setChart("trend")}>
                <ChartLine />
                Trend
              </button>
              <button
                aria-pressed={ranking}
                onClick={() => setChart("ranking")}
              >
                <ChartBar />
                Ranking
              </button>
            </div>
          </div>
          <section className="chart-panel" aria-busy={switching}>
            {switching && data.length > 0 && (
              <span role="status" className="platform-status">
                Loading {platforms[os]}…
              </span>
            )}
            {error ? (
              <p role="alert">
                Couldn’t load benchmark data.{" "}
                <button onClick={() => location.reload()}>Retry</button>
              </p>
            ) : !runs.length ? (
              <p className="empty">Loading benchmarks…</p>
            ) : (
              <div inert={switching}>
                <div className="row heading">
                  <div>
                    <h2>
                      {kind} {ranking ? "ranking" : "over time"}
                    </h2>
                    <p>
                      {["Score", "Score/MB", "Time(s)"].includes(kind) &&
                        `Suite v${suiteVersion(runs[0])} · `}
                      {ranking
                        ? "Latest available results"
                        : date(runs[0].time) + " – " + date(runs.at(-1)!.time)}
                    </p>
                  </div>
                  <button
                    title="Download chart"
                    aria-label="Download chart"
                    disabled={!rows.length}
                    onClick={() => {
                      const svg = plot.current?.querySelector("svg");
                      if (svg)
                        void downloadChartImage(
                          svg,
                          os + "-" + chart + ".png",
                          {
                            background: getComputedStyle(
                              document.body,
                            ).getPropertyValue("--paper"),
                            scale: 2,
                          },
                        );
                    }}
                  >
                    <Download />
                  </button>
                </div>
                <div className="legend">
                  {selected.map((name) => (
                    <button
                      key={name}
                      title={"Remove " + name}
                      onClick={() =>
                        setSelection(selected.filter((n) => n !== name))
                      }
                    >
                      <EngineLabel name={name} />
                    </button>
                  ))}
                </div>
                <div ref={plot} className="plot">
                  <BenchmarkChart
                    runs={runs}
                    names={selected}
                    rows={rows}
                    ranking={ranking}
                    kind={kind}
                  />
                </div>
              </div>
            )}
          </section>
          {!!rows.length && (
            <section className="results" inert={switching}>
              <h2>Latest results</h2>
              <div>
                <table>
                  <thead>
                    <tr>
                      <th>Engine</th>
                      <th>Version</th>
                      <th>Run date</th>
                      <th>{kind}</th>
                      <th>Of highest</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((d) => (
                      <tr key={d.name}>
                        <th>
                          <EngineLabel name={d.name} />
                        </th>
                        <td>{d.version || "—"}</td>
                        <td>{date(d.time)}</td>
                        <td>{format(kind, d.value)}</td>
                        <td>
                          {max ? ((100 * d.value) / max).toFixed(1) + "%" : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </article>
      </main>
    </>
  );
}
