import {
  COMPANY_TYPE_CODES,
  INDIAN_STATE_CODES,
  MIN_INCORPORATION_YEAR,
} from '../data/indianCodes';
import type { CodeSegment, EntityType, ListingStatus, ParsedIdentifier } from './types';

const VALID_LLPIN_REGEX = /^[A-Z]{3}-?\d{4}$/;

export function getCurrentYear(): number {
  return new Date().getFullYear();
}

function classifyCandidate(value: string): EntityType {
  if (VALID_LLPIN_REGEX.test(value)) {
    return 'LLP';
  }

  const len = value.length;

  // Likely a CIN if it is close to 21 chars or longer and resembles a code (not plain prose)
  if (len >= 10 && !/\s/.test(value) && /\d/.test(value)) {
    return 'Company';
  }

  if (/^[LU]\d{4,}/.test(value)) {
    return 'Company';
  }

  if (value.includes('-') && value.indexOf('-') >= 1 && value.indexOf('-') <= 4 && len <= 9) {
    return 'LLP';
  }

  if (len >= 6 && len <= 9 && /^[A-Z]{2,4}\d/.test(value)) {
    return 'LLP';
  }

  if (/^[A-Z]{3}-?\d+$/.test(value)) {
    return 'LLP';
  }

  return 'Unknown';
}

function validateCIN(
  value: string,
  lineNumber: number,
  raw: string,
  maxYear: number,
  idSuffix = '',
): ParsedIdentifier {
  const errors: string[] = [];
  const segments: CodeSegment[] = [];

  const expectedLength = 21;
  const actualLength = value.length;

  let listingStatus: ListingStatus | null = null;
  let nicCode: string | null = null;
  let stateCode: string | null = null;
  let stateName: string | null = null;
  let incorporationYear: number | null = null;
  let companyTypeCode: string | null = null;
  let companyTypeLabel: string | null = null;
  let registrationNumber: string | null = null;

  if (actualLength !== expectedLength) {
    errors.push(`Invalid CIN length: expected ${expectedLength} characters, got ${actualLength}`);
  }

  // Position 1: Listing status (L or U)
  const listingPart = value.slice(0, 1);
  if (listingPart.length > 0) {
    const isListingValid = listingPart === 'L' || listingPart === 'U';
    if (isListingValid) {
      listingStatus = listingPart === 'L' ? 'Listed' : 'Unlisted';
      segments.push({ text: listingPart, valid: true, label: `Listing status (${listingStatus})` });
    } else {
      const msg = `Listing status (pos 1) must be "L" or "U", got "${listingPart}"`;
      errors.push(msg);
      segments.push({ text: listingPart, valid: false, label: 'Listing status', error: msg });
    }
  }

  // Positions 2–6: 5-digit NIC industry code
  const nicPart = value.slice(1, 6);
  if (nicPart.length > 0) {
    const isNicValid = /^\d{5}$/.test(nicPart);
    if (isNicValid) {
      nicCode = nicPart;
      segments.push({ text: nicPart, valid: true, label: 'NIC industry code' });
    } else {
      const msg =
        nicPart.length < 5
          ? `NIC code (pos 2–6) expected 5 digits, got ${nicPart.length} ("${nicPart}")`
          : `NIC code (pos 2–6) must be 5 digits, got "${nicPart}"`;
      errors.push(msg);
      segments.push({ text: nicPart, valid: false, label: 'NIC industry code', error: msg });
    }
  }

  // Positions 7–8: 2-letter Indian state/UT code
  const statePart = value.slice(6, 8);
  if (statePart.length > 0) {
    const matchedState = INDIAN_STATE_CODES[statePart];
    if (statePart.length === 2 && matchedState) {
      stateCode = statePart;
      stateName = matchedState;
      segments.push({ text: statePart, valid: true, label: `State (${matchedState})` });
    } else {
      const msg =
        statePart.length < 2
          ? `State code (pos 7–8) expected 2 letters, got ${statePart.length} ("${statePart}")`
          : !/^[A-Z]{2}$/.test(statePart)
            ? `State code (pos 7–8) must be 2 letters, got "${statePart}"`
            : `State code (pos 7–8) "${statePart}" is not a valid Indian state/UT code`;
      errors.push(msg);
      segments.push({ text: statePart, valid: false, label: 'State code', error: msg });
    }
  }

  // Positions 9–12: 4-digit incorporation year (1850 to current year)
  const yearPart = value.slice(8, 12);
  if (yearPart.length > 0) {
    const isFourDigits = /^\d{4}$/.test(yearPart);
    const parsedYear = isFourDigits ? Number.parseInt(yearPart, 10) : Number.NaN;
    const isYearInRange =
      isFourDigits && parsedYear >= MIN_INCORPORATION_YEAR && parsedYear <= maxYear;

    if (isYearInRange) {
      incorporationYear = parsedYear;
      segments.push({ text: yearPart, valid: true, label: 'Incorporation year' });
    } else {
      const msg =
        yearPart.length < 4
          ? `Year (pos 9–12) expected 4 digits, got ${yearPart.length} ("${yearPart}")`
          : !isFourDigits
            ? `Year (pos 9–12) must be 4 digits, got "${yearPart}"`
            : parsedYear > maxYear
              ? `Position 9–12: Year ${parsedYear} cannot be in the future (max ${maxYear})`
              : `Position 9–12: Year ${parsedYear} cannot be earlier than ${MIN_INCORPORATION_YEAR}`;
      errors.push(msg);
      segments.push({ text: yearPart, valid: false, label: 'Incorporation year', error: msg });
    }
  }

  // Positions 13–15: 3-letter company type code
  const typePart = value.slice(12, 15);
  if (typePart.length > 0) {
    const matchedType = COMPANY_TYPE_CODES[typePart];
    if (typePart.length === 3 && matchedType) {
      companyTypeCode = typePart;
      companyTypeLabel = matchedType;
      segments.push({ text: typePart, valid: true, label: `Company type (${matchedType})` });
    } else {
      const msg =
        typePart.length < 3
          ? `Company type (pos 13–15) expected 3 letters, got ${typePart.length} ("${typePart}")`
          : !/^[A-Z]{3}$/.test(typePart)
            ? `Company type (pos 13–15) must be 3 letters, got "${typePart}"`
            : `Company type (pos 13–15) "${typePart}" is not a recognized code`;
      errors.push(msg);
      segments.push({ text: typePart, valid: false, label: 'Company type', error: msg });
    }
  }

  // Positions 16–21: 6-digit registration number
  const regPart = value.slice(15, 21);
  if (regPart.length > 0) {
    const isRegValid = /^\d{6}$/.test(regPart);
    if (isRegValid) {
      registrationNumber = regPart;
      segments.push({ text: regPart, valid: true, label: 'Registration number' });
    } else {
      const msg =
        regPart.length < 6
          ? `Registration no. (pos 16–21) expected 6 digits, got ${regPart.length} ("${regPart}")`
          : `Registration no. (pos 16–21) must be 6 digits, got "${regPart}"`;
      errors.push(msg);
      segments.push({ text: regPart, valid: false, label: 'Registration number', error: msg });
    }
  }

  if (actualLength > expectedLength) {
    const extraPart = value.slice(expectedLength);
    segments.push({
      text: extraPart,
      valid: false,
      label: 'Extra characters',
      error: `Unexpected extra characters beyond length ${expectedLength}: "${extraPart}"`,
    });
  }

  return {
    id: `${lineNumber}-${value}${idSuffix}`,
    lineNumber,
    raw,
    value,
    isValid: errors.length === 0,
    entityType: 'Company',
    listingStatus,
    nicCode,
    stateCode,
    stateName,
    incorporationYear,
    companyTypeCode,
    companyTypeLabel,
    registrationNumber,
    segments,
    errors,
    primaryError: errors.length > 0 ? errors[0] : null,
    wasNormalized: false,
    normalizationChanges: [],
    isDuplicate: false,
    duplicateOfLine: null,
  };
}

function validateLLPIN(
  value: string,
  lineNumber: number,
  raw: string,
  idSuffix = '',
): ParsedIdentifier {
  const errors: string[] = [];
  const segments: CodeSegment[] = [];

  if (VALID_LLPIN_REGEX.test(value)) {
    const hasHyphen = value.includes('-');
    segments.push({ text: value.slice(0, 3), valid: true, label: 'LLPIN letters' });
    if (hasHyphen) {
      segments.push({ text: '-', valid: true, label: 'Optional hyphen' });
      segments.push({ text: value.slice(4), valid: true, label: 'LLPIN digits' });
    } else {
      segments.push({ text: value.slice(3), valid: true, label: 'LLPIN digits' });
    }

    return {
      id: `${lineNumber}-${value}${idSuffix}`,
      lineNumber,
      raw,
      value,
      isValid: true,
      entityType: 'LLP',
      listingStatus: null,
      nicCode: null,
      stateCode: null,
      stateName: null,
      incorporationYear: null,
      companyTypeCode: null,
      companyTypeLabel: null,
      registrationNumber: null,
      segments,
      errors: [],
      primaryError: null,
      wasNormalized: false,
      normalizationChanges: [],
      isDuplicate: false,
      duplicateOfLine: null,
    };
  }

  const hyphenIndex = value.indexOf('-');
  const hasSingleHyphen = hyphenIndex !== -1 && hyphenIndex === value.lastIndexOf('-');
  const actualLength = value.length;

  if (hasSingleHyphen) {
    const left = value.slice(0, hyphenIndex);
    const right = value.slice(hyphenIndex + 1);
    const expectedLength = 8;

    if (actualLength !== expectedLength) {
      errors.push(
        `Invalid LLPIN length: expected ${expectedLength} characters (with hyphen), got ${actualLength}`,
      );
    }

    const leftValid = /^[A-Z]{3}$/.test(left);
    if (!leftValid) {
      errors.push(
        left.length !== 3
          ? `LLPIN prefix expected 3 uppercase letters, got ${left.length} ("${left}")`
          : `LLPIN prefix must be 3 uppercase letters, got "${left}"`,
      );
    }

    const rightValid = /^\d{4}$/.test(right);
    if (!rightValid) {
      errors.push(
        right.length !== 4
          ? `LLPIN digits expected 4 digits, got ${right.length} ("${right}")`
          : `LLPIN suffix must be 4 digits, got "${right}"`,
      );
    }

    if (left.length > 0) {
      segments.push({ text: left, valid: leftValid, label: 'LLPIN prefix' });
    }
    segments.push({
      text: '-',
      valid: hyphenIndex === 3,
      label: 'Hyphen',
      error: hyphenIndex === 3 ? undefined : 'Hyphen must appear after the first 3 letters',
    });
    if (right.length > 0) {
      segments.push({ text: right, valid: rightValid, label: 'LLPIN digits' });
    }
  } else {
    const expectedLength = 7;

    if (actualLength !== expectedLength && actualLength !== 8) {
      errors.push(
        `Invalid LLPIN length: expected 7 characters (or 8 with hyphen), got ${actualLength}`,
      );
    }

    const prefix = value.slice(0, 3);
    const digits = value.slice(3, 7);
    const extra = value.slice(7);

    const prefixValid = /^[A-Z]{3}$/.test(prefix);
    if (!prefixValid) {
      errors.push(
        prefix.length < 3
          ? `LLPIN prefix expected 3 uppercase letters, got ${prefix.length} ("${prefix}")`
          : `LLPIN prefix must be 3 uppercase letters, got "${prefix}"`,
      );
    }

    const digitsValid = /^\d{4}$/.test(digits);
    if (digits.length > 0 && !digitsValid) {
      errors.push(
        digits.length < 4
          ? `LLPIN digits expected 4 digits, got ${digits.length} ("${digits}")`
          : `LLPIN suffix must be 4 digits, got "${digits}"`,
      );
    }

    if (prefix.length > 0) {
      segments.push({ text: prefix, valid: prefixValid, label: 'LLPIN prefix' });
    }
    if (digits.length > 0) {
      segments.push({ text: digits, valid: digitsValid, label: 'LLPIN digits' });
    }
    if (extra.length > 0) {
      errors.push(`Unexpected extra characters: "${extra}"`);
      segments.push({ text: extra, valid: false, label: 'Extra characters' });
    }
  }

  return {
    id: `${lineNumber}-${value}${idSuffix}`,
    lineNumber,
    raw,
    value,
    isValid: false,
    entityType: 'LLP',
    listingStatus: null,
    nicCode: null,
    stateCode: null,
    stateName: null,
    incorporationYear: null,
    companyTypeCode: null,
    companyTypeLabel: null,
    registrationNumber: null,
    segments,
    errors,
    primaryError: errors[0] ?? 'Invalid LLPIN format (expected AAA1234 or AAA-1234)',
    wasNormalized: false,
    normalizationChanges: [],
    isDuplicate: false,
    duplicateOfLine: null,
  };
}

export function validateNormalizedIdentifier(
  value: string,
  lineNumber = 1,
  raw = value,
  currentYear = getCurrentYear(),
  idSuffix = '',
): ParsedIdentifier {
  const normalized = value.trim().toUpperCase();
  const entity = classifyCandidate(normalized);

  if (entity === 'LLP') {
    return validateLLPIN(normalized, lineNumber, raw, idSuffix);
  }

  if (entity === 'Company') {
    return validateCIN(normalized, lineNumber, raw, currentYear, idSuffix);
  }

  const len = normalized.length;
  const error = `Unrecognized format: expected 21 chars (CIN) or 7–8 chars (LLPIN), got ${len}`;

  return {
    id: `${lineNumber}-${normalized}${idSuffix}`,
    lineNumber,
    raw,
    value: normalized,
    isValid: false,
    entityType: 'Unknown',
    listingStatus: null,
    nicCode: null,
    stateCode: null,
    stateName: null,
    incorporationYear: null,
    companyTypeCode: null,
    companyTypeLabel: null,
    registrationNumber: null,
    segments: [{ text: normalized, valid: false, label: 'Unrecognized identifier', error }],
    errors: [error],
    primaryError: error,
    wasNormalized: false,
    normalizationChanges: [],
    isDuplicate: false,
    duplicateOfLine: null,
  };
}
