import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}

export function PaginationBar({
  currentPage,
  pageSize,
  totalItems,
  onPageChange,
}: PaginationBarProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(currentPage, 1), totalPages);
  const startIndex = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(safePage * pageSize, totalItems);

  const [jumpValue, setJumpValue] = useState<string>(String(safePage));

  useEffect(() => {
    setJumpValue(String(safePage));
  }, [safePage]);

  if (totalItems === 0) {
    return null;
  }

  const commitJump = () => {
    const parsed = Number.parseInt(jumpValue.trim(), 10);
    if (Number.isNaN(parsed)) {
      setJumpValue(String(safePage));
      return;
    }
    const clamped = Math.min(Math.max(parsed, 1), totalPages);
    setJumpValue(String(clamped));
    if (clamped !== safePage) {
      onPageChange(clamped);
    }
  };

  return (
    <nav
      aria-label="Results pagination"
      className="mt-4 flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900"
    >
      <p className="text-xs text-slate-600 dark:text-slate-400">
        Showing{' '}
        <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-white">
          {startIndex.toLocaleString()}–{endIndex.toLocaleString()}
        </span>{' '}
        of{' '}
        <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-white">
          {totalItems.toLocaleString()}
        </span>{' '}
        {totalItems === 1 ? 'entry' : 'entries'}
      </p>

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <label htmlFor="jump-to-page" className="whitespace-nowrap">
              Jump to page
            </label>
            <input
              id="jump-to-page"
              type="number"
              inputMode="numeric"
              min={1}
              max={totalPages}
              value={jumpValue}
              onChange={(e) => setJumpValue(e.target.value)}
              onBlur={commitJump}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitJump();
                }
              }}
              aria-label={`Jump to page between 1 and ${totalPages}`}
              className="min-h-[44px] w-16 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-center font-mono text-xs font-medium tabular-nums text-[#0F172A] transition focus:border-[#4F46E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15 sm:min-h-0 sm:h-8 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-indigo-400"
            />
            <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500">
              / {totalPages.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onPageChange(safePage - 1)}
              disabled={safePage <= 1}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0 sm:h-8 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              onClick={() => onPageChange(safePage + 1)}
              disabled={safePage >= totalPages}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0 sm:h-8 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
