export const REPO_URL = "https://github.com/ahaoboy/js-engine-benchmark";

export const OS = [
  "ubuntu",
  "windows",
  "macos-arm64",
] as const;

export const Kind = [
  "Total size",
  "Exe size",
  "Dll size",
  "Richards",
  "DeltaBlue",
  "Crypto",
  "RayTrace",
  "EarleyBoyer",
  "RegExp",
  "RegExpResults",
  "Splay",
  "NavierStokes",
  "SplayPayload",
  "RayTraceFrames",
  "Score",
  "Score/MB",
  "Time(s)",
] as const;
