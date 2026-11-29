import React from 'react';
import {
  BarChart3,
  Check,
  Eye,
  EyeOff,
  HardDrive,
  RotateCcw,
  Settings2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useUserProfile } from '../context/UserProfileContext';
import { useAppSettings } from '../context/AppSettingsContext';

export type DashboardWidgetId =
  | 'quickIdentityStrip'
  | 'dashaAlignment'
  | 'ashtakavargaSummary'
  | 'ashtakavargaRecommendation'
  | 'ashtakavargaDetailedReport'
  | 'lalKitabEasternAnalysis'
  | 'houseStrengthChart'
  | 'ashtakavargaRadar'
  | 'ashtakavargaTrends'
  | 'elementalBalanceChart'
  | 'avakahadaCard'
  | 'yogasCard'
  | 'doshaCard'
  | 'compatibilityCard';

export type DashboardWidgetVisibility = Record<DashboardWidgetId, boolean>;

export const STORAGE_DASHBOARD_WIDGETS_KEY =
  'surya_panchang_dashboard_widgets_v1';

export const DEFAULT_WIDGET_VISIBILITY: DashboardWidgetVisibility = {
  quickIdentityStrip: true,
  dashaAlignment: true,
  ashtakavargaSummary: true,
  ashtakavargaRecommendation: true,
  ashtakavargaDetailedReport: true,
  lalKitabEasternAnalysis: true,
  houseStrengthChart: true,
  ashtakavargaRadar: true,
  ashtakavargaTrends: true,
  elementalBalanceChart: true,
  avakahadaCard: true,
  yogasCard: true,
  doshaCard: true,
  compatibilityCard: true,
};

export const COMPACT_WIDGET_PRESET: DashboardWidgetVisibility = {
  quickIdentityStrip: true,
  dashaAlignment: true,
  ashtakavargaSummary: true,
  ashtakavargaRecommendation: true,
  ashtakavargaDetailedReport: true,
  lalKitabEasternAnalysis: true,
  houseStrengthChart: false,
  ashtakavargaRadar: true,
  ashtakavargaTrends: true,
  elementalBalanceChart: true,
  avakahadaCard: false,
  yogasCard: true,
  doshaCard: true,
  compatibilityCard: false,
};

export const BALANCED_WIDGET_PRESET: DashboardWidgetVisibility = {
  quickIdentityStrip: true,
  dashaAlignment: true,
  ashtakavargaSummary: true,
  ashtakavargaRecommendation: true,
  ashtakavargaDetailedReport: true,
  lalKitabEasternAnalysis: true,
  houseStrengthChart: true,
  ashtakavargaRadar: true,
  ashtakavargaTrends: true,
  elementalBalanceChart: true,
  avakahadaCard: true,
  yogasCard: true,
  doshaCard: true,
  compatibilityCard: false,
};

interface WidgetOptionMeta {
  id: DashboardWidgetId;
  labelHi: string;
  descHi: string;
  groupHi: string;
}

export const DASHBOARD_WIDGET_OPTIONS: WidgetOptionMeta[] = [
  {
    id: 'quickIdentityStrip',
    labelHi: 'त्वरित परिचय पट्टी',
    descHi: 'लग्न, चन्द्र राशि, सक्रिय दशा, नामाक्षर व त्वरित समन्वय पॉपओवर',
    groupHi: 'शीर्ष सारांश',
  },
  {
    id: 'dashaAlignment',
    labelHi: 'दशा–कुंडली समन्वय कार्ड',
    descHi: 'वर्तमान महादशा स्वामी का आपकी जन्म राशि व नक्षत्र पर प्रभाव',
    groupHi: 'दशा व गोचर',
  },
  {
    id: 'ashtakavargaSummary',
    labelHi: 'अष्टकवर्ग शक्ति केंद्र',
    descHi: 'सर्वाधिक व न्यूनतम बिंदु वाले भावों का सारांश व प्रमुख बल विश्लेषण',
    groupHi: 'ग्रह-बल',
  },
  {
    id: 'ashtakavargaRecommendation',
    labelHi: 'अष्टकवर्ग अनुशंसा (चन्द्र राशि)',
    descHi: 'आपकी जन्म (चन्द्र) राशि के सर्वाष्टकवर्ग बिंदुओं का विश्लेषण एवं भाव-बल अनुसार शुभ कार्य सुझाव',
    groupHi: 'ग्रह-बल',
  },
  {
    id: 'ashtakavargaDetailedReport',
    labelHi: 'अष्टकवर्ग विस्तृत रिपोर्ट (१२ भाव)',
    descHi: 'सभी १२ भावों का मानक २८-बिंदु तुलनात्मक विश्लेषण, सबल पक्ष, संवेदनशील क्षेत्र व सप्तग्रह योगदान',
    groupHi: 'ग्रह-बल',
  },
  {
    id: 'lalKitabEasternAnalysis',
    labelHi: 'लाल किताब, प्राच्य ज्योतिष व जन्म कुंडली फल',
    descHi: 'लाल किताब ग्रह फल, ५ कर्म-ऋण, प्राच्य ज्योतिष व १२-भाव शुभ-अशुभ, व्यवहार सुधार एवं घरेलू उपाय',
    groupHi: 'लाल किताब व प्राच्य',
  },
  {
    id: 'houseStrengthChart',
    labelHi: 'अष्टकवर्ग प्रदर्शन स्कोरकार्ड',
    descHi: 'सभी १२ भावों के सर्वाष्टकवर्ग बल बनाम २८-बिंदु आदर्श मानक का बार चार्ट व क्षमता सूचकांक',
    groupHi: 'दृश्य ग्राफ़',
  },
  {
    id: 'ashtakavargaRadar',
    labelHi: 'अष्टकवर्ग प्रदर्शन रडार विश्लेषण',
    descHi: '१२-अक्ष रडार चार्ट पर आपकी कुंडली बनाम आदर्श औसत बिंदु वितरण का तुलनात्मक दृश्य',
    groupHi: 'दृश्य ग्राफ़',
  },
  {
    id: 'ashtakavargaTrends',
    labelHi: 'अष्टकवर्ग शक्ति प्रवृत्ति (लाइन चार्ट)',
    descHi: '१२ भावों में ग्रह-सहयोग के शिखर, उतार–चढ़ाव व जीवन-चरण प्रवाह का इंटरैक्टिव रेखा-ग्राफ़',
    groupHi: 'दृश्य ग्राफ़',
  },
  {
    id: 'elementalBalanceChart',
    labelHi: 'तत्व संतुलन डोनट चक्र',
    descHi: 'नवग्रहों के अनुसार अग्नि, पृथ्वी, वायु व जल तत्वों का रिंग ग्राफ़ व व्यक्तित्व सार',
    groupHi: 'दृश्य ग्राफ़',
  },
  {
    id: 'avakahadaCard',
    labelHi: 'जन्म कुंडली एवं अवकहड़ा',
    descHi: 'लग्न स्वामी, तत्व, पाया, वर्ण, योनि, नवांश व शनि साढ़ेसाती स्थिति',
    groupHi: 'मूल परिचय',
  },
  {
    id: 'yogasCard',
    labelHi: 'सक्रिय कुंडली योग',
    descHi: 'गजकेसरी, बुधादित्य व अन्य सक्रिय शुभ योगों का संक्षिप्त विवरण',
    groupHi: 'योग व दोष',
  },
  {
    id: 'doshaCard',
    labelHi: 'दोष स्थिति एवं वैदिक उपाय',
    descHi: 'मांगलिक व अन्य दोषों की गणना और सरल उपायों का सीधा लिंक',
    groupHi: 'योग व दोष',
  },
  {
    id: 'compatibilityCard',
    labelHi: 'गुण मिलान व अनुकूलता शॉर्टकट',
    descHi: 'स्वतः सिंक प्रोफ़ाइल के साथ ३६-गुण अष्टकूट मिलान प्रारंभ करें',
    groupHi: 'मिलान',
  },
];

export function loadDashboardWidgetVisibility(): DashboardWidgetVisibility {
  try {
    const raw = localStorage.getItem(STORAGE_DASHBOARD_WIDGETS_KEY);
    if (!raw) return DEFAULT_WIDGET_VISIBILITY;
    const parsed = JSON.parse(raw) as Partial<DashboardWidgetVisibility>;
    const merged: DashboardWidgetVisibility = { ...DEFAULT_WIDGET_VISIBILITY };
    for (const opt of DASHBOARD_WIDGET_OPTIONS) {
      if (typeof parsed[opt.id] === 'boolean') {
        merged[opt.id] = parsed[opt.id] as boolean;
      }
    }
    return merged;
  } catch {
    return DEFAULT_WIDGET_VISIBILITY;
  }
}

export function saveDashboardWidgetVisibility(
  visibility: DashboardWidgetVisibility
): void {
  try {
    localStorage.setItem(
      STORAGE_DASHBOARD_WIDGETS_KEY,
      JSON.stringify(visibility)
    );
  } catch {
    // Ignore storage quota errors
  }
}

interface DashboardSettingsPanelProps {
  visibility: DashboardWidgetVisibility;
  onToggleWidget: (id: DashboardWidgetId) => void;
  onApplyPreset: (preset: DashboardWidgetVisibility) => void;
  onClose: () => void;
}

export const DashboardSettingsPanel: React.FC<DashboardSettingsPanelProps> = ({
  visibility,
  onToggleWidget,
  onApplyPreset,
  onClose,
}) => {
  const { isOffline, isOnline, setMode, cacheStats, onOpenSettings } = useAppSettings();
  const activeCount = DASHBOARD_WIDGET_OPTIONS.filter(
    (opt) => visibility[opt.id]
  ).length;

  return (
    <div
      id="dashboard-widget-settings"
      role="region"
      aria-label="डैशबोर्ड विजेट सेटिंग्स"
      className="px-5 sm:px-7 py-5 bg-[#FAF8F4] border-t border-[#E4DDD1] space-y-4"
    >
      {/* Settings Header & Presets */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-[#E4DDD1]">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#B83B1D]">
            <Settings2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>डैशबोर्ड दृश्य सेटिंग्स</span>
            <span className="font-mono tabular-nums text-[#645B50] font-normal">
              ({activeCount} / {DASHBOARD_WIDGET_OPTIONS.length} विजेट सक्रिय)
            </span>
          </div>
          <p className="mt-1 text-xs text-[#645B50]">
            चुनें कि आप अपने व्यक्तिगत कुंडली डैशबोर्ड पर कौन-से विवरण और ग्राफ़ देखना चाहते हैं। आपकी पसंद स्वतः सहेजी जाती है।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onApplyPreset(COMPACT_WIDGET_PRESET)}
            className="px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            संक्षिप्त दृश्य
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset(BALANCED_WIDGET_PRESET)}
            className="px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            संतुलित दृश्य
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset(DEFAULT_WIDGET_VISIBILITY)}
            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3 text-[#B83B1D]" aria-hidden="true" />
            <span>सभी दिखाएँ</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="सेटिंग्स बंद करें"
            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#1C1814] hover:bg-[#332C25] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>पूर्ण</span>
          </button>
        </div>
      </div>

      {/* Toggle Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {DASHBOARD_WIDGET_OPTIONS.map((opt) => {
          const isOn = visibility[opt.id];
          return (
            <button
              key={opt.id}
              type="button"
              role="switch"
              aria-checked={isOn}
              onClick={() => onToggleWidget(opt.id)}
              className={`p-3.5 rounded-md border text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                isOn
                  ? 'bg-[#FFFFFF] border-[#B83B1D]'
                  : 'bg-[#F3EFE7]/60 border-[#E4DDD1] opacity-80 hover:opacity-100'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] text-[#645B50]">{opt.groupHi}</p>
                  <p className="mt-0.5 text-xs font-semibold text-[#1C1814] leading-snug">
                    {opt.labelHi}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center shrink-0 border ${
                    isOn
                      ? 'bg-[#B83B1D] border-[#B83B1D] text-[#FAF8F4]'
                      : 'bg-[#FFFFFF] border-[#C8BCA8] text-[#645B50]'
                  }`}
                >
                  {isOn ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <EyeOff className="w-3 h-3" />
                  )}
                </span>
              </div>

              <p className="text-[11px] text-[#645B50] leading-relaxed">
                {opt.descHi}
              </p>

              <span
                className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                  isOn ? 'text-[#1B6B46]' : 'text-[#645B50]'
                }`}
              >
                {isOn ? (
                  <>
                    <Eye className="w-3 h-3" aria-hidden="true" />
                    <span>डैशबोर्ड पर दिख रहा है</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3 h-3" aria-hidden="true" />
                    <span>छिपा हुआ है</span>
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Inline Offline / Online Data Control Strip */}
      <div className="pt-4 border-t border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs">
          <HardDrive className="w-4 h-4 text-[#1B6B46] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold text-[#1C1814]">
              ऑफ़लाइन डेटा एवं ऑनलाइन सेवा मोड
              <span className="ml-2 font-mono tabular-nums font-normal text-[#645B50]">
                ({cacheStats.totalItems} स्थानीय प्रविष्टियाँ सहेजी गईं)
              </span>
            </p>
            <p className="mt-0.5 text-[#645B50]">
              ऑफ़लाइन मोड में कोई ऑनलाइन टोकन उपयोग नहीं होता और सहेजा गया डेटा सीधे मशीन से लोड होता है।
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="radiogroup"
            aria-label="ऑफ़लाइन या ऑनलाइन मोड"
            className="inline-flex items-center p-0.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md"
          >
            <button
              type="button"
              role="radio"
              aria-checked={isOffline}
              onClick={() => setMode('offline')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                isOffline
                  ? 'bg-[#1B6B46] text-[#FAF8F4]'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
              <span>ऑफ़लाइन</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={isOnline}
              onClick={() => setMode('online')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                isOnline
                  ? 'bg-[#B83B1D] text-[#FAF8F4]'
                  : 'text-[#645B50] hover:text-[#1C1814]'
              }`}
            >
              <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
              <span>ऑनलाइन</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            className="px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            पूर्ण स्टोरेज सेटिंग्स →
          </button>
        </div>
      </div>
    </div>
  );
};

interface HouseStrengthMiniChartWidgetProps {
  onOpenFullAshtakavarga: () => void;
}

/**
 * Compact 12-house Ashtakavarga visual bar chart widget for the Personal Kundali Dashboard
 * featuring the classical 28-bindu auspicious threshold line.
 */
export const HouseStrengthMiniChartWidget: React.FC<
  HouseStrengthMiniChartWidgetProps
> = ({ onOpenFullAshtakavarga }) => {
  const { ashtakavargaReport } = useUserProfile();
  const maxVal = Math.max(40, ...ashtakavargaReport.houses.map((h) => h.savBindus));
  const thresholdBottomPct = Math.round((28 / maxVal) * 100);

  return (
    <article
      aria-labelledby="dashboard-av-chart-heading"
      className="p-5 sm:p-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3.5 border-b border-[#E4DDD1]">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D]">
            <BarChart3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>१२-भाव सर्वाष्टकवर्ग शक्ति ग्राफ़ (दृश्य तुलना)</span>
          </p>
          <h3
            id="dashboard-av-chart-heading"
            className="mt-1 font-display text-xl text-[#1C1814]"
          >
            सभी १२ भावों का बिंदु संतुलन
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#645B50]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#1B6B46]" aria-hidden="true" />
            <span>सबल (30+)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#B57B1B]" aria-hidden="true" />
            <span>संतुलित (25–29)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#B83B1D]" aria-hidden="true" />
            <span>सचेत (≤24)</span>
          </span>
        </div>
      </div>

      {/* Interactive 12-Bar Archival Graph with 28-Bindu Reference Line */}
      <div className="relative pt-6 pb-2">
        {/* 28-Bindu Reference Dashed Line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-[#645B50]/60 z-10 flex justify-end"
          style={{ bottom: `calc(${thresholdBottomPct}% * 0.72 + 34px)` }}
        >
          <span className="-mt-4 bg-[#FFFFFF] px-1.5 text-[10px] font-mono tabular-nums text-[#645B50]">
            28 मानक
          </span>
        </div>

        <div className="grid grid-cols-12 gap-1.5 sm:gap-2.5 items-end h-[170px]">
          {ashtakavargaReport.houses.map((house) => {
            const heightPct = Math.max(12, Math.round((house.savBindus / maxVal) * 100));
            const barColor =
              house.tier === 'strong'
                ? 'bg-[#1B6B46] hover:bg-[#145536]'
                : house.tier === 'balanced'
                ? 'bg-[#B57B1B] hover:bg-[#8A5A12]'
                : 'bg-[#B83B1D] hover:bg-[#932D15]';

            return (
              <button
                key={house.houseNumber}
                type="button"
                onClick={onOpenFullAshtakavarga}
                title={`भाव ${house.houseNumber} (${house.titleHi}, ${house.rashiNameHi}): ${house.savBindus} बिंदु — पूर्ण अष्टकवर्ग देखें`}
                className="h-full flex flex-col items-center justify-end gap-1.5 group cursor-pointer"
              >
                <span className="font-mono text-[10px] sm:text-xs font-semibold tabular-nums text-[#1C1814]">
                  {house.savBindus}
                </span>
                <div className="w-full flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t transition-colors ${barColor}`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="font-mono text-[10px] sm:text-[11px] tabular-nums text-[#645B50] group-hover:text-[#B83B1D]">
                  भा.{house.houseNumber}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
};
