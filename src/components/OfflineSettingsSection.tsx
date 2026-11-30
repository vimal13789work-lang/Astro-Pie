import React, { useState } from 'react';
import {
  Check,
  Database,
  HardDrive,
  ShieldCheck,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAppSettings } from '../context/AppSettingsContext';
import {
  ALL_CACHE_NAMESPACES,
  CACHE_NAMESPACE_LABELS_HI,
  CacheNamespace,
  formatBytesHi,
} from '../lib/offlineCache';
import { UsageAnalyticsDashboard } from './UsageAnalyticsDashboard';
import { PWAInstallButton } from './PWAInstallPrompt';

export const OfflineSettingsSection: React.FC = () => {
  const {
    settings,
    isOffline,
    isOnline,
    setMode,
    setOnlineManualOnly,
    cacheStats,
    clearCache,
  } = useAppSettings();

  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [feedbackHi, setFeedbackHi] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setFeedbackHi(msg);
    window.setTimeout(() => setFeedbackHi(null), 3200);
  };

  const handleSelectMode = (nextMode: 'offline' | 'online') => {
    setMode(nextMode);
    setConfirmClearAll(false);
    showNotice(
      nextMode === 'offline'
        ? 'ऑफ़लाइन मोड सक्रिय हो गया। अब कोई भी ऑनलाइन अनुरोध नहीं भेजा जाएगा।'
        : 'ऑनलाइन मोड सक्रिय हो गया। पहले से सहेजा गया डेटा मशीन से ही लोड होगा।'
    );
  };

  const handleClearNamespace = (ns: CacheNamespace) => {
    clearCache(ns);
    showNotice(`${CACHE_NAMESPACE_LABELS_HI[ns]} का स्थानीय कैश साफ़ कर दिया गया।`);
  };

  const handleClearAll = () => {
    clearCache();
    setConfirmClearAll(false);
    showNotice('मशीन पर सहेजा गया समस्त स्थानीय कैश साफ़ कर दिया गया।');
  };

  return (
    <section
      id="app-settings"
      aria-labelledby="app-settings-heading"
      className="scroll-mt-24"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            ऐप सेटिंग्स · इंस्टॉलेबल PWA, स्थानीय भंडारण एवं टोकन बचत नियंत्रण
          </p>
          <h2
            id="app-settings-heading"
            className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
          >
            ऑफ़लाइन ऐप (PWA) एवं डेटा कैश सेटिंग्स
          </h2>
          <p className="mt-1.5 text-sm text-[#645B50] max-w-2xl leading-relaxed">
            एक बार सहेजा गया डेटा और ऐप फ़ाइलें आपकी इसी मशीन पर Service Worker कैश में सुरक्षित रहती हैं — इसे होम-स्क्रीन ऐप की तरह इंस्टॉल करें।
          </p>
        </div>

        <div className="inline-flex items-center gap-2 text-xs font-medium shrink-0">
          {isOffline ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md text-[#1B6B46]">
              <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>वर्तमान स्थिति: ऑफ़लाइन मोड (स्थानीय)</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF8F4] border border-[#B83B1D]/50 rounded-md text-[#B83B1D]">
              <Wifi className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>वर्तमान स्थिति: ऑनलाइन मोड सक्रिय</span>
            </span>
          )}
        </div>
      </div>

      {/* Installable PWA & Service Worker Status Strip */}
      <div className="mt-5 p-4 sm:p-5 bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] rounded-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[#1C1814] dark:text-[#F4EFE6]">
            होम-स्क्रीन ऐप (Installable PWA) व Service Worker ऑफ़लाइन कैश
          </p>
          <p className="text-xs text-[#645B50] dark:text-[#B8ADA0] leading-relaxed max-w-2xl">
            Manifest और Service Worker (`panchang-sw.js`) ऐप शेल, देवनागरी फ़ॉन्ट और मुख्य संसाधनों को स्थानीय कैश में सहेजते हैं ताकि बिना इंटरनेट के भी दैनिक पंचांग, कुंडली, दशा व आरती संग्रह तुरंत खुल सकें।
          </p>
        </div>
        <div className="shrink-0">
          <PWAInstallButton variant="panel" />
        </div>
      </div>

      {feedbackHi && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 px-4 py-2.5 bg-[#FAF8F4] border border-[#1B6B46]/40 rounded-md text-xs font-medium text-[#1B6B46] flex items-center gap-2"
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedbackHi}</span>
        </div>
      )}

      {/* Main 2-Column Layout: Connection Mode (7) + Local Machine Cache Storage (5) */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 Columns: Mode Selector & Strict Controls */}
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 flex flex-col justify-between space-y-6">
          <div>
            <p className="text-xs font-semibold text-[#1C1814]">
              1. डेटा संचालन मोड चुनें
            </p>
            <p className="mt-1 text-xs text-[#645B50] leading-relaxed">
              सूर्य पंचांग की संपूर्ण खगोलीय गणनाएँ (पंचांग, मुहूर्त, कुंडली, दशा, गोचर, अष्टकवर्ग, गुण मिलान) सदैव 100% ऑफ़लाइन चलती हैं। यह सेटिंग अतिरिक्त वैदिक व्याख्याओं व मंत्रों के लिए ऑनलाइन सेवा को नियंत्रित करती है।
            </p>

            {/* Two Mode Option Cards */}
            <div
              role="radiogroup"
              aria-label="ऑफ़लाइन या ऑनलाइन मोड चुनें"
              className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={isOffline}
                onClick={() => handleSelectMode('offline')}
                className={`p-4 rounded-lg border text-left transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                  isOffline
                    ? 'bg-[#FAF8F4] border-[#1B6B46]'
                    : 'bg-[#FFFFFF] border-[#E4DDD1] hover:border-[#B83B1D]/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <WifiOff
                      className={`w-4 h-4 shrink-0 ${
                        isOffline ? 'text-[#1B6B46]' : 'text-[#645B50]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-semibold text-[#1C1814]">
                      ऑफ़लाइन मोड (अनुशंसित)
                    </span>
                  </div>
                  <span
                    aria-hidden="true"
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                      isOffline
                        ? 'border-[#1B6B46] bg-[#1B6B46] text-[#FAF8F4]'
                        : 'border-[#C8BCA8]'
                    }`}
                  >
                    {isOffline && <Check className="w-2.5 h-2.5" />}
                  </span>
                </div>
                <p className="text-xs text-[#645B50] leading-relaxed">
                  कोई ऑनलाइन अनुरोध नहीं भेजा जाएगा। पहले से सहेजा गया डेटा और अंतर्निर्मित वैदिक ग्रंथ-कोश सीधे आपकी मशीन से तुरंत लोड होता है।
                </p>
                <span className="text-[11px] font-medium text-[#1B6B46]">
                  शून्य टोकन उपयोग · पूर्ण स्थानीय गति
                </span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={isOnline}
                onClick={() => handleSelectMode('online')}
                className={`p-4 rounded-lg border text-left transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                  isOnline
                    ? 'bg-[#FAF8F4] border-[#B83B1D]'
                    : 'bg-[#FFFFFF] border-[#E4DDD1] hover:border-[#B83B1D]/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Wifi
                      className={`w-4 h-4 shrink-0 ${
                        isOnline ? 'text-[#B83B1D]' : 'text-[#645B50]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-semibold text-[#1C1814]">
                      ऑनलाइन मोड (मांग पर)
                    </span>
                  </div>
                  <span
                    aria-hidden="true"
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                      isOnline
                        ? 'border-[#B83B1D] bg-[#B83B1D] text-[#FAF8F4]'
                        : 'border-[#C8BCA8]'
                    }`}
                  >
                    {isOnline && <Check className="w-2.5 h-2.5" />}
                  </span>
                </div>
                <p className="text-xs text-[#645B50] leading-relaxed">
                  पहले मशीन के स्थानीय कैश से डेटा जाँचा जाता है। यदि डेटा स्थानीय रूप से उपलब्ध न हो, तभी एक बार ऑनलाइन लाकर मशीन पर सहेज दिया जाता है।
                </p>
                <span className="text-[11px] font-medium text-[#B83B1D]">
                  एक बार लोड · फिर सदा ऑफ़लाइन उपलब्ध
                </span>
              </button>
            </div>
          </div>

          {/* Fine-grained Manual Control when Online Mode is active */}
          <div className="pt-5 border-t border-[#E4DDD1]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#1C1814]">
                  2. केवल बटन दबाने पर ही ऑनलाइन लोड करें (अतिरिक्त बचत)
                </p>
                <p className="mt-1 text-xs text-[#645B50] leading-relaxed">
                  ऑनलाइन मोड चालू होने पर भी कोई कार्ड अपने-आप अनुरोध नहीं भेजेगा — केवल जब आप स्वयं “ऑनलाइन प्राप्त करें” बटन दबाएँगे, तभी ऑनलाइन सेवा चलेगी।
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.onlineManualOnly}
                disabled={isOffline}
                onClick={() => setOnlineManualOnly(!settings.onlineManualOnly)}
                className={`px-3.5 py-2 min-h-[36px] text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  isOffline
                    ? 'bg-[#F3EFE7] text-[#645B50] border-[#E4DDD1] opacity-60 cursor-not-allowed'
                    : settings.onlineManualOnly
                    ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814] cursor-pointer'
                    : 'bg-[#FAF8F4] text-[#1C1814] border-[#E4DDD1] hover:border-[#B83B1D] cursor-pointer'
                }`}
              >
                {settings.onlineManualOnly ? 'सक्रिय (केवल क्लिक पर)' : 'निष्क्रिय (स्वतः 1 बार)'}
              </button>
            </div>
          </div>

          {/* Offline-First Guarantee Note */}
          <div className="p-3.5 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md flex items-start gap-2.5 text-xs text-[#645B50]">
            <ShieldCheck className="w-4 h-4 text-[#1B6B46] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong className="text-[#1C1814]">स्थानीय प्राथमिकता नियम:</strong> किसी भी विषय (मंत्र, तिथि विवेचन, योग-करण बोध, खगोल तथ्य या कुंडली फल) का डेटा एक बार आपकी मशीन पर सहेजे जाने के बाद, पृष्ठ रीफ़्रेश करने या दोबारा खोलने पर वह सीधे स्थानीय सिस्टम से लोड होता है।
            </p>
          </div>
        </div>

        {/* Right 5 Columns: Local Machine Cache Inventory & Clear Controls */}
        <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[#E4DDD1]">
              <div className="flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[#1C1814]">
                  मशीन पर सहेजा गया स्थानीय कैश
                </h3>
              </div>
              <span className="font-mono text-xs tabular-nums text-[#645B50]">
                {cacheStats.totalItems} प्रविष्टियाँ · {formatBytesHi(cacheStats.totalBytes)}
              </span>
            </div>

            <ul className="mt-4 divide-y divide-[#E4DDD1]">
              {ALL_CACHE_NAMESPACES.map((ns) => {
                const count = cacheStats.byNamespace[ns];
                return (
                  <li
                    key={ns}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Database
                        className="w-3.5 h-3.5 text-[#645B50] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-[#1C1814] truncate">
                        {CACHE_NAMESPACE_LABELS_HI[ns]}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-mono tabular-nums font-medium text-[#645B50]">
                        {count} सहेजे
                      </span>
                      {count > 0 && (
                        <button
                          type="button"
                          onClick={() => handleClearNamespace(ns)}
                          title="इस श्रेणी का कैश साफ़ करें"
                          aria-label={`${CACHE_NAMESPACE_LABELS_HI[ns]} का कैश साफ़ करें`}
                          className="text-[11px] text-[#9F2B2B] hover:underline cursor-pointer"
                        >
                          हटाएँ
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Clear All Cache Action with Inline Confirmation */}
          <div className="pt-4 border-t border-[#E4DDD1]">
            {!confirmClearAll ? (
              <button
                type="button"
                disabled={cacheStats.totalItems === 0}
                onClick={() => setConfirmClearAll(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#9F2B2B] hover:text-[#9F2B2B] text-[#1C1814] rounded-md transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>संपूर्ण स्थानीय कैश साफ़ करें</span>
              </button>
            ) : (
              <div className="p-3 bg-[#FAF8F4] border border-[#9F2B2B]/40 rounded-md space-y-2.5">
                <p className="text-xs text-[#1C1814]">
                  क्या आप मशीन पर सहेजी गई सभी {cacheStats.totalItems} स्थानीय प्रविष्टियाँ हटाना चाहते हैं? (आपका जन्म विवरण, जर्नल और साधना प्रगति सुरक्षित रहेगी।)
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="px-3 py-1.5 text-xs font-medium bg-[#9F2B2B] hover:bg-[#7E2121] text-[#FAF8F4] rounded transition-colors cursor-pointer"
                  >
                    हाँ, साफ़ करें
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="px-3 py-1.5 text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] text-[#1C1814] rounded transition-colors cursor-pointer"
                  >
                    रद्द करें
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live Recharts Usage Analytics Dashboard (API vs Offline Cache) */}
      <UsageAnalyticsDashboard />
    </section>
  );
};
