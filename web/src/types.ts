export type DataItem = {
  time: number;
  data: Record<string, Record<string, string | number>>;
};

/** One entry of the repository's info.json. */
export type EngineInfo = {
  name: string;
  url?: string;
  install?: string;
  bin?: string;
  subcmd?: string;
  description?: string;
  lang?: string;
};
