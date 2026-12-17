import type { TableStats } from "./csvstats.ts";

function pad(value: string, width: number): string {
  return value.padEnd(width, " ");
}

function formatRange(min: number | null, max: number | null): string {
  if (min === null || max === null) {
    return "-";
  }
  return `${min} .. ${max}`;
}

export function formatTable(stats: TableStats): string {
  const headers = ["column", "nulls", "numeric", "min .. max"];
  const rows = stats.columns.map((column) => [
    column.name,
    String(column.nullCount),
    String(column.numericCount),
    formatRange(column.min, column.max),
  ]);
  const widths = headers.map((header, index) =>
    Math.max(header.length, ...rows.map((row) => row[index].length)),
  );
  const render = (cells: string[]): string =>
    cells.map((cell, index) => pad(cell, widths[index])).join("  ").trimEnd();

  const lines = [render(headers), ...rows.map(render)];
  lines.push(`rows: ${stats.rowCount}  columns: ${stats.columnCount}`);
  return lines.join("\n");
}

export function formatJson(stats: TableStats): string {
  return JSON.stringify(stats, null, 2);
}
