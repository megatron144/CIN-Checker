import type { ParsedIdentifier } from '../lib/types';

export const TABLE_HEADERS = [
  'Status / Identifier',
  'Entity Type',
  'Listing Status',
  'Year of Incorporation',
  'Company Type',
] as const;

export function getDisplayRow(item: ParsedIdentifier): [string, string, string, string, string] {
  const statusLabel = item.isValid ? 'Valid' : 'Invalid';
  const details =
    item.isValid && item.entityType === 'Company' && item.stateCode && item.nicCode
      ? `${item.value} (${item.stateName ?? item.stateCode}, NIC ${item.nicCode})`
      : item.isValid
        ? item.value
        : `${item.value} — ${item.errors.join('; ')}`;

  const col1 = `${statusLabel}: ${details}`;
  const col2 = item.entityType;
  const col3 =
    item.entityType === 'LLP' || item.entityType === 'Unknown'
      ? 'N/A'
      : (item.listingStatus ?? '—');
  const col4 =
    item.entityType === 'LLP' || item.entityType === 'Unknown'
      ? 'N/A'
      : item.incorporationYear !== null
        ? String(item.incorporationYear)
        : '—';
  const col5 =
    item.entityType === 'LLP' || item.entityType === 'Unknown'
      ? 'N/A'
      : item.companyTypeCode
        ? item.companyTypeLabel
          ? `${item.companyTypeCode} (${item.companyTypeLabel})`
          : item.companyTypeCode
        : '—';

  return [col1, col2, col3, col4, col5];
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildCsv(rows: ParsedIdentifier[]): string {
  const csvHeaders = [
    'Status',
    'Identifier',
    'Entity Type',
    'Listing Status',
    'Year of Incorporation',
    'Company Type',
    'State',
    'NIC Code',
    'Error Details',
    'Line Number',
    'Normalized From',
    'Duplicate Of Line',
  ];

  const csvRows = rows.map((item) => {
    const isLLPOrUnknown = item.entityType === 'LLP' || item.entityType === 'Unknown';
    const listing = isLLPOrUnknown ? 'N/A' : (item.listingStatus ?? '');
    const year = isLLPOrUnknown
      ? 'N/A'
      : item.incorporationYear !== null
        ? String(item.incorporationYear)
        : '';
    const companyType = isLLPOrUnknown
      ? 'N/A'
      : item.companyTypeCode
        ? item.companyTypeLabel
          ? `${item.companyTypeCode} - ${item.companyTypeLabel}`
          : item.companyTypeCode
        : '';

    return [
      item.isValid ? 'Valid' : 'Invalid',
      item.value,
      item.entityType,
      listing,
      year,
      companyType,
      item.stateCode ? `${item.stateCode}${item.stateName ? ` (${item.stateName})` : ''}` : '',
      item.nicCode ?? '',
      item.errors.join('; '),
      String(item.lineNumber),
      item.wasNormalized ? item.raw : '',
      item.duplicateOfLine !== null ? String(item.duplicateOfLine) : '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [csvHeaders.map(escapeCsvCell).join(','), ...csvRows].join('\r\n');
}

export function buildTsv(rows: ParsedIdentifier[]): string {
  const header = TABLE_HEADERS.join('\t');
  const lines = rows.map((row) => getDisplayRow(row).join('\t'));
  return [header, ...lines].join('\n');
}

export function downloadCsvFile(rows: ParsedIdentifier[], filename = 'cin-llpin-results.csv'): void {
  const csv = buildCsv(rows);
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
