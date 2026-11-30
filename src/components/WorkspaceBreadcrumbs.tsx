import React, { useState } from 'react';
import { Check, ChevronRight, Home, Link2 } from 'lucide-react';
import { BreadcrumbSegment } from '../lib/appRouter';

interface WorkspaceBreadcrumbsProps {
  segments: BreadcrumbSegment[];
  dateBadgeHi?: string | null;
}

export const WorkspaceBreadcrumbs: React.FC<WorkspaceBreadcrumbsProps> = ({
  segments,
  dateBadgeHi,
}) => {
  const [copied, setCopied] = useState(false);

  if (segments.length <= 1) return null;

  const handleCopyDeepLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard is unavailable
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pb-1 text-xs text-[#645B50] dark:text-[#B8ADA0]">
      <nav
        aria-label="ब्रेडक्रम्ब नेविगेशन"
        className="flex flex-wrap items-center gap-1 min-w-0"
      >
        {segments.map((seg, idx) => {
          const isLast = idx === segments.length - 1;
          return (
            <React.Fragment key={`${seg.labelHi}-${idx}`}>
              {idx > 0 && (
                <ChevronRight
                  className="w-3.5 h-3.5 text-[#645B50]/60 dark:text-[#B8ADA0]/60 shrink-0"
                  aria-hidden="true"
                />
              )}
              {isLast || !seg.onClick ? (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  className="font-medium text-[#1C1814] dark:text-[#F4EFE6] truncate max-w-[240px] sm:max-w-none"
                >
                  {seg.labelHi}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={seg.onClick}
                  className="inline-flex items-center gap-1 hover:text-[#B83B1D] dark:hover:text-[#E2623D] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {idx === 0 && (
                    <Home className="w-3 h-3 shrink-0" aria-hidden="true" />
                  )}
                  <span>{seg.labelHi}</span>
                </button>
              )}
            </React.Fragment>
          );
        })}

        {dateBadgeHi && (
          <>
            <span className="mx-1 text-[#645B50]/60" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-[#645B50] dark:text-[#B8ADA0]">
              {dateBadgeHi}
            </span>
          </>
        )}
      </nav>

      <button
        type="button"
        onClick={() => void handleCopyDeepLink()}
        title="इस पृष्ठ का सीधा लिंक (URL) कॉपी करें"
        className="inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[28px] text-[11px] font-medium text-[#645B50] dark:text-[#B8ADA0] hover:text-[#1C1814] dark:hover:text-[#F4EFE6] bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] dark:hover:border-[#E2623D] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        {copied ? (
          <>
            <Check
              className="w-3 h-3 text-[#1B6B46] dark:text-[#45C486] shrink-0"
              aria-hidden="true"
            />
            <span className="text-[#1B6B46] dark:text-[#45C486]">
              लिंक कॉपी हुआ
            </span>
          </>
        ) : (
          <>
            <Link2 className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>लिंक कॉपी</span>
          </>
        )}
      </button>
    </div>
  );
};
