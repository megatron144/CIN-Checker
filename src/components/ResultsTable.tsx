import { AlertCircle, CheckCircle2, MapPin, Tag } from 'lucide-react';
import type { ParsedIdentifier } from '../utils/validator';
import { SegmentedCode } from './SegmentedCode';

interface ResultsTableProps {
  rows: ParsedIdentifier[];
  totalCount: number;
  onResetFilters: () => void;
}

export function ResultsTable({ rows, totalCount, onResetFilters }: ResultsTableProps) {
  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <p className="text-sm font-medium text-slate-700">
          {totalCount === 0
            ? 'No identifiers entered yet'
            : 'No entries match your current filter or search'}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {totalCount === 0
            ? 'Paste one or more CINs or LLPINs above, or click Load Sample Data to see an example.'
            : 'Try clearing the search box or switching back to the All filter.'}
        </p>
        {totalCount > 0 && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 cursor-pointer"
          >
            Reset filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th scope="col" className="px-4 py-3 w-[44%]">
                Status / Identifier
              </th>
              <th scope="col" className="px-4 py-3 w-[12%]">
                Entity Type
              </th>
              <th scope="col" className="px-4 py-3 w-[13%]">
                Listing Status
              </th>
              <th scope="col" className="px-4 py-3 w-[13%]">
                Year of Inc.
              </th>
              <th scope="col" className="px-4 py-3 w-[18%]">
                Company Type
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((item) => {
              const isLLPOrUnknown = item.entityType === 'LLP' || item.entityType === 'Unknown';

              return (
                <tr
                  key={item.id}
                  className={`align-top transition-colors ${
                    item.isValid ? 'hover:bg-slate-50/70' : 'bg-rose-50/25 hover:bg-rose-50/50'
                  }`}
                >
                  {/* Column 1: Valid/Invalid + highlighted code + error or subtle state/NIC metadata */}
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.isValid ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Valid
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
                          <AlertCircle className="h-3 w-3" aria-hidden="true" />
                          Invalid
                        </span>
                      )}
                      <SegmentedCode segments={item.segments} isValid={item.isValid} />
                    </div>

                    {!item.isValid && item.errors.length > 0 && (
                      <div className="mt-1.5 space-y-0.5">
                        {item.errors.map((err, idx) => (
                          <p key={idx} className="text-xs leading-snug text-rose-600">
                            {err}
                          </p>
                        ))}
                      </div>
                    )}

                    {item.isValid && item.entityType === 'Company' && item.stateCode && item.nicCode && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-slate-400" aria-hidden="true" />
                          <span>
                            {item.stateName ? `${item.stateName} (${item.stateCode})` : item.stateCode}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Tag className="h-3 w-3 text-slate-400" aria-hidden="true" />
                          <span>NIC {item.nicCode}</span>
                        </span>
                      </div>
                    )}
                  </td>

                  {/* Column 2: Company or LLP */}
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {item.entityType === 'Company' ? (
                      <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-100">
                        Company
                      </span>
                    ) : item.entityType === 'LLP' ? (
                      <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200/80">
                        LLP
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                        Unknown
                      </span>
                    )}
                  </td>

                  {/* Column 3: Listed or Unlisted (N/A for LLPs) */}
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {isLLPOrUnknown ? (
                      <span className="text-xs font-medium text-slate-400">N/A</span>
                    ) : item.listingStatus ? (
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
                          item.listingStatus === 'Listed'
                            ? 'bg-sky-50 text-sky-700 ring-sky-200/80'
                            : 'bg-slate-100 text-slate-700 ring-slate-200'
                        }`}
                      >
                        {item.listingStatus}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>

                  {/* Column 4: Year of Incorporation (N/A for LLPs) */}
                  <td className="px-4 py-3.5 whitespace-nowrap font-mono text-[13px] tabular-nums">
                    {isLLPOrUnknown ? (
                      <span className="font-sans text-xs font-medium text-slate-400">N/A</span>
                    ) : item.incorporationYear !== null ? (
                      <span className="text-slate-800">{item.incorporationYear}</span>
                    ) : (
                      <span className="font-sans text-xs text-slate-400">—</span>
                    )}
                  </td>

                  {/* Column 5: Company Type (N/A for LLPs) */}
                  <td className="px-4 py-3.5">
                    {isLLPOrUnknown ? (
                      <span className="text-xs font-medium text-slate-400">N/A</span>
                    ) : item.companyTypeCode ? (
                      <div className="leading-tight">
                        <span className="font-mono text-xs font-semibold text-slate-800">
                          {item.companyTypeCode}
                        </span>
                        {item.companyTypeLabel && (
                          <p className="mt-0.5 text-[11px] text-slate-500">{item.companyTypeLabel}</p>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
