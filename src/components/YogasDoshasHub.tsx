import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  KundaliData,
  KundaliDoshItem,
  calculateKundaliDoshas,
} from '../lib/vedicKundali';
import {
  AnalyzedKundaliYoga,
  analyzeKundaliYogas,
} from '../lib/kundaliYogas';
import { PanchangData } from '../lib/vedicPanchang';
import {
  CollapsibleSectionAccordion,
  SlideOverDetailDrawer,
} from './DetailDisclosureUI';
import { RemediesDashboard } from './RemediesDashboard';
import { KundaliYogasSection } from './KundaliYogasSection';
import { KundaliDoshAnalysisSection } from './KundaliDoshAnalysisSection';
import { GrahaNakshatraRemediesSection } from './GrahaNakshatraRemediesSection';
import { DoshRemediesSection } from './DoshRemediesSection';

interface YogasDoshasHubProps {
  kundali: KundaliData;
  panchang: PanchangData;
  onOpenDashaSection: () => void;
}

type AccordionKey =
  | 'remedies-hub'
  | 'yogas'
  | 'doshas'
  | 'graha-remedies'
  | 'dosh-remedies';

type DrawerItem =
  | { kind: 'yoga'; yoga: AnalyzedKundaliYoga }
  | { kind: 'dosh'; dosh: KundaliDoshItem };

export const YogasDoshasHub: React.FC<YogasDoshasHubProps> = ({
  kundali,
  panchang,
  onOpenDashaSection,
}) => {
  const yogaReport = useMemo(() => analyzeKundaliYogas(kundali), [kundali]);
  const doshReport = useMemo(() => calculateKundaliDoshas(kundali), [kundali]);

  const [openSections, setOpenSections] = useState<Record<AccordionKey, boolean>>({
    'remedies-hub': true,
    yogas: false,
    doshas: false,
    'graha-remedies': false,
    'dosh-remedies': false,
  });

  const [drawerItem, setDrawerItem] = useState<DrawerItem | null>(null);

  const toggleSection = (key: AccordionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const allExpanded = Object.values(openSections).every(Boolean);

  const handleToggleAll = () => {
    const nextVal = !allExpanded;
    setOpenSections({
      'remedies-hub': nextVal,
      yogas: nextVal,
      doshas: nextVal,
      'graha-remedies': nextVal,
      'dosh-remedies': nextVal,
    });
  };

  const activeYogas = useMemo(
    () => yogaReport.yogas.filter((y) => y.present),
    [yogaReport.yogas]
  );
  const activeDoshas = useMemo(
    () => doshReport.items.filter((d) => d.present),
    [doshReport.items]
  );

  return (
    <div className="space-y-5">
      {/* Executive KPI Summary Strip + Slide-Over Quick Triggers */}
      <section
        aria-label="योग, दोष व उपाय सारांश"
        className="bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] rounded-lg p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E4DDD1] dark:border-[#362E26]">
          <div>
            <p className="text-xs font-medium text-[#B83B1D] dark:text-[#E2623D]">
              संकलित योग, दोष व उपाय केंद्र · {kundali.lagnaRashiNameHi} लग्न ·{' '}
              {kundali.avakahada.janmaRashiHi} राशि
            </p>
            <h2 className="mt-0.5 font-display text-2xl sm:text-3xl text-[#1C1814] dark:text-[#F4EFE6]">
              कुंडली योग, दोष एवं वैदिक उपाय
            </h2>
          </div>

          <button
            type="button"
            onClick={handleToggleAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] text-xs font-medium bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] text-[#1C1814] dark:text-[#F4EFE6] rounded-md transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            {allExpanded ? (
              <>
                <ChevronsDownUp className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                <span>सभी अनुभाग समेटें</span>
              </>
            ) : (
              <>
                <ChevronsUpDown className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                <span>सभी ५ अनुभाग खोलें</span>
              </>
            )}
          </button>
        </div>

        {/* 4-Column Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-3.5 rounded-md bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26]">
            <p className="text-xs text-[#645B50] dark:text-[#B8ADA0]">
              सक्रिय शुभ योग
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#1B6B46] dark:text-[#45C486]">
              {yogaReport.activeAuspicious.length}
              <span className="text-xs font-normal text-[#645B50] dark:text-[#B8ADA0] ml-1">
                / {yogaReport.yogas.length}
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#645B50] dark:text-[#B8ADA0]">
              राजयोग, धनयोग व शुभ संयोग
            </p>
          </div>

          <div className="p-3.5 rounded-md bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26]">
            <p className="text-xs text-[#645B50] dark:text-[#B8ADA0]">
              दोष-भंग / संतुलित योग
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#9A6314] dark:text-[#E4A84B]">
              {yogaReport.neutralizedYogas.length}
            </p>
            <p className="mt-0.5 text-[11px] text-[#645B50] dark:text-[#B8ADA0]">
              परिहार से शांत हुए संयोग
            </p>
          </div>

          <div className="p-3.5 rounded-md bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26]">
            <p className="text-xs text-[#645B50] dark:text-[#B8ADA0]">
              सक्रिय कुंडली दोष
            </p>
            <p
              className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                doshReport.presentCount === 0
                  ? 'text-[#1B6B46] dark:text-[#45C486]'
                  : 'text-[#9F2B2B] dark:text-[#F07373]'
              }`}
            >
              {doshReport.presentCount}
              <span className="text-xs font-normal text-[#645B50] dark:text-[#B8ADA0] ml-1">
                / {doshReport.items.length}
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#645B50] dark:text-[#B8ADA0] truncate">
              {doshReport.overallStatusHi}
            </p>
          </div>

          <div className="p-3.5 rounded-md bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26]">
            <p className="text-xs text-[#645B50] dark:text-[#B8ADA0]">
              दोष-मुक्त परीक्षण
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#1C1814] dark:text-[#F4EFE6]">
              {doshReport.clearCount}
            </p>
            <p className="mt-0.5 text-[11px] text-[#645B50] dark:text-[#B8ADA0]">
              पूर्णतः अनुकूल व संतुलित
            </p>
          </div>
        </div>

        {/* Interactive Quick-Inspect Row (Opens Slide-Over Detail Drawer) */}
        {(activeYogas.length > 0 || activeDoshas.length > 0) && (
          <div className="pt-3 border-t border-[#E4DDD1] dark:border-[#362E26] space-y-2.5">
            <p className="text-xs font-medium text-[#645B50] dark:text-[#B8ADA0]">
              त्वरित विवरण ड्रॉअर — किसी भी सक्रिय योग या दोष पर क्लिक करके पूरा फल व उपाय देखें:
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {activeYogas.slice(0, 6).map((yoga) => (
                <button
                  key={yoga.id}
                  type="button"
                  onClick={() => setDrawerItem({ kind: 'yoga', yoga })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#1B6B46] text-[#1C1814] dark:text-[#F4EFE6] rounded-md transition-colors cursor-pointer"
                >
                  <Sparkles
                    className="w-3.5 h-3.5 text-[#1B6B46] dark:text-[#45C486] shrink-0"
                    aria-hidden="true"
                  />
                  <span>{yoga.nameHi}</span>
                  <ChevronRight className="w-3 h-3 text-[#645B50]" aria-hidden="true" />
                </button>
              ))}

              {activeDoshas.map((dosh) => (
                <button
                  key={dosh.id}
                  type="button"
                  onClick={() => setDrawerItem({ kind: 'dosh', dosh })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FDF6F4] dark:bg-[#2B1D17] border border-[#D9ABA4] dark:border-[#6B3A32] hover:border-[#B83B1D] text-[#9F2B2B] dark:text-[#F07373] rounded-md transition-colors cursor-pointer"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {dosh.nameHi} ({dosh.severityLabelHi})
                  </span>
                  <ChevronRight className="w-3 h-3" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Collapsible Accordion 1: Personalized Remedies Dashboard */}
      <CollapsibleSectionAccordion
        id="remedies-dashboard"
        titleHi="१. व्यक्तिगत वैदिक उपाय डैशबोर्ड"
        subtitleHi="वर्तमान दशा, ग्रह बल और जन्म नक्षत्र पर आधारित प्रमुख प्राथमिकता उपाय"
        metricSummaryHi="अनुशंसित"
        isOpen={openSections['remedies-hub']}
        onToggle={() => toggleSection('remedies-hub')}
      >
        <RemediesDashboard
          panchang={panchang}
          onOpenDashaSection={onOpenDashaSection}
        />
      </CollapsibleSectionAccordion>

      {/* Collapsible Accordion 2: Classical Yogas */}
      <CollapsibleSectionAccordion
        id="kundali-yogas-accordion"
        titleHi="२. शास्त्रीय कुंडली योग विश्लेषण (१२ राजयोग व धनयोग)"
        subtitleHi="गजकेसरी, बुधादित्य, पंच महापुरुष, विपरीत राजयोग व केमद्रुम परीक्षण"
        metricSummaryHi={`${activeYogas.length} सक्रिय`}
        isOpen={openSections.yogas}
        onToggle={() => toggleSection('yogas')}
      >
        <KundaliYogasSection kundali={kundali} />
      </CollapsibleSectionAccordion>

      {/* Collapsible Accordion 3: Dosha Analysis */}
      <CollapsibleSectionAccordion
        id="kundali-dosh-accordion"
        titleHi="३. जन्म कुंडली दोष परीक्षण (मंगल, कालसर्प, पितृ व साढ़ेसाती)"
        subtitleHi="तीव्रता स्तर संकेतक, दोष-भंग जाँच और शांत वैदिक समाधान"
        metricSummaryHi={
          doshReport.presentCount === 0
            ? 'दोष मुक्त'
            : `${doshReport.presentCount} पाए गए`
        }
        isOpen={openSections.doshas}
        onToggle={() => toggleSection('doshas')}
      >
        <KundaliDoshAnalysisSection kundali={kundali} />
      </CollapsibleSectionAccordion>

      {/* Collapsible Accordion 4: Graha & Nakshatra Remedies */}
      <CollapsibleSectionAccordion
        id="graha-nakshatra-remedies-accordion"
        titleHi="४. ग्रह एवं नक्षत्र आधारित दैनिक उपाय"
        subtitleHi="बीज मंत्र, दान वस्तु, रत्न मार्गदर्शन, वार-उपवास और आराध्य देव"
        isOpen={openSections['graha-remedies']}
        onToggle={() => toggleSection('graha-remedies')}
      >
        <GrahaNakshatraRemediesSection />
      </CollapsibleSectionAccordion>

      {/* Collapsible Accordion 5: Specific Dosha Remedies */}
      <CollapsibleSectionAccordion
        id="dosh-remedies-accordion"
        titleHi="५. दोष शांति अनुष्ठान व व्यावहारिक परिहार"
        subtitleHi="चयनित दोषों के लिए सात्विक मंत्र, पूजा व सरल जीवनशैली सुझाव"
        isOpen={openSections['dosh-remedies']}
        onToggle={() => toggleSection('dosh-remedies')}
      >
        <DoshRemediesSection kundali={kundali} />
      </CollapsibleSectionAccordion>

      {/* Slide-Over Detail Drawer for Instant Yoga or Dosha Deep Inspection */}
      <SlideOverDetailDrawer
        isOpen={drawerItem !== null}
        onClose={() => setDrawerItem(null)}
        kickerHi={
          drawerItem?.kind === 'yoga'
            ? 'शास्त्रीय कुंडली योग विवरण'
            : 'कुंडली दोष व शांति मार्गदर्शन'
        }
        titleHi={
          drawerItem?.kind === 'yoga'
            ? drawerItem.yoga.nameHi
            : drawerItem?.kind === 'dosh'
            ? drawerItem.dosh.nameHi
            : ''
        }
        subtitleHi={
          drawerItem?.kind === 'yoga'
            ? `${drawerItem.yoga.categoryHi} · ${drawerItem.yoga.statusLabelHi}`
            : drawerItem?.kind === 'dosh'
            ? `तीव्रता: ${drawerItem.dosh.severityLabelHi}${
                drawerItem.dosh.subtypeHi ? ` · ${drawerItem.dosh.subtypeHi}` : ''
              }`
            : undefined
        }
      >
        {drawerItem?.kind === 'yoga' && (
          <div className="space-y-4 text-sm text-[#1C1814] dark:text-[#F4EFE6]">
            {drawerItem.yoga.planetsInvolvedHi.length > 0 && (
              <p className="text-xs text-[#645B50] dark:text-[#B8ADA0]">
                संबद्ध ग्रह:{' '}
                <strong className="text-[#1C1814] dark:text-[#F4EFE6] font-medium">
                  {drawerItem.yoga.planetsInvolvedHi.join(' · ')}
                </strong>
              </p>
            )}

            <div className="p-4 rounded-md bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] space-y-2">
              <p className="text-xs font-semibold text-[#B83B1D] dark:text-[#E2623D]">
                योग बनने का ग्रह-आधार
              </p>
              <p className="leading-relaxed text-[#645B50] dark:text-[#B8ADA0]">
                {drawerItem.yoga.formationDetailHi}
              </p>
            </div>

            <div className="p-4 rounded-md bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] space-y-2">
              <p className="text-xs font-semibold text-[#1B6B46] dark:text-[#45C486] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>जीवन पर प्रभाव व फल</span>
              </p>
              <p className="leading-relaxed">{drawerItem.yoga.significanceHi}</p>
            </div>

            {drawerItem.yoga.guidanceHi && (
              <div className="p-4 rounded-md bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] space-y-2">
                <p className="text-xs font-semibold text-[#9A6314] dark:text-[#E4A84B]">
                  व्यावहारिक मार्गदर्शन
                </p>
                <p className="leading-relaxed text-[#645B50] dark:text-[#B8ADA0]">
                  {drawerItem.yoga.guidanceHi}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setDrawerItem(null);
                setOpenSections((prev) => ({ ...prev, yogas: true }));
              }}
              className="w-full py-2.5 px-4 text-xs font-medium bg-[#1C1814] hover:bg-[#332C26] text-[#FAF8F4] rounded-md transition-colors cursor-pointer"
            >
              संपूर्ण १२-योग तालिका खोलें
            </button>
          </div>
        )}

        {drawerItem?.kind === 'dosh' && (
          <div className="space-y-4 text-sm text-[#1C1814] dark:text-[#F4EFE6]">
            <div className="p-4 rounded-md bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] space-y-2">
              <p className="text-xs font-semibold text-[#9F2B2B] dark:text-[#F07373]">
                कुंडली में स्थिति व खगोलीय आधार
              </p>
              <p className="text-xs font-mono tabular-nums text-[#645B50] dark:text-[#B8ADA0]">
                {drawerItem.dosh.triggerDetailHi}
              </p>
            </div>

            <div className="p-4 rounded-md bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] space-y-2">
              <p className="text-xs font-semibold text-[#1C1814] dark:text-[#F4EFE6]">
                संभावित प्रभाव व व्याख्या
              </p>
              <p className="leading-relaxed text-[#645B50] dark:text-[#B8ADA0]">
                {drawerItem.dosh.explanationHi}
              </p>
            </div>

            <div className="p-4 rounded-md bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#1B6B46]/40 space-y-2">
              <p className="text-xs font-semibold text-[#1B6B46] dark:text-[#45C486] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>सरल वैदिक उपाय व शांति मार्ग</span>
              </p>
              <p className="leading-relaxed">{drawerItem.dosh.remedyHi}</p>
            </div>

            <button
              type="button"
              onClick={() => {
                setDrawerItem(null);
                setOpenSections((prev) => ({
                  ...prev,
                  doshas: true,
                  'dosh-remedies': true,
                }));
              }}
              className="w-full py-2.5 px-4 text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer"
            >
              विस्तृत दोष परीक्षण एवं अनुष्ठान खोलें
            </button>
          </div>
        )}
      </SlideOverDetailDrawer>
    </div>
  );
};
