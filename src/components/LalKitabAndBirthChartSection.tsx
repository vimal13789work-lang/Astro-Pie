import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Home,
  Layers,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import { useUserProfile } from '../context/UserProfileContext';
import {
  LalKitabVerdict,
  buildLalKitabAndEasternReport,
} from '../lib/lalKitabAnalysis';

type AnalysisTabId = 'lal-kitab' | 'birth-chart' | 'rins' | 'eastern';
type PlanetVerdictFilter = 'all' | 'challenging' | 'good';

const STORAGE_LK_CHECKED_KEY = 'surya_panchang_lalkitab_remedies_v1';

function loadCheckedIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_LK_CHECKED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

function getVerdictTextColor(verdict: LalKitabVerdict): string {
  if (verdict === 'good') return 'text-[#1B6B46]';
  if (verdict === 'mixed') return 'text-[#8A5A12]';
  return 'text-[#9F2B2B]';
}

interface LalKitabAndBirthChartSectionProps {
  onOpenSettings?: () => void;
}

export const LalKitabAndBirthChartSection: React.FC<
  LalKitabAndBirthChartSectionProps
> = ({ onOpenSettings }) => {
  const { profile, kundali, ashtakavargaReport, astrologyPrefs } =
    useUserProfile();

  const [activeTab, setActiveTab] = useState<AnalysisTabId>('lal-kitab');
  const [planetFilter, setPlanetFilter] = useState<PlanetVerdictFilter>(() =>
    astrologyPrefs.remedyFocusMode === 'weak-first' ? 'all' : 'all'
  );
  const [checkedIds, setCheckedIds] = useState<string[]>(() => loadCheckedIds());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LK_CHECKED_KEY, JSON.stringify(checkedIds));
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

  // If user hides Eastern astrology in Settings while viewing that tab, return gracefully
  useEffect(() => {
    if (!astrologyPrefs.showEasternAstrology && activeTab === 'eastern') {
      setActiveTab('lal-kitab');
    }
  }, [astrologyPrefs.showEasternAstrology, activeTab]);

  const report = useMemo(
    () =>
      buildLalKitabAndEasternReport(
        kundali,
        ashtakavargaReport,
        profile.birthDateStr
      ),
    [kundali, ashtakavargaReport, profile.birthDateStr]
  );

  const visiblePlanets = useMemo(() => {
    const base =
      planetFilter === 'challenging'
        ? report.challengingPlanets.length > 0
          ? report.challengingPlanets
          : report.planets.filter((p) => p.verdict !== 'good')
        : planetFilter === 'good'
        ? report.goodPlanets
        : report.planets;

    if (astrologyPrefs.remedyFocusMode === 'weak-first') {
      const rank: Record<LalKitabVerdict, number> = {
        challenging: 0,
        mixed: 1,
        good: 2,
      };
      return [...base].sort((a, b) => rank[a.verdict] - rank[b.verdict]);
    }
    return base;
  }, [report, planetFilter, astrologyPrefs.remedyFocusMode]);

  const toggleChecked = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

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
      copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 2200);
    }
  };

  const handleCopyFullSummary = () => {
    const owner = profile.name.trim()
      ? `${profile.name.trim()} (${kundali.lagnaRashiNameHi} लग्न · ${kundali.avakahada.janmaRashiHi} राशि)`
      : `${kundali.lagnaRashiNameHi} लग्न · ${kundali.avakahada.janmaRashiHi} राशि`;

    const lines: string[] = [
      `लाल किताब, प्राच्य ज्योतिष एवं जन्म कुंडली विश्लेषण — ${owner}`,
      report.overallBirthChartSummaryHi,
      '',
      '१. लाल किताब ग्रह विश्लेषण (नेक / बद व घरेलू उपाय):',
      ...report.planets.map(
        (p) =>
          `• ${p.planet.nameHi} (${p.houseStatusHi} · ${p.verdictLabelHi}): सुधार — ${p.improvementActionHi} | उपाय — ${p.lalKitabHomeRemediesHi[0]}`
      ),
      '',
      `२. प्राच्य ज्योतिष (Eastern Astrology): ${report.eastern.animalNameHi} · ${report.eastern.easternElementHi} · ${report.eastern.polarityHi}`,
      `व्यवहार सूत्र: ${report.eastern.behaviourGuidanceHi}`,
      `घरेलू संतुलन: ${report.eastern.homeHarmonyRemediesHi.join(' ')}`,
    ];

    void copyText('full-lk', lines.join('\n'));
  };

  if (!astrologyPrefs.showLalKitabInKundali) {
    return null;
  }

  const tabs: { id: AnalysisTabId; labelHi: string; icon: React.ReactNode }[] = [
    {
      id: 'lal-kitab',
      labelHi: `लाल किताब ग्रह व उपाय (${report.planets.length})`,
      icon: <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'birth-chart',
      labelHi: 'जन्म कुंडली १२-भाव विश्लेषण',
      icon: <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'rins',
      labelHi: `लाल किताब ऋण (${report.activeRinCount} सक्रिय)`,
      icon: <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
  ];

  if (astrologyPrefs.showEasternAstrology) {
    tabs.push({
      id: 'eastern',
      labelHi: `प्राच्य ज्योतिष (${report.eastern.animalNameHi.split(' ')[0]})`,
      icon: <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    });
  }

  return (
    <section
      id="lal-kitab-eastern-analysis"
      aria-labelledby="lal-kitab-eastern-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden"
    >
      {/* Editorial Header */}
      <div className="px-5 py-6 sm:px-7 bg-[#FAF8F4] border-b border-[#E4DDD1] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#645B50]">
              <span className="font-semibold text-[#B83B1D]">
                लाल किताब · प्राच्य ज्योतिष · जन्म कुंडली फलित
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {kundali.lagnaRashiNameHi} लग्न / {kundali.avakahada.janmaRashiHi} राशि
              </span>
              <span aria-hidden="true">·</span>
              <span>
                प्राच्य चक्र: {report.eastern.animalNameHi} ({report.eastern.easternElementHi})
              </span>
            </div>

            <h2
              id="lal-kitab-eastern-heading"
              className="mt-1.5 font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug text-balance"
            >
              लाल किताब, प्राच्य ज्योतिष व जन्म कुंडली — शुभ-अशुभ, व्यवहार सुधार एवं घरेलू उपाय
            </h2>

            <p className="mt-2 text-sm text-[#645B50] leading-relaxed">
              {report.overallBirthChartSummaryHi}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyFullSummary}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#1C1814] hover:bg-[#332C26] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedId === 'full-lk' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#8BE0B2]" aria-hidden="true" />
                  <span>सारांश कॉपी हुआ</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>विश्लेषण कॉपी करें</span>
                </>
              )}
            </button>

            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                <span>ज्योतिष सेटिंग्स</span>
              </button>
            )}
          </div>
        </div>

        {/* 4 Archival Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">नेक / शुभ ग्रह (लाल किताब)</p>
            <p className="mt-0.5 font-mono tabular-nums text-2xl font-semibold text-[#1B6B46]">
              {report.goodPlanets.length}
              <span className="text-sm font-normal text-[#645B50]"> / 9</span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#645B50] truncate">
              {report.goodPlanets.map((p) => p.planet.nameHi).join(', ') || 'संतुलित वितरण'}
            </p>
          </div>

          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">सुधार / उपाय आवश्यक ग्रह</p>
            <p className="mt-0.5 font-mono tabular-nums text-2xl font-semibold text-[#9F2B2B]">
              {report.challengingPlanets.length}
              <span className="text-sm font-normal text-[#645B50]"> / 9</span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#645B50] truncate">
              {report.challengingPlanets.map((p) => p.planet.nameHi).join(', ') || 'कोई तीव्र बद ग्रह नहीं'}
            </p>
          </div>

          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">लाल किताब कर्म-ऋण स्थिति</p>
            <p
              className={`mt-0.5 font-mono tabular-nums text-2xl font-semibold ${
                report.activeRinCount > 0 ? 'text-[#8A5A12]' : 'text-[#1B6B46]'
              }`}
            >
              {report.activeRinCount}
              <span className="text-sm font-normal text-[#645B50]"> / 5 सक्रिय</span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#645B50]">
              {report.activeRinCount > 0 ? 'सरल पारिवारिक उपाय उपलब्ध' : 'प्रमुख ऋणों से मुक्त'}
            </p>
          </div>

          <div className="p-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md">
            <p className="text-[11px] text-[#645B50]">प्राच्य राशि व तत्व (Eastern)</p>
            <p className="mt-0.5 font-display text-lg font-semibold text-[#1C1814] truncate">
              {report.eastern.animalNameHi.split(' ')[0]} · {report.eastern.easternElementHi.split(' ')[0]}
            </p>
            <p className="mt-0.5 text-[11px] text-[#645B50] truncate">
              वैदिक तत्व: {report.eastern.vedicTattvaHi}
            </p>
          </div>
        </div>

        {/* Section Sub-Tabs */}
        <div
          role="tablist"
          aria-label="लाल किताब एवं प्राच्य ज्योतिष अनुभाग"
          className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E4DDD1]"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[36px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#B83B1D] text-[#FAF8F4] border-[#B83B1D]'
                    : 'bg-[#FFFFFF] text-[#645B50] border-[#E4DDD1] hover:text-[#1C1814]'
                }`}
              >
                {tab.icon}
                <span>{tab.labelHi}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: LAL KITAB PLANET-BY-PLANET GOOD / BAD / BEHAVIOUR / HOME REMEDIES */}
      {activeTab === 'lal-kitab' && (
        <div>
          <div className="px-5 py-3.5 sm:px-7 bg-[#FFFFFF] border-b border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <p className="text-xs text-[#645B50]">
              प्रत्येक ग्रह का पक्का घर, जन्म कुंडली भाव स्थिति, शुभ-अशुभ प्रभाव, व्यवहार सुधार और लाल किताब के सरल घरेलू उपाय:
            </p>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {(
                [
                  { id: 'all', label: `सभी ९ ग्रह` },
                  {
                    id: 'challenging',
                    label: `सुधार आवश्यक (${report.challengingPlanets.length})`,
                  },
                  { id: 'good', label: `नेक / शुभ (${report.goodPlanets.length})` },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  aria-pressed={planetFilter === btn.id}
                  onClick={() => setPlanetFilter(btn.id)}
                  className={`px-3 py-1.5 min-h-[32px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    planetFilter === btn.id
                      ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                      : 'bg-[#FAF8F4] text-[#645B50] border-[#E4DDD1] hover:text-[#1C1814]'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#E4DDD1]">
            {visiblePlanets.map((item) => {
              const verdictColor = getVerdictTextColor(item.verdict);
              return (
                <article
                  key={item.planet.key}
                  className="px-5 py-5 sm:px-7 space-y-4"
                >
                  {/* Planet Top Line */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#645B50]">
                        <span className="font-mono font-semibold text-[#B83B1D]">
                          {item.planet.nameHi}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.houseStatusHi}</span>
                        <span aria-hidden="true">·</span>
                        <span>पक्का घर: {item.pakkaGharHi}</span>
                        {item.bavBindus !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              अष्टकवर्ग: {item.bavBindus}/8
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-1 font-display text-xl text-[#1C1814]">
                        {item.planet.nameHi} — {item.planet.rashiNameHi} राशि, भाव{' '}
                        {item.planet.house}{' '}
                        <span className={`font-sans text-xs font-semibold ${verdictColor}`}>
                          ({item.verdictLabelHi})
                        </span>
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        void copyText(
                          `lk-${item.planet.key}`,
                          [
                            `लाल किताब विश्लेषण: ${item.planet.nameHi} (${item.houseStatusHi} · ${item.verdictLabelHi})`,
                            `शुभ प्रभाव: ${item.goodEffectsHi.join(' ')}`,
                            `सावधानी / अशुभ संकेत: ${item.badEffectsHi.join(' ')}`,
                            `व्यवहार व सुधार: ${item.improvementActionHi}`,
                            `लाल किताब घरेलू उपाय:\n- ${item.lalKitabHomeRemediesHi.join('\n- ')}`,
                            `सावधानियाँ:\n- ${item.precautionsHi.join('\n- ')}`,
                          ].join('\n')
                        )
                      }
                      className="self-start sm:self-center inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] text-xs font-medium text-[#645B50] bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#1C1814] hover:text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {copiedId === `lk-${item.planet.key}` ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#1B6B46]" aria-hidden="true" />
                          <span className="text-[#1B6B46]">कॉपी हुआ</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>कॉपी</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Good vs Bad Effects 2-Column Editorial Split */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                    <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-1.5">
                      <p className="font-semibold text-[#1B6B46] inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>शुभ प्रभाव (Good Effects · नेक फल)</span>
                      </p>
                      <ul className="space-y-1 text-[#1C1814] list-disc pl-4">
                        {item.goodEffectsHi.map((txt, idx) => (
                          <li key={idx}>{txt}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-1.5">
                      <p className="font-semibold text-[#9F2B2B] inline-flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>चुनौतीपूर्ण / अशुभ संकेत (Bad Effects · बद फल)</span>
                      </p>
                      <ul className="space-y-1 text-[#1C1814] list-disc pl-4">
                        {item.badEffectsHi.map((txt, idx) => (
                          <li key={idx}>{txt}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Behaviour & Improvement + Lal Kitab Home Remedies & Precautions */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs leading-relaxed">
                    {/* Behaviour & Improvement (5 cols) */}
                    <div className="lg:col-span-5 space-y-2.5 pt-2 border-t border-[#E4DDD1]/80 lg:border-t-0 lg:pt-0">
                      <div>
                        <p className="font-semibold text-[#1C1814]">
                          व्यवहार व स्वभाव प्रभाव (Behaviour)
                        </p>
                        <p className="mt-1 text-[#645B50]">{item.behaviourTendencyHi}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-[#8A5A12]">
                          दैनिक सुधार सूत्र (Improvement)
                        </p>
                        <p className="mt-1 text-[#1C1814]">{item.improvementActionHi}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-[#9F2B2B]">
                          लाल किताब सावधानियाँ (Precautions)
                        </p>
                        <ul className="mt-1 space-y-1 text-[#645B50] list-disc pl-4">
                          {item.precautionsHi.map((pText, idx) => (
                            <li key={idx}>{pText}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Home Remedies Checklist (7 cols) */}
                    <div className="lg:col-span-7 lg:border-l lg:border-[#E4DDD1] lg:pl-4 space-y-2">
                      <p className="font-semibold text-[#B83B1D] inline-flex items-center gap-1.5">
                        <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>लाल किताब के सरल घरेलू उपाय (Home Remedies)</span>
                      </p>
                      <ul className="space-y-2">
                        {item.lalKitabHomeRemediesHi.map((rem, idx) => {
                          const checkId = `lk-rem-${item.planet.key}-${idx}`;
                          const isDone = checkedIds.includes(checkId);
                          return (
                            <li
                              key={checkId}
                              className="flex items-start gap-2.5 text-[#1C1814]"
                            >
                              {astrologyPrefs.showHomeRemediesChecklist && (
                                <input
                                  type="checkbox"
                                  checked={isDone}
                                  onChange={() => toggleChecked(checkId)}
                                  aria-label={`${item.planet.nameHi} घरेलू उपाय ${idx + 1}`}
                                  className="mt-0.5 w-4 h-4 accent-[#1B6B46] shrink-0 cursor-pointer"
                                />
                              )}
                              <span
                                className={
                                  isDone
                                    ? 'line-through text-[#645B50]'
                                    : 'text-[#1C1814]'
                                }
                              >
                                {rem}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: 12-HOUSE BIRTH CHART ANALYSIS (GOOD, BAD, BEHAVIOUR IMPROVEMENT, HOME REMEDY) */}
      {activeTab === 'birth-chart' && (
        <div className="divide-y divide-[#E4DDD1]">
          {report.birthChartHouses.map((h) => {
            const verdictColor = getVerdictTextColor(h.verdict);
            return (
              <article key={h.houseNumber} className="px-5 py-5 sm:px-7 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#645B50]">
                      <span className="font-mono tabular-nums font-semibold text-[#B83B1D]">
                        भाव {String(h.houseNumber).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#1C1814]">
                        {h.rashiNameHi} राशि
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        सर्वाष्टकवर्ग: {h.savBindus} बिंदु
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${verdictColor}`}>
                        {h.verdictLabelHi}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-lg text-[#1C1814]">
                      {h.titleHi}{' '}
                      <span className="font-sans text-xs font-normal text-[#645B50]">
                        — {h.domainHi}
                      </span>
                    </h3>
                  </div>

                  <div className="text-xs text-[#645B50] sm:text-right shrink-0">
                    {h.occupantsHi.length > 0 ? (
                      <span>
                        स्थित ग्रह:{' '}
                        <strong className="font-medium text-[#1C1814]">
                          {h.occupantsHi.join(' · ')}
                        </strong>
                      </span>
                    ) : (
                      <span>रिक्त भाव (राशि स्वामी व दृष्टि प्रभावी)</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                  <div>
                    <p className="font-semibold text-[#1B6B46]">शुभ / प्रबल पक्ष (Good)</p>
                    <p className="mt-1 text-[#1C1814]">{h.goodSummaryHi}</p>
                  </div>
                  <div className="md:border-l md:border-[#E4DDD1] md:pl-4">
                    <p className="font-semibold text-[#9F2B2B]">चुनौती / सुधार क्षेत्र (Bad / Caution)</p>
                    <p className="mt-1 text-[#1C1814]">{h.badSummaryHi}</p>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-[#E4DDD1]/70 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
                  <p className="text-[#645B50]">
                    <strong className="font-semibold text-[#8A5A12]">
                      व्यवहार सुधार (Behaviour):
                    </strong>{' '}
                    {h.behaviourImprovementHi}
                  </p>
                  <p className="text-[#645B50]">
                    <strong className="font-semibold text-[#B83B1D]">
                      सरल घरेलू उपाय (Home Remedy):
                    </strong>{' '}
                    {h.homeRemedyHi}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* TAB 3: LAL KITAB 5 KARMIC DEBTS (RINS) */}
      {activeTab === 'rins' && (
        <div className="divide-y divide-[#E4DDD1]">
          {report.rins.map((rin) => (
            <article key={rin.id} className="px-5 py-5 sm:px-7 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg text-[#1C1814]">{rin.nameHi}</h3>
                <span
                  className={`text-xs font-semibold ${
                    rin.present ? 'text-[#9F2B2B]' : 'text-[#1B6B46]'
                  }`}
                >
                  {rin.present ? 'सक्रिय संकेत · उपाय उपयोगी' : 'मुक्त / संतुलित स्थिति'}
                </span>
              </div>

              <p className="text-xs text-[#645B50]">{rin.triggerDetailHi}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-xs leading-relaxed">
                <div>
                  <p className="font-semibold text-[#1C1814]">
                    {rin.present ? 'संभावित प्रभाव व व्यवहार संकेत' : 'संतुलित अवस्था का लाभ'}
                  </p>
                  <p className="mt-1 text-[#645B50]">
                    {rin.present
                      ? `${rin.badIfPresentHi} व्यवहार संकेत: ${rin.behaviourSignHi}`
                      : rin.goodIfClearHi}
                  </p>
                </div>
                <div className="md:border-l md:border-[#E4DDD1] md:pl-4">
                  <p className="font-semibold text-[#B83B1D]">
                    लाल किताब पारिवारिक / घरेलू उपाय
                  </p>
                  <p className="mt-1 text-[#1C1814]">{rin.homeRemedyHi}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* TAB 4: EASTERN ASTROLOGY & VEDIC ELEMENT HARMONY */}
      {activeTab === 'eastern' && astrologyPrefs.showEasternAstrology && (
        <div className="p-5 sm:p-7 space-y-5">
          <div className="pb-4 border-b border-[#E4DDD1] space-y-1.5">
            <p className="text-xs font-medium text-[#B83B1D]">
              प्राच्य ज्योतिष समन्वय (Eastern Astrology · जन्म वर्ष {report.eastern.birthYear})
            </p>
            <h3 className="font-display text-2xl text-[#1C1814]">
              {report.eastern.animalNameHi} · {report.eastern.easternElementHi}
            </h3>
            <p className="text-xs text-[#645B50]">
              ऊर्जा ध्रुवता: <strong className="text-[#1C1814]">{report.eastern.polarityHi}</strong>{' '}
              · वैदिक जन्म तत्व: <strong className="text-[#1C1814]">{report.eastern.vedicTattvaHi}</strong>
            </p>
            <p className="pt-1.5 text-sm text-[#1C1814] leading-relaxed max-w-3xl">
              {report.eastern.elementBridgeSummaryHi}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs leading-relaxed">
            <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2">
              <p className="font-semibold text-[#1B6B46]">
                स्वाभाविक शक्तियाँ एवं शुभ गुण (Good Traits)
              </p>
              <ul className="list-disc pl-4 space-y-1 text-[#1C1814]">
                {report.eastern.goodQualitiesHi.map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2">
              <p className="font-semibold text-[#9F2B2B]">
                सचेत रहने योग्य पक्ष (Challenges & Watchpoints)
              </p>
              <ul className="list-disc pl-4 space-y-1 text-[#1C1814]">
                {report.eastern.challengingQualitiesHi.map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E4DDD1] grid grid-cols-1 md:grid-cols-2 gap-5 text-xs leading-relaxed">
            <div>
              <p className="font-semibold text-[#8A5A12]">
                व्यवहार व जीवनशैली सुधार (Behaviour Improvements)
              </p>
              <p className="mt-1.5 text-[#1C1814]">{report.eastern.behaviourGuidanceHi}</p>
            </div>
            <div className="md:border-l md:border-[#E4DDD1] md:pl-5">
              <p className="font-semibold text-[#B83B1D]">
                घरेलू वातावरण व वास्तु-तत्व संतुलन उपाय (Home Remedies)
              </p>
              <ul className="mt-1.5 list-disc pl-4 space-y-1 text-[#1C1814]">
                {report.eastern.homeHarmonyRemediesHi.map((r, idx) => (
                  <li key={idx}>{r}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Footer Note */}
      <div className="px-5 py-3.5 sm:px-7 bg-[#FAF8F4] border-t border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#645B50]">
        <span>
          लाल किताब व प्राच्य ज्योतिष के सभी उपाय सात्त्विक, व्यवहार-आधारित व घरेलू हैं; इन्हें प्रातः या दिन के प्रकाश में करना श्रेष्ठ माना जाता है।
        </span>
        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="text-[#B83B1D] font-medium hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
          >
            सेटिंग्स से जन्म विवरण व ज्योतिष विकल्प बदलें →
          </button>
        )}
      </div>
    </section>
  );
};
