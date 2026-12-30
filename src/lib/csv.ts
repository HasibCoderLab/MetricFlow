const FORMULA_PREFIXES = ["=", "+", "-", "@", "\t", "\r"];

function cellToString(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "";
  }

  return value;
}

/**
 * Escapes one CSV cell. Text that starts with a spreadsheet formula character
 * is prefixed with an apostrophe so spreadsheet apps do not execute it.
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  let text = cellToString(value);

  if (text.length === 0) {
    return "";
  }

  if (typeof value === "string" && FORMULA_PREFIXES.some((prefix) => text.startsWith(prefix))) {
    text = `'${text}`;
  }

  const needsQuotes =
    text.includes(",") ||
    text.includes('"') ||
    text.includes("\n") ||
    text.includes("\r") ||
    /^\s|\s$/.test(text);

  if (needsQuotes) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

/**
 * Builds a UTF-8 CSV document with a BOM and CRLF line endings.
 */
export function buildCsv(
  rows: Array<Array<string | number | boolean | null | undefined>>,
): string {
  const body = rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");

  return `\uFEFF${body}\r\n`;
}

export function createCsvResponse(filename: string, csv: string): Response {
  const safeFilename = filename.replace(/[^A-Za-z0-9._-]+/g, "-");

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeFilename}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export function slugifyFilenamePart(value: string): string {
  const slug = value
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 40);

  return slug || "channel";
}
