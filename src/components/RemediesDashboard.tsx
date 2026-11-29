import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Flame,
  Home,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { PanchangData } from '../lib/vedicPanchang';
import { useUserProfile } from '../context/UserProfileContext';
import { buildGrahaNakshatraRemedyReport } from '../lib/grahaNakshatraRemedies';
import {
  VIMSHOTTARI_PLANETS,
  buildDashaBhuktiGuidance,
} from '../lib/vimshottariDasha';
import { VedicSectionDeepAnalysis } from './VedicSectionDeepAnalysis';

interface RemediesDashboardProps {
  panchang: PanchangData;
  onOpenDashaSection?: () => void;
}

type RemedySourceType = 'graha' | 'nakshatra' | 'dosh' | 'dasha';
type RemedyPracticeType = 'remedy' | 'mantra' | 'lifestyle';

interface DashboardRemedyItem {
  id: string;
  sourceType: RemedySourceType;
  sourceLabelHi: string;
  conditionContextHi: string;
  practiceType: RemedyPracticeType;
  practiceTypeLabelHi: string;
  priority: 'high' | 'normal';
  titleHi: string;
  detailHi: string;
  mantraText?: string;
  environmentNoteHi?: string;
  precautionNoteHi?: string;
  avoidNoteHi?: string;
  weekdayHi: string;
  weekdayIndices: number[]; // 0 = Sun .. 6 = Sat
  deityHi: string;
}

const WEEKDAY_META = [
  { idx: 0, shortHi: 'रवि', fullHi: 'रविवार' },
  { idx: 1, shortHi: 'सोम', fullHi: 'सोमवार' },
  { idx: 2, shortHi: 'मंगल', fullHi: 'मंगलवार' },
  { idx: 3, shortHi: 'बुध', fullHi: 'बुधवार' },
  { idx: 4, shortHi: 'गुरु', fullHi: 'गुरुवार' },
  { idx: 5, shortHi: 'शुक्र', fullHi: 'शुक्रवार' },
  { idx: 6, shortHi: 'शनि', fullHi: 'शनिवार' },
];

function parseWeekdayIndices(weekdayHi: string): number[] {
  const indices: number[] = [];
  if (weekdayHi.includes('रविवार')) indices.push(0);
  if (weekdayHi.includes('सोमवार')) indices.push(1);
  if (weekdayHi.includes('मंगलवार')) indices.push(2);
  if (weekdayHi.includes('बुधवार')) indices.push(3);
  if (weekdayHi.includes('गुरुवार') || weekdayHi.includes('बृहस्पतिवार')) indices.push(4);
  if (weekdayHi.includes('शुक्रवार')) indices.push(5);
  if (weekdayHi.includes('शनिवार')) indices.push(6);
  // If daily or special lunar day (like Amavasya/Pradosh with no specific weekday), allow all days
  return indices.length > 0 ? indices : [0, 1, 2, 3, 4, 5, 6];
}

function getSourceBadgeClass(sourceType: RemedySourceType): string {
  if (sourceType === 'graha') {
    return 'bg-[#FDF6F4] text-[#B83B1D] border-[#B83B1D]/35';
  }
  if (sourceType === 'nakshatra') {
    return 'bg-[#F2F7F4] text-[#1B6B46] border-[#1B6B46]/35';
  }
  if (sourceType === 'dasha') {
    return 'bg-[#F3EFE7] text-[#1C1814] border-[#1C1814]/35';
  }
  return 'bg-[#FAF5EB] text-[#8A5A12] border-[#8A5A12]/40';
}

function getPracticeBadgeClass(practiceType: RemedyPracticeType): string {
  if (practiceType === 'mantra') {
    return 'bg-[#FAF5EB] text-[#8A5A12] border-[#8A5A12]/35';
  }
  if (practiceType === 'lifestyle') {
    return 'bg-[#F3EFE7] text-[#1C1814] border-[#E4DDD1]';
  }
  return 'bg-[#FAF8F4] text-[#1C1814] border-[#E4DDD1]';
}

export const RemediesDashboard: React.FC<RemediesDashboardProps> = ({
  panchang,
  onOpenDashaSection,
}) => {
  const {
    profile,
    kundali,
    ashtakavargaReport,
    doshReport,
    dasha,
    pinnedDashaBhuktis,
    pendingRemediesFilter,
    setPendingRemediesFilter,
    completedRemedyIds: completedIds,
    toggleCompletedRemedyId,
    resetCompletedRemedyIds,
  } = useUserProfile();

  const [sourceFilter, setSourceFilter] = useState<'all' | RemedySourceType>('all');
  const [practiceFilter, setPracticeFilter] = useState<'all' | RemedyPracticeType>('all');
  const [weekdayFilter, setWeekdayFilter] = useState<number | null>(null);
  const [onlyPending, setOnlyPending] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  // Honor navigation intent when user clicks "उपाय डैशबोर्ड में देखें" from Vimshottari Dasha
  useEffect(() => {
    if (pendingRemediesFilter) {
      setSourceFilter(pendingRemediesFilter);
      setPracticeFilter('all');
      setWeekdayFilter(null);
      setPendingRemediesFilter(null);
    }
  }, [pendingRemediesFilter, setPendingRemediesFilter]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const remedyReport = useMemo(
    () => buildGrahaNakshatraRemedyReport(kundali, ashtakavargaReport, doshReport),
    [kundali, ashtakavargaReport, doshReport]
  );

  // Aggregate all personalized Graha, Nakshatra, Dosh, and Dasha-Bhukti remedies, mantras & lifestyle shifts
  const { allItems, priorityGrahaCount, activeDoshaCount, dashaPairCount } =
    useMemo(() => {
    const items: DashboardRemedyItem[] = [];

    // 1. Priority Grahas (all low-power planets; if none are weak, take the 2 lowest moderate planets for proactive care)
    const targetGrahas =
      remedyReport.lowPowerPlanets.length > 0
        ? remedyReport.lowPowerPlanets
        : [...remedyReport.allPlanets]
            .sort((a, b) => a.powerScore - b.powerScore)
            .slice(0, 2);

    for (const g of targetGrahas) {
      const isWeak = g.tier === 'low';
      const sourceLabelHi = isWeak
        ? `कमज़ोर ग्रह · ${g.planet.nameHi}`
        : `संतुलन ग्रह · ${g.planet.nameHi}`;
      const conditionContextHi = [
        `${g.planet.rashiNameHi} राशि`,
        `${g.planet.house}वाँ भाव`,
        `बल ${g.powerScore}%`,
        g.weaknessReasonsHi[0] ?? g.planet.dignityLabelHi,
      ].join(' · ');
      const weekdayIndices = parseWeekdayIndices(g.guide.weekdayHi);

      // Home Remedies
      g.guide.homeRemediesHi.forEach((remText, idx) => {
        items.push({
          id: `dash-graha-${g.planet.key}-rem-${idx}`,
          sourceType: 'graha',
          sourceLabelHi,
          conditionContextHi,
          practiceType: 'remedy',
          practiceTypeLabelHi: 'घरेलू उपाय',
          priority: isWeak ? 'high' : 'normal',
          titleHi: `${g.planet.nameHi} बल वर्धन घरेलू अभ्यास #${idx + 1}`,
          detailHi: remText,
          weekdayHi: g.guide.weekdayHi,
          weekdayIndices,
          deityHi: g.guide.deityHi,
        });
      });

      // Mantra
      items.push({
        id: `dash-graha-${g.planet.key}-mantra`,
        sourceType: 'graha',
        sourceLabelHi,
        conditionContextHi,
        practiceType: 'mantra',
        practiceTypeLabelHi: 'वैदिक मंत्र',
        priority: isWeak ? 'high' : 'normal',
        titleHi: `${g.planet.nameHi} वैदिक बीज मंत्र (${g.guide.deityHi})`,
        detailHi: `${g.guide.weekdayHi} को शांत मन से २१ या १०८ बार जप करने से ${g.planet.nameHi} की सकारात्मक ऊर्जा संतुलित होती है।`,
        mantraText: g.guide.mantraHi,
        weekdayHi: g.guide.weekdayHi,
        weekdayIndices,
        deityHi: g.guide.deityHi,
      });

      // Lifestyle, Behaviour, Environment & Precautions
      items.push({
        id: `dash-graha-${g.planet.key}-lifestyle`,
        sourceType: 'graha',
        sourceLabelHi,
        conditionContextHi,
        practiceType: 'lifestyle',
        practiceTypeLabelHi: 'व्यवहार, परिवेश व सावधानी',
        priority: isWeak ? 'high' : 'normal',
        titleHi: `${g.planet.nameHi} हेतु दैनिक आचरण, परिवेश व सावधानियाँ`,
        detailHi: `${g.guide.dailyHabitsHi} (स्वभाव संकेत: ${g.guide.weakBehaviourHi[0]})`,
        environmentNoteHi: g.envAndPrecautions.weakEnvironmentHi[0],
        precautionNoteHi: g.activePrecautionsHi.slice(0, 2).join(' · '),
        avoidNoteHi: g.guide.avoidHi,
        weekdayHi: 'दैनिक',
        weekdayIndices: [0, 1, 2, 3, 4, 5, 6],
        deityHi: g.guide.deityHi,
      });
    }

    // 1b. Strong / Powerful Planets — Positive Channeling, Environment & Balance Precautions
    const includedGrahaKeys = new Set(targetGrahas.map((g) => g.planet.key));
    for (const sg of remedyReport.strongPlanets) {
      if (includedGrahaKeys.has(sg.planet.key)) continue;
      const strongContextHi = [
        `${sg.planet.rashiNameHi} राशि`,
        `${sg.planet.house}वाँ भाव`,
        `प्रबल बल ${sg.powerScore}%`,
        sg.planet.dignityLabelHi,
      ].join(' · ');

      items.push({
        id: `dash-strong-graha-${sg.planet.key}-balance`,
        sourceType: 'graha',
        sourceLabelHi: `प्रबल ग्रह · ${sg.planet.nameHi}`,
        conditionContextHi: strongContextHi,
        practiceType: 'lifestyle',
        practiceTypeLabelHi: 'प्रबल ग्रह संतुलन व सावधानी',
        priority: 'normal',
        titleHi: `प्रबल ${sg.planet.nameHi} का सकारात्मक उपयोग, परिवेश व सावधानी`,
        detailHi: `स्वभाव बल: ${sg.guide.strongBehaviourHi[0]} ${sg.guide.dailyHabitsHi}`,
        environmentNoteHi: sg.envAndPrecautions.strongEnvironmentHi[0],
        precautionNoteHi: sg.activePrecautionsHi.slice(0, 2).join(' · '),
        avoidNoteHi: sg.guide.avoidHi,
        weekdayHi: sg.guide.weekdayHi,
        weekdayIndices: parseWeekdayIndices(sg.guide.weekdayHi),
        deityHi: sg.guide.deityHi,
      });
    }

    // 2. Janma Nakshatra Remedies, Mantra & Lifestyle
    const nak = remedyReport.janmaNakshatra;
    const nakSourceLabel = nak.isGandmool
      ? `जन्म नक्षत्र (गण्डमूल) · ${nak.nameHi}`
      : `जन्म नक्षत्र · ${nak.nameHi}`;
    const nakContext = `चरण ${remedyReport.janmaNakshatraPada} · स्वामी ${nak.lordHi} · नक्षत्र वृक्ष: ${nak.treeHi}`;

    nak.homeRemediesHi.forEach((remText, idx) => {
      items.push({
        id: `dash-nak-${nak.index}-rem-${idx}`,
        sourceType: 'nakshatra',
        sourceLabelHi: nakSourceLabel,
        conditionContextHi: nakContext,
        practiceType: 'remedy',
        practiceTypeLabelHi: 'घरेलू उपाय',
        priority: nak.isGandmool ? 'high' : 'normal',
        titleHi: `${nak.nameHi} नक्षत्र शांति एवं प्रकृति जुड़ाव #${idx + 1}`,
        detailHi: remText,
        weekdayHi: 'दैनिक / नक्षत्र दिवस',
        weekdayIndices: [0, 1, 2, 3, 4, 5, 6],
        deityHi: nak.deityHi,
      });
    });

    items.push({
      id: `dash-nak-${nak.index}-mantra`,
      sourceType: 'nakshatra',
      sourceLabelHi: nakSourceLabel,
      conditionContextHi: nakContext,
      practiceType: 'mantra',
      practiceTypeLabelHi: 'वैदिक मंत्र',
      priority: nak.isGandmool ? 'high' : 'normal',
      titleHi: `${nak.nameHi} नक्षत्र अधिष्ठाता देवता मंत्र`,
      detailHi: `अधिष्ठाता देवता ${nak.deityHi} का प्रातः ११ या २१ बार स्मरण मानसिक स्थिरता व नक्षत्र बल प्रदान करता है।`,
      mantraText: nak.mantraHi,
      weekdayHi: 'दैनिक प्रातः',
      weekdayIndices: [0, 1, 2, 3, 4, 5, 6],
      deityHi: nak.deityHi,
    });

    items.push({
      id: `dash-nak-${nak.index}-lifestyle`,
      sourceType: 'nakshatra',
      sourceLabelHi: nakSourceLabel,
      conditionContextHi: nakContext,
      practiceType: 'lifestyle',
      practiceTypeLabelHi: 'व्यवहार, परिवेश व सावधानी',
      priority: nak.isGandmool ? 'high' : 'normal',
      titleHi: `${nak.nameHi} नक्षत्र स्वभाव, परिवेश व सावधानी सूत्र`,
      detailHi: `${nak.dailyFocusHi} (संतुलित शक्ति: ${nak.balancedBehaviourHi})`,
      environmentNoteHi: `${remedyReport.janmaNakshatraEnv.balancedEnvironmentHi} (असंतुलन होने पर: ${remedyReport.janmaNakshatraEnv.imbalancedEnvironmentHi})`,
      precautionNoteHi: remedyReport.janmaNakshatraEnv.precautionsHi.slice(0, 2).join(' · '),
      avoidNoteHi: nak.imbalancedBehaviourHi,
      weekdayHi: 'दैनिक',
      weekdayIndices: [0, 1, 2, 3, 4, 5, 6],
      deityHi: nak.deityHi,
    });

    // 3. Active Kundali Doshas
    const activeDoshas = remedyReport.doshaGuides.filter((d) => d.dosh.present);
    for (const { dosh, guide, envAndPrecautions } of activeDoshas) {
      const sourceLabelHi = `सक्रिय दोष · ${guide.nameHi}`;
      const conditionContextHi = `${dosh.severityLabelHi} · ${dosh.triggerDetailHi}`;
      const weekdayIndices = parseWeekdayIndices(guide.weekdayHi);

      guide.homeRemediesHi.forEach((remText, idx) => {
        items.push({
          id: `dash-dosh-${dosh.id}-rem-${idx}`,
          sourceType: 'dosh',
          sourceLabelHi,
          conditionContextHi,
          practiceType: 'remedy',
          practiceTypeLabelHi: 'घरेलू उपाय',
          priority: 'high',
          titleHi: `${guide.nameHi} शांति घरेलू उपाय #${idx + 1}`,
          detailHi: remText,
          weekdayHi: guide.weekdayHi,
          weekdayIndices,
          deityHi: 'इष्ट देव / वैदिक शांति',
        });
      });

      items.push({
        id: `dash-dosh-${dosh.id}-mantra`,
        sourceType: 'dosh',
        sourceLabelHi,
        conditionContextHi,
        practiceType: 'mantra',
        practiceTypeLabelHi: 'वैदिक मंत्र',
        priority: 'high',
        titleHi: `${guide.nameHi} शांति मंत्र`,
        detailHi: `${guide.weekdayHi} को नियमित शांति मंत्र जप से दोष जनित बाधाएँ सौम्य होती हैं।`,
        mantraText: guide.mantraHi,
        weekdayHi: guide.weekdayHi,
        weekdayIndices,
        deityHi: 'इष्ट देव',
      });

      items.push({
        id: `dash-dosh-${dosh.id}-lifestyle`,
        sourceType: 'dosh',
        sourceLabelHi,
        conditionContextHi,
        practiceType: 'lifestyle',
        practiceTypeLabelHi: 'व्यवहार, परिवेश व सावधानी',
        priority: 'high',
        titleHi: `${guide.nameHi} हेतु व्यवहार, परिवेश व विशेष सावधानी`,
        detailHi: guide.balancedShiftHi,
        environmentNoteHi: envAndPrecautions.environmentEffectHi,
        precautionNoteHi: envAndPrecautions.precautionsHi.slice(0, 2).join(' · '),
        avoidNoteHi: guide.behaviourDifferenceHi,
        weekdayHi: 'दैनिक',
        weekdayIndices: [0, 1, 2, 3, 4, 5, 6],
        deityHi: 'सात्त्विक आचरण',
      });
    }

    // 4. Active & Pinned Vimshottari Dasha–Bhukti Cycles (Synced directly with VimshottariDashaSection)
    const dashaPairsToInclude: {
      maha: (typeof VIMSHOTTARI_PLANETS)[number];
      antar: (typeof VIMSHOTTARI_PLANETS)[number];
      isActiveCycle: boolean;
      windowLabelHi: string;
    }[] = [
      {
        maha: dasha.activeMahadasha.planet,
        antar: dasha.activeAntardasha.planet,
        isActiveCycle: true,
        windowLabelHi: `${dasha.activeAntardasha.startStrHi} — ${dasha.activeAntardasha.endStrHi}`,
      },
    ];

    for (const pinned of pinnedDashaBhuktis) {
      if (
        pinned.mahaKey === dasha.activeMahadasha.planet.key &&
        pinned.antarKey === dasha.activeAntardasha.planet.key
      ) {
        continue;
      }
      const mahaMeta = VIMSHOTTARI_PLANETS.find((p) => p.key === pinned.mahaKey);
      const antarMeta = VIMSHOTTARI_PLANETS.find((p) => p.key === pinned.antarKey);
      if (!mahaMeta || !antarMeta) continue;
      const matchedMaha = dasha.mahadashas.find((m) => m.planet.key === pinned.mahaKey);
      const matchedAntar = matchedMaha?.antardashas.find(
        (a) => a.planet.key === pinned.antarKey
      );
      dashaPairsToInclude.push({
        maha: mahaMeta,
        antar: antarMeta,
        isActiveCycle: false,
        windowLabelHi: matchedAntar
          ? `${matchedAntar.startStrHi} — ${matchedAntar.endStrHi}`
          : 'चयनित दशा–भुक्ति चक्र',
      });
    }

    for (const pair of dashaPairsToInclude) {
      const guidance = buildDashaBhuktiGuidance(pair.maha, pair.antar);
      const sourceLabelHi = pair.isActiveCycle
        ? `सक्रिय दशा–भुक्ति · ${pair.maha.nameHi}–${pair.antar.nameHi}`
        : `सहेजी गई दशा–भुक्ति · ${pair.maha.nameHi}–${pair.antar.nameHi}`;
      const conditionContextHi = `${guidance.harmonyLabelHi} · अवधि: ${pair.windowLabelHi}`;
      const weekdayIndices = parseWeekdayIndices(guidance.weekdayHi);

      // Dasha-Bhukti Home Remedy
      items.push({
        id: `dash-dasha-${guidance.pairId}-rem`,
        sourceType: 'dasha',
        sourceLabelHi,
        conditionContextHi,
        practiceType: 'remedy',
        practiceTypeLabelHi: 'घरेलू उपाय',
        priority: pair.isActiveCycle ? 'high' : 'normal',
        titleHi: `${pair.maha.nameHi}–${pair.antar.nameHi} दशा–भुक्ति संतुलन घरेलू उपाय`,
        detailHi: guidance.homeRemedyHi,
        precautionNoteHi: guidance.precautionNoteHi,
        weekdayHi: guidance.weekdayHi,
        weekdayIndices,
        deityHi: guidance.deityHi,
      });

      // Dasha-Bhukti Mantra
      items.push({
        id: `dash-dasha-${guidance.pairId}-mantra`,
        sourceType: 'dasha',
        sourceLabelHi,
        conditionContextHi,
        practiceType: 'mantra',
        practiceTypeLabelHi: 'वैदिक मंत्र',
        priority: pair.isActiveCycle ? 'high' : 'normal',
        titleHi: `${pair.antar.nameHi} भुक्ति शांति मंत्र (${guidance.deityHi})`,
        detailHi: `${pair.maha.nameHi} महादशा में ${pair.antar.nameHi} भुक्ति के दौरान ${guidance.weekdayHi} को शांत मन से २१ या १०८ बार जप करें।`,
        mantraText: guidance.mantraHi,
        weekdayHi: guidance.weekdayHi,
        weekdayIndices,
        deityHi: guidance.deityHi,
      });

      // Dasha-Bhukti Behavioral Impact, Emotional Balance & Lifestyle Suggestions
      items.push({
        id: `dash-dasha-${guidance.pairId}-lifestyle`,
        sourceType: 'dasha',
        sourceLabelHi,
        conditionContextHi,
        practiceType: 'lifestyle',
        practiceTypeLabelHi: 'दशा व्यवहार व जीवनशैली',
        priority: pair.isActiveCycle ? 'high' : 'normal',
        titleHi: `${pair.maha.nameHi}–${pair.antar.nameHi} दशा व्यवहार, भावना व कार्य-संतुलन नियम`,
        detailHi: guidance.lifestyleSuggestionsHi.join(' '),
        environmentNoteHi: `भावनात्मक संतुलन: ${guidance.emotionalGroundingHi} · व्यावसायिक दिशा: ${guidance.professionalFocusHi}`,
        precautionNoteHi: guidance.precautionNoteHi,
        avoidNoteHi: guidance.behaviourWatchoutsHi[0],
        weekdayHi: 'दैनिक',
        weekdayIndices: [0, 1, 2, 3, 4, 5, 6],
        deityHi: guidance.deityHi,
      });
    }

    const uniqueGrahaCount = new Set([
      ...targetGrahas.map((g) => g.planet.key),
      ...remedyReport.strongPlanets.map((g) => g.planet.key),
    ]).size;

    return {
      allItems: items,
      priorityGrahaCount: uniqueGrahaCount,
      activeDoshaCount: activeDoshas.length,
      dashaPairCount: dashaPairsToInclude.length,
    };
  }, [remedyReport, dasha, pinnedDashaBhuktis]);

  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);

  const completedCount = useMemo(
    () => allItems.filter((item) => completedSet.has(item.id)).length,
    [allItems, completedSet]
  );

  const completionPct =
    allItems.length > 0 ? Math.round((completedCount / allItems.length) * 100) : 0;

  const mantraCount = useMemo(
    () => allItems.filter((i) => i.practiceType === 'mantra').length,
    [allItems]
  );

  const todayWeekdayIdx = panchang.weekdayIndex;

  // Items specifically tied to today's weekday (not just generic daily ones)
  const todaySpecificItems = useMemo(
    () =>
      allItems.filter(
        (item) =>
          item.weekdayIndices.length < 7 &&
          item.weekdayIndices.includes(todayWeekdayIdx)
      ),
    [allItems, todayWeekdayIdx]
  );

  const weekdayCounts = useMemo(() => {
    const counts = new Array(7).fill(0);
    for (const item of allItems) {
      if (item.weekdayIndices.length < 7) {
        for (const dayIdx of item.weekdayIndices) {
          counts[dayIdx] += 1;
        }
      }
    }
    return counts;
  }, [allItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter((item) => {
      if (sourceFilter !== 'all' && item.sourceType !== sourceFilter) return false;
      if (practiceFilter !== 'all' && item.practiceType !== practiceFilter) {
        return false;
      }
      if (weekdayFilter !== null && !item.weekdayIndices.includes(weekdayFilter)) {
        return false;
      }
      if (onlyPending && completedSet.has(item.id)) return false;

      if (q) {
        const hay = [
          item.sourceLabelHi,
          item.conditionContextHi,
          item.practiceTypeLabelHi,
          item.titleHi,
          item.detailHi,
          item.mantraText ?? '',
          item.environmentNoteHi ?? '',
          item.precautionNoteHi ?? '',
          item.avoidNoteHi ?? '',
          item.weekdayHi,
          item.deityHi,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    allItems,
    sourceFilter,
    practiceFilter,
    weekdayFilter,
    onlyPending,
    completedSet,
    searchQuery,
  ]);

  const toggleCompleted = (id: string) => {
    toggleCompletedRemedyId(id);
  };

  const handleCopyText = async (id: string, text: string) => {
    let ok = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopiedId(id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 2200);
    }
  };

  const handleCopyFullPlan = () => {
    const owner = !profile.isDefault && profile.name.trim()
      ? profile.name.trim()
      : `${kundali.avakahada.janmaRashiHi} राशि जातक`;
    const lines = [
      `सूर्य पंचांग — व्यक्तिगत उपाय डैशबोर्ड (${owner})`,
      `जन्म राशि: ${kundali.avakahada.janmaRashiHi} · जन्म नक्षत्र: ${remedyReport.janmaNakshatra.nameHi} (चरण ${remedyReport.janmaNakshatraPada})`,
      `कुल उपाय: ${allItems.length} · पूर्ण: ${completedCount} (${completionPct}%)`,
      '',
    ];

    const groups: { key: RemedyPracticeType; label: string }[] = [
      { key: 'remedy', label: '१. सरल घरेलू उपाय (Home Remedies)' },
      { key: 'mantra', label: '२. व्यक्तिगत वैदिक मंत्र (Mantras)' },
      { key: 'lifestyle', label: '३. जीवनशैली व व्यवहार संतुलन (Lifestyle & Behaviour)' },
    ];

    for (const grp of groups) {
      const grpItems = allItems.filter((i) => i.practiceType === grp.key);
      if (grpItems.length === 0) continue;
      lines.push(grp.label);
      for (const item of grpItems) {
        const mark = completedSet.has(item.id) ? '[✓]' : '[ ]';
        lines.push(
          `${mark} (${item.sourceLabelHi} · ${item.weekdayHi}) ${item.mantraText ? `${item.mantraText} — ` : ''}${item.detailHi}`
        );
        if (item.environmentNoteHi) {
          lines.push(`   परिवेश प्रभाव: ${item.environmentNoteHi}`);
        }
        if (item.precautionNoteHi) {
          lines.push(`   विशेष सावधानी: ${item.precautionNoteHi}`);
        }
      }
      lines.push('');
    }

    void handleCopyText('full-plan', lines.join('\n'));
  };

  const hasActiveFilters =
    sourceFilter !== 'all' ||
    practiceFilter !== 'all' ||
    weekdayFilter !== null ||
    onlyPending ||
    searchQuery.trim().length > 0;

  const clearFilters = () => {
    setSourceFilter('all');
    setPracticeFilter('all');
    setWeekdayFilter(null);
    setOnlyPending(false);
    setSearchQuery('');
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="remedies-dashboard"
      aria-labelledby="remedies-dashboard-heading"
      className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden scroll-mt-24"
    >
      {/* Top Archival Dashboard Header */}
      <div className="px-5 py-5 sm:px-6 bg-[#FAF8F4] border-b border-[#E4DDD1] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#B83B1D]">
              व्यक्तिगत उपाय डैशबोर्ड (Remedies Dashboard) · एकीकृत साधना केंद्र
            </p>
            <h2
              id="remedies-dashboard-heading"
              className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
            >
              ग्रह, नक्षत्र एवं दोष — संपूर्ण उपाय, मंत्र व जीवनशैली योजना
            </h2>
            <p className="mt-1.5 text-sm text-[#645B50] max-w-3xl leading-relaxed">
              आपकी कुंडली में चिन्हित{' '}
              <strong className="text-[#1C1814] font-medium">
                {remedyReport.lowPowerPlanets.length > 0
                  ? `${remedyReport.lowPowerPlanets.length} कमज़ोर ग्रह`
                  : `${priorityGrahaCount} प्रमुख संतुलन ग्रह`}
              </strong>
              ,{' '}
              <strong className="text-[#1C1814] font-medium">
                {remedyReport.janmaNakshatra.nameHi} जन्म नक्षत्र
              </strong>{' '}
              और{' '}
              <strong className="text-[#1C1814] font-medium">
                {activeDoshaCount > 0 ? `${activeDoshaCount} सक्रिय दोष` : 'दोष-मुक्त स्थिति'}
              </strong>{' '}
              तथा सक्रिय{' '}
              <strong className="text-[#1C1814] font-medium">
                {dasha.activeMahadasha.planet.nameHi}–{dasha.activeAntardasha.planet.nameHi} दशा–भुक्ति
              </strong>{' '}
              के सभी घरेलू उपाय, बीज मंत्र और दैनिक व्यवहार अभ्यास एक ही स्थान पर।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyFullPlan}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#1C1814] text-[#FAF8F4] rounded-md hover:bg-[#332C26] transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedId === 'full-plan' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#8BE0B2]" aria-hidden="true" />
                  <span>संपूर्ण योजना कॉपी हुई</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>संपूर्ण उपाय योजना कॉपी करें</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 4 Archival KPI Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">कुल व्यक्तिगत अभ्यास</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#1C1814] mt-0.5">
              {allItems.length}
            </p>
            <p className="text-[11px] text-[#645B50] mt-0.5">
              उपाय · मंत्र · जीवनशैली
            </p>
          </div>

          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <div className="flex items-center justify-between text-[11px] text-[#645B50]">
              <span>अभ्यास प्रगति</span>
              <span className="font-mono tabular-nums font-semibold text-[#1B6B46]">
                {completionPct}%
              </span>
            </div>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#1B6B46] mt-0.5">
              {completedCount}
              <span className="text-sm font-normal text-[#645B50]">/{allItems.length}</span>
            </p>
            <div className="mt-1.5 h-1.5 w-full bg-[#E4DDD1] rounded-xs overflow-hidden">
              <div
                className="h-full bg-[#1B6B46] transition-all"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>

          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">व्यक्तिगत वैदिक मंत्र</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#B83B1D] mt-0.5">
              {mantraCount}
            </p>
            <p className="text-[11px] text-[#645B50] mt-0.5">
              ग्रह, नक्षत्र व दोष शांति हेतु
            </p>
          </div>

          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">आज ({panchang.weekdayHi}) विशेष</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#8A5A12] mt-0.5">
              {todaySpecificItems.length}
            </p>
            <p className="text-[11px] text-[#645B50] mt-0.5">
              {todaySpecificItems.length > 0
                ? `${panchang.weekdayHi} हेतु प्राथमिकता उपाय`
                : 'सभी दैनिक अभ्यास सक्रिय'}
            </p>
          </div>
        </div>

        {/* Today's Weekday Spotlight (when today matches specific Graha/Dosha remedies) */}
        {todaySpecificItems.length > 0 && (
          <div className="p-3.5 bg-[#FAF5EB] border border-[#8A5A12]/35 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 text-xs">
              <p className="font-semibold text-[#8A5A12] inline-flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  आज {panchang.weekdayHi} के लिए {todaySpecificItems.length} विशेष उपाय व मंत्र निर्धारित हैं
                </span>
              </p>
              <p className="text-[#1C1814]">
                प्रमुख स्रोत:{' '}
                {Array.from(
                  new Set(todaySpecificItems.map((i) => i.sourceLabelHi))
                ).join(' · ')}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setWeekdayFilter((prev) =>
                  prev === todayWeekdayIdx ? null : todayWeekdayIdx
                )
              }
              className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                weekdayFilter === todayWeekdayIdx
                  ? 'bg-[#8A5A12] text-[#FAF8F4] border-[#8A5A12]'
                  : 'bg-[#FFFFFF] text-[#1C1814] border-[#8A5A12]/40 hover:border-[#8A5A12]'
              }`}
            >
              {weekdayFilter === todayWeekdayIdx
                ? 'सभी दिन दिखाएँ'
                : `आज (${panchang.weekdayHi}) के उपाय छांटें`}
            </button>
          </div>
        )}
      </div>

      {/* Main Dashboard Controls & Weekly Rhythm */}
      <div className="p-5 sm:p-6 space-y-5">
        {/* 7-Day Weekly Remedy Rhythm Strip */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <p className="font-medium text-[#1C1814]">
              साप्ताहिक उपाय सारणी (किसी वार पर क्लिक कर उस दिन के उपाय देखें)
            </p>
            {weekdayFilter !== null && (
              <button
                type="button"
                onClick={() => setWeekdayFilter(null)}
                className="text-[#B83B1D] hover:underline underline-offset-4 cursor-pointer"
              >
                वार फ़िल्टर हटाएँ
              </button>
            )}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {WEEKDAY_META.map((day) => {
              const isTodayDay = day.idx === todayWeekdayIdx;
              const isSelected = weekdayFilter === day.idx;
              const count = weekdayCounts[day.idx] ?? 0;
              return (
                <button
                  key={day.idx}
                  type="button"
                  onClick={() =>
                    setWeekdayFilter((prev) => (prev === day.idx ? null : day.idx))
                  }
                  className={`px-2 py-2 border rounded-md text-center transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#B83B1D] text-[#FAF8F4] border-[#B83B1D]'
                      : isTodayDay
                      ? 'bg-[#FAF5EB] text-[#1C1814] border-[#8A5A12]/50 hover:border-[#B83B1D]'
                      : 'bg-[#FAF8F4] text-[#1C1814] border-[#E4DDD1] hover:border-[#1C1814]'
                  }`}
                >
                  <p className="text-xs font-semibold">{day.shortHi}</p>
                  <p
                    className={`text-[10px] font-mono tabular-nums mt-0.5 ${
                      isSelected ? 'text-[#FAF8F4]/90' : 'text-[#645B50]'
                    }`}
                  >
                    {count > 0 ? `${count} विशेष` : 'दैनिक'}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Multi-Dimension Filter Bar */}
        <div className="space-y-3 pt-3 border-t border-[#E4DDD1]">
          <div className="flex flex-col md:flex-row gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#645B50] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="उपाय, मंत्र या ग्रह खोजें"
                placeholder="उपाय, मंत्र, ग्रह, नक्षत्र या वार खोजें..."
                className="w-full pl-9 pr-9 py-2 min-h-[38px] text-xs bg-[#FAF8F4] border border-[#E4DDD1] rounded-md text-[#1C1814] placeholder:text-[#645B50] focus:outline-none focus:border-[#B83B1D] focus:bg-[#FFFFFF]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="खोज स्पष्ट करें"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#645B50] hover:text-[#1C1814] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Pending Only & Clear */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setOnlyPending((prev) => !prev)}
                className={`px-3 py-2 min-h-[38px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                  onlyPending
                    ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                    : 'bg-[#FAF8F4] text-[#645B50] border-[#E4DDD1] hover:text-[#1C1814]'
                }`}
              >
                केवल शेष ({allItems.length - completedCount})
              </button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 px-3 py-2 min-h-[38px] text-xs font-medium text-[#B83B1D] bg-[#FFFFFF] border border-[#E4DDD1] rounded-md hover:border-[#B83B1D] cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>रीसेट</span>
                </button>
              )}
            </div>
          </div>

          {/* Source & Practice Type Segmented Buttons */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#645B50] mr-1">
                स्रोत:
              </span>
              {(
                [
                  { id: 'all', label: 'सभी स्रोत' },
                  { id: 'dasha', label: `दशा–भुक्ति (${dashaPairCount})` },
                  { id: 'graha', label: `ग्रह (${priorityGrahaCount})` },
                  { id: 'nakshatra', label: `नक्षत्र (${remedyReport.janmaNakshatra.nameHi})` },
                  { id: 'dosh', label: `दोष (${activeDoshaCount})` },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setSourceFilter(btn.id)}
                  className={`px-2.5 py-1.5 min-h-[32px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                    sourceFilter === btn.id
                      ? 'bg-[#B83B1D] text-[#FAF8F4] border-[#B83B1D]'
                      : 'bg-[#FAF8F4] text-[#645B50] border-[#E4DDD1] hover:text-[#1C1814]'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#645B50] mr-1">
                प्रकार:
              </span>
              {(
                [
                  { id: 'all', label: 'सभी प्रकार', icon: null },
                  { id: 'remedy', label: 'घरेलू उपाय', icon: <Home className="w-3 h-3" aria-hidden="true" /> },
                  { id: 'mantra', label: 'वैदिक मंत्र', icon: <Flame className="w-3 h-3" aria-hidden="true" /> },
                  { id: 'lifestyle', label: 'जीवनशैली व व्यवहार', icon: <Compass className="w-3 h-3" aria-hidden="true" /> },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setPracticeFilter(btn.id)}
                  className={`px-2.5 py-1.5 min-h-[32px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                    practiceFilter === btn.id
                      ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                      : 'bg-[#FAF8F4] text-[#645B50] border-[#E4DDD1] hover:text-[#1C1814]'
                  }`}
                >
                  {btn.icon}
                  <span>{btn.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Centralized Actionable Remedies List */}
        {filteredItems.length === 0 ? (
          <div className="p-8 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md text-center space-y-2.5">
            <p className="text-sm font-medium text-[#1C1814]">
              चयनित फ़िल्टर के अनुसार कोई उपाय शेष नहीं है।
            </p>
            <p className="text-xs text-[#645B50]">
              {onlyPending && completedCount === allItems.length
                ? 'बधाई! आपने अपने सभी व्यक्तिगत उपाय व अभ्यास पूर्ण चिन्हित कर लिए हैं।'
                : 'अन्य स्रोत या अभ्यास प्रकार देखने के लिए फ़िल्टर स्पष्ट करें।'}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-1 px-4 py-2 text-xs font-medium bg-[#1C1814] text-[#FAF8F4] rounded-md hover:bg-[#332C26] transition-colors cursor-pointer"
            >
              सभी उपाय दिखाएँ
            </button>
          </div>
        ) : (
          <div className="border border-[#E4DDD1] rounded-md divide-y divide-[#E4DDD1] max-h-[560px] overflow-y-auto">
            {filteredItems.map((item) => {
              const isDone = completedSet.has(item.id);
              const isCopied = copiedId === item.id;
              return (
                <div
                  key={item.id}
                  className={`p-4 transition-colors ${
                    isDone ? 'bg-[#FAF8F4]/70' : 'bg-[#FFFFFF] hover:bg-[#FAF8F4]/60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={() => toggleCompleted(item.id)}
                      aria-label={`${item.titleHi} पूर्ण चिन्हित करें`}
                      className="mt-1 w-4 h-4 accent-[#1B6B46] shrink-0 cursor-pointer"
                    />

                    <div className="flex-1 min-w-0 space-y-2">
                      {/* Top Meta Tags Row */}
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span
                          className={`px-2 py-0.5 font-semibold border rounded-sm ${getSourceBadgeClass(
                            item.sourceType
                          )}`}
                        >
                          {item.sourceLabelHi}
                        </span>
                        <span
                          className={`px-2 py-0.5 font-medium border rounded-sm ${getPracticeBadgeClass(
                            item.practiceType
                          )}`}
                        >
                          {item.practiceTypeLabelHi}
                        </span>
                        {item.priority === 'high' && (
                          <span className="px-1.5 py-0.5 font-semibold text-[#9F2B2B] bg-[#FDF6F4] border border-[#9F2B2B]/30 rounded-sm">
                            प्राथमिकता
                          </span>
                        )}
                        <span className="text-[#645B50] font-medium">
                          · {item.weekdayHi}
                        </span>
                      </div>

                      {/* Title & Detail */}
                      <div>
                        <h3
                          className={`text-sm font-semibold ${
                            isDone ? 'line-through text-[#645B50]' : 'text-[#1C1814]'
                          }`}
                        >
                          {item.titleHi}
                        </h3>
                        <p
                          className={`text-xs mt-1 leading-relaxed ${
                            isDone ? 'text-[#645B50]/80' : 'text-[#1C1814]'
                          }`}
                        >
                          {item.detailHi}
                        </p>
                      </div>

                      {/* Mantra Highlight Box */}
                      {item.mantraText && (
                        <div className="p-2.5 bg-[#FAF5EB] border border-[#8A5A12]/30 rounded-sm flex flex-wrap items-center justify-between gap-2">
                          <span className="font-display text-sm font-semibold text-[#B83B1D]">
                            {item.mantraText}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopyText(item.id, item.mantraText!)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-[#FFFFFF] text-[#1C1814] border border-[#E4DDD1] rounded-sm hover:border-[#B83B1D] cursor-pointer"
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3 h-3 text-[#1B6B46]" aria-hidden="true" />
                                <span className="text-[#1B6B46]">कॉपी हुआ</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" aria-hidden="true" />
                                <span>मंत्र कॉपी</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}

                      {/* Environment Effect Note */}
                      {item.environmentNoteHi && (
                        <p className="text-[11px] text-[#1C1814] bg-[#F3EFE7] border border-[#E4DDD1] rounded-sm px-2.5 py-1.5 leading-relaxed">
                          <strong className="font-semibold text-[#1B6B46]">
                            परिवेश व वातावरण प्रभाव:
                          </strong>{' '}
                          {item.environmentNoteHi}
                        </p>
                      )}

                      {/* Tailored Precautions Note */}
                      {item.precautionNoteHi && (
                        <p className="text-[11px] text-[#1C1814] bg-[#FAF5EB] border border-[#8A5A12]/30 rounded-sm px-2.5 py-1.5 leading-relaxed">
                          <strong className="font-semibold text-[#8A5A12]">
                            विशेष सावधानी:
                          </strong>{' '}
                          {item.precautionNoteHi}
                        </p>
                      )}

                      {/* Avoid / Imbalance Note for Lifestyle Items */}
                      {item.avoidNoteHi && (
                        <p className="text-[11px] text-[#9F2B2B] bg-[#FDF6F4] border border-[#9F2B2B]/20 rounded-sm px-2.5 py-1.5 leading-relaxed">
                          <strong className="font-semibold">ध्यान दें / बचें:</strong>{' '}
                          {item.avoidNoteHi}
                        </p>
                      )}

                      {/* Condition Basis Footer */}
                      <p className="text-[11px] text-[#645B50]">
                        कुंडली आधार: {item.conditionContextHi}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="px-5 sm:px-6 pb-6">
        <VedicSectionDeepAnalysis
          sectionId="remedies-dashboard"
          variant="embedded"
        />
      </div>

      {/* Dashboard Footer with Quick Navigation Links */}
      <div className="px-5 py-3.5 bg-[#FAF8F4] border-t border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#645B50]">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#1B6B46] shrink-0" aria-hidden="true" />
          <span>
            प्रदर्शित: <strong className="text-[#1C1814] font-mono tabular-nums">{filteredItems.length}</strong> /{' '}
            <span className="font-mono tabular-nums">{allItems.length}</span> उपाय · पूर्ण अभ्यास स्थानीय रूप से सहेजे जाते हैं।
          </span>
        </span>

        <div className="flex flex-wrap items-center gap-3">
          {completedCount > 0 && (
            <button
              type="button"
              onClick={resetCompletedRemedyIds}
              className="text-[#9F2B2B] hover:underline underline-offset-4 cursor-pointer"
            >
              प्रगति रीसेट करें
            </button>
          )}
          {onOpenDashaSection && (
            <button
              type="button"
              onClick={onOpenDashaSection}
              className="inline-flex items-center gap-1 text-[#1B6B46] font-medium hover:underline underline-offset-4 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>विंशोत्तरी दशा–भुक्ति चक्र देखें</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => scrollToSection('graha-nakshatra-remedies')}
            className="inline-flex items-center gap-1 text-[#B83B1D] font-medium hover:underline underline-offset-4 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>ग्रह व्यवहार अंतर देखें</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('kundali-dosh')}
            className="inline-flex items-center gap-1 text-[#1C1814] font-medium hover:underline underline-offset-4 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#8A5A12]" aria-hidden="true" />
            <span>दोष परीक्षण देखें</span>
          </button>
        </div>
      </div>
    </section>
  );
};
