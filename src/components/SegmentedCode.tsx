import type { CodeSegment } from '../utils/validator';

interface SegmentedCodeProps {
  segments: CodeSegment[];
  isValid: boolean;
}

export function SegmentedCode({ segments, isValid }: SegmentedCodeProps) {
  return (
    <span className="inline-flex flex-wrap items-center font-mono text-[13px] font-medium tracking-wide leading-tight select-all">
      {segments.map((segment, index) => {
        if (segment.valid) {
          return (
            <span
              key={`${index}-${segment.label}`}
              title={segment.label}
              className={
                isValid
                  ? 'text-slate-900'
                  : 'text-slate-700'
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
            className="mx-[1px] rounded-[3px] bg-rose-100 px-[2px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-300 underline decoration-rose-500 decoration-2 underline-offset-2"
          >
            {segment.text}
          </span>
        );
      })}
    </span>
  );
}
