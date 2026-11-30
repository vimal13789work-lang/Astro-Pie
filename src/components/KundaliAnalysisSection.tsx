import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  Compass,
  Copy,
  Download,
  HardDrive,
  ImageDown,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import {
  KundaliData,
  KundaliPlanetPosition,
  RASHI_NAMES_HI,
} from '../lib/vedicKundali';
import {
  KundaliExportFormat,
  downloadKundaliReport,
} from '../lib/kundaliReportExporter';
import { readOfflineEntry, writeOfflineEntry } from '../lib/offlineCache';
import { VedicSectionDeepAnalysis } from './VedicSectionDeepAnalysis';
import { GrahaPowerConjunctionSection } from './GrahaPowerConjunctionSection';
import {
  OfflineKundaliReading,
  buildOfflineKundaliReading,
} from '../lib/offlineContentGenerators';
import { PlanetaryAspectVisualizer } from './PlanetaryAspectVisualizer';
import { PitraDoshAnalysisSection } from './PitraDoshAnalysisSection';
import { JanamPatrikaExportModal } from './JanamPatrikaExportModal';
import { useUserProfile } from '../context/UserProfileContext';
import { useAppSettings } from '../context/AppSettingsContext';

interface KundaliAnalysisSectionProps {
  kundali?: KundaliData;
  onOpenRemediesDashboard?: () => void;
}

interface KundaliAIReading {
  headlineHi: string;
  personalityHi: string;
  careerWealthHi: string;
  relationshipsHi: string;
  wellnessBalanceHi: string;
  keyStrengthsHi: string[];
  simpleRemediesHi: string[];
  closingGuidanceHi: string;
}

// Authentic North Indian diamond geometry (400x400 viewBox)
const NORTH_HOUSE_POLYGONS: {
  house: number;
  points: string;
  rashiPos: [number, number];
  planetCenter: [number, number];
}[] = [
  { house: 1, points: '200,0 300,100 200,200 100,100', rashiPos: [200, 178], planetCenter: [200, 96] },
  { house: 2, points: '0,0 200,0 100,100', rashiPos: [100, 82], planetCenter: [100, 38] },
  { house: 3, points: '0,0 100,100 0,200', rashiPos: [78, 105], planetCenter: [36, 102] },
  { house: 4, points: '100,100 200,200 100,300 0,200', rashiPos: [176, 205], planetCenter: [96, 200] },
  { house: 5, points: '0,200 100,300 0,400', rashiPos: [78, 305], planetCenter: [36, 302] },
  { house: 6, points: '0,400 100,300 200,400', rashiPos: [100, 326], planetCenter: [100, 366] },
  { house: 7, points: '200,200 300,300 200,400 100,300', rashiPos: [200, 228], planetCenter: [200, 304] },
  { house: 8, points: '200,400 300,300 400,400', rashiPos: [300, 326], planetCenter: [300, 366] },
  { house: 9, points: '400,200 400,400 300,300', rashiPos: [322, 305], planetCenter: [364, 302] },
  { house: 10, points: '300,100 400,200 300,300 200,200', rashiPos: [224, 205], planetCenter: [304, 200] },
  { house: 11, points: '400,0 400,200 300,100', rashiPos: [322, 105], planetCenter: [364, 102] },
  { house: 12, points: '200,0 400,0 300,100', rashiPos: [300, 82], planetCenter: [300, 38] },
];

// South Indian fixed-sign grid coordinates (4x4 grid, 12 perimeter cells)
const SOUTH_SIGN_CELLS: { rashiIndex: number; col: number; row: number }[] = [
  { rashiIndex: 11, col: 0, row: 0 }, // Meena
  { rashiIndex: 0, col: 1, row: 0 },  // Mesha
  { rashiIndex: 1, col: 2, row: 0 },  // Vrishabha
  { rashiIndex: 2, col: 3, row: 0 },  // Mithuna
  { rashiIndex: 3, col: 3, row: 1 },  // Karka
  { rashiIndex: 4, col: 3, row: 2 },  // Simha
  { rashiIndex: 5, col: 3, row: 3 },  // Kanya
  { rashiIndex: 6, col: 2, row: 3 },  // Tula
  { rashiIndex: 7, col: 1, row: 3 },  // Vrishchika
  { rashiIndex: 8, col: 0, row: 3 },  // Dhanu
  { rashiIndex: 9, col: 0, row: 2 },  // Makara
  { rashiIndex: 10, col: 0, row: 1 }, // Kumbha
];

function formatPlanetTag(p: KundaliPlanetPosition): string {
  const retro = p.isRetrograde && p.key !== 'rahu' && p.key !== 'ketu' ? '(व)' : '';
  const dignityMark = p.dignity === 'exalted' ? '↑' : p.dignity === 'debilitated' ? '↓' : '';
  return `${p.shortHi}${retro}${dignityMark}`;
}

function splitPlanetRows(planets: KundaliPlanetPosition[], perRow = 2): string[] {
  const tags = planets.map(formatPlanetTag);
  const rows: string[] = [];
  for (let i = 0; i < tags.length; i += perRow) {
    rows.push(tags.slice(i, i + perRow).join(' '));
  }
  return rows;
}

function getDignityColorClass(dignity: KundaliPlanetPosition['dignity']): string {
  if (dignity === 'exalted' || dignity === 'own') return 'text-[#1B6B46] font-medium';
  if (dignity === 'debilitated' || dignity === 'enemy') return 'text-[#9F2B2B]';
  return 'text-[#645B50]';
}

export const KundaliAnalysisSection: React.FC<KundaliAnalysisSectionProps> = ({
  kundali: kundaliProp,
  onOpenRemediesDashboard,
}) => {
  const {
    kundali: contextKundali,
    profile,
    doshReport,
    yogasReport,
    dasha,
    ashtakavargaReport,
  } = useUserProfile();
  const { isOnline, refreshCacheStats, trackUsageEvent, onOpenSettings } =
    useAppSettings();
  const kundali = kundaliProp ?? contextKundali;
  const isContextKundali = !kundaliProp || kundaliProp === contextKundali;

  const [chartStyle, setChartStyle] = useState<'north' | 'south'>('north');
  const [chartDivision, setChartDivision] = useState<'D1' | 'D9'>('D1');
  const [activeSubTab, setActiveSubTab] = useState<'chart' | 'planets' | 'aspects' | 'yogas' | 'reading'>('chart');
  const [selectedHouseNum, setSelectedHouseNum] = useState<number>(1);
  const [isPatrikaModalOpen, setIsPatrikaModalOpen] = useState(false);

  // Offline-first personalized reading state (persisted permanently on local machine)
  const [reading, setReading] = useState<OfflineKundaliReading | null>(null);
  const [readingOrigin, setReadingOrigin] = useState<'cached-online' | 'local-offline'>('local-offline');
  const [readingProfileKey, setReadingProfileKey] = useState<string>('');
  const [isLoadingReading, setIsLoadingReading] = useState(false);
  const [readingError, setReadingError] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<KundaliExportFormat | null>(null);
  const [exportFeedback, setExportFeedback] = useState<{
    type: 'success' | 'error';
    textHi: string;
  } | null>(null);

  const handleDownloadKundali = async (format: KundaliExportFormat) => {
    setExportingFormat(format);
    setExportFeedback(null);
    try {
      await downloadKundaliReport(kundali, format, chartStyle);
      setExportFeedback({
        type: 'success',
        textHi:
          format === 'pdf'
            ? 'कुंडली PDF रिपोर्ट डाउनलोड हो गई।'
            : 'कुंडली PNG छवि डाउनलोड हो गई।',
      });
      window.setTimeout(() => setExportFeedback(null), 3500);
    } catch {
      setExportFeedback({
        type: 'error',
        textHi: 'रिपोर्ट डाउनलोड करने में त्रुटि आई। कृपया पुनः प्रयास करें।',
      });
    } finally {
      setExportingFormat(null);
    }
  };

  const currentProfileKey = `${kundali.birthDateStr}|${kundali.birthTimeStr}|${kundali.city.id}`;
  const isReadingStale = reading !== null && readingProfileKey !== currentProfileKey;

  // Automatically hydrate from local machine cache whenever birth profile changes (ZERO API calls)
  useEffect(() => {
    const cached = readOfflineEntry<OfflineKundaliReading>('kundali_reading', currentProfileKey);
    if (cached) {
      setReading(cached.data);
      setReadingOrigin(cached.origin === 'online' ? 'cached-online' : 'local-offline');
      setReadingProfileKey(currentProfileKey);
      setReadingError(null);
      if (activeSubTab === 'reading') {
        trackUsageEvent(
          'kundali_reading',
          cached.origin === 'online' ? 'offline-cache' : 'local-engine',
          currentProfileKey
        );
      }
    } else if (activeSubTab === 'reading') {
      // Immediately render authentic local offline reading so user never waits or spends tokens
      setReading(buildOfflineKundaliReading(kundali));
      setReadingOrigin('local-offline');
      setReadingProfileKey(currentProfileKey);
      setReadingError(null);
      trackUsageEvent('kundali_reading', 'local-engine', currentProfileKey);
    } else {
      setReading(null);
      setReadingProfileKey('');
    }
  }, [activeSubTab, currentProfileKey, kundali, trackUsageEvent]);

  const activeHousesForSvg =
    chartDivision === 'D1'
      ? kundali.houses.map((h) => ({
          houseNumber: h.houseNumber,
          rashiIndex: h.rashiIndex,
          rashiNumber: h.rashiNumber,
          rashiNameHi: h.rashiNameHi,
          planets: h.planets,
        }))
      : kundali.navamshaHouses;

  const selectedHouseDetail = kundali.houses[selectedHouseNum - 1] ?? kundali.houses[0];
  const selectedNavamshaDetail = kundali.navamshaHouses[selectedHouseNum - 1] ?? kundali.navamshaHouses[0];

  const activeShubhYogas = kundali.yogasAndChecks.filter((y) => y.present);

  const handleGenerateReading = async (refresh = false) => {
    setReadingError(null);

    // 1. Always check local machine cache first unless explicitly refreshing online
    if (!refresh) {
      const cached = readOfflineEntry<OfflineKundaliReading>('kundali_reading', currentProfileKey);
      if (cached && cached.origin === 'online') {
        setReading(cached.data);
        setReadingOrigin('cached-online');
        setReadingProfileKey(currentProfileKey);
        trackUsageEvent('kundali_reading', 'offline-cache', currentProfileKey);
        return;
      }
    }

    // 2. In Offline mode, compute rich personalized reading 100% locally (0 tokens)
    if (!isOnline) {
      const localReading = buildOfflineKundaliReading(kundali);
      setReading(localReading);
      setReadingOrigin('local-offline');
      setReadingProfileKey(currentProfileKey);
      trackUsageEvent('kundali_reading', 'local-engine', currentProfileKey);
      return;
    }

    // 3. Online mode: fetch once and store permanently on the local machine
    setIsLoadingReading(true);
    try {
      const planetSummary = kundali.planets
        .map(
          (p) =>
            `${p.nameHi}: भाव ${p.house} (${p.rashiNameHi} ${p.degreeFormatted}, ${p.dignityLabelHi.split(' ')[0]}${
              p.isRetrograde && p.key !== 'rahu' && p.key !== 'ketu' ? ', वक्री' : ''
            })`
        )
        .join('; ');

      const res = await fetch('/api/kundali-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: kundali.name,
          birthDateStr: kundali.birthDateStr,
          birthTimeStr: kundali.birthTimeStr,
          cityNameHi: kundali.city.nameHi,
          lagnaRashiHi: kundali.lagnaRashiNameHi,
          lagnaLordHi: kundali.avakahada.lagnaLordHi,
          janmaRashiHi: kundali.avakahada.janmaRashiHi,
          janmaNakshatraHi: kundali.avakahada.janmaNakshatraHi,
          janmaPada: kundali.avakahada.janmaPada,
          planetSummary,
          activeYogas: activeShubhYogas.map((y) => y.nameHi).join(', '),
          manglikStatus: kundali.manglik.statusLabelHi,
          sadeSatiStatus: kundali.sadeSati.statusLabelHi,
          refresh,
        }),
      });

      const data = (await res.json()) as { analysis?: OfflineKundaliReading; error?: string };
      if (!res.ok || !data.analysis) {
        throw new Error(data.error || 'जन्म कुंडली विश्लेषण प्राप्त करने में त्रुटि आई।');
      }

      writeOfflineEntry('kundali_reading', currentProfileKey, data.analysis, 'online');
      refreshCacheStats();
      trackUsageEvent('kundali_reading', 'api', `${currentProfileKey}|${refresh ? Date.now() : 'fetch'}`);
      setReading(data.analysis);
      setReadingOrigin('cached-online');
      setReadingProfileKey(currentProfileKey);
    } catch (err) {
      setReading((prev) => prev ?? buildOfflineKundaliReading(kundali));
      setReadingProfileKey(currentProfileKey);
      setReadingError(
        err instanceof Error ? err.message : 'ऑनलाइन सेवा उपलब्ध नहीं है — स्थानीय कुंडली विश्लेषण दिखाया जा रहा है।'
      );
    } finally {
      setIsLoadingReading(false);
    }
  };

  const handleCopyKundaliSummary = async () => {
    const lines = [
      `सूर्य पंचांग — जन्म कुंडली सारांश${kundali.name ? ` (${kundali.name})` : ''}`,
      `जन्म विवरण: ${kundali.birthDateStr}, समय ${kundali.birthTimeStr}, स्थान ${kundali.city.nameHi}`,
      `लग्न: ${kundali.lagnaRashiNameHi} (${kundali.avakahada.lagnaDegreeFormatted}, लग्नेश: ${kundali.avakahada.lagnaLordHi})`,
      `जन्म राशि: ${kundali.avakahada.janmaRashiHi} | नक्षत्र: ${kundali.avakahada.janmaNakshatraHi} (चरण ${kundali.avakahada.janmaPada}, नामाक्षर: ${kundali.avakahada.nameSyllableHi})`,
      `मांगलिक स्थिति: ${kundali.manglik.statusLabelHi} | शनि गोचर: ${kundali.sadeSati.statusLabelHi}`,
      activeShubhYogas.length > 0
        ? `सक्रिय शुभ योग: ${activeShubhYogas.map((y) => y.nameHi).join(', ')}`
        : '',
      '',
      'नवग्रह स्थिति:',
      ...kundali.planets.map(
        (p) => `• ${p.nameHi}: भाव ${p.house} — ${p.rashiNameHi} (${p.degreeFormatted}), ${p.nakshatraNameHi}`
      ),
    ].filter(Boolean);

    if (reading && !isReadingStale) {
      lines.push(
        '',
        `विश्लेषण: ${reading.headlineHi}`,
        `व्यक्तित्व: ${reading.personalityHi}`,
        `कार्य व धन: ${reading.careerWealthHi}`,
        `संबंध: ${reading.relationshipsHi}`
      );
    }

    const text = lines.join('\n');
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <section
      id="janam-kundali"
      aria-labelledby="kundali-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-8"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            01. वैदिक जन्म कुंडली एवं ग्रह विश्लेषण
          </p>
          <h2
            id="kundali-heading"
            className="mt-1 font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug"
          >
            जन्म कुंडली विश्लेषण (लग्न, नवांश व सरल फल)
          </h2>
          <p className="mt-1.5 text-sm text-[#645B50] max-w-2xl leading-relaxed">
            लाहिड़ी चित्रपक्ष अयनांश पर आधारित लग्न कुंडली (D1), नवांश चक्र (D9), नवग्रह स्थिति, ग्रह दृष्टि चक्र, अवकहड़ा विवरण और सरल हिंदी फल देखें।
          </p>
        </div>

        <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPatrikaModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>संपूर्ण जन्म पत्रिका (PDF)</span>
            </button>

            <button
              type="button"
              disabled={exportingFormat !== null}
              onClick={() => void handleDownloadKundali('png')}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] disabled:opacity-60 text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ImageDown className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span>{exportingFormat === 'png' ? 'छवि बन रही है…' : 'छवि (PNG)'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyKundaliSummary()}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedSummary ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#1B6B46]" aria-hidden="true" />
                  <span className="text-[#1B6B46]">कॉपी हुआ</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                  <span>सारांश कॉपी</span>
                </>
              )}
            </button>
          </div>

          {exportFeedback && (
            <p
              aria-live="polite"
              className={`text-xs font-medium ${
                exportFeedback.type === 'success' ? 'text-[#1B6B46]' : 'text-[#9F2B2B]'
              }`}
            >
              {exportFeedback.textHi}
            </p>
          )}
        </div>
      </div>

      {/* Sub-Tabs for Clean, Scannable Kundali Exploration */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="कुंडली विवरण विभाग"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F3EFE7] rounded-md"
        >
          {(
            [
              { id: 'chart', labelHi: 'कुंडली चक्र व भाव' },
              { id: 'planets', labelHi: 'नवग्रह स्थिति' },
              { id: 'aspects', labelHi: 'ग्रह दृष्टि चक्र' },
              { id: 'yogas', labelHi: 'योग, दोष व अवकाहड़ा' },
              { id: 'reading', labelHi: 'विस्तृत कुंडली फल' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeSubTab === tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                activeSubTab === tab.id
                  ? 'bg-[#FFFFFF] text-[#1C1814] shadow-xs'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              {tab.labelHi}
            </button>
          ))}
        </div>

        {activeSubTab === 'chart' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-1 bg-[#F3EFE7] rounded-md">
              <button
                type="button"
                onClick={() => setChartDivision('D1')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  chartDivision === 'D1'
                    ? 'bg-[#FFFFFF] text-[#B83B1D]'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                लग्न (D1)
              </button>
              <button
                type="button"
                onClick={() => setChartDivision('D9')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  chartDivision === 'D9'
                    ? 'bg-[#FFFFFF] text-[#B83B1D]'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                नवांश (D9)
              </button>
            </div>

            <div className="inline-flex items-center p-1 bg-[#F3EFE7] rounded-md">
              <button
                type="button"
                onClick={() => setChartStyle('north')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  chartStyle === 'north'
                    ? 'bg-[#FFFFFF] text-[#1C1814]'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                उत्तर भारतीय
              </button>
              <button
                type="button"
                onClick={() => setChartStyle('south')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  chartStyle === 'south'
                    ? 'bg-[#FFFFFF] text-[#1C1814]'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                दक्षिण भारतीय
              </button>
            </div>
          </div>
        )}
      </div>

      {/* TAB 1: INTERACTIVE KUNDALI CHART + PLAIN-HINDI HOUSE INSPECTOR */}
      {activeSubTab === 'chart' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 6 Columns: Interactive North / South Indian SVG Chart */}
          <div className="lg:col-span-6 flex flex-col items-center">
            <div className="w-full max-w-[420px] bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg p-3 sm:p-4">
              {chartStyle === 'north' ? (
                <svg
                  viewBox="0 0 400 400"
                  role="img"
                  aria-label={
                    chartDivision === 'D1'
                      ? 'उत्तर भारतीय लग्न कुंडली चक्र'
                      : 'उत्तर भारतीय नवांश कुंडली चक्र'
                  }
                  className="w-full h-auto select-none"
                >
                  <rect
                    x="1"
                    y="1"
                    width="398"
                    height="398"
                    fill="#FAF8F4"
                    stroke="#B8A992"
                    strokeWidth="2"
                  />
                  {NORTH_HOUSE_POLYGONS.map((poly) => {
                    const houseObj = activeHousesForSvg[poly.house - 1];
                    const isSelected = selectedHouseNum === poly.house;
                    const planetRows = splitPlanetRows(houseObj.planets, poly.house === 1 || poly.house === 4 || poly.house === 7 || poly.house === 10 ? 3 : 2);
                    const startY =
                      poly.planetCenter[1] - ((planetRows.length - 1) * 16) / 2;

                    return (
                      <g
                        key={poly.house}
                        onClick={() => setSelectedHouseNum(poly.house)}
                        className="cursor-pointer"
                        role="button"
                        tabIndex={0}
                        aria-label={`भाव ${poly.house} — ${houseObj.rashiNameHi} राशि`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedHouseNum(poly.house);
                          }
                        }}
                      >
                        <polygon
                          points={poly.points}
                          fill={isSelected ? '#F3E5DC' : '#FAF8F4'}
                          stroke={isSelected ? '#B83B1D' : '#C8BCA8'}
                          strokeWidth={isSelected ? 2 : 1.25}
                          className="transition-colors hover:fill-[#F3EFE7]"
                        />

                        {/* Lagna marker in House 1 */}
                        {poly.house === 1 && (
                          <text
                            x={200}
                            y={30}
                            textAnchor="middle"
                            fill="#B83B1D"
                            fontSize="11"
                            fontWeight="600"
                          >
                            {chartDivision === 'D1' ? 'लग्न' : 'नवांश'}
                          </text>
                        )}

                        {/* Rashi Number (1..12) */}
                        <text
                          x={poly.rashiPos[0]}
                          y={poly.rashiPos[1]}
                          textAnchor="middle"
                          fill={isSelected ? '#B83B1D' : '#7A6F62'}
                          fontSize="12"
                          fontWeight="600"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          {houseObj.rashiNumber}
                        </text>

                        {/* Planet Abbreviations */}
                        {planetRows.map((rowStr, idx) => (
                          <text
                            key={idx}
                            x={poly.planetCenter[0]}
                            y={startY + idx * 17}
                            textAnchor="middle"
                            fill="#1C1814"
                            fontSize="13"
                            fontWeight="600"
                          >
                            {rowStr}
                          </text>
                        ))}
                      </g>
                    );
                  })}
                </svg>
              ) : (
                <svg
                  viewBox="0 0 400 400"
                  role="img"
                  aria-label={
                    chartDivision === 'D1'
                      ? 'दक्षिण भारतीय लग्न कुंडली चक्र'
                      : 'दक्षिण भारतीय नवांश कुंडली चक्र'
                  }
                  className="w-full h-auto select-none"
                >
                  <rect
                    x="1"
                    y="1"
                    width="398"
                    height="398"
                    fill="#FAF8F4"
                    stroke="#B8A992"
                    strokeWidth="2"
                  />
                  {/* Center Info Box */}
                  <rect
                    x="100"
                    y="100"
                    width="200"
                    height="200"
                    fill="#F3EFE7"
                    stroke="#C8BCA8"
                    strokeWidth="1.25"
                  />
                  <text x="200" y="178" textAnchor="middle" fill="#B83B1D" fontSize="14" fontWeight="600">
                    {chartDivision === 'D1' ? 'लग्न कुंडली (D1)' : 'नवांश कुंडली (D9)'}
                  </text>
                  <text x="200" y="204" textAnchor="middle" fill="#1C1814" fontSize="13" fontWeight="600">
                    {chartDivision === 'D1'
                      ? `${kundali.lagnaRashiNameHi} लग्न`
                      : `${kundali.navamshaLagnaRashiNameHi} नवांश`}
                  </text>
                  <text x="200" y="228" textAnchor="middle" fill="#645B50" fontSize="11">
                    चन्द्र राशि: {kundali.avakahada.janmaRashiHi}
                  </text>

                  {SOUTH_SIGN_CELLS.map((cell) => {
                    const matchedHouse = activeHousesForSvg.find(
                      (h) => h.rashiIndex === cell.rashiIndex
                    )!;
                    const x = cell.col * 100;
                    const y = cell.row * 100;
                    const isSelected = selectedHouseNum === matchedHouse.houseNumber;
                    const isLagnaCell = matchedHouse.houseNumber === 1;
                    const rows = splitPlanetRows(matchedHouse.planets, 2);

                    return (
                      <g
                        key={cell.rashiIndex}
                        onClick={() => setSelectedHouseNum(matchedHouse.houseNumber)}
                        className="cursor-pointer"
                        role="button"
                        tabIndex={0}
                        aria-label={`${RASHI_NAMES_HI[cell.rashiIndex]} — भाव ${matchedHouse.houseNumber}`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedHouseNum(matchedHouse.houseNumber);
                          }
                        }}
                      >
                        <rect
                          x={x}
                          y={y}
                          width="100"
                          height="100"
                          fill={isSelected ? '#F3E5DC' : '#FAF8F4'}
                          stroke={isSelected ? '#B83B1D' : '#C8BCA8'}
                          strokeWidth={isSelected ? 2 : 1.25}
                        />
                        {isLagnaCell && (
                          <line
                            x1={x}
                            y1={y + 20}
                            x2={x + 20}
                            y2={y}
                            stroke="#B83B1D"
                            strokeWidth="1.75"
                          />
                        )}
                        <text
                          x={x + 8}
                          y={y + 18}
                          fill={isLagnaCell ? '#B83B1D' : '#7A6F62'}
                          fontSize="10"
                          fontWeight="600"
                        >
                          {RASHI_NAMES_HI[cell.rashiIndex]}
                        </text>
                        <text
                          x={x + 92}
                          y={y + 18}
                          textAnchor="end"
                          fill="#7A6F62"
                          fontSize="10"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          भा.{matchedHouse.houseNumber}
                        </text>
                        {rows.map((rStr, i) => (
                          <text
                            key={i}
                            x={x + 50}
                            y={y + 46 + i * 18}
                            textAnchor="middle"
                            fill="#1C1814"
                            fontSize="12.5"
                            fontWeight="600"
                          >
                            {rStr}
                          </text>
                        ))}
                      </g>
                    );
                  })}
                </svg>
              )}
            </div>

            <p className="mt-3 text-xs text-[#645B50] text-center leading-relaxed">
              किसी भी भाव पर क्लिक करें और उसका सरल हिंदी अर्थ दाईं ओर पढ़ें · संकेत: <span className="font-medium text-[#1C1814]">(व)</span> वक्री, <span className="font-medium text-[#1B6B46]">↑</span> उच्च, <span className="font-medium text-[#9F2B2B]">↓</span> नीच
            </p>
          </div>

          {/* Right 6 Columns: Interactive Easy-to-Understand House Inspector */}
          <div className="lg:col-span-6 space-y-5">
            <div className="bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg p-5">
              <div className="flex items-center justify-between gap-3 text-xs text-[#645B50]">
                <span>चयनित भाव परिचय · भाव {selectedHouseDetail.houseNumber} / 12</span>
                <span className="font-medium text-[#B83B1D]">
                  {chartDivision === 'D1'
                    ? `${selectedHouseDetail.rashiNameHi} राशि (स्वामी: ${selectedHouseDetail.lordHi})`
                    : `नवांश राशि: ${selectedNavamshaDetail.rashiNameHi}`}
                </span>
              </div>

              <h3 className="mt-2 font-display text-xl text-[#1C1814]">
                {selectedHouseDetail.titleHi}
              </h3>
              <p className="mt-1 text-xs font-medium text-[#B83B1D]">
                मुख्य जीवन क्षेत्र: {selectedHouseDetail.domainHi}
              </p>

              <p className="mt-3 text-sm text-[#1C1814] leading-relaxed">
                {selectedHouseDetail.beginnerDescHi}
              </p>

              <div className="mt-4 pt-4 border-t border-[#E4DDD1]">
                <p className="text-xs font-medium text-[#645B50]">
                  {chartDivision === 'D1' ? 'आपकी कुंडली में इस भाव की स्थिति' : 'नवांश (D9) में इस भाव के ग्रह'}
                </p>
                {chartDivision === 'D1' ? (
                  <>
                    <p className="mt-1.5 text-sm text-[#1C1814] leading-relaxed">
                      {selectedHouseDetail.houseSummaryHi}
                    </p>
                    {selectedHouseDetail.planets.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {selectedHouseDetail.planets.map((p) => (
                          <div
                            key={p.key}
                            className="flex flex-wrap items-center justify-between gap-2 py-2 px-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded text-xs"
                          >
                            <span className="font-semibold text-[#1C1814]">
                              {p.symbol} {p.nameHi}
                              {p.isRetrograde && p.key !== 'rahu' && p.key !== 'ketu' ? ' (वक्री)' : ''}
                              {p.isCombust ? ' · अस्त' : ''}
                            </span>
                            <span className="font-mono tabular-nums text-[#645B50]">
                              {p.rashiNameHi} {p.degreeFormatted} · {p.nakshatraNameHi} (पा.{p.nakshatraPada})
                            </span>
                            <span className={getDignityColorClass(p.dignity)}>
                              {p.dignityLabelHi}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="mt-2 text-sm text-[#1C1814]">
                    {selectedNavamshaDetail.planets.length > 0 ? (
                      <p>
                        नवांश के {selectedNavamshaDetail.houseNumber}वें भाव ({selectedNavamshaDetail.rashiNameHi}) में{' '}
                        <strong>
                          {selectedNavamshaDetail.planets.map((p) => p.nameHi).join(', ')}
                        </strong>{' '}
                        स्थित हैं। नवांश कुंडली दांपत्य सामंजस्य और ग्रहों के आंतरिक बल को दर्शाती है।
                      </p>
                    ) : (
                      <p className="text-[#645B50]">
                        नवांश चक्र के इस भाव ({selectedNavamshaDetail.rashiNameHi}) में कोई ग्रह स्थित नहीं है।
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Quick 12-House Selector Strip */}
              <div className="mt-5 pt-4 border-t border-[#E4DDD1]">
                <p className="text-xs text-[#645B50] mb-2">अन्य भाव सीधे चुनें:</p>
                <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                  {kundali.houses.map((h) => (
                    <button
                      key={h.houseNumber}
                      type="button"
                      onClick={() => setSelectedHouseNum(h.houseNumber)}
                      className={`py-1.5 min-h-[34px] text-xs font-mono tabular-nums rounded border transition-colors cursor-pointer ${
                        selectedHouseNum === h.houseNumber
                          ? 'bg-[#B83B1D] text-[#FAF8F4] border-[#B83B1D] font-semibold'
                          : 'bg-[#FFFFFF] text-[#1C1814] border-[#E4DDD1] hover:border-[#B83B1D]'
                      }`}
                    >
                      {h.houseNumber}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick CTA to jump to Personalized Hindi Reading */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 bg-[#F3EFE7] border border-[#E4DDD1] rounded-lg">
              <div>
                <p className="text-sm font-semibold text-[#1C1814]">
                  व्यक्तित्व, करियर, विवाह व सरल उपाय जानें
                </p>
                <p className="text-xs text-[#645B50] mt-0.5">
                  इन सभी ग्रह स्थितियों का सरल हिंदी में पूर्ण विश्लेषण पढ़ें।
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveSubTab('reading');
                  if (!reading || isReadingStale) {
                    void handleGenerateReading(false);
                  }
                }}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-medium text-[#FAF8F4] bg-[#B83B1D] hover:bg-[#932D15] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>सरल कुंडली फल पढ़ें</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: COMPLETE NAVAGRAHA TABLE WITH BEGINNER LEGEND */}
      {activeSubTab === 'planets' && (
        <div className="mt-6">
          <div className="overflow-x-auto border border-[#E4DDD1] rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F3EFE7] border-b border-[#E4DDD1] text-xs text-[#645B50]">
                  <th className="py-3 px-4 font-semibold">ग्रह</th>
                  <th className="py-3 px-4 font-semibold">राशि</th>
                  <th className="py-3 px-4 font-semibold">अंश (निरयण)</th>
                  <th className="py-3 px-4 font-semibold">भाव</th>
                  <th className="py-3 px-4 font-semibold">नक्षत्र (चरण)</th>
                  <th className="py-3 px-4 font-semibold">नवांश (D9)</th>
                  <th className="py-3 px-4 font-semibold">स्थिति / बल</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DDD1]">
                {/* Lagna Reference Row */}
                <tr className="bg-[#FAF8F4]">
                  <td className="py-3 px-4 font-semibold text-[#B83B1D]">लग्न (Asc)</td>
                  <td className="py-3 px-4 font-medium text-[#1C1814]">{kundali.lagnaRashiNameHi}</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-[#1C1814]">
                    {kundali.avakahada.lagnaDegreeFormatted}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-[#1C1814]">1</td>
                  <td className="py-3 px-4 text-[#645B50]">
                    {kundali.lagnaNakshatraHi} ({kundali.lagnaPada})
                  </td>
                  <td className="py-3 px-4 text-[#645B50]">{kundali.navamshaLagnaRashiNameHi}</td>
                  <td className="py-3 px-4 text-xs text-[#645B50]">
                    स्वामी: {kundali.avakahada.lagnaLordHi}
                  </td>
                </tr>

                {kundali.planets.map((p) => (
                  <tr key={p.key} className="hover:bg-[#FAF8F4] transition-colors">
                    <td className="py-3 px-4 font-medium text-[#1C1814] whitespace-nowrap">
                      <span className="mr-1.5 text-[#B83B1D]" aria-hidden="true">
                        {p.symbol}
                      </span>
                      {p.nameHi}
                      {p.isRetrograde && p.key !== 'rahu' && p.key !== 'ketu' && (
                        <span className="ml-1.5 text-xs text-[#B83B1D]">(वक्री)</span>
                      )}
                      {p.isCombust && (
                        <span className="ml-1.5 text-xs text-[#9F2B2B]">(अस्त)</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#1C1814] whitespace-nowrap">{p.rashiNameHi}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[#1C1814] whitespace-nowrap">
                      {p.degreeFormatted}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[#1C1814]">भाव {p.house}</td>
                    <td className="py-3 px-4 text-[#645B50] whitespace-nowrap">
                      {p.nakshatraNameHi} (पा.{p.nakshatraPada})
                    </td>
                    <td className="py-3 px-4 text-[#645B50] whitespace-nowrap">
                      {p.navamshaRashiNameHi}
                    </td>
                    <td className={`py-3 px-4 text-xs whitespace-nowrap ${getDignityColorClass(p.dignity)}`}>
                      {p.dignityLabelHi}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Beginner-Friendly Legend */}
          <div className="mt-4 p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-[#645B50]">
            <p>
              <strong className="text-[#1B6B46]">उच्च / स्वराशि:</strong> ग्रह अपनी प्रिय राशि में है और सकारात्मक फल देने में समर्थ है।
            </p>
            <p>
              <strong className="text-[#1C1814]">वक्री (Retrograde):</strong> ग्रह पृथ्वी से उलटी गति में प्रतीत होता है — भीतर से गहरा फल देता है।
            </p>
            <p>
              <strong className="text-[#9F2B2B]">अस्त (Combust):</strong> सूर्य के अत्यंत निकट होने से ग्रह का बाहरी प्रभाव सौम्य पड़ जाता है।
            </p>
            <p>
              <strong className="text-[#1C1814]">नवांश (D9):</strong> कुंडली का सूक्ष्म चक्र जो ग्रह की वास्तविक आंतरिक शक्ति दर्शाता है।
            </p>
          </div>
        </div>
      )}

      {/* TAB 3: PLANETARY ASPECTS (GRAHA DRISHTI) 360° VISUALIZATION */}
      {activeSubTab === 'aspects' && <PlanetaryAspectVisualizer kundali={kundali} />}

      {/* TAB 4: SHUBH YOGAS, MANGLIK, LIVE SADE SATI & AVAKAHADA CHAKRA */}
      {activeSubTab === 'yogas' && (
        <div className="mt-6 space-y-6">
          {/* Manglik & Current Saturn Transit Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[kundali.manglik, kundali.sadeSati].map((check) => (
              <div
                key={check.id}
                className="p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-[#645B50]">
                  <span>{check.nameHi}</span>
                  <span
                    className={`font-semibold ${
                      check.present ? 'text-[#B83B1D]' : 'text-[#1B6B46]'
                    }`}
                  >
                    {check.statusLabelHi}
                  </span>
                </div>
                <p className="mt-2.5 text-sm text-[#1C1814] leading-relaxed">
                  {check.explanationHi}
                </p>
                <p className="mt-3 pt-3 border-t border-[#E4DDD1] text-xs text-[#645B50] leading-relaxed">
                  <strong className="text-[#1C1814]">सरल सुझाव:</strong> {check.adviceHi}
                </p>
              </div>
            ))}
          </div>

          {/* Classical Shubh Yogas */}
          <div>
            <h3 className="text-sm font-semibold text-[#1C1814] mb-3 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#B83B1D]" aria-hidden="true" />
              <span>प्रमुख वैदिक योग जाँच ({activeShubhYogas.length} सक्रिय)</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {kundali.yogasAndChecks.map((yoga) => (
                <div
                  key={yoga.id}
                  className={`p-4 rounded-lg border ${
                    yoga.present
                      ? 'bg-[#FFFFFF] border-[#CBBBA0]'
                      : 'bg-[#FAF8F4] border-[#E4DDD1]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-[#1C1814]">{yoga.nameHi}</h4>
                    <span
                      className={`text-xs font-medium ${
                        yoga.present ? 'text-[#1B6B46]' : 'text-[#645B50]'
                      }`}
                    >
                      {yoga.statusLabelHi}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[#645B50] leading-relaxed">
                    {yoga.explanationHi}
                  </p>
                  <p className="mt-2 text-xs text-[#1C1814] leading-relaxed">
                    {yoga.adviceHi}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Avakahada Chakra Table */}
          <div className="pt-4 border-t border-[#E4DDD1]">
            <h3 className="text-sm font-semibold text-[#1C1814] mb-3 flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#B83B1D]" aria-hidden="true" />
              <span>अवकाहड़ा चक्र (जन्म परिचय विवरण)</span>
            </h3>
            <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg p-4 text-xs">
              <div>
                <dt className="text-[#645B50]">लग्न / लग्नेश</dt>
                <dd className="mt-1 font-semibold text-[#1C1814]">
                  {kundali.avakahada.lagnaRashiHi} ({kundali.avakahada.lagnaLordHi})
                </dd>
              </div>
              <div>
                <dt className="text-[#645B50]">जन्म राशि / राशि स्वामी</dt>
                <dd className="mt-1 font-semibold text-[#1C1814]">
                  {kundali.avakahada.janmaRashiHi} ({kundali.avakahada.janmaRashiLordHi})
                </dd>
              </div>
              <div>
                <dt className="text-[#645B50]">नक्षत्र व चरण</dt>
                <dd className="mt-1 font-semibold text-[#1C1814]">
                  {kundali.avakahada.janmaNakshatraHi} · चरण {kundali.avakahada.janmaPada}
                </dd>
              </div>
              <div>
                <dt className="text-[#645B50]">पारंपरिक नामाक्षर</dt>
                <dd className="mt-1 font-semibold text-[#B83B1D] text-sm">
                  “{kundali.avakahada.nameSyllableHi}”
                </dd>
              </div>
              <div>
                <dt className="text-[#645B50]">पाया</dt>
                <dd className="mt-1 font-semibold text-[#1C1814]">{kundali.avakahada.payaHi}</dd>
              </div>
              <div>
                <dt className="text-[#645B50]">गण</dt>
                <dd className="mt-1 font-semibold text-[#1C1814]">{kundali.avakahada.ganaHi}</dd>
              </div>
              <div>
                <dt className="text-[#645B50]">नाड़ी</dt>
                <dd className="mt-1 font-semibold text-[#1C1814]">{kundali.avakahada.nadiHi}</dd>
              </div>
              <div>
                <dt className="text-[#645B50]">वर्ण</dt>
                <dd className="mt-1 font-semibold text-[#1C1814]">{kundali.avakahada.varnaHi}</dd>
              </div>
              <div>
                <dt className="text-[#645B50]">तत्व</dt>
                <dd className="mt-1 font-semibold text-[#1C1814]">{kundali.avakahada.tattvaHi}</dd>
              </div>
              <div>
                <dt className="text-[#645B50]">योनि · अयनांश</dt>
                <dd className="mt-1 font-semibold text-[#1C1814]">
                  {kundali.avakahada.yoniHi} · <span className="font-mono tabular-nums">{kundali.ayanamsaFormatted}</span>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {/* TAB 4: ON-DEMAND DETAILED PERSONALIZED HINDI READING */}
      {activeSubTab === 'reading' && (
        <div className="mt-6">
          {!reading && !isLoadingReading && (
            <div className="p-6 sm:p-8 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg text-center">
              <BookOpen className="w-7 h-7 text-[#B83B1D] mx-auto" aria-hidden="true" />
              <h3 className="mt-3 font-display text-xl text-[#1C1814]">
                सरल हिंदी में संपूर्ण जन्म कुंडली फल तैयार करें
              </h3>
              <p className="mt-2 text-sm text-[#645B50] max-w-xl mx-auto leading-relaxed">
                आपके {kundali.lagnaRashiNameHi} लग्न, {kundali.avakahada.janmaRashiHi} राशि, {kundali.avakahada.janmaNakshatraHi} नक्षत्र और सभी नवग्रहों की स्थिति के आधार पर व्यक्तित्व, करियर, संबंध, स्वास्थ्य और सरल सात्त्विक उपाय प्राप्त करें।
              </p>
              {readingError && (
                <p className="mt-3 text-xs text-[#9F2B2B] font-medium">{readingError}</p>
              )}
              <button
                type="button"
                onClick={() => void handleGenerateReading(false)}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-sm font-medium text-[#FAF8F4] bg-[#B83B1D] hover:bg-[#932D15] rounded-md transition-colors cursor-pointer"
              >
                <User className="w-4 h-4" aria-hidden="true" />
                <span>व्यक्तिगत कुंडली विश्लेषण देखें</span>
              </button>
            </div>
          )}

          {isLoadingReading && (
            <div className="p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg space-y-4 animate-pulse">
              <div className="h-5 w-2/3 bg-[#E4DDD1] rounded" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="h-24 bg-[#EFEAE0] rounded" />
                <div className="h-24 bg-[#EFEAE0] rounded" />
                <div className="h-24 bg-[#EFEAE0] rounded" />
                <div className="h-24 bg-[#EFEAE0] rounded" />
              </div>
              <p className="text-xs text-[#645B50] text-center">
                ग्रह स्थितियों के अनुसार सरल हिंदी कुंडली फल तैयार किया जा रहा है…
              </p>
            </div>
          )}

          {reading && !isLoadingReading && (
            <div className="space-y-5">
              {isReadingStale && (
                <div className="p-3.5 bg-[#F3EFE7] border border-[#B83B1D]/40 rounded-md flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="text-[#1C1814]">
                    आपने जन्म विवरण बदल दिया है। नए विवरण के अनुसार विश्लेषण अपडेट करें।
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleGenerateReading(false)}
                    className="px-3 py-1.5 font-medium text-[#FAF8F4] bg-[#B83B1D] hover:bg-[#932D15] rounded cursor-pointer"
                  >
                    नया विश्लेषण तैयार करें
                  </button>
                </div>
              )}

              {readingError && (
                <p className="text-xs text-[#9F2B2B] font-medium">{readingError}</p>
              )}

              <div className="p-5 sm:p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E4DDD1]">
                  <div>
                    <p className="text-xs text-[#B83B1D] font-medium">
                      {kundali.name ? `${kundali.name} · ` : ''}
                      {kundali.lagnaRashiNameHi} लग्न · {kundali.avakahada.janmaRashiHi} राशि
                    </p>
                    <h3 className="mt-1 font-display text-2xl text-[#1C1814]">
                      {reading.headlineHi}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#645B50]">
                      <HardDrive className="w-3 h-3 text-[#1B6B46]" aria-hidden="true" />
                      <span>
                        {readingOrigin === 'cached-online'
                          ? 'स्थानीय सहेजा गया'
                          : 'ऑफ़लाइन स्थानीय फल'}
                      </span>
                    </span>

                    {isOnline ? (
                      <button
                        type="button"
                        onClick={() =>
                          void handleGenerateReading(readingOrigin === 'cached-online')
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium text-[#1C1814] bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {readingOrigin === 'cached-online'
                            ? 'ऑनलाइन नया दृष्टिकोण'
                            : 'ऑनलाइन विस्तृत विश्लेषण'}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenSettings}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium text-[#645B50] bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>ऑनलाइन सेटिंग्स</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* 4 Clear Life-Area Cards */}
                <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-md p-4">
                    <h4 className="text-xs font-semibold text-[#B83B1D]">
                      1. व्यक्तित्व व स्वभाव
                    </h4>
                    <p className="mt-2 text-sm text-[#1C1814] leading-relaxed">
                      {reading.personalityHi}
                    </p>
                  </div>

                  <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-md p-4">
                    <h4 className="text-xs font-semibold text-[#B83B1D]">
                      2. करियर, शिक्षा व आर्थिक दिशा
                    </h4>
                    <p className="mt-2 text-sm text-[#1C1814] leading-relaxed">
                      {reading.careerWealthHi}
                    </p>
                  </div>

                  <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-md p-4">
                    <h4 className="text-xs font-semibold text-[#B83B1D]">
                      3. परिवार व संबंध
                    </h4>
                    <p className="mt-2 text-sm text-[#1C1814] leading-relaxed">
                      {reading.relationshipsHi}
                    </p>
                  </div>

                  <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-md p-4">
                    <h4 className="text-xs font-semibold text-[#B83B1D]">
                      4. स्वास्थ्य व मानसिक संतुलन
                    </h4>
                    <p className="mt-2 text-sm text-[#1C1814] leading-relaxed">
                      {reading.wellnessBalanceHi}
                    </p>
                  </div>
                </div>

                {/* Strengths & Simple Practical Remedies */}
                <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5 pt-5 border-t border-[#E4DDD1]">
                  <div>
                    <h4 className="text-xs font-semibold text-[#1B6B46]">आपकी प्रमुख शक्तियाँ</h4>
                    <ul className="mt-2.5 space-y-2 text-sm text-[#1C1814]">
                      {reading.keyStrengthsHi.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="font-mono text-xs text-[#1B6B46] mt-0.5">0{idx + 1}.</span>
                          <span className="leading-relaxed">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-[#B83B1D]">सरल सात्त्विक उपाय</h4>
                    <ul className="mt-2.5 space-y-2 text-sm text-[#1C1814]">
                      {reading.simpleRemediesHi.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="font-mono text-xs text-[#B83B1D] mt-0.5">0{idx + 1}.</span>
                          <span className="leading-relaxed">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {reading.closingGuidanceHi && (
                  <p className="mt-5 pt-4 border-t border-[#E4DDD1] font-display text-base text-[#1C1814] text-center">
                    “{reading.closingGuidanceHi}”
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Graha & Nakshatra Power + Multi-Planet Conjunction Dilution / Graha Yuddha Analysis */}
      <GrahaPowerConjunctionSection kundali={kundali} />

      {/* Dedicated Pitra Dosh Birth-Chart Analysis & Vedic Remedies (Tarpan, Shradh, Mantras & Seva) */}
      <PitraDoshAnalysisSection
        kundali={kundali}
        onOpenRemediesDashboard={onOpenRemediesDashboard}
      />

      <VedicSectionDeepAnalysis sectionId="lagna-main" variant="embedded" />

      <JanamPatrikaExportModal
        isOpen={isPatrikaModalOpen}
        onClose={() => setIsPatrikaModalOpen(false)}
        kundali={kundali}
        initialChartStyle={chartStyle}
        gotra={isContextKundali ? profile.gotra : undefined}
        doshReport={isContextKundali ? doshReport : undefined}
        yogasReport={isContextKundali ? yogasReport : undefined}
        dasha={isContextKundali ? dasha : undefined}
        ashtakavarga={isContextKundali ? ashtakavargaReport : undefined}
      />
    </section>
  );
};
