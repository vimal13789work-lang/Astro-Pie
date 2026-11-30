import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  CalendarRange,
  Compass,
  Home,
  Milestone,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { CityLocation } from '../data/indianCities';
import { AshtakootaMilanReport, MilanPersonInput } from '../lib/ashtakootaMilan';
import {
  KundaliData,
  PlanetKey,
  RASHI_NAMES_HI,
  calculateVedicKundali,
} from '../lib/vedicKundali';
import {
  VimshottariResult,
  calculateVimshottariDasha,
} from '../lib/vimshottariDasha';

interface CoupleLifeTurningPointsSectionProps {
  report: AshtakootaMilanReport;
  person1Input: MilanPersonInput;
  person2Input: MilanPersonInput;
  referenceCity: CityLocation;
  referenceDate: Date;
}

type TurningCategory =
  | 'career'
  | 'relocation'
  | 'family'
  | 'wealth'
  | 'transformation';

interface PartnerYearSnapshot {
  mahaPlanetHi: string;
  mahaKey: PlanetKey;
  antarPlanetHi: string;
  antarKey: PlanetKey;
  isMahaTransition: boolean;
  isAntarTransition: boolean;
  jupiterHouse: number;
  saturnHouse: number;
  rahuHouse: number;
}

interface JointTurningPointYear {
  year: number;
  isCurrentYear: boolean;
  convergenceScore: number; // 0..100
  intensity: 'peak' | 'high' | 'moderate';
  category: TurningCategory;
  categoryLabelHi: string;
  categoryEn: string;
  headlineHi: string;
  summaryHi: string;
  preparationTipHi: string;
  jupiterRashiHi: string;
  saturnRashiHi: string;
  rahuRashiHi: string;
  p1: PartnerYearSnapshot;
  p2: PartnerYearSnapshot;
  conjunctionTriggersHi: string[];
}

const CATEGORY_META: Record<
  TurningCategory,
  {
    labelHi: string;
    en: string;
    colorHex: string;
    bgTint: string;
    borderTint: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  career: {
    labelHi: 'करियर एवं पदोन्नति मोड़',
    en: 'Career Shift',
    colorHex: '#B83B1D',
    bgTint: '#FCF1ED',
    borderTint: '#E9C4B9',
    icon: Briefcase,
  },
  relocation: {
    labelHi: 'स्थानांतरण / गृह-परिवर्तन',
    en: 'Relocation & Home',
    colorHex: '#2B4C7E',
    bgTint: '#EEF3F9',
    borderTint: '#C2D1E5',
    icon: Home,
  },
  family: {
    labelHi: 'पारिवारिक मील का पत्थर',
    en: 'Family Milestone',
    colorHex: '#1B6B46',
    bgTint: '#EDF6F1',
    borderTint: '#BBDAC9',
    icon: Users,
  },
  wealth: {
    labelHi: 'संपत्ति एवं समृद्धि विस्तार',
    en: 'Wealth Expansion',
    colorHex: '#8A5A12',
    bgTint: '#FBF5E8',
    borderTint: '#E5CFA3',
    icon: TrendingUp,
  },
  transformation: {
    labelHi: 'जीवनशैली व आंतरिक रूपांतरण',
    en: 'Major Shift',
    colorHex: '#6B3B5E',
    bgTint: '#F6EEF4',
    borderTint: '#D8C1D1',
    icon: Sparkles,
  },
};

function houseFromRashi(transitRashiIdx: number, baseRashiIdx: number): number {
  return ((transitRashiIdx - baseRashiIdx + 12) % 12) + 1;
}

function findDashaForYear(
  dasha: VimshottariResult,
  year: number
): {
  mahaPlanetHi: string;
  mahaKey: PlanetKey;
  antarPlanetHi: string;
  antarKey: PlanetKey;
  isMahaTransition: boolean;
  isAntarTransition: boolean;
} {
  const targetMs = new Date(year, 6, 1).getTime();
  const maha =
    dasha.mahadashas.find(
      (m) => m.startDate.getTime() <= targetMs && m.endDate.getTime() >= targetMs
    ) ?? dasha.activeMahadasha;

  const antar =
    maha.antardashas.find(
      (a) => a.startDate.getTime() <= targetMs && a.endDate.getTime() >= targetMs
    ) ??
    maha.antardashas[0] ??
    dasha.activeAntardasha;

  const isMahaTransition =
    maha.startDate.getFullYear() === year || maha.endDate.getFullYear() === year;
  const isAntarTransition = antar.startDate.getFullYear() === year;

  return {
    mahaPlanetHi: maha.planet.nameHi,
    mahaKey: maha.planet.key,
    antarPlanetHi: antar.planet.nameHi,
    antarKey: antar.planet.key,
    isMahaTransition,
    isAntarTransition,
  };
}

function getNatalMoonRashiIndex(kundali: KundaliData): number {
  const moon = kundali.planets.find((p) => p.key === 'moon');
  return moon?.rashiIndex ?? kundali.lagnaRashiIndex;
}

export const CoupleLifeTurningPointsSection: React.FC<
  CoupleLifeTurningPointsSectionProps
> = ({ report, person1Input, person2Input, referenceCity, referenceDate }) => {
  const currentYear = referenceDate.getFullYear();
  const [categoryFilter, setCategoryFilter] = useState<'all' | TurningCategory>(
    'all'
  );
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);

  // Build 10-year joint Dasha + Outer-Planet Transit Conjunction Timeline
  const timelineYears = useMemo<JointTurningPointYear[]>(() => {
    const startYear = currentYear - 1;
    const years = Array.from({ length: 10 }, (_, idx) => startYear + idx);

    const dasha1 = calculateVimshottariDasha(
      {
        birthDateStr: person1Input.birthDateStr,
        birthTimeStr: person1Input.birthTimeStr,
        cityId: person1Input.city.id,
        cityNameHi: person1Input.city.nameHi,
        tzOffset: person1Input.city.tzOffset,
        isDefault: false,
      },
      referenceDate
    );

    const dasha2 = calculateVimshottariDasha(
      {
        birthDateStr: person2Input.birthDateStr,
        birthTimeStr: person2Input.birthTimeStr,
        cityId: person2Input.city.id,
        cityNameHi: person2Input.city.nameHi,
        tzOffset: person2Input.city.tzOffset,
        isDefault: false,
      },
      referenceDate
    );

    const p1MoonIdx = getNatalMoonRashiIndex(report.person1);
    const p2MoonIdx = getNatalMoonRashiIndex(report.person2);

    return years.map((yr) => {
      // Exact mid-year Lahiri sidereal transit chart for outer slow-moving planets
      const transitChart = calculateVedicKundali({
        name: `Gochar-${yr}`,
        birthDateStr: `${yr}-07-01`,
        birthTimeStr: '12:00',
        city: referenceCity,
        referenceDate: new Date(yr, 6, 1),
      });

      const tJup = transitChart.planets.find((p) => p.key === 'jupiter');
      const tSat = transitChart.planets.find((p) => p.key === 'saturn');
      const tRah = transitChart.planets.find((p) => p.key === 'rahu');

      const jupRashiIdx = tJup?.rashiIndex ?? 0;
      const satRashiIdx = tSat?.rashiIndex ?? 0;
      const rahRashiIdx = tRah?.rashiIndex ?? 0;

      const d1 = findDashaForYear(dasha1, yr);
      const d2 = findDashaForYear(dasha2, yr);

      const p1: PartnerYearSnapshot = {
        ...d1,
        jupiterHouse: houseFromRashi(jupRashiIdx, p1MoonIdx),
        saturnHouse: houseFromRashi(satRashiIdx, p1MoonIdx),
        rahuHouse: houseFromRashi(rahRashiIdx, p1MoonIdx),
      };

      const p2: PartnerYearSnapshot = {
        ...d2,
        jupiterHouse: houseFromRashi(jupRashiIdx, p2MoonIdx),
        saturnHouse: houseFromRashi(satRashiIdx, p2MoonIdx),
        rahuHouse: houseFromRashi(rahRashiIdx, p2MoonIdx),
      };

      // Score each major life-change category from BOTH partners' Dasha + Transit conjunctions
      const catScores: Record<TurningCategory, number> = {
        career: 30,
        relocation: 28,
        family: 30,
        wealth: 28,
        transformation: 24,
      };

      const triggers: string[] = [];

      // Career shifts: Saturn/Jupiter in 10, 11, 1, 6 + Sun/Saturn/Mercury/Mars dashas
      if ([10, 11, 6, 1].includes(p1.saturnHouse)) catScores.career += 16;
      if ([10, 11, 6, 1].includes(p2.saturnHouse)) catScores.career += 16;
      if ([10, 11, 9, 1].includes(p1.jupiterHouse)) catScores.career += 14;
      if ([10, 11, 9, 1].includes(p2.jupiterHouse)) catScores.career += 14;
      if (['sun', 'saturn', 'mercury', 'mars'].includes(p1.antarKey))
        catScores.career += 10;
      if (['sun', 'saturn', 'mercury', 'mars'].includes(p2.antarKey))
        catScores.career += 10;

      // Relocation / Home change: Rahu/Saturn/Jupiter in 4, 9, 12, 3 + Rahu/Ketu/Moon dashas
      if ([4, 9, 12, 3].includes(p1.rahuHouse)) catScores.relocation += 18;
      if ([4, 9, 12, 3].includes(p2.rahuHouse)) catScores.relocation += 18;
      if ([4, 12, 9].includes(p1.saturnHouse)) catScores.relocation += 12;
      if ([4, 12, 9].includes(p2.saturnHouse)) catScores.relocation += 12;
      if ([4, 9, 12].includes(p1.jupiterHouse)) catScores.relocation += 10;
      if ([4, 9, 12].includes(p2.jupiterHouse)) catScores.relocation += 10;
      if (['rahu', 'ketu', 'moon', 'venus'].includes(p1.antarKey))
        catScores.relocation += 8;
      if (['rahu', 'ketu', 'moon', 'venus'].includes(p2.antarKey))
        catScores.relocation += 8;

      // Family milestones (marriage/children/home harmony): Jupiter in 1, 2, 5, 7, 11 (Guru Bala!) + Venus/Jupiter/Moon dashas
      if ([1, 2, 5, 7, 11].includes(p1.jupiterHouse)) catScores.family += 20;
      if ([1, 2, 5, 7, 11].includes(p2.jupiterHouse)) catScores.family += 20;
      if (['jupiter', 'venus', 'moon'].includes(p1.antarKey))
        catScores.family += 12;
      if (['jupiter', 'venus', 'moon'].includes(p2.antarKey))
        catScores.family += 12;
      if (p1.mahaKey === 'jupiter' || p1.mahaKey === 'venus')
        catScores.family += 8;
      if (p2.mahaKey === 'jupiter' || p2.mahaKey === 'venus')
        catScores.family += 8;

      // Wealth & Assets: Jupiter + Saturn in 2, 11, 9, 4 + Jupiter/Venus/Mercury dashas
      if ([2, 11, 9, 4].includes(p1.jupiterHouse)) catScores.wealth += 16;
      if ([2, 11, 9, 4].includes(p2.jupiterHouse)) catScores.wealth += 16;
      if ([2, 11, 3].includes(p1.saturnHouse)) catScores.wealth += 15;
      if ([2, 11, 3].includes(p2.saturnHouse)) catScores.wealth += 15;
      if (['jupiter', 'venus', 'mercury'].includes(p1.antarKey))
        catScores.wealth += 10;
      if (['jupiter', 'venus', 'mercury'].includes(p2.antarKey))
        catScores.wealth += 10;

      // Deep Transformation / Pivot: Dasha Sandhi + Saturn/Rahu in 8, 12, 1
      if (p1.isMahaTransition) catScores.transformation += 22;
      if (p2.isMahaTransition) catScores.transformation += 22;
      if ([8, 12, 1].includes(p1.saturnHouse)) catScores.transformation += 14;
      if ([8, 12, 1].includes(p2.saturnHouse)) catScores.transformation += 14;
      if ([8, 1].includes(p1.rahuHouse) || [8, 1].includes(p2.rahuHouse)) {
        catScores.transformation += 12;
      }

      // Bonus for Dasha transition conjunction
      let dashaBoost = 0;
      if (p1.isMahaTransition) {
        dashaBoost += 14;
        triggers.push(
          `${report.person1.name}: ${p1.mahaPlanetHi} महादशा संधि (प्रमुख जीवन मोड़)`
        );
      } else if (p1.isAntarTransition) {
        dashaBoost += 6;
        triggers.push(
          `${report.person1.name}: ${p1.mahaPlanetHi}/${p1.antarPlanetHi} अन्तर्दशा परिवर्तन`
        );
      }

      if (p2.isMahaTransition) {
        dashaBoost += 14;
        triggers.push(
          `${report.person2.name}: ${p2.mahaPlanetHi} महादशा संधि (प्रमुख जीवन मोड़)`
        );
      } else if (p2.isAntarTransition) {
        dashaBoost += 6;
        triggers.push(
          `${report.person2.name}: ${p2.mahaPlanetHi}/${p2.antarPlanetHi} अन्तर्दशा परिवर्तन`
        );
      }

      // Pick dominant category for this year
      const sortedCats = (
        Object.entries(catScores) as [TurningCategory, number][]
      ).sort((a, b) => b[1] - a[1]);

      const [topCat, topRawScore] = sortedCats[0];
      const convergenceScore = Math.max(
        48,
        Math.min(98, Math.round(topRawScore * 0.9 + dashaBoost))
      );

      const intensity: JointTurningPointYear['intensity'] =
        convergenceScore >= 82
          ? 'peak'
          : convergenceScore >= 68
          ? 'high'
          : 'moderate';

      const jupRashiHi = RASHI_NAMES_HI[jupRashiIdx] ?? 'वृषभ';
      const satRashiHi = RASHI_NAMES_HI[satRashiIdx] ?? 'मीन';
      const rahRashiHi = RASHI_NAMES_HI[rahRashiIdx] ?? 'कुम्भ';

      triggers.push(
        `गुरु गोचर (${jupRashiHi}): ${report.person1.name} हेतु ${p1.jupiterHouse}वाँ व ${report.person2.name} हेतु ${p2.jupiterHouse}वाँ भाव`
      );
      triggers.push(
        `शनि गोचर (${satRashiHi}): ${report.person1.name} हेतु ${p1.saturnHouse}वाँ व ${report.person2.name} हेतु ${p2.saturnHouse}वाँ भाव`
      );

      const copyByCategory: Record<
        TurningCategory,
        { headline: string; summary: string; tip: string }
      > = {
        career: {
          headline: 'संयुक्त करियर छलांग, पदोन्नति या व्यवसाय विस्तार योग',
          summary: `${yr} में शनि (${satRashiHi}) व गुरु (${jupRashiHi}) का गोचर दोनों के कर्म/लाभ भावों को सक्रिय कर रहा है। ${report.person1.name} की ${p1.mahaPlanetHi}–${p1.antarPlanetHi} व ${report.person2.name} की ${p2.mahaPlanetHi}–${p2.antarPlanetHi} दशा मिलकर नई भूमिका, व्यवसाय आरंभ या बड़ी पेशेवर उपलब्धि का संकेत देती है।`,
          tip: 'करियर बदलाव या नए उद्यम के बड़े कदम उठाने से पहले कार्य-जीवन संतुलन और पारिवारिक जिम्मेदारियों का स्पष्ट विभाजन तय कर लें।',
        },
        relocation: {
          headline: 'स्थानांतरण, नए आवास या विदेश-यात्रा का प्रबल मोड़',
          summary: `${yr} में राहु (${rahRashiHi}) व शनि का गोचर चतुर्थ/नवम/द्वादश भावों से जुड़ रहा है। दोनों साथियों की दशा-संयोग के प्रभाव से शहर परिवर्तन, नए घर में प्रवेश, संपत्ति नवीनीकरण या दीर्घ दूरी की यात्रा का स्पष्ट योग बन रहा है।`,
          tip: 'स्थानांतरण या गृह-क्रय की योजना ३–६ माह पूर्व प्रारंभ करें और शुभ मुहूर्त में दस्तावेज़ीकरण पूर्ण करें।',
        },
        family: {
          headline: 'पारिवारिक मील का पत्थर, शुभ मंगल कार्य एवं गृहस्थ उत्कर्ष',
          summary: `${yr} में बृहस्पति (${jupRashiHi}) का शुभ गुरुबल दोनों के पारिवारिक, पंचम या सप्तम भाव को पोषित कर रहा है। दांपत्य निकटता, परिवार विस्तार (संतान/शुभ उत्सव) और रिश्तों में स्थायित्व के लिए यह वर्ष अत्यंत मंगलकारी है।`,
          tip: 'पारिवारिक उत्सव, संयुक्त संकल्प, गृह-शांति या दीर्घकालिक पारिवारिक लक्ष्यों की शुरुआत के लिए इस वर्ष का भरपूर उपयोग करें।',
        },
        wealth: {
          headline: 'संपत्ति संचय, वित्तीय सुदृढ़ता एवं संयुक्त निवेश विस्तार',
          summary: `${yr} में गुरु (${jupRashiHi}) और शनि (${satRashiHi}) का संयुक्त प्रभाव द्वितीय/एकादश धन भावों को बल दे रहा है। दोनों के दशा-संयोग से आय-स्रोत बढ़ने, बचत स्थिर होने या अचल संपत्ति में लाभकारी निवेश के प्रबल संकेत हैं।`,
          tip: 'अल्पकालिक जोखिम के बजाय दीर्घकालिक संयुक्त संपत्ति, बीमा और आपातकालीन कोष को सुदृढ़ करना श्रेष्ठ रहेगा।',
        },
        transformation: {
          headline: 'दशा-संधि रूपांतरण — जीवनशैली, स्वास्थ्य व दिशा का नया अध्याय',
          summary: `${yr} में दशा परिवर्तन और शनि/राहु गोचर के संयोग से जीवन की प्राथमिकताओं में गहरा परिवर्तन आता है। यह अवधि पुरानी अवरोधक आदतों को छोड़कर अधिक परिपक्व, शांत और टिकाऊ मार्ग अपनाने का निर्णायक मोड़ है।`,
          tip: 'जल्दबाज़ी के बजाय धैर्य, नियमित स्वास्थ्य देखभाल और आपसी भावनात्मक संबल को प्राथमिकता दें; यह बदलाव दीर्घकाल में अत्यंत शुभ फल देता है।',
        },
      };

      const copy = copyByCategory[topCat];

      return {
        year: yr,
        isCurrentYear: yr === currentYear,
        convergenceScore,
        intensity,
        category: topCat,
        categoryLabelHi: CATEGORY_META[topCat].labelHi,
        categoryEn: CATEGORY_META[topCat].en,
        headlineHi: copy.headline,
        summaryHi: copy.summary,
        preparationTipHi: copy.tip,
        jupiterRashiHi: jupRashiHi,
        saturnRashiHi: satRashiHi,
        rahuRashiHi: rahRashiHi,
        p1,
        p2,
        conjunctionTriggersHi: triggers,
      };
    });
  }, [
    currentYear,
    person1Input,
    person2Input,
    referenceCity,
    referenceDate,
    report.person1,
    report.person2,
  ]);

  const filteredMilestones = useMemo(() => {
    if (categoryFilter === 'all') return timelineYears;
    return timelineYears.filter((t) => t.category === categoryFilter);
  }, [timelineYears, categoryFilter]);

  const activePoint = useMemo(() => {
    return (
      timelineYears.find((t) => t.year === selectedYear) ??
      timelineYears.find((t) => t.isCurrentYear) ??
      timelineYears[0]
    );
  }, [timelineYears, selectedYear]);

  const peakTurningYears = useMemo(
    () =>
      [...timelineYears]
        .sort((a, b) => b.convergenceScore - a.convergenceScore)
        .slice(0, 3),
    [timelineYears]
  );

  const activeCatMeta = CATEGORY_META[activePoint.category];
  const ActiveCatIcon = activeCatMeta.icon;

  return (
    <section
      id="couple-life-turning-points"
      aria-labelledby="couple-turning-points-heading"
      className="mt-8 p-5 sm:p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg scroll-mt-24 space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-[#E4DDD1]">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B83B1D]">
            <Milestone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              संयुक्त दशा–गोचर समयरेखा · Couple Life Turning Points Timeline
            </span>
          </p>
          <h3
            id="couple-turning-points-heading"
            className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814]"
          >
            दोनों साथियों के १०-वर्षीय निर्णायक जीवन मोड़ ({timelineYears[0]?.year}–
            {timelineYears[timelineYears.length - 1]?.year})
          </h3>
          <p className="mt-0.5 text-xs text-[#645B50]">
            {report.person1.name} ↔ {report.person2.name} · दोनों की विंशोत्तरी महादशा/अन्तर्दशा एवं गुरु-शनि-राहु गोचर युति से करियर बदलाव, स्थानांतरण और पारिवारिक मील के पत्थरों की समयरेखा
          </p>
        </div>

        {/* Peak Years Quick Jump */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <span className="text-[11px] font-medium text-[#645B50] mr-1">
            शीर्ष मोड़ वर्ष:
          </span>
          {peakTurningYears.map((pk) => {
            const isPicked = activePoint.year === pk.year;
            return (
              <button
                key={pk.year}
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  setSelectedYear(pk.year);
                }}
                className={`px-2.5 py-1 min-h-[30px] text-xs font-mono tabular-nums font-semibold rounded border transition-colors cursor-pointer whitespace-nowrap ${
                  isPicked
                    ? 'bg-[#B83B1D] text-[#FAF8F4] border-[#B83B1D]'
                    : 'bg-[#FFFFFF] text-[#1C1814] border-[#E4DDD1] hover:border-[#B83B1D]'
                }`}
              >
                {pk.year} ({pk.convergenceScore}%)
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="जीवन मोड़ श्रेणी फ़िल्टर"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md"
        >
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-2.5 py-1.5 min-h-[32px] text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              categoryFilter === 'all'
                ? 'bg-[#1C1814] text-[#FAF8F4]'
                : 'text-[#645B50] hover:text-[#1C1814]'
            }`}
          >
            सभी १० वर्ष
          </button>
          {(Object.keys(CATEGORY_META) as TurningCategory[]).map((cat) => {
            const meta = CATEGORY_META[cat];
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1.5 min-h-[32px] text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#1C1814] text-[#FAF8F4]'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                {meta.en}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-[11px] text-[#645B50]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#B83B1D]" />
            <span>{report.person1.name} दशा</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1B6B46]" />
            <span>{report.person2.name} दशा</span>
          </span>
        </div>
      </div>

      {/* DUAL-TRACK INTERACTIVE TIMELINE VISUALIZER */}
      <div className="p-4 sm:p-5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md overflow-x-auto">
        <div className="min-w-[680px] space-y-3">
          {/* Track 1: Partner 1 Dasha Ribbon */}
          <div className="grid grid-cols-10 gap-1.5 items-center">
            {timelineYears.map((item) => {
              const isSelected = activePoint.year === item.year;
              const isDimmed =
                categoryFilter !== 'all' && item.category !== categoryFilter;
              return (
                <button
                  key={`p1-${item.year}`}
                  type="button"
                  onClick={() => setSelectedYear(item.year)}
                  className={`px-1.5 py-1.5 rounded text-center border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#FCF1ED] border-[#B83B1D] text-[#8E2810]'
                      : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#645B50] hover:border-[#B83B1D]/60'
                  } ${isDimmed ? 'opacity-35' : 'opacity-100'}`}
                >
                  <p className="text-[10px] font-semibold truncate">
                    {item.p1.mahaPlanetHi}
                  </p>
                  <p className="text-[9px] truncate opacity-80">
                    /{item.p1.antarPlanetHi}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Center Track: Interactive Joint Turning Point Rail + Nodes */}
          <div className="relative py-4">
            {/* Horizontal connecting spine */}
            <div
              aria-hidden="true"
              className="absolute left-4 right-4 top-1/2 -translate-y-1/2 h-0.5 bg-[#E4DDD1]"
            />

            <div className="relative grid grid-cols-10 gap-1.5 items-center">
              {timelineYears.map((item) => {
                const meta = CATEGORY_META[item.category];
                const Icon = meta.icon;
                const isSelected = activePoint.year === item.year;
                const isDimmed =
                  categoryFilter !== 'all' && item.category !== categoryFilter;
                const isPeak = item.intensity === 'peak';

                return (
                  <div
                    key={`node-${item.year}`}
                    className={`flex flex-col items-center gap-1.5 transition-opacity ${
                      isDimmed ? 'opacity-30' : 'opacity-100'
                    }`}
                  >
                    <span
                      className={`font-mono text-[10px] tabular-nums font-bold ${
                        item.isCurrentYear
                          ? 'text-[#B83B1D]'
                          : isSelected
                          ? 'text-[#1C1814]'
                          : 'text-[#645B50]'
                      }`}
                    >
                      {item.year}
                      {item.isCurrentYear ? ' ★' : ''}
                    </span>

                    <button
                      type="button"
                      onClick={() => setSelectedYear(item.year)}
                      aria-label={`${item.year}: ${item.categoryLabelHi}, संयोग ${item.convergenceScore}%`}
                      aria-pressed={isSelected}
                      className={`relative flex items-center justify-center rounded-full border-2 transition-all cursor-pointer ${
                        isPeak ? 'w-10 h-10' : 'w-8 h-8'
                      } ${
                        isSelected
                          ? 'scale-110 ring-2 ring-[#1C1814] ring-offset-2 ring-offset-[#FFFFFF]'
                          : 'hover:scale-105'
                      }`}
                      style={{
                        backgroundColor: isSelected ? meta.colorHex : meta.bgTint,
                        borderColor: meta.colorHex,
                        color: isSelected ? '#FAF8F4' : meta.colorHex,
                      }}
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    <span
                      className="font-mono text-[10px] font-bold tabular-nums"
                      style={{ color: meta.colorHex }}
                    >
                      {item.convergenceScore}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Track 2: Partner 2 Dasha Ribbon */}
          <div className="grid grid-cols-10 gap-1.5 items-center">
            {timelineYears.map((item) => {
              const isSelected = activePoint.year === item.year;
              const isDimmed =
                categoryFilter !== 'all' && item.category !== categoryFilter;
              return (
                <button
                  key={`p2-${item.year}`}
                  type="button"
                  onClick={() => setSelectedYear(item.year)}
                  className={`px-1.5 py-1.5 rounded text-center border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#EDF6F1] border-[#1B6B46] text-[#124D32]'
                      : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#645B50] hover:border-[#1B6B46]/60'
                  } ${isDimmed ? 'opacity-35' : 'opacity-100'}`}
                >
                  <p className="text-[10px] font-semibold truncate">
                    {item.p2.mahaPlanetHi}
                  </p>
                  <p className="text-[9px] truncate opacity-80">
                    /{item.p2.antarPlanetHi}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* SELECTED YEAR DEEP-DIVE CONJUNCTION CARD */}
      <div
        className="p-4 sm:p-5 bg-[#FFFFFF] border rounded-md space-y-4"
        style={{ borderColor: activeCatMeta.borderTint }}
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[#E4DDD1]">
          <div className="flex items-start gap-3">
            <span
              className="w-9 h-9 rounded-md border flex items-center justify-center shrink-0 mt-0.5"
              style={{
                backgroundColor: activeCatMeta.bgTint,
                borderColor: activeCatMeta.borderTint,
                color: activeCatMeta.colorHex,
              }}
            >
              <ActiveCatIcon className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <p
                className="text-xs font-semibold"
                style={{ color: activeCatMeta.colorHex }}
              >
                <span className="font-mono tabular-nums">{activePoint.year}</span>{' '}
                · {activePoint.categoryLabelHi} ({activePoint.categoryEn})
                {activePoint.isCurrentYear ? ' · वर्तमान वर्ष' : ''}
              </p>
              <h4 className="mt-0.5 font-display text-lg sm:text-xl text-[#1C1814]">
                {activePoint.headlineHi}
              </h4>
            </div>
          </div>

          <div className="text-left sm:text-right shrink-0">
            <p
              className="font-mono text-2xl font-bold tabular-nums leading-none"
              style={{ color: activeCatMeta.colorHex }}
            >
              {activePoint.convergenceScore}%
            </p>
            <p className="mt-1 text-[11px] text-[#645B50]">
              {activePoint.intensity === 'peak'
                ? 'प्रबल संयुक्त मोड़'
                : activePoint.intensity === 'high'
                ? 'सक्रिय परिवर्तन काल'
                : 'संतुलित प्रगति वर्ष'}
            </p>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#1C1814] leading-relaxed">
          {activePoint.summaryHi}
        </p>

        {/* Side-by-Side Partner Dasha & Gochar Conjunction Detail */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
          <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-1.5">
            <p className="font-semibold text-[#B83B1D]">
              {report.person1.name} — {activePoint.year} दशा व गोचर स्थिति
            </p>
            <p className="text-[#1C1814]">
              दशा:{' '}
              <strong>
                {activePoint.p1.mahaPlanetHi} महादशा /{' '}
                {activePoint.p1.antarPlanetHi} अन्तर्दशा
              </strong>
              {activePoint.p1.isMahaTransition && (
                <span className="ml-1.5 text-[11px] font-semibold text-[#B83B1D]">
                  (महादशा संधि!)
                </span>
              )}
            </p>
            <p className="text-[#645B50] font-mono text-[11px] tabular-nums">
              <span className="font-sans">गुरु ({activePoint.jupiterRashiHi}):</span>{' '}
              {activePoint.p1.jupiterHouse}वाँ भाव ·{' '}
              <span className="font-sans">शनि ({activePoint.saturnRashiHi}):</span>{' '}
              {activePoint.p1.saturnHouse}वाँ भाव ·{' '}
              <span className="font-sans">राहु:</span> {activePoint.p1.rahuHouse}वाँ
            </p>
          </div>

          <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-1.5">
            <p className="font-semibold text-[#1B6B46]">
              {report.person2.name} — {activePoint.year} दशा व गोचर स्थिति
            </p>
            <p className="text-[#1C1814]">
              दशा:{' '}
              <strong>
                {activePoint.p2.mahaPlanetHi} महादशा /{' '}
                {activePoint.p2.antarPlanetHi} अन्तर्दशा
              </strong>
              {activePoint.p2.isMahaTransition && (
                <span className="ml-1.5 text-[11px] font-semibold text-[#1B6B46]">
                  (महादशा संधि!)
                </span>
              )}
            </p>
            <p className="text-[#645B50] font-mono text-[11px] tabular-nums">
              <span className="font-sans">गुरु ({activePoint.jupiterRashiHi}):</span>{' '}
              {activePoint.p2.jupiterHouse}वाँ भाव ·{' '}
              <span className="font-sans">शनि ({activePoint.saturnRashiHi}):</span>{' '}
              {activePoint.p2.saturnHouse}वाँ भाव ·{' '}
              <span className="font-sans">राहु:</span> {activePoint.p2.rahuHouse}वाँ
            </p>
          </div>
        </div>

        {/* Conjunction Triggers + Couple Preparation Tip */}
        <div className="pt-3 border-t border-[#E4DDD1] flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <div className="space-y-1 text-[#645B50]">
            <p className="font-semibold text-[#1C1814] inline-flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
              <span>तैयारी व व्यावहारिक सुझाव</span>
            </p>
            <p className="leading-relaxed">{activePoint.preparationTipHi}</p>
          </div>
        </div>
      </div>

      {/* Filtered Chronological Event Strip */}
      {filteredMilestones.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold text-[#645B50] inline-flex items-center gap-1.5">
            <CalendarRange className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>
              चयनित श्रेणी के प्रमुख वर्ष ({filteredMilestones.length}) — विवरण देखने हेतु चुनें
            </span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredMilestones.map((m) => {
              const meta = CATEGORY_META[m.category];
              const isSelected = activePoint.year === m.year;
              return (
                <button
                  key={`card-${m.year}`}
                  type="button"
                  onClick={() => setSelectedYear(m.year)}
                  className={`p-3 text-left rounded-md border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#FFFFFF] border-[#B83B1D]'
                      : 'bg-[#FFFFFF]/80 border-[#E4DDD1] hover:border-[#B83B1D]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold tabular-nums text-[#1C1814]">
                      {m.year}
                      {m.isCurrentYear ? ' (वर्तमान)' : ''}
                    </span>
                    <span
                      className="font-mono text-xs font-bold tabular-nums"
                      style={{ color: meta.colorHex }}
                    >
                      {m.convergenceScore}%
                    </span>
                  </div>
                  <p
                    className="mt-1 text-[11px] font-semibold"
                    style={{ color: meta.colorHex }}
                  >
                    {m.categoryLabelHi}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#645B50] line-clamp-2">
                    {m.p1.mahaPlanetHi}/{m.p1.antarPlanetHi} ×{' '}
                    {m.p2.mahaPlanetHi}/{m.p2.antarPlanetHi} · गुरु{' '}
                    {m.jupiterRashiHi}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
