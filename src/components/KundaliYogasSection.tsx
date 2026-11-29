import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { KundaliData } from '../lib/vedicKundali';
import {
  AnalyzedKundaliYoga,
  YogaNature,
  analyzeKundaliYogas,
} from '../lib/kundaliYogas';
import { VedicSectionDeepAnalysis } from './VedicSectionDeepAnalysis';

interface KundaliYogasSectionProps {
  kundali: KundaliData;
}

type YogaFilter = 'active' | 'auspicious' | 'challenging' | 'all';

function getYogaVisualStyle(yoga: AnalyzedKundaliYoga): {
  statusClass: string;
  borderClass: string;
  surfaceClass: string;
} {
  if (!yoga.present) {
    return {
      statusClass: 'text-[#645B50]',
      borderClass: 'border-[#E4DDD1]',
      surfaceClass: 'bg-[#FAF8F4]/70',
    };
  }
  const nature: YogaNature = yoga.nature;
  if (nature === 'auspicious') {
    return {
      statusClass: 'text-[#1B6B46]',
      borderClass: 'border-[#B9D8C7]',
      surfaceClass: 'bg-[#FFFFFF]',
    };
  }
  if (nature === 'neutralized') {
    return {
      statusClass: 'text-[#8A5A12]',
      borderClass: 'border-[#DEC9A2]',
      surfaceClass: 'bg-[#FFFFFF]',
    };
  }
  return {
    statusClass: 'text-[#9F2B2B]',
    borderClass: 'border-[#D9ABA4]',
    surfaceClass: 'bg-[#FFFFFF]',
  };
}

export const KundaliYogasSection: React.FC<KundaliYogasSectionProps> = ({
  kundali,
}) => {
  const report = useMemo(() => analyzeKundaliYogas(kundali), [kundali]);
  const [filter, setFilter] = useState<YogaFilter>('active');

  const activeTotal =
    report.activeAuspicious.length +
    report.activeChallenging.length +
    report.neutralizedYogas.length;

  const displayedYogas = useMemo(() => {
    if (filter === 'active') {
      return report.yogas.filter((y) => y.present);
    }
    if (filter === 'auspicious') {
      return report.yogas.filter(
        (y) => y.present && (y.nature === 'auspicious' || y.nature === 'neutralized')
      );
    }
    if (filter === 'challenging') {
      return report.yogas.filter(
        (y) => y.present && y.nature === 'challenging'
      );
    }
    return report.yogas;
  }, [report.yogas, filter]);

  const renderStatusIcon = (yoga: AnalyzedKundaliYoga) => {
    if (!yoga.present) {
      return <Info className="w-3.5 h-3.5 text-[#645B50] shrink-0" aria-hidden="true" />;
    }
    if (yoga.nature === 'auspicious') {
      return (
        <CheckCircle2
          className="w-3.5 h-3.5 text-[#1B6B46] shrink-0"
          aria-hidden="true"
        />
      );
    }
    if (yoga.nature === 'neutralized') {
      return (
        <ShieldCheck
          className="w-3.5 h-3.5 text-[#8A5A12] shrink-0"
          aria-hidden="true"
        />
      );
    }
    return (
      <AlertTriangle
        className="w-3.5 h-3.5 text-[#9F2B2B] shrink-0"
        aria-hidden="true"
      />
    );
  };

  return (
    <section
      id="kundali-yogas"
      aria-labelledby="kundali-yogas-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-8"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            05. शास्त्रीय कुंडली योग परीक्षण · गजकेसरी, बुधादित्य, केमद्रुम एवं पंच महापुरुष योग
          </p>
          <h2
            id="kundali-yogas-heading"
            className="mt-1 font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug"
          >
            कुंडली योग विश्लेषण (शुभ व अशुभ ग्रह संयोग)
          </h2>
          <p className="mt-1.5 text-sm text-[#645B50] max-w-2xl leading-relaxed">
            आपकी जन्म कुंडली में निर्मित १२ प्रमुख शास्त्रीय राजयोग, धनयोग, चन्द्र योग और संयम योगों की सटीक जाँच, उनके बनने का ग्रह-आधार तथा सरल हिंदी में जीवन-महत्त्व।
          </p>
        </div>

        {/* Active Profile Reference */}
        <div className="text-xs text-[#645B50] md:text-right shrink-0">
          <p className="font-medium text-[#1C1814]">
            {kundali.name ? `${kundali.name} · ` : ''}
            {kundali.lagnaRashiNameHi} लग्न · {kundali.avakahada.janmaRashiHi} राशि
          </p>
          <p className="mt-0.5 font-mono tabular-nums">
            सक्रिय योग: {activeTotal} / {report.yogas.length} परीक्षित
          </p>
        </div>
      </div>

      {/* Summary Banner + Filter Tabs */}
      <div className="mt-6 p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Sparkles
              className="w-5 h-5 text-[#B83B1D] mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                <span className="font-semibold text-[#1B6B46] font-mono tabular-nums">
                  शुभ योग: {report.activeAuspicious.length}
                </span>
                <span className="text-[#645B50]" aria-hidden="true">
                  ·
                </span>
                <span className="font-semibold text-[#8A5A12] font-mono tabular-nums">
                  दोष भंग / संतुलित: {report.neutralizedYogas.length}
                </span>
                <span className="text-[#645B50]" aria-hidden="true">
                  ·
                </span>
                <span className="font-semibold text-[#9F2B2B] font-mono tabular-nums">
                  संयम / अशुभ योग: {report.activeChallenging.length}
                </span>
              </div>
              <p className="mt-1 text-sm text-[#1C1814] leading-relaxed max-w-3xl">
                {report.overallSummaryHi}
              </p>
            </div>
          </div>

          {/* Functional Segmented Filter Controls */}
          <div
            role="tablist"
            aria-label="योग फ़िल्टर"
            className="inline-flex flex-wrap items-center p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md self-start shrink-0"
          >
            {(
              [
                { id: 'active' as const, label: `सक्रिय (${activeTotal})` },
                {
                  id: 'auspicious' as const,
                  label: `शुभ (${report.activeAuspicious.length + report.neutralizedYogas.length})`,
                },
                {
                  id: 'challenging' as const,
                  label: `सावधानी (${report.activeChallenging.length})`,
                },
                { id: 'all' as const, label: `सभी (${report.yogas.length})` },
              ] as const
            ).map((tab) => {
              const isSelected = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                      : 'text-[#645B50] hover:text-[#1C1814]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Yogas Grid */}
      {displayedYogas.length > 0 ? (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayedYogas.map((yoga) => {
            const visual = getYogaVisualStyle(yoga);

            return (
              <article
                key={yoga.id}
                className={`p-5 border rounded-lg flex flex-col justify-between ${visual.borderClass} ${visual.surfaceClass}`}
              >
                <div>
                  {/* Header Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#645B50]">
                        {yoga.categoryHi} · {yoga.planetsInvolvedHi.join(', ')}
                      </p>
                      <h3 className="mt-0.5 font-display text-xl text-[#1C1814] leading-snug">
                        {yoga.nameHi}
                      </h3>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 ${visual.statusClass}`}
                    >
                      {renderStatusIcon(yoga)}
                      <span>{yoga.statusLabelHi}</span>
                    </span>
                  </div>

                  {/* Chart Evidence Line */}
                  <p className="mt-3 py-2 px-3 bg-[#FAF8F4] border border-[#E4DDD1] rounded text-xs text-[#1C1814] leading-relaxed">
                    <span className="font-semibold text-[#645B50]">कुंडली आधार: </span>
                    {yoga.formationDetailHi}
                  </p>

                  {/* Significance in Hindi */}
                  <p className="mt-3 text-sm text-[#1C1814] leading-relaxed">
                    {yoga.significanceHi}
                  </p>
                </div>

                {/* Practical Guidance Footer */}
                <p className="mt-4 pt-3 border-t border-[#E4DDD1] text-xs text-[#645B50] leading-relaxed">
                  <strong className="text-[#1C1814] font-medium">व्यावहारिक संकेत: </strong>
                  {yoga.guidanceHi}
                </p>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 p-6 bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg text-center space-y-2">
          <p className="text-sm font-medium text-[#1C1814]">
            इस श्रेणी में आपकी कुंडली में कोई सक्रिय योग नहीं पाया गया है।
          </p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="text-xs font-medium text-[#B83B1D] hover:underline cursor-pointer"
          >
            सभी १२ परीक्षित योगों की सूची देखें
          </button>
        </div>
      )}

      <VedicSectionDeepAnalysis sectionId="kundali-yogas" variant="embedded" />
    </section>
  );
};
