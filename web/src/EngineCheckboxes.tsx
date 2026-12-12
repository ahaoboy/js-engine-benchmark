import { EngineLogo } from "./EngineLogo";
import { useState } from "react";
import { Search, ArrowUpRight, ChevronDown } from "lucide-react";
import metadata from "../../info.json";
import { colour } from "./data";
import { Kind } from "./constants";
import type { EngineInfo } from "./types";

const info = new Map<string, EngineInfo>(
  metadata.map((item) => [item.name, item]),
);

export function EngineCheckboxes({
  engines,
  selected,
  onChange,
  sort,
  onSort,
}: {
  engines: string[];
  selected: string[];
  onChange: (names: string[]) => void;
  sort: string;
  onSort: (sort: string) => void;
}) {
  const [query, setQuery] = useState("");
  const languages = new Map<string, string[]>();
  for (const name of engines) {
    const lang = info.get(name)?.lang;
    if (lang) languages.set(lang, [...(languages.get(lang) ?? []), name]);
  }
  const visible = engines.filter((name) =>
    name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  function toggle(group: string[]) {
    if (group.every((n) => selected.includes(n)))
      onChange(selected.filter((n) => !group.includes(n)));
    else onChange([...new Set([...selected, ...group])]);
  }
  return (
    <aside>
      <div className="row">
        <h2>
          Engines <small>{selected.length}</small>
        </h2>
        <button onClick={() => onChange(engines)}>Select all</button>
        <button onClick={() => onChange([])}>Clear</button>
      </div>
      <label className="search">
        <Search />
        <input
          type="search"
          placeholder="Search engines"
          aria-label="Search engines"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="row filters">
        <label>
          Sort by
          <select value={sort} onChange={(e) => onSort(e.target.value)}>
            {Kind.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <details>
          <summary>
            Language <ChevronDown />
          </summary>
          <div className="languages">
            {[...languages].map(([lang, names]) => (
              <label key={lang}>
                <input
                  type="checkbox"
                  checked={names.every((n) => selected.includes(n))}
                  onChange={() => toggle(names)}
                />
                {lang === "cplusplus" ? "C++" : lang} ({names.length})
              </label>
            ))}
          </div>
        </details>
      </div>
      <div className="list">
        {visible.map((name) => {
          const item = info.get(name);
          return (
            <div className="engine" key={name}>
              <label>
                <input
                  type="checkbox"
                  style={{ accentColor: colour(name) }}
                  checked={selected.includes(name)}
                  onChange={() => toggle([name])}
                />
                <EngineLogo name={name} />
                <span className="engine-name" title={name}>
                  {name}
                </span>
              </label>
              {item?.url && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={"Open " + name + " repository"}
                >
                  <ArrowUpRight />
                </a>
              )}
            </div>
          );
        })}
        {!visible.length && <p>No matching engines</p>}
      </div>
    </aside>
  );
}
