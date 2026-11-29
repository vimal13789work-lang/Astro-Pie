import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
} from 'lucide-react';
import { useUserProfile } from '../context/UserProfileContext';
import {
  KundaliDeepSectionId,
  buildKundaliSectionDeepAnalysis,
} from '../lib/kundaliDeepAnalysis';

type AnalysisFocusTab =
  | 'all'
  | 'effects-benefits'
  | 'precautions'
  | 'remedies'
  | 'scriptures';

interface VedicSectionDeepAnalysisProps {
  sectionId: KundaliDeepSectionId;
  /** 'embedded' integrates cleanly inside an existing card/section without double-boxing */
  variant?: 'embedded' | 'standalone';
  defaultExpanded?: boolean;
  className?: string;
}

const FOCUS_TABS: { id: AnalysisFocusTab; labelHi: string }[] = [
  { id: 'all', labelHi: 'संपूर्ण विवरण' },
  { id: 'effects-benefits', labelHi: 'प्रभाव व लाभ' },
  { id: 'precautions', labelHi: 'सावधानियाँ' },
  { id: 'remedies', labelHi: 'घरेलू उपाय' },
  { id: 'scriptures', labelHi: 'वैदिक शास्त्र संदर्भ' },
];

export const VedicSectionDeepAnalysis: React.FC<VedicSectionDeepAnalysisProps> = ({
  sectionId,
  variant = 'embedded',
  defaultExpanded = true,
  className = '',
}) => {
  const {
    kundali,
    transitKundali,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    dasha,
  } = useUserProfile();

  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [focusTab, setFocusTab] = useState<AnalysisFocusTab>('all');

  const analysis = useMemo(
    () =>
      buildKundaliSectionDeepAnalysis(sectionId, {
        kundali,
        transitKundali,
        doshReport,
        yogasReport,
        ashtakavargaReport,
        dasha,
      }),
    [
      sectionId,
      kundali,
      transitKundali,
      doshReport,
      yogasReport,
      ashtakavargaReport,
      dasha,
    ]
  );

  const verdictColorClass =
    analysis.verdictTone === 'positive'
      ? 'text-[#1B6B46]'
      : analysis.verdictTone === 'caution'
      ? 'text-[#9F2B2B]'
      : 'text-[#8A5A12]';

  const containerClasses =
    variant === 'standalone'
      ? `bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 ${className}`
      : `mt-6 pt-6 border-t border-[#E4DDD1] ${className}`;

  const showEffectsAndBenefits =
    focusTab === 'all' || focusTab === 'effects-benefits';
  const showPrecautions = focusTab === 'all' || focusTab === 'precautions';
  const showRemedies = focusTab === 'all' || focusTab === 'remedies';
  const showScriptures = focusTab === 'all' || focusTab === 'scriptures';

  return (
    <aside
      aria-label={analysis.titleHi}
      className={containerClasses}
    >
      {/* Editorial Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#645B50]">
            <span className="font-medium text-[#B83B1D]">
              शास्त्रोक्त विश्लेषण व मार्गदर्शन
            </span>
            <span aria-hidden="true">·</span>
            <span className={`font-semibold ${verdictColorClass}`}>
              {analysis.verdictLabelHi}
            </span>
          </div>

          <h3 className="mt-1 font-display text-lg sm:text-xl text-[#1C1814] leading-snug">
            {analysis.titleHi}
          </h3>

          {/* Clean unboxed inline metrics */}
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#645B50] font-mono tabular-nums">
            {analysis.keyMetricsHi.map((metric, idx) => (
              <React.Fragment key={metric}>
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span>{metric}</span>
              </React.Fragment>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium text-[#1C1814] bg-[#FAF8F4] hover:bg-[#F3EFE7] border border-[#E4DDD1] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>{isExpanded ? 'संक्षिप्त करें' : 'संपूर्ण विश्लेषण खोलें'}</span>
          {isExpanded ? (
            <ChevronUp className="w-3.5 h-3.5 text-[#645B50]" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-[#645B50]" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Analysis Result Summary — Always Visible for Zero-Latency Access */}
      <div className="mt-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md p-4">
        <p className="text-xs font-semibold text-[#1C1814]">
          ०१. विश्लेषण परिणाम (Analysis Result)
        </p>
        <p className="mt-1.5 text-sm text-[#1C1814] leading-relaxed">
          {analysis.analysisResultHi}
        </p>
      </div>

      {isExpanded && (
        <div className="mt-4 space-y-4">
          {/* Interactive Focus Switcher */}
          <div
            role="tablist"
            aria-label="विश्लेषण आयाम चुनें"
            className="flex flex-wrap items-center gap-1.5"
          >
            {FOCUS_TABS.map((tab) => {
              const active = focusTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFocusTab(tab.id)}
                  className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                      : 'bg-[#FFFFFF] text-[#645B50] border-[#E4DDD1] hover:text-[#1C1814] hover:border-[#B83B1D]/50'
                  }`}
                >
                  {tab.labelHi}
                </button>
              );
            })}
          </div>

          {/* Grid: Effects, Benefits, Precautions */}
          {(showEffectsAndBenefits || showPrecautions) && (
            <div
              className={`grid grid-cols-1 ${
                focusTab === 'all'
                  ? 'md:grid-cols-3'
                  : focusTab === 'effects-benefits'
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-1'
              } gap-4`}
            >
              {showEffectsAndBenefits && (
                <>
                  {/* Effects */}
                  <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
                    <h4 className="text-xs font-semibold text-[#1C1814] pb-2 border-b border-[#E4DDD1]">
                      ०२. जीवन पर प्रभाव (Effects)
                    </h4>
                    <ul className="mt-2.5 space-y-2 text-xs text-[#1C1814] leading-relaxed">
                      {analysis.effectsHi.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span
                            className="font-mono tabular-nums text-[#645B50] shrink-0 mt-0.5"
                            aria-hidden="true"
                          >
                            {i + 1}.
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Benefits */}
                  <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
                    <h4 className="text-xs font-semibold text-[#1B6B46] pb-2 border-b border-[#E4DDD1]">
                      ०३. प्रमुख लाभ व शुभता (Benefits)
                    </h4>
                    <ul className="mt-2.5 space-y-2 text-xs text-[#1C1814] leading-relaxed">
                      {analysis.benefitsHi.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span
                            className="font-mono tabular-nums text-[#1B6B46] shrink-0 mt-0.5"
                            aria-hidden="true"
                          >
                            {i + 1}.
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}

              {showPrecautions && (
                /* Precautions */
                <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
                  <h4 className="text-xs font-semibold text-[#9F2B2B] pb-2 border-b border-[#E4DDD1]">
                    ०४. आवश्यक सावधानियाँ (Precautions)
                  </h4>
                  <ul className="mt-2.5 space-y-2 text-xs text-[#1C1814] leading-relaxed">
                    {analysis.precautionsHi.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span
                          className="font-mono tabular-nums text-[#9F2B2B] shrink-0 mt-0.5"
                          aria-hidden="true"
                        >
                          {i + 1}.
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Home Remedies */}
          {showRemedies && (
            <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4DDD1]">
                <h4 className="text-xs font-semibold text-[#B83B1D]">
                  ०५. सरल घरेलू एवं सात्त्विक उपाय (Home Remedies)
                </h4>
                <span className="text-[11px] text-[#645B50]">
                  गृहस्थ अनुकूल · नियमित अभ्यास हेतु
                </span>
              </div>
              <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
                {analysis.homeRemediesHi.map((remedy) => (
                  <div
                    key={remedy.titleHi}
                    className="p-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded flex flex-col justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#1C1814]">
                        {remedy.titleHi}
                      </p>
                      <p className="mt-1 text-xs text-[#645B50] leading-relaxed">
                        {remedy.stepHi}
                      </p>
                    </div>
                    <p className="pt-1.5 border-t border-[#E4DDD1] text-[11px] text-[#8A5A12] font-medium">
                      समय: {remedy.timingHi}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Authoritative Vedic Scripture References with Links */}
          {showScriptures && (
            <div className="p-4 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#DFD7C8]">
                <h4 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1814]">
                  <BookOpen
                    className="w-3.5 h-3.5 text-[#B83B1D] shrink-0"
                    aria-hidden="true"
                  />
                  <span>०६. प्रामाणिक वैदिक शास्त्र संदर्भ व स्रोत लिंक (Vedic Scriptures)</span>
                </h4>
                <span className="text-[11px] text-[#645B50] font-mono tabular-nums">
                  {analysis.scriptures.length} मूल ग्रंथ
                </span>
              </div>

              <div className="mt-2.5 divide-y divide-[#DFD7C8]">
                {analysis.scriptures.map((ref) => (
                  <div
                    key={`${ref.nameHi}-${ref.chapterCitationHi}`}
                    className="py-2.5 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1C1814]">
                        {ref.nameHi}{' '}
                        <span className="font-normal text-[#645B50]">
                          — {ref.authorHi}
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#645B50] leading-relaxed">
                        <span className="font-medium text-[#1C1814]">
                          {ref.chapterCitationHi}
                        </span>{' '}
                        · {ref.relevanceHi}
                      </p>
                    </div>
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="self-start sm:self-center inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] text-[11px] font-medium text-[#B83B1D] bg-[#FFFFFF] border border-[#DFD7C8] hover:border-[#B83B1D] rounded transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>{ref.sourceLabelHi}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
