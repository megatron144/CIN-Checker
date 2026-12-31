import { describe, expect, it } from 'vitest';
import {
  deduplicateRawInput,
  normalizeCandidate,
  processIdentifiers,
  validateNormalizedIdentifier,
} from '../validator';

const CURRENT_YEAR = new Date().getFullYear();

describe('src/lib/validator — valid CINs', () => {
  const validCins = [
    { cin: 'L27100MH1907PLC000260', state: 'MH', stateName: 'Maharashtra', year: 1907, type: 'PLC', listing: 'Listed' },
    { cin: 'L28920MH1919PLC000567', state: 'MH', stateName: 'Maharashtra', year: 1919, type: 'PLC', listing: 'Listed' },
    { cin: 'L46524DL1993PLC054086', state: 'DL', stateName: 'Delhi', year: 1993, type: 'PLC', listing: 'Listed' },
    { cin: 'U01111UR1995PLC017979', state: 'UR', stateName: 'Uttarakhand', year: 1995, type: 'PLC', listing: 'Unlisted' },
    { cin: 'L01631KA2010PTC096843', state: 'KA', stateName: 'Karnataka', year: 2010, type: 'PTC', listing: 'Listed' },
  ] as const;

  for (const fixture of validCins) {
    it(`accepts real CIN ${fixture.cin}`, () => {
      const res = validateNormalizedIdentifier(fixture.cin, 1, fixture.cin, CURRENT_YEAR);
      expect(res.isValid).toBe(true);
      expect(res.entityType).toBe('Company');
      expect(res.stateCode).toBe(fixture.state);
      expect(res.stateName).toBe(fixture.stateName);
      expect(res.incorporationYear).toBe(fixture.year);
      expect(res.companyTypeCode).toBe(fixture.type);
      expect(res.listingStatus).toBe(fixture.listing);
      expect(res.errors).toEqual([]);
      expect(res.segments.every((s) => s.valid)).toBe(true);
    });
  }
});

describe('src/lib/validator — valid LLPINs', () => {
  it('accepts hyphenated LLPIN AAD-8585 without flagging normalization', () => {
    const batch = processIdentifiers('AAD-8585', { currentYear: CURRENT_YEAR });
    expect(batch.items).toHaveLength(1);
    const item = batch.items[0];
    expect(item.isValid).toBe(true);
    expect(item.entityType).toBe('LLP');
    expect(item.value).toBe('AAD-8585');
    expect(item.wasNormalized).toBe(false);
    expect(item.listingStatus).toBeNull();
    expect(item.incorporationYear).toBeNull();
    expect(item.companyTypeCode).toBeNull();
  });

  it('accepts unhyphenated lowercase LLPIN aad8585 and normalizes to AAD-8585', () => {
    const batch = processIdentifiers('aad8585', { currentYear: CURRENT_YEAR });
    expect(batch.items).toHaveLength(1);
    const item = batch.items[0];
    expect(item.isValid).toBe(true);
    expect(item.entityType).toBe('LLP');
    expect(item.raw).toBe('aad8585');
    expect(item.value).toBe('AAD-8585');
    expect(item.wasNormalized).toBe(true);
    expect(item.normalizationChanges).toContain('uppercased');
    expect(item.normalizationChanges).toContain('added hyphen');
  });

  it('accepts unhyphenated uppercase LLPIN AAB5678 and normalizes to AAB-5678', () => {
    const norm = normalizeCandidate('AAB5678');
    expect(norm.value).toBe('AAB-5678');
    expect(norm.wasNormalized).toBe(true);
    expect(validateNormalizedIdentifier(norm.value, 1, 'AAB5678', CURRENT_YEAR).isValid).toBe(true);
  });
});

describe('src/lib/validator — boundary incorporation years', () => {
  it('accepts 1850 and current year', () => {
    const minYear = validateNormalizedIdentifier('U01631MH1850PTC000001', 1, '', CURRENT_YEAR);
    const curYear = validateNormalizedIdentifier(
      `U01631MH${CURRENT_YEAR}PTC000001`,
      1,
      '',
      CURRENT_YEAR,
    );
    expect(minYear.isValid).toBe(true);
    expect(minYear.incorporationYear).toBe(1850);
    expect(curYear.isValid).toBe(true);
    expect(curYear.incorporationYear).toBe(CURRENT_YEAR);
  });

  it('rejects 1849 and current year + 1', () => {
    const tooOld = validateNormalizedIdentifier('U01631MH1849PTC000001', 1, '', CURRENT_YEAR);
    const future = validateNormalizedIdentifier(
      `U01631MH${CURRENT_YEAR + 1}PTC000001`,
      1,
      '',
      CURRENT_YEAR,
    );
    expect(tooOld.isValid).toBe(false);
    expect(tooOld.segments[3]).toMatchObject({ text: '1849', valid: false });
    expect(future.isValid).toBe(false);
    expect(future.segments[3]).toMatchObject({ text: String(CURRENT_YEAR + 1), valid: false });
  });
});

describe('src/lib/validator — invalid segments', () => {
  it('rejects invalid listing status X instead of L/U', () => {
    const res = validateNormalizedIdentifier('X27100MH1907PLC000260', 1, '', CURRENT_YEAR);
    expect(res.isValid).toBe(false);
    expect(res.segments[0]).toMatchObject({ text: 'X', valid: false });
    expect(res.errors.some((e) => e.toLowerCase().includes('listing status'))).toBe(true);
  });

  it('rejects invalid 2-letter State/UT code', () => {
    const res = validateNormalizedIdentifier('L27100ZZ1907PLC000260', 1, '', CURRENT_YEAR);
    expect(res.isValid).toBe(false);
    expect(res.segments[2]).toMatchObject({ text: 'ZZ', valid: false });
    expect(res.errors.some((e) => e.toLowerCase().includes('state code'))).toBe(true);
  });

  it('rejects non-numeric NIC industry digits', () => {
    const res = validateNormalizedIdentifier('L27A00MH1907PLC000260', 1, '', CURRENT_YEAR);
    expect(res.isValid).toBe(false);
    expect(res.segments[1]).toMatchObject({ text: '27A00', valid: false });
    expect(res.errors.some((e) => e.toLowerCase().includes('nic'))).toBe(true);
  });

  it('rejects non-numeric registration digits', () => {
    const res = validateNormalizedIdentifier('L27100MH1907PLC00026Z', 1, '', CURRENT_YEAR);
    expect(res.isValid).toBe(false);
    expect(res.segments[5]).toMatchObject({ text: '00026Z', valid: false });
    expect(res.errors.some((e) => e.toLowerCase().includes('registration'))).toBe(true);
  });

  it('rejects unknown company type codes', () => {
    const res = validateNormalizedIdentifier('L27100MH1907XYZ000260', 1, '', CURRENT_YEAR);
    expect(res.isValid).toBe(false);
    expect(res.segments[4]).toMatchObject({ text: 'XYZ', valid: false });
    expect(res.errors.some((e) => e.toLowerCase().includes('company type'))).toBe(true);
  });
});

describe('src/lib/validator — wrong lengths', () => {
  it('returns empty results for empty or blank-only input', () => {
    expect(processIdentifiers('').items).toEqual([]);
    expect(processIdentifiers('   \n\t\n  ').items).toEqual([]);
  });

  it('rejects 19, 20, and 22 character CINs with expected vs actual length', () => {
    const cases = [
      { input: 'L27100MH1907PLC0002', len: 19 },
      { input: 'L27100MH1907PLC00026', len: 20 },
      { input: 'L27100MH1907PLC0002609', len: 22 },
    ];
    for (const c of cases) {
      const res = validateNormalizedIdentifier(c.input, 1, c.input, CURRENT_YEAR);
      expect(res.isValid, `${c.input} should be invalid`).toBe(false);
      expect(res.entityType).toBe('Company');
      expect(res.errors.some((e) => e.includes('expected 21') && e.includes(`got ${c.len}`))).toBe(
        true,
      );
    }
  });
});

describe('src/lib/validator — normalization edge cases', () => {
  it('trims leading/trailing whitespace, uppercases, collapses stray spaces, and skips blank lines', () => {
    const messy = [
      '',
      '   l27100 mh1907plc000260   ',
      '   ',
      '\t u01111ur1995plc017979 \t',
      '  aad8585  ',
      '',
    ].join('\n');

    const batch = processIdentifiers(messy, { smartExtract: true, currentYear: CURRENT_YEAR });
    expect(batch.items).toHaveLength(3);
    expect(batch.items.map((i) => i.value)).toEqual([
      'L27100MH1907PLC000260',
      'U01111UR1995PLC017979',
      'AAD-8585',
    ]);
    expect(batch.items.every((i) => i.isValid)).toBe(true);
    expect(batch.items.every((i) => i.wasNormalized)).toBe(true);
    expect(batch.items.map((i) => i.lineNumber)).toEqual([2, 4, 5]);
  });
});

describe('src/lib/validator — duplicate detection', () => {
  it('tracks the exact original line number of the first occurrence', () => {
    const input = [
      '', // line 1 (blank)
      'aad8585', // line 2 -> first AAD-8585
      'L27100MH1907PLC000260', // line 3 -> first L27100MH1907PLC000260
      '   ', // line 4 (blank)
      'AAD-8585', // line 5 -> dup of line 2
      'l27100 mh1907plc000260', // line 6 -> dup of line 3
      'AAD8585', // line 7 -> dup of line 2
    ].join('\n');

    const batch = processIdentifiers(input, { smartExtract: true, currentYear: CURRENT_YEAR });
    expect(batch.stats.duplicates).toBe(3);

    expect(batch.items[0]).toMatchObject({ lineNumber: 2, isDuplicate: false, duplicateOfLine: null });
    expect(batch.items[1]).toMatchObject({ lineNumber: 3, isDuplicate: false, duplicateOfLine: null });
    expect(batch.items[2]).toMatchObject({ lineNumber: 5, isDuplicate: true, duplicateOfLine: 2 });
    expect(batch.items[3]).toMatchObject({ lineNumber: 6, isDuplicate: true, duplicateOfLine: 3 });
    expect(batch.items[4]).toMatchObject({ lineNumber: 7, isDuplicate: true, duplicateOfLine: 2 });

    const deduped = deduplicateRawInput(input, true);
    expect(deduped.removedCount).toBe(3);
    expect(deduped.cleanedInput.split('\n')).toEqual(['aad8585', 'L27100MH1907PLC000260']);
  });
});
