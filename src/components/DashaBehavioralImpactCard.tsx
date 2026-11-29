import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Check,
  CheckCircle2,
  Flame,
  Heart,
  HeartPulse,
  Home,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import {
  AntardashaPeriod,
  DashaHarmonyTier,
  DashaPlanetKey,
  MahadashaPeriod,
  buildDashaBhuktiGuidance,
  getHouseProfessionalNoteHi,
} from '../lib/vimshottariDasha';
import { buildGrahaNakshatraRemedyReport } from '../lib/grahaNakshatraRemedies';
import {
  RemediesSourceFilterIntent,
  useUserProfile,
} from '../context/UserProfileContext';

interface DashaBehavioralImpactCardProps {
  inspectedMahadasha: MahadashaPeriod;
  inspectedAntardasha: AntardashaPeriod;
  onSelectAntardasha: (antarKey: DashaPlanetKey) => void;
  onResetToActive: () => void;
  onOpenRemediesDashboard?: () => void;
}

const DOSHA_LINKED_PLANETS: Record<string, DashaPlanetKey[]> = {
  mangal: ['mars'],
  'kaal-sarp': ['rahu', 'ketu'],
  pitra: ['sun', 'rahu', 'saturn'],
  grahan: ['sun', 'moon', 'rahu', 'ketu'],
  'guru-chandal': ['jupiter', 'rahu'],
  kemadruma: ['moon'],
  shrapit: ['saturn', 'rahu'],
  'sade-sati': ['saturn'],
};

function getHarmonyColorClass(tier: DashaHarmonyTier): string {
  if (tier === 'harmonious') return 'text-[#1B6B46]';
  if (tier === 'self') return 'text-[#B83B1D]';
  if (tier === 'balanced') return 'text-[#8A5A12]';
  return 'text-[#9F2B2B]';
}

function getGrahaTierColorClass(tier: 'low' | 'moderate' | 'strong'): string {
  if (tier === 'low') return 'text-[#9F2B2B]';
  if (tier === 'strong') return 'text-[#1B6B46]';
  return 'text-[#8A5A12]';
}

export const DashaBehavioralImpactCard: React.FC<DashaBehavioralImpactCardProps> = ({
  inspectedMahadasha,
  inspectedAntardasha,
  onSelectAntardasha,
  onResetToActive,
  onOpenRemediesDashboard,
}) => {
  const {
    kundali,
    ashtakavargaReport,
    doshReport,
    dasha,
    pinnedDashaBhuktis,
    togglePinnedDashaBhukti,
    setPendingRemediesFilter,
    completedRemedyIds,
    toggleCompletedRemedyId,
  } = useUserProfile();

  const { activeMahadasha, activeAntardasha, activePratyantardasha } = dasha;

  const isInspectingActivePair =
    inspectedMahadasha.planet.key === activeMahadasha.planet.key &&
    inspectedAntardasha.planet.key === activeAntardasha.planet.key;

  const isPinnedToRemedies = pinnedDashaBhuktis.some(
    (p) =>
      p.mahaKey === inspectedMahadasha.planet.key &&
      p.antarKey === inspectedAntardasha.planet.key
  );

  const guidance = useMemo(
    () =>
      buildDashaBhuktiGuidance(
        inspectedMahadasha.planet,
        inspectedAntardasha.planet
      ),
    [inspectedMahadasha.planet, inspectedAntardasha.planet]
  );

  const remedyReport = useMemo(
    () => buildGrahaNakshatraRemedyReport(kundali, ashtakavargaReport, doshReport),
    [kundali, ashtakavargaReport, doshReport]
  );

  const mahaEval = useMemo(
    () =>
      remedyReport.allPlanets.find(
        (g) => g.planet.key === inspectedMahadasha.planet.key
      ) ?? null,
    [remedyReport.allPlanets, inspectedMahadasha.planet.key]
  );

  const antarEval = useMemo(
    () =>
      remedyReport.allPlanets.find(
        (g) => g.planet.key === inspectedAntardasha.planet.key
      ) ?? null,
    [remedyReport.allPlanets, inspectedAntardasha.planet.key]
  );

  const relatedActiveDoshas = useMemo(() => {
    const targetKeys = new Set<DashaPlanetKey>([
      inspectedMahadasha.planet.key,
      inspectedAntardasha.planet.key,
    ]);
    return remedyReport.doshaGuides.filter(({ dosh }) => {
      if (!dosh.present) return false;
      const linked = DOSHA_LINKED_PLANETS[dosh.id] ?? [];
      return linked.some((k) => targetKeys.has(k));
    });
  }, [
    remedyReport.doshaGuides,
    inspectedMahadasha.planet.key,
    inspectedAntardasha.planet.key,
  ]);

  const completedSet = useMemo(
    () => new Set(completedRemedyIds),
    [completedRemedyIds]
  );

  const syncedDashaPractices = useMemo(
    () => [
      {
        id: `dash-dasha-${guidance.pairId}-rem`,
        labelHi: 'घरेलू उपाय',
        titleHi: `${inspectedMahadasha.planet.nameHi}–${inspectedAntardasha.planet.nameHi} संतुलन अभ्यास`,
        detailHi: guidance.homeRemedyHi,
        timingHi: guidance.weekdayHi,
      },
      {
        id: `dash-dasha-${guidance.pairId}-mantra`,
        labelHi: 'भुक्ति मंत्र',
        titleHi: `${inspectedAntardasha.planet.nameHi} शांति मंत्र (${guidance.deityHi})`,
        detailHi: guidance.mantraHi,
        timingHi: `${guidance.weekdayHi} · २१/१०८ जप`,
        isMantra: true,
      },
      {
        id: `dash-dasha-${guidance.pairId}-lifestyle`,
        labelHi: 'दैनिक व्यवहार नियम',
        titleHi: 'जीवनशैली, भावना व कार्य संतुलन',
        detailHi: guidance.lifestyleSuggestionsHi[0],
        timingHi: 'दैनिक',
      },
    ],
    [guidance, inspectedMahadasha.planet.nameHi, inspectedAntardasha.planet.nameHi]
  );

  const syncedDoneCount = syncedDashaPractices.filter((item) =>
    completedSet.has(item.id)
  ).length;

  const isTrackedInRemedies = isInspectingActivePair || isPinnedToRemedies;

  const handleToggleSyncedPractice = (practiceId: string) => {
    if (!isTrackedInRemedies) {
      togglePinnedDashaBhukti(
        inspectedMahadasha.planet.key,
        inspectedAntardasha.planet.key
      );
    }
    toggleCompletedRemedyId(practiceId);
  };

  const handleJumpToRemedies = (
    filter: RemediesSourceFilterIntent,
    ensurePinned: boolean
  ) => {
    if (ensurePinned && !isTrackedInRemedies) {
      togglePinnedDashaBhukti(
        inspectedMahadasha.planet.key,
        inspectedAntardasha.planet.key
      );
    }
    setPendingRemediesFilter(filter);
    onOpenRemediesDashboard?.();
  };

  const houseCareerNoteHi = useMemo(() => {
    if (antarEval && mahaEval && antarEval.planet.key !== mahaEval.planet.key) {
      return `${getHouseProfessionalNoteHi(
        antarEval.planet.house,
        antarEval.planet.nameHi
      )} साथ ही, ${getHouseProfessionalNoteHi(
        mahaEval.planet.house,
        mahaEval.planet.nameHi
      )}`;
    }
    if (antarEval) {
      return getHouseProfessionalNoteHi(
        antarEval.planet.house,
        antarEval.planet.nameHi
      );
    }
    return null;
  }, [antarEval, mahaEval]);

  return (
    <article
      id="dasha-bhukti-behaviour-lifestyle"
      aria-labelledby="dasha-behavioral-impact-heading"
      className="mt-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden scroll-mt-24"
    >
      {/* Card Header */}
      <div className="px-5 py-5 sm:px-7 bg-[#FAF8F4] border-b border-[#E4DDD1] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#645B50]">
              <span className="font-semibold text-[#B83B1D]">
                दशा व्यवहार प्रभाव कार्ड (Dasha Behavioral Impact)
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {inspectedAntardasha.startStrHi} — {inspectedAntardasha.endStrHi}
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={`font-semibold ${getHarmonyColorClass(
                  guidance.harmonyTier
                )}`}
              >
                {guidance.harmonyLabelHi}
              </span>
            </div>

            <h3
              id="dasha-behavioral-impact-heading"
              className="mt-1.5 font-display text-2xl sm:text-[26px] text-[#1C1814] leading-snug"
            >
              {inspectedMahadasha.planet.nameHi} महादशा –{' '}
              {inspectedAntardasha.planet.nameHi} भुक्ति: व्यवहार, भावना एवं
              व्यावसायिक दृष्टिकोण
            </h3>

            <p className="mt-1.5 text-xs text-[#645B50] leading-relaxed">
              {isInspectingActivePair ? (
                <>
                  <strong className="font-semibold text-[#1B6B46]">
                    वर्तमान सक्रिय चक्र
                  </strong>{' '}
                  (प्रत्यन्तर्दशा: {activePratyantardasha.planet.nameHi}) ·{' '}
                </>
              ) : null}
              कुंडली स्थिति:{' '}
              <strong className="text-[#1C1814] font-medium">
                {inspectedMahadasha.planet.nameHi}
                {mahaEval
                  ? ` (${mahaEval.planet.rashiNameHi}, भाव ${mahaEval.planet.house}, बल ${mahaEval.powerScore}%)`
                  : ''}
              </strong>{' '}
              व{' '}
              <strong className="text-[#1C1814] font-medium">
                {inspectedAntardasha.planet.nameHi}
                {antarEval
                  ? ` (${antarEval.planet.rashiNameHi}, भाव ${antarEval.planet.house}, बल ${antarEval.powerScore}%)`
                  : ''}
              </strong>
            </p>
          </div>

          {/* Card Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!isInspectingActivePair && (
              <button
                type="button"
                onClick={onResetToActive}
                className="px-3 py-2 min-h-[36px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                सक्रिय दशा–भुक्ति पर लौटें
              </button>
            )}

            {!isInspectingActivePair ? (
              <button
                type="button"
                onClick={() =>
                  togglePinnedDashaBhukti(
                    inspectedMahadasha.planet.key,
                    inspectedAntardasha.planet.key
                  )
                }
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[36px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isPinnedToRemedies
                    ? 'bg-[#1B6B46] text-[#FAF8F4] border-[#1B6B46]'
                    : 'bg-[#FFFFFF] text-[#1C1814] border-[#E4DDD1] hover:border-[#B83B1D]'
                }`}
              >
                {isPinnedToRemedies ? (
                  <>
                    <BookmarkCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>उपाय डैशबोर्ड में जुड़ा है</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                    <span>उपाय डैशबोर्ड में जोड़ें</span>
                  </>
                )}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#1B6B46]">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>उपाय डैशबोर्ड से स्वतः सिंक</span>
              </span>
            )}

            {onOpenRemediesDashboard && (
              <button
                type="button"
                onClick={() => handleJumpToRemedies('dasha', false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[36px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>उपाय डैशबोर्ड में देखें</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Interactive Bhukti Switcher Strip */}
        <div className="pt-3 border-t border-[#E4DDD1] flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-[#645B50] mr-1">
            {inspectedMahadasha.planet.nameHi} महादशा की भुक्ति चुनें:
          </span>
          {inspectedMahadasha.antardashas.map((antar) => {
            const selected = antar.planet.key === inspectedAntardasha.planet.key;
            return (
              <button
                key={antar.planet.key}
                type="button"
                onClick={() => onSelectAntardasha(antar.planet.key)}
                className={`px-2.5 py-1 min-h-[30px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selected
                    ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                    : antar.isActive
                    ? 'bg-[#FFFFFF] text-[#1B6B46] border-[#1B6B46]/50 hover:border-[#1B6B46]'
                    : 'bg-[#FFFFFF] text-[#645B50] border-[#E4DDD1] hover:text-[#1C1814]'
                }`}
              >
                {antar.planet.symbol} {antar.planet.nameHi}
                {antar.isActive ? ' · सक्रिय' : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Executive Summary Prose */}
      <div className="px-5 py-5 sm:px-7 border-b border-[#E4DDD1]">
        <p className="text-[15px] leading-[1.8] text-[#1C1814] max-w-4xl">
          {guidance.behaviourSummaryHi}
        </p>
      </div>

      {/* Three-Pillar Core Guidance Grid: Behavioral Shifts · Emotional Tendencies · Professional Outlook */}
      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#E4DDD1]">
        {/* Pillar 01: Behavioral Shifts */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <p className="text-[11px] font-mono tabular-nums text-[#645B50]">
              01 · Behavioral Shifts
            </p>
            <h4 className="text-base font-semibold text-[#1C1814] flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span>व्यवहारिक परिवर्तन</span>
            </h4>
          </div>

          <p className="text-sm leading-relaxed text-[#1C1814]">
            {guidance.behavioralShiftHi}
          </p>

          <div className="pt-3 border-t border-[#E4DDD1] space-y-3 text-xs leading-relaxed">
            <div className="space-y-1.5">
              <p className="font-semibold text-[#1B6B46]">
                सकारात्मक व्यवहार बल
              </p>
              <ul className="space-y-1 text-[#1C1814] list-disc pl-4">
                {guidance.positiveBehaviourHi.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-1.5">
              <p className="font-semibold text-[#9F2B2B] inline-flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>व्यवहारिक सावधानी संकेत</span>
              </p>
              <ul className="space-y-1 text-[#645B50] list-disc pl-4">
                {guidance.behaviourWatchoutsHi.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Pillar 02: Emotional Tendencies */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <p className="text-[11px] font-mono tabular-nums text-[#645B50]">
              02 · Emotional Tendencies
            </p>
            <h4 className="text-base font-semibold text-[#1C1814] flex items-center gap-2">
              <Heart className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span>भावनात्मक प्रवृत्तियाँ</span>
            </h4>
            <p className="text-xs font-medium text-[#8A5A12]">
              मनःस्थिति स्वर: {guidance.emotionalToneLabelHi}
            </p>
          </div>

          <p className="text-sm leading-relaxed text-[#1C1814]">
            {guidance.emotionalTendenciesHi}
          </p>

          <div className="pt-3 border-t border-[#E4DDD1] space-y-2 text-xs leading-relaxed">
            <p className="font-semibold text-[#1B6B46]">
              भावनात्मक संतुलन अभ्यास
            </p>
            <p className="text-[#1C1814]">{guidance.emotionalGroundingHi}</p>
            <p className="text-[#645B50] pt-1">
              <strong className="font-medium text-[#1C1814]">
                तत्त्व समन्वय:
              </strong>{' '}
              {inspectedMahadasha.planet.nameHi} ({inspectedMahadasha.planet.elementHi}) ·{' '}
              {inspectedAntardasha.planet.nameHi} ({inspectedAntardasha.planet.elementHi})
            </p>
          </div>
        </div>

        {/* Pillar 03: Professional Outlook */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <p className="text-[11px] font-mono tabular-nums text-[#645B50]">
              03 · Professional Outlook
            </p>
            <h4 className="text-base font-semibold text-[#1C1814] flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span>व्यावसायिक एवं करियर दृष्टिकोण</span>
            </h4>
            <p className="text-xs font-medium text-[#1B6B46]">
              करियर दिशा: {guidance.professionalToneLabelHi}
            </p>
          </div>

          <p className="text-sm leading-relaxed text-[#1C1814]">
            {guidance.professionalOutlookHi}
          </p>

          {houseCareerNoteHi && (
            <p className="text-xs leading-relaxed text-[#645B50] pt-2.5 border-t border-[#E4DDD1]">
              <strong className="font-semibold text-[#1C1814]">
                आपकी जन्म कुंडली भाव-प्रभाव:
              </strong>{' '}
              {houseCareerNoteHi}
            </p>
          )}

          <div className="pt-2.5 border-t border-[#E4DDD1] space-y-1 text-xs leading-relaxed">
            <p className="font-semibold text-[#8A5A12]">
              कार्यक्षेत्र रणनीति एवं सावधानी
            </p>
            <p className="text-[#1C1814]">{guidance.professionalFocusHi}</p>
          </div>
        </div>
      </div>

      {/* Lifestyle Suggestions + Live Remedies Dashboard Cross-Reference */}
      <div className="p-5 sm:p-7 border-t border-[#E4DDD1] bg-[#FAF8F4]/55 space-y-6">
        {/* Daily Lifestyle Suggestions & Special Precaution */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-2.5">
            <p className="text-xs font-semibold text-[#1C1814] inline-flex items-center gap-1.5">
              <HeartPulse className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span>दैनिक जीवनशैली सुझाव (Lifestyle Adjustments)</span>
            </p>
            <ol className="space-y-2 text-xs sm:text-sm text-[#1C1814] leading-relaxed">
              {guidance.lifestyleSuggestionsHi.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="font-mono tabular-nums text-xs font-semibold text-[#B83B1D] mt-0.5 shrink-0">
                    0{idx + 1}.
                  </span>
                  <span>{tip}</span>
                </li>
              ))}
            </ol>
            <p className="pt-1.5 text-xs text-[#9F2B2B] leading-relaxed">
              <strong className="font-semibold">विशेष सावधानी:</strong>{' '}
              {guidance.precautionNoteHi}
            </p>
          </div>

          {/* Kundali-to-Remedies Cross-Reference Signals (Weak Grahas & Linked Doshas) */}
          <div className="lg:col-span-5 p-4 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-3 text-xs">
            <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-[#E4DDD1]">
              <p className="font-semibold text-[#1C1814]">
                कुंडली व उपाय डैशबोर्ड क्रॉस-रेफ़रेंस
              </p>
              <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
                लाइव सिंक
              </span>
            </div>

            <div className="space-y-2.5">
              {[
                { roleHi: 'महादशा स्वामी', evalItem: mahaEval },
                ...(antarEval && antarEval.planet.key !== mahaEval?.planet.key
                  ? [{ roleHi: 'भुक्ति स्वामी', evalItem: antarEval }]
                  : []),
              ].map(({ roleHi, evalItem }) => {
                if (!evalItem) return null;
                return (
                  <div
                    key={evalItem.planet.key}
                    className="flex items-start justify-between gap-3 pb-2.5 border-b border-[#E4DDD1] last:border-b-0 last:pb-0"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-[#1C1814] font-medium">
                        {roleHi}: {evalItem.planet.symbol} {evalItem.planet.nameHi}{' '}
                        <span className="font-normal text-[#645B50]">
                          · भाव {evalItem.planet.house} ({evalItem.planet.rashiNameHi})
                        </span>
                      </p>
                      <p className="text-[11px] text-[#645B50]">
                        बल:{' '}
                        <span
                          className={`font-mono tabular-nums font-semibold ${getGrahaTierColorClass(
                            evalItem.tier
                          )}`}
                        >
                          {evalItem.powerScore}% ({evalItem.tierLabelHi})
                        </span>
                        {evalItem.tier === 'low'
                          ? ' — उपाय डैशबोर्ड में प्राथमिकता सूचीबद्ध'
                          : evalItem.tier === 'strong'
                          ? ' — सकारात्मक दिशा-निर्देश उपलब्ध'
                          : ' — संतुलन अभ्यास उपलब्ध'}
                      </p>
                    </div>
                    {onOpenRemediesDashboard && (
                      <button
                        type="button"
                        onClick={() => handleJumpToRemedies('graha', false)}
                        className="text-[11px] font-medium text-[#B83B1D] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0 mt-0.5"
                      >
                        ग्रह उपाय →
                      </button>
                    )}
                  </div>
                );
              })}

              {relatedActiveDoshas.length > 0 ? (
                <div className="pt-1 flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-[#9F2B2B] font-semibold inline-flex items-center gap-1">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        संबंधित सक्रिय दोष:{' '}
                        {relatedActiveDoshas.map((d) => d.guide.nameHi).join(', ')}
                      </span>
                    </p>
                    <p className="text-[11px] text-[#645B50]">
                      इस दशा–भुक्ति में इन दोषों के शांति उपाय नियमित करना विशेष लाभकारी है।
                    </p>
                  </div>
                  {onOpenRemediesDashboard && (
                    <button
                      type="button"
                      onClick={() => handleJumpToRemedies('dosh', false)}
                      className="text-[11px] font-medium text-[#9F2B2B] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0 mt-0.5"
                    >
                      दोष उपाय →
                    </button>
                  )}
                </div>
              ) : (
                <p className="text-[11px] text-[#1B6B46] pt-1">
                  इन दशा स्वामियों से जुड़ा कोई सक्रिय प्रमुख दोष कुंडली में नहीं है — नियमित सात्विक अभ्यास पर्याप्त है।
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Live Synced Remedies Dashboard Action Checklist for This Dasha-Bhukti */}
        <div className="p-4 sm:p-5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E4DDD1]">
            <div>
              <p className="text-xs font-semibold text-[#1C1814] inline-flex items-center gap-1.5">
                <Home className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                <span>
                  उपाय डैशबोर्ड से सिंक किए गए दशा–भुक्ति अभ्यास ({inspectedMahadasha.planet.nameHi}–{inspectedAntardasha.planet.nameHi})
                </span>
              </p>
              <p className="text-[11px] text-[#645B50] mt-0.5">
                यहाँ चिन्हित किया गया कोई भी अभ्यास सीधे आपके उपाय डैशबोर्ड (Remedies Dashboard) की प्रगति में स्वतः अपडेट होता है।
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="font-mono tabular-nums text-xs font-semibold text-[#1B6B46]">
                {syncedDoneCount}/3 पूर्ण
              </span>
              {onOpenRemediesDashboard && (
                <button
                  type="button"
                  onClick={() => handleJumpToRemedies('dasha', true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[34px] text-xs font-medium bg-[#1C1814] hover:bg-[#332C26] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>
                    {isTrackedInRemedies
                      ? 'उपाय डैशबोर्ड में खोलें'
                      : 'डैशबोर्ड में जोड़कर खोलें'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {syncedDashaPractices.map((practice) => {
              const isDone = completedSet.has(practice.id);
              return (
                <div
                  key={practice.id}
                  className={`p-3.5 rounded-md border transition-colors flex flex-col justify-between gap-3 ${
                    isDone
                      ? 'bg-[#F2F7F4]/70 border-[#1B6B46]/35'
                      : 'bg-[#FAF8F4] border-[#E4DDD1]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[#B83B1D] inline-flex items-center gap-1">
                        {practice.isMantra && (
                          <Flame className="w-3 h-3 text-[#8A5A12] shrink-0" aria-hidden="true" />
                        )}
                        <span>{practice.labelHi}</span>
                      </span>
                      <span className="text-[#645B50] font-mono tabular-nums">
                        {practice.timingHi}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#1C1814]">
                      {practice.titleHi}
                    </p>
                    <p
                      className={
                        practice.isMantra
                          ? 'font-display text-sm text-[#1C1814] leading-relaxed'
                          : 'text-xs text-[#645B50] leading-relaxed'
                      }
                    >
                      {practice.detailHi}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleSyncedPractice(practice.id)}
                    aria-pressed={isDone}
                    className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[32px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                      isDone
                        ? 'bg-[#1B6B46] text-[#FAF8F4] border-[#1B6B46]'
                        : 'bg-[#FFFFFF] text-[#1C1814] border-[#E4DDD1] hover:border-[#1B6B46]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{isDone ? 'पूर्ण चिन्हित' : 'अभ्यास पूर्ण चिन्हित करें'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </article>
  );
};
