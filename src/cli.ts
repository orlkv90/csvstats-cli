import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { computeStats, DEFAULT_NULL_TOKENS } from "./csvstats.ts";
import { formatJson, formatTable } from "./format.ts";

export type CliOptions = {
  file: string;
  delimiter: string;
  nullTokens: string[];
  json: boolean;
};

export const USAGE = [
  "usage: csvstats <file.csv> [options]",
  "",
  "options:",
  "  --delimiter <char>     field separator, default is a comma",
  "  --null-token <value>   extra value treated as null, repeatable",
  "  --json                 print the stats object as json",
  "  -h, --help             print this message",
].join("\n");

export function parseArgs(argv: string[]): CliOptions | null {
  const nullTokens: string[] = [];
  let delimiter = ",";
  let json = false;
  let file = "";

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "-h" || arg === "--help") {
      return null;
    }
    if (arg === "--json") {
      json = true;
      continue;
    }
    if (arg === "--delimiter" || arg === "--null-token") {
      const value = argv[index + 1];
      if (value === undefined || value === "") {
        throw new Error(`${arg} needs a value`);
      }
      if (arg === "--delimiter") {
        delimiter = value;
      } else {
        nullTokens.push(value);
      }
      index += 1;
      continue;
    }
    if (arg.startsWith("-")) {
      throw new Error(`unknown option: ${arg}`);
    }
    if (file !== "") {
      throw new Error("only one input file is supported");
    }
    file = arg;
  }

  if (file === "") {
    throw new Error("missing input file");
  }

  return { file, delimiter, nullTokens, json };
}

export function run(argv: string[]): number {
  let options: CliOptions | null = null;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(`csvstats: ${(error as Error).message}`);
    console.error(USAGE);
    return 2;
  }

  if (options === null) {
    console.log(USAGE);
    return 0;
  }

  let text = "";
  try {
    text = readFileSync(resolve(options.file), "utf8");
  } catch {
    console.error(`csvstats: cannot read ${options.file}`);
    return 1;
  }

  const stats = computeStats(text, {
    delimiter: options.delimiter,
    nullTokens: [...DEFAULT_NULL_TOKENS, ...options.nullTokens],
  });

  console.log(options.json ? formatJson(stats) : formatTable(stats));
  return 0;
}

const entry = process.argv[1];
if (entry !== undefined && resolve(entry) === resolve(new URL(import.meta.url).pathname)) {
  process.exitCode = run(process.argv.slice(2));
}
