export type ColumnStats = {
  name: string;
  index: number;
  nullCount: number;
  numericCount: number;
  min: number | null;
  max: number | null;
};

export type TableStats = {
  rowCount: number;
  columnCount: number;
  columns: ColumnStats[];
};

export type ParseOptions = {
  delimiter?: string;
  nullTokens?: string[];
};

export const DEFAULT_NULL_TOKENS: string[] = ["", "null", "NULL", "na", "n/a", "-"];

export function parseDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  const source = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((line) => !(line.length === 1 && line[0].trim() === ""));
}

function headerNames(raw: string[]): string[] {
  const seen = new Map<string, number>();
  return raw.map((value, index) => {
    const base = value.trim() === "" ? `column_${index + 1}` : value.trim();
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}_${count + 1}`;
  });
}

function toNumber(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === "") {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function computeStats(text: string, options: ParseOptions = {}): TableStats {
  const delimiter = options.delimiter ?? ",";
  const tokens = new Set(
    (options.nullTokens ?? DEFAULT_NULL_TOKENS).map((token) => token.toLowerCase()),
  );
  const rows = parseDelimited(text, delimiter);
  if (rows.length === 0) {
    return { rowCount: 0, columnCount: 0, columns: [] };
  }

  const names = headerNames(rows[0]);
  const columns: ColumnStats[] = names.map((name, index) => ({
    name,
    index,
    nullCount: 0,
    numericCount: 0,
    min: null,
    max: null,
  }));

  let rowCount = 0;
  for (const line of rows.slice(1)) {
    rowCount += 1;
    columns.forEach((column, index) => {
      const raw = line[index] ?? "";
      if (tokens.has(raw.trim().toLowerCase())) {
        column.nullCount += 1;
        return;
      }
      const value = toNumber(raw);
      if (value === null) {
        return;
      }
      column.numericCount += 1;
      column.min = column.min === null ? value : Math.min(column.min, value);
      column.max = column.max === null ? value : Math.max(column.max, value);
    });
  }

  return { rowCount, columnCount: columns.length, columns };
}
