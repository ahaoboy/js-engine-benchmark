import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join, resolve, basename } from "path";
import { Fmt, encode, File } from '@easy-install/easy-archive'

const distPath = resolve("./dist");
const codeRoot = resolve("./v8-v7");
const runPath = join(codeRoot, "run.js");

if (!existsSync(distPath)) {
  mkdirSync(distPath);
}

// Parse all load() calls and read their source files
const runContent = readFileSync(runPath, "utf8");
const loadRegex = /load\('([^']+)'\);/g;
const loadMatches = [...runContent.matchAll(loadRegex)];

const fileContents: Record<string, string> = {};
for (const match of loadMatches) {
  const name = match[1];
  fileContents[name] = readFileSync(join(codeRoot, name), "utf8");
}

// Extract the runner code after the last load() call
const lastLoadMatch = loadMatches[loadMatches.length - 1];
const lastLoadEnd =
  (lastLoadMatch.index ?? 0) + lastLoadMatch[0].length;
const runnerCode = runContent.slice(lastLoadEnd);

// 1. Inline all dependencies → dist/run.js
let fullRun = runContent;
for (const match of loadMatches) {
  fullRun = fullRun.replace(match[0], fileContents[match[1]]);
}
writeFileSync(join(distPath, "run.js"), fullRun);
console.log("✓ Generated dist/run.js (all tests)");

// 2. Separate base.js from individual test suites
const baseName = "base.js";
const testNames = loadMatches
  .map((m) => m[1])
  .filter((name) => name !== baseName);

// 3. Generate standalone files: base.js + one test + runner
const dependencies: Record<string, string> = {
  "splay-payload.js": "splay.js",
  "raytrace-frames.js": "raytrace.js",
};
for (const testName of testNames) {
  const dependency = dependencies[testName];
  const testBaseName = basename(testName, ".js");
  const individualContent = [
    fileContents[baseName],
    // Reuse definitions without running the dependency's own benchmark.
    ...(dependency
      ? [fileContents[dependency], "BenchmarkSuite.suites.length = 0;"]
      : []),
    fileContents[testName],
    runnerCode,
  ].join("\n");
  const outPath = join(distPath, `${testBaseName}.js`);
  writeFileSync(outPath, individualContent);
  console.log(`✓ Generated dist/${testBaseName}.js`);
}

// 4. Package run.js + all standalone tests into a zip archive
const zipName = "v7v8.zip";
const zipFiles = [
  "run.js",
  ...testNames,
].map(i => new File(
  i, readFileSync(join(distPath, i)), null, false, null
));

const buf = encode(Fmt.Zip, zipFiles)

if (buf) {
  writeFileSync(join(distPath, zipName), buf);
}
console.log(`✓ Generated dist/${zipName}`);
