import React, { useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellOff,
  CalendarPlus,
  Check,
  Clock,
  Compass,
  Download,
  Orbit,
  Send,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import { PanchangData, formatTimeShortHi } from '../lib/vedicPanchang';
import {
  BrowserPermissionState,
  MorningScheduleMode,
  NotificationPreferences,
  PanchangNotificationPayload,
  buildDashaTransitionAlertPayload,
  buildGocharTransitionAlertPayload,
  buildMorningSummaryPayload,
  getMorningTriggerMinutes,
} from '../lib/notifications';
import {
  AstroAlertScanResult,
  AstroAlertTone,
  AstroLeadDays,
  AstroTransitionAlert,
} from '../lib/astroAlerts';
import {
  buildAstroAlertsIcsContent,
  downloadIcsFile,
} from '../lib/icsExporter';
import { useUserProfile } from '../context/UserProfileContext';

interface NotificationSectionProps {
  panchang: PanchangData;
  prefs: NotificationPreferences;
  permissionState: BrowserPermissionState;
  swReady: boolean;
  lastFeedbackHi: string | null;
  recentLogs: PanchangNotificationPayload[];
  astroAlerts: AstroAlertScanResult;
  onToggleEnable: () => Promise<void>;
  onUpdatePrefs: (patch: Partial<NotificationPreferences>) => void;
  onSendTestMorning: () => Promise<void>;
  onSendTestAbhijit: () => Promise<void>;
  onSendTestGochar: () => Promise<void>;
  onSendTestDasha: () => Promise<void>;
  onOpenKundaliProfile: () => void;
  onOpenGocharDashaView: (sectionId: 'gochar-timeline' | 'vimshottari-dasha') => void;
}

const LEAD_DAY_OPTIONS: { value: AstroLeadDays; labelHi: string }[] = [
  { value: 1, labelHi: '1 दिन पूर्व' },
  { value: 3, labelHi: '3 दिन पूर्व' },
  { value: 7, labelHi: '7 दिन पूर्व' },
  { value: 15, labelHi: '15 दिन पूर्व' },
];

function getPermissionLabelHi(state: BrowserPermissionState): { text: string; colorClass: string } {
  switch (state) {
    case 'granted':
      return { text: 'अनुमति स्वीकृत', colorClass: 'text-[#1B6B46]' };
    case 'denied':
      return { text: 'ब्राउज़र द्वारा अवरुद्ध (ऐप के भीतर सूचना सक्रिय रहेगी)', colorClass: 'text-[#9F2B2B]' };
    case 'default':
      return { text: 'अनुमति प्रतीक्षारत', colorClass: 'text-[#9A6314]' };
    case 'unsupported':
      return { text: 'सीमित समर्थन (ऐप के भीतर सूचना उपलब्ध)', colorClass: 'text-[#645B50]' };
  }
}

function getAstroToneClass(tone: AstroAlertTone): string {
  if (tone === 'shubh') return 'text-[#1B6B46]';
  if (tone === 'sanyam') return 'text-[#9F2B2B]';
  return 'text-[#9A6314]';
}

export const NotificationSection: React.FC<NotificationSectionProps> = ({
  panchang,
  prefs,
  permissionState,
  swReady,
  lastFeedbackHi,
  recentLogs,
  astroAlerts,
  onToggleEnable,
  onUpdatePrefs,
  onSendTestMorning,
  onSendTestAbhijit,
  onSendTestGochar,
  onSendTestDasha,
  onOpenKundaliProfile,
  onOpenGocharDashaView,
}) => {
  const { profile, kundali, dasha } = useUserProfile();
  const [astroPreviewKind, setAstroPreviewKind] = useState<'gochar' | 'dasha'>('gochar');
  const [exportedAlertKey, setExportedAlertKey] = useState<string | null>(null);

  const handleExportAllAstroAlertsIcs = () => {
    if (astroAlerts.allUpcoming.length === 0) return;
    const ics = buildAstroAlertsIcsContent(
      astroAlerts.allUpcoming,
      profile.name.trim() || undefined
    );
    downloadIcsFile(ics, 'surya-panchang-gochar-dasha-transitions.ics');
    setExportedAlertKey('all');
    window.setTimeout(() => setExportedAlertKey(null), 2400);
  };

  const handleExportSingleAstroAlertIcs = (alert: AstroTransitionAlert) => {
    const ics = buildAstroAlertsIcsContent(
      [alert],
      profile.name.trim() || undefined
    );
    const safeSlug = alert.id.replace(/[^a-zA-Z0-9-_]/g, '-').slice(0, 40);
    downloadIcsFile(ics, `surya-panchang-${safeSlug}.ics`);
    setExportedAlertKey(alert.id);
    window.setTimeout(() => setExportedAlertKey(null), 2200);
  };

  const permInfo = getPermissionLabelHi(permissionState);
  const previewPayload = buildMorningSummaryPayload(panchang, prefs);
  const morningTriggerMin = getMorningTriggerMinutes(panchang, prefs);

  const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
  const rahu = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');
  const brahma = panchang.shubhMuhurats.find((w) => w.id === 'brahma');

  const morningModes: { id: MorningScheduleMode; labelHi: string; timeHint: string }[] = [
    {
      id: 'sunrise',
      labelHi: 'सूर्योदय के समय',
      timeHint: formatTimeShortHi(panchang.sunriseMinutes),
    },
    {
      id: 'brahma',
      labelHi: 'ब्रह्म मुहूर्त में',
      timeHint: formatTimeShortHi(brahma ? brahma.startMinutes : panchang.sunriseMinutes - 96),
    },
    {
      id: 'custom',
      labelHi: 'अपना समय चुनें',
      timeHint: prefs.customTime,
    },
  ];

  const profileLabelHi = profile.name.trim()
    ? `${profile.name.trim()} (${kundali.avakahada.janmaRashiHi} राशि)`
    : `${kundali.avakahada.janmaRashiHi} राशि · ${kundali.lagnaRashiNameHi} लग्न`;

  const activePreviewAlert: AstroTransitionAlert | null =
    astroPreviewKind === 'gochar'
      ? astroAlerts.nextGocharPreview ?? astroAlerts.nextDashaPreview
      : astroAlerts.nextDashaPreview ?? astroAlerts.nextGocharPreview;

  const astroPreviewPayload = activePreviewAlert
    ? activePreviewAlert.kind === 'gochar'
      ? buildGocharTransitionAlertPayload(activePreviewAlert, profileLabelHi)
      : buildDashaTransitionAlertPayload(activePreviewAlert, profileLabelHi)
    : null;

  const upcomingWatchlist = astroAlerts.allUpcoming.slice(0, 5);

  return (
    <section
      id="dainik-suchna"
      aria-labelledby="dainik-suchna-heading"
      className="scroll-mt-20 space-y-8"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#645B50]">
            14. दैनिक ब्राउज़र पुश एवं जन्म कुंडली गोचर–दशा सूचना प्रणाली
          </p>
          <h2
            id="dainik-suchna-heading"
            className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
          >
            दैनिक शुभ मुहूर्त, गोचर एवं दशा परिवर्तन सूचना
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#645B50]">
          <span>ब्राउज़र अनुमति:</span>
          <span className={`font-semibold ${permInfo.colorClass}`}>{permInfo.text}</span>
          {swReady && (
            <>
              <span aria-hidden="true">·</span>
              <span>सर्विस वर्कर तैयार</span>
            </>
          )}
        </div>
      </div>

      {/* Block 1: Daily Panchang & Muhurat Notifications — 2-Column Split (7 + 5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 Columns: Notification Configuration */}
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 flex flex-col justify-between space-y-6">
          {/* Activation Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
            <div>
              <h3 className="text-base font-semibold text-[#1C1814]">
                प्रातःकालीन पंचांग एवं मुहूर्त पुश सूचना
              </h3>
              <p className="text-xs text-[#645B50] mt-1 leading-relaxed max-w-lg">
                दिन की शुरुआत में ही अपने नगर ({panchang.city.nameHi}) के लिए आज की तिथि, नक्षत्र,
                सूर्योदय-सूर्यास्त, अभिजित मुहूर्त और राहुकाल की सटीक सूचना प्राप्त करें।
              </p>
            </div>

            <button
              type="button"
              onClick={onToggleEnable}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B83B1D] ${
                prefs.enabled
                  ? 'bg-[#1C1814] text-[#FAF8F4] hover:bg-[#332C26]'
                  : 'bg-[#B83B1D] text-[#FAF8F4] hover:bg-[#932D15]'
              }`}
            >
              {prefs.enabled ? (
                <>
                  <BellOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>सूचना बंद करें</span>
                </>
              ) : (
                <>
                  <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>सूचना चालू करें</span>
                </>
              )}
            </button>
          </div>

          {/* Morning Delivery Time Selector */}
          <div>
            <p className="text-sm font-semibold text-[#1C1814]">
              दैनिक प्रातः सारांश भेजने का समय
            </p>
            <p className="text-xs text-[#645B50] mt-0.5">
              चुनें कि दिन की शुरुआत में आपको पंचांग सारांश किस समय प्राप्त हो
            </p>

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {morningModes.map((mode) => {
                const isSelected = prefs.morningMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onUpdatePrefs({ morningMode: mode.id })}
                    className={`p-3.5 text-left rounded-md border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#F3EFE7] border-[#B83B1D] text-[#1C1814]'
                        : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50] hover:border-[#1C1814] hover:text-[#1C1814]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#1C1814]">{mode.labelHi}</p>
                    <p className="mt-1 text-xs font-mono tabular-nums text-[#645B50]">
                      {mode.id === 'custom' ? `समय: ${mode.timeHint}` : mode.timeHint}
                    </p>
                  </button>
                );
              })}
            </div>

            {prefs.morningMode === 'custom' && (
              <div className="mt-3 flex flex-wrap items-center gap-3 p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
                <label
                  htmlFor="custom-notify-time"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1814]"
                >
                  <Clock className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                  <span>दैनिक समय निर्धारित करें:</span>
                </label>
                <input
                  id="custom-notify-time"
                  type="time"
                  value={prefs.customTime}
                  onChange={(e) => onUpdatePrefs({ customTime: e.target.value })}
                  className="px-3 py-1.5 min-h-[38px] bg-[#FFFFFF] border border-[#E4DDD1] rounded-md font-mono text-sm text-[#1C1814] focus:outline-2 focus:outline-[#B83B1D]"
                />
                <span className="text-xs text-[#645B50] font-mono tabular-nums">
                  ({formatTimeShortHi(morningTriggerMin)})
                </span>
              </div>
            )}
          </div>

          {/* Alert Content Checkboxes */}
          <div className="pt-2 border-t border-[#E4DDD1]">
            <p className="text-sm font-semibold text-[#1C1814]">
              दैनिक सूचना में शामिल किए जाने वाले विवरण
            </p>

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-start gap-2.5 cursor-pointer p-2.5 rounded-md hover:bg-[#FAF8F4] transition-colors">
                <input
                  type="checkbox"
                  checked={prefs.includePanchangSummary}
                  onChange={(e) =>
                    onUpdatePrefs({ includePanchangSummary: e.target.checked })
                  }
                  className="mt-0.5 w-4 h-4 accent-[#B83B1D] cursor-pointer shrink-0"
                />
                <span>
                  <span className="block text-sm font-medium text-[#1C1814]">
                    दैनिक पंचांग सारांश
                  </span>
                  <span className="block text-xs text-[#645B50] mt-0.5">
                    तिथि, नक्षत्र, योग व सूर्योदय-सूर्यास्त
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer p-2.5 rounded-md hover:bg-[#FAF8F4] transition-colors">
                <input
                  type="checkbox"
                  checked={prefs.includeAbhijitAlert}
                  onChange={(e) =>
                    onUpdatePrefs({ includeAbhijitAlert: e.target.checked })
                  }
                  className="mt-0.5 w-4 h-4 accent-[#B83B1D] cursor-pointer shrink-0"
                />
                <span>
                  <span className="block text-sm font-medium text-[#1C1814]">
                    अभिजित मुहूर्त पूर्व-सूचना
                  </span>
                  <span className="block text-xs text-[#645B50] mt-0.5">
                    प्रारंभ होने से 10 मिनट पहले स्मरण
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer p-2.5 rounded-md hover:bg-[#FAF8F4] transition-colors">
                <input
                  type="checkbox"
                  checked={prefs.includeRahuKaalAlert}
                  onChange={(e) =>
                    onUpdatePrefs({ includeRahuKaalAlert: e.target.checked })
                  }
                  className="mt-0.5 w-4 h-4 accent-[#B83B1D] cursor-pointer shrink-0"
                />
                <span>
                  <span className="block text-sm font-medium text-[#1C1814]">
                    राहुकाल सावधानी सूचना
                  </span>
                  <span className="block text-xs text-[#645B50] mt-0.5">
                    वर्ज्य काल प्रारंभ से 10 मिनट पूर्व चेतावनी
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer p-2.5 rounded-md hover:bg-[#FAF8F4] transition-colors">
                <input
                  type="checkbox"
                  checked={prefs.includeFestivalAlert}
                  onChange={(e) =>
                    onUpdatePrefs({ includeFestivalAlert: e.target.checked })
                  }
                  className="mt-0.5 w-4 h-4 accent-[#B83B1D] cursor-pointer shrink-0"
                />
                <span>
                  <span className="block text-sm font-medium text-[#1C1814]">
                    विशेष व्रत व पर्व स्मरण
                  </span>
                  <span className="block text-xs text-[#645B50] mt-0.5">
                    एकादशी, पूर्णिमा, अमावस्या व प्रदोष व्रत
                  </span>
                </span>
              </label>
            </div>
          </div>

          {/* Interactive Test Triggers */}
          <div className="pt-4 border-t border-[#E4DDD1] flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onSendTestMorning}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-medium bg-[#F3EFE7] text-[#1C1814] border border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#B83B1D] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>प्रातः सारांश परीक्षण सूचना भेजें</span>
            </button>

            <button
              type="button"
              onClick={onSendTestAbhijit}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-medium bg-[#FFFFFF] text-[#1C1814] border border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#B83B1D] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>अभिजित मुहूर्त अलर्ट जांचें</span>
            </button>
          </div>

          {lastFeedbackHi && (
            <p className="text-xs font-medium text-[#1B6B46] flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{lastFeedbackHi}</span>
            </p>
          )}

          {permissionState === 'denied' && (
            <p className="text-xs text-[#9F2B2B] flex items-start gap-1.5 leading-relaxed">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                आपके ब्राउज़र सेटिंग में नोटिफिकेशन अवरुद्ध है। ब्राउज़र के एड्रेस बार (लॉक आइकन) से
                नोटिफिकेशन अनुमति दें — तब तक सूचनाएँ ऐप के भीतर प्रदर्शित होती रहेंगी।
              </span>
            </p>
          )}
        </div>

        {/* Right 5 Columns: Live Notification Preview & Daily Schedule */}
        <div className="lg:col-span-5 bg-[#F3EFE7] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 flex flex-col justify-between space-y-6">
          <div>
            <p className="text-xs font-medium text-[#645B50]">
              पुश नोटिफिकेशन का सजीव पूर्वावलोकन ({panchang.city.nameHi})
            </p>

            {/* Realistic OS Notification Preview Box */}
            <div className="mt-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md p-4">
              <div className="flex items-start gap-3">
                <img
                  src="/surya-icon.svg"
                  alt="सूर्य पंचांग प्रतीक"
                  className="w-9 h-9 rounded-md shrink-0 border border-[#E4DDD1]"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#645B50]">
                    <span className="font-medium text-[#1C1814]">सूर्य पंचांग</span>
                    <span className="font-mono tabular-nums">
                      {formatTimeShortHi(morningTriggerMin)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#1C1814] leading-snug">
                    {previewPayload.title}
                  </p>
                  <p className="mt-1.5 text-xs text-[#645B50] leading-relaxed">
                    {previewPayload.body}
                  </p>
                </div>
              </div>
            </div>

            {/* Today's Scheduled Alert Timetable */}
            <div className="mt-6">
              <p className="text-xs font-medium text-[#645B50] pb-2 border-b border-[#E4DDD1]">
                {panchang.dateStrHi} की निर्धारित सूचना समय-सारणी
              </p>

              <dl className="divide-y divide-[#E4DDD1] text-sm">
                <div className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <dt className="font-medium text-[#1C1814]">प्रातः पंचांग एवं मुहूर्त सारांश</dt>
                    <dd className="text-xs text-[#645B50]">
                      {prefs.enabled ? 'सक्रिय' : 'निष्क्रिय'} · {panchang.city.nameHi}
                    </dd>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#1C1814]">
                    {formatTimeShortHi(morningTriggerMin)}
                  </span>
                </div>

                {prefs.includeAbhijitAlert && abhijit && (
                  <div className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <dt className="font-medium text-[#1C1814]">अभिजित मुहूर्त पूर्व-सूचना</dt>
                      <dd className="text-xs text-[#1B6B46]">प्रारंभ से 10 मिनट पूर्व</dd>
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#1C1814]">
                      {formatTimeShortHi(Math.max(0, abhijit.startMinutes - 10))}
                    </span>
                  </div>
                )}

                {prefs.includeRahuKaalAlert && rahu && (
                  <div className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <dt className="font-medium text-[#1C1814]">राहुकाल सावधानी सूचना</dt>
                      <dd className="text-xs text-[#9F2B2B]">वर्ज्य काल से 10 मिनट पूर्व</dd>
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#1C1814]">
                      {formatTimeShortHi(Math.max(0, rahu.startMinutes - 10))}
                    </span>
                  </div>
                )}
              </dl>
            </div>
          </div>

          {/* Session Delivery History (shown only after user sends/receives a real notification) */}
          {recentLogs.length > 0 && (
            <div className="pt-4 border-t border-[#E4DDD1]">
              <p className="text-xs font-medium text-[#645B50]">
                इस सत्र में भेजी गई सूचनाएँ ({recentLogs.length})
              </p>
              <ul className="mt-2 space-y-2">
                {recentLogs.slice(0, 4).map((item) => (
                  <li
                    key={item.id}
                    className="text-xs text-[#1C1814] flex items-center justify-between gap-2"
                  >
                    <span className="truncate">{item.categoryHi}</span>
                    <span className="font-mono tabular-nums text-[#645B50] shrink-0">
                      {item.sentAtHi}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Block 2: Personalized Birth-Chart Gochar & Vimshottari Dasha Transition Alerts */}
      <div
        id="gochar-dasha-alerts"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch scroll-mt-24"
      >
        {/* Left 7 Columns: Birth-Chart Transit & Dasha Alert Configuration */}
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 flex flex-col justify-between space-y-6">
          {/* Header & Synced Birth Profile Reference */}
          <div className="pb-5 border-b border-[#E4DDD1] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#B83B1D]">
                  व्यक्तिगत ज्योतिषीय अलर्ट · जन्म कुंडली से स्वतः सिंक
                </p>
                <h3 className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814]">
                  प्रमुख ग्रह गोचर एवं विंशोत्तरी दशा परिवर्तन सूचना
                </h3>
              </div>

              <button
                type="button"
                onClick={onOpenKundaliProfile}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                <span>जन्म विवरण बदलें</span>
              </button>
            </div>

            {/* Quiet Unboxed Birth Chart Context Strip */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#645B50]">
              <span className="font-medium text-[#1C1814]">
                {profile.name.trim() || 'मेरी जन्म कुंडली'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{kundali.lagnaRashiNameHi} लग्न</span>
              <span aria-hidden="true">·</span>
              <span>{kundali.avakahada.janmaRashiHi} जन्म राशि</span>
              <span aria-hidden="true">·</span>
              <span>
                वर्तमान दशा:{' '}
                <strong className="text-[#1C1814] font-medium">
                  {dasha.activeMahadasha.planet.nameHi}–{dasha.activeAntardasha.planet.nameHi}
                </strong>
              </span>
            </div>
          </div>

          {/* Setting 1: Planetary Transit (Gochar) Transition Alerts */}
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Orbit className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
                  <p className="text-sm font-semibold text-[#1C1814]">
                    ग्रह गोचर (राशि परिवर्तन) सूचना
                  </p>
                </div>
                <p className="text-xs text-[#645B50] leading-relaxed">
                  जब शनि, बृहस्पति, राहु–केतु या अन्य प्रमुख ग्रह राशि बदलकर आपकी कुंडली के नए भाव में प्रवेश करें (साढ़ेसाती, ढैय्या, गुरु बल व संक्रांति सहित), तब समय से पहले अलर्ट पाएँ।
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={prefs.includeGocharAlerts}
                onClick={() =>
                  onUpdatePrefs({ includeGocharAlerts: !prefs.includeGocharAlerts })
                }
                className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  prefs.includeGocharAlerts
                    ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                    : 'bg-[#FAF8F4] text-[#645B50] border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#1C1814]'
                }`}
              >
                {prefs.includeGocharAlerts ? 'सक्रिय' : 'बंद'}
              </button>
            </div>

            {prefs.includeGocharAlerts && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
                <div>
                  <p className="text-[11px] font-medium text-[#645B50] mb-2">
                    निगरानी ग्रह श्रेणी
                  </p>
                  <div
                    role="radiogroup"
                    aria-label="गोचर ग्रह श्रेणी चुनें"
                    className="grid grid-cols-2 gap-1.5"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={prefs.gocharPlanetScope === 'major'}
                      onClick={() => onUpdatePrefs({ gocharPlanetScope: 'major' })}
                      className={`px-2.5 py-2 min-h-[36px] text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                        prefs.gocharPlanetScope === 'major'
                          ? 'bg-[#FFFFFF] border-[#B83B1D] text-[#B83B1D]'
                          : 'bg-transparent border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814]'
                      }`}
                    >
                      मुख्य ग्रह (४)
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={prefs.gocharPlanetScope === 'all'}
                      onClick={() => onUpdatePrefs({ gocharPlanetScope: 'all' })}
                      className={`px-2.5 py-2 min-h-[36px] text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                        prefs.gocharPlanetScope === 'all'
                          ? 'bg-[#FFFFFF] border-[#B83B1D] text-[#B83B1D]'
                          : 'bg-transparent border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814]'
                      }`}
                    >
                      सभी प्रमुख (७)
                    </button>
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#645B50]">
                    {prefs.gocharPlanetScope === 'major'
                      ? 'शनि, बृहस्पति, राहु–केतु व मंगल'
                      : 'शनि, गुरु, राहु–केतु, मंगल, सूर्य, शुक्र व बुध'}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-medium text-[#645B50] mb-2">
                    भाव गणना का आधार
                  </p>
                  <div
                    role="radiogroup"
                    aria-label="गोचर गणना आधार चुनें"
                    className="grid grid-cols-2 gap-1.5"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={prefs.gocharRefMode === 'moon'}
                      onClick={() => onUpdatePrefs({ gocharRefMode: 'moon' })}
                      className={`px-2.5 py-2 min-h-[36px] text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                        prefs.gocharRefMode === 'moon'
                          ? 'bg-[#FFFFFF] border-[#B83B1D] text-[#B83B1D]'
                          : 'bg-transparent border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814]'
                      }`}
                    >
                      चन्द्र राशि से
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={prefs.gocharRefMode === 'lagna'}
                      onClick={() => onUpdatePrefs({ gocharRefMode: 'lagna' })}
                      className={`px-2.5 py-2 min-h-[36px] text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                        prefs.gocharRefMode === 'lagna'
                          ? 'bg-[#FFFFFF] border-[#B83B1D] text-[#B83B1D]'
                          : 'bg-transparent border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814]'
                      }`}
                    >
                      लग्न से
                    </button>
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#645B50]">
                    {prefs.gocharRefMode === 'moon'
                      ? `${kundali.avakahada.janmaRashiHi} जन्म राशि (पारंपरिक गोचर)`
                      : `${kundali.lagnaRashiNameHi} जन्म लग्न (भाव-प्रभाव)`}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Setting 2: Vimshottari Dasha Transition Alerts */}
          <div className="pt-5 border-t border-[#E4DDD1] space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
                  <p className="text-sm font-semibold text-[#1C1814]">
                    विंशोत्तरी दशा संधि (महादशा व अन्तर्दशा) सूचना
                  </p>
                </div>
                <p className="text-xs text-[#645B50] leading-relaxed">
                  आपकी जन्म कुंडली में जब महादशा, अन्तर्दशा या प्रत्यन्तर्दशा का चरण बदलने वाला हो, तब आने वाले ग्रह के मुख्य विषय और सरल साधना सुझाव के साथ सूचना पाएँ।
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={prefs.includeDashaAlerts}
                onClick={() =>
                  onUpdatePrefs({ includeDashaAlerts: !prefs.includeDashaAlerts })
                }
                className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  prefs.includeDashaAlerts
                    ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                    : 'bg-[#FAF8F4] text-[#645B50] border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#1C1814]'
                }`}
              >
                {prefs.includeDashaAlerts ? 'सक्रिय' : 'बंद'}
              </button>
            </div>

            {prefs.includeDashaAlerts && (
              <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md">
                <p className="text-[11px] font-medium text-[#645B50] mb-2">
                  दशा परिवर्तन स्तर चुनें
                </p>
                <div
                  role="radiogroup"
                  aria-label="दशा परिवर्तन स्तर चुनें"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={prefs.dashaAlertDepth === 'maha-antar'}
                    onClick={() => onUpdatePrefs({ dashaAlertDepth: 'maha-antar' })}
                    className={`px-3 py-2 min-h-[38px] text-left text-xs rounded border transition-colors cursor-pointer ${
                      prefs.dashaAlertDepth === 'maha-antar'
                        ? 'bg-[#FFFFFF] border-[#B83B1D] text-[#1C1814]'
                        : 'bg-transparent border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814]'
                    }`}
                  >
                    <span className="block font-semibold">केवल महादशा व अन्तर्दशा</span>
                    <span className="block text-[11px] text-[#645B50] mt-0.5">
                      प्रमुख दीर्घकालिक व मध्यकालिक संधि
                    </span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={prefs.dashaAlertDepth === 'all'}
                    onClick={() => onUpdatePrefs({ dashaAlertDepth: 'all' })}
                    className={`px-3 py-2 min-h-[38px] text-left text-xs rounded border transition-colors cursor-pointer ${
                      prefs.dashaAlertDepth === 'all'
                        ? 'bg-[#FFFFFF] border-[#B83B1D] text-[#1C1814]'
                        : 'bg-transparent border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814]'
                    }`}
                  >
                    <span className="block font-semibold">प्रत्यन्तर्दशा सहित (संपूर्ण)</span>
                    <span className="block text-[11px] text-[#645B50] mt-0.5">
                      महादशा, अन्तर्दशा व सूक्ष्म प्रत्यन्तर परिवर्तन
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Setting 3: Advance Lead Time Selector */}
          <div className="pt-5 border-t border-[#E4DDD1]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[#1C1814]">
                  पूर्व-सूचना अवधि (परिवर्तन से कितने दिन पहले)
                </p>
                <p className="text-xs text-[#645B50] mt-0.5">
                  निर्धारित अवधि प्रारंभ होते ही तथा ठीक परिवर्तन के दिन स्वचालित अलर्ट भेजा जाएगा
                </p>
              </div>
              {astroAlerts.imminentAlerts.length > 0 && (
                <span className="text-xs font-semibold text-[#B83B1D] font-mono tabular-nums">
                  {astroAlerts.imminentAlerts.length} निकटवर्ती परिवर्तन
                </span>
              )}
            </div>

            <div
              role="radiogroup"
              aria-label="पूर्व-सूचना अवधि चुनें"
              className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2"
            >
              {LEAD_DAY_OPTIONS.map((opt) => {
                const selected = prefs.astroLeadDays === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onUpdatePrefs({ astroLeadDays: opt.value })}
                    className={`px-3 py-2 min-h-[38px] text-xs font-medium font-mono tabular-nums rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-[#F3EFE7] border-[#B83B1D] text-[#B83B1D]'
                        : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50] hover:border-[#1C1814] hover:text-[#1C1814]'
                    }`}
                  >
                    {opt.labelHi}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Test Triggers for Real Birth-Chart Gochar & Dasha Alerts */}
          <div className="pt-4 border-t border-[#E4DDD1] flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onSendTestGochar}
              disabled={!astroAlerts.nextGocharPreview}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-medium bg-[#F3EFE7] text-[#1C1814] border border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#B83B1D] rounded-md transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Orbit className="w-3.5 h-3.5" aria-hidden="true" />
              <span>गोचर अलर्ट परीक्षण भेजें</span>
            </button>

            <button
              type="button"
              onClick={onSendTestDasha}
              disabled={!astroAlerts.nextDashaPreview}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-medium bg-[#FFFFFF] text-[#1C1814] border border-[#E4DDD1] hover:border-[#B83B1D] hover:text-[#B83B1D] rounded-md transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>दशा परिवर्तन अलर्ट जांचें</span>
            </button>
          </div>
        </div>

        {/* Right 5 Columns: Live Astro Alert Preview & Upcoming Transition Watchlist */}
        <div className="lg:col-span-5 bg-[#F3EFE7] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 flex flex-col justify-between space-y-6">
          <div>
            {/* Preview Switcher Header */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#645B50]">
                जन्म कुंडली अलर्ट पूर्वावलोकन
              </p>

              <div
                role="tablist"
                aria-label="अलर्ट पूर्वावलोकन प्रकार"
                className="inline-flex items-center p-0.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={astroPreviewKind === 'gochar'}
                  onClick={() => setAstroPreviewKind('gochar')}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    astroPreviewKind === 'gochar'
                      ? 'bg-[#1C1814] text-[#FAF8F4]'
                      : 'text-[#645B50] hover:text-[#1C1814]'
                  }`}
                >
                  गोचर अलर्ट
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={astroPreviewKind === 'dasha'}
                  onClick={() => setAstroPreviewKind('dasha')}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    astroPreviewKind === 'dasha'
                      ? 'bg-[#1C1814] text-[#FAF8F4]'
                      : 'text-[#645B50] hover:text-[#1C1814]'
                  }`}
                >
                  दशा संधि
                </button>
              </div>
            </div>

            {/* Realistic OS Notification Preview for Birth-Chart Alert */}
            {astroPreviewPayload && activePreviewAlert ? (
              <div className="mt-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md p-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-md bg-[#FAF8F4] border border-[#E4DDD1] flex items-center justify-center shrink-0 text-base text-[#B83B1D]">
                    {activePreviewAlert.planetSymbol}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#645B50]">
                      <span className="font-medium text-[#1C1814]">
                        {astroPreviewPayload.categoryHi}
                      </span>
                      <span className="font-mono tabular-nums">
                        {activePreviewAlert.eventDateStrHi}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[#1C1814] leading-snug">
                      {astroPreviewPayload.title}
                    </p>
                    <p className="mt-1.5 text-xs text-[#645B50] leading-relaxed">
                      {astroPreviewPayload.body}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-3 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md p-4 text-xs text-[#645B50]">
                इस चयन के लिए कोई आगामी परिवर्तन उपलब्ध नहीं है।
              </div>
            )}

            {/* Upcoming Birth-Chart Transitions Watchlist */}
            <div className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4DDD1]">
                <p className="text-xs font-medium text-[#645B50]">
                  आगामी निर्धारित गोचर व दशा परिवर्तन
                </p>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] tabular-nums text-[#645B50]">
                    पूर्व-सूचना: {prefs.astroLeadDays} दिन
                  </span>
                  {astroAlerts.allUpcoming.length > 0 && (
                    <button
                      type="button"
                      onClick={handleExportAllAstroAlertsIcs}
                      title="सभी आगामी गोचर व दशा परिवर्तन तिथियों को कैलेंडर (.ics) में सहेजें"
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {exportedAlertKey === 'all' ? (
                        <>
                          <Check className="w-3 h-3 text-[#1B6B46] shrink-0" aria-hidden="true" />
                          <span className="text-[#1B6B46]">सहेजा</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-3 h-3 text-[#B83B1D] shrink-0" aria-hidden="true" />
                          <span>सभी .ics</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {upcomingWatchlist.length === 0 ? (
                <p className="py-4 text-xs text-[#645B50] leading-relaxed">
                  गोचर या विंशोत्तरी दशा सूचना बंद हैं। आगामी व्यक्तिगत परिवर्तन देखने के लिए बाईं ओर से कम से कम एक विकल्प सक्रिय करें।
                </p>
              ) : (
                <dl className="divide-y divide-[#E4DDD1]">
                  {upcomingWatchlist.map((item) => {
                    const isImminent = item.daysUntil <= prefs.astroLeadDays;
                    return (
                      <div key={item.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <dt className="text-sm font-medium text-[#1C1814] leading-snug">
                            <span className="mr-1.5 text-[#B83B1D]" aria-hidden="true">
                              {item.planetSymbol}
                            </span>
                            {item.titleHi}
                          </dt>
                          <dd className="mt-0.5 text-xs text-[#645B50]">
                            <span>{item.subtitleHi}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span className={`font-medium ${getAstroToneClass(item.tone)}`}>
                              {item.toneLabelHi}
                            </span>
                          </dd>
                          {item.specialMilestoneHi && (
                            <dd className="mt-0.5 text-[11px] font-medium text-[#B83B1D]">
                              {item.specialMilestoneHi}
                            </dd>
                          )}
                        </div>

                        <div className="text-right shrink-0 flex flex-col items-end gap-1">
                          <p className="font-mono text-xs font-semibold tabular-nums text-[#1C1814]">
                            {item.eventDateStrHi}
                          </p>
                          <p
                            className={`font-mono text-[11px] tabular-nums ${
                              isImminent
                                ? 'font-semibold text-[#B83B1D]'
                                : 'text-[#645B50]'
                            }`}
                          >
                            {isImminent ? `अलर्ट अवधि · ${item.countdownHi}` : item.countdownHi}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleExportSingleAstroAlertIcs(item)}
                            title={`${item.titleHi} को कैलेंडर (.ics) में जोड़ें`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#645B50] hover:text-[#1C1814] rounded transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {exportedAlertKey === item.id ? (
                              <>
                                <Check className="w-3 h-3 text-[#1B6B46] shrink-0" aria-hidden="true" />
                                <span className="text-[#1B6B46]">सहेजा</span>
                              </>
                            ) : (
                              <>
                                <CalendarPlus className="w-3 h-3 text-[#B83B1D] shrink-0" aria-hidden="true" />
                                <span>.ics</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </dl>
              )}
            </div>
          </div>

          {/* Direct Navigation Shortcuts to Full Gochar & Dasha Modules */}
          <div className="pt-4 border-t border-[#E4DDD1] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onOpenGocharDashaView('gochar-timeline')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#B83B1D] hover:text-[#932D15] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              <span>गोचर समयरेखा देखें</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onOpenGocharDashaView('vimshottari-dasha')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1C1814] hover:text-[#B83B1D] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              <span>विंशोत्तरी दशा चक्र देखें</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
