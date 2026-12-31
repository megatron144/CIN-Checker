import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  FileDown,
  FileSpreadsheet,
  MousePointerClick,
  Upload,
} from 'lucide-react';
import { downloadSampleCsvTemplate } from '../lib/fileImport';

interface ImportDropdownProps {
  onSelectFile: (file: File) => void;
  onFocusDropzone: () => void;
  isImporting: boolean;
}

export function ImportDropdown({
  onSelectFile,
  onFocusDropzone,
  isImporting,
}: ImportDropdownProps) {
  const [open, setOpen] = useState(false);
  const [downloadedTemplate, setDownloadedTemplate] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleUploadClick = () => {
    setOpen(false);
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset input value so selecting the same file again still triggers onChange
    event.target.value = '';
    if (file) {
      onSelectFile(file);
    }
  };

  const handleDragDropOption = () => {
    setOpen(false);
    onFocusDropzone();
  };

  const handleTemplateDownload = () => {
    downloadSampleCsvTemplate();
    setDownloadedTemplate(true);
    window.setTimeout(() => setDownloadedTemplate(false), 1600);
    window.setTimeout(() => setOpen(false), 300);
  };

  return (
    <div ref={containerRef} className="relative flex-1 sm:flex-initial">
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.xlsx,.xls"
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        disabled={isImporting}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] disabled:cursor-wait disabled:opacity-60 sm:min-h-0 sm:w-auto sm:py-1.5 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        <Upload className="h-3.5 w-3.5 text-[#4F46E5] dark:text-indigo-400" aria-hidden="true" />
        <span>{isImporting ? 'Importing…' : 'Import File'}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Import file options"
          className="animate-drawer-reveal absolute left-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-[#E2E8F0] bg-white p-1.5 shadow-lg sm:right-0 sm:left-auto dark:border-slate-700 dark:bg-slate-900"
        >
          <button
            type="button"
            role="menuitem"
            onClick={handleUploadClick}
            className="flex min-h-[44px] w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition hover:bg-slate-50 focus:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] cursor-pointer dark:hover:bg-slate-800 dark:focus:bg-slate-800"
          >
            <FileSpreadsheet
              className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5] dark:text-indigo-400"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-100">
                Upload CSV / Excel
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Supports .csv, .xlsx, and .xls (up to 5,000 rows)
              </p>
            </div>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={handleDragDropOption}
            className="flex min-h-[44px] w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition hover:bg-slate-50 focus:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] cursor-pointer dark:hover:bg-slate-800 dark:focus:bg-slate-800"
          >
            <MousePointerClick
              className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-100">
                Drag &amp; drop onto editor
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Drop any spreadsheet straight into the textarea
              </p>
            </div>
          </button>

          <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

          <button
            type="button"
            role="menuitem"
            onClick={handleTemplateDownload}
            className="flex min-h-[44px] w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition hover:bg-slate-50 focus:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] cursor-pointer dark:hover:bg-slate-800 dark:focus:bg-slate-800"
          >
            {downloadedTemplate ? (
              <Check
                className="mt-0.5 h-4 w-4 shrink-0 text-[#059669] dark:text-emerald-400"
                aria-hidden="true"
              />
            ) : (
              <FileDown
                className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400"
                aria-hidden="true"
              />
            )}
            <div>
              <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-100">
                {downloadedTemplate ? 'Template downloaded ✓' : 'Download sample CSV template'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Includes real verified CINs &amp; LLPINs
              </p>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
