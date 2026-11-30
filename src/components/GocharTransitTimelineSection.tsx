import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarPlus,
  Check,
  CheckCircle2,
  Compass,
  Download,
  Info,
  Orbit,
} from 'lucide-react';
import {
  KundaliPlanetPosition,
  RASHI_NAMES_HI,
} from '../lib/vedicKundali';
import { HINDI_MONTHS_GREGORIAN } from '../lib/vedicPanchang';
import { scanUpcomingAstroAlerts } from '../lib/astroAlerts';
import {
  GocharIcsShiftItem,
  buildGocharTransitionsIcsContent,
  downloadIcsFile,
} from '../lib/icsExporter';
import { useUserProfile } from '../context/UserProfileContext';
import { GocharYearlyHeatmap } from './GocharYearlyHeatmap';
import { VedicSectionDeepAnalysis } from './VedicSectionDeepAnalysis';

type MajorTransitKey =
  | 'sun'
  | 'moon'
  | 'mars'
  | 'mercury'
  | 'jupiter'
  | 'venus'
  | 'saturn';

type GocharReferenceMode = 'lagna' | 'moon';
type TransitFavorability = 'uttam' | 'madhyam' | 'sanyam';

const MAJOR_PLANET_KEYS: MajorTransitKey[] = [
  'sun',
  'moon',
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
];

// Average days a planet takes to traverse 1 Zodiac Sign (30°)
const AVG_DAYS_PER_SIGN: Record<MajorTransitKey, number> = {
  sun: 30.44,
  moon: 2.27,
  mars: 45,
  mercury: 25,
  jupiter: 365,
  venus: 27,
  saturn: 912,
};

// Classical Parashari Gochar favorable houses (1..12)
const FAVORABLE_GOCHAR_HOUSES: Record<MajorTransitKey, number[]> = {
  sun: [3, 6, 10, 11],
  moon: [1, 3, 6, 7, 10, 11],
  mars: [3, 6, 11],
  mercury: [2, 4, 6, 8, 10, 11],
  jupiter: [2, 5, 7, 9, 11],
  venus: [1, 2, 3, 4, 5, 8, 9, 11, 12],
  saturn: [3, 6, 11],
};

const CHALLENGING_GOCHAR_HOUSES: Record<MajorTransitKey, number[]> = {
  sun: [4, 8, 12],
  moon: [4, 8, 12],
  mars: [1, 4, 7, 8, 12],
  mercury: [3, 9, 12],
  jupiter: [3, 6, 8, 12],
  venus: [6, 7, 10],
  saturn: [1, 2, 4, 8, 12],
};

const HOUSE_SHORT_DOMAINS: Record<number, string> = {
  1: 'स्वभाव व स्वास्थ्य',
  2: 'धन व कुटुंब',
  3: 'साहस व संवाद',
  4: 'गृह व मनःशांति',
  5: 'बुद्धि व संतान',
  6: 'सेवा व विजय',
  7: 'दांपत्य व साझेदारी',
  8: 'परिवर्तन व शोध',
  9: 'भाग्य व धर्म',
  10: 'करियर व प्रतिष्ठा',
  11: 'लाभ व इच्छापूर्ति',
  12: 'व्यय व आध्यात्मिकता',
};

const PLANET_GOCHAR_THEMES: Record<
  MajorTransitKey,
  { uttamHi: string; madhyamHi: string; sanyamHi: string }
> = {
  sun: {
    uttamHi:
      'आत्मविश्वास, नेतृत्व और सरकारी/वरिष्ठ सहयोग में प्रत्यक्ष वृद्धि हो रही है। नए उत्तरदायित्व स्वीकार करने का श्रेष्ठ समय है।',
    madhyamHi:
      'नियमित परिश्रम से कार्यक्षेत्र में स्थिर प्रगति बनी रहेगी; विनम्रता और स्पष्ट लक्ष्य से लाभ होगा।',
    sanyamHi:
      'अहं या जल्दबाज़ी से बचें। स्वास्थ्य और वरिष्ठजनों के साथ संवाद में संयम रखना हितकारी रहेगा।',
  },
  moon: {
    uttamHi:
      'मन प्रसन्न, संवेदनशील और सृजनात्मक है। दैनिक कार्यों, भेंट-मुलाकात और निर्णयों के लिए अत्यंत अनुकूल प्रवाह है।',
    madhyamHi:
      'भावनात्मक संतुलन सामान्य रहेगा; शांत दिनचर्या से कार्य समय पर पूरे होंगे।',
    sanyamHi:
      'मन थोड़ा अस्थिर या थका हुआ रह सकता है। आज बड़े भावनात्मक या वित्तीय जोखिम टालें और विश्राम को महत्व दें।',
  },
  mars: {
    uttamHi:
      'उच्च ऊर्जा, साहस और निर्णायक कार्य-क्षमता सक्रिय है। लंबित चुनौतियों व प्रतिस्पर्धा में विजय का प्रबल योग है।',
    madhyamHi:
      'सक्रियता बनी रहेगी; अपनी ऊर्जा को अनुशासित लक्ष्य में लगाने से स्थिर लाभ प्राप्त होगा।',
    sanyamHi:
      'क्रोध, आवेश और अनावश्यक विवाद से दूरी रखें। वाहन चलाते समय और घरेलू संवाद में धैर्य बरतें।',
  },
  mercury: {
    uttamHi:
      'तीव्र बुद्धि, प्रभावी संवाद, लेखन और व्यापारिक समझौतों के लिए उत्कृष्ट गोचर है। अध्ययन और वित्तीय नियोजन में सफलता मिलेगी।',
    madhyamHi:
      'संवाद और दैनिक कार्य सुचारु रहेंगे; महत्वपूर्ण दस्तावेज़ों की दोबारा जाँच करना उपयोगी रहेगा।',
    sanyamHi:
      'बोलचाल में स्पष्टता रखें और अफवाहों या जल्दबाज़ी में किए गए समझौतों से सावधान रहें।',
  },
  jupiter: {
    uttamHi:
      'यह अत्यंत कल्याणकारी दीर्घकालिक गोचर है — ज्ञान, धन-समृद्धि, गुरु-कृपा, विवाह/परिवार सुख और भाग्योदय के प्रबल द्वार खुल रहे हैं।',
    madhyamHi:
      'निरंतर स्वाध्याय, नैतिक निर्णय और धैर्यपूर्ण प्रयास से स्थायी उन्नति प्राप्त होगी।',
    sanyamHi:
      'अति-आत्मविश्वास या बड़े जोखिम से बचें; अनुभवी परामर्श और अनुशासित बचत इस गोचर को शुभ बनाती है।',
  },
  venus: {
    uttamHi:
      'संबंधों में मधुरता, कलात्मक आनंद, सुख-साधन और वित्तीय सौहार्द का श्रेष्ठ समय चल रहा है।',
    madhyamHi:
      'सामाजिक व पारिवारिक जीवन सहज रहेगा; संतुलित खर्च से सुख बना रहेगा।',
    sanyamHi:
      'विलासिता पर अतिरिक्त व्यय न करें और जीवनसाथी या साझेदार की भावनाओं के प्रति संवेदनशील रहें।',
  },
  saturn: {
    uttamHi:
      'दीर्घकालिक परिश्रम का स्थायी फल, करियर में दृढ़ नींव और चुनौतियों पर निर्णायक विजय दिलाने वाला सशक्त गोचर है।',
    madhyamHi:
      'धीमे किंतु स्थिर कदमों से प्रगति होगी; अनुशासन और समयबद्धता से अच्छे परिणाम आएँगे।',
    sanyamHi:
      'यह धैर्य और कर्म-शुद्धि की परीक्षा का काल है। आलस्य व शॉर्टकट त्यागें, नियमित सेवा व अनुशासन से शनिदेव शुभ फल देते हैं।',
  },
};

function formatRemainingShiftHi(planetKey: MajorTransitKey, degreeInRashi: number): string {
  const remainingFraction = Math.max(0.02, (30 - degreeInRashi) / 30);
  const estDays = Math.max(1, Math.round(remainingFraction * AVG_DAYS_PER_SIGN[planetKey]));
  if (estDays >= 365) {
    const yrs = Math.floor(estDays / 365);
    const mos = Math.round((estDays % 365) / 30);
    return mos > 0 ? `लगभग ${yrs} वर्ष ${mos} माह शेष` : `लगभग ${yrs} वर्ष शेष`;
  }
  if (estDays >= 35) {
    const mos = Math.round(estDays / 30);
    return `लगभग ${mos} माह शेष`;
  }
  return `लगभग ${estDays} दिन शेष`;
}

function getFavorabilityStyle(fav: TransitFavorability): {
  labelHi: string;
  textClass: string;
  barHex: string;
  tileBgClass: string;
} {
  if (fav === 'uttam') {
    return {
      labelHi: 'अति शुभ गोचर',
      textClass: 'text-[#1B6B46]',
      barHex: '#1B6B46',
      tileBgClass: 'bg-[#E8F4ED] border-[#B9D8C7]',
    };
  }
  if (fav === 'madhyam') {
    return {
      labelHi: 'संतुलित गोचर',
      textClass: 'text-[#8A5A12]',
      barHex: '#B57B1B',
      tileBgClass: 'bg-[#FAF8F4] border-[#E4DDD1]',
    };
  }
  return {
    labelHi: 'संयम अपेक्षित',
    textClass: 'text-[#9F2B2B]',
    barHex: '#B83B1D',
    tileBgClass: 'bg-[#FBECE8] border-[#DFB6AC]',
  };
}

interface GocharTransitTimelineSectionProps {
  onOpenAstroAlerts?: () => void;
}

export const GocharTransitTimelineSection: React.FC<GocharTransitTimelineSectionProps> = ({
  onOpenAstroAlerts,
}) => {
  const { profile, kundali, transitKundali, dasha, selectedDate, birthCity } =
    useUserProfile();
  const [refMode, setRefMode] = useState<GocharReferenceMode>('lagna');
  const [selectedPlanetKey, setSelectedPlanetKey] =
    useState<MajorTransitKey>('jupiter');
  const [exportedKey, setExportedKey] = useState<string | null>(null);

  const natalMoonRashiIdx =
    kundali.planets.find((p) => p.key === 'moon')?.rashiIndex ?? 0;
  const baseRashiIdx =
    refMode === 'lagna' ? kundali.lagnaRashiIndex : natalMoonRashiIdx;

  const transitItems = useMemo(() => {
    return MAJOR_PLANET_KEYS.map((key) => {
      const tp = transitKundali.planets.find(
        (p) => p.key === key
      ) as KundaliPlanetPosition;
      const houseFromRef = ((tp.rashiIndex - baseRashiIdx + 12) % 12) + 1;
      const nextRashiNameHi = RASHI_NAMES_HI[(tp.rashiIndex + 1) % 12];
      const signProgressPct = Math.min(
        100,
        Math.max(2, Math.round((tp.degreeInRashi / 30) * 100))
      );

      let favorability: TransitFavorability = 'madhyam';
      if (FAVORABLE_GOCHAR_HOUSES[key].includes(houseFromRef)) {
        favorability = 'uttam';
      } else if (CHALLENGING_GOCHAR_HOUSES[key].includes(houseFromRef)) {
        favorability = 'sanyam';
      }

      const theme = PLANET_GOCHAR_THEMES[key];
      const impactHi =
        favorability === 'uttam'
          ? theme.uttamHi
          : favorability === 'madhyam'
          ? theme.madhyamHi
          : theme.sanyamHi;

      return {
        key,
        planet: tp,
        houseFromRef,
        houseDomainHi: HOUSE_SHORT_DOMAINS[houseFromRef] ?? '',
        nextRashiNameHi,
        signProgressPct,
        remainingShiftHi: formatRemainingShiftHi(key, tp.degreeInRashi),
        favorability,
        impactHi,
      };
    });
  }, [transitKundali.planets, baseRashiIdx]);

  const selectedItem =
    transitItems.find((item) => item.key === selectedPlanetKey) ??
    transitItems[0];
  const selectedStyle = getFavorabilityStyle(selectedItem.favorability);

  const uttamCount = transitItems.filter((t) => t.favorability === 'uttam').length;
  const sanyamCount = transitItems.filter((t) => t.favorability === 'sanyam').length;

  const refDateHi = `${selectedDate.getDate()} ${HINDI_MONTHS_GREGORIAN[selectedDate.getMonth()]} ${selectedDate.getFullYear()}`;

  // Accurate upcoming Gochar transition dates via astronomical scan, merged with timeline fallback estimates
  const gocharIcsShifts = useMemo<GocharIcsShiftItem[]>(() => {
    const scan = scanUpcomingAstroAlerts({
      kundali,
      dasha,
      city: birthCity,
      referenceDate: selectedDate,
      includeGochar: true,
      gocharScope: 'all',
      gocharRefMode: refMode,
      includeDasha: false,
      dashaDepth: 'maha-antar',
      leadDays: 7,
    });

    const byKey = new Map<string, GocharIcsShiftItem>();
    for (const alert of scan.gocharAlerts) {
      byKey.set(alert.planetKey, {
        planetKey: alert.planetKey,
        planetNameHi: alert.planetNameHi,
        fromRashiHi: alert.fromLabelHi,
        toRashiHi: alert.toLabelHi,
        estimatedDate: alert.eventDate,
        houseDomainHi: alert.houseDomainHi || alert.subtitleHi,
        impactHi: `${alert.summaryHi} ${alert.guidanceHi}`.trim(),
      });
    }

    for (const item of transitItems) {
      if (byKey.has(item.key)) continue;
      const remainingFraction = Math.max(0.02, (30 - item.planet.degreeInRashi) / 30);
      const estDays = Math.max(
        1,
        Math.round(remainingFraction * AVG_DAYS_PER_SIGN[item.key])
      );
      const estDate = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate() + estDays
      );
      byKey.set(item.key, {
        planetKey: item.key,
        planetNameHi: item.planet.nameHi,
        fromRashiHi: item.planet.rashiNameHi,
        toRashiHi: item.nextRashiNameHi,
        estimatedDate: estDate,
        houseDomainHi: item.houseDomainHi,
        impactHi: item.impactHi,
      });
    }

    return Array.from(byKey.values()).sort(
      (a, b) => a.estimatedDate.getTime() - b.estimatedDate.getTime()
    );
  }, [kundali, dasha, birthCity, selectedDate, refMode, transitItems]);

  const handleExportAllGocharIcs = () => {
    if (gocharIcsShifts.length === 0) return;
    const ics = buildGocharTransitionsIcsContent(
      gocharIcsShifts,
      profile.name.trim() || undefined
    );
    downloadIcsFile(ics, 'surya-panchang-gochar-transits.ics');
    setExportedKey('bulk');
    window.setTimeout(() => setExportedKey(null), 2400);
  };

  const handleExportSingleGocharIcs = (planetKey: string) => {
    const target = gocharIcsShifts.find((s) => s.planetKey === planetKey);
    if (!target) return;
    const ics = buildGocharTransitionsIcsContent(
      [target],
      profile.name.trim() || undefined
    );
    downloadIcsFile(ics, `surya-panchang-gochar-${planetKey}.ics`);
    setExportedKey(planetKey);
    window.setTimeout(() => setExportedKey(null), 2200);
  };

  return (
    <section
      id="gochar-timeline"
      aria-labelledby="gochar-timeline-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-8"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            ग्रह गोचर समयरेखा · सप्तग्रह का आपकी जन्म कुंडली के भावों पर वर्तमान प्रभाव
          </p>
          <h2
            id="gochar-timeline-heading"
            className="mt-1 font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug"
          >
            वर्तमान ग्रह गोचर (Gochar) दृश्य समयरेखा
          </h2>
          <p className="mt-1.5 text-sm text-[#645B50] max-w-2xl leading-relaxed">
            सूर्य, चन्द्र, मंगल, बुध, बृहस्पति, शुक्र और शनि आज ({refDateHi}) आपकी जन्म कुंडली के किन भावों से गुजर रहे हैं, राशि परिवर्तन में कितना समय शेष है, और जीवन पर तत्काल क्या प्रभाव पड़ रहा है।
          </p>
        </div>

        {/* Reference Frame Switcher (Lagna vs Chandra Rashi) + Calendar Export + Alert Shortcut */}
        <div className="flex flex-wrap items-center gap-2.5 self-start shrink-0">
          <button
            type="button"
            onClick={handleExportAllGocharIcs}
            title="सभी आगामी ग्रह गोचर राशि परिवर्तन तिथियों को कैलेंडर (.ics) में जोड़ें"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            {exportedKey === 'bulk' ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>गोचर .ics डाउनलोड हुआ</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>गोचर कैलेंडर (.ics)</span>
              </>
            )}
          </button>
          {onOpenAstroAlerts && (
            <button
              type="button"
              onClick={onOpenAstroAlerts}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Bell className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
              <span>गोचर अलर्ट सेट करें</span>
            </button>
          )}
          <div
            role="tablist"
            aria-label="गोचर गणना आधार"
            className="inline-flex items-center p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md"
          >
            <button
              type="button"
              role="tab"
              aria-selected={refMode === 'lagna'}
              onClick={() => setRefMode('lagna')}
              className={`px-3.5 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                refMode === 'lagna'
                  ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              लग्न से ({kundali.lagnaRashiNameHi})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={refMode === 'moon'}
              onClick={() => setRefMode('moon')}
              className={`px-3.5 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                refMode === 'moon'
                  ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              चन्द्र राशि से ({kundali.avakahada.janmaRashiHi})
            </button>
          </div>
        </div>
      </div>

      {/* Top Gochar Balance Readout */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#645B50]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-[#1B6B46] font-mono tabular-nums">
            अति शुभ गोचर: {uttamCount} ग्रह
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-[#8A5A12] font-mono tabular-nums">
            संतुलित: {7 - uttamCount - sanyamCount} ग्रह
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-[#9F2B2B] font-mono tabular-nums">
            संयम अपेक्षित: {sanyamCount} ग्रह
          </span>
        </div>
        <span>विस्तृत प्रभाव हेतु किसी भी ग्रह पंक्ति पर क्लिक करें</span>
      </div>

      {/* Visual 12-House Gochar Timeline Grid + Immediate Impact Inspector */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: 7-Planet Horizontal Transit Progression Timeline */}
        <div className="lg:col-span-7 space-y-2.5">
          {transitItems.map((item) => {
            const st = getFavorabilityStyle(item.favorability);
            const isSelected = item.key === selectedItem.key;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSelectedPlanetKey(item.key)}
                aria-pressed={isSelected}
                className={`w-full p-4 rounded-lg border text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#FAF8F4] border-[#B83B1D] ring-1 ring-[#B83B1D]/40'
                    : 'bg-[#FFFFFF] border-[#E4DDD1] hover:bg-[#FAF8F4]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="font-mono text-base w-5 text-center text-[#1C1814] shrink-0"
                      aria-hidden="true"
                    >
                      {item.planet.symbol}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1C1814] truncate">
                        {item.planet.nameHi}
                        {item.planet.isRetrograde ? ' (वक्री)' : ''}{' '}
                        <span className="font-normal text-[#645B50]">
                          → {item.planet.rashiNameHi} राशि
                        </span>
                      </p>
                      <p className="text-xs text-[#645B50]">
                        {refMode === 'lagna' ? 'लग्न' : 'चन्द्र'} से{' '}
                        <strong className="font-mono tabular-nums text-[#1C1814]">
                          भाव {item.houseFromRef}
                        </strong>{' '}
                        · {item.houseDomainHi}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${st.textClass}`}
                    >
                      {item.favorability === 'uttam' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : item.favorability === 'madhyam' ? (
                        <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{st.labelHi}</span>
                    </span>
                    <p className="mt-0.5 text-[11px] font-mono tabular-nums text-[#645B50]">
                      {item.remainingShiftHi}
                    </p>
                  </div>
                </div>

                {/* Horizontal Sign Traversal Timeline Track (0° -> 30° into Next Rashi) */}
                <div className="mt-3">
                  <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-[#645B50] mb-1">
                    <span>
                      {item.planet.rashiNameHi} 0° ({item.planet.degreeFormatted})
                    </span>
                    <span>
                      {item.signProgressPct}% पार → {item.nextRashiNameHi}
                    </span>
                  </div>
                  <div className="relative h-2 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${item.signProgressPct}%`,
                        backgroundColor: st.barHex,
                      }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right 5 Columns: Selected Planet Immediate Life Impact Inspector */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
            <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-[#E4DDD1]">
              <div>
                <p className="text-xs font-medium text-[#B83B1D]">
                  तत्काल गोचर प्रभाव विश्लेषण
                </p>
                <h3 className="mt-1 font-display text-2xl text-[#1C1814] flex items-center gap-2">
                  <span className="font-mono text-xl text-[#B83B1D]" aria-hidden="true">
                    {selectedItem.planet.symbol}
                  </span>
                  <span>{selectedItem.planet.nameHi} गोचर</span>
                </h3>
              </div>

              <span
                className={`text-xs font-semibold shrink-0 ${selectedStyle.textClass}`}
              >
                {selectedStyle.labelHi}
              </span>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded">
                <dt className="text-[#645B50]">वर्तमान गोचर भाव</dt>
                <dd className="mt-1 font-mono text-sm font-bold tabular-nums text-[#1C1814]">
                  भाव {selectedItem.houseFromRef} ({selectedItem.planet.rashiNameHi})
                </dd>
              </div>
              <div className="p-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded">
                <dt className="text-[#645B50]">प्रभावित जीवन क्षेत्र</dt>
                <dd className="mt-1 text-sm font-medium text-[#1C1814]">
                  {selectedItem.houseDomainHi}
                </dd>
              </div>
              <div className="p-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded">
                <dt className="text-[#645B50]">गोचर अंश व नक्षत्र</dt>
                <dd className="mt-1 font-mono text-xs font-medium tabular-nums text-[#1C1814]">
                  {selectedItem.planet.degreeFormatted} · {selectedItem.planet.nakshatraNameHi}
                </dd>
              </div>
              <div className="p-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded">
                <dt className="text-[#645B50]">अगला राशि परिवर्तन</dt>
                <dd className="mt-1 text-xs font-medium text-[#1C1814]">
                  {selectedItem.nextRashiNameHi} ({selectedItem.remainingShiftHi})
                </dd>
              </div>
            </dl>

            <div className="mt-4 pt-3.5 border-t border-[#E4DDD1]">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1814]">
                <Compass className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                <span>आपके जीवन पर तत्काल प्रभाव</span>
              </div>
              <p className="mt-2 text-sm text-[#1C1814] leading-relaxed">
                {selectedItem.impactHi}
              </p>

              <div className="mt-4 pt-3 border-t border-[#E4DDD1] flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#645B50]">
                  अगले राशि प्रवेश का स्मरण सहेजें
                </span>
                <button
                  type="button"
                  onClick={() => handleExportSingleGocharIcs(selectedItem.key)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  {exportedKey === selectedItem.key ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#1B6B46] shrink-0" aria-hidden="true" />
                      <span className="text-[#1B6B46]">.ics सहेजा गया</span>
                    </>
                  ) : (
                    <>
                      <CalendarPlus className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                      <span>{selectedItem.planet.nameHi} गोचर (.ics)</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Mini 12-House Transit Occupancy Strip */}
          <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1814] mb-3">
              <Orbit className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span>१२ भावों में सप्तग्रह गोचर वितरण</span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
              {Array.from({ length: 12 }, (_, idx) => {
                const hNum = idx + 1;
                const occupants = transitItems.filter(
                  (t) => t.houseFromRef === hNum
                );
                const isSelectedHouse = selectedItem.houseFromRef === hNum;
                return (
                  <button
                    key={hNum}
                    type="button"
                    onClick={() => {
                      if (occupants.length > 0) {
                        setSelectedPlanetKey(occupants[0].key);
                      }
                    }}
                    disabled={occupants.length === 0}
                    className={`p-2 rounded border text-center transition-colors ${
                      isSelectedHouse
                        ? 'bg-[#FCEEE9] border-[#B83B1D] text-[#932D15]'
                        : occupants.length > 0
                        ? 'bg-[#FFFFFF] border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] cursor-pointer'
                        : 'bg-[#FAF8F4] border-[#E4DDD1]/70 text-[#645B50]/60 cursor-default'
                    }`}
                  >
                    <span className="block font-mono text-[10px] tabular-nums">
                      भाव {hNum}
                    </span>
                    <span className="block mt-1 font-mono text-xs font-semibold min-h-[16px]">
                      {occupants.length > 0
                        ? occupants.map((o) => o.planet.symbol).join(' ')
                        : '—'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 12-Month × 7-Planet Yearly Gochar Intensity Heatmap */}
      <GocharYearlyHeatmap
        baseRashiIdx={baseRashiIdx}
        refLabelHi={
          refMode === 'lagna'
            ? `${kundali.lagnaRashiNameHi} लग्न`
            : `${kundali.avakahada.janmaRashiHi} चन्द्र राशि`
        }
        selectedDate={selectedDate}
        city={birthCity}
      />

      <VedicSectionDeepAnalysis sectionId="gochar-timeline" variant="embedded" />
    </section>
  );
};
