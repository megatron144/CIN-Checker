import { describe, expect, it } from 'vitest';
import { SAMPLE_DATA } from '../data/sampleData';
import { buildCsv, buildTsv } from './export';
import { normalizeLines, parseIdentifiers, validateIdentifier } from './validator';

describe('normalizeLines', () => {
  it('trims whitespace, converts to uppercase, and ignores blank lines', () => {
    const input = '  l01631ka2010ptc096843  \n\n   \t  \naaa-1234\r\n';
    const result = normalizeLines(input);
    expect(result).toEqual([
      { lineNumber: 1, raw: 'l01631ka2010ptc096843', value: 'L01631KA2010PTC096843' },
      { lineNumber: 4, raw: 'aaa-1234', value: 'AAA-1234' },
    ]);
  });
});

describe('validateIdentifier — valid entries', () => {
  it('validates listed PTC CIN L01631KA2010PTC096843', () => {
    const res = validateIdentifier('L01631KA2010PTC096843', 1, 'L01631KA2010PTC096843', 2027);
    expect(res.isValid).toBe(true);
    expect(res.entityType).toBe('Company');
    expect(res.listingStatus).toBe('Listed');
    expect(res.nicCode).toBe('01631');
    expect(res.stateCode).toBe('KA');
    expect(res.stateName).toBe('Karnataka');
    expect(res.incorporationYear).toBe(2010);
    expect(res.companyTypeCode).toBe('PTC');
    expect(res.companyTypeLabel).toBe('Private Limited');
    expect(res.registrationNumber).toBe('096843');
    expect(res.errors).toEqual([]);
    expect(res.segments.every((s) => s.valid)).toBe(true);
  });

  it('validates listed PLC CIN L46524DL1993PLC054086', () => {
    const res = validateIdentifier('L46524DL1993PLC054086', 1, 'L46524DL1993PLC054086', 2027);
    expect(res.isValid).toBe(true);
    expect(res.entityType).toBe('Company');
    expect(res.listingStatus).toBe('Listed');
    expect(res.nicCode).toBe('46524');
    expect(res.stateCode).toBe('DL');
    expect(res.stateName).toBe('Delhi');
    expect(res.incorporationYear).toBe(1993);
    expect(res.companyTypeCode).toBe('PLC');
    expect(res.registrationNumber).toBe('054086');
  });

  it('supports unlisted OPC, GOI, SGC, NPL, GAP, FLC company types', () => {
    for (const type of ['OPC', 'GOI', 'SGC', 'NPL', 'GAP', 'FLC']) {
      const cin = `U72900MH2020${type}123456`;
      const res = validateIdentifier(cin, 1, cin, 2027);
      expect(res.isValid, `${type} should be valid`).toBe(true);
      expect(res.companyTypeCode).toBe(type);
      expect(res.listingStatus).toBe('Unlisted');
    }
  });

  it('supports boundary incorporation years 1850 and current year', () => {
    expect(validateIdentifier('U01631MH1850PTC000001', 1, '', 2027).isValid).toBe(true);
    expect(validateIdentifier('U01631MH2027PTC000001', 1, '', 2027).isValid).toBe(true);
  });

  it('validates LLPIN with and without hyphen', () => {
    const noHyphen = validateIdentifier('AAA1234', 1, 'aaa1234', 2027);
    expect(noHyphen.isValid).toBe(true);
    expect(noHyphen.entityType).toBe('LLP');
    expect(noHyphen.listingStatus).toBeNull();
    expect(noHyphen.incorporationYear).toBeNull();
    expect(noHyphen.companyTypeCode).toBeNull();

    const withHyphen = validateIdentifier('AAB-5678', 1, 'aab-5678', 2027);
    expect(withHyphen.isValid).toBe(true);
    expect(withHyphen.entityType).toBe('LLP');
  });
});

describe('validateIdentifier — invalid entries', () => {
  it('flags wrong CIN length with expected vs actual', () => {
    const short = validateIdentifier('L01631KA2010PTC09684', 1, '', 2027);
    expect(short.isValid).toBe(false);
    expect(short.entityType).toBe('Company');
    expect(short.errors.some((e) => e.includes('expected 21') && e.includes('got 20'))).toBe(true);
    expect(short.segments.some((s) => !s.valid && s.text === '09684')).toBe(true);

    const long = validateIdentifier('L01631KA2010PTC0968439', 1, '', 2027);
    expect(long.isValid).toBe(false);
    expect(long.errors.some((e) => e.includes('expected 21') && e.includes('got 22'))).toBe(true);
    expect(long.segments.some((s) => !s.valid && s.text === '9')).toBe(true);
  });

  it('flags invalid listing status and highlights segment', () => {
    const res = validateIdentifier('X01631KA2010PTC096843', 1, '', 2027);
    expect(res.isValid).toBe(false);
    expect(res.segments[0]).toMatchObject({ text: 'X', valid: false });
  });

  it('flags invalid NIC code', () => {
    const res = validateIdentifier('L01A31KA2010PTC096843', 1, '', 2027);
    expect(res.isValid).toBe(false);
    expect(res.segments[1]).toMatchObject({ text: '01A31', valid: false });
  });

  it('flags invalid state code', () => {
    const res = validateIdentifier('L01631ZZ2010PTC096843', 1, '', 2027);
    expect(res.isValid).toBe(false);
    expect(res.segments[2]).toMatchObject({ text: 'ZZ', valid: false });
  });

  it('flags out-of-range incorporation year', () => {
    const future = validateIdentifier('L01631KA2099PTC096843', 1, '', 2027);
    expect(future.isValid).toBe(false);
    expect(future.segments[3]).toMatchObject({ text: '2099', valid: false });

    const tooOld = validateIdentifier('L01631KA1849PTC096843', 1, '', 2027);
    expect(tooOld.isValid).toBe(false);
    expect(tooOld.segments[3]).toMatchObject({ text: '1849', valid: false });
  });

  it('flags invalid company type code', () => {
    const res = validateIdentifier('L01631KA2010XYZ096843', 1, '', 2027);
    expect(res.isValid).toBe(false);
    expect(res.segments[4]).toMatchObject({ text: 'XYZ', valid: false });
  });

  it('flags invalid registration number', () => {
    const res = validateIdentifier('L01631KA2010PTC09684A', 1, '', 2027);
    expect(res.isValid).toBe(false);
    expect(res.segments[5]).toMatchObject({ text: '09684A', valid: false });
  });

  it('flags malformed LLPINs and shows expected vs actual length', () => {
    const badPrefix = validateIdentifier('AA1-1234', 1, '', 2027);
    expect(badPrefix.isValid).toBe(false);
    expect(badPrefix.entityType).toBe('LLP');
    expect(badPrefix.segments.some((s) => !s.valid && s.text === 'AA1')).toBe(true);

    const shortDigits = validateIdentifier('AAA-123', 1, '', 2027);
    expect(shortDigits.isValid).toBe(false);
    expect(shortDigits.entityType).toBe('LLP');
    expect(shortDigits.errors.some((e) => e.includes('expected 8') && e.includes('got 7'))).toBe(true);
    expect(shortDigits.segments.some((s) => !s.valid && s.text === '123')).toBe(true);
  });

  it('handles sample data cleanly with expected counts', () => {
    const parsed = parseIdentifiers(SAMPLE_DATA, 2027);
    expect(parsed.length).toBe(13);
    expect(parsed.filter((r) => r.isValid).length).toBe(6);
    expect(parsed.filter((r) => !r.isValid).length).toBe(7);
    expect(parsed.filter((r) => r.entityType === 'Company').length).toBe(9);
    expect(parsed.filter((r) => r.entityType === 'LLP').length).toBe(4);
  });
});

describe('export utilities', () => {
  it('generates TSV and CSV with N/A for LLP fields', () => {
    const rows = parseIdentifiers('L01631KA2010PTC096843\nAAA-1234', 2027);
    const tsv = buildTsv(rows);
    expect(tsv).toContain('Status / Identifier\tEntity Type\tListing Status\tYear of Incorporation\tCompany Type');
    expect(tsv).toContain('LLP\tN/A\tN/A\tN/A');

    const csv = buildCsv(rows);
    expect(csv).toContain('Valid,L01631KA2010PTC096843,Company,Listed,2010,PTC - Private Limited,KA (Karnataka),01631,');
    expect(csv).toContain('Valid,AAA-1234,LLP,N/A,N/A,N/A,,,');
  });
});
