/**
 * Minimal RFC-4180 CSV parser supporting UTF-8 BOM, CRLF/LF, quoted fields,
 * and escaped double-quotes (`""`). Returns normalized lowercase header keys
 * mapped to trimmed values for each non-empty data row.
 */
export interface ParsedCsvRow {
  rowNumber: number;
  values: Record<string, string>;
}

export interface ParsedCsvResult {
  headers: string[];
  rows: ParsedCsvRow[];
}

function parseRawGrid(text: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, '');
  const grid: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i]!;

    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',' || ch === ';') {
      // Support both comma and semicolon (common in Indonesian Excel exports).
      row.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      if (cleaned[i + 1] === '\n') {
        i += 1;
      }
      row.push(field.trim());
      grid.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      grid.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    grid.push(row);
  }

  return grid.filter((cells) => cells.some((c) => c.length > 0));
}

export function parseCsvBuffer(buffer: Buffer): ParsedCsvResult {
  const grid = parseRawGrid(buffer.toString('utf8'));
  if (grid.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = grid[0]!.map((h) => h.trim().toLowerCase());
  const rows: ParsedCsvRow[] = [];

  for (let i = 1; i < grid.length; i += 1) {
    const cells = grid[i]!;
    const values: Record<string, string> = {};
    for (let col = 0; col < headers.length; col += 1) {
      const key = headers[col];
      if (key) {
        values[key] = (cells[col] ?? '').trim();
      }
    }
    rows.push({
      rowNumber: i + 1,
      values,
    });
  }

  return { headers, rows };
}
