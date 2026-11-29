import React, { useMemo } from 'react';
import { Settings, SlidersHorizontal } from 'lucide-react';
import { CityLocation } from '../data/indianCities';
import { PanchangData } from '../lib/vedicPanchang';
import { useAppSettings } from '../context/AppSettingsContext';
import { HomepageBlockId } from '../types/homepageConfig';
import { WorkspaceTabId } from './VedicGlossaryModal';
import { HomepageDailySummaryCard } from './HomepageDailySummaryCard';
import { DailyVedicMantraCard } from './DailyVedicMantraCard';
import { ChandraGocharSection } from './ChandraGocharSection';
import { GrahaHoraSection } from './GrahaHoraSection';
import { DailyQuickGuide } from './DailyQuickGuide';
import { HomepageDailyRashifalCard } from './HomepageDailyRashifalCard';
import { MuhuratExplorer } from './MuhuratExplorer';
import { SolarMuhuratDial } from './SolarMuhuratDial';
import { MonthlyLunarPhaseCalendar } from './MonthlyLunarPhaseCalendar';
import { DailyRitualsSection } from './DailyRitualsSection';
import { VedicFestivalsSection } from './VedicFestivalsSection';
import { VedicInsightsCard } from './VedicInsightsCard';
import { AstronomyFactCard } from './AstronomyFactCard';
import { SadhanaProgressTrackerSection } from './SadhanaProgressTrackerSection';

interface CustomHomepageViewProps {
  panchang: PanchangData;
  selectedDate: Date;
  todayDate: Date;
  city: CityLocation;
  isToday: boolean;
  liveMinute: number;
  inspectedMinute: number;
  onChangeMinute: (min: number) => void;
  onResetToNow: () => void;
  onInspectOnDial: (minute: number) => void;
  onSelectDate: (date: Date) => void;
  onNavigate: (tab: WorkspaceTabId, sectionId?: string) => void;
  onOpenGlossary: () => void;
  onOpenKundaliProfile: () => void;
  onOpenHomepageConfig: () => void;
}

export const CustomHomepageView: React.FC<CustomHomepageViewProps> = ({
  panchang,
  selectedDate,
  todayDate,
  city,
  isToday,
  liveMinute,
  inspectedMinute,
  onChangeMinute,
  onResetToNow,
  onInspectOnDial,
  onSelectDate,
  onNavigate,
  onOpenGlossary,
  onOpenKundaliProfile,
  onOpenHomepageConfig,
}) => {
  const { homepageConfig } = useAppSettings();

  const enabledBlockIds = useMemo(
    () => homepageConfig.filter((b) => b.enabled).map((b) => b.id),
    [homepageConfig]
  );

  const renderBlock = (id: HomepageBlockId) => {
    switch (id) {
      case 'daily-summary':
        return (
          <HomepageDailySummaryCard
            panchang={panchang}
            onNavigate={onNavigate}
            onOpenGlossary={onOpenGlossary}
          />
        );
      case 'daily-mantra':
        return <DailyVedicMantraCard panchang={panchang} />;
      case 'chandra-gochar':
        return (
          <ChandraGocharSection
            panchang={panchang}
            isToday={isToday}
            liveMinute={liveMinute}
            onInspectOnDial={onInspectOnDial}
          />
        );
      case 'graha-hora':
        return (
          <GrahaHoraSection
            panchang={panchang}
            isToday={isToday}
            liveMinute={liveMinute}
            onInspectOnDial={onInspectOnDial}
          />
        );
      case 'daily-quick-guide':
        return (
          <DailyQuickGuide
            panchang={panchang}
            isToday={isToday}
            liveMinute={liveMinute}
            onInspectOnDial={onInspectOnDial}
            onOpenGlossary={onOpenGlossary}
          />
        );
      case 'daily-rashifal':
        return (
          <HomepageDailyRashifalCard
            panchang={panchang}
            onNavigate={onNavigate}
            onOpenKundaliProfile={onOpenKundaliProfile}
          />
        );
      case 'shubh-muhurat':
        return (
          <MuhuratExplorer
            panchang={panchang}
            isToday={isToday}
            liveMinute={liveMinute}
            onInspectOnDial={onInspectOnDial}
          />
        );
      case 'solar-dial':
        return (
          <SolarMuhuratDial
            panchang={panchang}
            inspectedMinute={inspectedMinute}
            onChangeMinute={onChangeMinute}
            isToday={isToday}
            liveMinute={liveMinute}
            onResetToNow={onResetToNow}
          />
        );
      case 'lunar-phase-calendar':
        return (
          <MonthlyLunarPhaseCalendar
            selectedDate={selectedDate}
            todayDate={todayDate}
            city={city}
            onSelectDateAndOpenPanchang={(date) => {
              onSelectDate(date);
              onNavigate('panchang', 'workspace-tabs');
            }}
          />
        );
      case 'daily-rituals':
        return (
          <DailyRitualsSection
            panchang={panchang}
            isToday={isToday}
            liveMinute={liveMinute}
            onInspectOnDial={onInspectOnDial}
          />
        );
      case 'vedic-festivals':
        return (
          <VedicFestivalsSection
            selectedDate={selectedDate}
            city={city}
            onSelectDate={(date) => {
              onSelectDate(date);
              onNavigate('panchang', 'workspace-tabs');
            }}
          />
        );
      case 'vedic-insights':
        return <VedicInsightsCard panchang={panchang} />;
      case 'astronomy-fact':
        return <AstronomyFactCard panchang={panchang} />;
      case 'sadhana-tracker':
        return (
          <SadhanaProgressTrackerSection
            panchang={panchang}
            todayDate={todayDate}
          />
        );
      default:
        return null;
    }
  };

  if (enabledBlockIds.length === 0) {
    return (
      <section
        aria-label="कस्टम होमपेज"
        className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg px-6 py-12 sm:py-16 text-center"
      >
        <div className="max-w-lg mx-auto space-y-4">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-[#FAF8F4] border border-[#E4DDD1] text-[#B83B1D]">
            <SlidersHorizontal className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-2xl sm:text-3xl text-[#1C1814]">
            आपका होमपेज अभी खाली है
          </h2>
          <p className="text-sm text-[#645B50] leading-relaxed">
            यहाँ केवल वही ब्लॉक दिखाई देंगे जिन्हें आप चुनेंगे। ऊपर दाईं ओर दिए गए{' '}
            <strong className="text-[#1C1814] font-medium">सेटिंग्स आइकन</strong> से
            अपना कस्टम होमपेज कॉन्फ़िगर करें और ड्रैग-एंड-ड्रॉप से उनका क्रम तय करें।
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onOpenHomepageConfig}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-xs sm:text-sm font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>होमपेज कॉन्फ़िगर करें</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg">
        <p className="text-xs text-[#645B50]">
          कस्टम होमपेज ·{' '}
          <strong className="font-mono tabular-nums text-[#1C1814]">
            {enabledBlockIds.length}
          </strong>{' '}
          सक्रिय ब्लॉक (आपके चयनित क्रम में)
        </p>
        <button
          type="button"
          onClick={onOpenHomepageConfig}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
        >
          <Settings className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
          <span>होमपेज संपादित करें</span>
        </button>
      </div>

      {enabledBlockIds.map((blockId) => (
        <div key={blockId}>{renderBlock(blockId)}</div>
      ))}
    </div>
  );
};
