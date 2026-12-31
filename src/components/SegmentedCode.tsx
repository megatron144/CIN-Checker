import type { CodeSegment } from '../lib/types';

interface SegmentedCodeProps {
  segments: CodeSegment[];
  isValid: boolean;
}

/**
 * Renders valid identifiers as clean continuous monospace text for fast scanning,
 * and invalid identifiers as inline color-coded bracketed segment pills so broken
 * segments pop immediately while valid segments remain muted/neutral.
 */
export function SegmentedCode({ segments, isValid }: SegmentedCodeProps) {
  if (isValid) {
    return (
      <span className="inline-flex flex-wrap items-center font-mono text-[13px] font-medium tracking-wide leading-tight text-[#0F172A] dark:text-slate-100">
        {segments.map((segment, index) => (
          <span key={`${index}-${segment.label}`} title={segment.label}>
            {segment.text}
          </span>
        ))}
      </span>
    );
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-1 font-mono text-[12px] tracking-wide leading-none">
      {segments.map((segment, index) => {
        if (segment.valid) {
          return (
            <span
              key={`${index}-${segment.label}`}
              title={segment.label}
              className="rounded border border-slate-200 bg-slate-100/80 px-1.5 py-0.5 font-medium text-slate-500 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-400"
            >
              {segment.text}
            </span>
          );
        }

        return (
          <span
            key={`${index}-${segment.label}`}
            title={segment.error ?? `Invalid ${segment.label.toLowerCase()}`}
            className="rounded border border-rose-500 bg-rose-50 px-1.5 py-0.5 font-semibold text-rose-700 dark:border-rose-400 dark:bg-rose-500/15 dark:text-rose-300"
          >
            {segment.text}
          </span>
        );
      })}
    </span>
  );
}
