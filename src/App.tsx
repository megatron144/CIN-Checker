import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { ResultsTable } from './components/ResultsTable';
import { SummaryBar, type FilterKey, type SummaryCounts } from './components/SummaryBar';
import { SAMPLE_DATA } from './data/sampleData';
import { buildTsv, downloadCsvFile } from './utils/export';
import { parseIdentifiers } from './utils/validator';

const FILTER_PILLS: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'valid', label: 'Valid' },
  { key: 'invalid', label: 'Invalid' },
  { key: 'companies', label: 'Companies' },
  { key: 'llps', label: 'LLPs' },
];

export function App() {
  const [rawInput, setRawInput] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const parsedResults = useMemo(() => parseIdentifiers(rawInput), [rawInput]);

  const counts: SummaryCounts = useMemo(() => {
    let valid = 0;
    let invalid = 0;
    let companies = 0;
    let llps = 0;

    for (const item of parsedResults) {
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
    }

    return {
      total: parsedResults.length,
      valid,
      invalid,
      companies,
      llps,
    };
  }, [parsedResults]);

  const filteredResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return parsedResults.filter((item) => {
      if (activeFilter === 'valid' && !item.isValid) return false;
      if (activeFilter === 'invalid' && item.isValid) return false;
      if (activeFilter === 'companies' && item.entityType !== 'Company') return false;
      if (activeFilter === 'llps' && item.entityType !== 'LLP') return false;

      if (!query) return true;

      const haystack = [
        item.value,
        item.entityType,
        item.listingStatus ?? '',
        item.incorporationYear !== null ? String(item.incorporationYear) : '',
        item.companyTypeCode ?? '',
        item.companyTypeLabel ?? '',
        item.stateCode ?? '',
        item.stateName ?? '',
        item.nicCode ?? '',
        ...item.errors,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [parsedResults, activeFilter, searchQuery]);

  const handleLoadSample = () => {
    setRawInput(SAMPLE_DATA);
    setActiveFilter('all');
    setSearchQuery('');
  };

  const handleClear = () => {
    setRawInput('');
    setActiveFilter('all');
    setSearchQuery('');
  };

  const handleResetFilters = () => {
    setActiveFilter('all');
    setSearchQuery('');
  };

  const handleCopyTable = async () => {
    if (filteredResults.length === 0) return;
    const tsv = buildTsv(filteredResults);
    try {
      await navigator.clipboard.writeText(tsv);
    } catch {
      // Fallback for older browsers / non-secure contexts
      const textarea = document.createElement('textarea');
      textarea.value = tsv;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadCsv = () => {
    if (filteredResults.length === 0) return;
    downloadCsvFile(filteredResults);
  };

  const currentYear = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
                <FileText className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                CIN &amp; LLPIN Checker
              </h1>
            </div>
            <p className="mt-1.5 text-sm text-slate-600">
              Paste Indian Corporate Identity Numbers (CINs) and LLPINs to validate format and extract entity details instantly.
            </p>
          </div>
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            <span>Runs 100% locally in your browser</span>
          </div>
        </header>

        <main className="space-y-5">
          {/* Summary Bar */}
          <SummaryBar
            counts={counts}
            activeFilter={activeFilter}
            onSelectFilter={setActiveFilter}
          />

          {/* Input Panel */}
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <div className="mb-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <label htmlFor="identifier-input" className="text-sm font-semibold text-slate-800">
                  Paste CINs or LLPINs
                </label>
                <p className="text-xs text-slate-500">
                  One per line · Automatically trims whitespace, uppercases text, and skips blank lines
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white shadow-xs transition hover:bg-slate-800 active:bg-slate-950 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Load Sample Data
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={rawInput.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear
                </button>
              </div>
            </div>

            <textarea
              id="identifier-input"
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              rows={6}
              spellCheck={false}
              autoCapitalize="characters"
              placeholder={'L01631KA2010PTC096843\nL46524DL1993PLC054086\nAAA-1234'}
              className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-mono text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-3 focus:ring-indigo-100"
            />
          </section>

          {/* Filter Pills, Search & Export Toolbar */}
          <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter results">
              {FILTER_PILLS.map((pill) => {
                const isActive = activeFilter === pill.key;
                const pillCount =
                  pill.key === 'all'
                    ? counts.total
                    : pill.key === 'valid'
                      ? counts.valid
                      : pill.key === 'invalid'
                        ? counts.invalid
                        : pill.key === 'companies'
                          ? counts.companies
                          : counts.llps;

                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setActiveFilter(pill.key)}
                    aria-pressed={isActive}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                    }`}
                  >
                    <span>{pill.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0 text-[10px] tabular-nums ${
                        isActive ? 'bg-white/20 text-white' : 'bg-white text-slate-500'
                      }`}
                    >
                      {pillCount}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1 sm:w-60 sm:flex-initial">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search code, state, year..."
                  aria-label="Search parsed results"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-7 pl-8 text-xs text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyTable}
                  disabled={filteredResults.length === 0}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 sm:flex-initial cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      <span className="text-emerald-700">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy Table</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  disabled={filteredResults.length === 0}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 sm:flex-initial cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download CSV</span>
                </button>
              </div>
            </div>
          </section>

          {/* Results Table */}
          <section aria-label="Validation results">
            {parsedResults.length > 0 && filteredResults.length !== parsedResults.length && (
              <p className="mb-2 text-xs text-slate-500">
                Showing <span className="font-semibold text-slate-700">{filteredResults.length}</span> of{' '}
                <span className="font-semibold text-slate-700">{parsedResults.length}</span> entries
              </p>
            )}
            <ResultsTable
              rows={filteredResults}
              totalCount={parsedResults.length}
              onResetFilters={handleResetFilters}
            />
          </section>
        </main>

        {/* Format Reference Footer */}
        <footer className="mt-8 rounded-xl border border-slate-200/80 bg-white/70 px-4 py-3 text-xs text-slate-500">
          <details className="group">
            <summary className="cursor-pointer font-medium text-slate-600 select-none hover:text-slate-900">
              Format reference — CIN (21 characters) &amp; LLPIN (7–8 characters)
            </summary>
            <div className="mt-3 grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
              <div>
                <p className="font-semibold text-slate-700">CIN structure (21 characters)</p>
                <ul className="mt-1.5 space-y-1 font-mono text-[11px] text-slate-600">
                  <li><span className="font-semibold text-slate-800">Pos 1</span> — Listing status: L (Listed) or U (Unlisted)</li>
                  <li><span className="font-semibold text-slate-800">Pos 2–6</span> — 5-digit NIC industry code</li>
                  <li><span className="font-semibold text-slate-800">Pos 7–8</span> — 2-letter Indian State/UT code</li>
                  <li><span className="font-semibold text-slate-800">Pos 9–12</span> — Year of incorporation (1850–{currentYear})</li>
                  <li><span className="font-semibold text-slate-800">Pos 13–15</span> — Company type (PTC, PLC, OPC, GOI, SGC, NPL, GAP, FLC)</li>
                  <li><span className="font-semibold text-slate-800">Pos 16–21</span> — 6-digit registration number</li>
                </ul>
              </div>
              <div>
                <p className="font-semibold text-slate-700">LLPIN structure (7 or 8 characters)</p>
                <ul className="mt-1.5 space-y-1 font-mono text-[11px] text-slate-600">
                  <li><span className="font-semibold text-slate-800">Format A</span> — 3 uppercase letters + 4 digits (e.g. AAA1234)</li>
                  <li><span className="font-semibold text-slate-800">Format B</span> — 3 uppercase letters + hyphen + 4 digits (e.g. AAA-1234)</li>
                </ul>
                <p className="mt-2 font-sans text-[11px] text-slate-500">
                  Note: Validation checks official structural rules offline in your browser and does not query the MCA live database.
                </p>
              </div>
            </div>
          </details>
        </footer>
      </div>
    </div>
  );
}

export default App;
