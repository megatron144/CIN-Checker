import type { NormalizationResult } from './types';

const LLPIN_NO_HYPHEN_REGEX = /^[A-Z]{3}\d{4}$/;
const CIN_SPACED_REGEX = /^[A-Z]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;

/**
 * Auto-normalizes a raw identifier string without mutating invalid codes into misleading strings:
 * - Trims leading/trailing whitespace
 * - Converts lowercase letters to uppercase
 * - Collapses stray internal spaces inside CIN/LLPIN-shaped values
 * - Inserts standard hyphen into 7-character LLPINs (e.g. `aad8585` -> `AAD-8585`)
 */
export function normalizeCandidate(rawInput: string): NormalizationResult {
  const trimmed = rawInput.trim();
  const changes: string[] = [];

  if (trimmed !== rawInput) {
    changes.push('trimmed whitespace');
  }

  let working = trimmed.toUpperCase();
  if (working !== trimmed) {
    changes.push('uppercased');
  }

  // Collapse stray internal spaces if removing them forms a valid-shape CIN or LLPIN
  if (/\s/.test(working)) {
    const withoutSpaces = working.replace(/\s+/g, '');
    const looksLikeCin = CIN_SPACED_REGEX.test(withoutSpaces);
    const looksLikeLlpin = /^[A-Z]{3}-?\d{4}$/.test(withoutSpaces);
    if (looksLikeCin || looksLikeLlpin) {
      working = withoutSpaces;
      changes.push('removed spaces');
    }
  }

  // Standardize LLPIN hyphenation: e.g. AAD8585 -> AAD-8585
  if (LLPIN_NO_HYPHEN_REGEX.test(working)) {
    working = `${working.slice(0, 3)}-${working.slice(3)}`;
    changes.push('added hyphen');
  }

  return {
    raw: trimmed,
    value: working,
    wasNormalized: changes.length > 0 && working !== trimmed,
    changes,
  };
}
