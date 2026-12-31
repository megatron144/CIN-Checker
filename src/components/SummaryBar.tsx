import { AlertCircle, Building2, CheckCircle2, Hash, Landmark } from 'lucide-react';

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
    icon: typeof Hash;
    accent: string;
    activeRing: string;
    iconBg: string;
  }> = [
    {
      key: 'all',
      label: 'Total',
      value: counts.total,
      icon: Hash,
      accent: 'text-slate-900',
      activeRing: 'border-slate-400 ring-2 ring-slate-200',
      iconBg: 'bg-slate-100 text-slate-600',
    },
    {
      key: 'valid',
      label: 'Valid',
      value: counts.valid,
      icon: CheckCircle2,
      accent: 'text-emerald-700',
      activeRing: 'border-emerald-400 ring-2 ring-emerald-100',
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
    {
      key: 'invalid',
      label: 'Invalid',
      value: counts.invalid,
      icon: AlertCircle,
      accent: 'text-rose-700',
      activeRing: 'border-rose-400 ring-2 ring-rose-100',
      iconBg: 'bg-rose-50 text-rose-600',
    },
    {
      key: 'companies',
      label: 'Companies',
      value: counts.companies,
      icon: Building2,
      accent: 'text-indigo-700',
      activeRing: 'border-indigo-400 ring-2 ring-indigo-100',
      iconBg: 'bg-indigo-50 text-indigo-600',
    },
    {
      key: 'llps',
      label: 'LLPs',
      value: counts.llps,
      icon: Landmark,
      accent: 'text-amber-700',
      activeRing: 'border-amber-400 ring-2 ring-amber-100',
      iconBg: 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <section
      aria-label="Validation summary"
      className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        const isActive = activeFilter === card.key;
        return (
          <button
            key={card.key}
            type="button"
            onClick={() => onSelectFilter(card.key)}
            aria-pressed={isActive}
            className={`group flex items-center justify-between rounded-xl border bg-white px-4 py-3 text-left transition-all cursor-pointer hover:border-slate-300 ${
              isActive ? card.activeRing : 'border-slate-200 shadow-xs'
            }`}
          >
            <div>
              <p className="text-xs font-medium text-slate-500">{card.label}</p>
              <p className={`mt-0.5 text-2xl font-semibold tabular-nums tracking-tight ${card.accent}`}>
                {card.value}
              </p>
            </div>
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${card.iconBg}`}>
              <Icon className="h-4 w-4" aria-hidden="true" />
            </div>
          </button>
        );
      })}
    </section>
  );
}
