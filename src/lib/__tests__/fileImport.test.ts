import { describe, expect, it } from 'vitest';
import {
  ALL_COLUMNS_OPTION,
  MAX_IMPORT_ROWS,
  buildParsedSheet,
  buildSampleCsvTemplate,
  detectIdentifierColumn,
  extractTextFromSheet,
  validateImportFile,
} from '../fileImport';

describe('validateImportFile', () => {
  it('accepts .csv, .xlsx, and .xls extensions (case-insensitive)', () => {
    expect(validateImportFile({ name: 'clients.csv' })).toBeNull();
    expect(validateImportFile({ name: 'MCA_Data.XLSX' })).toBeNull();
    expect(validateImportFile({ name: 'legacy.xls' })).toBeNull();
  });

  it('rejects unsupported extensions with a clear message', () => {
    const err = validateImportFile({ name: 'notes.pdf' });
    expect(err).not.toBeNull();
    expect(err).toContain('Unsupported file type');
  });
});

describe('detectIdentifierColumn', () => {
  it('prioritizes explicit CIN / LLPIN header matches', () => {
    expect(detectIdentifierColumn(['Name', 'ID', 'CIN / LLPIN', 'City'], [])).toBe(2);
    expect(detectIdentifierColumn(['Company Name', 'Company ID', 'State'], [])).toBe(1);
    expect(detectIdentifierColumn(['Entity', 'Identifier', 'Notes'], [])).toBe(1);
  });

  it('falls back to content-based detection when headers are generic', () => {
    const headers = ['Col A', 'Col B', 'Col C'];
    const rows = [
      ['Tata Steel', 'Mumbai', 'L27100MH1907PLC000260'],
      ['Reliance', 'Mumbai', 'L17110MH1973PLC019786'],
      ['Sample LLP', 'Delhi', 'AAD-8585'],
    ];
    expect(detectIdentifierColumn(headers, rows)).toBe(2);
  });
});

describe('buildParsedSheet & extractTextFromSheet', () => {
  it('detects headers, auto-selects CIN column, and extracts clean lines', () => {
    const matrix = [
      ['Company Name', 'CIN', 'City'],
      ['Tata Steel', 'L27100MH1907PLC000260', 'Mumbai'],
      ['Sample LLP', 'AAD-8585', 'Delhi'],
      ['Blank Row Check', '', 'Pune'],
    ];

    const sheet = buildParsedSheet('Sheet1', matrix);
    expect(sheet.hasHeaderRow).toBe(true);
    expect(sheet.detectedColumnIndex).toBe(1);
    expect(sheet.rows).toHaveLength(3);

    const byCol = extractTextFromSheet(sheet, '1');
    expect(byCol.entryCount).toBe(2);
    expect(byCol.text).toBe('L27100MH1907PLC000260\nAAD-8585');

    const byAll = extractTextFromSheet(sheet, ALL_COLUMNS_OPTION);
    expect(byAll.entryCount).toBe(2);
    expect(byAll.text).toBe('L27100MH1907PLC000260\nAAD-8585');
  });

  it('handles headerless sheets and enforces MAX_IMPORT_ROWS safety limit', () => {
    const matrix: unknown[][] = Array.from({ length: MAX_IMPORT_ROWS + 25 }, (_, idx) => [
      `L27100MH1907PLC${String(idx).padStart(6, '0')}`,
    ]);
    const sheet = buildParsedSheet('Large', matrix);
    expect(sheet.hasHeaderRow).toBe(false);
    expect(sheet.truncated).toBe(true);
    expect(sheet.totalRowCount).toBe(MAX_IMPORT_ROWS + 25);
    expect(sheet.rows).toHaveLength(MAX_IMPORT_ROWS);
  });

  it('returns empty sheet cleanly for blank matrix', () => {
    const sheet = buildParsedSheet('Empty', [['', '   '], []]);
    expect(sheet.rows).toHaveLength(0);
    expect(sheet.detectedColumnIndex).toBeNull();
  });
});

describe('buildSampleCsvTemplate', () => {
  it('generates a valid CSV containing real CINs and LLPINs', () => {
    const csv = buildSampleCsvTemplate();
    expect(csv).toContain('CIN / LLPIN');
    expect(csv).toContain('L27100MH1907PLC000260');
    expect(csv).toContain('L46524DL1993PLC054086');
    expect(csv).toContain('U01111UR1995PLC017979');
    expect(csv).toContain('AAD-8585');
  });
});
