import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Coins,
  Compass,
  Heart,
  HeartPulse,
  SlidersHorizontal,
} from 'lucide-react';
import { PanchangData, formatTimeShortHi } from '../lib/vedicPanchang';
import { RASHI_NAMES_HI } from '../lib/vedicKundali';
import { computeDailyRashifal } from '../lib/dailyRashifal';
import { useUserProfile } from '../context/UserProfileContext';

interface DailyRashifalSectionProps {
  panchang: PanchangData;
  onOpenKundaliProfile: () => void;
}

export const DailyRashifalSection: React.FC<DailyRashifalSectionProps> = ({
  panchang,
  onOpenKundaliProfile,
}) => {
  const { profile, kundali } = useUserProfile();
  const userMoonPlanet = kundali.planets.find((p) => p.key === 'moon');
  const userRashiIdx = userMoonPlanet?.rashiIndex ?? 0;
  const userNakshatraIdx = userMoonPlanet?.nakshatraIndex ?? null;

  const [overrideRashiIdx, setOverrideRashiIdx] = useState<number | null>(null);
  const activeRashiIdx = overrideRashiIdx ?? userRashiIdx;
  const isUserOwnRashi = overrideRashiIdx === null || overrideRashiIdx === userRashiIdx;

  const { rashiMeta, todayMoonRashiHi, gocharHouse, forecast, tarabala, abhijit } = useMemo(
    () =>
      computeDailyRashifal(
        panchang,
        activeRashiIdx,
        isUserOwnRashi ? userNakshatraIdx : null
      ),
    [panchang, activeRashiIdx, isUserOwnRashi, userNakshatraIdx]
  );

  const toneColorClass =
    forecast.toneLevel === 'uttam'
      ? 'text-[#1B6B46]'
      : forecast.toneLevel === 'shubh'
      ? 'text-[#8A5A12]'
      : 'text-[#B83B1D]';

  const tarabalaColorClass =
    tarabala?.quality === 'shubh'
      ? 'text-[#1B6B46]'
      : tarabala?.quality === 'madhyam'
      ? 'text-[#8A5A12]'
      : 'text-[#B83B1D]';

  return (
    <section
      id="dainik-rashifal"
      aria-labelledby="dainik-rashifal-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-8"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            व्यक्तिगत दैनिक राशिफल · आपकी जन्म राशि ({RASHI_NAMES_HI[userRashiIdx]}) एवं आज के चन्द्र गोचर पर आधारित
          </p>
          <h2
            id="dainik-rashifal-heading"
            className="mt-1 font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug"
          >
            {rashiMeta.nameHi} राशि — आज का राशिफल
          </h2>
          <p className="mt-1 text-xs text-[#645B50]">
            {isUserOwnRashi ? (
              <>
                स्रोत: आपका सहेजा गया जन्म विवरण{' '}
                {profile.name ? `(${profile.name})` : ''} ·{' '}
                <span className="font-mono tabular-nums">
                  {profile.birthDateStr}
                </span>{' '}
                · जन्म नक्षत्र:{' '}
                <strong className="text-[#1C1814] font-medium">
                  {kundali.avakahada.janmaNakshatraHi}
                </strong>
              </>
            ) : (
              <>
                अन्य राशि अवलोकन · आपकी व्यक्तिगत राशि:{' '}
                <button
                  type="button"
                  onClick={() => setOverrideRashiIdx(null)}
                  className="text-[#B83B1D] font-medium hover:underline cursor-pointer"
                >
                  {RASHI_NAMES_HI[userRashiIdx]} पर लौटें
                </button>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label htmlFor="rashifal-rashi-select" className="sr-only">
            अन्य राशि चुनें
          </label>
          <select
            id="rashifal-rashi-select"
            value={activeRashiIdx}
            onChange={(e) => {
              const next = Number(e.target.value);
              setOverrideRashiIdx(next === userRashiIdx ? null : next);
            }}
            className="min-h-[38px] px-3 py-1.5 text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] cursor-pointer outline-none"
          >
            {RASHI_NAMES_HI.map((name, idx) => (
              <option key={name} value={idx}>
                {name} राशि{idx === userRashiIdx ? ' (आपकी राशि)' : ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenKundaliProfile}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>जन्म विवरण बदलें</span>
          </button>
        </div>
      </div>

      {/* Personalized Chandra Gochar & Tarabala Summary Banner */}
      <div className="mt-5 p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            <span className={`font-semibold ${toneColorClass}`}>
              {forecast.toneHi}
            </span>
            <span className="text-[#645B50]" aria-hidden="true">
              ·
            </span>
            <span className="text-[#645B50]">
              आज चन्द्रमा ({todayMoonRashiHi}) आपकी राशि से{' '}
              <strong className="font-mono tabular-nums text-[#1C1814]">
                भाव {gocharHouse}
              </strong>{' '}
              में गोचररत हैं
            </span>
            {tarabala && (
              <>
                <span className="text-[#645B50]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#645B50]">
                  ताराबल:{' '}
                  <strong className={`font-medium ${tarabalaColorClass}`}>
                    {tarabala.nameHi}
                  </strong>{' '}
                  ({tarabala.summaryHi})
                </span>
              </>
            )}
          </div>
          <p className="mt-1.5 text-sm text-[#1C1814] leading-relaxed">
            {forecast.summaryHi}
          </p>
        </div>

        {/* Lucky Elements Compact Strip */}
        <div className="flex flex-wrap lg:flex-col items-start lg:items-end gap-x-4 gap-y-1 text-xs text-[#645B50] shrink-0">
          <span>
            शुभ रंग: <strong className="text-[#1C1814] font-medium">{rashiMeta.luckyColorHi}</strong>
          </span>
          <span>
            शुभ अंक:{' '}
            <strong className="font-mono tabular-nums text-[#B83B1D] font-semibold">
              {rashiMeta.luckyNumber}
            </strong>
          </span>
          {abhijit && (
            <span className="font-mono tabular-nums">
              श्रेष्ठ समय: {formatTimeShortHi(abhijit.startMinutes)}–{formatTimeShortHi(abhijit.endMinutes)}
            </span>
          )}
        </div>
      </div>

      {/* 4-Card Life Domain Horoscope Grid */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <article className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1814]">
            <Briefcase className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
            <span>करियर एवं कार्यक्षेत्र</span>
          </div>
          <p className="mt-2 text-xs sm:text-sm text-[#645B50] leading-relaxed">
            {forecast.careerHi}
          </p>
        </article>

        <article className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1814]">
            <Coins className="w-4 h-4 text-[#8A5A12] shrink-0" aria-hidden="true" />
            <span>धन एवं आर्थिक स्थिति</span>
          </div>
          <p className="mt-2 text-xs sm:text-sm text-[#645B50] leading-relaxed">
            {forecast.financeHi}
          </p>
        </article>

        <article className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1814]">
            <Heart className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
            <span>परिवार एवं संबंध</span>
          </div>
          <p className="mt-2 text-xs sm:text-sm text-[#645B50] leading-relaxed">
            {forecast.familyHi}
          </p>
        </article>

        <article className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1814]">
            <HeartPulse className="w-4 h-4 text-[#1B6B46] shrink-0" aria-hidden="true" />
            <span>स्वास्थ्य एवं ऊर्जा</span>
          </div>
          <p className="mt-2 text-xs sm:text-sm text-[#645B50] leading-relaxed">
            {forecast.healthHi}
          </p>
        </article>
      </div>

      {/* Quiet Daily Upaya & Kundali Link Footer */}
      <div className="mt-4 pt-3.5 border-t border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#645B50]">
        <p>
          <strong className="text-[#1C1814] font-medium">
            दैनिक उपाय ({rashiMeta.lordHi} स्वामी):
          </strong>{' '}
          {rashiMeta.dailyUpayaHi}
        </p>
        <button
          type="button"
          onClick={onOpenKundaliProfile}
          className="inline-flex items-center gap-1 text-[#B83B1D] font-medium hover:underline cursor-pointer self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <Compass className="w-3.5 h-3.5" aria-hidden="true" />
          <span>संपूर्ण कुंडली व गोचर देखें</span>
        </button>
      </div>
    </section>
  );
};
