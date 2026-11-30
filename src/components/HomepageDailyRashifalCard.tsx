import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Coins,
  Compass,
  Heart,
  HeartPulse,
  Moon,
  Share2,
  SlidersHorizontal,
} from 'lucide-react';
import { PanchangData, formatTimeShortHi } from '../lib/vedicPanchang';
import { RASHI_NAMES_HI } from '../lib/vedicKundali';
import { computeDailyRashifal } from '../lib/dailyRashifal';
import { ShareCardMode } from '../lib/visualShareCard';
import { useUserProfile } from '../context/UserProfileContext';
import { WorkspaceTabId } from './VedicGlossaryModal';

interface HomepageDailyRashifalCardProps {
  panchang: PanchangData;
  onNavigate: (tab: WorkspaceTabId, sectionId?: string) => void;
  onOpenKundaliProfile: () => void;
  onOpenShareCard?: (mode: ShareCardMode) => void;
}

export const HomepageDailyRashifalCard: React.FC<HomepageDailyRashifalCardProps> = ({
  panchang,
  onNavigate,
  onOpenKundaliProfile,
  onOpenShareCard,
}) => {
  const {
    profile,
    kundali,
    savedProfiles,
    activeProfileId,
    selectFamilyProfile,
  } = useUserProfile();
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
      id="homepage-daily-rashifal"
      aria-labelledby="homepage-daily-rashifal-heading"
      className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden"
    >
      {/* Compact Editorial Header */}
      <div className="px-5 py-4 bg-[#FAF8F4] border-b border-[#E4DDD1] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[#645B50]">
            दैनिक राशिफल · जन्म राशि ({RASHI_NAMES_HI[userRashiIdx]}) एवं सजीव चन्द्र गोचर आधारित
          </p>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h2
              id="homepage-daily-rashifal-heading"
              className="font-display text-xl sm:text-2xl text-[#1C1814]"
            >
              {rashiMeta.nameHi} राशि
            </h2>
            <span className="text-xs text-[#645B50]">
              ({rashiMeta.nameEn}) · स्वामी {rashiMeta.lordHi} · {rashiMeta.elementHi} तत्व
            </span>
          </div>
          <p className="mt-1 text-xs text-[#645B50]">
            {isUserOwnRashi ? (
              <>
                {profile.name ? `${profile.name} की जन्म कुंडली` : 'आपकी जन्म कुंडली'} · जन्म नक्षत्र:{' '}
                <strong className="text-[#1C1814] font-medium">
                  {kundali.avakahada.janmaNakshatraHi}
                </strong>
              </>
            ) : (
              <>
                अन्य राशि अवलोकन ·{' '}
                <button
                  type="button"
                  onClick={() => setOverrideRashiIdx(null)}
                  className="text-[#B83B1D] font-medium hover:underline underline-offset-2 cursor-pointer"
                >
                  अपनी जन्म राशि ({RASHI_NAMES_HI[userRashiIdx]}) पर लौटें
                </button>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {savedProfiles.length > 1 && (
            <>
              <label htmlFor="homepage-family-profile-select" className="sr-only">
                परिवार सदस्य चुनें
              </label>
              <select
                id="homepage-family-profile-select"
                value={activeProfileId}
                onChange={(e) => {
                  selectFamilyProfile(e.target.value);
                  setOverrideRashiIdx(null);
                }}
                className="min-h-[34px] px-2.5 py-1 text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] cursor-pointer outline-none"
              >
                {savedProfiles.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} ({member.relationHi})
                  </option>
                ))}
              </select>
            </>
          )}

          <label htmlFor="homepage-rashifal-rashi-select" className="sr-only">
            राशि चुनें
          </label>
          <select
            id="homepage-rashifal-rashi-select"
            value={activeRashiIdx}
            onChange={(e) => {
              const next = Number(e.target.value);
              setOverrideRashiIdx(next === userRashiIdx ? null : next);
            }}
            className="min-h-[34px] px-2.5 py-1 text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] cursor-pointer outline-none"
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>जन्म विवरण</span>
          </button>
        </div>
      </div>

      {/* Live Chandra Gochar, Tarabala & Summary Band */}
      <div className="px-5 py-4 border-b border-[#E4DDD1] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span className={`font-semibold ${toneColorClass}`}>
              {forecast.toneHi}
            </span>
            <span className="text-[#645B50]" aria-hidden="true">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-[#645B50]">
              <Moon className="w-3.5 h-3.5 text-[#8A5A12]" aria-hidden="true" />
              चन्द्र गोचर ({todayMoonRashiHi}):{' '}
              <strong className="font-mono tabular-nums text-[#1C1814]">
                भाव {gocharHouse}
              </strong>{' '}
              ({forecast.chandrabalaLabelHi})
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
                  </strong>
                </span>
              </>
            )}
          </div>
          <p className="mt-1.5 text-sm text-[#1C1814] leading-relaxed">
            {forecast.summaryHi}
          </p>
        </div>

        <div className="flex flex-wrap lg:flex-col items-start lg:items-end gap-x-4 gap-y-1 text-xs text-[#645B50] shrink-0">
          <span>
            शुभ रंग:{' '}
            <strong className="text-[#1C1814] font-medium">
              {rashiMeta.luckyColorHi}
            </strong>
          </span>
          <span>
            शुभ अंक:{' '}
            <strong className="font-mono tabular-nums text-[#B83B1D] font-semibold">
              {rashiMeta.luckyNumber}
            </strong>
          </span>
          {abhijit && (
            <span className="font-mono tabular-nums">
              अभिजित:{' '}
              <strong className="text-[#1B6B46] font-medium">
                {formatTimeShortHi(abhijit.startMinutes)}–{formatTimeShortHi(abhijit.endMinutes)}
              </strong>
            </span>
          )}
        </div>
      </div>

      {/* Concise 4-Domain Horoscope Hairline Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E4DDD1]">
        <article className="p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1814]">
            <Briefcase className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
            <span>करियर व कार्य</span>
          </div>
          <p className="mt-1.5 text-xs text-[#645B50] leading-relaxed">
            {forecast.careerHi}
          </p>
        </article>

        <article className="p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1814]">
            <Coins className="w-3.5 h-3.5 text-[#8A5A12] shrink-0" aria-hidden="true" />
            <span>आर्थिक स्थिति</span>
          </div>
          <p className="mt-1.5 text-xs text-[#645B50] leading-relaxed">
            {forecast.financeHi}
          </p>
        </article>

        <article className="p-4 border-t sm:border-t lg:border-t-0 border-[#E4DDD1]">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1814]">
            <Heart className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
            <span>परिवार व संबंध</span>
          </div>
          <p className="mt-1.5 text-xs text-[#645B50] leading-relaxed">
            {forecast.familyHi}
          </p>
        </article>

        <article className="p-4 border-t sm:border-t lg:border-t-0 border-[#E4DDD1]">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1814]">
            <HeartPulse className="w-3.5 h-3.5 text-[#1B6B46] shrink-0" aria-hidden="true" />
            <span>स्वास्थ्य व ऊर्जा</span>
          </div>
          <p className="mt-1.5 text-xs text-[#645B50] leading-relaxed">
            {forecast.healthHi}
          </p>
        </article>
      </div>

      {/* Actionable Daily Upaya & Quick Links Footer */}
      <div className="px-5 py-3.5 bg-[#FAF8F4] border-t border-[#E4DDD1] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <p className="text-xs text-[#645B50] leading-relaxed">
          <strong className="text-[#1C1814] font-medium">
            दैनिक उपाय ({rashiMeta.lordHi} स्वामी):
          </strong>{' '}
          {rashiMeta.dailyUpayaHi}
        </p>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('kundali', 'kundali-lagna')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Compass className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>जन्म कुंडली</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('panchang', 'dainik-rashifal')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>विस्तृत राशिफल</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
          </button>

          {onOpenShareCard && (
            <button
              type="button"
              onClick={() => onOpenShareCard('rashifal')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>राशिफल कार्ड</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
