import { extractIdentifiersSmart, extractLinesDirect } from './extract';
import { normalizeCandidate } from './normalize';
import type { ParsedIdentifier } from './types';

/**
 * Marks subsequent occurrences of any normalized identifier with the 1-based line number
 * of its first appearance.
 */
export function annotateDuplicates(items: ParsedIdentifier[]): {
  items: ParsedIdentifier[];
  duplicateCount: number;
} {
  const firstSeenByValue = new Map<string, number>();
  let duplicateCount = 0;

  const annotated = items.map((item) => {
    const key = item.value;
    const firstLine = firstSeenByValue.get(key);

    if (firstLine === undefined) {
      firstSeenByValue.set(key, item.lineNumber);
      return {
        ...item,
        isDuplicate: false,
        duplicateOfLine: null,
      };
    }

    duplicateCount += 1;
    return {
      ...item,
      isDuplicate: true,
      duplicateOfLine: firstLine,
    };
  });

  return { items: annotated, duplicateCount };
}

/**
 * Deduplicates raw textarea input based on normalized identifier values,
 * keeping the first occurrence of each unique entry.
 */
export function deduplicateRawInput(
  rawInput: string,
  smartExtract: boolean,
): { cleanedInput: string; removedCount: number } {
  const extraction = smartExtract
    ? extractIdentifiersSmart(rawInput)
    : extractLinesDirect(rawInput);

  const seen = new Set<string>();
  const keptLines: string[] = [];
  let removedCount = 0;

  for (const candidate of extraction.candidates) {
    const normalized = normalizeCandidate(candidate.raw);
    if (seen.has(normalized.value)) {
      removedCount += 1;
      continue;
    }
    seen.add(normalized.value);
    keptLines.push(candidate.raw);
  }

  return {
    cleanedInput: keptLines.join('\n'),
    removedCount,
  };
}
