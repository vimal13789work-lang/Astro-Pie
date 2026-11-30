import React, { Suspense, lazy, useMemo } from 'react';
import { Settings, SlidersHorizontal } from 'lucide-react';
import { CityLocation } from '../data/indianCities';
import { PanchangData } from '../lib/vedicPanchang';
import { ShareCardMode } from '../lib/visualShareCard';
import { useAppSettings } from '../context/AppSettingsContext';
import {
  HOMEPAGE_ROLE_PRESETS,
  HomepageBlockId,
} from '../types/homepageConfig';
import { WorkspaceTabId } from './VedicGlossaryModal';
import { HomepageDailySummaryCard } from './HomepageDailySummaryCard';
import { DailyVedicMantraCard } from './DailyVedicMantraCard';
import { GrahaHoraSection } from './GrahaHoraSection';
import { HomepageDailyRashifalCard } from './HomepageDailyRashifalCard';
import { WorkspaceSuspenseFallback } from './DetailDisclosureUI';

// Lazy-load secondary / non-default homepage widgets so the initial default homepage stays blazingly light
const ChandraGocharSection = lazy(() =>
  import('./ChandraGocharSection').then((m) => ({ default: m.ChandraGocharSection }))
);
const DailyQuickGuide = lazy(() =>
  import('./DailyQuickGuide').then((m) => ({ default: m.DailyQuickGuide }))
);
const MuhuratExplorer = lazy(() =>
  import('./MuhuratExplorer').then((m) => ({ default: m.MuhuratExplorer }))
);
const SolarMuhuratDial = lazy(() =>
  import('./SolarMuhuratDial').then((m) => ({ default: m.SolarMuhuratDial }))
);
const MonthlyLunarPhaseCalendar = lazy(() =>
  import('./MonthlyLunarPhaseCalendar').then((m) => ({
    default: m.MonthlyLunarPhaseCalendar,
  }))
);
const DailyRitualsSection = lazy(() =>
  import('./DailyRitualsSection').then((m) => ({ default: m.DailyRitualsSection }))
);
const VedicFestivalsSection = lazy(() =>
  import('./VedicFestivalsSection').then((m) => ({ default: m.VedicFestivalsSection }))
);
const VedicInsightsCard = lazy(() =>
  import('./VedicInsightsCard').then((m) => ({ default: m.VedicInsightsCard }))
);
const AstronomyFactCard = lazy(() =>
  import('./AstronomyFactCard').then((m) => ({ default: m.AstronomyFactCard }))
);
const SadhanaProgressTrackerSection = lazy(() =>
  import('./SadhanaProgressTrackerSection').then((m) => ({
    default: m.SadhanaProgressTrackerSection,
  }))
);
const JyotishAcharyaQASection = lazy(() =>
  import('./JyotishAcharyaQASection').then((m) => ({
    default: m.JyotishAcharyaQASection,
  }))
);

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
  onOpenShareCard?: (mode: ShareCardMode) => void;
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
  onOpenShareCard,
}) => {
  const { homepageConfig, applyHomepagePreset } = useAppSettings();

  const enabledBlockIds = useMemo(
    () => homepageConfig.filter((b) => b.enabled).map((b) => b.id),
    [homepageConfig]
  );

  const activePreset = useMemo(() => {
    const key = enabledBlockIds.join(',');
    return (
      HOMEPAGE_ROLE_PRESETS.find((preset) => preset.blockIds.join(',') === key) ??
      null
    );
  }, [enabledBlockIds]);

  const renderBlock = (id: HomepageBlockId) => {
    switch (id) {
      case 'daily-summary':
        return (
          <HomepageDailySummaryCard
            panchang={panchang}
            onNavigate={onNavigate}
            onOpenGlossary={onOpenGlossary}
            onOpenShareCard={onOpenShareCard}
          />
        );
      case 'daily-mantra':
        return <DailyVedicMantraCard panchang={panchang} />;
      case 'graha-hora':
        return (
          <GrahaHoraSection
            panchang={panchang}
            isToday={isToday}
            liveMinute={liveMinute}
            onInspectOnDial={onInspectOnDial}
          />
        );
      case 'daily-rashifal':
        return (
          <HomepageDailyRashifalCard
            panchang={panchang}
            onNavigate={onNavigate}
            onOpenKundaliProfile={onOpenKundaliProfile}
            onOpenShareCard={onOpenShareCard}
          />
        );
      case 'chandra-gochar':
        return (
          <ChandraGocharSection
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
      case 'jyotish-qa':
        return (
          <JyotishAcharyaQASection
            panchang={panchang}
            onOpenKundaliProfile={onOpenKundaliProfile}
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
        className="bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] rounded-lg px-6 py-12 sm:py-16 text-center"
      >
        <div className="max-w-xl mx-auto space-y-4">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] text-[#B83B1D]">
            <SlidersHorizontal className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-2xl sm:text-3xl text-[#1C1814] dark:text-[#F4EFE6]">
            आपका होमपेज अभी खाली है
          </h2>
          <p className="text-sm text-[#645B50] dark:text-[#B8ADA0] leading-relaxed">
            नीचे से तुरंत कोई तैयार दृश्य (Preset) चुनें या सेटिंग्स से अपने पसंदीदा ब्लॉक और
            उनका क्रम निर्धारित करें।
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
            {HOMEPAGE_ROLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyHomepagePreset(preset.blockIds)}
                className="px-4 py-2 min-h-[40px] text-xs font-medium bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] text-[#1C1814] dark:text-[#F4EFE6] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                {preset.labelHi}
              </button>
            ))}
            <button
              type="button"
              onClick={onOpenHomepageConfig}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Settings className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>होमपेज कॉन्फ़िगर करें</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-7">
      {/* 1-Tap Role Preset Bar */}
      <div className="px-4 py-3 bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] rounded-lg space-y-2">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-[#645B50] dark:text-[#B8ADA0] mr-1 whitespace-nowrap">
              त्वरित दृश्य:
            </span>
            {HOMEPAGE_ROLE_PRESETS.map((preset) => {
              const isSelected = activePreset?.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyHomepagePreset(preset.blockIds)}
                  title={preset.subtitleHi}
                  aria-pressed={isSelected}
                  className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4] dark:bg-[#F4EFE6] dark:border-[#F4EFE6] dark:text-[#14110E]'
                      : 'bg-[#FAF8F4] dark:bg-[#26201A] border-[#E4DDD1] dark:border-[#362E26] text-[#645B50] dark:text-[#B8ADA0] hover:border-[#B83B1D] hover:text-[#1C1814] dark:hover:text-[#F4EFE6]'
                  }`}
                >
                  {preset.labelHi}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
            <p className="text-xs text-[#645B50] dark:text-[#B8ADA0] whitespace-nowrap">
              सक्रिय ब्लॉक:{' '}
              <strong className="font-mono tabular-nums text-[#1C1814] dark:text-[#F4EFE6]">
                {enabledBlockIds.length}
              </strong>
            </p>
            <button
              type="button"
              onClick={onOpenHomepageConfig}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] text-[#1C1814] dark:text-[#F4EFE6] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Settings className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span>होमपेज संपादित करें</span>
            </button>
          </div>
        </div>

        {activePreset && (
          <p className="text-[11px] text-[#645B50] dark:text-[#B8ADA0]">
            सक्रिय मोड:{' '}
            <strong className="text-[#1C1814] dark:text-[#F4EFE6] font-medium">
              {activePreset.labelHi}
            </strong>{' '}
            — {activePreset.subtitleHi}
          </p>
        )}
      </div>

      <Suspense fallback={<WorkspaceSuspenseFallback labelHi="होमपेज विजेट लोड हो रहे हैं…" />}>
        {enabledBlockIds.map((blockId) => (
          <div key={blockId}>{renderBlock(blockId)}</div>
        ))}
      </Suspense>
    </div>
  );
};
