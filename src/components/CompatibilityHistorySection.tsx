import React from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  History,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { INDIAN_CITIES } from '../data/indianCities';
import { MilanPersonProfile } from '../context/UserProfileContext';
import { RecentComparisonPair } from './SavedPartnerProfilesBar';
import { PartnerAvatar } from './PartnerAvatar';

interface CompatibilityHistorySectionProps {
  entries: RecentComparisonPair[];
  currentPerson1: MilanPersonProfile;
  currentPerson2: MilanPersonProfile;
  onCompareAgain: (entry: RecentComparisonPair) => void;
  onRemoveEntry: (entryId: string) => void;
  onClearHistory: () => void;
}

function getCityNameHi(cityId: string): string {
  return INDIAN_CITIES.find((c) => c.id === cityId)?.nameHi ?? 'दिल्ली';
}

function formatScore(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

function formatCheckedTimestampHi(ts: number): string {
  try {
    const dt = new Date(ts);
    const now = new Date();
    const isSameDay =
      dt.getFullYear() === now.getFullYear() &&
      dt.getMonth() === now.getMonth() &&
      dt.getDate() === now.getDate();

    const timePart = dt.toLocaleTimeString('hi-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (isSameDay) {
      return `आज, ${timePart}`;
    }

    const datePart = dt.toLocaleDateString('hi-IN', {
      day: '2-digit',
      month: 'short',
    });
    return `${datePart}, ${timePart}`;
  } catch {
    return 'हाल ही में';
  }
}

function getVerdictFallbackHi(
  level: RecentComparisonPair['verdictLevel']
): string {
  if (level === 'ati-uttam') return 'अति उत्तम मिलान';
  if (level === 'uttam') return 'उत्तम मिलान';
  if (level === 'madhyam') return 'मध्यम मिलान';
  return 'विचारणीय मिलान';
}

export const CompatibilityHistorySection: React.FC<
  CompatibilityHistorySectionProps
> = ({
  entries,
  currentPerson1,
  currentPerson2,
  onCompareAgain,
  onRemoveEntry,
  onClearHistory,
}) => {
  const visibleEntries = entries.slice(0, 10);

  const highestEntry = visibleEntries.reduce<RecentComparisonPair | null>(
    (best, item) =>
      !best || item.totalObtained > best.totalObtained ? item : best,
    null
  );

  return (
    <section
      id="compatibility-history-section"
      aria-labelledby="compatibility-history-heading"
      className="mt-8 p-5 sm:p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg scroll-mt-24"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#E4DDD1]">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B83B1D]">
            <History className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>अनुकूलता जाँच इतिहास · Compatibility History</span>
          </p>
          <h3
            id="compatibility-history-heading"
            className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814]"
          >
            अंतिम १० कुंडली मिलान जाँचें
          </h3>
          <p className="mt-0.5 text-xs text-[#645B50]">
            आपके द्वारा की गई पिछली १० अनुकूलता जाँचों का स्वतः सहेजा गया लॉग — किसी भी जोड़ी को “Compare Again” से पुनः खोलें।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <span className="font-mono text-xs tabular-nums text-[#645B50]">
            दर्ज जाँचें:{' '}
            <strong className="text-[#1C1814]">{visibleEntries.length}</strong> /
            10
          </span>
          {visibleEntries.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium text-[#645B50] hover:text-[#9F2B2B] bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#9F2B2B]/50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>इतिहास साफ़ करें</span>
            </button>
          )}
        </div>
      </div>

      {/* Quiet Highlight Bar when multiple checks exist */}
      {highestEntry && visibleEntries.length > 1 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#645B50] pb-3 border-b border-[#E4DDD1]/70">
          <span>
            सर्वोच्च दर्ज मिलान:{' '}
            <strong className="text-[#1C1814] font-semibold">
              {highestEntry.person1.name.trim() || 'व्यक्ति १'} ↔{' '}
              {highestEntry.person2.name.trim() || 'व्यक्ति २'}
            </strong>{' '}
            <span className="font-mono tabular-nums font-semibold text-[#1B6B46]">
              ({formatScore(highestEntry.totalObtained)}/36 ·{' '}
              {highestEntry.percentage}%)
            </span>
          </span>
          <span className="font-mono tabular-nums">
            नवीनतम जाँच: {formatCheckedTimestampHi(visibleEntries[0].comparedAt)}
          </span>
        </div>
      )}

      {/* History Log List (Up to 10 Entries) */}
      {visibleEntries.length > 0 ? (
        <div className="mt-4 divide-y divide-[#E4DDD1] bg-[#FFFFFF] border border-[#E4DDD1] rounded-md overflow-hidden">
          {visibleEntries.map((entry, idx) => {
            const isCurrentlyLoaded =
              entry.person1.name.trim() === currentPerson1.name.trim() &&
              entry.person1.birthDateStr === currentPerson1.birthDateStr &&
              entry.person1.birthTimeStr === currentPerson1.birthTimeStr &&
              entry.person1.cityId === currentPerson1.cityId &&
              entry.person2.name.trim() === currentPerson2.name.trim() &&
              entry.person2.birthDateStr === currentPerson2.birthDateStr &&
              entry.person2.birthTimeStr === currentPerson2.birthTimeStr &&
              entry.person2.cityId === currentPerson2.cityId;

            const scoreColorClass =
              entry.verdictLevel === 'ati-uttam' ||
              entry.verdictLevel === 'uttam'
                ? 'text-[#1B6B46]'
                : entry.verdictLevel === 'madhyam'
                ? 'text-[#8A5A12]'
                : 'text-[#9F2B2B]';

            const verdictText =
              entry.verdictTitleHi || getVerdictFallbackHi(entry.verdictLevel);

            return (
              <div
                key={entry.id}
                className={`p-3.5 sm:px-4 sm:py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition-colors ${
                  isCurrentlyLoaded
                    ? 'bg-[#F2F7F4]/70'
                    : 'hover:bg-[#FAF8F4]/70'
                }`}
              >
                {/* Left: Sequence Index + Avatars + Couple Birth Metadata */}
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <span className="font-mono text-xs tabular-nums text-[#8C8175] w-5 shrink-0 pt-1 sm:pt-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>

                  <div className="flex items-center -space-x-2 shrink-0">
                    <PartnerAvatar
                      name={entry.person1.name.trim() || 'व्यक्ति १'}
                      size="sm"
                      className="ring-2 ring-[#FFFFFF]"
                    />
                    <PartnerAvatar
                      name={entry.person2.name.trim() || 'व्यक्ति २'}
                      size="sm"
                      className="ring-2 ring-[#FFFFFF]"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <span className="text-sm font-semibold text-[#1C1814] truncate">
                        {entry.person1.name.trim() || 'व्यक्ति १'}
                      </span>
                      <ArrowLeftRight
                        className="w-3.5 h-3.5 text-[#B83B1D] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-sm font-semibold text-[#1C1814] truncate">
                        {entry.person2.name.trim() || 'व्यक्ति २'}
                      </span>
                      {isCurrentlyLoaded && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1B6B46] ml-1">
                          <CheckCircle2
                            className="w-3 h-3 shrink-0"
                            aria-hidden="true"
                          />
                          <span>सक्रिय</span>
                        </span>
                      )}
                    </div>

                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[#645B50]">
                      <span className="font-mono tabular-nums">
                        {entry.person1.birthDateStr} (
                        <span className="font-sans">
                          {getCityNameHi(entry.person1.cityId)}
                        </span>
                        ) · {entry.person2.birthDateStr} (
                        <span className="font-sans">
                          {getCityNameHi(entry.person2.cityId)}
                        </span>
                        )
                      </span>
                      {entry.person1RashiHi && entry.person2RashiHi && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {entry.person1RashiHi} ↔ {entry.person2RashiHi} राशि
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Middle: Guna Score + Verdict + Manglik + Timestamp */}
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-4 pl-8 sm:pl-0 shrink-0">
                  <div className="text-left lg:text-right min-w-[140px]">
                    <p
                      className={`font-mono text-sm font-bold tabular-nums ${scoreColorClass}`}
                    >
                      {formatScore(entry.totalObtained)} / 36 गुण ·{' '}
                      {entry.percentage}%
                    </p>
                    <div className="mt-0.5 flex flex-wrap lg:justify-end items-center gap-2 text-[11px] text-[#645B50]">
                      <span className="font-medium text-[#1C1814]">
                        {verdictText}
                      </span>
                      {typeof entry.manglikCompatible === 'boolean' && (
                        <span
                          className={`inline-flex items-center gap-0.5 ${
                            entry.manglikCompatible
                              ? 'text-[#1B6B46]'
                              : 'text-[#8A5A12]'
                          }`}
                        >
                          {entry.manglikCompatible ? (
                            <ShieldCheck
                              className="w-3 h-3 shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <ShieldAlert
                              className="w-3 h-3 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span>
                            {entry.manglikCompatible
                              ? 'मंगल अनुकूल'
                              : 'मंगल विचारणीय'}
                          </span>
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[10px] text-[#8C8175] inline-flex items-center gap-1 lg:justify-end">
                      <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{formatCheckedTimestampHi(entry.comparedAt)}</span>
                    </p>
                  </div>

                  {/* Right: Compare Again CTA + Remove Entry */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onCompareAgain(entry)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[36px] text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isCurrentlyLoaded
                          ? 'bg-[#FFFFFF] hover:bg-[#1C1814] text-[#1B6B46] hover:text-[#FAF8F4] border border-[#1B6B46]/50'
                          : 'bg-[#1C1814] hover:bg-[#B83B1D] text-[#FAF8F4]'
                      }`}
                    >
                      <RotateCcw
                        className="w-3.5 h-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Compare Again</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveEntry(entry.id)}
                      title="इस जाँच को इतिहास से हटाएँ"
                      aria-label={`${entry.person1.name} और ${entry.person2.name} की जाँच हटाएँ`}
                      className="p-2 text-[#8C8175] hover:text-[#9F2B2B] hover:bg-[#FAF8F4] rounded-md transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-4 p-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-center">
          <p className="text-sm font-medium text-[#1C1814]">
            अभी कोई अनुकूलता जाँच इतिहास में दर्ज नहीं है।
          </p>
          <p className="mt-1 text-xs text-[#645B50]">
            ऊपर किन्हीं भी दो कुंडलियों का मिलान करने पर अंतिम १० जाँचें यहाँ स्वतः सहेजी जाएँगी।
          </p>
        </div>
      )}
    </section>
  );
};
