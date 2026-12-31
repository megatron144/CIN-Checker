import { AlertCircle, CheckCircle2, ExternalLink } from 'lucide-react';
import { FILESURE_HOME_URL, MCA_MASTER_DATA_URL, getVerifyUrl } from '../lib/verify';
import type { CodeSegment, ParsedIdentifier } from '../lib/types';

interface SegmentMeta {
  title: string;
  position: string;
  detail: string;
  chipClass: string;
}

function getSegmentMeta(
  item: ParsedIdentifier,
  segment: CodeSegment,
  index: number,
  allSegments: CodeSegment[],
): SegmentMeta {
  if (!segment.valid) {
    let title = segment.label;
    let position: string;

    if (item.entityType === 'Company') {
      if (index === 0) {
        title = 'Listing';
        position = 'POS 1';
      } else if (index === 1) {
        title = 'Industry Code';
        position = 'POS 2–6';
      } else if (index === 2) {
        title = 'State';
        position = 'POS 7–8';
      } else if (index === 3) {
        title = 'Year';
        position = 'POS 9–12';
      } else if (index === 4) {
        title = 'Company Type';
        position = 'POS 13–15';
      } else if (index === 5) {
        title = 'Reg No';
        position = 'POS 16–21';
      } else {
        title = 'Extra';
        position = 'POS 22+';
      }
    } else if (item.entityType === 'LLP') {
      const hasHyphen = allSegments.some((s) => s.text === '-');
      if (segment.label.includes('prefix') || segment.label.includes('letters')) {
        title = 'Letters';
        position = 'POS 1–3';
      } else if (segment.text === '-') {
        title = 'Hyphen';
        position = 'POS 4';
      } else if (segment.label.includes('digits')) {
        title = 'Digits';
        position = hasHyphen ? 'POS 5–8' : 'POS 4–7';
      } else {
        title = 'Extra';
        position = 'EXTRA';
      }
    } else {
      title = 'Identifier';
      position = `${segment.text.length} CHARS`;
    }

    const matchingError =
      segment.error ??
      item.errors.find((err) => {
        const lower = err.toLowerCase();
        if (title === 'Listing') return lower.includes('listing');
        if (title === 'Industry Code') return lower.includes('nic');
        if (title === 'State') return lower.includes('state');
        if (title === 'Year') return lower.includes('year');
        if (title === 'Company Type') return lower.includes('company type');
        if (title === 'Reg No') return lower.includes('registration');
        if (title === 'Letters') return lower.includes('prefix');
        if (title === 'Digits') return lower.includes('digit') || lower.includes('suffix');
        if (title === 'Hyphen') return lower.includes('hyphen');
        if (title === 'Extra') return lower.includes('extra');
        return false;
      }) ??
      'Invalid segment';

    return {
      title,
      position,
      detail: matchingError,
      chipClass:
        'border-rose-300 bg-rose-50/90 text-rose-900 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200',
    };
  }

  if (item.entityType === 'Company') {
    switch (index) {
      case 0:
        return {
          title: 'Listing',
          position: 'POS 1',
          detail: item.listingStatus ?? 'Valid',
          chipClass:
            'border-sky-200 bg-sky-50/80 text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200',
        };
      case 1:
        return {
          title: 'Industry Code',
          position: 'POS 2–6',
          detail: '5-digit NIC code',
          chipClass:
            'border-violet-200 bg-violet-50/80 text-violet-900 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-200',
        };
      case 2:
        return {
          title: 'State',
          position: 'POS 7–8',
          detail: item.stateName ?? item.stateCode ?? 'Valid state',
          chipClass:
            'border-teal-200 bg-teal-50/80 text-teal-900 dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-200',
        };
      case 3:
        return {
          title: 'Year',
          position: 'POS 9–12',
          detail: 'Incorporation year',
          chipClass:
            'border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200',
        };
      case 4:
        return {
          title: 'Company Type',
          position: 'POS 13–15',
          detail: item.companyTypeLabel ?? item.companyTypeCode ?? 'Valid type',
          chipClass:
            'border-indigo-200 bg-indigo-50/80 text-indigo-900 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-200',
        };
      case 5:
        return {
          title: 'Reg No',
          position: 'POS 16–21',
          detail: '6-digit ROC serial',
          chipClass:
            'border-slate-200 bg-slate-100/80 text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100',
        };
    }
  }

  if (item.entityType === 'LLP') {
    const hasHyphen = allSegments.some((s) => s.text === '-');
    if (segment.text === '-') {
      return {
        title: 'Hyphen',
        position: 'POS 4',
        detail: 'Standard separator',
        chipClass:
          'border-slate-200 bg-slate-100/80 text-slate-800 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200',
      };
    }
    if (segment.label.includes('letters') || segment.label.includes('prefix')) {
      return {
        title: 'Letters',
        position: 'POS 1–3',
        detail: '3 uppercase letters',
        chipClass:
          'border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200',
      };
    }
    return {
      title: 'Digits',
      position: hasHyphen ? 'POS 5–8' : 'POS 4–7',
      detail: '4-digit LLP number',
      chipClass:
        'border-teal-200 bg-teal-50/80 text-teal-900 dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-200',
    };
  }

  return {
    title: segment.label,
    position: `SEG ${index + 1}`,
    detail: 'Valid segment',
    chipClass:
      'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
  };
}

interface SegmentBreakdownProps {
  item: ParsedIdentifier;
}

export function SegmentBreakdown({ item }: SegmentBreakdownProps) {
  const expectedLengthLabel =
    item.entityType === 'Company'
      ? '21 chars'
      : item.entityType === 'LLP'
        ? item.value.includes('-')
          ? '8 chars'
          : '7 chars'
        : '21 (CIN) or 7–8 (LLP)';

  const lengthMatches =
    (item.entityType === 'Company' && item.value.length === 21) ||
    (item.entityType === 'LLP' &&
      (item.value.includes('-') ? item.value.length === 8 : item.value.length === 7));

  return (
    <div className="animate-drawer-reveal rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-700/80 dark:bg-slate-900/70">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {item.isValid ? (
            <CheckCircle2 className="h-4 w-4 text-[#059669] dark:text-emerald-400" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 text-[#E11D48] dark:text-rose-400" aria-hidden="true" />
          )}
          <span className="text-xs font-semibold text-[#0F172A] dark:text-slate-100">
            Segment Breakdown
          </span>
          <span className="text-[11px] text-slate-400 dark:text-slate-500">·</span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Line <span className="font-mono tabular-nums">{item.lineNumber}</span>
          </span>
          {item.isDuplicate && item.duplicateOfLine !== null && (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-[#D97706] ring-1 ring-inset ring-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/30">
              Duplicate of line <span className="font-mono tabular-nums">{item.duplicateOfLine}</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 font-medium ring-1 ring-inset ${
              lengthMatches
                ? 'bg-emerald-50 text-[#059669] ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30'
                : 'bg-rose-50 text-[#E11D48] ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30'
            }`}
          >
            Length: <span className="font-mono tabular-nums">{item.value.length}</span> /{' '}
            <span className="font-mono tabular-nums">{expectedLengthLabel}</span>
          </span>
          {item.wasNormalized && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600 ring-1 ring-inset ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
              Normalized from <span className="font-mono">{item.raw}</span>
              {item.normalizationChanges.length > 0 && (
                <span className="text-slate-400 dark:text-slate-500">
                  {' '}
                  ({item.normalizationChanges.join(', ')})
                </span>
              )}
            </span>
          )}
        </div>
      </div>

      {/* Color-coded segment chips */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {item.segments.map((segment, index) => {
          const meta = getSegmentMeta(item, segment, index, item.segments);
          return (
            <div
              key={`${index}-${segment.text}-${meta.title}`}
              className={`flex flex-col justify-between rounded-lg border px-3 py-2.5 transition-colors ${meta.chipClass}`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider opacity-75">
                  {meta.title}
                </span>
                <span className="font-mono text-[9px] font-medium opacity-55">
                  {meta.position}
                </span>
              </div>
              <div className="my-1.5 font-mono text-base font-semibold tracking-wide">
                {segment.text}
              </div>
              <div
                className={`text-[11px] leading-snug ${
                  segment.valid
                    ? 'opacity-80'
                    : 'font-medium text-[#E11D48] dark:text-rose-300'
                }`}
              >
                {meta.detail}
              </div>
            </div>
          );
        })}
      </div>

      {!item.isValid && item.errors.length > 0 && (
        <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 dark:border-rose-500/30 dark:bg-rose-500/10">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#E11D48] dark:text-rose-300">
            Validation {item.errors.length === 1 ? 'Issue' : 'Issues'} ({item.errors.length})
          </p>
          <ul className="mt-1 space-y-0.5 text-xs text-rose-700 dark:text-rose-200">
            {item.errors.map((err, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#E11D48] dark:bg-rose-400" />
                <span>{err}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {item.isValid && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-3 text-[11px] dark:border-slate-800">
          <span className="font-medium text-slate-500 dark:text-slate-400">Official lookup:</span>
          <a
            href={getVerifyUrl(item.value)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 font-medium text-[#4F46E5] ring-1 ring-inset ring-[#E2E8F0] transition hover:bg-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] dark:bg-slate-800 dark:text-indigo-300 dark:ring-slate-700 dark:hover:bg-slate-700"
          >
            <span>Verify on FileSure / MCA</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href={FILESURE_HOME_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-slate-600 transition hover:bg-slate-200/60 hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <span>FileSure</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href={MCA_MASTER_DATA_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-slate-600 transition hover:bg-slate-200/60 hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <span>MCA Master Data</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      )}
    </div>
  );
}
