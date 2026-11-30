import React from 'react';
import {
  BookOpen,
  Compass,
  Flame,
  Home,
  MapPin,
  Moon,
  Search,
  Settings,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { WorkspaceTabId } from './VedicGlossaryModal';
import { useAppSettings } from '../context/AppSettingsContext';
import { PWAInstallButton } from './PWAInstallPrompt';

export type LiveContextTone = 'shubh' | 'ashubh' | 'neutral';

interface TopBarProps {
  activeTab: WorkspaceTabId;
  onNavigate: (tab: WorkspaceTabId, sectionId?: string) => void;
  onOpenQuickJump: () => void;
  cityNameHi: string;
  dateShortHi: string;
  liveStatusLabelHi: string;
  liveStatusTone: LiveContextTone;
  onOpenDateCity: () => void;
}

const WORKSPACE_NAV_ITEMS: {
  id: Exclude<WorkspaceTabId, 'settings'>;
  labelHi: string;
}[] = [
  { id: 'home', labelHi: 'होम' },
  { id: 'panchang', labelHi: 'पंचांग' },
  { id: 'kundali', labelHi: 'कुंडली' },
  { id: 'pooja', labelHi: 'पूजा-पाठ' },
  { id: 'jyotish', labelHi: 'ज्योतिष ज्ञान' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onNavigate,
  onOpenQuickJump,
  cityNameHi,
  dateShortHi,
  liveStatusLabelHi,
  liveStatusTone,
  onOpenDateCity,
}) => {
  const { isOffline, setMode, onOpenSettings, isDarkMode, toggleThemeMode } =
    useAppSettings();
  const isSettingsActive = activeTab === 'settings';

  const getTabIcon = (id: Exclude<WorkspaceTabId, 'settings'>) => {
    if (id === 'home')
      return <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    if (id === 'panchang')
      return <Sun className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    if (id === 'kundali')
      return <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    if (id === 'pooja')
      return <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    return <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  };

  const liveStatusColorClass =
    liveStatusTone === 'shubh'
      ? 'text-[#1B6B46] dark:text-[#45C486]'
      : liveStatusTone === 'ashubh'
      ? 'text-[#9F2B2B] dark:text-[#F07373]'
      : 'text-[#9A6314] dark:text-[#E4A84B]';

  const liveStatusDotClass =
    liveStatusTone === 'shubh'
      ? 'bg-[#1B6B46] dark:bg-[#45C486]'
      : liveStatusTone === 'ashubh'
      ? 'bg-[#C92A2A] dark:bg-[#F07373]'
      : 'bg-[#C2811E] dark:bg-[#E4A84B]';

  return (
    <header
      id="workspace-tabs"
      className="sticky top-0 z-40 bg-[#FAF8F4]/95 dark:bg-[#14110E]/95 backdrop-blur-sm border-b border-[#E4DDD1] dark:border-[#362E26]"
    >
      <div className="max-w-[1200px] mx-auto px-3 sm:px-6 lg:px-8 py-2">
        <div className="bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] rounded-lg px-2 py-1.5 flex items-center justify-between gap-2">
          {/* Zone 1: सूर्य पंचांग Emblem & Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-2 pl-1 pr-2.5 py-1 border-r border-[#E4DDD1] dark:border-[#362E26] text-left cursor-pointer shrink-0 whitespace-nowrap group"
            title="सूर्य पंचांग — होमपेज"
          >
            <img
              src="/surya-icon.svg"
              alt=""
              width={26}
              height={26}
              className="w-6 h-6 sm:w-[26px] sm:h-[26px] rounded-[5px] shrink-0"
            />
            <span className="font-display text-sm sm:text-base font-semibold text-[#1C1814] dark:text-[#F4EFE6] group-hover:text-[#B83B1D] dark:group-hover:text-[#E2623D] transition-colors">
              सूर्य पंचांग
            </span>
          </button>

          {/* Zone 2: Unified Single-Line Pure-Hindi Navigation Tabs (Desktop/Tablet) */}
          <nav
            role="tablist"
            aria-label="सूर्य पंचांग मुख्य विभाग"
            className="hidden md:flex flex-1 items-center justify-center gap-1 overflow-x-auto no-scrollbar min-w-0"
          >
            {WORKSPACE_NAV_ITEMS.map((item) => {
              const isSelected = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onNavigate(item.id)}
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 lg:px-3 py-2 min-h-[36px] rounded-md text-xs lg:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#1C1814] text-[#FAF8F4] dark:bg-[#F4EFE6] dark:text-[#14110E]'
                      : 'text-[#645B50] dark:text-[#B8ADA0] hover:bg-[#FAF8F4] dark:hover:bg-[#26201A] hover:text-[#1C1814] dark:hover:text-[#F4EFE6]'
                  }`}
                >
                  {getTabIcon(item.id)}
                  <span>{item.labelHi}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Clickable Live Context Pill (City · Date · Muhurat/Rahu Kaal) + Utilities */}
          <div className="flex items-center gap-1.5 pl-1.5 sm:pl-2 md:border-l border-[#E4DDD1] dark:border-[#362E26] shrink-0 min-w-0">
            <button
              type="button"
              onClick={onOpenDateCity}
              title={`स्थान व तिथि बदलें · ${cityNameHi} · ${dateShortHi} · ${liveStatusLabelHi}`}
              aria-label={`स्थान ${cityNameHi}, दिनांक ${dateShortHi}, वर्तमान स्थिति ${liveStatusLabelHi} — बदलने के लिए क्लिक करें`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] max-w-[195px] sm:max-w-[275px] text-xs font-medium bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] dark:hover:border-[#E2623D] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink min-w-0"
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${liveStatusDotClass}`}
                aria-hidden="true"
              />
              <MapPin
                className="w-3 h-3 text-[#B83B1D] dark:text-[#E2623D] shrink-0 hidden sm:inline"
                aria-hidden="true"
              />
              <span className="text-[#1C1814] dark:text-[#F4EFE6] truncate">
                {cityNameHi}
              </span>
              <span
                className="text-[#645B50] dark:text-[#B8ADA0] hidden sm:inline"
                aria-hidden="true"
              >
                ·
              </span>
              <span className="text-[#645B50] dark:text-[#B8ADA0] font-mono tabular-nums hidden sm:inline shrink-0">
                {dateShortHi}
              </span>
              <span
                className="text-[#645B50] dark:text-[#B8ADA0]"
                aria-hidden="true"
              >
                ·
              </span>
              <span className={`font-semibold truncate ${liveStatusColorClass}`}>
                {liveStatusLabelHi}
              </span>
            </button>

            <PWAInstallButton variant="compact" />

            <button
              type="button"
              onClick={onOpenQuickJump}
              title="त्वरित खोज (Ctrl+K) — किसी भी विभाग पर तुरंत जाएँ"
              aria-label="त्वरित खोज खोलें"
              className="inline-flex items-center justify-center w-[36px] h-[36px] rounded-md bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] text-[#1C1814] dark:text-[#F4EFE6] hover:border-[#B83B1D] dark:hover:border-[#E2623D] hover:text-[#B83B1D] dark:hover:text-[#E2623D] transition-colors shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={toggleThemeMode}
              title={
                isDarkMode
                  ? 'दिवस (लाइट) थीम चालू करें'
                  : 'संध्या / रात्रि (डार्क) थीम चालू करें'
              }
              aria-label={
                isDarkMode
                  ? 'दिवस (लाइट) मोड में बदलें'
                  : 'संध्या / रात्रि (डार्क) मोड में बदलें'
              }
              aria-pressed={isDarkMode}
              className="inline-flex items-center justify-center w-[36px] h-[36px] rounded-md bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] text-[#1C1814] dark:text-[#F4EFE6] hover:border-[#B83B1D] dark:hover:border-[#E2623D] hover:text-[#B83B1D] dark:hover:text-[#E2623D] transition-colors shrink-0 cursor-pointer"
            >
              {isDarkMode ? (
                <Sun
                  className="w-4 h-4 text-[#E4B152] shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <Moon
                  className="w-4 h-4 text-[#645B50] shrink-0"
                  aria-hidden="true"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMode(isOffline ? 'online' : 'offline')}
              title={
                isOffline
                  ? 'ऑफ़लाइन मोड सक्रिय — ऑनलाइन करने के लिए क्लिक करें'
                  : 'ऑनलाइन मोड सक्रिय — ऑफ़लाइन करने के लिए क्लिक करें'
              }
              aria-label={
                isOffline
                  ? 'ऑफ़लाइन मोड (बदलने के लिए क्लिक करें)'
                  : 'ऑनलाइन मोड (बदलने के लिए क्लिक करें)'
              }
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] text-xs font-medium text-[#1C1814] dark:text-[#F4EFE6] bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] dark:hover:border-[#E2623D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isOffline ? (
                <WifiOff
                  className="w-3.5 h-3.5 text-[#1B6B46] dark:text-[#45C486] shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <Wifi
                  className="w-3.5 h-3.5 text-[#B83B1D] dark:text-[#E2623D] shrink-0"
                  aria-hidden="true"
                />
              )}
              <span className="hidden xl:inline">
                {isOffline ? 'ऑफ़लाइन' : 'ऑनलाइन'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              title="सेटिंग्स खोलें (होमपेज, तिथि-समय-स्थान, ऑफ़लाइन/PWA व सूचनाएँ)"
              aria-label="ऐप सेटिंग्स खोलें"
              aria-pressed={isSettingsActive}
              className={`inline-flex items-center justify-center w-[36px] h-[36px] rounded-md border transition-colors shrink-0 cursor-pointer ${
                isSettingsActive
                  ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4] dark:bg-[#F4EFE6] dark:border-[#F4EFE6] dark:text-[#14110E]'
                  : 'bg-[#FAF8F4] dark:bg-[#26201A] border-[#E4DDD1] dark:border-[#362E26] text-[#1C1814] dark:text-[#F4EFE6] hover:border-[#B83B1D] dark:hover:border-[#E2623D] hover:text-[#B83B1D] dark:hover:text-[#E2623D]'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
