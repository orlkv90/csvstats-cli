import test from "node:test";
import assert from "node:assert/strict";

import { computeStats, parseDelimited } from "../src/csvstats.ts";
import { formatJson, formatTable } from "../src/format.ts";
import { parseArgs, run } from "../src/cli.ts";

const SAMPLE = [
  "status,bytes,upstream",
  "200,512,",
  "404,0,-",
  "200,1024,10.0.0.7",
  "",
].join("\n");

test("parses quoted fields with embedded commas", () => {
  const rows = parseDelimited('a,b\n"x,y",2\n', ",");
  assert.deepEqual(rows, [["a", "b"], ["x,y", "2"]]);
});

test("keeps doubled quotes inside quoted fields", () => {
  const rows = parseDelimited('msg\n"say ""hi"""\n', ",");
  assert.deepEqual(rows, [["msg"], ['say "hi"']]);
});

test("counts rows, columns and nulls", () => {
  const stats = computeStats(SAMPLE);
  assert.equal(stats.rowCount, 3);
  assert.equal(stats.columnCount, 3);
  assert.equal(stats.columns[2].name, "upstream");
  assert.equal(stats.columns[2].nullCount, 2);
});

test("tracks numeric ranges per column", () => {
  const stats = computeStats(SAMPLE);
  const bytes = stats.columns[1];
  assert.equal(bytes.numericCount, 3);
  assert.equal(bytes.min, 0);
  assert.equal(bytes.max, 1024);
});

test("formats a padded table with a summary line", () => {
  const output = formatTable(computeStats(SAMPLE));
  assert.match(output, /column\s+nulls\s+numeric\s+min \.\. max/);
  assert.match(output, /rows: 3  columns: 3/);
});

test("formats json output", () => {
  const parsed = JSON.parse(formatJson(computeStats(SAMPLE)));
  assert.equal(parsed.columns.length, 3);
});

test("defaults the cli options", () => {
  const options = parseArgs(["access.csv"]);
  if (options === null) {
    throw new Error("expected options");
  }
  assert.equal(options.delimiter, ",");
  assert.equal(options.json, false);
  assert.deepEqual(options.nullTokens, []);
});

test("rejects unknown flags", () => {
  assert.throws(() => parseArgs(["--nope", "access.csv"]), /unknown option/);
});

test("returns 1 when the file is missing", () => {
  assert.equal(run(["/tmp/does-not-exist-csvstats.csv"]), 1);
});
