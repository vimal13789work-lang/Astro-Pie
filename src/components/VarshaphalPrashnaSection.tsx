import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  HelpCircle,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Sun,
} from 'lucide-react';
import { CityLocation } from '../data/indianCities';
import { useUserProfile } from '../context/UserProfileContext';
import { KundaliData, KundaliPlanetPosition } from '../lib/vedicKundali';
import {
  PRASHNA_TOPICS,
  PrashnaReading,
  PrashnaTopicId,
  calculatePrashnaKundali,
  calculateVarshaphal,
} from '../lib/varshaphalAndPrashna';

interface VarshaphalPrashnaSectionProps {
  activeCity: CityLocation;
  todayDate: Date;
}

const NORTH_POLYGONS: {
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

function formatTag(p: KundaliPlanetPosition): string {
  const retro =
    p.isRetrograde && p.key !== 'rahu' && p.key !== 'ketu' ? '(व)' : '';
  return `${p.shortHi}${retro}`;
}

interface MiniNorthChartSvgProps {
  kundali: KundaliData;
  titleHi: string;
  highlightHouse?: number;
  highlightMarkerHi?: string;
}

const MiniNorthChartSvg: React.FC<MiniNorthChartSvgProps> = ({
  kundali,
  titleHi,
  highlightHouse,
  highlightMarkerHi,
}) => {
  return (
    <svg
      viewBox="0 0 400 400"
      className="w-full max-w-[330px] mx-auto aspect-square select-none"
      role="img"
      aria-label={titleHi}
    >
      <rect
        x="1"
        y="1"
        width="398"
        height="398"
        fill="#FAF8F4"
        stroke="#B83B1D"
        strokeWidth="2"
      />
      {NORTH_POLYGONS.map((poly) => {
        const houseCell = kundali.houses[poly.house - 1];
        const isHighlight = highlightHouse === poly.house;
        const tags = houseCell.planets.map(formatTag);
        if (isHighlight && highlightMarkerHi) {
          tags.push(highlightMarkerHi);
        }
        const rows: string[] = [];
        for (let i = 0; i < tags.length; i += 2) {
          rows.push(tags.slice(i, i + 2).join(' '));
        }
        const startY = poly.planetCenter[1] - ((rows.length - 1) * 14) / 2;

        return (
          <g key={poly.house}>
            <polygon
              points={poly.points}
              fill={isHighlight ? '#F4E6D3' : '#FAF8F4'}
              stroke="#C9BFA9"
              strokeWidth="1.2"
            />
            <text
              x={poly.rashiPos[0]}
              y={poly.rashiPos[1]}
              textAnchor="middle"
              fontSize="11"
              fontFamily="monospace"
              fill={isHighlight ? '#B83B1D' : '#8A7E70'}
              fontWeight={isHighlight ? '700' : '500'}
            >
              {houseCell.rashiNumber}
            </text>
            {poly.house === 1 && (
              <text
                x={200}
                y={34}
                textAnchor="middle"
                fontSize="10"
                fill="#B83B1D"
                fontWeight="700"
              >
                लग्न
              </text>
            )}
            {rows.map((rowText, idx) => (
              <text
                key={`${poly.house}-${idx}`}
                x={poly.planetCenter[0]}
                y={startY + idx * 15}
                textAnchor="middle"
                fontSize="11.5"
                fill={
                  isHighlight && highlightMarkerHi && rowText.includes(highlightMarkerHi)
                    ? '#B83B1D'
                    : '#1C1814'
                }
                fontWeight="600"
              >
                {rowText}
              </text>
            ))}
          </g>
        );
      })}
      <line x1="0" y1="0" x2="400" y2="400" stroke="#B83B1D" strokeWidth="1.35" strokeOpacity="0.65" />
      <line x1="400" y1="0" x2="0" y2="400" stroke="#B83B1D" strokeWidth="1.35" strokeOpacity="0.65" />
      <polygon
        points="200,0 400,200 200,400 0,200"
        fill="none"
        stroke="#B83B1D"
        strokeWidth="1.45"
        strokeOpacity="0.8"
      />
    </svg>
  );
};

export const VarshaphalPrashnaSection: React.FC<VarshaphalPrashnaSectionProps> = ({
  activeCity,
  todayDate,
}) => {
  const { kundali, birthCity } = useUserProfile();
  const [activeMode, setActiveMode] = useState<'varshaphal' | 'prashna'>('varshaphal');

  // --- VARSHAPHAL STATE ---
  const currentYear = todayDate.getFullYear();
  const birthYear = Number(kundali.birthDateStr.split('-')[0]) || 1995;
  const minYear = Math.max(birthYear + 1, currentYear - 10);
  const maxYear = currentYear + 15;
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);

  const clampedYear = Math.min(maxYear, Math.max(minYear, selectedYear));

  const varshaphal = useMemo(
    () => calculateVarshaphal(kundali, clampedYear, birthCity, todayDate),
    [kundali, clampedYear, birthCity, todayDate]
  );

  const yearChoices = useMemo(() => {
    const arr: number[] = [];
    for (let y = minYear; y <= maxYear; y++) arr.push(y);
    return arr;
  }, [minYear, maxYear]);

  // --- PRASHNA STATE ---
  const [topicId, setTopicId] = useState<PrashnaTopicId>('career');
  const [questionText, setQuestionText] = useState<string>('');
  const [prashnaNumberInput, setPrashnaNumberInput] = useState<string>('');
  const [prashnaReading, setPrashnaReading] = useState<PrashnaReading | null>(() =>
    calculatePrashnaKundali({
      topicId: 'career',
      city: activeCity,
      moment: new Date(),
    })
  );

  const handleCastPrashnaNow = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmedNum = prashnaNumberInput.trim();
    const parsedNum = trimmedNum ? Number(trimmedNum) : null;
    const validNum =
      parsedNum !== null && Number.isFinite(parsedNum) && parsedNum >= 1 && parsedNum <= 108
        ? Math.round(parsedNum)
        : null;

    const reading = calculatePrashnaKundali({
      topicId,
      questionText,
      prashnaNumber: validNum,
      city: activeCity,
      moment: new Date(),
    });
    setPrashnaReading(reading);
  };

  const verdictToneClasses = (level: PrashnaReading['verdictLevel']) => {
    if (level === 'strong-yes') {
      return 'border-[#1B6B46] bg-[#F2F8F4] text-[#1B6B46]';
    }
    if (level === 'yes-effort') {
      return 'border-[#2E6B53] bg-[#F6FAF7] text-[#1B6B46]';
    }
    if (level === 'delayed') {
      return 'border-[#C78D24] bg-[#FDF9F0] text-[#8A5A12]';
    }
    return 'border-[#C95248] bg-[#FDF4F3] text-[#9F2B2B]';
  };

  return (
    <section
      id="varshaphal-prashna"
      aria-labelledby="varshaphal-prashna-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-8 space-y-6"
    >
      {/* Header + 2-Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-semibold text-[#B83B1D] flex items-center gap-1.5">
            <Sun className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>ताजिक वर्षफल (Solar Return) एवं तत्काल प्रश्न कुंडली (Horary Astrology)</span>
          </p>
          <h2
            id="varshaphal-prashna-heading"
            className="mt-1 font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug"
          >
            {activeMode === 'varshaphal'
              ? 'ताजिक वर्षफल — वार्षिक सूर्य-प्रवेश कुंडली'
              : 'तत्काल प्रश्न कुंडली — इस क्षण का वैदिक मार्गदर्शन'}
          </h2>
          <p className="mt-1.5 text-sm text-[#645B50] max-w-2xl leading-relaxed">
            {activeMode === 'varshaphal'
              ? 'किसी भी जन्मदिन वर्ष के लिए सूर्य-प्रवेश क्षण की सटीक गणना, मुंथा फल, वर्षेश, ताजिक योग और ३६५-दिवसीय मुद्दा दशा।'
              : 'मन में किसी अत्यावश्यक प्रश्न का उत्तर जानने के लिए एक टैप में ठीक वर्तमान क्षण की प्रश्न कुंडली व कार्यसिद्धि फल प्राप्त करें।'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="वर्षफल या प्रश्न कुंडली चुनें"
          className="inline-flex items-center p-1 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md shrink-0 self-start lg:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'varshaphal'}
            onClick={() => setActiveMode('varshaphal')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              activeMode === 'varshaphal'
                ? 'bg-[#B83B1D] text-[#FAF8F4]'
                : 'text-[#645B50] hover:text-[#1C1814]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>ताजिक वर्षफल (वार्षिक)</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'prashna'}
            onClick={() => setActiveMode('prashna')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              activeMode === 'prashna'
                ? 'bg-[#B83B1D] text-[#FAF8F4]'
                : 'text-[#645B50] hover:text-[#1C1814]'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>प्रश्न कुंडली (तत्काल)</span>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MODE 1: TAJIKA VARSHAPHAL (ANNUAL SOLAR RETURN)                       */}
      {/* ===================================================================== */}
      {activeMode === 'varshaphal' && (
        <div className="space-y-6">
          {/* Year Picker Controls */}
          <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <label
                htmlFor="varshaphal-year-select"
                className="text-xs font-semibold text-[#1C1814]"
              >
                जन्मदिन वर्ष चुनें:
              </label>
              <select
                id="varshaphal-year-select"
                value={clampedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="px-3 py-1.5 min-h-[36px] text-xs font-mono font-semibold bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] focus:outline-none cursor-pointer"
              >
                {yearChoices.map((yr) => (
                  <option key={yr} value={yr}>
                    वर्ष {yr} (पूर्ण आयु {yr - birthYear} वर्ष)
                  </option>
                ))}
              </select>

              <div className="inline-flex items-center gap-1.5">
                {[
                  { label: 'पिछला वर्ष', y: currentYear - 1 },
                  { label: 'वर्तमान वर्ष', y: currentYear },
                  { label: 'आगामी वर्ष', y: currentYear + 1 },
                ]
                  .filter((btn) => btn.y >= minYear && btn.y <= maxYear)
                  .map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() => setSelectedYear(btn.y)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer ${
                        clampedYear === btn.y
                          ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                          : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50] hover:border-[#B83B1D] hover:text-[#1C1814]'
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
              </div>
            </div>

            <div className="text-xs text-[#645B50]">
              सूर्य-प्रवेश क्षण:{' '}
              <strong className="font-mono tabular-nums text-[#1C1814]">
                {varshaphal.solarReturnDateStrHi} · {varshaphal.solarReturnTimeStr}
              </strong>
            </div>
          </div>

          {/* Primary KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
              <p className="text-[11px] font-medium text-[#645B50]">वार्षिक शुभता सूचकांक</p>
              <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#B83B1D]">
                {varshaphal.yearlyRatingScore}
                <span className="text-xs font-normal text-[#645B50]"> / 100</span>
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#1C1814]">
                {varshaphal.yearlyRatingLabelHi}
              </p>
            </div>

            <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
              <p className="text-[11px] font-medium text-[#645B50]">वर्षेश (Year Lord)</p>
              <p className="mt-1 font-display text-xl text-[#1C1814]">
                {varshaphal.varshesh.planetNameHi}
              </p>
              <p className="mt-0.5 text-xs text-[#645B50]">
                {varshaphal.varshesh.rashiNameHi} · भाव {varshaphal.varshesh.houseInVarsha} (
                {varshaphal.varshesh.dignityLabelHi.split(' ')[0]})
              </p>
            </div>

            <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
              <p className="text-[11px] font-medium text-[#645B50]">मुंथा (Muntha)</p>
              <p className="mt-1 font-display text-xl text-[#1C1814]">
                {varshaphal.muntha.rashiNameHi} · भाव {varshaphal.muntha.houseInVarsha}
              </p>
              <p
                className={`mt-0.5 text-xs font-medium ${
                  varshaphal.muntha.quality === 'uttam' || varshaphal.muntha.quality === 'shubh'
                    ? 'text-[#1B6B46]'
                    : 'text-[#8A5A12]'
                }`}
              >
                {varshaphal.muntha.qualityLabelHi} · स्वामी {varshaphal.muntha.lordNameHi}
              </p>
            </div>

            <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
              <p className="text-[11px] font-medium text-[#645B50]">वर्ष लग्न व सक्रिय मुद्दा दशा</p>
              <p className="mt-1 font-display text-xl text-[#1C1814]">
                {varshaphal.varshaKundali.lagnaRashiNameHi} लग्न
              </p>
              <p className="mt-0.5 text-xs text-[#645B50]">
                {varshaphal.activeMuddaDasha
                  ? `सक्रिय मुद्दा: ${varshaphal.activeMuddaDasha.planetNameHi}`
                  : `प्रारंभिक मुद्दा: ${varshaphal.muddaDashas[0]?.planetNameHi ?? '—'}`}
              </p>
            </div>
          </div>

          {/* Two-Column Core: Varsha Chart + Muntha & Tajika Yogas */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E4DDD1]">
                <h3 className="font-display text-lg text-[#1C1814]">
                  वर्ष कुंडली ({clampedYear})
                </h3>
                <span className="text-xs font-medium text-[#B83B1D]">
                  ‘मुं’ = मुंथा भाव ({varshaphal.muntha.houseInVarsha})
                </span>
              </div>
              <MiniNorthChartSvg
                kundali={varshaphal.varshaKundali}
                titleHi={`वर्ष कुंडली ${clampedYear}`}
                highlightHouse={varshaphal.muntha.houseInVarsha}
                highlightMarkerHi="मुं"
              />
              <p className="text-xs text-[#645B50] leading-relaxed">
                <strong className="text-[#1C1814]">वर्षेश चयन आधार:</strong>{' '}
                {varshaphal.varshesh.reasonHi}। जन्म लग्न ({kundali.lagnaRashiNameHi}) से{' '}
                {varshaphal.completedAge} वर्ष आगे मुंथा {varshaphal.muntha.rashiNameHi} राशि में स्थापित है।
              </p>
            </div>

            <div className="lg:col-span-7 space-y-4">
              {/* Muntha Interpretation */}
              <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-1.5">
                <h3 className="text-sm font-semibold text-[#1C1814]">
                  मुंथा फल — भाव {varshaphal.muntha.houseInVarsha} ({varshaphal.muntha.rashiNameHi})
                </h3>
                <p className="text-sm text-[#4A433B] leading-relaxed">
                  {varshaphal.muntha.interpretationHi}
                </p>
              </div>

              {/* 4 Domain Annual Forecasts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {[
                  { title: 'करियर एवं कर्मक्षेत्र', body: varshaphal.domains.careerHi },
                  { title: 'धन, आय एवं निवेश', body: varshaphal.domains.financeHi },
                  { title: 'परिवार एवं संबंध', body: varshaphal.domains.relationshipsHi },
                  { title: 'स्वास्थ्य एवं ऊर्जा', body: varshaphal.domains.healthHi },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-1"
                  >
                    <h4 className="text-xs font-semibold text-[#B83B1D]">{item.title}</h4>
                    <p className="text-xs text-[#4A433B] leading-relaxed">{item.body}</p>
                  </div>
                ))}
              </div>

              {/* Annual Remedy + Tajika Yogas */}
              <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-3">
                <div>
                  <h4 className="text-xs font-semibold text-[#1B6B46]">
                    वार्षिक सरल वैदिक उपाय
                  </h4>
                  <p className="mt-1 text-xs text-[#4A433B] leading-relaxed">
                    {varshaphal.domains.remedyHi}
                  </p>
                </div>

                {varshaphal.tajikaYogas.length > 0 && (
                  <div className="pt-3 border-t border-[#E4DDD1] space-y-2">
                    <h4 className="text-xs font-semibold text-[#1C1814]">
                      प्रमुख ताजिक योग ({varshaphal.tajikaYogas.length})
                    </h4>
                    <ul className="space-y-1.5">
                      {varshaphal.tajikaYogas.map((y) => (
                        <li key={y.id} className="text-xs text-[#4A433B] leading-relaxed">
                          <span
                            className={`font-semibold ${
                              y.type === 'shubh'
                                ? 'text-[#1B6B46]'
                                : y.type === 'caution'
                                ? 'text-[#8A5A12]'
                                : 'text-[#1C1814]'
                            }`}
                          >
                            • {y.nameHi}:
                          </span>{' '}
                          {y.summaryHi}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 365-Day Mudda Dasha Timeline */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg text-[#1C1814]">
                वार्षिक मुद्दा दशा चक्र (३६५-दिवसीय सूक्ष्म अवधि)
              </h3>
              <span className="text-xs text-[#645B50]">
                जन्मदिन से अगले जन्मदिन तक ९ ग्रहों की क्रमिक अवधि
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {varshaphal.muddaDashas.map((md) => (
                <div
                  key={`${md.planetKey}-${md.startLabelHi}`}
                  className={`p-3.5 rounded-md border transition-colors ${
                    md.isCurrent
                      ? 'bg-[#FDF5EC] border-[#B83B1D]'
                      : 'bg-[#FAF8F4] border-[#E4DDD1]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#1C1814]">
                      {md.planetNameHi} मुद्दा
                      {md.isCurrent && (
                        <span className="ml-1.5 text-[11px] font-semibold text-[#B83B1D]">
                          · वर्तमान
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-[#645B50]">
                      {md.days} दिन
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] font-mono tabular-nums text-[#645B50]">
                    {md.startLabelHi} — {md.endLabelHi}
                  </p>
                  <p className="mt-1.5 text-xs text-[#4A433B] leading-relaxed">
                    {md.themeHi}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODE 2: PRASHNA KUNDALI (1-TAP HORARY ASTROLOGY)                      */}
      {/* ===================================================================== */}
      {activeMode === 'prashna' && (
        <div className="space-y-6">
          {/* Prashna Casting Form */}
          <form
            onSubmit={handleCastPrashnaNow}
            className="p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg space-y-4"
          >
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#1C1814]">
                १. प्रश्न का विषय चुनें:
              </span>
              <div className="flex flex-wrap gap-2">
                {PRASHNA_TOPICS.map((t) => {
                  const active = topicId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTopicId(t.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                          : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50] hover:border-[#B83B1D] hover:text-[#1C1814]'
                      }`}
                    >
                      {t.labelHi}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
              <div className="md:col-span-6">
                <label
                  htmlFor="prashna-question-input"
                  className="block text-xs font-medium text-[#645B50] mb-1"
                >
                  २. अपना तात्कालिक प्रश्न लिखें (वैकल्पिक — मन में स्पष्ट संकल्प रखें):
                </label>
                <input
                  id="prashna-question-input"
                  type="text"
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder={
                    PRASHNA_TOPICS.find((t) => t.id === topicId)?.sampleQuestionHi ??
                    'अपना प्रश्न लिखें...'
                  }
                  className="w-full min-h-[40px] px-3 py-2 text-sm bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] focus:outline-none"
                />
              </div>

              <div className="md:col-span-3">
                <label
                  htmlFor="prashna-number-input"
                  className="block text-xs font-medium text-[#645B50] mb-1"
                >
                  प्रश्न संख्या 1–108 (वैकल्पिक)
                </label>
                <input
                  id="prashna-number-input"
                  type="number"
                  min={1}
                  max={108}
                  value={prashnaNumberInput}
                  onChange={(e) => setPrashnaNumberInput(e.target.value)}
                  placeholder="खाली छोड़ें = वर्तमान लग्न"
                  className="w-full min-h-[40px] px-3 py-2 text-sm font-mono bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] focus:outline-none"
                />
              </div>

              <div className="md:col-span-3">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-semibold bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>अभी प्रश्न कुंडली बनाएँ</span>
                </button>
              </div>
            </div>
          </form>

          {/* Prashna Reading Result */}
          {prashnaReading && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Live Moment Chart */}
              <div className="lg:col-span-5 p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4DDD1]">
                  <div>
                    <h3 className="font-display text-lg text-[#1C1814]">
                      प्रश्न कुंडली · {prashnaReading.prashnaKundali.lagnaRashiNameHi} लग्न
                    </h3>
                    <p className="text-[11px] font-mono tabular-nums text-[#645B50] flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3 text-[#B83B1D]" aria-hidden="true" />
                      <span>
                        {prashnaReading.castDateStrHi} · {prashnaReading.castTimeStr} ·{' '}
                        {activeCity.nameHi}
                      </span>
                    </p>
                  </div>
                  {prashnaReading.prashnaNumber !== null && (
                    <span className="text-xs font-mono font-semibold text-[#B83B1D]">
                      अंक #{prashnaReading.prashnaNumber}
                    </span>
                  )}
                </div>

                <MiniNorthChartSvg
                  kundali={prashnaReading.prashnaKundali}
                  titleHi="तात्कालिक प्रश्न कुंडली"
                  highlightHouse={prashnaReading.topic.targetHouse}
                  highlightMarkerHi="कार्य"
                />

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E4DDD1] text-center text-xs">
                  <div className="p-2 bg-[#FFFFFF] border border-[#E4DDD1] rounded">
                    <p className="text-[10px] text-[#645B50]">लग्नेश</p>
                    <p className="font-semibold text-[#1C1814]">
                      {prashnaReading.lagnesh.nameHi}
                    </p>
                    <p className="text-[10px] text-[#645B50]">
                      भाव {prashnaReading.lagnesh.house}
                    </p>
                  </div>
                  <div className="p-2 bg-[#FFFFFF] border border-[#E4DDD1] rounded">
                    <p className="text-[10px] text-[#645B50]">कार्येश</p>
                    <p className="font-semibold text-[#B83B1D]">
                      {prashnaReading.karyesh.nameHi}
                    </p>
                    <p className="text-[10px] text-[#645B50]">
                      भाव {prashnaReading.karyesh.house}
                    </p>
                  </div>
                  <div className="p-2 bg-[#FFFFFF] border border-[#E4DDD1] rounded">
                    <p className="text-[10px] text-[#645B50]">प्रश्न चन्द्र</p>
                    <p className="font-semibold text-[#1C1814]">
                      {prashnaReading.moon.rashiNameHi}
                    </p>
                    <p className="text-[10px] text-[#645B50]">
                      भाव {prashnaReading.moon.house}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right: Verdict, Timing, Factors & Guidance */}
              <div className="lg:col-span-7 space-y-4">
                {/* Verdict Card */}
                <div
                  className={`p-5 rounded-lg border-l-4 border ${verdictToneClasses(
                    prashnaReading.verdictLevel
                  )}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {prashnaReading.verdictLevel === 'wait' ? (
                        <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                      )}
                      <h3 className="font-display text-xl">
                        {prashnaReading.verdictTitleHi}
                      </h3>
                    </div>
                    <span className="font-mono tabular-nums text-sm font-bold">
                      अनुकूलता: {prashnaReading.verdictScore}%
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-[#645B50]">
                    <strong className="text-[#1C1814]">प्रश्न:</strong>{' '}
                    “{prashnaReading.questionText}” ({prashnaReading.topic.targetHouseLabelHi})
                  </p>
                  <p className="mt-2 text-sm text-[#1C1814] leading-relaxed">
                    {prashnaReading.verdictSummaryHi}
                  </p>
                </div>

                {/* Modality & Timing */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
                    <p className="text-[11px] font-semibold text-[#645B50] flex items-center gap-1">
                      <Compass className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                      <span>लग्न स्वभाव</span>
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[#1C1814]">
                      {prashnaReading.lagnaModalityHi}
                    </p>
                  </div>
                  <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
                    <p className="text-[11px] font-semibold text-[#645B50] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                      <span>संभावित समय-सीमा</span>
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[#1C1814]">
                      {prashnaReading.timingEstimateHi}
                    </p>
                  </div>
                </div>

                {/* Astrological Factors */}
                <div className="p-4 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md space-y-2">
                  <h4 className="text-xs font-semibold text-[#1C1814]">
                    प्रश्न कुंडली के प्रमुख ज्योतिषीय आधार
                  </h4>
                  <ul className="space-y-1.5 text-xs text-[#4A433B] leading-relaxed">
                    {prashnaReading.factorsHi.map((f, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-[#B83B1D] font-bold">•</span>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Practical Advice */}
                <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-1">
                  <h4 className="text-xs font-semibold text-[#1B6B46] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>व्यावहारिक सुझाव</span>
                  </h4>
                  <p className="text-xs text-[#4A433B] leading-relaxed">
                    {prashnaReading.adviceHi}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
