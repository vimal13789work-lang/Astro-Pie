import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Baby,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Grid3X3,
  HeartHandshake,
  LayoutDashboard,
  MapPin,
  MessageSquareText,
  Milestone,
  Orbit,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { INDIAN_CITIES, matchesCityQuery } from '../data/indianCities';
import {
  FamilyRelationHi,
  useUserProfile,
} from '../context/UserProfileContext';
import { PersonalAshtakavargaSummaryWidget } from './PersonalAshtakavargaSummaryWidget';
import {
  DashaAlignmentTooltipButton,
  DashaPlanetaryAlignmentCard,
} from './DashaPlanetaryAlignmentCard';
import {
  DashboardSettingsPanel,
} from './DashboardSettingsPanel';
import { ElementalBalanceDonutWidget } from './ElementalBalanceDonutWidget';
import { AshtakavargaPerformanceScorecard } from './AshtakavargaPerformanceScorecard';
import { AshtakavargaRecommendation } from './AshtakavargaRecommendation';
import { AshtakavargaStrengthTrends } from './AshtakavargaStrengthTrends';
import { AshtakavargaPerformanceAnalysis } from './AshtakavargaPerformanceAnalysis';
import { AshtakavargaDetailedReport } from './AshtakavargaDetailedReport';
import { LalKitabAndBirthChartSection } from './LalKitabAndBirthChartSection';
import { VedicSectionDeepAnalysis } from './VedicSectionDeepAnalysis';
import { JanamPatrikaExportModal } from './JanamPatrikaExportModal';

export type KundaliSubViewId =
  | 'overview'
  | 'charts'
  | 'varshaphal-prashna'
  | 'yogas-doshas'
  | 'gochar-dasha'
  | 'life-events'
  | 'compatibility'
  | 'baby-names'
  | 'acharya-qa';

const FAMILY_RELATIONS: FamilyRelationHi[] = [
  'स्वयं',
  'जीवनसाथी',
  'संतान',
  'माता',
  'पिता',
  'परिवारजन',
];

export type ChartSubModeId = 'main' | 'varga-chalit' | 'south' | 'sky' | 'ashtakavarga';

interface PersonalKundaliDashboardProps {
  activeSubView: KundaliSubViewId;
  onChangeSubView: (view: KundaliSubViewId, chartSubMode?: ChartSubModeId) => void;
  onOpenAstrologySettings?: () => void;
}

const SUB_NAV_ITEMS: {
  id: KundaliSubViewId;
  labelHi: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'overview',
    labelHi: 'व्यक्तिगत डैशबोर्ड',
    icon: <LayoutDashboard className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'charts',
    labelHi: 'चक्र, वर्ग (D2–D10) व अष्टकवर्ग',
    icon: <Grid3X3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'varshaphal-prashna',
    labelHi: 'वर्षफल व प्रश्न कुंडली',
    icon: <Sun className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'yogas-doshas',
    labelHi: 'योग, दोष व उपाय',
    icon: <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'gochar-dasha',
    labelHi: 'गोचर व विंशोत्तरी दशा',
    icon: <Orbit className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'life-events',
    labelHi: 'जीवन घटनाएँ व विवाह योग',
    icon: <Milestone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'compatibility',
    labelHi: 'गुण मिलान व अनुकूलता',
    icon: <HeartHandshake className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'baby-names',
    labelHi: 'नामकरण संस्कार',
    icon: <Baby className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'acharya-qa',
    labelHi: 'आचार्य प्रश्नोत्तरी',
    icon: <MessageSquareText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
];

export const PersonalKundaliDashboard: React.FC<
  PersonalKundaliDashboardProps
> = ({ activeSubView, onChangeSubView, onOpenAstrologySettings }) => {
  const {
    profile,
    savedProfiles,
    activeProfileId,
    selectFamilyProfile,
    addFamilyProfile,
    deleteFamilyProfile,
    birthCity,
    kundali,
    doshReport,
    yogasReport,
    dasha,
    ashtakavargaReport,
    isProfileEditorOpen,
    setIsProfileEditorOpen,
    updateProfile,
    resetProfile,
    astrologyPrefs,
    dashboardWidgets: widgetVisibility,
    toggleDashboardWidget: handleToggleWidget,
    applyDashboardWidgetsPreset: handleApplyPreset,
  } = useUserProfile();

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [isPatrikaModalOpen, setIsPatrikaModalOpen] = useState(false);
  const [editorCityQuery, setEditorCityQuery] = useState('');
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRelation, setNewMemberRelation] = useState<FamilyRelationHi>('जीवनसाथी');
  const [newMemberDate, setNewMemberDate] = useState('1994-05-15');
  const [newMemberTime, setNewMemberTime] = useState('08:30');
  const [newMemberCityId, setNewMemberCityId] = useState(birthCity.id);
  const [newMemberCityQuery, setNewMemberCityQuery] = useState('');
  const [newMemberGotra, setNewMemberGotra] = useState(profile.gotra || '');

  const filteredEditorCities = useMemo(() => {
    const matches = INDIAN_CITIES.filter((c) => matchesCityQuery(c, editorCityQuery));
    if (matches.some((c) => c.id === profile.cityId)) return matches;
    const current = INDIAN_CITIES.find((c) => c.id === profile.cityId);
    return current ? [current, ...matches] : matches;
  }, [editorCityQuery, profile.cityId]);

  const filteredNewMemberCities = useMemo(() => {
    const matches = INDIAN_CITIES.filter((c) => matchesCityQuery(c, newMemberCityQuery));
    if (matches.some((c) => c.id === newMemberCityId)) return matches;
    const current = INDIAN_CITIES.find((c) => c.id === newMemberCityId);
    return current ? [current, ...matches] : matches;
  }, [newMemberCityQuery, newMemberCityId]);

  const handleAddFamilyMember = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = newMemberName.trim();
    if (!cleanedName) return;
    addFamilyProfile({
      name: cleanedName,
      relationHi: newMemberRelation,
      birthDateStr: newMemberDate,
      birthTimeStr: newMemberTime,
      cityId: newMemberCityId,
      gotra: newMemberGotra.trim() || undefined,
    });
    setNewMemberName('');
    setNewMemberCityQuery('');
    setIsAddMemberOpen(false);
  };

  const doshaClear = doshReport.presentCount === 0;
  const doshaStatusColor =
    doshReport.highestSeverity === 'high'
      ? 'text-[#9F2B2B]'
      : doshReport.highestSeverity === 'moderate'
      ? 'text-[#B85D19]'
      : doshReport.highestSeverity === 'mild'
      ? 'text-[#8A5A12]'
      : 'text-[#1B6B46]';

  const topActiveYogas = yogasReport.activeAuspicious.slice(0, 3);

  const visibleOverviewSpotlightCount =
    (widgetVisibility.dashaAlignment ? 1 : 0) +
    (widgetVisibility.ashtakavargaSummary ? 1 : 0);

  const visibleCoreCardCount =
    (widgetVisibility.avakahadaCard ? 1 : 0) +
    (widgetVisibility.yogasCard ? 1 : 0) +
    (widgetVisibility.doshaCard ? 1 : 0) +
    (widgetVisibility.compatibilityCard ? 1 : 0);

  const visibleVisualChartCount =
    (widgetVisibility.houseStrengthChart ? 1 : 0) +
    (widgetVisibility.elementalBalanceChart ? 1 : 0);

  const showDetailedReport =
    widgetVisibility.ashtakavargaDetailedReport &&
    astrologyPrefs.showAshtakavargaDetailedReport;

  const showLalKitabSection =
    widgetVisibility.lalKitabEasternAnalysis &&
    astrologyPrefs.showLalKitabInKundali;

  const hasAnyOverviewWidget =
    visibleOverviewSpotlightCount > 0 ||
    widgetVisibility.ashtakavargaRecommendation ||
    showDetailedReport ||
    showLalKitabSection ||
    widgetVisibility.ashtakavargaRadar ||
    widgetVisibility.ashtakavargaTrends ||
    visibleVisualChartCount > 0 ||
    visibleCoreCardCount > 0;

  return (
    <div id="kundali-dashboard-hub" className="space-y-6 scroll-mt-24">
      {/* 1. KUNDALI QUICK-VIEW WIDGET & SINGLE CENTRALIZED BIRTH PROFILE EDITOR */}
      <section
        aria-label="कुंडली त्वरित सारांश एवं केंद्रीय जन्म प्रोफ़ाइल"
        className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg"
      >
        {/* Top Quick-View Bar */}
        <div className="p-5 sm:px-7 sm:py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#645B50]">
              <span className="font-semibold text-[#B83B1D]">
                केंद्रीय जन्म प्रोफ़ाइल · एक बार दर्ज करें, सभी विभाग स्वतः अद्यतन
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#1C1814]">
                {profile.birthDateStr} · {profile.birthTimeStr}
              </span>
              <span aria-hidden="true">·</span>
              <span>{birthCity.nameHi}</span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="font-display text-2xl sm:text-3xl text-[#1C1814] leading-snug">
                {profile.name.trim() ? profile.name.trim() : 'मेरी जन्म कुंडली'}
              </h2>
              <span className="text-xs sm:text-sm text-[#645B50]">
                {kundali.lagnaRashiNameHi} लग्न ·{' '}
                <strong className="text-[#1C1814] font-medium">
                  {kundali.avakahada.janmaRashiHi} राशि
                </strong>{' '}
                · {kundali.avakahada.janmaNakshatraHi} (चरण {kundali.avakahada.janmaPada})
              </span>
            </div>
          </div>

          {/* Right Quick-View Dosha Status & Single Edit Button */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* At-a-glance Dosha Status Indicator */}
            <button
              type="button"
              onClick={() => onChangeSubView('yogas-doshas')}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] rounded-md text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              {doshaClear ? (
                <ShieldCheck
                  className="w-4 h-4 text-[#1B6B46] shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <AlertTriangle
                  className={`w-4 h-4 shrink-0 ${doshaStatusColor}`}
                  aria-hidden="true"
                />
              )}
              <span className="text-[#645B50]">दोष स्थिति:</span>
              <strong className={`font-semibold ${doshaStatusColor}`}>
                {doshaClear
                  ? 'दोष मुक्त · संतुलित'
                  : `${doshReport.presentCount} सक्रिय प्रभाव`}
              </strong>
            </button>

            <button
              type="button"
              onClick={() => setIsPatrikaModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap bg-[#FBF5F0] border-[#D9C5B2] hover:border-[#B83B1D] text-[#B83B1D]"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>जन्म पत्रिका (PDF)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (onOpenAstrologySettings) {
                  onOpenAstrologySettings();
                } else {
                  const next = !isSettingsOpen;
                  setIsSettingsOpen(next);
                  if (next) setIsProfileEditorOpen(false);
                }
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap bg-[#FAF8F4] border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814]"
            >
              <Settings2
                className="w-3.5 h-3.5 shrink-0 text-[#B83B1D]"
                aria-hidden="true"
              />
              <span>सेटिंग्स में बदलें</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !isProfileEditorOpen;
                setIsProfileEditorOpen(next);
                if (next) setIsSettingsOpen(false);
              }}
              aria-expanded={isProfileEditorOpen}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {isProfileEditorOpen ? 'विवरण संपादन बंद करें' : 'जन्म विवरण बदलें'}
              </span>
            </button>
          </div>
        </div>

        {/* Multi-Profile Family Vault Switcher Strip */}
        <div className="px-5 sm:px-7 py-3 bg-[#FAF8F4] border-t border-[#E4DDD1] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#645B50] mr-1 whitespace-nowrap">
              <Users className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span>परिवार कुंडली:</span>
            </span>

            {savedProfiles.map((member) => {
              const isSelected = member.id === activeProfileId;
              return (
                <div key={member.id} className="inline-flex items-center">
                  <button
                    type="button"
                    onClick={() => selectFamilyProfile(member.id)}
                    aria-pressed={isSelected}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      savedProfiles.length > 1 ? 'rounded-l-md' : 'rounded-md'
                    } ${
                      isSelected
                        ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4] dark:bg-[#F4EFE6] dark:border-[#F4EFE6] dark:text-[#14110E]'
                        : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D]'
                    }`}
                  >
                    <span className="max-w-[110px] truncate">{member.name}</span>
                    <span
                      className={`text-[11px] ${
                        isSelected
                          ? 'text-[#FAF8F4]/75 dark:text-[#14110E]/75'
                          : 'text-[#645B50]'
                      }`}
                    >
                      · {member.relationHi}
                    </span>
                  </button>
                  {savedProfiles.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deleteFamilyProfile(member.id)}
                      title={`${member.name} को सूची से हटाएँ`}
                      aria-label={`${member.name} को सूची से हटाएँ`}
                      className="inline-flex items-center justify-center px-1.5 py-1.5 min-h-[32px] text-xs bg-[#FFFFFF] border border-l-0 border-[#E4DDD1] text-[#645B50] hover:text-[#9F2B2B] hover:border-[#9F2B2B] rounded-r-md transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !isAddMemberOpen;
              setIsAddMemberOpen(next);
              if (next) {
                setIsProfileEditorOpen(false);
                setIsSettingsOpen(false);
              }
            }}
            aria-expanded={isAddMemberOpen}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#B83B1D] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isAddMemberOpen ? (
              <>
                <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>बंद करें</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>परिवार सदस्य जोड़ें</span>
              </>
            )}
          </button>
        </div>

        {/* Inline Add Family Member Form */}
        {isAddMemberOpen && (
          <form
            onSubmit={handleAddFamilyMember}
            className="px-5 sm:px-7 py-5 bg-[#F3EFE7] border-t border-[#E4DDD1] space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#1C1814]">
                नए परिवार सदस्य की कुंडली जोड़ें (१-टैप में राशिफल, दशा, गोचर व मिलान स्विच करें)
              </p>
              <span className="text-[11px] text-[#645B50]">
                ब्राउज़र में सुरक्षित सहेजा जाएगा
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
              <div>
                <label
                  htmlFor="new-family-name"
                  className="block text-xs font-medium text-[#645B50] mb-1"
                >
                  नाम *
                </label>
                <input
                  id="new-family-name"
                  type="text"
                  required
                  maxLength={50}
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  placeholder="जैसे: प्रिया शर्मा"
                  className="w-full px-3 py-2 min-h-[38px] text-xs bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="new-family-relation"
                  className="block text-xs font-medium text-[#645B50] mb-1"
                >
                  संबंध
                </label>
                <select
                  id="new-family-relation"
                  value={newMemberRelation}
                  onChange={(e) =>
                    setNewMemberRelation(e.target.value as FamilyRelationHi)
                  }
                  className="w-full px-2.5 py-2 min-h-[38px] text-xs bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] outline-none cursor-pointer"
                >
                  {FAMILY_RELATIONS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="new-family-date"
                  className="block text-xs font-medium text-[#645B50] mb-1"
                >
                  जन्म तिथि
                </label>
                <input
                  id="new-family-date"
                  type="date"
                  min="1920-01-01"
                  max="2035-12-31"
                  required
                  value={newMemberDate}
                  onChange={(e) => setNewMemberDate(e.target.value)}
                  className="w-full px-2.5 py-2 min-h-[38px] text-xs font-mono tabular-nums bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="new-family-time"
                  className="block text-xs font-medium text-[#645B50] mb-1"
                >
                  जन्म समय
                </label>
                <input
                  id="new-family-time"
                  type="time"
                  required
                  value={newMemberTime}
                  onChange={(e) => setNewMemberTime(e.target.value)}
                  className="w-full px-2.5 py-2 min-h-[38px] text-xs font-mono tabular-nums bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="new-family-city"
                  className="block text-xs font-medium text-[#645B50] mb-1"
                >
                  जन्म स्थान (भारत/विश्व)
                </label>
                <input
                  type="text"
                  value={newMemberCityQuery}
                  onChange={(e) => setNewMemberCityQuery(e.target.value)}
                  placeholder="शहर खोजें (Jaipur, London)..."
                  className="w-full mb-1 px-2.5 py-1 text-[11px] bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded text-[#1C1814] outline-none"
                />
                <select
                  id="new-family-city"
                  value={newMemberCityId}
                  onChange={(e) => setNewMemberCityId(e.target.value)}
                  className="w-full px-2.5 py-1.5 min-h-[34px] text-xs bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] outline-none cursor-pointer"
                >
                  {filteredNewMemberCities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameHi} ({c.stateHi})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <input
                  type="text"
                  maxLength={30}
                  value={newMemberGotra}
                  onChange={(e) => setNewMemberGotra(e.target.value)}
                  placeholder="गोत्र (वैकल्पिक)"
                  aria-label="गोत्र (वैकल्पिक)"
                  className="w-full px-2.5 py-1.5 text-[11px] bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded text-[#1C1814] outline-none"
                />
                <button
                  type="submit"
                  className="w-full px-3.5 py-2 min-h-[36px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  सदस्य सहेजें
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Dashboard Widget Visibility Settings Panel */}
        {isSettingsOpen && (
          <DashboardSettingsPanel
            visibility={widgetVisibility}
            onToggleWidget={handleToggleWidget}
            onApplyPreset={handleApplyPreset}
            onClose={() => setIsSettingsOpen(false)}
          />
        )}

        {/* Single Centralized Birth Profile Editor (Updates ALL modules at once!) */}
        {isProfileEditorOpen && (
          <div className="px-5 sm:px-7 py-5 bg-[#FAF8F4] border-t border-[#E4DDD1]">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end">
              <div>
                <label
                  htmlFor="central-profile-name"
                  className="flex items-center gap-1.5 text-xs font-medium text-[#645B50] mb-1.5"
                >
                  <User className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                  <span>नाम (वैकल्पिक)</span>
                </label>
                <input
                  id="central-profile-name"
                  type="text"
                  value={profile.name}
                  onChange={(e) => updateProfile({ name: e.target.value })}
                  placeholder="जैसे: आरव शर्मा"
                  maxLength={50}
                  className="w-full px-3 py-2 min-h-[40px] text-sm bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="central-profile-date"
                  className="flex items-center gap-1.5 text-xs font-medium text-[#645B50] mb-1.5"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                  <span>जन्म तिथि</span>
                </label>
                <input
                  id="central-profile-date"
                  type="date"
                  min="1920-01-01"
                  max="2035-12-31"
                  value={profile.birthDateStr}
                  onChange={(e) => {
                    if (e.target.value) {
                      updateProfile({ birthDateStr: e.target.value });
                    }
                  }}
                  className="w-full px-3 py-2 min-h-[40px] text-sm font-mono tabular-nums bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="central-profile-time"
                  className="flex items-center gap-1.5 text-xs font-medium text-[#645B50] mb-1.5"
                >
                  <Clock className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                  <span>जन्म समय</span>
                </label>
                <input
                  id="central-profile-time"
                  type="time"
                  value={profile.birthTimeStr}
                  onChange={(e) => {
                    if (e.target.value) {
                      updateProfile({ birthTimeStr: e.target.value });
                    }
                  }}
                  className="w-full px-3 py-2 min-h-[40px] text-sm font-mono tabular-nums bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="central-profile-city"
                  className="flex items-center gap-1.5 text-xs font-medium text-[#645B50] mb-1.5"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                  <span>जन्म स्थान ({INDIAN_CITIES.length} शहर)</span>
                </label>
                <div className="relative mb-1.5">
                  <Search
                    className="w-3 h-3 text-[#645B50] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={editorCityQuery}
                    onChange={(e) => setEditorCityQuery(e.target.value)}
                    placeholder="शहर फ़िल्टर करें (Surat, London)..."
                    aria-label="जन्म स्थान खोजें"
                    className="w-full pl-7 pr-2.5 py-1 text-xs bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded text-[#1C1814] outline-none"
                  />
                </div>
                <select
                  id="central-profile-city"
                  value={profile.cityId}
                  onChange={(e) => updateProfile({ cityId: e.target.value })}
                  className="w-full px-3 py-2 min-h-[38px] text-sm bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-[#1C1814] outline-none cursor-pointer"
                >
                  {filteredEditorCities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameHi} ({c.stateHi})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <input
                  type="text"
                  value={profile.gotra || ''}
                  onChange={(e) => updateProfile({ gotra: e.target.value })}
                  placeholder="गोत्र (संकल्प हेतु, वैकल्पिक)"
                  maxLength={35}
                  aria-label="गोत्र (वैकल्पिक)"
                  className="w-full px-3 py-1.5 text-xs bg-[#FFFFFF] border border-[#E4DDD1] focus:border-[#B83B1D] rounded text-[#1C1814] outline-none"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsProfileEditorOpen(false)}
                    className="flex-1 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#1C1814] hover:bg-[#332C25] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    सहेजें व बंद करें
                  </button>
                  <button
                    type="button"
                    onClick={resetProfile}
                    title="डिफ़ॉल्ट जन्म विवरण पर वापस जाएँ"
                    className="p-2 min-h-[38px] min-w-[38px] inline-flex items-center justify-center bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#645B50] hover:text-[#1C1814] rounded-md transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
            <p className="mt-2.5 text-[11px] text-[#645B50]">
              यह जन्म विवरण स्वतः जन्म कुंडली, राशि चक्र, आकाश मानचित्र, अष्टकवर्ग, योग-दोष, उपाय, गोचर, विंशोत्तरी दशा, गुण मिलान, पूजा संकल्प तथा दैनिक राशिफल में लागू हो जाता है।
            </p>
          </div>
        )}

        {/* Quick-View 4-Column Identity Strip (Toggleable via Settings) */}
        {widgetVisibility.quickIdentityStrip && (
          <div className="px-5 sm:px-7 py-3.5 bg-[#F3EFE7] border-t border-[#E4DDD1] grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-[#645B50]">लग्न एवं लग्नेश</span>
              <p className="mt-0.5 font-semibold text-[#1C1814]">
                {kundali.lagnaRashiNameHi} ({kundali.avakahada.lagnaLordHi}) ·{' '}
                <span className="font-mono font-normal tabular-nums text-[#645B50]">
                  {kundali.avakahada.lagnaDegreeFormatted}
                </span>
              </p>
            </div>

            <div>
              <span className="text-[#645B50]">चन्द्र राशि व नक्षत्र</span>
              <p className="mt-0.5 font-semibold text-[#1C1814]">
                {kundali.avakahada.janmaRashiHi} · {kundali.avakahada.janmaNakshatraHi} (पाद {kundali.avakahada.janmaPada})
              </p>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[#645B50]">सक्रिय विंशोत्तरी दशा</span>
                <DashaAlignmentTooltipButton
                  onOpenDashaView={() => onChangeSubView('gochar-dasha')}
                />
              </div>
              <p className="mt-0.5 font-semibold text-[#B83B1D]">
                {dasha.activeMahadasha.planet.nameHi} – {dasha.activeAntardasha.planet.nameHi}{' '}
                <span className="font-mono font-normal tabular-nums text-[#645B50]">
                  ({dasha.mahaElapsed.elapsedPctExact.toFixed(0)}%)
                </span>
              </p>
            </div>

            <div>
              <span className="text-[#645B50]">नामाक्षर · गण · नाड़ी</span>
              <p className="mt-0.5 font-semibold text-[#1C1814]">
                <span className="text-[#B83B1D]">{kundali.avakahada.nameSyllableHi}</span> ·{' '}
                {kundali.avakahada.ganaHi} · {kundali.avakahada.nadiHi}
              </p>
            </div>
          </div>
        )}

        {/* Clean 5-Section Kundali Workspace Sub-Navigation */}
        <div
          role="tablist"
          aria-label="कुंडली कार्यक्षेत्र अनुभाग"
          className="px-4 sm:px-6 py-2.5 bg-[#FFFFFF] border-t border-[#E4DDD1] rounded-b-lg flex items-center gap-1.5 overflow-x-auto"
        >
          {SUB_NAV_ITEMS.map((item) => {
            const active = activeSubView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeSubView(item.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1C1814] text-[#FAF8F4]'
                    : 'text-[#645B50] hover:bg-[#F3EFE7] hover:text-[#1C1814]'
                }`}
              >
                {item.icon}
                <span>{item.labelHi}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. PERSONAL KUNDALI DASHBOARD SUMMARY GRID (Shown on 'overview' tab, customizable via Settings) */}
      {activeSubView === 'overview' && (
        <div className="space-y-6">
          {!hasAnyOverviewWidget ? (
            <div className="p-8 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg text-center space-y-3">
              <p className="font-display text-xl text-[#1C1814]">
                सभी डैशबोर्ड विजेट छिपे हुए हैं
              </p>
              <p className="text-xs sm:text-sm text-[#645B50]">
                डैशबोर्ड सेटिंग्स खोलकर वे विवरण या ग्राफ़ चुनें जिन्हें आप यहाँ देखना चाहते हैं।
              </p>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>डैशबोर्ड सेटिंग्स खोलें</span>
              </button>
            </div>
          ) : (
            <>
              {/* Dedicated Ashtakavarga Recommendation Card (Lowest-Bindu House Energy Balance & One Simple Hindi Advice) */}
              {widgetVisibility.ashtakavargaRecommendation && (
                <AshtakavargaRecommendation
                  variant="standalone"
                  onOpenFullAshtakavarga={() =>
                    onChangeSubView('charts', 'ashtakavarga')
                  }
                />
              )}

              {/* Primary Spotlight Pair: Dasha-Planetary Alignment & Personal Ashtakavarga Summary */}
              {visibleOverviewSpotlightCount > 0 && (
                <section
                  aria-label="दशा समन्वय एवं अष्टकवर्ग शक्ति केंद्र"
                  className={`grid grid-cols-1 gap-5 ${
                    visibleOverviewSpotlightCount === 2 ? 'xl:grid-cols-2' : ''
                  }`}
                >
                  {widgetVisibility.dashaAlignment && (
                    <DashaPlanetaryAlignmentCard
                      onOpenDashaView={() => onChangeSubView('gochar-dasha')}
                      onOpenKundaliCharts={() => onChangeSubView('charts', 'main')}
                    />
                  )}

                  {widgetVisibility.ashtakavargaSummary && (
                    <PersonalAshtakavargaSummaryWidget
                      onOpenFullAshtakavarga={() =>
                        onChangeSubView('charts', 'ashtakavarga')
                      }
                    />
                  )}
                </section>
              )}

              {/* Visual Charts Row: 12-House Ashtakavarga Bar Graph & Elemental Balance Donut Chart */}
              {visibleVisualChartCount > 0 && (
                <section
                  aria-label="कुंडली दृश्य ग्राफ़ एवं तत्व संतुलन"
                  className={`grid grid-cols-1 gap-5 ${
                    visibleVisualChartCount === 2 ? 'xl:grid-cols-2' : ''
                  }`}
                >
                  {widgetVisibility.houseStrengthChart && (
                    <AshtakavargaPerformanceScorecard
                      onOpenFullAshtakavarga={() =>
                        onChangeSubView('charts', 'ashtakavarga')
                      }
                    />
                  )}

                  {widgetVisibility.elementalBalanceChart && (
                    <ElementalBalanceDonutWidget />
                  )}
                </section>
              )}

              {/* 12-House Ashtakavarga Performance Analysis Radar Chart (User vs Ideal 28 Toggle) */}
              {widgetVisibility.ashtakavargaRadar && (
                <AshtakavargaPerformanceAnalysis
                  variant="dashboard"
                  onOpenFullAshtakavarga={() =>
                    onChangeSubView('charts', 'ashtakavarga')
                  }
                />
              )}

              {/* 12-House Ashtakavarga Strength Trends Line Chart (Full-Width Trajectory) */}
              {widgetVisibility.ashtakavargaTrends && (
                <AshtakavargaStrengthTrends
                  variant="dashboard"
                  onOpenFullAshtakavarga={() =>
                    onChangeSubView('charts', 'ashtakavarga')
                  }
                />
              )}

              {/* Comprehensive 12-House Ashtakavarga Detailed Report (Baseline 28 Comparison, Strengths & Weaknesses) */}
              {showDetailedReport && (
                <AshtakavargaDetailedReport variant="standalone" />
              )}

              {/* Lal Kitab, Eastern Astrology & 12-House Birth Chart Analysis (Good/Bad, Behaviour, Home Remedies) */}
              {showLalKitabSection && (
                <LalKitabAndBirthChartSection
                  onOpenSettings={onOpenAstrologySettings}
                />
              )}

              {/* Core Kundali Overview Modules */}
              {visibleCoreCardCount > 0 && (
                <section
                  aria-label="व्यक्तिगत कुंडली डैशबोर्ड सारांश"
                  className={`grid grid-cols-1 gap-5 ${
                    visibleCoreCardCount > 1 ? 'md:grid-cols-2' : ''
                  }`}
                >
                  {/* Card 1: Rashi, Lagna & Nakshatra Summary */}
                  {widgetVisibility.avakahadaCard && (
                    <article className="p-5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg flex flex-col justify-between">
                      <div>
                        <p className="text-xs font-medium text-[#B83B1D]">
                          ०१. जन्म कुंडली एवं अवकहड़ा
                        </p>
                        <h3 className="mt-1 font-display text-xl text-[#1C1814]">
                          {kundali.avakahada.janmaRashiHi} राशि · {kundali.avakahada.janmaNakshatraHi} नक्षत्र
                        </h3>
                        <dl className="mt-3 space-y-1.5 text-xs text-[#645B50]">
                          <div className="flex justify-between gap-2">
                            <dt>जन्म लग्न / स्वामी</dt>
                            <dd className="font-medium text-[#1C1814]">
                              {kundali.lagnaRashiNameHi} ({kundali.avakahada.lagnaLordHi})
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt>तत्व एवं पाया</dt>
                            <dd className="font-medium text-[#1C1814]">
                              {kundali.avakahada.tattvaHi} · {kundali.avakahada.payaHi}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt>वर्ण एवं योनि</dt>
                            <dd className="font-medium text-[#1C1814]">
                              {kundali.avakahada.varnaHi} · {kundali.avakahada.yoniHi}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt>नवांश लग्न (D9) · शनि गोचर</dt>
                            <dd className="font-medium text-[#1C1814]">
                              {kundali.navamshaLagnaRashiNameHi} · {kundali.sadeSati.statusLabelHi}
                            </dd>
                          </div>
                        </dl>
                      </div>
                      <button
                        type="button"
                        onClick={() => onChangeSubView('charts', 'main')}
                        className="mt-4 pt-3 border-t border-[#E4DDD1] inline-flex items-center justify-between text-xs font-semibold text-[#B83B1D] hover:underline cursor-pointer"
                      >
                        <span>लग्न चक्र, राशि चक्र व आकाश मानचित्र खोलें</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </article>
                  )}

                  {/* Card 2: Major Kundali Yogas Summary */}
                  {widgetVisibility.yogasCard && (
                    <article className="p-5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg flex flex-col justify-between">
                      <div>
                        <p className="text-xs font-medium text-[#1B6B46]">
                          ०२. सक्रिय कुंडली योग
                        </p>
                        <h3 className="mt-1 font-display text-xl text-[#1C1814]">
                          {yogasReport.activeAuspicious.length} शुभ योग सक्रिय
                        </h3>
                        <p className="mt-1.5 text-xs text-[#645B50] leading-relaxed">
                          {yogasReport.overallSummaryHi}
                        </p>
                        {topActiveYogas.length > 0 && (
                          <ul className="mt-3 space-y-1 text-xs text-[#1C1814]">
                            {topActiveYogas.map((y) => (
                              <li key={y.id} className="flex items-center gap-1.5">
                                <CheckCircle2
                                  className="w-3.5 h-3.5 text-[#1B6B46] shrink-0"
                                  aria-hidden="true"
                                />
                                <span className="truncate font-medium">{y.nameHi}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onChangeSubView('yogas-doshas')}
                        className="mt-4 pt-3 border-t border-[#E4DDD1] inline-flex items-center justify-between text-xs font-semibold text-[#B83B1D] hover:underline cursor-pointer"
                      >
                        <span>सभी १२ कुंडली योगों का विवरण देखें</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </article>
                  )}

                  {/* Card 3: Dosha Status & Remedies Summary */}
                  {widgetVisibility.doshaCard && (
                    <article className="p-5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg flex flex-col justify-between">
                      <div>
                        <p className={`text-xs font-medium ${doshaStatusColor}`}>
                          ०३. दोष स्थिति एवं वैदिक उपाय
                        </p>
                        <h3 className={`mt-1 font-display text-xl ${doshaStatusColor}`}>
                          {doshReport.overallStatusHi}
                        </h3>
                        <p className="mt-1.5 text-xs text-[#645B50] leading-relaxed">
                          {doshReport.overallSummaryHi}
                        </p>
                        <div className="mt-3 pt-2.5 border-t border-[#E4DDD1] flex items-center justify-between text-xs font-mono tabular-nums text-[#645B50]">
                          <span>पाए गए: {doshReport.presentCount}</span>
                          <span>दोष मुक्त: {doshReport.clearCount}</span>
                          <span>मंगल: {kundali.manglik.present ? 'मांगलिक' : 'मुक्त'}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onChangeSubView('yogas-doshas')}
                        className="mt-4 pt-3 border-t border-[#E4DDD1] inline-flex items-center justify-between text-xs font-semibold text-[#B83B1D] hover:underline cursor-pointer"
                      >
                        <span>दोष परीक्षण व सरल उपाय सूची देखें</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </article>
                  )}

                  {/* Card 4: Compatibility & Guna Milan Quick Launch */}
                  {widgetVisibility.compatibilityCard && (
                    <article className="p-5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg flex flex-col justify-between">
                      <div>
                        <p className="text-xs font-medium text-[#B83B1D]">
                          ०४. वैवाहिक व साझेदारी मिलान
                        </p>
                        <h3 className="mt-1 font-display text-xl text-[#1C1814]">
                          ३६-गुण अष्टकूट एवं पंचांग अनुकूलता
                        </h3>
                        <p className="mt-1.5 text-xs text-[#645B50] leading-relaxed">
                          आपका जन्म विवरण पहले व्यक्ति के रूप में स्वतः जुड़ा रहेगा — बस दूसरे व्यक्ति का विवरण दर्ज कर तुरंत ३६ गुणों का मिलान और आज के संयुक्त शुभ कार्य देखें।
                        </p>
                        <div className="mt-3 flex items-center gap-1.5 text-xs text-[#1C1814]">
                          <Compass className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
                          <span>स्वतः सिंक: {profile.name.trim() || 'आपका विवरण'} ({kundali.avakahada.janmaRashiHi})</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onChangeSubView('compatibility')}
                        className="mt-4 pt-3 border-t border-[#E4DDD1] inline-flex items-center justify-between text-xs font-semibold text-[#B83B1D] hover:underline cursor-pointer"
                      >
                        <span>अष्टकूट गुण मिलान प्रारंभ करें</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </article>
                  )}
                </section>
              )}

              {/* Master Scriptural Synthesis for the Entire Janm Kundali Overview */}
              <VedicSectionDeepAnalysis
                sectionId="overview"
                variant="standalone"
              />
            </>
          )}
        </div>
      )}

      <JanamPatrikaExportModal
        isOpen={isPatrikaModalOpen}
        onClose={() => setIsPatrikaModalOpen(false)}
        kundali={kundali}
        gotra={profile.gotra}
        doshReport={doshReport}
        yogasReport={yogasReport}
        dasha={dasha}
        ashtakavarga={ashtakavargaReport}
      />
    </div>
  );
};
