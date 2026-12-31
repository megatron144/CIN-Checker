import type { ExtractedCandidate, ExtractionResult } from './types';

// Match 21-char CIN-like tokens (with optional internal spaces between official segments)
const SPACED_CIN_REGEX =
  /(?<![A-Za-z0-9])[LU]\s*\d{5}\s*[A-Za-z]{2}\s*\d{4}\s*[A-Za-z]{3}\s*\d{6}(?![A-Za-z0-9])/gi;

// Match any 21-char alphanumeric token starting with a letter (catches broken CINs inside text)
const GENERIC_CIN_TOKEN_REGEX = /(?<![A-Za-z0-9])[A-Za-z][A-Za-z0-9]{20}(?![A-Za-z0-9])/g;

// Match LLPIN-like tokens: 3 letters + optional hyphen (with optional spaces around hyphen) + 4 digits
const LLPIN_TOKEN_REGEX = /(?<![A-Za-z0-9])[A-Za-z]{3}(?:\s*-\s*)?\d{4}(?![A-Za-z0-9])/g;

interface SpanMatch {
  start: number;
  end: number;
  text: string;
}

function overlaps(start: number, end: number, existing: SpanMatch[]): boolean {
  return existing.some((s) => start < s.end && end > s.start);
}

/**
 * Checks whether a standalone trimmed string or CSV/TSV cell looks like an attempted
 * (possibly broken) CIN or LLPIN so users still receive validation errors instead of silent drops.
 */
function isStandaloneIdentifierAttempt(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 6 || trimmed.length > 26) {
    return false;
  }
  // Must contain only alphanumerics, optional hyphens, or spaces
  if (!/^[A-Za-z0-9\-\s]+$/.test(trimmed)) {
    return false;
  }
  const compact = trimmed.replace(/\s+/g, '');
  if (compact.length < 6 || compact.length > 25) {
    return false;
  }
  const hasLetter = /[A-Za-z]/.test(compact);
  const hasDigit = /\d/.test(compact);
  if (!hasLetter || !hasDigit) {
    return false;
  }
  // Avoid flagging phrases like "Unit 12" or "Room 104" or "INV 2024" as attempts when space-separated
  const spaceParts = trimmed.split(/\s+/);
  if (spaceParts.length > 1) {
    // Allow internal spaces only if compacted length is 21 (spaced CIN) or matches LLPIN shape
    return (
      compact.length === 21 ||
      /^[A-Za-z]{3}-?\d{4}$/.test(compact)
    );
  }
  return true;
}

/**
 * Basic line-by-line extraction (Smart Extract OFF).
 * Preserves 1-based line numbers, ignores blank lines.
 */
export function extractLinesDirect(input: string): ExtractionResult {
  const lines = input.split(/\r?\n/);
  const candidates: ExtractedCandidate[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim();
    if (!trimmed) continue;
    candidates.push({
      lineNumber: i + 1,
      raw: trimmed,
      extractedFromMessyLine: false,
    });
  }

  return {
    candidates,
    ignoredLineCount: 0,
    didCleanup: false,
  };
}

/**
 * Smart Extractor for messy text, Excel/TSV pastes, CSV rows, and mixed notes.
 * Preserves exact 1-based source line numbers for duplicate tracking.
 */
export function extractIdentifiersSmart(input: string): ExtractionResult {
  const lines = input.split(/\r?\n/);
  const candidates: ExtractedCandidate[] = [];
  let ignoredLineCount = 0;
  let didCleanup = false;

  for (let i = 0; i < lines.length; i += 1) {
    const lineNumber = i + 1;
    const rawLine = lines[i];
    const trimmedLine = rawLine.trim();

    if (!trimmedLine) {
      continue;
    }

    const matches: SpanMatch[] = [];

    // 1. Spaced or contiguous CINs starting with L/U
    for (const m of trimmedLine.matchAll(SPACED_CIN_REGEX)) {
      const start = m.index ?? 0;
      const text = m[0];
      const end = start + text.length;
      if (!overlaps(start, end, matches)) {
        matches.push({ start, end, text });
      }
    }

    // 2. Generic 21-char alphanumeric tokens (catches invalid CINs like X01631KA2010PTC096843)
    for (const m of trimmedLine.matchAll(GENERIC_CIN_TOKEN_REGEX)) {
      const start = m.index ?? 0;
      const text = m[0];
      const end = start + text.length;
      if (!overlaps(start, end, matches)) {
        matches.push({ start, end, text });
      }
    }

    // 3. LLPIN-like tokens (e.g. AAA-1234, aad8585, AAA - 1234)
    for (const m of trimmedLine.matchAll(LLPIN_TOKEN_REGEX)) {
      const start = m.index ?? 0;
      const text = m[0];
      const end = start + text.length;
      if (!overlaps(start, end, matches)) {
        matches.push({ start, end, text });
      }
    }

    if (matches.length > 0) {
      matches.sort((a, b) => a.start - b.start);
      const lineHadExtraNoise =
        matches.length > 1 || matches[0].text.trim() !== trimmedLine;
      if (lineHadExtraNoise) {
        didCleanup = true;
      }
      for (const match of matches) {
        candidates.push({
          lineNumber,
          raw: match.text.trim(),
          extractedFromMessyLine: lineHadExtraNoise,
        });
      }
      continue;
    }

    // 4. Fallback for single standalone broken CIN/LLPIN line (e.g. L01631KA2010PTC09684 or AA1-1234)
    if (isStandaloneIdentifierAttempt(trimmedLine)) {
      candidates.push({
        lineNumber,
        raw: trimmedLine,
        extractedFromMessyLine: false,
      });
      continue;
    }

    // 5. Fallback for CSV/TSV/semicolon/pipe rows containing a broken code-like cell
    if (/[,\t;|]/.test(trimmedLine)) {
      const cells = trimmedLine.split(/[,\t;|]+/);
      const cellMatches: string[] = [];
      for (const cell of cells) {
        const cleanedCell = cell.trim().replace(/^["']|["']$/g, '');
        if (
          cleanedCell.length >= 6 &&
          cleanedCell.length <= 25 &&
          !/\s/.test(cleanedCell) &&
          /^[A-Za-z0-9\-]+$/.test(cleanedCell) &&
          /[A-Za-z]/.test(cleanedCell) &&
          /\d/.test(cleanedCell) &&
          // Require either hyphenated code or CIN/LLPIN-like start (letter followed by letters/digits)
          (cleanedCell.includes('-') || /^[A-Za-z][A-Za-z0-9]{5,}$/.test(cleanedCell))
        ) {
          cellMatches.push(cleanedCell);
        }
      }
      if (cellMatches.length > 0) {
        didCleanup = true;
        for (const cellText of cellMatches) {
          candidates.push({
            lineNumber,
            raw: cellText,
            extractedFromMessyLine: true,
          });
        }
        continue;
      }
    }

    // Irrelevant text line ignored
    ignoredLineCount += 1;
    didCleanup = true;
  }

  return {
    candidates,
    ignoredLineCount,
    didCleanup,
  };
}
