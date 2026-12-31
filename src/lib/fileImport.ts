import { extractIdentifiersSmart } from './extract';

export const MAX_IMPORT_ROWS = 5000;
export const ALLOWED_EXTENSIONS = ['.csv', '.xlsx', '.xls'] as const;
export const ALL_COLUMNS_OPTION = '__ALL_COLUMNS__';

export interface ParsedSheet {
  name: string;
  headers: string[];
  rows: string[][];
  hasHeaderRow: boolean;
  detectedColumnIndex: number | null;
  totalRowCount: number;
  truncated: boolean;
}

export interface ParsedWorkbook {
  fileName: string;
  sheetNames: string[];
  sheets: Record<string, ParsedSheet>;
}

const STRONG_HEADER_KEYWORDS = [
  'cin/llpin',
  'cin / llpin',
  'cin_llpin',
  'llpin',
  'cin',
  'corporate identity number',
  'corporate identity',
  'company id',
  'corporate id',
  'llp id',
];

const SECONDARY_HEADER_KEYWORDS = ['identifier', 'registration number', 'reg no', 'entity id', 'id'];

/**
 * Validates that a selected or dropped file has a supported spreadsheet extension.
 * Returns a calm human-readable error message, or null when valid.
 */
export function validateImportFile(file: { name: string }): string | null {
  const lower = file.name.trim().toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasAllowedExt) {
    return `Unsupported file type ("${file.name}"). Please upload a .csv, .xlsx, or .xls file.`;
  }
  return null;
}

function cellToString(cell: unknown): string {
  if (cell === null || cell === undefined) return '';
  return String(cell).trim();
}

/**
 * Determines whether the first non-empty row looks like column headers rather than a CIN/LLPIN record.
 */
function detectHeaderRow(firstRow: string[]): boolean {
  if (firstRow.length === 0) return false;
  const nonEmpty = firstRow.filter((cell) => cell.length > 0);
  if (nonEmpty.length === 0) return false;

  const looksLikeHeaderKeyword = nonEmpty.some((cell) => {
    const lower = cell.toLowerCase();
    return (
      STRONG_HEADER_KEYWORDS.some((kw) => lower === kw || lower.includes(kw)) ||
      SECONDARY_HEADER_KEYWORDS.some((kw) => lower === kw || lower.includes(kw)) ||
      lower.includes('name') ||
      lower.includes('state') ||
      lower.includes('status') ||
      lower.includes('company') ||
      lower.includes('entity')
    );
  });

  if (looksLikeHeaderKeyword) {
    return true;
  }

  // If any cell itself looks like a real CIN or LLPIN, treat row 1 as data
  const containsIdentifier = nonEmpty.some((cell) => {
    const compact = cell.replace(/\s+/g, '').toUpperCase();
    return /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(compact) || /^[A-Z]{3}-?\d{4}$/.test(compact);
  });

  return !containsIdentifier && nonEmpty.every((cell) => !/\d{4,}/.test(cell));
}

/**
 * Auto-detects the most likely CIN / LLPIN column index from headers and sample row values.
 * Returns null when no single column clearly dominates.
 */
export function detectIdentifierColumn(headers: string[], rows: string[][]): number | null {
  const normalizedHeaders = headers.map((h) => h.trim().toLowerCase());

  // 1. Exact or strong header keyword match
  for (const keyword of STRONG_HEADER_KEYWORDS) {
    const idx = normalizedHeaders.findIndex((h) => h === keyword);
    if (idx !== -1) return idx;
  }
  for (const keyword of STRONG_HEADER_KEYWORDS) {
    const idx = normalizedHeaders.findIndex((h) => h.includes(keyword));
    if (idx !== -1) return idx;
  }

  // 2. Secondary header keyword match
  for (const keyword of SECONDARY_HEADER_KEYWORDS) {
    const idx = normalizedHeaders.findIndex((h) => h === keyword || h.includes(keyword));
    if (idx !== -1) return idx;
  }

  // 3. Content-based heuristic across first 30 data rows
  const sampleRows = rows.slice(0, 30);
  if (sampleRows.length === 0 || headers.length === 0) {
    return null;
  }

  let bestIdx = -1;
  let bestScore = 0;

  for (let col = 0; col < headers.length; col += 1) {
    let matches = 0;
    for (const row of sampleRows) {
      const value = (row[col] ?? '').replace(/\s+/g, '').toUpperCase();
      if (!value) continue;
      if (
        /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(value) ||
        /^[A-Z]{3}-?\d{4}$/.test(value)
      ) {
        matches += 1;
      }
    }
    if (matches > bestScore) {
      bestScore = matches;
      bestIdx = col;
    }
  }

  return bestScore > 0 ? bestIdx : null;
}

/**
 * Parses a raw 2D matrix of spreadsheet cells into a structured `ParsedSheet`
 * with row limits and header/column auto-detection.
 */
export function buildParsedSheet(name: string, matrix: unknown[][]): ParsedSheet {
  const stringRows: string[][] = [];

  for (const rawRow of matrix) {
    if (!Array.isArray(rawRow)) continue;
    const converted = rawRow.map(cellToString);
    if (converted.some((cell) => cell.length > 0)) {
      stringRows.push(converted);
    }
  }

  if (stringRows.length === 0) {
    return {
      name,
      headers: [],
      rows: [],
      hasHeaderRow: false,
      detectedColumnIndex: null,
      totalRowCount: 0,
      truncated: false,
    };
  }

  const maxCols = stringRows.reduce((max, row) => Math.max(max, row.length), 0);
  const hasHeaderRow = detectHeaderRow(stringRows[0]);

  const rawHeaders = hasHeaderRow ? stringRows[0] : [];
  const headers: string[] = Array.from({ length: maxCols }, (_, idx) => {
    const label = rawHeaders[idx]?.trim();
    return label && label.length > 0 ? label : `Column ${idx + 1}`;
  });

  const allDataRows = hasHeaderRow ? stringRows.slice(1) : stringRows;
  const totalRowCount = allDataRows.length;
  const truncated = totalRowCount > MAX_IMPORT_ROWS;
  const boundedRows = truncated ? allDataRows.slice(0, MAX_IMPORT_ROWS) : allDataRows;
  const detectedColumnIndex = detectIdentifierColumn(headers, boundedRows);

  return {
    name,
    headers,
    rows: boundedRows,
    hasHeaderRow,
    detectedColumnIndex,
    totalRowCount,
    truncated,
  };
}

/**
 * Reads an uploaded `.csv`, `.xlsx`, or `.xls` File completely in the browser using SheetJS.
 */
export async function parseSpreadsheetFile(file: File): Promise<ParsedWorkbook> {
  const validationError = validateImportFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  let sheetNames: string[];
  let sheets: Record<string, ParsedSheet>;
  let hasAnyReadableRow = false;
  try {
    const XLSX = await import('xlsx');
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', raw: false });

    sheetNames = workbook.SheetNames ?? [];
    if (sheetNames.length === 0) {
      throw new Error(`"${file.name}" does not contain any readable sheets.`);
    }

    sheets = {};
    for (const sheetName of sheetNames) {
      const worksheet = workbook.Sheets[sheetName];
      if (!worksheet) continue;
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
        header: 1,
        defval: '',
        blankrows: false,
      });
      const parsed = buildParsedSheet(sheetName, matrix);
      sheets[sheetName] = parsed;
      if (parsed.rows.length > 0) {
        hasAnyReadableRow = true;
      }
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('does not contain any readable sheets')) {
      throw error;
    }
    throw new Error(
      `Could not read "${file.name}". The file may be corrupted or in an unsupported format.`,
      { cause: error },
    );
  }

  if (!hasAnyReadableRow) {
    throw new Error(`"${file.name}" has zero readable data rows.`);
  }

  return {
    fileName: file.name,
    sheetNames: sheetNames.filter((name) => Boolean(sheets[name])),
    sheets,
  };
}

/**
 * Extracts clean newline-separated textarea text from a parsed sheet for either a chosen column
 * or across all columns via the Smart Extract engine.
 */
export function extractTextFromSheet(
  sheet: ParsedSheet,
  columnSelection: string,
): { text: string; entryCount: number } {
  if (sheet.rows.length === 0) {
    return { text: '', entryCount: 0 };
  }

  if (columnSelection === ALL_COLUMNS_OPTION) {
    const joined = sheet.rows.map((row) => row.join('\t')).join('\n');
    const extracted = extractIdentifiersSmart(joined);
    if (extracted.candidates.length > 0) {
      const lines = extracted.candidates.map((c) => c.raw);
      return { text: lines.join('\n'), entryCount: lines.length };
    }
    return { text: '', entryCount: 0 };
  }

  const colIndex = Number.parseInt(columnSelection, 10);
  if (Number.isNaN(colIndex) || colIndex < 0) {
    return { text: '', entryCount: 0 };
  }

  const values: string[] = [];
  for (const row of sheet.rows) {
    const value = (row[colIndex] ?? '').trim();
    if (value.length > 0) {
      values.push(value);
    }
  }

  return {
    text: values.join('\n'),
    entryCount: values.length,
  };
}

/**
 * Builds a clean sample CSV template using real verified Indian CINs and LLPINs.
 */
export function buildSampleCsvTemplate(): string {
  const rows = [
    ['Company Name', 'CIN / LLPIN', 'State', 'Notes'],
    ['Tata Steel Limited', 'L27100MH1907PLC000260', 'Maharashtra', 'Listed PLC'],
    ['Reliance Industries Limited', 'L17110MH1973PLC019786', 'Maharashtra', 'Listed PLC'],
    ['Infosys Limited', 'L85110KA1981PLC013115', 'Karnataka', 'Listed PLC'],
    ['Hindustan Unilever Limited', 'L15140MH1933PLC002030', 'Maharashtra', 'Listed PLC'],
    ['Bharti Airtel Limited', 'L74899DL1995PLC070609', 'Delhi', 'Listed PLC'],
    ['Sample Uttarakhand PLC', 'U01111UR1995PLC017979', 'Uttarakhand', 'Legacy UR code'],
    ['Sample Listed PLC', 'L46524DL1993PLC054086', 'Delhi', 'Valid CIN'],
    ['Sample Private Limited', 'L01631KA2010PTC096843', 'Karnataka', 'Valid CIN'],
    ['Sample LLP (hyphenated)', 'AAD-8585', '', 'Valid LLPIN'],
    ['Sample LLP (auto-normalized)', 'aab5678', '', 'Missing hyphen demo'],
  ];

  return rows
    .map((row) =>
      row
        .map((cell) => (/[",\r\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell))
        .join(','),
    )
    .join('\r\n');
}

export function downloadSampleCsvTemplate(filename = 'cin-llpin-sample-template.csv'): void {
  const csv = buildSampleCsvTemplate();
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
