import { Fragment, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  MapPin,
  Tag,
} from 'lucide-react';
import type { ParsedIdentifier } from '../lib/types';
import { getVerifyUrl } from '../lib/verify';
import { SegmentBreakdown } from './SegmentBreakdown';
import { SegmentedCode } from './SegmentedCode';

interface ResultsTableProps {
  rows: ParsedIdentifier[];
  totalCount: number;
  onResetFilters: () => void;
  onLoadQuickSample: () => void;
}

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }
}

export function ResultsTable({
  rows,
  totalCount,
  onResetFilters,
  onLoadQuickSample,
}: ResultsTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleExpanded = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handleCopyCode = async (e: React.MouseEvent, id: string, value: string) => {
    e.stopPropagation();
    await copyText(value);
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === id ? null : current));
    }, 1500);
  };

  if (rows.length === 0) {
    if (totalCount === 0) {
      return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white px-6 py-14 text-center shadow-sm sm:py-16 dark:border-slate-800 dark:bg-slate-900">
          {/* Minimal document + shield SVG illustration */}
          <svg
            viewBox="0 0 88 80"
            fill="none"
            aria-hidden="true"
            className="mb-5 h-20 w-22"
          >
            <rect
              x="16"
              y="8"
              width="46"
              height="60"
              rx="8"
              className="fill-slate-100 stroke-slate-300 dark:fill-slate-800 dark:stroke-slate-600"
              strokeWidth="1.5"
            />
            <rect
              x="25"
              y="22"
              width="28"
              height="4"
              rx="2"
              className="fill-slate-300 dark:fill-slate-600"
            />
            <rect
              x="25"
              y="32"
              width="22"
              height="4"
              rx="2"
              className="fill-slate-200 dark:fill-slate-700"
            />
            <rect
              x="25"
              y="42"
              width="16"
              height="4"
              rx="2"
              className="fill-slate-200 dark:fill-slate-700"
            />
            <path
              d="M60 36L74 41.5V52.5C74 61.5 68 68.5 60 71C52 68.5 46 61.5 46 52.5V41.5L60 36Z"
              className="fill-indigo-50 stroke-[#4F46E5] dark:fill-indigo-500/15 dark:stroke-indigo-400"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path
              d="M54.5 53.2L58.4 57L65.8 49"
              className="stroke-[#4F46E5] dark:stroke-indigo-300"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <p className="max-w-md text-sm font-medium text-slate-600 sm:text-[15px] dark:text-slate-300">
            Paste Indian CINs or LLPINs above to validate and decode them instantly.
          </p>

          <button
            type="button"
            onClick={onLoadQuickSample}
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4338CA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-2 active:scale-[0.98] cursor-pointer dark:focus-visible:ring-offset-slate-900"
          >
            Try with 10 real sample codes
          </button>
        </div>
      );
    }

    return (
      <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-14 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">
          No entries match your current filter or search
        </p>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          Try clearing the search query or switching back to the All filter.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-5 inline-flex min-h-[44px] items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] sm:min-h-0 sm:py-1.5 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          Reset filters
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Subtle interaction hint */}
      <div className="mb-2 flex items-center justify-end">
        <span className="text-[11px] text-slate-400 dark:text-slate-500">
          Click any row to inspect segment breakdown
        </span>
      </div>

      {/* Desktop / Tablet: 5-column table in exact requested order */}
      <div className="hidden overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm md:block dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-400">
                <th scope="col" className="w-[46%] px-5 py-3.5">
                  Status / Identifier
                </th>
                <th scope="col" className="w-[12%] px-4 py-3.5">
                  Entity Type
                </th>
                <th scope="col" className="w-[12%] px-4 py-3.5">
                  Listing Status
                </th>
                <th scope="col" className="w-[12%] px-4 py-3.5">
                  Year of Inc.
                </th>
                <th scope="col" className="w-[18%] px-5 py-3.5">
                  Company Type
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {rows.map((item) => {
                const isLLPOrUnknown = item.entityType === 'LLP' || item.entityType === 'Unknown';
                const isExpanded = expandedId === item.id;
                const isCopied = copiedId === item.id;
                const normalizedTooltip = item.wasNormalized
                  ? `Original: "${item.raw}" → Cleaned: "${item.value}" (${item.normalizationChanges.join(', ')})`
                  : undefined;

                return (
                  <Fragment key={item.id}>
                    <tr
                      onClick={() => toggleExpanded(item.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleExpanded(item.id);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-expanded={isExpanded}
                      className={`group cursor-pointer align-top transition-colors focus:outline-none focus-visible:bg-indigo-50/70 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#4F46E5] dark:focus-visible:bg-indigo-500/10 ${
                        isExpanded
                          ? 'bg-indigo-50/40 dark:bg-indigo-500/[0.06]'
                          : item.isValid
                            ? 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                            : 'bg-rose-50/20 hover:bg-rose-50/50 dark:bg-rose-500/[0.04] dark:hover:bg-rose-500/[0.08]'
                      }`}
                    >
                      {/* Column 1: Valid/Invalid + highlighted code + inline copy + verify link + badges + error or subtle state/NIC */}
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          {item.isValid ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#059669] ring-1 ring-inset ring-emerald-200/80 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/30">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              Valid
                            </span>
                          ) : (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#E11D48] ring-1 ring-inset ring-rose-200/80 dark:bg-rose-500/10 dark:text-rose-400 dark:ring-rose-500/30">
                              <AlertCircle className="h-3 w-3" aria-hidden="true" />
                              Invalid
                            </span>
                          )}

                          <div className="inline-flex items-center gap-1">
                            <SegmentedCode segments={item.segments} isValid={item.isValid} />
                            <button
                              type="button"
                              onClick={(e) => handleCopyCode(e, item.id, item.value)}
                              title={`Copy ${item.value}`}
                              aria-label={`Copy ${item.value}`}
                              className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] cursor-pointer ${
                                isCopied
                                  ? 'bg-emerald-50 text-[#059669] dark:bg-emerald-500/20 dark:text-emerald-400'
                                  : 'text-slate-400 opacity-70 hover:bg-slate-200/70 hover:text-slate-700 group-hover:opacity-100 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-slate-200'
                              }`}
                            >
                              {isCopied ? (
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>

                            {item.isValid && (
                              <a
                                href={getVerifyUrl(item.value)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                title="Verify on FileSure / MCA"
                                aria-label={`Verify ${item.value} on FileSure / MCA`}
                                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 opacity-70 transition hover:bg-indigo-50 hover:text-[#4F46E5] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] group-hover:opacity-100 dark:text-slate-500 dark:hover:bg-indigo-500/20 dark:hover:text-indigo-300"
                              >
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            )}
                          </div>

                          {item.wasNormalized && (
                            <span
                              title={normalizedTooltip}
                              className="inline-flex shrink-0 items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-inset ring-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                            >
                              Normalized
                            </span>
                          )}

                          {item.isDuplicate && item.duplicateOfLine !== null && (
                            <span className="inline-flex shrink-0 items-center rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-[#D97706] ring-1 ring-inset ring-amber-200/90 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/30">
                              Duplicate of line{' '}
                              <span className="ml-1 font-mono tabular-nums">
                                {item.duplicateOfLine}
                              </span>
                            </span>
                          )}
                        </div>

                        {!item.isValid && item.errors.length > 0 && (
                          <div className="mt-1.5 space-y-0.5">
                            {item.errors.map((err, idx) => (
                              <p
                                key={idx}
                                className="text-xs leading-snug text-[#E11D48] dark:text-rose-400"
                              >
                                {err}
                              </p>
                            ))}
                          </div>
                        )}

                        {item.isValid &&
                          item.entityType === 'Company' &&
                          item.stateCode &&
                          item.nicCode && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="inline-flex items-center gap-1">
                                <MapPin
                                  className="h-3 w-3 text-slate-400 dark:text-slate-500"
                                  aria-hidden="true"
                                />
                                <span>
                                  {item.stateName
                                    ? `${item.stateName} (${item.stateCode})`
                                    : item.stateCode}
                                </span>
                              </span>
                              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                <Tag
                                  className="h-3 w-3 text-slate-400 dark:text-slate-500"
                                  aria-hidden="true"
                                />
                                <span>NIC {item.nicCode}</span>
                              </span>
                            </div>
                          )}
                      </td>

                      {/* Column 2: Company or LLP */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        {item.entityType === 'Company' ? (
                          <span className="inline-flex items-center rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-[#2563EB] ring-1 ring-inset ring-blue-200/70 dark:bg-blue-500/10 dark:text-blue-400 dark:ring-blue-500/25">
                            Company
                          </span>
                        ) : item.entityType === 'LLP' ? (
                          <span className="inline-flex items-center rounded-md bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-[#D97706] ring-1 ring-inset ring-amber-200/70 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/25">
                            LLP
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            Unknown
                          </span>
                        )}
                      </td>

                      {/* Column 3: Listed or Unlisted (N/A for LLPs) */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        {isLLPOrUnknown ? (
                          <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                            N/A
                          </span>
                        ) : item.listingStatus ? (
                          <span
                            className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                              item.listingStatus === 'Listed'
                                ? 'bg-indigo-50 text-[#4F46E5] ring-indigo-200/70 dark:bg-indigo-500/10 dark:text-indigo-400 dark:ring-indigo-500/25'
                                : 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'
                            }`}
                          >
                            {item.listingStatus}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>

                      {/* Column 4: Year of Incorporation (N/A for LLPs) */}
                      <td className="px-4 py-4 whitespace-nowrap font-mono text-[13px] font-medium tabular-nums">
                        {isLLPOrUnknown ? (
                          <span className="font-sans text-xs font-medium text-slate-400 dark:text-slate-500">
                            N/A
                          </span>
                        ) : item.incorporationYear !== null ? (
                          <span className="text-[#0F172A] dark:text-slate-200">
                            {item.incorporationYear}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>

                      {/* Column 5: Company Type (N/A for LLPs) + expand chevron */}
                      <td className="px-5 py-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            {isLLPOrUnknown ? (
                              <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                                N/A
                              </span>
                            ) : item.companyTypeCode ? (
                              <div className="leading-tight">
                                <span className="font-mono text-xs font-semibold text-[#0F172A] dark:text-slate-100">
                                  {item.companyTypeCode}
                                </span>
                                {item.companyTypeLabel && (
                                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                    {item.companyTypeLabel}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </div>
                          <ChevronDown
                            aria-hidden="true"
                            className={`mt-0.5 h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300 ${
                              isExpanded ? 'rotate-180 text-[#4F46E5] dark:text-indigo-400' : ''
                            }`}
                          />
                        </div>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-white dark:bg-slate-900">
                        <td colSpan={5} className="px-5 pt-1 pb-4">
                          <SegmentBreakdown item={item} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile: Scannable stacked cards */}
      <div className="space-y-3 md:hidden">
        {rows.map((item) => {
          const isLLPOrUnknown = item.entityType === 'LLP' || item.entityType === 'Unknown';
          const isExpanded = expandedId === item.id;
          const isCopied = copiedId === item.id;
          const normalizedTooltip = item.wasNormalized
            ? `Original: "${item.raw}" → Cleaned: "${item.value}"`
            : undefined;

          return (
            <div
              key={item.id}
              className={`overflow-hidden rounded-xl border bg-white shadow-sm transition-colors dark:bg-slate-900 ${
                isExpanded
                  ? 'border-indigo-300 ring-2 ring-[#4F46E5]/10 dark:border-indigo-500/50'
                  : item.isValid
                    ? 'border-[#E2E8F0] dark:border-slate-800'
                    : 'border-rose-200/90 dark:border-rose-500/30'
              }`}
            >
              <div
                onClick={() => toggleExpanded(item.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleExpanded(item.id);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-expanded={isExpanded}
                className="cursor-pointer p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#4F46E5]"
              >
                {/* Status + Entity + Chevron */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.isValid ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#059669] ring-1 ring-inset ring-emerald-200/80 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/30">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Valid
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#E11D48] ring-1 ring-inset ring-rose-200/80 dark:bg-rose-500/10 dark:text-rose-400 dark:ring-rose-500/30">
                        <AlertCircle className="h-3 w-3" aria-hidden="true" />
                        Invalid
                      </span>
                    )}

                    {item.entityType === 'Company' ? (
                      <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-[#2563EB] ring-1 ring-inset ring-blue-200/70 dark:bg-blue-500/10 dark:text-blue-400 dark:ring-blue-500/25">
                        Company
                      </span>
                    ) : item.entityType === 'LLP' ? (
                      <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-[#D97706] ring-1 ring-inset ring-amber-200/70 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/25">
                        LLP
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                        Unknown
                      </span>
                    )}
                  </div>

                  <ChevronDown
                    aria-hidden="true"
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                      isExpanded ? 'rotate-180 text-[#4F46E5] dark:text-indigo-400' : ''
                    }`}
                  />
                </div>

                {/* Identifier + copy + verify icons (fits 21-char CIN cleanly on 375px) */}
                <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg bg-[#F8FAFC] px-2.5 py-2 dark:bg-slate-800/70">
                  <div
                    className={`min-w-0 flex-1 ${
                      item.isValid
                        ? 'overflow-hidden break-all [&>span]:text-[12px] [&>span]:tracking-normal'
                        : 'break-words'
                    }`}
                  >
                    <SegmentedCode segments={item.segments} isValid={item.isValid} />
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={(e) => handleCopyCode(e, item.id, item.value)}
                      title={`Copy ${item.value}`}
                      aria-label={`Copy ${item.value}`}
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-lg transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] cursor-pointer ${
                        isCopied
                          ? 'bg-emerald-100 text-[#059669] dark:bg-emerald-500/20 dark:text-emerald-400'
                          : 'text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-slate-200'
                      }`}
                    >
                      {isCopied ? (
                        <Check className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Copy className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>

                    {item.isValid && (
                      <a
                        href={getVerifyUrl(item.value)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        title="Verify on FileSure / MCA"
                        aria-label={`Verify ${item.value} on FileSure / MCA`}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-400 transition hover:bg-indigo-50 hover:text-[#4F46E5] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] dark:text-slate-500 dark:hover:bg-indigo-500/20 dark:hover:text-indigo-300"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Normalized & Duplicate tags */}
                {(item.wasNormalized || (item.isDuplicate && item.duplicateOfLine !== null)) && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {item.wasNormalized && (
                      <span
                        title={normalizedTooltip}
                        className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-inset ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                      >
                        Normalized
                      </span>
                    )}
                    {item.isDuplicate && item.duplicateOfLine !== null && (
                      <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-[#D97706] ring-1 ring-inset ring-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/30">
                        Duplicate of line{' '}
                        <span className="ml-1 font-mono tabular-nums">
                          {item.duplicateOfLine}
                        </span>
                      </span>
                    )}
                  </div>
                )}

                {/* Error details or subtle state/NIC metadata */}
                {!item.isValid && item.errors.length > 0 && (
                  <div className="mt-2 space-y-0.5">
                    {item.errors.map((err, idx) => (
                      <p key={idx} className="text-xs leading-snug text-[#E11D48] dark:text-rose-400">
                        {err}
                      </p>
                    ))}
                  </div>
                )}

                {item.isValid &&
                  item.entityType === 'Company' &&
                  item.stateCode &&
                  item.nicCode && (
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-slate-400" aria-hidden="true" />
                        <span>
                          {item.stateName
                            ? `${item.stateName} (${item.stateCode})`
                            : item.stateCode}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Tag className="h-3 w-3 text-slate-400" aria-hidden="true" />
                        <span>NIC {item.nicCode}</span>
                      </span>
                    </div>
                  )}

                {/* Remaining metadata fields */}
                <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  <div>
                    <dt className="text-[10px] font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
                      Listing
                    </dt>
                    <dd className="mt-0.5 font-medium text-[#0F172A] dark:text-slate-200">
                      {isLLPOrUnknown ? (
                        <span className="text-slate-400 dark:text-slate-500">N/A</span>
                      ) : (
                        item.listingStatus ?? '—'
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
                      Year
                    </dt>
                    <dd className="mt-0.5 font-mono font-medium tabular-nums text-[#0F172A] dark:text-slate-200">
                      {isLLPOrUnknown ? (
                        <span className="font-sans text-slate-400 dark:text-slate-500">N/A</span>
                      ) : item.incorporationYear !== null ? (
                        item.incorporationYear
                      ) : (
                        '—'
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
                      Type
                    </dt>
                    <dd className="mt-0.5 font-medium text-[#0F172A] dark:text-slate-200">
                      {isLLPOrUnknown ? (
                        <span className="text-slate-400 dark:text-slate-500">N/A</span>
                      ) : item.companyTypeCode ? (
                        <span className="font-mono">{item.companyTypeCode}</span>
                      ) : (
                        '—'
                      )}
                    </dd>
                  </div>
                </dl>
              </div>

              {isExpanded && (
                <div className="border-t border-slate-100 p-3 dark:border-slate-800">
                  <SegmentBreakdown item={item} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
