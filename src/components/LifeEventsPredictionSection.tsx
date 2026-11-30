import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Compass,
  HeartHandshake,
  Info,
  Milestone,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { INDIAN_CITIES } from '../data/indianCities';
import { useUserProfile } from '../context/UserProfileContext';
import { calculateVedicKundali } from '../lib/vedicKundali';
import { calculateVimshottariDasha } from '../lib/vimshottariDasha';
import {
  SensitiveYogaLevel,
  TurningPointStatus,
  generateLifeEventsPrediction,
} from '../lib/lifeEventsPrediction';

type ChartSubjectMode = 'self' | 'partner';
type TimelineFilter = 'all' | 'active-upcoming' | 'past';

function getYogaLevelVisual(level: SensitiveYogaLevel): {
  badgeTextClass: string;
  borderClass: string;
  bgTintClass: string;
  icon: React.ComponentType<{ className?: string }>;
} {
  if (level === 'clear') {
    return {
      badgeTextClass: 'text-[#1B6B46]',
      borderClass: 'border-[#BBDAC9]',
      bgTintClass: 'bg-[#F2F7F4]/60',
      icon: ShieldCheck,
    };
  }
  if (level === 'mild') {
    return {
      badgeTextClass: 'text-[#1B6B46]',
      borderClass: 'border-[#E4DDD1]',
      bgTintClass: 'bg-[#FFFFFF]',
      icon: CheckCircle2,
    };
  }
  if (level === 'moderate') {
    return {
      badgeTextClass: 'text-[#8A5A12]',
      borderClass: 'border-[#DEC9A2]',
      bgTintClass: 'bg-[#FBF5E8]/60',
      icon: AlertTriangle,
    };
  }
  return {
    badgeTextClass: 'text-[#9F2B2B]',
    borderClass: 'border-[#D9ABA4]',
    bgTintClass: 'bg-[#FDF4F2]',
    icon: ShieldAlert,
  };
}

function getStatusBadge(status: TurningPointStatus): {
  labelHi: string;
  textClass: string;
} {
  if (status === 'active') {
    return { labelHi: 'वर्तमान सक्रिय चरण', textClass: 'text-[#B83B1D]' };
  }
  if (status === 'upcoming') {
    return { labelHi: 'आगामी मोड़', textClass: 'text-[#1B6B46]' };
  }
  return { labelHi: 'बीता हुआ चरण', textClass: 'text-[#645B50]' };
}

export const LifeEventsPredictionSection: React.FC = () => {
  const {
    profile,
    kundali: selfKundali,
    dasha: selfDasha,
    milanCouple,
    selectedDate,
  } = useUserProfile();

  const [subjectMode, setSubjectMode] = useState<ChartSubjectMode>('self');
  const [timelineFilter, setTimelineFilter] = useState<TimelineFilter>('all');

  // Compute Partner 2 Kundali + Dasha seamlessly if user switches to Partner chart
  const partnerComputed = useMemo(() => {
    const p2 = milanCouple.person2;
    const city =
      INDIAN_CITIES.find((c) => c.id === p2.cityId) ?? INDIAN_CITIES[0];
    const pKundali = calculateVedicKundali({
      name: p2.name.trim() || 'साथी (व्यक्ति २)',
      birthDateStr: p2.birthDateStr,
      birthTimeStr: p2.birthTimeStr,
      city,
      referenceDate: selectedDate,
    });
    const pDasha = calculateVimshottariDasha(
      {
        birthDateStr: p2.birthDateStr,
        birthTimeStr: p2.birthTimeStr,
        cityId: city.id,
        cityNameHi: city.nameHi,
        tzOffset: city.tzOffset,
        isDefault: false,
      },
      selectedDate
    );
    return { kundali: pKundali, dasha: pDasha };
  }, [milanCouple.person2, selectedDate]);

  const activeKundali =
    subjectMode === 'self' ? selfKundali : partnerComputed.kundali;
  const activeDasha =
    subjectMode === 'self' ? selfDasha : partnerComputed.dasha;

  const prediction = useMemo(
    () =>
      generateLifeEventsPrediction(activeKundali, activeDasha, selectedDate),
    [activeKundali, activeDasha, selectedDate]
  );

  const visibleTurningPoints = useMemo(() => {
    if (timelineFilter === 'active-upcoming') {
      return prediction.turningPoints.filter((tp) => tp.status !== 'past');
    }
    if (timelineFilter === 'past') {
      return prediction.turningPoints.filter((tp) => tp.status === 'past');
    }
    return prediction.turningPoints;
  }, [prediction.turningPoints, timelineFilter]);

  return (
    <section
      id="life-events-prediction"
      aria-labelledby="life-events-prediction-heading"
      className="space-y-6 scroll-mt-24"
    >
      {/* Masthead & Subject Switcher (Self vs Partner) */}
      <div className="p-5 sm:p-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-[#E4DDD1]">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B83B1D]">
              <Milestone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                जीवन घटनाएँ, निर्णायक मोड़ एवं विवाह-योग विश्लेषण · Life Turning Points & Classical Checks
              </span>
            </p>
            <h2
              id="life-events-prediction-heading"
              className="mt-1 font-display text-2xl sm:text-3xl text-[#1C1814]"
            >
              प्रमुख जीवन घटनाएँ, जीवनसाथी स्वभाव व संवेदनशील योग
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#645B50] max-w-3xl">
              विंशोत्तरी महादशा, ग्रह-परिपक्वता वर्ष, शनि/राहु चक्र, सप्तम भाव (नवमांश व दारकारक) तथा शास्त्रीय पाराशरी नियमों के आधार पर जीवन के बड़े मोड़, भावी जीवनसाथी के गुण तथा विवाह-विच्छेद, मारकेश व चरित्र-मर्यादा योगों की पारदर्शी जाँच।
            </p>
          </div>

          {/* Inspect Self vs Partner Chart */}
          <div
            role="group"
            aria-label="किसकी कुंडली का विश्लेषण देखें"
            className="inline-flex items-center p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md self-start lg:self-auto shrink-0"
          >
            <button
              type="button"
              onClick={() => setSubjectMode('self')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                subjectMode === 'self'
                  ? 'bg-[#1C1814] text-[#FAF8F4]'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{profile.name.trim() || 'आपकी कुंडली'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSubjectMode('partner')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                subjectMode === 'partner'
                  ? 'bg-[#1C1814] text-[#FAF8F4]'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                साथी: {milanCouple.person2.name.trim() || 'व्यक्ति २'}
              </span>
            </button>
          </div>
        </div>

        {/* Chart Snapshot Strip */}
        <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#645B50]">
          <span>
            जातक:{' '}
            <strong className="text-[#1C1814] font-semibold">
              {prediction.personName}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            जन्म वर्ष: <strong className="text-[#1C1814]">{prediction.birthYear}</strong>{' '}
            (वर्तमान आयु ~{prediction.currentAge} वर्ष)
          </span>
          <span aria-hidden="true">·</span>
          <span>
            लग्न / राशि:{' '}
            <strong className="text-[#1C1814] font-medium">
              {prediction.lagnaHi} लग्न · {prediction.chandraRashiHi} राशि
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            सक्रिय दशा:{' '}
            <strong className="text-[#B83B1D] font-semibold">
              {prediction.currentDashaSummaryHi}
            </strong>
          </span>
        </div>
      </div>

      {/* SECTION 1: MAJOR LIFE EVENTS & TURNING POINTS TIMELINE */}
      <div className="p-5 sm:p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#E4DDD1]">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B83B1D]">
              <CalendarClock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>प्रमुख जीवन घटनाएँ एवं निर्णायक मोड़ · Major Life Turning Points</span>
            </p>
            <h3 className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814]">
              दशा-चक्र एवं ग्रह परिपक्वता समयरेखा
            </h3>
          </div>

          <div
            role="group"
            aria-label="समयरेखा फ़िल्टर"
            className="inline-flex items-center p-0.5 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md self-start"
          >
            {(
              [
                { id: 'all' as const, label: `सभी चरण (${prediction.turningPoints.length})` },
                { id: 'active-upcoming' as const, label: 'सक्रिय व आगामी' },
                { id: 'past' as const, label: 'बीते चरण' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTimelineFilter(tab.id)}
                className={`px-2.5 py-1.5 min-h-[32px] text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  timelineFilter === tab.id
                    ? 'bg-[#1C1814] text-[#FAF8F4]'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {visibleTurningPoints.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleTurningPoints.map((tp) => {
              const statusMeta = getStatusBadge(tp.status);
              return (
                <article
                  key={tp.id}
                  className={`p-4 sm:p-5 bg-[#FFFFFF] border rounded-md flex flex-col justify-between space-y-3 ${
                    tp.status === 'active'
                      ? 'border-[#B83B1D]'
                      : 'border-[#E4DDD1]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono font-bold tabular-nums text-[#1C1814]">
                        {tp.ageRangeHi} · {tp.yearRangeHi}
                      </span>
                      <span className={`font-semibold ${statusMeta.textClass}`}>
                        {statusMeta.labelHi}
                      </span>
                    </div>

                    <div>
                      <p className="text-[11px] font-semibold text-[#B83B1D]">
                        {tp.categoryLabelHi}
                      </p>
                      <h4 className="mt-0.5 font-display text-lg text-[#1C1814]">
                        {tp.titleHi}
                      </h4>
                    </div>

                    <p className="text-[11px] text-[#645B50] bg-[#FAF8F4] border border-[#E4DDD1] rounded px-2.5 py-1.5">
                      <strong className="text-[#1C1814] font-medium">
                        ज्योतिषीय आधार:
                      </strong>{' '}
                      {tp.triggerLabelHi}
                    </p>

                    <p className="text-xs text-[#1C1814] leading-relaxed">
                      {tp.predictionHi}
                    </p>
                  </div>

                  <p className="pt-2.5 border-t border-[#E4DDD1] text-[11px] text-[#645B50] leading-relaxed">
                    <strong className="text-[#1B6B46] font-semibold">
                      सुझाव:
                    </strong>{' '}
                    {tp.actionAdviceHi}
                  </p>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="p-5 text-center text-xs text-[#645B50] bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            चयनित फ़िल्टर में कोई जीवन चरण उपलब्ध नहीं है।
          </p>
        )}
      </div>

      {/* SECTION 2: MARRIAGE PARTNER TRAITS & TIMING */}
      <div className="p-5 sm:p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#E4DDD1]">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B83B1D]">
              <HeartHandshake className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>भावी जीवनसाथी के गुण एवं स्वभाव · Marriage Partner Traits</span>
            </p>
            <h3 className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814]">
              सप्तम भाव, दारकारक व नवमांश (D9) से जीवनसाथी विश्लेषण
            </h3>
          </div>

          <div className="text-left sm:text-right shrink-0">
            <p className="text-[11px] text-[#645B50]">वैवाहिक सुख सूचकांक</p>
            <p
              className={`font-mono text-xl font-bold tabular-nums ${
                prediction.spouseProfile.harmonyIndexPct >= 70
                  ? 'text-[#1B6B46]'
                  : prediction.spouseProfile.harmonyIndexPct >= 55
                  ? 'text-[#8A5A12]'
                  : 'text-[#9F2B2B]'
              }`}
            >
              {prediction.spouseProfile.harmonyIndexPct}%
            </p>
          </div>
        </div>

        {/* 4-Cell Astrological Basis Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">सप्तम भाव राशि</p>
            <p className="mt-1 font-display text-base text-[#1C1814]">
              {prediction.spouseProfile.seventhRashiHi} राशि
            </p>
          </div>
          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">सप्तमेश की स्थिति</p>
            <p className="mt-1 font-semibold text-[#1C1814]">
              {prediction.spouseProfile.seventhLordHi} ·{' '}
              {prediction.spouseProfile.seventhLordHouse}वाँ भाव (
              {prediction.spouseProfile.seventhLordDignityHi})
            </p>
          </div>
          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">जैमिनी दारकारक ग्रह</p>
            <p className="mt-1 font-semibold text-[#B83B1D]">
              {prediction.spouseProfile.darakarakaHi}
            </p>
          </div>
          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">सप्तम भाव में स्थित ग्रह</p>
            <p className="mt-1 font-medium text-[#1C1814]">
              {prediction.spouseProfile.planetsInSeventhHi.join(', ')}
            </p>
          </div>
        </div>

        {/* Partner Personality, Career, Meeting & Timing Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 p-4 sm:p-5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-3">
            <p className="text-xs font-semibold text-[#1C1814] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
              <span>जीवनसाथी का व्यक्तित्व, स्वभाव व विशेषताएँ</span>
            </p>
            <p className="text-xs sm:text-sm text-[#1C1814] leading-relaxed">
              {prediction.spouseProfile.appearanceAndAuraHi}
            </p>
            <ul className="space-y-1.5 text-xs text-[#1C1814] pt-1">
              {prediction.spouseProfile.personalityTraitsHi.map((trait, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2
                    className="w-3.5 h-3.5 text-[#1B6B46] mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{trait}</span>
                </li>
              ))}
            </ul>
            <p className="pt-2.5 border-t border-[#E4DDD1] text-xs text-[#645B50] leading-relaxed">
              {prediction.spouseProfile.darakarakaDetailHi}
            </p>
          </div>

          <div className="lg:col-span-5 space-y-3.5">
            <div className="p-4 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-2 text-xs">
              <p className="font-semibold text-[#1C1814]">
                पेशेवर पृष्ठभूमि एवं भेंट-संयोग
              </p>
              <p className="text-[#645B50] leading-relaxed">
                <strong className="text-[#1C1814] font-medium">कार्यक्षेत्र:</strong>{' '}
                {prediction.spouseProfile.careerBackgroundHi}
              </p>
              <p className="text-[#645B50] leading-relaxed">
                <strong className="text-[#1C1814] font-medium">परिचय व भेंट:</strong>{' '}
                {prediction.spouseProfile.meetingAndDynamicHi}
              </p>
              <p className="text-[#645B50] leading-relaxed pt-1.5 border-t border-[#E4DDD1]">
                {prediction.spouseProfile.navamshaSupportHi}
              </p>
            </div>

            <div className="p-4 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-2 text-xs">
              <p className="font-semibold text-[#1B6B46] inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>संभावित विवाह / साझेदारी दशा काल</span>
              </p>
              <ul className="space-y-1.5 text-xs text-[#1C1814]">
                {prediction.spouseProfile.marriageTimingWindowsHi.map((w, i) => (
                  <li
                    key={i}
                    className="font-mono text-[11px] tabular-nums bg-[#FAF8F4] border border-[#E4DDD1] rounded px-2.5 py-1.5"
                  >
                    <span className="font-sans">{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: SENSITIVE CLASSICAL YOGA CHECKS (DIVORCE, MARAKA/LONGEVITY, CHARITRA/FIDELITY) */}
      <div className="p-5 sm:p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg space-y-5">
        <div className="pb-4 border-b border-[#E4DDD1]">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B83B1D]">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              संवेदनशील शास्त्रीय योग विश्लेषण · Divorce, Maraka (Longevity/Health) &amp; Charitra-Maryada Checks
            </span>
          </p>
          <h3 className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814]">
            विवाह-विच्छेद, मारकेश (आयु-रक्षा) एवं चरित्र-मर्यादा योग जाँच
          </h3>
          <p className="mt-1 text-xs text-[#645B50] leading-relaxed max-w-3xl">
            प्रामाणिक पाराशरी ज्योतिष में इन संवेदनशील योगों को भय या अंतिम नियति के बजाय <strong className="text-[#1C1814]">सजगता, रक्षा-कवच (परिहार) और समय रहते सुधार के संकेत</strong> के रूप में पढ़ा जाता है।
          </p>
        </div>

        <div className="space-y-4">
          {prediction.sensitiveYogas.map((yoga) => {
            const vis = getYogaLevelVisual(yoga.level);
            const StatusIcon = vis.icon;

            return (
              <article
                key={yoga.id}
                className={`p-4 sm:p-5 rounded-lg border space-y-4 ${vis.borderClass} ${vis.bgTintClass}`}
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-3 border-b border-[#E4DDD1]">
                  <div>
                    <p className="text-[11px] font-medium text-[#645B50]">
                      {yoga.subtitleEn}
                    </p>
                    <h4 className="mt-0.5 font-display text-lg sm:text-xl text-[#1C1814]">
                      {yoga.titleHi}
                    </h4>
                  </div>

                  <div className="text-left sm:text-right shrink-0">
                    <p
                      className={`inline-flex items-center gap-1.5 text-xs font-bold ${vis.badgeTextClass}`}
                    >
                      <StatusIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{yoga.statusLabelHi}</span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#645B50]">
                      {yoga.scoreLabelHi}
                    </p>
                  </div>
                </div>

                {/* Classical Interpretation */}
                <p className="text-xs sm:text-sm text-[#1C1814] leading-relaxed">
                  {yoga.classicalInterpretationHi}
                </p>

                {/* Detected Indicators vs Protective Factors */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
                  <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-1.5">
                    <p className="font-semibold text-[#1C1814]">
                      कुंडली में पाए गए ग्रह-संकेत
                    </p>
                    <ul className="space-y-1.5 text-[#645B50]">
                      {yoga.detectedFactorsHi.map((f, i) => (
                        <li key={i} className="flex items-start gap-2 leading-relaxed">
                          <Info
                            className="w-3.5 h-3.5 text-[#8A5A12] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-1.5">
                    <p className="font-semibold text-[#1B6B46]">
                      रक्षा कारक एवं परिहार (Protective Shields)
                    </p>
                    <ul className="space-y-1.5 text-[#1C1814]">
                      {yoga.protectiveFactorsHi.map((p, i) => (
                        <li key={i} className="flex items-start gap-2 leading-relaxed">
                          <ShieldCheck
                            className="w-3.5 h-3.5 text-[#1B6B46] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Caution Windows + Remedies */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs pt-1">
                  <div className="p-3 bg-[#FFFFFF]/80 border border-[#E4DDD1] rounded-md space-y-1.5">
                    <p className="font-semibold text-[#8A5A12]">
                      संवेदनशील दशा / सतर्कता अवधि
                    </p>
                    <ul className="space-y-1 text-[#645B50]">
                      {yoga.cautionWindowsHi.map((w, i) => (
                        <li key={i} className="leading-relaxed">
                          • {w}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 bg-[#FFFFFF]/80 border border-[#E4DDD1] rounded-md space-y-1.5">
                    <p className="font-semibold text-[#1C1814]">
                      व्यावहारिक सावधानी एवं वैदिक उपाय
                    </p>
                    <ul className="space-y-1 text-[#645B50]">
                      {yoga.remediesAndGuidanceHi.map((r, i) => (
                        <li key={i} className="leading-relaxed">
                          • {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Ethical Jyotish Note */}
        <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md flex items-start gap-2.5 text-xs text-[#645B50] leading-relaxed">
          <Info className="w-4 h-4 text-[#B83B1D] shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <strong className="text-[#1C1814]">ज्योतिषीय मर्यादा नोट:</strong>{' '}
            वैदिक ज्योतिष जीवन की प्रवृत्तियों, संभावित मोड़ों और सावधानी के कालों का मार्गदर्शन करता है — यह किसी की मृत्यु-तिथि, चरित्र या वैवाहिक परिणाम का अटल फैसला नहीं सुनाता। सद्कर्म, स्वास्थ्य देखभाल, आपसी सम्मान और विवेकपूर्ण निर्णय सदैव सर्वोपरि रहते हैं।
          </p>
        </div>
      </div>
    </section>
  );
};
