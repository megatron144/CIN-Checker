import { AnimatedNumber } from './AnimatedNumber';

export type FilterKey = 'all' | 'valid' | 'invalid' | 'companies' | 'llps';

export interface SummaryCounts {
  total: number;
  valid: number;
  invalid: number;
  companies: number;
  llps: number;
}

interface SummaryBarProps {
  counts: SummaryCounts;
  activeFilter: FilterKey;
  onSelectFilter: (filter: FilterKey) => void;
}

export function SummaryBar({ counts, activeFilter, onSelectFilter }: SummaryBarProps) {
  const cards: Array<{
    key: FilterKey;
    label: string;
    value: number;
    topBar: string;
    dotColor: string;
    valueColor: string;
    activeClass: string;
  }> = [
    {
      key: 'all',
      label: 'Total',
      value: counts.total,
      topBar: 'bg-[#4F46E5]',
      dotColor: 'bg-[#4F46E5]',
      valueColor: 'text-[#0F172A] dark:text-white',
      activeClass:
        'border-indigo-300 ring-2 ring-[#4F46E5]/15 dark:border-indigo-400/60 dark:ring-indigo-500/25',
    },
    {
      key: 'valid',
      label: 'Valid',
      value: counts.valid,
      topBar: 'bg-[#059669]',
      dotColor: 'bg-[#059669]',
      valueColor: 'text-[#059669] dark:text-emerald-400',
      activeClass:
        'border-emerald-300 ring-2 ring-[#059669]/15 dark:border-emerald-400/60 dark:ring-emerald-500/25',
    },
    {
      key: 'invalid',
      label: 'Invalid',
      value: counts.invalid,
      topBar: 'bg-[#E11D48]',
      dotColor: 'bg-[#E11D48]',
      valueColor: 'text-[#E11D48] dark:text-rose-400',
      activeClass:
        'border-rose-300 ring-2 ring-[#E11D48]/15 dark:border-rose-400/60 dark:ring-rose-500/25',
    },
    {
      key: 'companies',
      label: 'Companies',
      value: counts.companies,
      topBar: 'bg-[#2563EB]',
      dotColor: 'bg-[#2563EB]',
      valueColor: 'text-[#2563EB] dark:text-blue-400',
      activeClass:
        'border-blue-300 ring-2 ring-[#2563EB]/15 dark:border-blue-400/60 dark:ring-blue-500/25',
    },
    {
      key: 'llps',
      label: 'LLPs',
      value: counts.llps,
      topBar: 'bg-[#D97706]',
      dotColor: 'bg-[#D97706]',
      valueColor: 'text-[#D97706] dark:text-amber-400',
      activeClass:
        'border-amber-300 ring-2 ring-[#D97706]/15 dark:border-amber-400/60 dark:ring-amber-500/25',
    },
  ];

  return (
    <section
      aria-label="Validation summary"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
    >
      {cards.map((card) => {
        const isActive = activeFilter === card.key;
        return (
          <button
            key={card.key}
            type="button"
            onClick={() => onSelectFilter(card.key)}
            aria-pressed={isActive}
            className={`group relative overflow-hidden rounded-xl border bg-white px-5 py-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 cursor-pointer dark:bg-slate-900 ${
              isActive
                ? card.activeClass
                : 'border-[#E2E8F0] hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
            }`}
          >
            {/* Subtle top accent bar */}
            <span
              aria-hidden="true"
              className={`absolute inset-x-0 top-0 h-[3px] transition-opacity duration-200 ${card.topBar} ${
                isActive ? 'opacity-100' : 'opacity-55 group-hover:opacity-100'
              }`}
            />

            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${card.dotColor} ${
                  isActive ? 'scale-125' : 'opacity-80'
                } transition-transform`}
              />
              <span className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
                {card.label}
              </span>
            </div>

            <div className={`mt-2 font-mono text-[28px] font-semibold tracking-tight tabular-nums ${card.valueColor}`}>
              <AnimatedNumber value={card.value} />
            </div>
          </button>
        );
      })}
    </section>
  );
}
