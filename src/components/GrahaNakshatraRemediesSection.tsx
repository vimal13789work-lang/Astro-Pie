import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Home,
  Leaf,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useUserProfile } from '../context/UserProfileContext';
import {
  EvaluatedGrahaRemedy,
  NAKSHATRA_REMEDY_LIBRARY,
  buildGrahaNakshatraRemedyReport,
  getNakshatraEnvAndPrecautions,
} from '../lib/grahaNakshatraRemedies';
import { VedicSectionDeepAnalysis } from './VedicSectionDeepAnalysis';

type RemediesSubTab = 'graha' | 'nakshatra' | 'dosha';
type GrahaFilterMode = 'low-priority' | 'strong-only' | 'all';

const STORAGE_CHECKED_REMEDIES_KEY = 'surya_panchang_home_remedies_checked_v1';

function loadCheckedRemedyIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_CHECKED_REMEDIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

function getTierBadgeStyle(tier: EvaluatedGrahaRemedy['tier']): string {
  if (tier === 'low') {
    return 'text-[#9F2B2B] bg-[#FDF6F4] border-[#9F2B2B]/40';
  }
  if (tier === 'moderate') {
    return 'text-[#8A5A12] bg-[#FAF5EB] border-[#8A5A12]/40';
  }
  return 'text-[#1B6B46] bg-[#F2F7F4] border-[#1B6B46]/35';
}

function getPowerBarColor(tier: EvaluatedGrahaRemedy['tier']): string {
  if (tier === 'low') return 'bg-[#9F2B2B]';
  if (tier === 'moderate') return 'bg-[#B57B1B]';
  return 'bg-[#1B6B46]';
}

export const GrahaNakshatraRemediesSection: React.FC = () => {
  const { kundali, ashtakavargaReport, doshReport } = useUserProfile();

  const report = useMemo(
    () => buildGrahaNakshatraRemedyReport(kundali, ashtakavargaReport, doshReport),
    [kundali, ashtakavargaReport, doshReport]
  );

  const [activeTab, setActiveTab] = useState<RemediesSubTab>('graha');
  const [grahaFilter, setGrahaFilter] = useState<GrahaFilterMode>(() =>
    report.lowPowerPlanets.length > 0 ? 'low-priority' : 'all'
  );
  const [inspectedNakshatraIdx, setInspectedNakshatraIdx] = useState<number | null>(
    null
  );
  const [showAllDoshas, setShowAllDoshas] = useState<boolean>(false);
  const [checkedIds, setCheckedIds] = useState<string[]>(() =>
    loadCheckedRemedyIds()
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_CHECKED_REMEDIES_KEY,
        JSON.stringify(checkedIds)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [checkedIds]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const toggleChecked = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const displayedPlanets = useMemo(() => {
    if (grahaFilter === 'all') {
      return [...report.allPlanets].sort((a, b) => a.powerScore - b.powerScore);
    }
    if (grahaFilter === 'strong-only') {
      if (report.strongPlanets.length > 0) {
        return report.strongPlanets;
      }
      return [...report.allPlanets]
        .sort((a, b) => b.powerScore - a.powerScore)
        .slice(0, 3);
    }
    if (report.lowPowerPlanets.length > 0) {
      return report.lowPowerPlanets;
    }
    // If no low-power planets, show lowest-scoring 3 moderate ones so user still gets practical balancing advice
    return [...report.allPlanets]
      .sort((a, b) => a.powerScore - b.powerScore)
      .slice(0, 3);
  }, [grahaFilter, report.allPlanets, report.lowPowerPlanets, report.strongPlanets]);

  const activeNakshatra = useMemo(() => {
    if (inspectedNakshatraIdx === null) return report.janmaNakshatra;
    return (
      NAKSHATRA_REMEDY_LIBRARY[inspectedNakshatraIdx] ?? report.janmaNakshatra
    );
  }, [inspectedNakshatraIdx, report.janmaNakshatra]);

  const activeNakshatraEnv = useMemo(
    () => getNakshatraEnvAndPrecautions(activeNakshatra.index),
    [activeNakshatra.index]
  );

  const isViewingOwnNakshatra =
    inspectedNakshatraIdx === null ||
    inspectedNakshatraIdx === report.janmaNakshatra.index;

  const displayedDoshas = useMemo(() => {
    if (showAllDoshas || report.presentDoshaCount === 0) {
      return report.doshaGuides;
    }
    return report.doshaGuides.filter((item) => item.dosh.present);
  }, [report.doshaGuides, report.presentDoshaCount, showAllDoshas]);

  const copyText = async (id: string, text: string) => {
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
      copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <section
      id="graha-nakshatra-remedies"
      aria-labelledby="graha-nakshatra-remedies-heading"
      className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden scroll-mt-24"
    >
      {/* Section Header */}
      <div className="px-5 py-5 sm:px-6 bg-[#FAF8F4] border-b border-[#E4DDD1] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#B83B1D]">
              ग्रह बल · व्यवहार, वातावरण प्रभाव, घरेलू उपाय एवं सावधानियाँ
            </p>
            <h2
              id="graha-nakshatra-remedies-heading"
              className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
            >
              प्रबल व कमज़ोर ग्रह, नक्षत्र और दोष — व्यवहार, परिवेश, उपाय व सावधानियाँ
            </h2>
            <p className="mt-1.5 text-sm text-[#645B50] max-w-3xl leading-relaxed">
              आपकी कुंडली के प्रबल (Powerful) एवं कमज़ोर (Weak) ग्रहों, जन्म नक्षत्र तथा दोषों का आपके स्वभाव, घर-कार्यस्थल के वातावरण पर प्रभाव, सरल घरेलू उपाय और विशेष सावधानियाँ।
            </p>
          </div>

          {/* Compact Chart Strength Telemetry */}
          <div className="grid grid-cols-3 gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab('graha');
                setGrahaFilter('low-priority');
              }}
              className="px-3 py-2 bg-[#FDF6F4] border border-[#9F2B2B]/35 hover:border-[#9F2B2B] rounded-md text-center transition-colors cursor-pointer"
            >
              <p className="text-[11px] text-[#9F2B2B] font-medium">कमज़ोर ग्रह</p>
              <p className="font-mono tabular-nums text-lg font-semibold text-[#9F2B2B]">
                {report.lowPowerPlanets.length}
              </p>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('graha');
                setGrahaFilter('all');
              }}
              className="px-3 py-2 bg-[#FAF5EB] border border-[#8A5A12]/35 hover:border-[#8A5A12] rounded-md text-center transition-colors cursor-pointer"
            >
              <p className="text-[11px] text-[#8A5A12] font-medium">मध्यम ग्रह</p>
              <p className="font-mono tabular-nums text-lg font-semibold text-[#8A5A12]">
                {report.moderatePlanets.length}
              </p>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('graha');
                setGrahaFilter('strong-only');
              }}
              className="px-3 py-2 bg-[#F2F7F4] border border-[#1B6B46]/35 hover:border-[#1B6B46] rounded-md text-center transition-colors cursor-pointer"
            >
              <p className="text-[11px] text-[#1B6B46] font-medium">प्रबल ग्रह</p>
              <p className="font-mono tabular-nums text-lg font-semibold text-[#1B6B46]">
                {report.strongPlanets.length}
              </p>
            </button>
          </div>
        </div>

        {/* Sub-Tab Selector */}
        <div
          role="tablist"
          aria-label="उपाय एवं व्यवहार खंड"
          className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'graha'}
            onClick={() => setActiveTab('graha')}
            className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
              activeTab === 'graha'
                ? 'bg-[#FFFFFF] text-[#1C1814] border border-[#E4DDD1]'
                : 'text-[#645B50] hover:text-[#1C1814] border border-transparent'
            }`}
          >
            <Home className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
            <span>प्रबल व कमज़ोर ग्रह (व्यवहार, वातावरण व उपाय)</span>
            <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
              (9)
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'nakshatra'}
            onClick={() => setActiveTab('nakshatra')}
            className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
              activeTab === 'nakshatra'
                ? 'bg-[#FFFFFF] text-[#1C1814] border border-[#E4DDD1]'
                : 'text-[#645B50] hover:text-[#1C1814] border border-transparent'
            }`}
          >
            <Leaf className="w-3.5 h-3.5 text-[#1B6B46]" aria-hidden="true" />
            <span>जन्म नक्षत्र उपाय व स्वभाव ({report.janmaNakshatra.nameHi})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'dosha'}
            onClick={() => setActiveTab('dosha')}
            className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
              activeTab === 'dosha'
                ? 'bg-[#FFFFFF] text-[#1C1814] border border-[#E4DDD1]'
                : 'text-[#645B50] hover:text-[#1C1814] border border-transparent'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#8A5A12]" aria-hidden="true" />
            <span>दोष व्यवहार प्रभाव व घरेलू उपाय</span>
            <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
              ({report.presentDoshaCount})
            </span>
          </button>
        </div>
      </div>

      {/* TAB 1: LOW-POWER GRAHA BEHAVIOURAL DIFFERENCE & HOME REMEDIES */}
      {activeTab === 'graha' && (
        <div className="p-5 sm:p-6 space-y-5">
          {/* Filter Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E4DDD1]">
            <p className="text-xs text-[#645B50]">
              {report.lowPowerPlanets.length > 0 ? (
                <>
                  आपकी कुंडली में{' '}
                  <strong className="text-[#9F2B2B] font-semibold">
                    {report.lowPowerPlanets.map((p) => p.planet.nameHi).join(', ')}
                  </strong>{' '}
                  न्यून बल में हैं — इनके घरेलू उपाय व व्यवहार सुधार प्राथमिकता से अपनाएँ।
                </>
              ) : (
                'आपकी कुंडली में कोई ग्रह अत्यंत कमज़ोर नहीं है — नीचे सबसे कम अंक वाले ग्रहों का व्यवहार अंतर व संतुलन सुझाव दिया गया है।'
              )}
            </p>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setGrahaFilter('low-priority')}
                className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                  grahaFilter === 'low-priority'
                    ? 'bg-[#9F2B2B] text-[#FAF8F4] border-[#9F2B2B]'
                    : 'bg-[#FAF8F4] text-[#645B50] border-[#E4DDD1] hover:text-[#1C1814]'
                }`}
              >
                कमज़ोर ग्रह ({report.lowPowerPlanets.length > 0 ? report.lowPowerPlanets.length : 3})
              </button>
              <button
                type="button"
                onClick={() => setGrahaFilter('strong-only')}
                className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                  grahaFilter === 'strong-only'
                    ? 'bg-[#1B6B46] text-[#FAF8F4] border-[#1B6B46]'
                    : 'bg-[#FAF8F4] text-[#645B50] border-[#E4DDD1] hover:text-[#1C1814]'
                }`}
              >
                प्रबल ग्रह ({report.strongPlanets.length > 0 ? report.strongPlanets.length : 3})
              </button>
              <button
                type="button"
                onClick={() => setGrahaFilter('all')}
                className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                  grahaFilter === 'all'
                    ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                    : 'bg-[#FAF8F4] text-[#645B50] border-[#E4DDD1] hover:text-[#1C1814]'
                }`}
              >
                सभी ९ नवग्रह
              </button>
            </div>
          </div>

          {/* Planet Cards */}
          <div className="space-y-5">
            {displayedPlanets.map((item) => {
              const copyKey = `graha-${item.planet.key}`;
              const isCopied = copiedId === copyKey;
              return (
                <article
                  key={item.planet.key}
                  className="border border-[#E4DDD1] rounded-lg overflow-hidden bg-[#FFFFFF]"
                >
                  {/* Card Top Band */}
                  <div className="px-4 py-3.5 bg-[#FAF8F4] border-b border-[#E4DDD1] flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="text-lg font-semibold text-[#B83B1D]"
                          aria-hidden="true"
                        >
                          {item.guide.symbol}
                        </span>
                        <h3 className="font-display text-lg font-semibold text-[#1C1814]">
                          {item.planet.nameHi}
                        </h3>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 border rounded-sm ${getTierBadgeStyle(
                            item.tier
                          )}`}
                        >
                          {item.tierLabelHi} · {item.powerScore}%
                        </span>
                        <span className="text-xs text-[#645B50]">
                          {item.planet.rashiNameHi} राशि · {item.planet.house}वाँ भाव ·{' '}
                          {item.planet.dignityLabelHi}
                          {item.planet.isCombust ? ' · अस्त' : ''}
                          {item.planet.isRetrograde &&
                          item.planet.key !== 'rahu' &&
                          item.planet.key !== 'ketu'
                            ? ' · वक्री'
                            : ''}
                          {item.bavBindus !== null
                            ? ` · अष्टकवर्ग ${item.bavBindus}/8`
                            : ''}
                        </span>
                      </div>
                      <p className="text-xs text-[#645B50]">{item.guide.domainHi}</p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="w-28">
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#645B50] mb-1">
                          <span>बल स्तर</span>
                          <span className="font-semibold text-[#1C1814]">
                            {item.powerScore}/100
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-[#E4DDD1] rounded-xs overflow-hidden">
                          <div
                            className={`h-full ${getPowerBarColor(item.tier)}`}
                            style={{ width: `${item.powerScore}%` }}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const isStrong = item.tier === 'strong';
                          void copyText(
                            copyKey,
                            [
                              `${item.planet.nameHi} (${item.tierLabelHi} · ${item.powerScore}%)`,
                              `स्थिति: ${item.planet.rashiNameHi} राशि, ${item.planet.house}वाँ भाव`,
                              `${isStrong ? 'प्रबल होने पर व्यवहार' : 'कमज़ोर होने पर व्यवहार'}: ${(isStrong
                                ? item.guide.strongBehaviourHi
                                : item.guide.weakBehaviourHi
                              ).join(' ')}`,
                              `${isStrong ? 'प्रबल होने पर परिवेश प्रभाव' : 'कमज़ोर होने पर परिवेश प्रभाव'}: ${(isStrong
                                ? item.envAndPrecautions.strongEnvironmentHi
                                : item.envAndPrecautions.weakEnvironmentHi
                              ).join(' ')}`,
                              `सरल घरेलू उपाय:\n- ${item.guide.homeRemediesHi.join('\n- ')}`,
                              `विशेष सावधानियाँ:\n- ${item.activePrecautionsHi.join('\n- ')}`,
                              `मंत्र (${item.guide.weekdayHi}): ${item.guide.mantraHi}`,
                            ].join('\n')
                          );
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] text-xs font-medium text-[#645B50] bg-[#FFFFFF] border border-[#E4DDD1] rounded-md hover:border-[#1C1814] hover:text-[#1C1814] transition-colors cursor-pointer"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#1B6B46]" aria-hidden="true" />
                            <span className="text-[#1B6B46]">कॉपी</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>कॉपी</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-4 space-y-4">
                    {/* Personal Diagnostic Line + Reasons */}
                    <div className="space-y-2">
                      <p className="text-sm text-[#1C1814] leading-relaxed">
                        {item.personalBehaviourNoteHi}
                      </p>
                      {(item.weaknessReasonsHi.length > 0 ||
                        item.strengthNotesHi.length > 0) && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          {item.weaknessReasonsHi.map((reason) => (
                            <span
                              key={reason}
                              className="px-2 py-0.5 bg-[#FDF6F4] text-[#9F2B2B] border border-[#9F2B2B]/30 rounded-sm font-medium"
                            >
                              कमज़ोरी कारण: {reason}
                            </span>
                          ))}
                          {item.strengthNotesHi.map((note) => (
                            <span
                              key={note}
                              className="px-2 py-0.5 bg-[#F2F7F4] text-[#1B6B46] border border-[#1B6B46]/30 rounded-sm font-medium"
                            >
                              सहायक बल: {note}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 1. Side-by-Side Behavioural Difference Comparison */}
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-[#645B50] uppercase tracking-wide">
                        १. स्वभाव व व्यवहार पर प्रभाव (Behaviour Effect)
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div
                          className={`p-3.5 bg-[#F2F7F4] border rounded-md space-y-2 ${
                            item.tier === 'strong'
                              ? 'border-[#1B6B46]'
                              : 'border-[#1B6B46]/25'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-[#1B6B46]">
                              प्रबल {item.planet.nameHi} का व्यवहार
                            </p>
                            {item.tier === 'strong' && (
                              <span className="text-[10px] font-semibold text-[#1B6B46] bg-[#FFFFFF] border border-[#1B6B46]/35 px-1.5 py-0.5 rounded-sm">
                                आपकी कुंडली में सक्रिय
                              </span>
                            )}
                          </div>
                          <ul className="space-y-1.5 text-xs text-[#1C1814] leading-relaxed list-disc pl-4">
                            {item.guide.strongBehaviourHi.map((line) => (
                              <li key={line}>{line}</li>
                            ))}
                          </ul>
                        </div>

                        <div
                          className={`p-3.5 bg-[#FDF6F4] border rounded-md space-y-2 ${
                            item.tier === 'low'
                              ? 'border-[#9F2B2B]'
                              : 'border-[#9F2B2B]/25'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-[#9F2B2B]">
                              कमज़ोर {item.planet.nameHi} का व्यवहार अंतर
                            </p>
                            {item.tier === 'low' && (
                              <span className="text-[10px] font-semibold text-[#9F2B2B] bg-[#FFFFFF] border border-[#9F2B2B]/35 px-1.5 py-0.5 rounded-sm">
                                आपकी कुंडली में सक्रिय
                              </span>
                            )}
                          </div>
                          <ul className="space-y-1.5 text-xs text-[#1C1814] leading-relaxed list-disc pl-4">
                            {item.guide.weakBehaviourHi.map((line) => (
                              <li key={line}>{line}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* 2. Side-by-Side Environment Effect (Home, Workplace & Social Surroundings) */}
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-[#645B50] inline-flex items-center gap-1.5">
                        <Compass className="w-3.5 h-3.5 text-[#8A5A12]" aria-hidden="true" />
                        <span>२. घर, कार्यस्थल व परिवेश पर प्रभाव (Environment Effect)</span>
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-1.5">
                          <p className="text-xs font-semibold text-[#1B6B46]">
                            प्रबल {item.planet.nameHi} होने पर वातावरण
                          </p>
                          <ul className="space-y-1.5 text-xs text-[#1C1814] leading-relaxed list-disc pl-4">
                            {item.envAndPrecautions.strongEnvironmentHi.map((line) => (
                              <li key={line}>{line}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-1.5">
                          <p className="text-xs font-semibold text-[#9F2B2B]">
                            कमज़ोर {item.planet.nameHi} होने पर वातावरण
                          </p>
                          <ul className="space-y-1.5 text-xs text-[#1C1814] leading-relaxed list-disc pl-4">
                            {item.envAndPrecautions.weakEnvironmentHi.map((line) => (
                              <li key={line}>{line}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* 3. Actionable Home Remedies Checklist */}
                    <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#1C1814]">
                          ३. {item.planet.nameHi} हेतु सरल घरेलू उपाय (Home Remedies)
                        </p>
                        <span className="text-[11px] font-medium text-[#8A5A12]">
                          प्रमुख वार: {item.guide.weekdayHi} · देवता: {item.guide.deityHi}
                        </span>
                      </div>

                      <div className="space-y-2">
                        {item.guide.homeRemediesHi.map((remedy, idx) => {
                          const stepId = `graha-${item.planet.key}-${idx}`;
                          const done = checkedIds.includes(stepId);
                          return (
                            <label
                              key={stepId}
                              className="flex items-start gap-2.5 text-xs text-[#1C1814] cursor-pointer leading-relaxed"
                            >
                              <input
                                type="checkbox"
                                checked={done}
                                onChange={() => toggleChecked(stepId)}
                                className="mt-0.5 accent-[#B83B1D] w-3.5 h-3.5 shrink-0 cursor-pointer"
                              />
                              <span className={done ? 'line-through text-[#645B50]' : ''}>
                                {remedy}
                              </span>
                            </label>
                          );
                        })}
                      </div>

                      <div className="pt-2.5 border-t border-[#E4DDD1] grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                        <div>
                          <span className="text-[#645B50] block">वैदिक बीज मंत्र</span>
                          <span className="font-medium text-[#B83B1D]">
                            {item.guide.mantraHi}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#645B50] block">दैनिक आदत सुझाव</span>
                          <span className="text-[#1C1814]">{item.guide.dailyHabitsHi}</span>
                        </div>
                      </div>
                    </div>

                    {/* 4. Dedicated Precautions Panel (Tailored to Strong vs Weak State) */}
                    <div className="p-3.5 bg-[#FAF5EB] border border-[#8A5A12]/35 rounded-md space-y-2">
                      <p className="text-xs font-semibold text-[#8A5A12] inline-flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          ४. विशेष सावधानियाँ (Precautions —{' '}
                          {item.tier === 'strong'
                            ? 'प्रबल ग्रह के अति-प्रभाव से संतुलन हेतु'
                            : 'न्यून/मध्यम बल की रक्षा हेतु'}
                          )
                        </span>
                      </p>
                      <ul className="space-y-1 text-xs text-[#1C1814] leading-relaxed list-disc pl-4">
                        {item.activePrecautionsHi.map((pLine) => (
                          <li key={pLine}>{pLine}</li>
                        ))}
                      </ul>
                      <p className="text-[11px] text-[#9F2B2B] pt-1 border-t border-[#8A5A12]/20">
                        <strong className="font-semibold">इन आदतों से बचें:</strong>{' '}
                        {item.guide.avoidHi}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: JANMA NAKSHATRA HOME REMEDIES & BEHAVIOURAL TRAITS */}
      {activeTab === 'nakshatra' && (
        <div className="p-5 sm:p-6 space-y-5">
          {/* Nakshatra Header + Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E4DDD1]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-xl text-[#1C1814]">
                  {activeNakshatra.nameHi} नक्षत्र
                  {isViewingOwnNakshatra ? ` (चरण ${report.janmaNakshatraPada})` : ''}
                </h3>
                {isViewingOwnNakshatra && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 bg-[#F2F7F4] text-[#1B6B46] border border-[#1B6B46]/35 rounded-sm">
                    आपका जन्म नक्षत्र
                  </span>
                )}
                {activeNakshatra.isGandmool && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 bg-[#FAF5EB] text-[#8A5A12] border border-[#8A5A12]/40 rounded-sm">
                    गण्डमूल नक्षत्र श्रेणी
                  </span>
                )}
              </div>
              <p className="text-xs text-[#645B50] mt-1">
                स्वामी ग्रह: <strong className="text-[#1C1814]">{activeNakshatra.lordHi}</strong> ·
                देवता: <strong className="text-[#1C1814]">{activeNakshatra.deityHi}</strong> ·
                नक्षत्र वृक्ष/पौधा: <strong className="text-[#1B6B46]">{activeNakshatra.treeHi}</strong>
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                aria-label="नक्षत्र चुनें"
                value={activeNakshatra.index}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  setInspectedNakshatraIdx(
                    idx === report.janmaNakshatra.index ? null : idx
                  );
                }}
                className="px-2.5 py-1.5 min-h-[34px] text-xs font-medium bg-[#FAF8F4] text-[#1C1814] border border-[#E4DDD1] rounded-md focus:outline-none focus:border-[#B83B1D] cursor-pointer"
              >
                {NAKSHATRA_REMEDY_LIBRARY.map((n) => (
                  <option key={n.index} value={n.index}>
                    {n.index + 1}. {n.nameHi}
                    {n.index === report.janmaNakshatra.index ? ' (आपका)' : ''}
                  </option>
                ))}
              </select>

              {!isViewingOwnNakshatra && (
                <button
                  type="button"
                  onClick={() => setInspectedNakshatraIdx(null)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium text-[#B83B1D] bg-[#FFFFFF] border border-[#E4DDD1] rounded-md hover:border-[#B83B1D] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>मेरा नक्षत्र</span>
                </button>
              )}
            </div>
          </div>

          {activeNakshatra.isGandmool && (
            <div className="p-3.5 bg-[#FAF5EB] border border-[#8A5A12]/35 rounded-md flex items-start gap-2.5 text-xs text-[#1C1814] leading-relaxed">
              <AlertTriangle className="w-4 h-4 text-[#8A5A12] shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                <strong className="font-semibold text-[#8A5A12]">गण्डमूल नक्षत्र मार्गदर्शन:</strong>{' '}
                {activeNakshatra.nameHi} एक संवेदनशील संधि (गण्डमूल) नक्षत्र है — यह भय का नहीं, बल्कि तीव्र ऊर्जा को सही दिशा देने का संकेत है। नियमित श्री गणेश/शिव स्मरण, नक्षत्र वृक्ष की सेवा और नीचे दिए गए शांत दैनिक अभ्यास इसके सर्वोत्तम घरेलू उपाय हैं।
              </p>
            </div>
          )}

          {/* 1. Nakshatra Behaviour Comparison */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-[#645B50]">
              १. नक्षत्र का स्वभाव व व्यवहार पर प्रभाव (Behaviour Effect)
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="p-4 bg-[#F2F7F4] border border-[#1B6B46]/25 rounded-md space-y-1.5">
                <p className="text-xs font-semibold text-[#1B6B46]">
                  संतुलित अवस्था में स्वभाव व शक्ति
                </p>
                <p className="text-sm text-[#1C1814] leading-relaxed">
                  {activeNakshatra.balancedBehaviourHi}
                </p>
              </div>
              <div className="p-4 bg-[#FDF6F4] border border-[#9F2B2B]/25 rounded-md space-y-1.5">
                <p className="text-xs font-semibold text-[#9F2B2B]">
                  असंतुलन होने पर व्यवहार में अंतर
                </p>
                <p className="text-sm text-[#1C1814] leading-relaxed">
                  {activeNakshatra.imbalancedBehaviourHi}
                </p>
              </div>
            </div>
          </div>

          {/* 2. Nakshatra Environment Effect */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-[#645B50] inline-flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#8A5A12]" aria-hidden="true" />
              <span>२. घर, कार्यस्थल व परिवेश पर प्रभाव (Environment Effect)</span>
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-1">
                <p className="text-xs font-semibold text-[#1B6B46]">
                  संतुलित नक्षत्र परिवेश
                </p>
                <p className="text-xs text-[#1C1814] leading-relaxed">
                  {activeNakshatraEnv.balancedEnvironmentHi}
                </p>
              </div>
              <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-1">
                <p className="text-xs font-semibold text-[#9F2B2B]">
                  असंतुलित अवस्था में परिवेश प्रभाव
                </p>
                <p className="text-xs text-[#1C1814] leading-relaxed">
                  {activeNakshatraEnv.imbalancedEnvironmentHi}
                </p>
              </div>
            </div>
          </div>

          {/* 3. Nakshatra Home Remedies */}
          <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-3">
            <p className="text-xs font-semibold text-[#1C1814]">
              ३. {activeNakshatra.nameHi} नक्षत्र के सरल घरेलू उपाय एवं प्रकृति जुड़ाव
            </p>
            <div className="space-y-2">
              {activeNakshatra.homeRemediesHi.map((rem, idx) => {
                const stepId = `nak-${activeNakshatra.index}-${idx}`;
                const done = checkedIds.includes(stepId);
                return (
                  <label
                    key={stepId}
                    className="flex items-start gap-2.5 text-sm text-[#1C1814] cursor-pointer leading-relaxed"
                  >
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={() => toggleChecked(stepId)}
                      className="mt-1 accent-[#1B6B46] w-3.5 h-3.5 shrink-0 cursor-pointer"
                    />
                    <span className={done ? 'line-through text-[#645B50]' : ''}>
                      {rem}
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#E4DDD1] grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[#645B50] block">नक्षत्र देवता मंत्र</span>
                <span className="font-medium text-[#B83B1D]">
                  {activeNakshatra.mantraHi}
                </span>
              </div>
              <div>
                <span className="text-[#645B50] block">दैनिक स्वभाव संतुलन सूत्र</span>
                <span className="text-[#1C1814]">{activeNakshatra.dailyFocusHi}</span>
              </div>
            </div>
          </div>

          {/* 4. Nakshatra Precautions */}
          <div className="p-4 bg-[#FAF5EB] border border-[#8A5A12]/35 rounded-md space-y-2">
            <p className="text-xs font-semibold text-[#8A5A12] inline-flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>४. {activeNakshatra.nameHi} नक्षत्र हेतु विशेष सावधानियाँ (Precautions)</span>
            </p>
            <ul className="space-y-1.5 text-xs text-[#1C1814] leading-relaxed list-disc pl-4">
              {activeNakshatraEnv.precautionsHi.map((pLine) => (
                <li key={pLine}>{pLine}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB 3: DOSHA BEHAVIOURAL IMPACT & HOME REMEDIES */}
      {activeTab === 'dosha' && (
        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E4DDD1]">
            <p className="text-xs text-[#645B50]">
              {report.presentDoshaCount > 0
                ? `आपकी कुंडली में ${report.presentDoshaCount} सक्रिय दोष/योग चिन्हित हुए हैं — नीचे उनसे व्यवहार में दिखने वाला अंतर व घर पर करने योग्य शांत उपाय दिए गए हैं।`
                : 'आपकी कुंडली प्रमुख दोषों से मुक्त है — ज्ञान हेतु नीचे सभी प्रमुख दोषों के व्यवहार प्रभाव व घरेलू उपाय देखे जा सकते हैं।'}
            </p>
            {report.presentDoshaCount > 0 && (
              <button
                type="button"
                onClick={() => setShowAllDoshas((prev) => !prev)}
                className="px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FAF8F4] text-[#1C1814] border border-[#E4DDD1] rounded-md hover:border-[#1C1814] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                {showAllDoshas
                  ? `केवल सक्रिय दोष (${report.presentDoshaCount})`
                  : `सभी प्रमुख दोष देखें (${report.doshaGuides.length})`}
              </button>
            )}
          </div>

          <div className="space-y-4">
            {displayedDoshas.map(({ dosh, guide, envAndPrecautions }) => (
              <article
                key={dosh.id}
                className="border border-[#E4DDD1] rounded-lg overflow-hidden bg-[#FFFFFF]"
              >
                <div className="px-4 py-3 bg-[#FAF8F4] border-b border-[#E4DDD1] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-semibold text-[#1C1814]">
                      {guide.nameHi}
                    </h3>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 border rounded-sm ${
                        dosh.present
                          ? 'bg-[#FDF6F4] text-[#9F2B2B] border-[#9F2B2B]/40'
                          : 'bg-[#F2F7F4] text-[#1B6B46] border-[#1B6B46]/35'
                      }`}
                    >
                      {dosh.present ? `सक्रिय · ${dosh.severityLabelHi}` : 'कुंडली में नहीं'}
                    </span>
                  </div>
                  <span className="text-xs text-[#645B50]">
                    प्रमुख दिन: <strong className="text-[#1C1814]">{guide.weekdayHi}</strong>
                  </span>
                </div>

                <div className="p-4 space-y-3.5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3.5 bg-[#FDF6F4] border border-[#9F2B2B]/25 rounded-md space-y-1">
                      <p className="text-xs font-semibold text-[#9F2B2B]">
                        १. इस दोष से व्यवहार व अनुभव में अंतर
                      </p>
                      <p className="text-xs text-[#1C1814] leading-relaxed">
                        {guide.behaviourDifferenceHi}
                      </p>
                    </div>
                    <div className="p-3.5 bg-[#F2F7F4] border border-[#1B6B46]/25 rounded-md space-y-1">
                      <p className="text-xs font-semibold text-[#1B6B46]">
                        संतुलन के बाद सकारात्मक रूपांतरण
                      </p>
                      <p className="text-xs text-[#1C1814] leading-relaxed">
                        {guide.balancedShiftHi}
                      </p>
                    </div>
                  </div>

                  {/* Dosha Environment Effect */}
                  <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-1">
                    <p className="text-xs font-semibold text-[#1C1814] inline-flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-[#8A5A12]" aria-hidden="true" />
                      <span>२. घर, संबंध व कार्य-परिवेश पर प्रभाव (Environment Effect)</span>
                    </p>
                    <p className="text-xs text-[#1C1814] leading-relaxed">
                      {envAndPrecautions.environmentEffectHi}
                    </p>
                  </div>

                  {/* Dosha Home Remedies */}
                  <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2.5">
                    <p className="text-xs font-semibold text-[#1C1814]">
                      ३. घर पर करने योग्य सरल उपाय (Home Remedies)
                    </p>
                    <div className="space-y-1.5">
                      {guide.homeRemediesHi.map((rem, idx) => {
                        const stepId = `dosh-home-${dosh.id}-${idx}`;
                        const done = checkedIds.includes(stepId);
                        return (
                          <label
                            key={stepId}
                            className="flex items-start gap-2.5 text-xs text-[#1C1814] cursor-pointer leading-relaxed"
                          >
                            <input
                              type="checkbox"
                              checked={done}
                              onChange={() => toggleChecked(stepId)}
                              className="mt-0.5 accent-[#B83B1D] w-3.5 h-3.5 shrink-0 cursor-pointer"
                            />
                            <span className={done ? 'line-through text-[#645B50]' : ''}>
                              {rem}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    <p className="text-xs text-[#645B50] pt-2 border-t border-[#E4DDD1]">
                      <strong className="text-[#1C1814]">शांति मंत्र:</strong>{' '}
                      <span className="text-[#B83B1D] font-medium">{guide.mantraHi}</span>
                    </p>
                  </div>

                  {/* Dosha Precautions */}
                  <div className="p-3.5 bg-[#FAF5EB] border border-[#8A5A12]/35 rounded-md space-y-1.5">
                    <p className="text-xs font-semibold text-[#8A5A12] inline-flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>४. विशेष सावधानियाँ (Precautions)</span>
                    </p>
                    <ul className="space-y-1 text-xs text-[#1C1814] leading-relaxed list-disc pl-4">
                      {envAndPrecautions.precautionsHi.map((pLine) => (
                        <li key={pLine}>{pLine}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      <div className="px-5 sm:px-6 pb-6">
        <VedicSectionDeepAnalysis
          sectionId="graha-nakshatra-remedies"
          variant="embedded"
        />
      </div>

      {/* Footer Note */}
      <div className="px-5 py-3 bg-[#FAF8F4] border-t border-[#E4DDD1] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#645B50]">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#1B6B46]" aria-hidden="true" />
          <span>
            सभी उपाय पूर्णतः सात्त्विक, सुरक्षित और घर पर सहजता से अपनाने योग्य दैनिक अभ्यास हैं।
          </span>
        </span>
        {checkedIds.length > 0 && (
          <button
            type="button"
            onClick={() => setCheckedIds([])}
            className="text-[#B83B1D] hover:underline underline-offset-4 cursor-pointer"
          >
            चेकलिस्ट रीसेट करें ({checkedIds.length})
          </button>
        )}
      </div>
    </section>
  );
};
