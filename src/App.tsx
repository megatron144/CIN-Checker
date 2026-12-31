import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  CopyMinus,
  CornerDownLeft,
  Download,
  Moon,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { PaginationBar } from './components/PaginationBar';
import { ResultsTable } from './components/ResultsTable';
import { SummaryBar, type FilterKey, type SummaryCounts } from './components/SummaryBar';
import { QUICK_SAMPLE_10, SAMPLE_DATA } from './data/sampleData';
import { deduplicateRawInput } from './lib/dedupe';
import { processIdentifiers } from './lib/pipeline';
import { buildTsv, downloadCsvFile } from './utils/export';

const FILTER_PILLS: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'valid', label: 'Valid' },
  { key: 'invalid', label: 'Invalid' },
  { key: 'companies', label: 'Companies' },
  { key: 'llps', label: 'LLPs' },
];

const THEME_STORAGE_KEY = 'cin-checker-theme';
const INPUT_STORAGE_KEY = 'cin_checker_input_v1';
const PAGE_SIZE = 50;

function isMacPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
}

export function App() {
  const [rawInput, setRawInput] = useState<string>(() => {
    try {
      return window.localStorage.getItem(INPUT_STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [smartExtract, setSmartExtract] = useState<boolean>(true);
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [copied, setCopied] = useState<boolean>(false);
  const [sampleLoaded, setSampleLoaded] = useState<boolean>(false);
  const [validatedPulse, setValidatedPulse] = useState<boolean>(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const isMac = useMemo(() => isMacPlatform(), []);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const resultsRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  }, [isDark]);

  useEffect(() => {
    try {
      if (rawInput.length > 0) {
        window.localStorage.setItem(INPUT_STORAGE_KEY, rawInput);
      } else {
        window.localStorage.removeItem(INPUT_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  }, [rawInput]);

  const batch = useMemo(
    () => processIdentifiers(rawInput, { smartExtract }),
    [rawInput, smartExtract],
  );

  const parsedResults = batch.items;
  const counts: SummaryCounts = {
    total: batch.stats.total,
    valid: batch.stats.valid,
    invalid: batch.stats.invalid,
    companies: batch.stats.companies,
    llps: batch.stats.llps,
  };

  // Count actual entered lines (0 when blank/whitespace-only)
  const enteredLineCount = useMemo(() => {
    if (rawInput.trim().length === 0) return 0;
    return rawInput.split(/\r?\n/).length;
  }, [rawInput]);

  // Display at least 8 line numbers in a single fast <pre> node for smooth 2,000+ line editing
  const gutterText = useMemo(() => {
    const visualLineCount = Math.max(enteredLineCount, 8);
    const lines = new Array<string>(visualLineCount);
    for (let i = 0; i < visualLineCount; i += 1) {
      lines[i] = String(i + 1);
    }
    return lines.join('\n');
  }, [enteredLineCount]);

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
        item.raw,
        item.entityType,
        item.listingStatus ?? '',
        item.incorporationYear !== null ? String(item.incorporationYear) : '',
        item.companyTypeCode ?? '',
        item.companyTypeLabel ?? '',
        item.stateCode ?? '',
        item.stateName ?? '',
        item.nicCode ?? '',
        item.isDuplicate ? `duplicate line ${item.duplicateOfLine ?? ''}` : '',
        item.wasNormalized ? 'normalized' : '',
        ...item.errors,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [parsedResults, activeFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredResults.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(currentPage, 1), totalPages);

  const paginatedResults = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredResults.slice(start, start + PAGE_SIZE);
  }, [filteredResults, safePage]);

  const handleSelectFilter = (filter: FilterKey) => {
    setActiveFilter(filter);
    setCurrentPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleTextareaScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const triggerValidateAction = () => {
    setValidatedPulse(true);
    window.setTimeout(() => setValidatedPulse(false), 1200);
    if (parsedResults.length > 0 && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      triggerValidateAction();
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape' && searchQuery.length > 0) {
      e.preventDefault();
      handleSearchChange('');
    }
  };

  const handleLoadSample = () => {
    setRawInput(SAMPLE_DATA);
    setActiveFilter('all');
    setSearchQuery('');
    setCurrentPage(1);
    setSampleLoaded(true);
    window.setTimeout(() => setSampleLoaded(false), 1600);
  };

  const handleLoadQuickSample = () => {
    setRawInput(QUICK_SAMPLE_10);
    setActiveFilter('all');
    setSearchQuery('');
    setCurrentPage(1);
    setSampleLoaded(true);
    window.setTimeout(() => setSampleLoaded(false), 1600);
  };

  const handleRemoveDuplicates = () => {
    const { cleanedInput, removedCount } = deduplicateRawInput(rawInput, smartExtract);
    if (removedCount > 0) {
      setRawInput(cleanedInput);
      setCurrentPage(1);
    }
  };

  const handleClear = () => {
    setRawInput('');
    setActiveFilter('all');
    setSearchQuery('');
    setCurrentPage(1);
    try {
      window.localStorage.removeItem(INPUT_STORAGE_KEY);
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
    textareaRef.current?.focus();
  };

  const handleResetFilters = () => {
    setActiveFilter('all');
    setSearchQuery('');
    setCurrentPage(1);
  };

  const handleCopyTable = async () => {
    if (filteredResults.length === 0) return;
    const tsv = buildTsv(filteredResults);
    try {
      await navigator.clipboard.writeText(tsv);
    } catch {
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
    <div className="min-h-screen overflow-x-hidden bg-[#F8FAFC] text-[#0F172A] transition-colors dark:bg-[#0B1120] dark:text-slate-100">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        {/* Clean Header */}
        <header className="mb-6 flex items-start justify-between gap-3 sm:mb-8 sm:gap-4">
          <div className="flex min-w-0 items-start gap-3 sm:gap-3.5">
            <img
              src="/favicon.svg"
              alt=""
              aria-hidden="true"
              className="mt-0.5 h-9 w-9 shrink-0 rounded-xl shadow-sm ring-1 ring-slate-200/80 sm:h-10 sm:w-10 dark:ring-slate-700"
            />
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-[#0F172A] sm:text-[28px] dark:text-white">
                CIN &amp; LLPIN Checker
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm dark:text-slate-400">
                Validate Indian Corporate Identity Numbers and LLPINs against MCA structure rules and inspect every segment instantly.
              </p>
            </div>
          </div>

          {/* Sun / Moon Dark Mode Toggle */}
          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-2 active:scale-95 cursor-pointer sm:h-10 sm:w-10 dark:border-slate-800 dark:bg-slate-900 dark:text-amber-400 dark:hover:border-slate-700 dark:hover:text-amber-300 dark:focus-visible:ring-offset-[#0B1120]"
          >
            {isDark ? (
              <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>
        </header>

        <main className="space-y-6">
          {/* Interactive Summary Stat Cards */}
          <SummaryBar
            counts={counts}
            activeFilter={activeFilter}
            onSelectFilter={handleSelectFilter}
          />

          {/* Input Card with Smart Extract Toggle, Line-Number Gutter & Shortcut Hint */}
          <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <label
                  htmlFor="identifier-input"
                  className="text-sm font-semibold text-[#0F172A] dark:text-white"
                >
                  Identifiers
                </label>
                <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {enteredLineCount.toLocaleString()}{' '}
                  {enteredLineCount === 1 ? 'line' : 'lines'} entered
                </span>

                {/* Smart Extract Toggle */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={smartExtract}
                  onClick={() => setSmartExtract((prev) => !prev)}
                  title="Automatically extract CINs and LLPINs from messy CSV, Excel, or mixed text"
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] sm:min-h-0 sm:px-2.5 sm:py-0.5 cursor-pointer ${
                    smartExtract
                      ? 'border-indigo-200 bg-indigo-50 text-[#4F46E5] dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-slate-500 hover:text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  <Wand2 className="h-3 w-3" aria-hidden="true" />
                  <span>Smart Extract</span>
                  <span
                    aria-hidden="true"
                    className={`ml-0.5 inline-flex h-3.5 w-6 items-center rounded-full p-[2px] transition-colors ${
                      smartExtract ? 'bg-[#4F46E5]' : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full bg-white shadow-xs transition-transform ${
                        smartExtract ? 'translate-x-2.5' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </button>
              </div>

              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] active:scale-[0.98] sm:min-h-0 sm:flex-initial sm:py-1.5 cursor-pointer ${
                    sampleLoaded
                      ? 'border-emerald-300 bg-emerald-50 text-[#059669] dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-400'
                      : 'border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-50 hover:text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {sampleLoaded ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Loaded Sample ✓</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-[#4F46E5] dark:text-indigo-400" aria-hidden="true" />
                      <span>Load Sample Data</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleClear}
                  disabled={rawInput.length === 0}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0 sm:px-3 sm:py-1.5 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>

                <button
                  type="button"
                  onClick={triggerValidateAction}
                  disabled={parsedResults.length === 0}
                  className={`inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold shadow-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 active:scale-[0.98] sm:min-h-0 sm:w-auto sm:py-1.5 cursor-pointer dark:focus-visible:ring-offset-slate-900 ${
                    validatedPulse
                      ? 'bg-[#059669] text-white'
                      : 'bg-[#4F46E5] text-white hover:bg-[#4338CA]'
                  }`}
                >
                  {validatedPulse ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Validated ✓</span>
                    </>
                  ) : (
                    <>
                      <CornerDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Validate</span>
                      <kbd className="ml-0.5 hidden rounded bg-white/20 px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-white sm:inline-block">
                        {isMac ? '⌘↵' : 'Ctrl+↵'}
                      </kbd>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Editor wrapper with soft focus glow & synced line-number gutter */}
            <div className="flex overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] transition-all focus-within:border-[#4F46E5] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#4F46E5]/10 dark:border-slate-700/80 dark:bg-slate-950/60 dark:focus-within:border-indigo-400 dark:focus-within:bg-slate-950 dark:focus-within:ring-indigo-500/20">
              <div
                ref={gutterRef}
                aria-hidden="true"
                className="w-12 shrink-0 overflow-hidden border-r border-[#E2E8F0] bg-slate-100/70 py-3 pr-2.5 text-right font-mono text-xs leading-6 text-slate-400 select-none dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-600"
                style={{ maxHeight: '360px' }}
              >
                <pre className="m-0 font-mono text-xs leading-6">{gutterText}</pre>
              </div>
              <textarea
                ref={textareaRef}
                id="identifier-input"
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                onScroll={handleTextareaScroll}
                onKeyDown={handleTextareaKeyDown}
                rows={8}
                spellCheck={false}
                autoCapitalize="characters"
                placeholder={
                  smartExtract
                    ? 'Paste CINs, LLPINs, or messy Excel / CSV rows — auto-extracts & normalizes\n\ne.g.\nTata Steel Ltd, l27100 mh1907plc000260, Mumbai\nL01631KA2010PTC096843\naad8585'
                    : 'Paste one CIN or LLPIN per line (auto-trims & uppercases)\n\ne.g.\nL01631KA2010PTC096843\nL46524DL1993PLC054086\nAAA-1234'
                }
                className="min-h-[216px] max-h-[360px] w-full resize-y bg-transparent px-4 py-3 font-mono text-[13px] leading-6 text-[#0F172A] placeholder:font-sans placeholder:text-xs placeholder:leading-6 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>

            {/* Subtle live feedback note when Smart Extract cleans up messy input or normalizes */}
            {smartExtract && batch.didCleanup && parsedResults.length > 0 && (
              <p className="mt-2.5 flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-400">
                <Wand2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Extracted <strong className="font-semibold tabular-nums">{parsedResults.length}</strong>{' '}
                  {parsedResults.length === 1 ? 'identifier' : 'identifiers'} from pasted text
                  {batch.ignoredLineCount > 0 && (
                    <span className="text-slate-500 dark:text-slate-400">
                      {' '}
                      ({batch.ignoredLineCount} non-identifier{' '}
                      {batch.ignoredLineCount === 1 ? 'line' : 'lines'} ignored)
                    </span>
                  )}
                </span>
              </p>
            )}
          </section>

          {/* Filter Pills, Remove Duplicates, Search & Export Toolbar */}
          <section className="flex flex-col gap-3.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3.5 shadow-sm lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900">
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
                    onClick={() => handleSelectFilter(pill.key)}
                    aria-pressed={isActive}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] sm:min-h-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#0F172A] text-white shadow-sm dark:bg-[#4F46E5] dark:text-white'
                        : 'bg-[#F8FAFC] text-slate-600 ring-1 ring-inset ring-[#E2E8F0] hover:bg-slate-100 hover:text-[#0F172A] dark:bg-slate-800/70 dark:text-slate-300 dark:ring-slate-700/80 dark:hover:bg-slate-800 dark:hover:text-white'
                    }`}
                  >
                    <span>{pill.label}</span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-white text-slate-500 dark:bg-slate-900 dark:text-slate-400'
                      }`}
                    >
                      {pillCount}
                    </span>
                  </button>
                );
              })}

              {/* Quick action: appears only when duplicates exist */}
              {batch.stats.duplicates > 0 && (
                <button
                  type="button"
                  onClick={handleRemoveDuplicates}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#D97706] shadow-xs transition hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 sm:ml-1 sm:min-h-0 sm:px-2.5 cursor-pointer dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                >
                  <CopyMinus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove duplicates ({batch.stats.duplicates})</span>
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1 sm:w-64 sm:flex-initial">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Search code, state, year..."
                  aria-label="Search parsed results (press Escape to clear)"
                  className="min-h-[44px] w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2 pr-12 pl-8.5 text-xs text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#4F46E5] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#4F46E5]/10 sm:min-h-0 sm:py-1.5 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-950"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => handleSearchChange('')}
                    aria-label="Clear search"
                    title="Clear search (Esc)"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded text-slate-400 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] cursor-pointer dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <kbd
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-slate-200 bg-white px-1 py-0.5 font-mono text-[9px] font-medium leading-none text-slate-400 sm:inline-block dark:border-slate-700 dark:bg-slate-900 dark:text-slate-500"
                  >
                    Esc
                  </kbd>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyTable}
                  disabled={filteredResults.length === 0}
                  title={`Copy all ${filteredResults.length.toLocaleString()} filtered rows`}
                  className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0 sm:flex-initial sm:py-1.5 cursor-pointer ${
                    copied
                      ? 'border-emerald-300 bg-emerald-50 text-[#059669] dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-400'
                      : 'border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-50 hover:text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copied ✓</span>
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
                  title={`Download all ${filteredResults.length.toLocaleString()} filtered rows as CSV`}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0 sm:flex-initial sm:py-1.5 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download CSV</span>
                </button>
              </div>
            </div>
          </section>

          {/* Results Table / Stacked Mobile Cards */}
          <section ref={resultsRef} aria-label="Validation results">
            {parsedResults.length > 0 && filteredResults.length !== parsedResults.length && (
              <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
                Showing{' '}
                <span className="font-semibold text-[#0F172A] dark:text-white">
                  {filteredResults.length}
                </span>{' '}
                of{' '}
                <span className="font-semibold text-[#0F172A] dark:text-white">
                  {parsedResults.length}
                </span>{' '}
                entries
              </p>
            )}
            <ResultsTable
              rows={paginatedResults}
              totalCount={parsedResults.length}
              onResetFilters={handleResetFilters}
              onLoadQuickSample={handleLoadQuickSample}
            />
            {filteredResults.length > 0 && (
              <PaginationBar
                currentPage={safePage}
                pageSize={PAGE_SIZE}
                totalItems={filteredResults.length}
                onPageChange={(nextPage) => {
                  setCurrentPage(nextPage);
                  resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              />
            )}
          </section>
        </main>

        {/* Format Reference Footer */}
        <footer className="mt-10 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3.5 text-xs text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <details className="group">
            <summary className="cursor-pointer rounded font-medium text-slate-700 select-none hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] dark:text-slate-300 dark:hover:text-white">
              MCA format reference — CIN (21 characters) &amp; LLPIN (7–8 characters)
            </summary>
            <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 dark:border-slate-800">
              <div>
                <p className="font-semibold text-[#0F172A] dark:text-slate-100">
                  CIN structure (21 characters)
                </p>
                <ul className="mt-2 space-y-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                  <li>
                    <span className="font-mono font-semibold text-[#0F172A] dark:text-slate-200">
                      Pos 1
                    </span>{' '}
                    — Listing status: <span className="font-mono">L</span> (Listed) or{' '}
                    <span className="font-mono">U</span> (Unlisted)
                  </li>
                  <li>
                    <span className="font-mono font-semibold text-[#0F172A] dark:text-slate-200">
                      Pos 2–6
                    </span>{' '}
                    — 5-digit NIC industry code
                  </li>
                  <li>
                    <span className="font-mono font-semibold text-[#0F172A] dark:text-slate-200">
                      Pos 7–8
                    </span>{' '}
                    — 2-letter Indian State/UT code
                  </li>
                  <li>
                    <span className="font-mono font-semibold text-[#0F172A] dark:text-slate-200">
                      Pos 9–12
                    </span>{' '}
                    — Incorporation year (1850–{currentYear})
                  </li>
                  <li>
                    <span className="font-mono font-semibold text-[#0F172A] dark:text-slate-200">
                      Pos 13–15
                    </span>{' '}
                    — Company type (<span className="font-mono">PTC, PLC, OPC, GOI, SGC, NPL, GAP, FLC</span>)
                  </li>
                  <li>
                    <span className="font-mono font-semibold text-[#0F172A] dark:text-slate-200">
                      Pos 16–21
                    </span>{' '}
                    — 6-digit registration number
                  </li>
                </ul>
              </div>
              <div>
                <p className="font-semibold text-[#0F172A] dark:text-slate-100">
                  LLPIN structure (7 or 8 characters)
                </p>
                <ul className="mt-2 space-y-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                  <li>
                    <span className="font-mono font-semibold text-[#0F172A] dark:text-slate-200">
                      Format A
                    </span>{' '}
                    — 3 uppercase letters + 4 digits (e.g. <span className="font-mono">AAA1234</span>)
                  </li>
                  <li>
                    <span className="font-mono font-semibold text-[#0F172A] dark:text-slate-200">
                      Format B
                    </span>{' '}
                    — 3 uppercase letters + hyphen + 4 digits (e.g. <span className="font-mono">AAA-1234</span>)
                  </li>
                </ul>
                <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-500">
                  Checks official structural rules locally in your browser. Use the verify icon on valid entries to open FileSure / MCA lookup.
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
