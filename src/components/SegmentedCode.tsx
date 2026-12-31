import type { CodeSegment } from '../utils/validator';

interface SegmentedCodeProps {
  segments: CodeSegment[];
  isValid: boolean;
}

export function SegmentedCode({ segments, isValid }: SegmentedCodeProps) {
  return (
    <span className="inline-flex flex-wrap items-center font-mono text-[13px] font-medium tracking-[0.02em] leading-tight">
      {segments.map((segment, index) => {
        if (segment.valid) {
          return (
            <span
              key={`${index}-${segment.label}`}
              title={segment.label}
              className={
                isValid
                  ? 'text-[#0F172A] dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-300'
              }
            >
              {segment.text}
            </span>
          );
        }

        return (
          <span
            key={`${index}-${segment.label}`}
            title={segment.error ?? `Invalid ${segment.label.toLowerCase()}`}
            className="mx-[1px] rounded-[4px] bg-rose-100 px-[3px] py-[1px] font-semibold text-[#E11D48] ring-1 ring-inset ring-rose-300 underline decoration-[#E11D48] decoration-2 underline-offset-2 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-rose-500/40 dark:decoration-rose-400"
          >
            {segment.text}
          </span>
        );
      })}
    </span>
  );
}
