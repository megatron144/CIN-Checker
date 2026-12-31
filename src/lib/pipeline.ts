import { annotateDuplicates } from './dedupe';
import { extractIdentifiersSmart, extractLinesDirect } from './extract';
import { normalizeCandidate } from './normalize';
import type { ParsedIdentifier, ProcessedBatch } from './types';
import { getCurrentYear, validateNormalizedIdentifier } from './validate';

export interface ProcessOptions {
  smartExtract?: boolean;
  currentYear?: number;
}

/**
 * Pure end-to-end pipeline:
 * 1. Extracts identifier candidates (smart extraction or line-by-line)
 * 2. Auto-normalizes whitespace, casing, internal spaces, and LLPIN hyphens
 * 3. Validates every identifier strictly against MCA rules
 * 4. Annotates duplicates with the original 1-based line number of first occurrence
 * 5. Computes live summary statistics
 */
export function processIdentifiers(
  rawInput: string,
  options: ProcessOptions = {},
): ProcessedBatch {
  const smartExtract = options.smartExtract ?? true;
  const currentYear = options.currentYear ?? getCurrentYear();

  const extraction = smartExtract
    ? extractIdentifiersSmart(rawInput)
    : extractLinesDirect(rawInput);

  const validated: ParsedIdentifier[] = extraction.candidates.map((candidate, idx) => {
    const norm = normalizeCandidate(candidate.raw);
    const result = validateNormalizedIdentifier(
      norm.value,
      candidate.lineNumber,
      norm.raw,
      currentYear,
      `-${idx}`,
    );

    return {
      ...result,
      wasNormalized: norm.wasNormalized,
      normalizationChanges: norm.changes,
    };
  });

  const { items, duplicateCount } = annotateDuplicates(validated);

  let valid = 0;
  let invalid = 0;
  let companies = 0;
  let llps = 0;
  let normalized = 0;

  for (const item of items) {
    if (item.isValid) {
      valid += 1;
    } else {
      invalid += 1;
    }
    if (item.entityType === 'Company') {
      companies += 1;
    } else if (item.entityType === 'LLP') {
      llps += 1;
    }
    if (item.wasNormalized) {
      normalized += 1;
    }
  }

  return {
    items,
    stats: {
      total: items.length,
      valid,
      invalid,
      companies,
      llps,
      duplicates: duplicateCount,
      normalized,
    },
    didCleanup: extraction.didCleanup,
    ignoredLineCount: extraction.ignoredLineCount,
  };
}
