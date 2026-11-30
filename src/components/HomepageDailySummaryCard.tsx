import React from 'react';
import { ArrowRight, BookOpen, Clock, Compass, Share2, Sun } from 'lucide-react';
import {
  PanchangData,
  QualityLevel,
  formatTimeShortHi,
} from '../lib/vedicPanchang';
import { ShareCardMode } from '../lib/visualShareCard';
import { WorkspaceTabId } from './VedicGlossaryModal';

interface HomepageDailySummaryCardProps {
  panchang: PanchangData;
  onNavigate: (tab: WorkspaceTabId, sectionId?: string) => void;
  onOpenGlossary: () => void;
  onOpenShareCard?: (mode: ShareCardMode) => void;
}

function getQualityTextColor(quality: QualityLevel): string {
  if (quality === 'ati-shubh' || quality === 'shubh') return 'text-[#1B6B46]';
  if (quality === 'ashubh') return 'text-[#9F2B2B]';
  return 'text-[#645B50]';
}

export const HomepageDailySummaryCard: React.FC<HomepageDailySummaryCardProps> = ({
  panchang,
  onNavigate,
  onOpenGlossary,
  onOpenShareCard,
}) => {
  const tithiLimb = panchang.limbs[0];
  const nakshatraLimb = panchang.limbs[2];
  const yogaLimb = panchang.limbs[3];

  const abhijit = panchang.shubhMuhurats.find((m) => m.id === 'abhijit');
  const rahuKaal = panchang.ashubhKaals.find((m) => m.id === 'rahu-kaal');

  const coreLimbs = [
    {
      key: 'tithi',
      labelHi: 'तिथि (Tithi)',
      valueHi: tithiLimb.nameHi,
      metaHi: `${panchang.pakshaHi} · देवता: ${tithiLimb.deityHi}`,
      endHi:
        tithiLimb.endTimeMinutes !== null
          ? `${formatTimeShortHi(tithiLimb.endTimeMinutes)} तक`
          : 'संपूर्ण दिवस',
      nextHi: tithiLimb.nextNameHi ? `तत्पश्चात् ${tithiLimb.nextNameHi}` : null,
      quality: tithiLimb.quality,
      qualityLabelHi: tithiLimb.qualityLabelHi,
    },
    {
      key: 'nakshatra',
      labelHi: 'नक्षत्र (Nakshatra)',
      valueHi: nakshatraLimb.nameHi,
      metaHi: `${nakshatraLimb.subInfoHi} · देवता: ${nakshatraLimb.deityHi}`,
      endHi:
        nakshatraLimb.endTimeMinutes !== null
          ? `${formatTimeShortHi(nakshatraLimb.endTimeMinutes)} तक`
          : 'संपूर्ण दिवस',
      nextHi: nakshatraLimb.nextNameHi ? `तत्पश्चात् ${nakshatraLimb.nextNameHi}` : null,
      quality: nakshatraLimb.quality,
      qualityLabelHi: nakshatraLimb.qualityLabelHi,
    },
    {
      key: 'yoga',
      labelHi: 'योग (Yoga)',
      valueHi: yogaLimb.nameHi,
      metaHi: `${yogaLimb.natureHi} · स्वामी: ${yogaLimb.deityHi}`,
      endHi:
        yogaLimb.endTimeMinutes !== null
          ? `${formatTimeShortHi(yogaLimb.endTimeMinutes)} तक`
          : 'संपूर्ण दिवस',
      nextHi: yogaLimb.nextNameHi ? `तत्पश्चात् ${yogaLimb.nextNameHi}` : null,
      quality: yogaLimb.quality,
      qualityLabelHi: yogaLimb.qualityLabelHi,
    },
  ];

  return (
    <section
      id="homepage-daily-summary"
      aria-labelledby="homepage-daily-summary-heading"
      className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden"
    >
      {/* Compact Header Strip */}
      <div className="px-5 py-4 bg-[#FAF8F4] border-b border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <p className="text-xs text-[#645B50]">
            दैनिक पंचांग सार · विक्रम संवत् {panchang.vikramSamvat} · {panchang.purnimantaMonthHi} मास · {panchang.city.nameHi}
          </p>
          <h2
            id="homepage-daily-summary-heading"
            className="font-display text-xl sm:text-2xl text-[#1C1814] mt-0.5"
          >
            {panchang.dateStrHi}, {panchang.weekdayHi}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-[#645B50]">
          <span className="inline-flex items-center gap-1.5">
            <Sun className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            सूर्योदय <strong className="text-[#1C1814]">{formatTimeShortHi(panchang.sunriseMinutes)}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            सूर्यास्त <strong className="text-[#1C1814]">{formatTimeShortHi(panchang.sunsetMinutes)}</strong>
          </span>
        </div>
      </div>

      {/* Concise 3-Column Tithi, Nakshatra, Yoga Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E4DDD1]">
        {coreLimbs.map((limb) => (
          <div key={limb.key} className="p-5 flex flex-col justify-between gap-2.5">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs font-medium text-[#645B50]">{limb.labelHi}</p>
                <span className={`text-xs font-medium ${getQualityTextColor(limb.quality)}`}>
                  {limb.qualityLabelHi}
                </span>
              </div>
              <p className="mt-1 font-display text-xl text-[#1C1814] leading-snug">
                {limb.valueHi}
              </p>
              <p className="mt-1 text-xs text-[#645B50] leading-relaxed">{limb.metaHi}</p>
            </div>

            <div className="pt-2.5 border-t border-[#E4DDD1] flex items-baseline justify-between gap-2 text-xs">
              <span className="font-mono tabular-nums font-medium text-[#1C1814]">
                {limb.endHi}
              </span>
              {limb.nextHi && (
                <span className="text-[#645B50] truncate">{limb.nextHi}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Compact Key Muhurat & Quick Links Footer */}
      <div className="px-5 py-3.5 bg-[#FAF8F4] border-t border-[#E4DDD1] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#645B50]">
          <span>
            अभिजित:{' '}
            <strong className="font-mono tabular-nums text-[#1B6B46] font-medium">
              {abhijit
                ? `${formatTimeShortHi(abhijit.startMinutes)} — ${formatTimeShortHi(abhijit.endMinutes)}`
                : '—'}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            राहुकाल:{' '}
            <strong className="font-mono tabular-nums text-[#9F2B2B] font-medium">
              {rahuKaal
                ? `${formatTimeShortHi(rahuKaal.startMinutes)} — ${formatTimeShortHi(rahuKaal.endMinutes)}`
                : '—'}
            </strong>
          </span>
          {panchang.specialNoteHi && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#B83B1D] font-medium">{panchang.specialNoteHi}</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('panchang', 'panchang-talika')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>संपूर्ण पंचांग</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('panchang', 'shubh-muhurat')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Clock className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>मुहूर्त व होरा</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('jyotish', 'chandra-gochar')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Compass className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>चन्द्र गोचर</span>
          </button>

          <button
            type="button"
            onClick={onOpenGlossary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#645B50]" aria-hidden="true" />
            <span>पंचांग समझें</span>
          </button>

          {onOpenShareCard && (
            <button
              type="button"
              onClick={() => onOpenShareCard('panchang')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>कार्ड साझा करें</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
