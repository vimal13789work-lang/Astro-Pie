import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  Droplets,
  Flame,
  HeartHandshake,
  ShieldCheck,
} from 'lucide-react';
import { KundaliData } from '../lib/vedicKundali';
import {
  PitraDoshIntensity,
  PitraRemedyCategory,
  analyzePitraDosh,
} from '../lib/pitraDoshAnalysis';
import { useUserProfile } from '../context/UserProfileContext';

interface PitraDoshAnalysisSectionProps {
  kundali?: KundaliData;
  onOpenRemediesDashboard?: () => void;
}

function getIntensityAccentClass(intensity: PitraDoshIntensity): string {
  if (intensity === 'high') return 'text-[#9F2B2B]';
  if (intensity === 'moderate') return 'text-[#B83B1D]';
  if (intensity === 'mild') return 'text-[#8A5A12]';
  return 'text-[#1B6B46]';
}

function getIntensityBarClass(intensity: PitraDoshIntensity): string {
  if (intensity === 'high') return 'bg-[#9F2B2B]';
  if (intensity === 'moderate') return 'bg-[#B83B1D]';
  if (intensity === 'mild') return 'bg-[#8A5A12]';
  return 'bg-[#1B6B46]';
}

export const PitraDoshAnalysisSection: React.FC<PitraDoshAnalysisSectionProps> = ({
  kundali: kundaliProp,
  onOpenRemediesDashboard,
}) => {
  const {
    kundali: contextKundali,
    completedRemedyIds,
    toggleCompletedRemedyId,
    setPendingRemediesFilter,
  } = useUserProfile();

  const kundali = kundaliProp ?? contextKundali;

  const report = useMemo(() => analyzePitraDosh(kundali), [kundali]);

  const [remedyCategoryFilter, setRemedyCategoryFilter] = useState<
    'all' | PitraRemedyCategory
  >('all');
  const [showAllRules, setShowAllRules] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const completedSet = useMemo(
    () => new Set(completedRemedyIds),
    [completedRemedyIds]
  );

  const visibleChecks = useMemo(() => {
    if (showAllRules) return report.checks;
    if (report.triggeredChecks.length > 0) {
      // Show all triggered checks plus up to 2 clear checks for balanced context
      const triggeredIds = new Set(report.triggeredChecks.map((c) => c.id));
      const clearSample = report.checks
        .filter((c) => !triggeredIds.has(c.id))
        .slice(0, Math.max(0, 4 - report.triggeredChecks.length));
      return [...report.triggeredChecks, ...clearSample];
    }
    return report.checks.slice(0, 4);
  }, [report.checks, report.triggeredChecks, showAllRules]);

  const filteredRemedies = useMemo(() => {
    if (remedyCategoryFilter === 'all') return report.remedies;
    return report.remedies.filter((r) => r.category === remedyCategoryFilter);
  }, [report.remedies, remedyCategoryFilter]);

  const completedPitraRemediesCount = useMemo(
    () => report.remedies.filter((r) => completedSet.has(r.id)).length,
    [report.remedies, completedSet]
  );

  const handleCopyMantra = async (id: string, text: string) => {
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
      setCopiedKey(id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedKey(null), 2200);
    }
  };

  const handleOpenInRemediesDashboard = () => {
    setPendingRemediesFilter('dosh');
    onOpenRemediesDashboard?.();
  };

  return (
    <section
      id="pitra-dosh-analysis"
      aria-labelledby="pitra-dosh-heading"
      className="mt-8 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden scroll-mt-24"
    >
      {/* Editorial Section Header */}
      <div className="px-5 py-5 sm:px-7 bg-[#FAF8F4] border-b border-[#E4DDD1] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#645B50]">
              <span className="font-semibold text-[#B83B1D]">
                पितृ दोष सूक्ष्म विश्लेषण (Pitra Dosh Analysis)
              </span>
              <span aria-hidden="true">·</span>
              <span>बृहत् पाराशर होरा शास्त्र ८-सूत्रीय परीक्षण</span>
              <span aria-hidden="true">·</span>
              <span
                className={`font-semibold ${getIntensityAccentClass(
                  report.intensity
                )}`}
              >
                {report.intensityLabelHi}
              </span>
            </div>

            <h3
              id="pitra-dosh-heading"
              className="mt-1.5 font-display text-2xl sm:text-[26px] text-[#1C1814] leading-snug"
            >
              {report.primaryTypeHi}
            </h3>

            <p className="mt-2 text-sm text-[#1C1814] leading-relaxed max-w-3xl">
              {report.summaryHi}
            </p>
          </div>

          {onOpenRemediesDashboard && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleOpenInRemediesDashboard}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>उपाय डैशबोर्ड में दोष उपाय देखें</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* 4 Archival Reference Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">पितृ दोष तीव्रता सूचकांक</p>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span
                className={`font-mono tabular-nums text-xl font-semibold ${getIntensityAccentClass(
                  report.intensity
                )}`}
              >
                {report.intensityScore}/100
              </span>
              <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
                {report.triggeredChecks.length}/8 योग
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full bg-[#E4DDD1] rounded-xs overflow-hidden">
              <div
                className={`h-full transition-all ${getIntensityBarClass(
                  report.intensity
                )}`}
                style={{ width: `${Math.max(report.hasPitraDosh ? 8 : 0, report.intensityScore)}%` }}
              />
            </div>
          </div>

          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">पितृकारक सूर्य स्थिति</p>
            <p className="mt-1 text-sm font-semibold text-[#1C1814]">
              {report.sunPosition.symbol} भाव {report.sunPosition.house} ·{' '}
              {report.sunPosition.rashiNameHi}
            </p>
            <p className="mt-0.5 text-[11px] text-[#645B50] font-mono tabular-nums">
              {report.sunPosition.degreeFormatted} · {report.sunPosition.dignityLabelHi}
            </p>
          </div>

          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">नवम (पितृ) भाव व स्वामी</p>
            <p className="mt-1 text-sm font-semibold text-[#1C1814]">
              {report.ninthHouseRashiHi} · {report.ninthHouseLord.nameHi}
            </p>
            <p className="mt-0.5 text-[11px] text-[#645B50]">
              नवमेश भाव {report.ninthHouseLord.house} ({report.ninthHouseLord.rashiNameHi}) में
            </p>
          </div>

          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">छाया ग्रह अक्ष (राहु–केतु)</p>
            <p className="mt-1 text-sm font-semibold text-[#1C1814]">
              राहु भाव {report.rahuPosition.house} · केतु भाव {report.ketuPosition.house}
            </p>
            <p className="mt-0.5 text-[11px] text-[#645B50]">
              शनि: भाव {report.saturnPosition.house} ({report.saturnPosition.rashiNameHi})
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Body */}
      <div className="p-5 sm:p-7 space-y-8">
        {/* Part 1: 8-Point Birth Chart Pitra Dosh Combinations Scan */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-2.5 border-b border-[#E4DDD1]">
            <div>
              <p className="text-[11px] font-mono tabular-nums text-[#645B50]">
                01 · Birth Chart Combination Scan
              </p>
              <h4 className="text-base font-semibold text-[#1C1814] mt-0.5">
                जन्म कुंडली में पितृ दोष संयोजनों का शास्त्रीय परीक्षण
              </h4>
            </div>

            <button
              type="button"
              onClick={() => setShowAllRules((prev) => !prev)}
              className="text-xs font-medium text-[#B83B1D] hover:underline underline-offset-4 cursor-pointer self-start sm:self-auto whitespace-nowrap shrink-0"
            >
              {showAllRules
                ? 'केवल मुख्य परिणाम दिखाएँ'
                : `सभी 8 शास्त्रीय नियम देखें (${report.checks.length})`}
            </button>
          </div>

          <div className="divide-y divide-[#E4DDD1] border border-[#E4DDD1] rounded-md overflow-hidden">
            {visibleChecks.map((check) => (
              <div
                key={check.id}
                className={`p-4 transition-colors ${
                  check.triggered ? 'bg-[#FDF8F5]' : 'bg-[#FFFFFF]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      <span
                        className={`font-semibold inline-flex items-center gap-1 ${
                          check.triggered ? 'text-[#B83B1D]' : 'text-[#1B6B46]'
                        }`}
                      >
                        {check.triggered ? (
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{check.triggered ? 'योग चिन्हित' : 'दोष-मुक्त'}</span>
                      </span>
                      <span aria-hidden="true" className="text-[#645B50]">·</span>
                      <span className="text-[#645B50]">{check.affectedStreamHi}</span>
                      {check.triggered && (
                        <>
                          <span aria-hidden="true" className="text-[#645B50]">·</span>
                          <span className="font-mono tabular-nums text-[#8A5A12]">
                            प्रभाव भार +{check.weight}
                          </span>
                        </>
                      )}
                    </div>

                    <h5 className="text-sm font-semibold text-[#1C1814]">
                      {check.nameHi}
                    </h5>
                  </div>

                  <p className="text-xs font-medium text-[#1C1814] sm:text-right shrink-0">
                    {check.detectedPlacementHi}
                  </p>
                </div>

                <p className="mt-2 text-xs sm:text-sm text-[#1C1814] leading-relaxed">
                  {check.impactHi}
                </p>
                <p className="mt-1 text-[11px] text-[#645B50]">
                  शास्त्रीय आधार: {check.classicalBasisHi}
                </p>
              </div>
            ))}
          </div>

          {/* Mitigating Benefic Factors & Life Areas Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
            {/* Mitigating / Relief Factors */}
            <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2.5">
              <p className="text-xs font-semibold text-[#1B6B46] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>शुभ रक्षक एवं शमन योग (Mitigating Factors)</span>
              </p>
              {report.mitigatingFactors.length > 0 ? (
                <ul className="space-y-2 text-xs text-[#1C1814] leading-relaxed">
                  {report.mitigatingFactors.map((factor) => (
                    <li key={factor.id} className="space-y-0.5">
                      <p className="font-semibold text-[#1C1814]">{factor.titleHi}</p>
                      <p className="text-[#645B50]">{factor.detailHi}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[#645B50] leading-relaxed">
                  कुंडली में नवम भाव या सूर्य पर प्रत्यक्ष बृहस्पति-रक्षण न होने के कारण नियमित अमावस्या तर्पण और सूर्य अर्घ्य से स्वयं शुभ कवच बनाना अत्यंत हितकर रहेगा।
                </p>
              )}
            </div>

            {/* Key Life Areas & Observance Calendar */}
            <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2.5">
              <p className="text-xs font-semibold text-[#1C1814] inline-flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
                <span>जीवन के प्रभावित क्षेत्र व अनुभूति</span>
              </p>
              <ul className="space-y-2 text-xs leading-relaxed">
                {report.lifeAreasAffectedHi.map((item, idx) => (
                  <li key={idx} className="space-y-0.5">
                    <p className="font-semibold text-[#1C1814]">{item.areaHi}</p>
                    <p className="text-[#645B50]">{item.noteHi}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Part 2: Specific Vedic Remedies (Tarpan, Shradh, Mantras, Daan & Seva) */}
        <div className="space-y-4 pt-6 border-t border-[#E4DDD1]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-mono tabular-nums text-[#645B50]">
                02 · Vedic Ancestral Pacification Rituals
              </p>
              <h4 className="text-lg font-display text-[#1C1814] mt-0.5">
                पितृ शांति हेतु प्रामाणिक वैदिक उपाय — तर्पण, श्राद्ध, मंत्र एवं सेवा
              </h4>
            </div>

            <div className="flex items-center gap-3 text-xs text-[#645B50]">
              <span className="font-mono tabular-nums font-semibold text-[#1B6B46]">
                संकल्प प्रगति: {completedPitraRemediesCount}/{report.remedies.length} पूर्ण
              </span>
            </div>
          </div>

          {/* Interactive Remedy Category Filter Tabs */}
          <div
            role="tablist"
            aria-label="पितृ उपाय श्रेणी चुनें"
            className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F3EFE7] rounded-md w-fit"
          >
            {(
              [
                { id: 'all', labelHi: `सभी उपाय (${report.remedies.length})` },
                { id: 'tarpan', labelHi: 'तर्पण विधि' },
                { id: 'shradh', labelHi: 'श्राद्ध व पिंडदान' },
                { id: 'mantra', labelHi: 'वैदिक पितृ मंत्र' },
                { id: 'daan-seva', labelHi: 'अमावस्या दान व सेवा' },
              ] as const
            ).map((tab) => {
              const active = remedyCategoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setRemedyCategoryFilter(tab.id)}
                  className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#FFFFFF] text-[#1C1814] shadow-xs'
                      : 'text-[#645B50] hover:text-[#1C1814]'
                  }`}
                >
                  {tab.labelHi}
                </button>
              );
            })}
          </div>

          {/* Remedies List */}
          <div className="space-y-4">
            {filteredRemedies.map((rem) => {
              const isDone = completedSet.has(rem.id);
              const CategoryIcon =
                rem.category === 'tarpan'
                  ? Droplets
                  : rem.category === 'shradh'
                  ? CalendarDays
                  : rem.category === 'mantra'
                  ? Flame
                  : HeartHandshake;

              return (
                <div
                  key={rem.id}
                  className={`p-4 sm:p-5 rounded-md border transition-colors space-y-3 ${
                    isDone
                      ? 'bg-[#F2F7F4]/65 border-[#1B6B46]/35'
                      : 'bg-[#FAF8F4] border-[#E4DDD1]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <span className="font-semibold text-[#B83B1D] inline-flex items-center gap-1">
                          <CategoryIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{rem.categoryLabelHi}</span>
                        </span>
                        <span aria-hidden="true" className="text-[#645B50]">·</span>
                        <span
                          className={`font-medium ${
                            rem.priority === 'essential'
                              ? 'text-[#9F2B2B]'
                              : rem.priority === 'recommended'
                              ? 'text-[#8A5A12]'
                              : 'text-[#1B6B46]'
                          }`}
                        >
                          {rem.priority === 'essential'
                            ? 'प्रमुख अनुशंसित'
                            : rem.priority === 'recommended'
                            ? 'नियमित अभ्यास'
                            : 'पुण्यदायी स्वेच्छा'}
                        </span>
                      </div>

                      <h5 className="text-base font-semibold text-[#1C1814]">
                        {rem.titleHi}
                      </h5>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleCompletedRemedyId(rem.id)}
                      aria-pressed={isDone}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start ${
                        isDone
                          ? 'bg-[#1B6B46] text-[#FAF8F4] border-[#1B6B46]'
                          : 'bg-[#FFFFFF] text-[#1C1814] border-[#E4DDD1] hover:border-[#1B6B46]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{isDone ? 'संकल्प पूर्ण' : 'पूर्ण चिन्हित करें'}</span>
                    </button>
                  </div>

                  {/* Metadata Line: Timing & Materials */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-[#645B50] pt-1">
                    <p>
                      <strong className="font-medium text-[#1C1814]">उत्तम समय:</strong>{' '}
                      {rem.timingHi}
                    </p>
                    <p>
                      <strong className="font-medium text-[#1C1814]">दिशा व सामग्री:</strong>{' '}
                      {rem.directionOrItemsHi}
                    </p>
                  </div>

                  {/* Step-by-Step Procedure */}
                  <p className="text-sm text-[#1C1814] leading-relaxed">
                    {rem.procedureHi}
                  </p>

                  {/* Optional Sanskrit Mantra Box with Copy Button */}
                  {rem.mantraSanskrit && (
                    <div className="p-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div>
                        <p className="text-[11px] text-[#645B50]">
                          शास्त्रीय मंत्र / संकल्प वचन:
                        </p>
                        <p className="font-display text-base text-[#1C1814] mt-0.5">
                          {rem.mantraSanskrit}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyMantra(rem.id, rem.mantraSanskrit!)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                      >
                        {copiedKey === rem.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#1B6B46]" aria-hidden="true" />
                            <span>कॉपी हुआ</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                            <span>मंत्र कॉपी करें</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  <p className="text-xs text-[#1B6B46] leading-relaxed">
                    <strong className="font-semibold">आध्यात्मिक फल:</strong>{' '}
                    {rem.benefitHi}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Auspicious Days Footer Strip */}
          <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-1.5 text-xs">
            <p className="font-semibold text-[#1C1814] inline-flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span>पितृ तर्पण व श्राद्ध के सर्वाधिक पुण्यदायी दिवस</span>
            </p>
            <ul className="space-y-1 text-[#645B50] list-disc pl-4">
              {report.auspiciousRitualDaysHi.map((dayStr, idx) => (
                <li key={idx}>{dayStr}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};
