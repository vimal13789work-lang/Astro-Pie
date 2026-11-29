import React from 'react';
import {
  BookOpen,
  Compass,
  Flame,
  Home,
  Search,
  Settings,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { WorkspaceTabId } from './VedicGlossaryModal';
import { useAppSettings } from '../context/AppSettingsContext';

interface TopBarProps {
  activeTab: WorkspaceTabId;
  onNavigate: (tab: WorkspaceTabId, sectionId?: string) => void;
  onOpenQuickJump: () => void;
}

const WORKSPACE_NAV_ITEMS: {
  id: Exclude<WorkspaceTabId, 'settings'>;
  labelHi: string;
}[] = [
  { id: 'home', labelHi: 'Homepage' },
  { id: 'panchang', labelHi: 'पंचांग' },
  { id: 'kundali', labelHi: 'जन्म कुंडली' },
  { id: 'pooja', labelHi: 'पूजा-पाठ' },
  { id: 'jyotish', labelHi: 'Jyotish Gyan' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onNavigate,
  onOpenQuickJump,
}) => {
  const { isOffline, setMode, onOpenSettings } = useAppSettings();
  const isSettingsActive = activeTab === 'settings';

  const getTabIcon = (id: Exclude<WorkspaceTabId, 'settings'>) => {
    if (id === 'home') return <Home className="w-4 h-4 shrink-0" aria-hidden="true" />;
    if (id === 'panchang') return <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />;
    if (id === 'kundali') return <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />;
    if (id === 'pooja') return <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />;
    return <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />;
  };

  return (
    <header
      id="workspace-tabs"
      className="sticky top-0 z-40 bg-[#FAF8F4]/95 backdrop-blur-sm border-b border-[#E4DDD1]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5">
        <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-1.5 flex items-center justify-between gap-2">
          {/* Single Compact 5-Tab Navigation Bar */}
          <nav
            role="tablist"
            aria-label="सूर्य पंचांग मुख्य विभाग"
            className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0"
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
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#1C1814] text-[#FAF8F4]'
                      : 'text-[#645B50] hover:bg-[#FAF8F4] hover:text-[#1C1814]'
                  }`}
                >
                  {getTabIcon(item.id)}
                  <span>{item.labelHi}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Utility Controls: Search Icon, Offline Button, Settings Gear Icon */}
          <div className="flex items-center gap-1.5 pl-2 border-l border-[#E4DDD1] shrink-0">
            <button
              type="button"
              onClick={onOpenQuickJump}
              title="त्वरित खोज — किसी भी विभाग पर तुरंत जाएँ"
              aria-label="त्वरित खोज खोलें"
              className="inline-flex items-center justify-center w-[38px] h-[38px] rounded-md bg-[#FAF8F4] border border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D] hover:text-[#B83B1D] transition-colors shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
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
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[38px] text-xs font-medium text-[#1C1814] bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isOffline ? (
                <WifiOff className="w-3.5 h-3.5 text-[#1B6B46] shrink-0" aria-hidden="true" />
              ) : (
                <Wifi className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {isOffline ? 'ऑफ़लाइन' : 'ऑनलाइन'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              title="सेटिंग्स खोलें (होमपेज, तिथि-समय-स्थान, ऑफ़लाइन व सूचनाएँ)"
              aria-label="ऐप सेटिंग्स खोलें"
              aria-pressed={isSettingsActive}
              className={`inline-flex items-center justify-center w-[38px] h-[38px] rounded-md border transition-colors shrink-0 cursor-pointer ${
                isSettingsActive
                  ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                  : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D] hover:text-[#B83B1D]'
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
