import { describe, expect, it } from 'vitest';
import { deduplicateRawInput } from './dedupe';
import { normalizeCandidate } from './normalize';
import { processIdentifiers } from './pipeline';
import { getVerifyUrl } from './verify';

describe('normalizeCandidate', () => {
  it('auto-normalizes lowercase LLPIN without hyphen', () => {
    const res = normalizeCandidate('aad8585');
    expect(res.value).toBe('AAD-8585');
    expect(res.wasNormalized).toBe(true);
    expect(res.changes).toContain('uppercased');
    expect(res.changes).toContain('added hyphen');
  });

  it('auto-normalizes spaced lowercase CIN', () => {
    const res = normalizeCandidate('l27100 mh1907plc000260');
    expect(res.value).toBe('L27100MH1907PLC000260');
    expect(res.wasNormalized).toBe(true);
    expect(res.changes).toContain('uppercased');
    expect(res.changes).toContain('removed spaces');
  });

  it('leaves already clean CIN and hyphenated LLPIN unflagged', () => {
    expect(normalizeCandidate('L01631KA2010PTC096843').wasNormalized).toBe(false);
    expect(normalizeCandidate('AAA-1234').wasNormalized).toBe(false);
  });
});

describe('processIdentifiers — Smart Extract', () => {
  it('extracts CINs and LLPINs from messy CSV, Excel TSV, and prose lines', () => {
    const messy = [
      'Company Name,Identifier,City',
      'Tata Steel Limited, l27100 mh1907plc000260 , Mumbai',
      'Infosys\tL85110KA1981PLC013115\tBengaluru',
      'Ignore this random note from FY 2024!',
      'Check vendor aad8585 and partner AAB-5678 before signing.',
      'Bad entry: , AA1-1234 , Pending',
    ].join('\n');

    const batch = processIdentifiers(messy, { smartExtract: true, currentYear: 2027 });
    expect(batch.didCleanup).toBe(true);
    expect(batch.ignoredLineCount).toBe(2); // header + random note
    expect(batch.items.map((i) => i.value)).toEqual([
      'L27100MH1907PLC000260',
      'L85110KA1981PLC013115',
      'AAD-8585',
      'AAB-5678',
      'AA1-1234',
    ]);
    expect(batch.stats.valid).toBe(4);
    expect(batch.stats.invalid).toBe(1);
    expect(batch.stats.normalized).toBe(2);
  });

  it('preserves broken standalone entries when Smart Extract is ON', () => {
    const input = 'L01631KA2010PTC09684\nX01631KA2010PTC096843\nAAA-123';
    const batch = processIdentifiers(input, { smartExtract: true, currentYear: 2027 });
    expect(batch.items.length).toBe(3);
    expect(batch.items.every((i) => !i.isValid)).toBe(true);
  });

  it('keeps non-identifier lines when Smart Extract is OFF', () => {
    const input = 'Just random text\nL01631KA2010PTC096843';
    const batch = processIdentifiers(input, { smartExtract: false, currentYear: 2027 });
    expect(batch.items.length).toBe(2);
    expect(batch.items[0].entityType).toBe('Unknown');
    expect(batch.items[1].isValid).toBe(true);
  });
});

describe('duplicate detection and deduplication', () => {
  it('flags normalized duplicates with exact first-seen line numbers', () => {
    const input = [
      'aad8585',
      'L01631KA2010PTC096843',
      'blank check ignored line',
      'AAD-8585',
      'l01631ka2010ptc096843',
      'AAB-1111',
    ].join('\n');

    const batch = processIdentifiers(input, { smartExtract: true, currentYear: 2027 });
    expect(batch.stats.duplicates).toBe(2);

    const dupLlpin = batch.items.find((i) => i.lineNumber === 4);
    expect(dupLlpin?.isDuplicate).toBe(true);
    expect(dupLlpin?.duplicateOfLine).toBe(1);

    const dupCin = batch.items.find((i) => i.lineNumber === 5);
    expect(dupCin?.isDuplicate).toBe(true);
    expect(dupCin?.duplicateOfLine).toBe(2);

    const deduped = deduplicateRawInput(input, true);
    expect(deduped.removedCount).toBe(2);
    expect(deduped.cleanedInput.split('\n')).toEqual([
      'aad8585',
      'L01631KA2010PTC096843',
      'AAB-1111',
    ]);
  });
});

describe('getVerifyUrl', () => {
  it('builds encoded FileSure / MCA lookup URL', () => {
    const url = getVerifyUrl('L01631KA2010PTC096843');
    expect(url).toContain('filesure.in');
    expect(url).toContain('mca.gov.in');
    expect(url).toContain('L01631KA2010PTC096843');
  });
});
