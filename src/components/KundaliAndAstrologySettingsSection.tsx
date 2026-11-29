import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Eye,
  EyeOff,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import { INDIAN_CITIES } from '../data/indianCities';
import { useUserProfile } from '../context/UserProfileContext';
import {
  BALANCED_WIDGET_PRESET,
  COMPACT_WIDGET_PRESET,
  DASHBOARD_WIDGET_OPTIONS,
  DEFAULT_WIDGET_VISIBILITY,
} from './DashboardSettingsPanel';

interface KundaliAndAstrologySettingsSectionProps {
  onOpenKundali: (sectionId?: string) => void;
}

export const KundaliAndAstrologySettingsSection: React.FC<
  KundaliAndAstrologySettingsSectionProps
> = ({ onOpenKundali }) => {
  const {
    profile,
    birthCity,
    kundali,
    updateProfile,
    resetProfile,
    astrologyPrefs,
    updateAstrologyPrefs,
    resetAstrologyPrefs,
    dashboardWidgets,
    toggleDashboardWidget,
    applyDashboardWidgetsPreset,
  } = useUserProfile();

  const [savedToast, setSavedToast] = useState(false);

  const activeWidgetCount = DASHBOARD_WIDGET_OPTIONS.filter(
    (opt) => dashboardWidgets[opt.id]
  ).length;

  const triggerSavedNotice = () => {
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
  };

  return (
    <section
      id="kundali-astrology-settings"
      aria-labelledby="kundali-astrology-settings-heading"
      className="space-y-6 scroll-mt-24"
    >
      {/* 1. CENTRALIZED BIRTH CHART PROFILE CONFIGURATION */}
      <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
        <div className="px-5 py-5 sm:px-7 bg-[#FAF8F4] border-b border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#B83B1D]">
              ०१. जन्म कुंडली प्रोफ़ाइल सेटिंग्स (Birth Chart Profile)
            </p>
            <h2
              id="kundali-astrology-settings-heading"
              className="mt-1 font-display text-2xl text-[#1C1814]"
            >
              जन्म विवरण, लाल किताब व अष्टकवर्ग विश्लेषण नियंत्रण
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#645B50] max-w-2xl leading-relaxed">
              यहाँ से बदला गया जन्म विवरण आपकी जन्म कुंडली, अष्टकवर्ग विस्तृत रिपोर्ट, लाल किताब, प्राच्य ज्योतिष, दशा, गोचर और उपाय डैशबोर्ड में स्वतः लागू हो जाता है।
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenKundali('kundali-dashboard-hub')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#1C1814] hover:bg-[#332C26] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            <span>जन्म कुंडली खोलें</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-[#1C1814] inline-flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                <span>जातक का नाम (वैकल्पिक)</span>
              </span>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => {
                  updateProfile({ name: e.target.value });
                  triggerSavedNotice();
                }}
                placeholder="जैसे: आदित्य शर्मा"
                className="w-full px-3 py-2 min-h-[40px] bg-[#FAF8F4] border border-[#E4DDD1] rounded-md text-sm text-[#1C1814] focus:outline-none focus:border-[#B83B1D] focus:bg-[#FFFFFF]"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-[#1C1814] inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                <span>जन्म तिथि</span>
              </span>
              <input
                type="date"
                value={profile.birthDateStr}
                onChange={(e) => {
                  if (e.target.value) {
                    updateProfile({ birthDateStr: e.target.value });
                    triggerSavedNotice();
                  }
                }}
                className="w-full px-3 py-2 min-h-[40px] bg-[#FAF8F4] border border-[#E4DDD1] rounded-md text-sm font-mono tabular-nums text-[#1C1814] focus:outline-none focus:border-[#B83B1D] focus:bg-[#FFFFFF]"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-[#1C1814] inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                <span>जन्म समय</span>
              </span>
              <input
                type="time"
                value={profile.birthTimeStr}
                onChange={(e) => {
                  if (e.target.value) {
                    updateProfile({ birthTimeStr: e.target.value });
                    triggerSavedNotice();
                  }
                }}
                className="w-full px-3 py-2 min-h-[40px] bg-[#FAF8F4] border border-[#E4DDD1] rounded-md text-sm font-mono tabular-nums text-[#1C1814] focus:outline-none focus:border-[#B83B1D] focus:bg-[#FFFFFF]"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-[#1C1814] inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                <span>जन्म स्थान (नगर)</span>
              </span>
              <select
                value={profile.cityId}
                onChange={(e) => {
                  updateProfile({ cityId: e.target.value });
                  triggerSavedNotice();
                }}
                className="w-full px-3 py-2 min-h-[40px] bg-[#FAF8F4] border border-[#E4DDD1] rounded-md text-sm text-[#1C1814] focus:outline-none focus:border-[#B83B1D] focus:bg-[#FFFFFF]"
              >
                {INDIAN_CITIES.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.nameHi} ({city.stateHi})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="pt-3.5 border-t border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <p className="text-[#645B50]">
              सक्रिय कुंडली गणना:{' '}
              <strong className="text-[#1C1814] font-medium">
                {kundali.lagnaRashiNameHi} लग्न · {kundali.avakahada.janmaRashiHi} राशि ·{' '}
                {kundali.avakahada.janmaNakshatraHi} नक्षत्र · {birthCity.nameHi}
              </strong>
              {savedToast && (
                <span className="ml-2 font-semibold text-[#1B6B46]">
                  · सहेजा गया
                </span>
              )}
            </p>

            <button
              type="button"
              onClick={() => {
                resetProfile();
                triggerSavedNotice();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9F2B2B] hover:underline underline-offset-4 cursor-pointer self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>डिफ़ॉल्ट जन्म प्रोफ़ाइल रीसेट करें</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. LAL KITAB, EASTERN ASTROLOGY & ASHTAKAVARGA ANALYSIS PREFERENCES */}
      <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
        <div className="px-5 py-4 sm:px-7 bg-[#FAF8F4] border-b border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#B83B1D] inline-flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>०२. ज्योतिष पद्धति व रिपोर्ट प्राथमिकताएँ</span>
            </p>
            <h3 className="mt-0.5 font-display text-xl text-[#1C1814]">
              लाल किताब, प्राच्य ज्योतिष, अष्टकवर्ग रिपोर्ट एवं घरेलू उपाय विकल्प
            </h3>
          </div>
          <button
            type="button"
            onClick={resetAstrologyPrefs}
            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            <RotateCcw className="w-3 h-3 text-[#B83B1D]" aria-hidden="true" />
            <span>डिफ़ॉल्ट प्राथमिकताएँ</span>
          </button>
        </div>

        <div className="p-5 sm:p-7 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {(
              [
                {
                  key: 'showAshtakavargaDetailedReport',
                  titleHi: 'अष्टकवर्ग विस्तृत रिपोर्ट (१२ भाव मानक तुलना)',
                  descHi:
                    'प्रत्येक भाव का २८-बिंदु मानक से अंतर, सबल पक्ष, संवेदनशील क्षेत्र व सप्तग्रह योगदान दिखाएँ।',
                },
                {
                  key: 'showLalKitabInKundali',
                  titleHi: 'लाल किताब व जन्म कुंडली फलित अनुभाग',
                  descHi:
                    'नवग्रहों के पक्के घर, नेक/बद फल, ५ कर्म-ऋण और १२-भाव जन्म कुंडली विश्लेषण प्रदर्शित करें।',
                },
                {
                  key: 'showEasternAstrology',
                  titleHi: 'प्राच्य ज्योतिष (Eastern Astrology & पंचतत्व)',
                  descHi:
                    'जन्म वर्ष आधारित प्राच्य राशि चक्र, यिन-यांग ऊर्जा और वैदिक पञ्चतत्त्व का समन्वय दिखाएँ।',
                },
                {
                  key: 'showHomeRemediesChecklist',
                  titleHi: 'घरेलू उपाय इंटरैक्टिव चेकलिस्ट',
                  descHi:
                    'लाल किताब व ग्रह उपायों के आगे पूर्ण चिन्हित करने हेतु चेकबॉक्स सक्रिय रखें।',
                },
              ] as const
            ).map((item) => {
              const isOn = astrologyPrefs[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  role="switch"
                  aria-checked={isOn}
                  onClick={() => updateAstrologyPrefs({ [item.key]: !isOn })}
                  className={`p-4 rounded-md border text-left transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                    isOn
                      ? 'bg-[#FAF8F4] border-[#B83B1D]'
                      : 'bg-[#FFFFFF] border-[#E4DDD1] opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-[#1C1814]">
                      {item.titleHi}
                    </p>
                    <p className="text-[11px] text-[#645B50] leading-relaxed">
                      {item.descHi}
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
                </button>
              );
            })}
          </div>

          {/* Remedy Priority Ordering */}
          <div className="pt-4 border-t border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#1C1814]">
                ग्रह एवं उपाय प्रदर्शन क्रम (Remedy Ordering)
              </p>
              <p className="text-[11px] text-[#645B50] mt-0.5">
                चुनें कि लाल किताब व उपाय सूची में पहले सुधार आवश्यक ग्रह दिखें या परंपरागत सूर्य–केतु क्रम।
              </p>
            </div>
            <div
              role="radiogroup"
              aria-label="उपाय क्रम प्राथमिकता"
              className="inline-flex items-center p-0.5 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md self-start sm:self-auto shrink-0"
            >
              <button
                type="button"
                role="radio"
                aria-checked={astrologyPrefs.remedyFocusMode === 'weak-first'}
                onClick={() => updateAstrologyPrefs({ remedyFocusMode: 'weak-first' })}
                className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  astrologyPrefs.remedyFocusMode === 'weak-first'
                    ? 'bg-[#1C1814] text-[#FAF8F4]'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                सुधार आवश्यक पहले
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={astrologyPrefs.remedyFocusMode === 'all'}
                onClick={() => updateAstrologyPrefs({ remedyFocusMode: 'all' })}
                className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  astrologyPrefs.remedyFocusMode === 'all'
                    ? 'bg-[#1C1814] text-[#FAF8F4]'
                    : 'text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                सूर्य से केतु क्रम
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. KUNDALI DASHBOARD WIDGET VISIBILITY (CENTRALIZED HERE IN SETTINGS) */}
      <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
        <div className="px-5 py-4 sm:px-7 bg-[#FAF8F4] border-b border-[#E4DDD1] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#B83B1D]">
              ०३. व्यक्तिगत कुंडली डैशबोर्ड विजेट सेटिंग्स{' '}
              <span className="font-mono tabular-nums font-normal text-[#645B50]">
                ({activeWidgetCount} / {DASHBOARD_WIDGET_OPTIONS.length} सक्रिय)
              </span>
            </p>
            <h3 className="mt-0.5 font-display text-xl text-[#1C1814]">
              कुंडली अवलोकन में दिखने वाले कार्ड व ग्राफ़ चुनें
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => applyDashboardWidgetsPreset(COMPACT_WIDGET_PRESET)}
              className="px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              संक्षिप्त दृश्य
            </button>
            <button
              type="button"
              onClick={() => applyDashboardWidgetsPreset(BALANCED_WIDGET_PRESET)}
              className="px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              संतुलित दृश्य
            </button>
            <button
              type="button"
              onClick={() => applyDashboardWidgetsPreset(DEFAULT_WIDGET_VISIBILITY)}
              className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3 text-[#B83B1D]" aria-hidden="true" />
              <span>सभी दिखाएँ</span>
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {DASHBOARD_WIDGET_OPTIONS.map((opt) => {
            const isOn = dashboardWidgets[opt.id];
            return (
              <button
                key={opt.id}
                type="button"
                role="switch"
                aria-checked={isOn}
                onClick={() => toggleDashboardWidget(opt.id)}
                className={`p-3.5 rounded-md border text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                  isOn
                    ? 'bg-[#FAF8F4] border-[#B83B1D]'
                    : 'bg-[#FFFFFF] border-[#E4DDD1] opacity-75 hover:opacity-100'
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
                      <span>सक्रिय</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3 h-3" aria-hidden="true" />
                      <span>छिपा हुआ</span>
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
