export type EntityType = 'Company' | 'LLP' | 'Unknown';
export type ListingStatus = 'Listed' | 'Unlisted';

export interface CodeSegment {
  text: string;
  valid: boolean;
  label: string;
  error?: string;
}

export interface ParsedIdentifier {
  id: string;
  lineNumber: number;
  raw: string;
  value: string;
  isValid: boolean;
  entityType: EntityType;
  listingStatus: ListingStatus | null;
  nicCode: string | null;
  stateCode: string | null;
  stateName: string | null;
  incorporationYear: number | null;
  companyTypeCode: string | null;
  companyTypeLabel: string | null;
  registrationNumber: string | null;
  segments: CodeSegment[];
  errors: string[];
  primaryError: string | null;
  wasNormalized: boolean;
  normalizationChanges: string[];
  isDuplicate: boolean;
  duplicateOfLine: number | null;
}

export interface ExtractedCandidate {
  lineNumber: number;
  raw: string;
  extractedFromMessyLine: boolean;
}

export interface ExtractionResult {
  candidates: ExtractedCandidate[];
  ignoredLineCount: number;
  didCleanup: boolean;
}

export interface NormalizationResult {
  raw: string;
  value: string;
  wasNormalized: boolean;
  changes: string[];
}

export interface BatchStats {
  total: number;
  valid: number;
  invalid: number;
  companies: number;
  llps: number;
  duplicates: number;
  normalized: number;
}

export interface ProcessedBatch {
  items: ParsedIdentifier[];
  stats: BatchStats;
  didCleanup: boolean;
  ignoredLineCount: number;
}
