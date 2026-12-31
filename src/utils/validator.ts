export type {
  CodeSegment,
  EntityType,
  ListingStatus,
  ParsedIdentifier,
} from '../lib/types';
export { getCurrentYear, validateNormalizedIdentifier as validateIdentifier } from '../lib/validate';
import type { ParsedIdentifier } from '../lib/types';
import { getCurrentYear, validateNormalizedIdentifier } from '../lib/validate';

/**
 * Legacy helper kept for backwards compatibility with existing callers/tests.
 * Trims whitespace, converts to uppercase, and ignores blank lines.
 */
export function normalizeLines(input: string): Array<{ lineNumber: number; raw: string; value: string }> {
  const lines = input.split(/\r?\n/);
  const result: Array<{ lineNumber: number; raw: string; value: string }> = [];

  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim();
    if (trimmed.length === 0) continue;
    result.push({
      lineNumber: i + 1,
      raw: trimmed,
      value: trimmed.toUpperCase(),
    });
  }

  return result;
}

export function parseIdentifiers(input: string, currentYear = getCurrentYear()): ParsedIdentifier[] {
  return normalizeLines(input).map(({ lineNumber, raw, value }) =>
    validateNormalizedIdentifier(value, lineNumber, raw, currentYear),
  );
}
