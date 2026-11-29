import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Edit3,
  HeartHandshake,
  RotateCcw,
  Sun,
  Users,
} from 'lucide-react';
import { PanchangData, formatTimeShortHi } from '../lib/vedicPanchang';
import {
  CompatibilityVerdictLevel,
  PartnerMode,
  calculatePanchangCompatibility,
} from '../lib/panchangCompatibility';
import { useUserProfile } from '../context/UserProfileContext';
import { VedicSectionDeepAnalysis } from './VedicSectionDeepAnalysis';

interface PanchangCompatibilitySectionProps {
  panchang: PanchangData;
  onInspectOnDial: (minute: number) => void;
}

const STORAGE_COMPAT_MODE_KEY = 'surya_panchang_compat_mode_v2';

function loadSavedMode(): PartnerMode {
  try {
    const raw = localStorage.getItem(STORAGE_COMPAT_MODE_KEY);
    return raw === 'business' ? 'business' : 'couple';
  } catch {
    return 'couple';
  }
}

function getVerdictColorClass(level: CompatibilityVerdictLevel): string {
  if (level === 'ati-shubh' || level === 'shubh') return 'text-[#1B6B46]';
  if (level === 'samanya') return 'text-[#9A6314]';
  return 'text-[#B83B1D]';
}

function getBarColorClass(level: CompatibilityVerdictLevel): string {
  if (level === 'ati-shubh' || level === 'shubh') return 'bg-[#1B6B46]';
  if (level === 'samanya') return 'bg-[#9A6314]';
  return 'bg-[#B83B1D]';
}

function getTaraColorClass(
  quality: 'ati-shubh' | 'shubh' | 'samanya' | 'sanyam'
): string {
  if (quality === 'ati-shubh' || quality === 'shubh') return 'text-[#1B6B46]';
  if (quality === 'samanya') return 'text-[#9A6314]';
  return 'text-[#B83B1D]';
}

export const PanchangCompatibilitySection: React.FC<
  PanchangCompatibilitySectionProps
> = ({ panchang, onInspectOnDial }) => {
  // Automatically fetch BOTH Partner 1 and Partner 2 from shared Kundali Milan profile above
  const { effectiveMilanPerson1, effectiveMilanPerson2 } = useUserProfile();

  const [mode, setMode] = useState<PartnerMode>(() => loadSavedMode());
  const [useCustomOverride, setUseCustomOverride] = useState(false);
  const [customDateA, setCustomDateA] = useState(
    () => effectiveMilanPerson1.birthDateStr
  );
  const [customDateB, setCustomDateB] = useState(
    () => effectiveMilanPerson2.birthDateStr
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_COMPAT_MODE_KEY, mode);
    } catch {
      // Ignore storage quota errors
    }
  }, [mode]);

  // Keep custom drafts synced when not actively overriding
  useEffect(() => {
    if (!useCustomOverride) {
      setCustomDateA(effectiveMilanPerson1.birthDateStr);
      setCustomDateB(effectiveMilanPerson2.birthDateStr);
    }
  }, [
    useCustomOverride,
    effectiveMilanPerson1.birthDateStr,
    effectiveMilanPerson2.birthDateStr,
  ]);

  const effectiveBirthDateA = useCustomOverride
    ? customDateA
    : effectiveMilanPerson1.birthDateStr;
  const effectiveBirthDateB = useCustomOverride
    ? customDateB
    : effectiveMilanPerson2.birthDateStr;

  const person1DisplayName = useCustomOverride
    ? mode === 'couple'
      ? 'व्यक्ति १ (कस्टम)'
      : 'साझेदार १ (कस्टम)'
    : effectiveMilanPerson1.name;

  const person2DisplayName = useCustomOverride
    ? mode === 'couple'
      ? 'व्यक्ति २ (कस्टम)'
      : 'साझेदार २ (कस्टम)'
    : effectiveMilanPerson2.name;

  const result = useMemo(
    () =>
      calculatePanchangCompatibility(
        effectiveBirthDateA,
        effectiveBirthDateB,
        mode,
        panchang
      ),
    [effectiveBirthDateA, effectiveBirthDateB, mode, panchang]
  );

  return (
    <section
      id="panchang-anukulta"
      aria-labelledby="panchang-anukulta-heading"
      className="scroll-mt-20"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#645B50]">
            11. दोनों जन्म तिथियों का आज की तिथि एवं नक्षत्र के साथ संयुक्त ताराबल-चन्द्रबल मिलान
          </p>
          <h2
            id="panchang-anukulta-heading"
            className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
          >
            पंचांग अनुकूलता — दंपति एवं साझेदारी कार्य दर्शक
          </h2>
        </div>

        <p className="text-xs text-[#645B50]">
          संदर्भ पंचांग:{' '}
          <strong className="text-[#1C1814] font-medium">
            {result.todayTithiHi}
          </strong>{' '}
          ·{' '}
          <strong className="text-[#B83B1D] font-medium">
            {result.todayNakshatraHi} नक्षत्र
          </strong>
        </p>
      </div>

      {/* Main Broadsheet Container */}
      <div className="mt-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
        {/* Top Controls: Relationship Mode Switcher + Auto-Synced Couple Bar */}
        <div className="p-5 sm:px-6 bg-[#F3EFE7] border-b border-[#E4DDD1] space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Couple vs Business Partner Toggle */}
            <div className="flex flex-wrap items-center gap-3">
              <div
                role="tablist"
                aria-label="अनुकूलता का प्रकार चुनें"
                className="inline-flex items-center p-0.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'couple'}
                  onClick={() => setMode('couple')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'couple'
                      ? 'bg-[#1C1814] text-[#FAF8F4]'
                      : 'text-[#645B50] hover:text-[#1C1814]'
                  }`}
                >
                  <HeartHandshake className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>दंपति / जीवनसाथी</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'business'}
                  onClick={() => setMode('business')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'business'
                      ? 'bg-[#1C1814] text-[#FAF8F4]'
                      : 'text-[#645B50] hover:text-[#1C1814]'
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>व्यापारिक साझेदार</span>
                </button>
              </div>
            </div>

            {/* Auto-Synced Couple Summary Strip (No duplicate DOB re-entry required!) */}
            <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md px-3.5 py-2.5">
              <div className="text-xs space-y-0.5">
                <p className="inline-flex items-center gap-1.5 font-medium text-[#1B6B46]">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {useCustomOverride
                      ? 'अस्थायी कस्टम तिथियाँ सक्रिय'
                      : 'ऊपर के कुंडली मिलान से दोनों जन्म तिथियाँ स्वतः प्राप्त'}
                  </span>
                </p>
                <p className="text-[#1C1814] font-mono tabular-nums">
                  <strong className="font-sans font-semibold">{person1DisplayName}</strong> ({effectiveBirthDateA}){' '}
                  <span className="text-[#B83B1D]" aria-hidden="true">↔</span>{' '}
                  <strong className="font-sans font-semibold">{person2DisplayName}</strong> ({effectiveBirthDateB})
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (useCustomOverride) {
                    setUseCustomOverride(false);
                  } else {
                    setCustomDateA(effectiveMilanPerson1.birthDateStr);
                    setCustomDateB(effectiveMilanPerson2.birthDateStr);
                    setUseCustomOverride(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] hover:text-[#B83B1D] rounded transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {useCustomOverride ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>कुंडली मिलान से जोड़ें</span>
                  </>
                ) : (
                  <>
                    <Edit3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>अन्य तिथियाँ जाँचें</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Optional Custom Override Inputs — Hidden by default since both DOBs auto-sync from above */}
          {useCustomOverride && (
            <div className="pt-3 border-t border-[#E4DDD1] grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
              <div>
                <label
                  htmlFor="compat-date-a"
                  className="flex items-center gap-1.5 text-xs font-medium text-[#1C1814]"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                  <span>{mode === 'couple' ? 'प्रथम व्यक्ति की जन्म तिथि' : 'साझेदार १ की जन्म तिथि'}</span>
                </label>
                <input
                  id="compat-date-a"
                  type="date"
                  min="1920-01-01"
                  max="2035-12-31"
                  value={customDateA}
                  onChange={(e) => {
                    if (e.target.value) setCustomDateA(e.target.value);
                  }}
                  className="mt-1.5 w-full px-3 py-2 min-h-[40px] text-sm font-mono tabular-nums bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] focus:outline-none rounded-md text-[#1C1814]"
                />
              </div>

              <div>
                <label
                  htmlFor="compat-date-b"
                  className="flex items-center gap-1.5 text-xs font-medium text-[#1C1814]"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                  <span>{mode === 'couple' ? 'द्वितीय व्यक्ति की जन्म तिथि' : 'साझेदार २ की जन्म तिथि'}</span>
                </label>
                <input
                  id="compat-date-b"
                  type="date"
                  min="1920-01-01"
                  max="2035-12-31"
                  value={customDateB}
                  onChange={(e) => {
                    if (e.target.value) setCustomDateB(e.target.value);
                  }}
                  className="mt-1.5 w-full px-3 py-2 min-h-[40px] text-sm font-mono tabular-nums bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] focus:outline-none rounded-md text-[#1C1814]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Main 12-Column Results Area */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E4DDD1]">
          {/* Left 5 Columns: Mutual Score + Individual Person A & B Alignment Plates */}
          <div className="lg:col-span-5 p-5 sm:p-6 space-y-5">
            {/* Mutual Score Summary */}
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <p
                  className={`text-xs font-semibold ${getVerdictColorClass(
                    result.verdictLevel
                  )}`}
                >
                  {result.verdictLabelHi}
                </p>
                <span className="font-mono text-2xl font-semibold tabular-nums text-[#1C1814]">
                  {result.mutualScore}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full bg-[#F3EFE7] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${getBarColorClass(
                    result.verdictLevel
                  )}`}
                  style={{ width: `${result.mutualScore}%` }}
                />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#463F37]">
                {result.summaryHi}
              </p>
            </div>

            {/* Individual Person Plates */}
            <div className="space-y-3 pt-4 border-t border-[#E4DDD1]">
              {[
                { data: result.personA, label: person1DisplayName },
                { data: result.personB, label: person2DisplayName },
              ].map(({ data: person, label }, idx) => (
                <div
                  key={`${idx}-${person.birthDateStr}`}
                  className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-semibold text-[#1C1814]">
                      {label}
                    </p>
                    <span className="font-mono text-xs tabular-nums text-[#645B50]">
                      जन्म: {person.birthDateStr}
                    </span>
                  </div>

                  <p className="text-xs text-[#645B50]">
                    जन्म नक्षत्र:{' '}
                    <strong className="text-[#1C1814] font-medium">
                      {person.birthMoon.nakshatraNameHi}
                    </strong>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    जन्म राशि:{' '}
                    <strong className="text-[#1C1814] font-medium">
                      {person.birthMoon.rashiNameHi}
                    </strong>
                  </p>

                  <div className="pt-2 border-t border-[#E4DDD1] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span>
                      ताराबल:{' '}
                      <strong
                        className={`font-semibold ${getTaraColorClass(
                          person.tarabala.quality
                        )}`}
                      >
                        {person.tarabala.nameHi} ({person.tarabala.qualityLabelHi})
                      </strong>
                    </span>
                    <span
                      className={
                        person.chandrabala.isFavorable
                          ? 'text-[#1B6B46]'
                          : 'text-[#9A6314]'
                      }
                    >
                      {person.chandrabala.labelHi}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#645B50]">
                    {person.tarabala.noteHi}
                  </p>
                </div>
              ))}
            </div>

            {/* Shared Tithi & Elemental Harmony Footer */}
            <dl className="pt-4 border-t border-[#E4DDD1] space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#645B50]">तत्व सामंजस्य</dt>
                <dd className="font-medium text-[#1C1814] text-right">
                  {result.elementHarmonyHi}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#645B50]">वर्तमान तिथि स्थिति</dt>
                <dd className="font-medium text-[#1C1814] text-right">
                  {result.tithiSupportHi}
                </dd>
              </div>
            </dl>
          </div>

          {/* Right 7 Columns: Mutual Auspicious Activities & Recommended Shared Time Window */}
          <div className="lg:col-span-7 p-5 sm:p-7 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center gap-2">
                <Users
                  className="w-4 h-4 text-[#B83B1D] shrink-0"
                  aria-hidden="true"
                />
                <h3 className="text-sm font-semibold text-[#1C1814]">
                  {mode === 'couple'
                    ? 'आज के लिए उपयुक्त संयुक्त पारिवारिक एवं आध्यात्मिक कार्य'
                    : 'आज के लिए उपयुक्त संयुक्त व्यावसायिक एवं रणनीतिक कार्य'}
                </h3>
              </div>

              <div className="mt-4 divide-y divide-[#E4DDD1] border-t border-b border-[#E4DDD1]">
                {result.suggestedActivities.map((act, idx) => (
                  <div key={idx} className="py-4 flex items-start gap-3.5">
                    <span className="font-mono text-xs font-semibold text-[#B83B1D] mt-0.5 shrink-0">
                      0{idx + 1}.
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h4 className="font-display text-lg text-[#1C1814] leading-snug">
                          {act.titleHi}
                        </h4>
                        <span className="text-xs font-semibold text-[#1B6B46] shrink-0">
                          {act.suitabilityHi}
                        </span>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-[#645B50] max-w-prose">
                        {act.reasonHi}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recommended Mutual Muhurat Window + Caution Strip */}
            <div className="space-y-4">
              {result.recommendedWindow && (
                <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#1B6B46]">
                      आज का श्रेष्ठ संयुक्त शुभ समय (
                      {result.recommendedWindow.nameHi})
                    </p>
                    <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[#1C1814]">
                      {formatTimeShortHi(result.recommendedWindow.startMinutes)}{' '}
                      — {formatTimeShortHi(result.recommendedWindow.endMinutes)}
                    </p>
                    {result.rahuKaalWindow && (
                      <p className="mt-1 text-xs text-[#645B50] font-mono tabular-nums">
                        वर्ज्य राहुकाल:{' '}
                        {formatTimeShortHi(result.rahuKaalWindow.startMinutes)}{' '}
                        — {formatTimeShortHi(result.rahuKaalWindow.endMinutes)}
                      </p>
                    )}
                  </div>

                  <a
                    href="#surya-chakra"
                    onClick={() =>
                      onInspectOnDial(result.recommendedWindow!.startMinutes)
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] hover:text-[#B83B1D] rounded-md transition-colors whitespace-nowrap self-start sm:self-auto"
                  >
                    <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>सूर्य चक्र पर देखें</span>
                  </a>
                </div>
              )}

              <p className="text-xs leading-relaxed text-[#645B50]">
                <span className="font-semibold text-[#9A6314]">संयम सुझाव:</span>{' '}
                {result.cautionNoteHi}
              </p>
            </div>
          </div>
        </div>
      </div>

      <VedicSectionDeepAnalysis
        sectionId="panchang-compatibility"
        variant="embedded"
      />
    </section>
  );
};
