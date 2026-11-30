import React, { useState } from 'react';
import { CheckCircle2, Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'panel';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    if (variant === 'panel') {
      return (
        <div className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#FAF8F4] dark:bg-[#26201A] border border-[#1B6B46]/40 rounded-md text-[#1B6B46] dark:text-[#45C486]">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>ऐप पहले से होम-स्क्रीन पर इंस्टॉल है (Standalone PWA)</span>
        </div>
      );
    }
    return null;
  }

  const handleTrigger = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  if (variant === 'compact' && !isInstallable && !isIOS) {
    return null;
  }

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={() => void handleTrigger()}
          title="सूर्य पंचांग को होम-स्क्रीन ऐप (PWA) के रूप में इंस्टॉल करें"
          className="inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[38px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden xl:inline">ऐप इंस्टॉल करें</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleTrigger()}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-semibold bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
        >
          <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {isInstallable
              ? 'होम-स्क्रीन पर ऐप इंस्टॉल करें'
              : isIOS
              ? 'iPhone / iPad पर इंस्टॉल विधि देखें'
              : 'होम-स्क्रीन इंस्टॉलेशन विधि देखें'}
          </span>
        </button>
      )}

      {showGuideModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-md bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] rounded-lg p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E4DDD1] dark:border-[#362E26]">
              <div>
                <p className="text-xs font-medium text-[#B83B1D] dark:text-[#E2623D]">
                  सूर्य पंचांग · ऑफ़लाइन ऐप (PWA)
                </p>
                <h3
                  id="pwa-install-guide-title"
                  className="font-display text-xl text-[#1C1814] dark:text-[#F4EFE6] mt-0.5"
                >
                  होम-स्क्रीन पर ऐप जोड़ें
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="बंद करें"
                className="p-1.5 rounded-md text-[#645B50] hover:text-[#1C1814] dark:text-[#B8ADA0] dark:hover:text-[#F4EFE6] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-[#1C1814] dark:text-[#F4EFE6] leading-relaxed list-decimal list-inside">
                <li>
                  Safari ब्राउज़र के नीचे{' '}
                  <strong className="inline-flex items-center gap-1 font-semibold">
                    <Share className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                    Share
                  </strong>{' '}
                  बटन पर टैप करें।
                </li>
                <li>
                  नीचे स्क्रॉल करके <strong>“Add to Home Screen”</strong> चुनें।
                </li>
                <li>
                  ऊपर दाईं ओर <strong>“Add”</strong> दबाएँ — सूर्य पंचांग पूर्ण ऑफ़लाइन ऐप की तरह खुलेगा।
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm text-[#1C1814] dark:text-[#F4EFE6] leading-relaxed list-decimal list-inside">
                <li>
                  ब्राउज़र के एड्रेस बार (दाईं ओर) में <strong>Install / ऐप इंस्टॉल</strong> आइकन या मेनू (⋮) खोलें।
                </li>
                <li>
                  <strong>“Install Surya Panchang”</strong> या{' '}
                  <strong>“Add to Home screen”</strong> चुनें।
                </li>
                <li>
                  इंस्टॉल होने के बाद बिना इंटरनेट के भी दैनिक पंचांग, कुंडली, दशा और पूजा-पाठ संग्रह खुलेंगे।
                </li>
              </ol>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="px-4 py-2 min-h-[38px] text-xs font-medium bg-[#1C1814] hover:bg-[#332C26] text-[#FAF8F4] rounded-md transition-colors cursor-pointer"
              >
                ठीक है
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineConnectivityBanner: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-18 md:bottom-4 left-4 z-40 inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#1C1814] dark:bg-[#2B1D17] border border-[#E4A84B]/60 text-[#FAF8F4] text-xs font-medium shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#E4A84B] shrink-0" aria-hidden="true" />
      <span>ऑफ़लाइन स्थिति — सहेजा गया पंचांग व ऐप कैश सक्रिय है</span>
    </div>
  );
};
