import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import {
  DoshSeverity,
  KundaliData,
  KundaliDoshItem,
  calculateKundaliDoshas,
} from '../lib/vedicKundali';
import { VedicSectionDeepAnalysis } from './VedicSectionDeepAnalysis';

interface KundaliDoshAnalysisSectionProps {
  kundali: KundaliData;
}

type DoshFilter = 'all' | 'present' | 'clear';

interface SeverityStyle {
  textClass: string;
  barColor: string;
  borderClass: string;
  surfaceClass: string;
}

const SEVERITY_STYLES: Record<DoshSeverity, SeverityStyle> = {
  none: {
    textClass: 'text-[#1B6B46]',
    barColor: '#1B6B46',
    borderClass: 'border-[#E4DDD1]',
    surfaceClass: 'bg-[#FAF8F4]',
  },
  mild: {
    textClass: 'text-[#8A5A12]',
    barColor: '#B57B1B',
    borderClass: 'border-[#DEC9A2]',
    surfaceClass: 'bg-[#FFFFFF]',
  },
  moderate: {
    textClass: 'text-[#B85D19]',
    barColor: '#C96A22',
    borderClass: 'border-[#DFBEA2]',
    surfaceClass: 'bg-[#FFFFFF]',
  },
  high: {
    textClass: 'text-[#9F2B2B]',
    barColor: '#9F2B2B',
    borderClass: 'border-[#D9ABA4]',
    surfaceClass: 'bg-[#FFFFFF]',
  },
};

const SeverityMeter: React.FC<{ item: KundaliDoshItem }> = ({ item }) => {
  const style = SEVERITY_STYLES[item.severity];

  if (!item.present) {
    return (
      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B6B46] shrink-0">
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{item.severityLabelHi}</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 shrink-0">
      {/* Simple 3-Segment Visual Severity Indicator */}
      <div
        className="flex items-center gap-1"
        role="img"
        aria-label={`तीव्रता स्तर ${item.severityScore} में से 3 — ${item.severityLabelHi}`}
      >
        {[1, 2, 3].map((level) => {
          const filled = level <= item.severityScore;
          return (
            <span
              key={level}
              className="inline-block w-3.5 h-2 rounded-[2px]"
              style={{
                backgroundColor: filled ? style.barColor : '#E4DDD1',
              }}
            />
          );
        })}
      </div>
      <span className={`text-xs font-semibold whitespace-nowrap ${style.textClass}`}>
        {item.severityLabelHi}
      </span>
    </div>
  );
};

export const KundaliDoshAnalysisSection: React.FC<KundaliDoshAnalysisSectionProps> = ({
  kundali,
}) => {
  const report = useMemo(() => calculateKundaliDoshas(kundali), [kundali]);
  const [filter, setFilter] = useState<DoshFilter>('all');

  const filteredItems = useMemo(() => {
    if (filter === 'present') return report.items.filter((i) => i.present);
    if (filter === 'clear') return report.items.filter((i) => !i.present);
    return report.items;
  }, [report.items, filter]);

  const overallStyle = SEVERITY_STYLES[report.highestSeverity];

  return (
    <section
      id="kundali-dosh"
      aria-labelledby="kundali-dosh-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-8"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            06. जन्म कुंडली दोष परीक्षण · मंगल, कालसर्प व ग्रह संतुलन
          </p>
          <h2
            id="kundali-dosh-heading"
            className="mt-1 font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug"
          >
            कुंडली दोष विश्लेषण
          </h2>
          <p className="mt-1.5 text-sm text-[#645B50] max-w-2xl leading-relaxed">
            ऊपर चयनित जन्म विवरण के आधार पर प्रमुख वैदिक दोषों (मंगल, कालसर्प, पितृ, ग्रहण, गुरु चांडाल और वर्तमान शनि साढ़ेसाती) की स्वतः जाँच, सरल तीव्रता संकेतक और शांत हिंदी समाधान।
          </p>
        </div>

        {/* Active Birth Chart Reference Context (Unboxed Archival Typography) */}
        <div className="text-xs text-[#645B50] md:text-right shrink-0">
          <p className="font-medium text-[#1C1814]">
            {kundali.name ? `${kundali.name} · ` : ''}
            {kundali.lagnaRashiNameHi} लग्न · {kundali.avakahada.janmaRashiHi} राशि
          </p>
          <p className="mt-0.5 font-mono tabular-nums">
            {kundali.birthDateStr} · {kundali.birthTimeStr} · {kundali.city.nameHi}
          </p>
        </div>
      </div>

      {/* Overall Dosha Scan Summary Strip + Severity Legend */}
      <div className="mt-6 p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          {report.presentCount === 0 ? (
            <ShieldCheck className="w-5 h-5 text-[#1B6B46] mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle
              className={`w-5 h-5 mt-0.5 shrink-0 ${overallStyle.textClass}`}
              aria-hidden="true"
            />
          )}
          <div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h3 className={`text-sm font-semibold ${overallStyle.textClass}`}>
                {report.overallStatusHi}
              </h3>
              <span className="text-xs text-[#645B50]" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-[#645B50] font-mono tabular-nums">
                कुल जाँच: {report.items.length} · पाए गए: {report.presentCount} · मुक्त: {report.clearCount}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#645B50] leading-relaxed max-w-2xl">
              {report.overallSummaryHi}
            </p>
          </div>
        </div>

        {/* Filter Segmented Control */}
        <div
          role="tablist"
          aria-label="दोष फ़िल्टर"
          className="inline-flex items-center gap-1 p-1 bg-[#F3EFE7] rounded-md self-start lg:self-center shrink-0"
        >
          {(
            [
              { id: 'all', labelHi: `सभी (${report.items.length})` },
              { id: 'present', labelHi: `पाए गए (${report.presentCount})` },
              { id: 'clear', labelHi: `दोष मुक्त (${report.clearCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#FFFFFF] text-[#1C1814] shadow-xs'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              {tab.labelHi}
            </button>
          ))}
        </div>
      </div>

      {/* Simple Visual Severity Scale Guide */}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-[#645B50]">
        <span className="font-medium text-[#1C1814]">तीव्रता संकेतक:</span>
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#1B6B46]" aria-hidden="true" />
          <span>दोष मुक्त</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-flex gap-0.5" aria-hidden="true">
            <span className="w-2.5 h-1.5 rounded-[1px] bg-[#B57B1B]" />
            <span className="w-2.5 h-1.5 rounded-[1px] bg-[#E4DDD1]" />
            <span className="w-2.5 h-1.5 rounded-[1px] bg-[#E4DDD1]" />
          </span>
          <span>सौम्य / आंशिक</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-flex gap-0.5" aria-hidden="true">
            <span className="w-2.5 h-1.5 rounded-[1px] bg-[#C96A22]" />
            <span className="w-2.5 h-1.5 rounded-[1px] bg-[#C96A22]" />
            <span className="w-2.5 h-1.5 rounded-[1px] bg-[#E4DDD1]" />
          </span>
          <span>मध्यम प्रभाव</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-flex gap-0.5" aria-hidden="true">
            <span className="w-2.5 h-1.5 rounded-[1px] bg-[#9F2B2B]" />
            <span className="w-2.5 h-1.5 rounded-[1px] bg-[#9F2B2B]" />
            <span className="w-2.5 h-1.5 rounded-[1px] bg-[#9F2B2B]" />
          </span>
          <span>प्रबल (विशेष ध्यान)</span>
        </span>
      </div>

      {/* Dosha Cards Grid */}
      {filteredItems.length === 0 ? (
        <div className="mt-6 p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg text-center">
          <CheckCircle2 className="w-6 h-6 text-[#1B6B46] mx-auto" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold text-[#1C1814]">
            इस श्रेणी में कोई दोष नहीं पाया गया
          </p>
          <p className="mt-1 text-xs text-[#645B50]">
            आपकी जन्म कुंडली में प्रमुख दोष संतुलित अवस्था में हैं।
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredItems.map((item) => {
            const style = SEVERITY_STYLES[item.severity];
            return (
              <article
                key={item.id}
                className={`rounded-lg border p-5 flex flex-col justify-between transition-colors ${style.borderClass} ${style.surfaceClass}`}
              >
                <div>
                  {/* Card Top Row: Name + Visual Severity Indicator */}
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg text-[#1C1814] leading-snug">
                        {item.nameHi}
                      </h3>
                      {item.subtypeHi && (
                        <p className={`mt-0.5 text-xs font-medium ${style.textClass}`}>
                          {item.subtypeHi}
                        </p>
                      )}
                    </div>
                    <SeverityMeter item={item} />
                  </div>

                  {/* Exact Astronomical Trigger Reference */}
                  <p className="mt-2.5 text-[11px] font-mono tabular-nums text-[#645B50]">
                    {item.triggerDetailHi}
                  </p>

                  {/* Plain Hindi Explanation */}
                  <p className="mt-3 text-sm text-[#1C1814] leading-relaxed">
                    {item.explanationHi}
                  </p>
                </div>

                {/* Calm Remedy / Guidance Footer */}
                <div className="mt-4 pt-3 border-t border-[#E4DDD1] text-xs text-[#645B50] leading-relaxed">
                  <strong className="text-[#1C1814] font-medium">
                    {item.present ? 'सरल सात्त्विक उपाय:' : 'सकारात्मक सुझाव:'}
                  </strong>{' '}
                  {item.remedyHi}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Quiet Educational Note */}
      <div className="mt-6 pt-4 border-t border-[#E4DDD1] flex items-start gap-2.5 text-xs text-[#645B50]">
        <Info className="w-4 h-4 text-[#B83B1D] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          वैदिक ज्योतिष में “दोष” का अभिप्राय भय या बाधा नहीं, बल्कि ग्रहों की विशेष ऊर्जा के प्रति सजगता है। जन्म तिथि, समय या स्थान बदलने के लिए ऊपर{' '}
          <a
            href="#janam-kundali"
            className="text-[#B83B1D] font-medium hover:underline underline-offset-4"
          >
            जन्म कुंडली विवरण
          </a>{' '}
          में बदलाव करें — यह दोष विश्लेषण स्वतः अपडेट हो जाएगा।
        </p>
      </div>

      <VedicSectionDeepAnalysis sectionId="dosh-analysis" variant="embedded" />
    </section>
  );
};
