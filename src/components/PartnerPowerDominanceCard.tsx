import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Briefcase,
  ExternalLink,
  Grid3X3,
  Home,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { KundaliData } from '../lib/vedicKundali';
import { AshtakavargaPlanetKey } from '../lib/ashtakavarga';
import {
  HouseholdProfessionalDomainPrediction,
  calculateCouplePowerDominanceReport,
  calculatePartnerShadbalaAshtakavargaReport,
} from '../lib/grahaPowerAndDominance';

interface PartnerPowerDominanceCardProps {
  person1: KundaliData;
  person2: KundaliData;
  standaloneMode?: boolean;
}

type GrahaPowerSubTab = 'domains' | 'shadbala' | 'ashtakavarga' | 'remedies';
type SavSphereFilter = 'all' | 'domestic' | 'professional';

const SHADBALA_COMPONENT_META: {
  key: keyof ReturnType<
    typeof calculatePartnerShadbalaAshtakavargaReport
  >['shadbala1']['rows'][number]['components'];
  labelHi: string;
  descHi: string;
}[] = [
  { key: 'sthanaBala', labelHi: 'स्थान बल', descHi: 'उच्च–नीच, स्वराशि, नवांश व केंद्रादि बल' },
  { key: 'digBala', labelHi: 'दिग्बल', descHi: 'दिशा-भाव (१, ४, ७, १०) बल' },
  { key: 'kalaBala', labelHi: 'काल बल', descHi: 'दिवा-रात्रि, पक्ष व वार बल' },
  { key: 'chestaBala', labelHi: 'चेष्टा बल', descHi: 'वक्री/मार्गी गति व अयन बल' },
  { key: 'naisargikaBala', labelHi: 'नैसर्गिक बल', descHi: 'पाराशरी स्थायी प्राकृतिक बल' },
  { key: 'drigBala', labelHi: 'दृग्बल', descHi: 'शुभ व तीव्र ग्रह दृष्टियों का प्रभाव' },
];

export const PartnerPowerDominanceCard: React.FC<
  PartnerPowerDominanceCardProps
> = ({ person1, person2, standaloneMode = false }) => {
  const [activeSubTab, setActiveSubTab] = useState<GrahaPowerSubTab>('domains');
  const [selectedPlanetKey, setSelectedPlanetKey] =
    useState<AshtakavargaPlanetKey>('sun');
  const [savFilter, setSavFilter] = useState<SavSphereFilter>('all');

  const dominanceReport = useMemo(
    () => calculateCouplePowerDominanceReport(person1, person2),
    [person1, person2]
  );

  const shadbalaAvReport = useMemo(
    () => calculatePartnerShadbalaAshtakavargaReport(person1, person2),
    [person1, person2]
  );

  const selectedPlanetComparison = useMemo(
    () =>
      shadbalaAvReport.planetComparisons.find(
        (p) => p.key === selectedPlanetKey
      ) ?? shadbalaAvReport.planetComparisons[0],
    [shadbalaAvReport, selectedPlanetKey]
  );

  const filteredSavHouses = useMemo(() => {
    if (savFilter === 'all') return shadbalaAvReport.houseSavComparisons;
    return shadbalaAvReport.houseSavComparisons.filter(
      (h) => h.sphere === savFilter
    );
  }, [shadbalaAvReport, savFilter]);

  const combinedScriptures = useMemo(() => {
    const seen = new Set<string>();
    const list = [
      ...shadbalaAvReport.shadbalaScriptures,
      ...dominanceReport.scriptures,
    ];
    return list.filter((ref) => {
      if (seen.has(ref.nameHi)) return false;
      seen.add(ref.nameHi);
      return true;
    });
  }, [shadbalaAvReport.shadbalaScriptures, dominanceReport.scriptures]);

  const riskColorClass =
    dominanceReport.overpoweringRiskLevel === 'elevated'
      ? 'text-[#9F2B2B]'
      : dominanceReport.overpoweringRiskLevel === 'moderate'
      ? 'text-[#8A5A12]'
      : 'text-[#1B6B46]';

  const riskSurfaceClass =
    dominanceReport.overpoweringRiskLevel === 'elevated'
      ? 'bg-[#FDF6F4] border-[#9F2B2B]/35'
      : dominanceReport.overpoweringRiskLevel === 'moderate'
      ? 'bg-[#FAF5EB] border-[#8A5A12]/35'
      : 'bg-[#F2F7F4] border-[#1B6B46]/30';

  const maxTotalRupas = Math.max(
    shadbalaAvReport.shadbala1.totalRupas,
    shadbalaAvReport.shadbala2.totalRupas,
    shadbalaAvReport.shadbala1.baselineTotalRupas,
    50
  );

  const renderDomainCard = (domain: HouseholdProfessionalDomainPrediction) => {
    const leaderColor =
      domain.dominantPartner === 'person1'
        ? 'text-[#B83B1D]'
        : domain.dominantPartner === 'person2'
        ? 'text-[#1B6B46]'
        : 'text-[#8A5A12]';

    return (
      <article
        key={domain.id}
        className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2.5 flex flex-col justify-between"
      >
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h5 className="text-xs sm:text-sm font-semibold text-[#1C1814]">
                {domain.titleHi}
              </h5>
              <p className="text-[11px] text-[#645B50]">{domain.subtitleHi}</p>
            </div>
            <span
              className={`text-[11px] font-semibold whitespace-nowrap ${leaderColor}`}
            >
              {domain.dominantLabelHi}
            </span>
          </div>

          {/* Metric Basis Line (Zero-Pill inline text) */}
          <p className="text-[11px] text-[#645B50]">
            आधार: <strong className="font-medium text-[#1C1814]">{domain.karakaPlanetsHi}</strong> ·{' '}
            <span>{domain.housesLabelHi}</span>
          </p>

          {/* Dual Score Bars + Exact Shadbala Rupas & SAV Bindus */}
          <div className="space-y-2 pt-0.5">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-medium text-[#1C1814] truncate">
                  {shadbalaAvReport.person1Name}
                </span>
                <span className="font-mono tabular-nums text-[#645B50] shrink-0">
                  <strong className="text-[#B83B1D]">
                    {domain.person1ShadbalaRupas.toFixed(2)} रूपा
                  </strong>{' '}
                  · SAV {domain.person1SavBindus} · {domain.person1Score}/100
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#B83B1D] rounded-full"
                  style={{ width: `${domain.person1Score}%` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-medium text-[#1C1814] truncate">
                  {shadbalaAvReport.person2Name}
                </span>
                <span className="font-mono tabular-nums text-[#645B50] shrink-0">
                  <strong className="text-[#1B6B46]">
                    {domain.person2ShadbalaRupas.toFixed(2)} रूपा
                  </strong>{' '}
                  · SAV {domain.person2SavBindus} · {domain.person2Score}/100
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1B6B46] rounded-full"
                  style={{ width: `${domain.person2Score}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="pt-2.5 border-t border-[#E4DDD1] space-y-1.5 text-xs leading-relaxed">
          <p className="text-[11px] text-[#645B50]">
            प्रमुख प्रेरक ग्रह:{' '}
            <strong className="font-semibold text-[#1C1814] font-mono tabular-nums">
              {domain.drivingPlanetHi}
            </strong>
          </p>
          <p className="text-[#1C1814]">
            <strong className="font-medium text-[#645B50]">प्रभाव अनुमान: </strong>
            {domain.predictionHi}
          </p>
          <p className="text-[#645B50]">
            <strong className="font-medium text-[#1B6B46]">संतुलन सूत्र: </strong>
            {domain.balanceTipHi}
          </p>
        </div>
      </article>
    );
  };

  return (
    <section
      id="partner-power-dominance"
      aria-labelledby="partner-power-dominance-heading"
      className={`${
        standaloneMode ? 'mt-5' : 'mt-6'
      } bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 space-y-5 scroll-mt-24`}
    >
      {/* Editorial Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 pb-4 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            ग्रह शक्ति विश्लेषण (Graha Power Analysis) · षड्बल (Shadbala) एवं अष्टकवर्ग (Ashtakavarga) तुलना
          </p>
          <h3
            id="partner-power-dominance-heading"
            className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
          >
            षड्बल व अष्टकवर्ग शक्ति तुलना: घरेलू एवं पेशेवर क्षेत्रों में किसका प्रभाव प्रमुख होगा
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[#645B50] max-w-3xl leading-relaxed">
            दोनों जीवनसाथियों के सप्तग्रह षड्बल (स्थान, दिग, काल, चेष्टा, नैसर्गिक व दृग्बल — रूपा मान में) तथा ३३७-बिंदु सर्वाष्टकवर्ग (SAV/BAV) की तुलना से जानें कि किसकी प्रबल ग्रह-ऊर्जा घर के भीतर और बाह्य कार्यक्षेत्र की दिशा तय करेगी।
          </p>
        </div>

        <div className="text-xs text-[#645B50] lg:text-right shrink-0 space-y-0.5">
          <p className="font-semibold text-[#1C1814]">
            कुल षड्बल पलड़ा:{' '}
            <span className="text-[#B83B1D]">
              {shadbalaAvReport.overallShadbalaLeaderLabelHi}
            </span>
          </p>
          <p className="font-mono tabular-nums">
            ऊर्जा सामंजस्य:{' '}
            <strong className="text-[#1B6B46]">
              {dominanceReport.energyMatchPct}%
            </strong>{' '}
            · षड्बल अंतर: {shadbalaAvReport.shadbalaGapRupas.toFixed(2)} रूपा
          </p>
        </div>
      </div>

      {/* 3-Card Executive Comparison Grid: Aggregate Shadbala | Domestic Sphere | Professional Sphere */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Card 1: Aggregate Shadbala Strength */}
        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#1C1814] inline-flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                <span>संपूर्ण सप्तग्रह षड्बल (Total Rupas)</span>
              </span>
              <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
                मानक {shadbalaAvReport.shadbala1.baselineTotalRupas} रूपा
              </span>
            </div>

            {/* Person 1 Shadbala */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#1C1814] truncate">
                  {shadbalaAvReport.person1Name}
                </span>
                <span className="font-mono font-bold tabular-nums text-[#B83B1D] shrink-0">
                  {shadbalaAvReport.shadbala1.totalRupas.toFixed(2)} रूपा
                </span>
              </div>
              <div className="h-2 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#B83B1D] rounded-full"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (shadbalaAvReport.shadbala1.totalRupas / maxTotalRupas) * 100
                      )
                    )}%`,
                  }}
                />
              </div>
              <p className="text-[11px] text-[#645B50] font-mono tabular-nums">
                औसत बल {shadbalaAvReport.shadbala1.avgRatioPct}% · मानक पूर्ण:{' '}
                {shadbalaAvReport.shadbala1.planetsMeetingMin}/7 ग्रह · शीर्ष:{' '}
                {shadbalaAvReport.shadbala1.strongestPlanet.nameHi}
              </p>
            </div>

            {/* Person 2 Shadbala */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#1C1814] truncate">
                  {shadbalaAvReport.person2Name}
                </span>
                <span className="font-mono font-bold tabular-nums text-[#1B6B46] shrink-0">
                  {shadbalaAvReport.shadbala2.totalRupas.toFixed(2)} रूपा
                </span>
              </div>
              <div className="h-2 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1B6B46] rounded-full"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (shadbalaAvReport.shadbala2.totalRupas / maxTotalRupas) * 100
                      )
                    )}%`,
                  }}
                />
              </div>
              <p className="text-[11px] text-[#645B50] font-mono tabular-nums">
                औसत बल {shadbalaAvReport.shadbala2.avgRatioPct}% · मानक पूर्ण:{' '}
                {shadbalaAvReport.shadbala2.planetsMeetingMin}/7 ग्रह · शीर्ष:{' '}
                {shadbalaAvReport.shadbala2.strongestPlanet.nameHi}
              </p>
            </div>
          </div>

          <p className="pt-2 border-t border-[#E4DDD1] text-[11px] text-[#645B50]">
            कुंडली समग्र शक्ति:{' '}
            <strong className="text-[#1C1814] font-mono tabular-nums">
              {dominanceReport.person1Power} बनाम {dominanceReport.person2Power}/100
            </strong>
          </p>
        </div>

        {/* Card 2: Domestic Sphere Verdict (Houses 2, 4, 5, 7 + Moon/Venus/Jupiter) */}
        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2.5 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#B83B1D] inline-flex items-center gap-1.5">
                <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>घरेलू क्षेत्र प्रभुत्व (Domestic)</span>
              </span>
              <span className="text-[11px] text-[#645B50] font-mono tabular-nums">
                भाव २, ४, ५, ७
              </span>
            </div>

            <h4 className="font-display text-base sm:text-lg text-[#1C1814] leading-snug">
              {shadbalaAvReport.domesticHeadlineHi}
            </h4>

            <p className="text-xs text-[#645B50] leading-relaxed">
              {shadbalaAvReport.domesticSummaryHi}
            </p>
          </div>

          <div className="pt-2.5 border-t border-[#E4DDD1] grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
            <div>
              <span className="text-[#645B50] block truncate">
                {shadbalaAvReport.person1Name}
              </span>
              <strong className="text-[#B83B1D]">
                SAV {shadbalaAvReport.domesticSav1}/112 · {shadbalaAvReport.domesticScore1}%
              </strong>
            </div>
            <div>
              <span className="text-[#645B50] block truncate">
                {shadbalaAvReport.person2Name}
              </span>
              <strong className="text-[#1B6B46]">
                SAV {shadbalaAvReport.domesticSav2}/112 · {shadbalaAvReport.domesticScore2}%
              </strong>
            </div>
          </div>
        </div>

        {/* Card 3: Professional Sphere Verdict (Houses 1, 3, 6, 10, 11 + Sun/Saturn/Mercury/Mars) */}
        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2.5 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#1B6B46] inline-flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>पेशेवर क्षेत्र प्रभुत्व (Professional)</span>
              </span>
              <span className="text-[11px] text-[#645B50] font-mono tabular-nums">
                भाव १, ३, ६, १०, ११
              </span>
            </div>

            <h4 className="font-display text-base sm:text-lg text-[#1C1814] leading-snug">
              {shadbalaAvReport.professionalHeadlineHi}
            </h4>

            <p className="text-xs text-[#645B50] leading-relaxed">
              {shadbalaAvReport.professionalSummaryHi}
            </p>
          </div>

          <div className="pt-2.5 border-t border-[#E4DDD1] grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
            <div>
              <span className="text-[#645B50] block truncate">
                {shadbalaAvReport.person1Name}
              </span>
              <strong className="text-[#B83B1D]">
                SAV {shadbalaAvReport.professionalSav1}/140 · {shadbalaAvReport.professionalScore1}%
              </strong>
            </div>
            <div>
              <span className="text-[#645B50] block truncate">
                {shadbalaAvReport.person2Name}
              </span>
              <strong className="text-[#1B6B46]">
                SAV {shadbalaAvReport.professionalSav2}/140 · {shadbalaAvReport.professionalScore2}%
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Bar (4 Focused Analytical Views) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-b border-[#E4DDD1] pb-3">
        <div
          role="tablist"
          aria-label="ग्रह शक्ति विश्लेषण उप-विभाग"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md"
        >
          {(
            [
              { id: 'domains' as const, label: 'घरेलू व पेशेवर क्षेत्र (8)', icon: Home },
              { id: 'shadbala' as const, label: 'षड्बल तुलना (7 ग्रह)', icon: Scale },
              { id: 'ashtakavarga' as const, label: 'अष्टकवर्ग तुलना (12 भाव)', icon: Grid3X3 },
              { id: 'remedies' as const, label: 'संवेदनशीलता, उपाय व शास्त्र', icon: Sparkles },
            ] as const
          ).map((tab) => {
            const active = activeSubTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1C1814] text-[#FAF8F4]'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Partner Legend */}
        <div className="flex items-center gap-4 text-[11px] text-[#645B50] shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#B83B1D]" aria-hidden="true" />
            <span className="font-medium text-[#1C1814]">{shadbalaAvReport.person1Name}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#1B6B46]" aria-hidden="true" />
            <span className="font-medium text-[#1C1814]">{shadbalaAvReport.person2Name}</span>
          </span>
        </div>
      </div>

      {/* =====================================================================
          TAB 1: DOMESTIC & PROFESSIONAL DOMAIN PREDICTIONS (4 + 4)
         ===================================================================== */}
      {activeSubTab === 'domains' && (
        <div className="space-y-6">
          {/* Domestic Domains (4) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h4 className="text-sm sm:text-base font-semibold text-[#1C1814] inline-flex items-center gap-1.5">
                  <Home className="w-4 h-4 text-[#B83B1D]" aria-hidden="true" />
                  <span>घरेलू एवं पारिवारिक क्षेत्र (Domestic Domains — ४ प्रमुख क्षेत्र)</span>
                </h4>
                <p className="text-xs text-[#645B50] mt-0.5">
                  गृह-संचालन, पारिवारिक बजट, दांपत्य वातावरण और संतान-संस्कार में किसकी ग्रह-ऊर्जा निर्णायक रहेगी
                </p>
              </div>
              <span className="text-xs font-semibold text-[#B83B1D] whitespace-nowrap">
                {shadbalaAvReport.domesticLeaderLabelHi}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {shadbalaAvReport.domesticDomains.map(renderDomainCard)}
            </div>
          </div>

          {/* Professional Domains (4) */}
          <div className="space-y-3 pt-4 border-t border-[#E4DDD1]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h4 className="text-sm sm:text-base font-semibold text-[#1C1814] inline-flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-[#1B6B46]" aria-hidden="true" />
                  <span>पेशेवर एवं बाह्य कार्यक्षेत्र (Professional Domains — ४ प्रमुख क्षेत्र)</span>
                </h4>
                <p className="text-xs text-[#645B50] mt-0.5">
                  करियर-प्रतिष्ठा, आय-नेटवर्क, व्यापारिक रणनीति और दीर्घकालिक कार्य-स्थिरता में किसका प्रभुत्व रहेगा
                </p>
              </div>
              <span className="text-xs font-semibold text-[#1B6B46] whitespace-nowrap">
                {shadbalaAvReport.professionalLeaderLabelHi}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {shadbalaAvReport.professionalDomains.map(renderDomainCard)}
            </div>
          </div>

          {/* Household Boss & Overpowering Risk Check */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-4 border-t border-[#E4DDD1]">
            <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
              <p className="text-xs font-semibold text-[#B83B1D] inline-flex items-center gap-1.5">
                <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>गृह-नेतृत्व निष्कर्ष (Boss of the Household)</span>
              </p>
              <h5 className="mt-1 font-display text-base sm:text-lg text-[#1C1814]">
                {dominanceReport.householdBossHeadlineHi}
              </h5>
              <p className="mt-1 text-xs text-[#645B50] leading-relaxed">
                {dominanceReport.householdBossDetailHi}
              </p>
            </div>

            <div className={`p-4 border rounded-md ${riskSurfaceClass}`}>
              <p
                className={`text-xs font-semibold inline-flex items-center gap-1.5 ${riskColorClass}`}
              >
                {dominanceReport.overpoweringRiskLevel === 'low' ? (
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>
                  अधिक हावी होने / दबाव संवेदनशीलता:{' '}
                  {dominanceReport.overpoweringRiskLabelHi}
                </span>
              </p>
              <p className="mt-1 text-xs text-[#1C1814] leading-relaxed">
                {dominanceReport.overpoweringRiskDetailHi}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: 7-PLANET SHADBALA 6-FOLD HEAD-TO-HEAD COMPARISON
         ===================================================================== */}
      {activeSubTab === 'shadbala' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#645B50]">
            <p>
              ६० विरूपा = १ रूपा (बृहत्पाराशर होरा शास्त्र, अध्याय २७)। किसी भी ग्रह की पंक्ति चुनकर उसके ६-अंगीय बल (स्थान, दिग, काल, चेष्टा, नैसर्गिक व दृग्बल) की सीधी तुलना देखें।
            </p>
          </div>

          {/* 7-Planet Comparison Table */}
          <div className="overflow-x-auto border border-[#E4DDD1] rounded-md">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F3EFE7] border-b border-[#E4DDD1] text-[#645B50]">
                  <th className="py-2.5 px-3 font-semibold">ग्रह व क्षेत्र</th>
                  <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                    न्यूनतम मानक
                  </th>
                  <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap text-[#B83B1D]">
                    {shadbalaAvReport.person1Name} (रूपा · BAV)
                  </th>
                  <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap text-[#1B6B46]">
                    {shadbalaAvReport.person2Name} (रूपा · BAV)
                  </th>
                  <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                    अंतर
                  </th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">
                    प्रमुख प्रभाव
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DDD1]">
                {shadbalaAvReport.planetComparisons.map((row) => {
                  const isSelected = row.key === selectedPlanetComparison.key;
                  const leaderColor =
                    row.dominantPartner === 'person1'
                      ? 'text-[#B83B1D]'
                      : row.dominantPartner === 'person2'
                      ? 'text-[#1B6B46]'
                      : 'text-[#8A5A12]';
                  return (
                    <tr
                      key={row.key}
                      onClick={() => setSelectedPlanetKey(row.key)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[#FAF5EB]'
                          : 'hover:bg-[#FAF8F4]'
                      }`}
                    >
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-[#1C1814]">
                          {row.symbol} {row.nameHi}
                        </div>
                        <div className="text-[11px] text-[#645B50]">
                          {row.domainRoleHi}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#645B50] whitespace-nowrap">
                        {row.person1.minRequiredRupas.toFixed(1)} रूपा
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="font-semibold text-[#1C1814]">
                          {row.person1.totalRupas.toFixed(2)} रूपा{' '}
                          <span className="text-[11px] text-[#645B50]">
                            ({row.person1.ratioPct}%)
                          </span>
                        </div>
                        <div className="text-[11px] text-[#645B50]">
                          भाव {row.person1.house} · BAV {row.person1.bavBindusInHouse}/8
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="font-semibold text-[#1C1814]">
                          {row.person2.totalRupas.toFixed(2)} रूपा{' '}
                          <span className="text-[11px] text-[#645B50]">
                            ({row.person2.ratioPct}%)
                          </span>
                        </div>
                        <div className="text-[11px] text-[#645B50]">
                          भाव {row.person2.house} · BAV {row.person2.bavBindusInHouse}/8
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                        <span
                          className={
                            row.rupasDiff > 0.34
                              ? 'text-[#B83B1D]'
                              : row.rupasDiff < -0.34
                              ? 'text-[#1B6B46]'
                              : 'text-[#645B50]'
                          }
                        >
                          {row.rupasDiff > 0 ? '+' : ''}
                          {row.rupasDiff.toFixed(2)}
                        </span>
                      </td>
                      <td className={`py-2.5 px-3 font-semibold whitespace-nowrap ${leaderColor}`}>
                        {row.dominantLabelHi}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* 6-Fold Component Inspector for Selected Planet */}
          <div className="p-4 sm:p-5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#E4DDD1]">
              <div>
                <p className="text-[11px] font-medium text-[#B83B1D]">
                  चयनित ग्रह का ६-अंगीय षड्बल विवरण (विरूपा में)
                </p>
                <h4 className="mt-0.5 font-display text-lg text-[#1C1814]">
                  {selectedPlanetComparison.symbol} {selectedPlanetComparison.nameHi} —{' '}
                  {selectedPlanetComparison.dominantLabelHi}
                </h4>
                <p className="mt-1 text-xs text-[#645B50] leading-relaxed">
                  {selectedPlanetComparison.influenceNoteHi}
                </p>
              </div>
              <div className="text-xs font-mono tabular-nums text-right">
                <p className="text-[#B83B1D] font-semibold">
                  {shadbalaAvReport.person1Name}:{' '}
                  {selectedPlanetComparison.person1.totalVirupas.toFixed(1)} विरूपा (
                  {selectedPlanetComparison.person1.dignityLabelHi})
                </p>
                <p className="text-[#1B6B46] font-semibold">
                  {shadbalaAvReport.person2Name}:{' '}
                  {selectedPlanetComparison.person2.totalVirupas.toFixed(1)} विरूपा (
                  {selectedPlanetComparison.person2.dignityLabelHi})
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {SHADBALA_COMPONENT_META.map((comp) => {
                const v1 = selectedPlanetComparison.person1.components[comp.key];
                const v2 = selectedPlanetComparison.person2.components[comp.key];
                const scaleMax = Math.max(Math.abs(v1), Math.abs(v2), 60);
                return (
                  <div
                    key={comp.key}
                    className="p-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded space-y-2"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#1C1814]">
                        {comp.labelHi}
                      </p>
                      <p className="text-[11px] text-[#645B50]">{comp.descHi}</p>
                    </div>
                    <div className="space-y-1.5 text-[11px] font-mono tabular-nums">
                      <div>
                        <div className="flex justify-between">
                          <span className="truncate text-[#645B50]">
                            {shadbalaAvReport.person1Name}
                          </span>
                          <span className="font-semibold text-[#B83B1D]">
                            {v1.toFixed(1)}
                          </span>
                        </div>
                        <div className="h-1.5 bg-[#E4DDD1] rounded-full overflow-hidden mt-0.5">
                          <div
                            className="h-full bg-[#B83B1D] rounded-full"
                            style={{
                              width: `${Math.max(
                                4,
                                Math.min(100, Math.round((Math.max(0, v1) / scaleMax) * 100))
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between">
                          <span className="truncate text-[#645B50]">
                            {shadbalaAvReport.person2Name}
                          </span>
                          <span className="font-semibold text-[#1B6B46]">
                            {v2.toFixed(1)}
                          </span>
                        </div>
                        <div className="h-1.5 bg-[#E4DDD1] rounded-full overflow-hidden mt-0.5">
                          <div
                            className="h-full bg-[#1B6B46] rounded-full"
                            style={{
                              width: `${Math.max(
                                4,
                                Math.min(100, Math.round((Math.max(0, v2) / scaleMax) * 100))
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: 12-HOUSE ASHTAKAVARGA (SAV) HEAD-TO-HEAD COMPARISON
         ===================================================================== */}
      {activeSubTab === 'ashtakavarga' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#645B50] max-w-2xl">
              प्रत्येक भाव में <strong className="text-[#1C1814]">२८ बिंदु</strong> को पाराशरी मानक माना जाता है; ३०+ बिंदु उच्च शुभता व नेतृत्व बल दर्शाते हैं।
            </p>

            <div
              role="group"
              aria-label="अष्टकवर्ग भाव क्षेत्र फ़िल्टर"
              className="inline-flex items-center p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md self-start shrink-0"
            >
              {(
                [
                  { id: 'all' as const, label: 'सभी १२ भाव' },
                  { id: 'domestic' as const, label: 'घरेलू (२, ४, ५, ७)' },
                  { id: 'professional' as const, label: 'पेशेवर (१, ३, ६, १०, ११)' },
                ] as const
              ).map((f) => {
                const active = savFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSavFilter(f.id)}
                    className={`px-2.5 py-1 min-h-[32px] text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#1C1814] text-[#FAF8F4]'
                        : 'text-[#645B50] hover:text-[#1C1814]'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* House-by-House SAV Comparison Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredSavHouses.map((h) => {
              const leaderColor =
                h.dominantPartner === 'person1'
                  ? 'text-[#B83B1D]'
                  : h.dominantPartner === 'person2'
                  ? 'text-[#1B6B46]'
                  : 'text-[#8A5A12]';
              const barMax = 44;
              return (
                <div
                  key={h.houseNumber}
                  className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[#1C1814]">
                        भाव {h.houseNumber} · {h.titleHi}
                      </p>
                      <p className="text-[11px] text-[#645B50]">
                        {h.sphereLabelHi} · {h.domainHi}
                      </p>
                    </div>
                    <span className={`text-[11px] font-semibold whitespace-nowrap ${leaderColor}`}>
                      {h.dominantLabelHi}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-[11px] font-mono tabular-nums">
                    <div className="grid grid-cols-12 items-center gap-2">
                      <span className="col-span-4 truncate text-[#1C1814]">
                        {shadbalaAvReport.person1Name}
                      </span>
                      <div className="col-span-6 h-1.5 bg-[#E4DDD1] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#B83B1D] rounded-full"
                          style={{
                            width: `${Math.min(100, Math.round((h.person1Sav / barMax) * 100))}%`,
                          }}
                        />
                      </div>
                      <span className="col-span-2 text-right font-semibold text-[#1C1814]">
                        {h.person1Sav}
                      </span>
                    </div>

                    <div className="grid grid-cols-12 items-center gap-2">
                      <span className="col-span-4 truncate text-[#1C1814]">
                        {shadbalaAvReport.person2Name}
                      </span>
                      <div className="col-span-6 h-1.5 bg-[#E4DDD1] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#1B6B46] rounded-full"
                          style={{
                            width: `${Math.min(100, Math.round((h.person2Sav / barMax) * 100))}%`,
                          }}
                        />
                      </div>
                      <span className="col-span-2 text-right font-semibold text-[#1C1814]">
                        {h.person2Sav}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#645B50] font-mono tabular-nums">
                    अंतर:{' '}
                    <strong className="text-[#1C1814]">
                      {h.savDiff > 0 ? `+${h.savDiff}` : h.savDiff} बिंदु
                    </strong>{' '}
                    · मानक २८
                  </p>
                </div>
              );
            })}
          </div>

          {/* Kendra / Trikona Ashtakavarga Aggregate Comparison */}
          <div className="p-3.5 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono tabular-nums">
            <div>
              <p className="font-sans font-semibold text-[#B83B1D]">
                {shadbalaAvReport.person1Name} · अष्टकवर्ग सार
              </p>
              <p className="mt-0.5 text-[#1C1814]">
                केंद्र औसत: {shadbalaAvReport.av1.kendraAvg.toFixed(1)} · त्रिकोण औसत:{' '}
                {shadbalaAvReport.av1.trikonaAvg.toFixed(1)} · सबल भाव (≥30):{' '}
                {shadbalaAvReport.av1.strongHouses.length}
              </p>
            </div>
            <div>
              <p className="font-sans font-semibold text-[#1B6B46]">
                {shadbalaAvReport.person2Name} · अष्टकवर्ग सार
              </p>
              <p className="mt-0.5 text-[#1C1814]">
                केंद्र औसत: {shadbalaAvReport.av2.kendraAvg.toFixed(1)} · त्रिकोण औसत:{' '}
                {shadbalaAvReport.av2.trikonaAvg.toFixed(1)} · सबल भाव (≥30):{' '}
                {shadbalaAvReport.av2.strongHouses.length}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: SYNASTRY, BENEFITS, PRECAUTIONS, HOME REMEDIES & SCRIPTURES
         ===================================================================== */}
      {activeSubTab === 'remedies' && (
        <div className="space-y-5">
          {/* Cross-Chart Synastry Checks */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {dominanceReport.crossChartNotes.map((note) => {
              const toneClass =
                note.tone === 'positive'
                  ? 'text-[#1B6B46]'
                  : note.tone === 'caution'
                  ? 'text-[#9F2B2B]'
                  : 'text-[#8A5A12]';
              return (
                <div
                  key={note.titleHi}
                  className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md space-y-1"
                >
                  <p className="text-xs font-semibold text-[#1C1814]">{note.titleHi}</p>
                  <p className={`text-[11px] font-semibold ${toneClass}`}>
                    {note.statusHi}
                  </p>
                  <p className="text-xs text-[#645B50] leading-relaxed">
                    {note.detailHi}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Benefits, Precautions & Home Remedies */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
              <h4 className="font-semibold text-[#1B6B46] pb-2 border-b border-[#E4DDD1]">
                शक्ति संतुलन के लाभ (Benefits)
              </h4>
              <ul className="mt-2.5 space-y-1.5 text-[#1C1814] leading-relaxed">
                {dominanceReport.benefitsHi.map((b, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-mono text-[#1B6B46] shrink-0">{i + 1}.</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
              <h4 className="font-semibold text-[#9F2B2B] pb-2 border-b border-[#E4DDD1]">
                आवश्यक सावधानियाँ (Precautions)
              </h4>
              <ul className="mt-2.5 space-y-1.5 text-[#1C1814] leading-relaxed">
                {dominanceReport.precautionsHi.map((p, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-mono text-[#9F2B2B] shrink-0">{i + 1}.</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
              <h4 className="font-semibold text-[#B83B1D] pb-2 border-b border-[#E4DDD1]">
                सरल घरेलू उपाय (Home Remedies)
              </h4>
              <div className="mt-2.5 space-y-2.5">
                {dominanceReport.homeRemediesHi.map((r) => (
                  <div key={r.titleHi}>
                    <p className="font-semibold text-[#1C1814]">{r.titleHi}</p>
                    <p className="text-[#645B50] leading-relaxed">{r.stepHi}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Scripture Citations Footer */}
          <div className="p-3.5 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md space-y-2 text-xs">
            <p className="font-semibold text-[#1C1814] inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
              <span>वैदिक शास्त्र संदर्भ (Vedic Scripture References — षड्बल, अष्टकवर्ग व दांपत्य बल)</span>
            </p>
            <div className="divide-y divide-[#DFD7C8]">
              {combinedScriptures.map((ref) => (
                <div
                  key={ref.nameHi}
                  className="py-1.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <p className="text-[11px] text-[#645B50]">
                    <strong className="text-[#1C1814]">{ref.nameHi}</strong> (
                    {ref.chapterCitationHi}) — {ref.relevanceHi}
                  </p>
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="self-start sm:self-center inline-flex items-center gap-1 text-[11px] font-medium text-[#B83B1D] hover:underline whitespace-nowrap shrink-0"
                  >
                    <span>{ref.sourceLabelHi}</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
