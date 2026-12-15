import type { DataItem } from "./types";
import { humanSize } from "./tool";

const colours = new Map(
  Object.entries({
    v8: "#3674ed",
    JavaScriptCore: "#e06729",
    lo: "#009982",
    bare: "#9462de",
    node: "#609634",
    deno: "#d44179",
    bun: "#bd8b15",
    spidermonkey: "#119bc3",
  }),
);

// A name always maps to the same colour, even for new or retired engines.
export function colour(name: string) {
  let hash = 2166136261;
  for (const char of name)
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return (
    colours.get(name) ??
    `hsl(${(hash >>> 0) % 360} 62% ${41 + ((hash >>> 10) % 14)}%)`
  );
}

export function format(kind: string, value: number) {
  if (kind.endsWith(" size")) return humanSize(value) + "B";
  return value.toLocaleString("en-US") + (kind === "Time(s)" ? " s" : "");
}

export function getNames(data: DataItem[]) {
  const names = new Set<string>();
  for (const run of data) {
    for (const [name, score] of Object.entries(run.data.Score)) {
      if (+score) names.add(name);
    }
  }
  return [...names];
}

export function reading(run: DataItem, name: string, kind: string) {
  const raw = run.data[kind]?.[name];
  const value = Number(raw);
  return {
    name,
    time: new Date(run.time),
    version: run.data.Version?.[name] || "",
    value:
      Number.isFinite(value) &&
      (value > 0 || (raw === 0 && kind.endsWith(" size")))
        ? value
        : null,
  };
}

// The ninth workload changes the composite and total runtime. Keep older
// runs for individual metrics, but never rank an old score against a new one.
export function comparableRuns(data: DataItem[], kind: string) {
  if (kind !== "Score" && kind !== "Score/MB" && kind !== "Time(s)") return data;
  const current = data.filter((run) => "RegExpResults" in run.data);
  return current.length ? current : data;
}

export function latest(data: DataItem[], names: string[], kind: string) {
  return names
    .flatMap((name) => {
      for (let i = data.length - 1; i >= 0; i--) {
        const point = reading(data[i], name, kind);
        if (point.value !== null) return [{ ...point, value: point.value }];
      }
      return [];
    })
    .sort((a, b) => b.value - a.value);
}
