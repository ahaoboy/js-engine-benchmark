import { colour } from "./data";

const logos = new Map(
  Object.entries(
    import.meta.glob<string>("./logos/*.{svg,png,jpeg,ico}", {
      eager: true,
      query: "?url",
      import: "default",
    }),
  ).map(([file, url]) => [
    file.slice("./logos/".length, file.lastIndexOf(".")),
    url,
  ]),
);

const initials = new Map(
  Object.entries({
    ChakraCore: "CC",
    quickjs: "QJ",
    rquickjs: "RQ",
    "quickjs-emscripten": "QE",
    "quickjs-oxide": "QO",
    goja: "GJ",
    spiderfire: "SF",
    jint: "JI",
    zjs: "ZJ",
    es5: "E5",
    es6: "E6",
  }),
);

const darkMarks = new Set([
  "ant",
  "bare",
  "boa",
  "deno",
  "duktape",
  "graaljs",
  "primjs",
  "lo",
  "mujs",
  "xst",
]);

export function EngineLogo({ name }: { name: string }) {
  const base = name.replace(/-(pgo|one)$/, "");
  const src = logos.get(base);
  return (
    <span className="engine-logo" aria-hidden="true">
      {src ? (
        <img
          src={src}
          data-monochrome={darkMarks.has(base) || undefined}
          alt=""
          width="18"
          height="18"
          loading="lazy"
        />
      ) : (
        (initials.get(base) ?? base.slice(0, 2).toUpperCase())
      )}
    </span>
  );
}

export function EngineLabel({ name }: { name: string }) {
  return (
    <span className="engine-label">
      <i style={{ background: colour(name) }} />
      <EngineLogo name={name} />
      {name}
    </span>
  );
}
