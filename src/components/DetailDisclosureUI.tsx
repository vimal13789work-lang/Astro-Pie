import React, { useEffect } from 'react';
import { ChevronDown, X } from 'lucide-react';

interface CollapsibleSectionAccordionProps {
  id?: string;
  titleHi: string;
  subtitleHi?: string;
  metricSummaryHi?: string;
  isOpen: boolean;
  onToggle: () => void;
  actionSlot?: React.ReactNode;
  children: React.ReactNode;
}

export const CollapsibleSectionAccordion: React.FC<
  CollapsibleSectionAccordionProps
> = ({
  id,
  titleHi,
  subtitleHi,
  metricSummaryHi,
  isOpen,
  onToggle,
  actionSlot,
  children,
}) => {
  return (
    <div
      id={id}
      className="scroll-mt-24 bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] rounded-lg overflow-hidden"
    >
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-[#FAF8F4]/70 dark:bg-[#26201A]/60">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          className="flex-1 flex items-center justify-between gap-3 text-left cursor-pointer min-w-0 group"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <h3 className="font-display text-lg sm:text-xl text-[#1C1814] dark:text-[#F4EFE6] group-hover:text-[#B83B1D] dark:group-hover:text-[#E2623D] transition-colors">
                {titleHi}
              </h3>
              {metricSummaryHi && (
                <>
                  <span
                    className="text-xs text-[#645B50] dark:text-[#B8ADA0]"
                    aria-hidden="true"
                  >
                    ·
                  </span>
                  <span className="text-xs font-medium font-mono tabular-nums text-[#B83B1D] dark:text-[#E2623D]">
                    {metricSummaryHi}
                  </span>
                </>
              )}
            </div>
            {subtitleHi && (
              <p className="mt-0.5 text-xs text-[#645B50] dark:text-[#B8ADA0] truncate">
                {subtitleHi}
              </p>
            )}
          </div>

          <span
            className={`inline-flex items-center justify-center w-8 h-8 rounded-md border border-[#E4DDD1] dark:border-[#362E26] bg-[#FFFFFF] dark:bg-[#1D1814] text-[#645B50] dark:text-[#B8ADA0] shrink-0 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-[#B83B1D] dark:text-[#E2623D]' : ''
            }`}
          >
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          </span>
        </button>

        {actionSlot && <div className="shrink-0">{actionSlot}</div>}
      </div>

      {isOpen && (
        <div className="border-t border-[#E4DDD1] dark:border-[#362E26] p-4 sm:p-6">
          {children}
        </div>
      )}
    </div>
  );
};

interface SlideOverDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  kickerHi?: string;
  titleHi: string;
  subtitleHi?: string;
  children: React.ReactNode;
}

export const SlideOverDetailDrawer: React.FC<SlideOverDetailDrawerProps> = ({
  isOpen,
  onClose,
  kickerHi,
  titleHi,
  subtitleHi,
  children,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={titleHi}
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl h-full bg-[#FAF8F4] dark:bg-[#14110E] border-l border-[#E4DDD1] dark:border-[#362E26] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 sm:px-6 py-4 bg-[#FFFFFF] dark:bg-[#1D1814] border-b border-[#E4DDD1] dark:border-[#362E26] flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            {kickerHi && (
              <p className="text-xs font-medium text-[#B83B1D] dark:text-[#E2623D]">
                {kickerHi}
              </p>
            )}
            <h2 className="mt-0.5 font-display text-xl sm:text-2xl text-[#1C1814] dark:text-[#F4EFE6] leading-snug">
              {titleHi}
            </h2>
            {subtitleHi && (
              <p className="mt-1 text-xs text-[#645B50] dark:text-[#B8ADA0]">
                {subtitleHi}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ड्रॉअर बंद करें"
            className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] text-[#645B50] dark:text-[#B8ADA0] hover:text-[#1C1814] dark:hover:text-[#F4EFE6] hover:border-[#B83B1D] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {children}
        </div>
      </div>
    </div>
  );
};

export const WorkspaceSuspenseFallback: React.FC<{ labelHi?: string }> = ({
  labelHi = 'विभाग लोड हो रहा है…',
}) => (
  <div
    role="status"
    aria-live="polite"
    className="bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] rounded-lg p-6 sm:p-8 space-y-5"
  >
    <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E4DDD1] dark:border-[#362E26]">
      <div className="space-y-2 flex-1">
        <div className="h-3 w-36 rounded bg-[#F3EFE7] dark:bg-[#26201A] animate-pulse" />
        <div className="h-6 w-64 max-w-full rounded bg-[#E4DDD1]/75 dark:bg-[#362E26] animate-pulse" />
      </div>
      <span className="text-xs text-[#645B50] dark:text-[#B8ADA0] whitespace-nowrap">
        {labelHi}
      </span>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-24 rounded-md bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] animate-pulse"
        />
      ))}
    </div>
    <div className="h-44 rounded-md bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] animate-pulse" />
  </div>
);
