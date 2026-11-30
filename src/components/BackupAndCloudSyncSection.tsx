import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  FileJson,
  Globe,
  LogIn,
  LogOut,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useAppSettings } from '../context/AppSettingsContext';
import { useCloudSync } from '../context/CloudSyncContext';
import {
  AppLanguageMode,
  LANGUAGE_MODE_META,
  pickLang,
} from '../lib/i18n';
import {
  SuryaBackupPayload,
  applyBackupPayloadToLocal,
  buildBackupPayloadFromLocal,
  downloadBackupJsonFile,
  getBackupSummaryCounts,
  parseAndValidateBackupJson,
} from '../lib/backupAndSync';

function formatIsoTimeHi(iso: string | null): string {
  if (!iso) return 'अभी तक नहीं';
  try {
    return new Date(iso).toLocaleString('hi-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const BackupAndCloudSyncSection: React.FC = () => {
  const { languageMode, setLanguageMode } = useAppSettings();
  const {
    user,
    authReady,
    isSigningIn,
    isSyncing,
    lastSyncedAt,
    cloudMeta,
    syncNoticeHi,
    syncErrorHi,
    signInWithGoogle,
    signOutUser,
    pushToCloud,
    pullFromCloud,
  } = useCloudSync();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [localFeedback, setLocalFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    filename: string;
    payload: SuryaBackupPayload;
  } | null>(null);

  const localCounts = useMemo(
    () => getBackupSummaryCounts(buildBackupPayloadFromLocal()),
    []
  );

  const handleExportJson = () => {
    try {
      downloadBackupJsonFile();
      setLocalFeedback({
        type: 'success',
        text: pickLang(
          languageMode,
          'संपूर्ण JSON बैकअप फ़ाइल सफलतापूर्वक डाउनलोड हो गई।',
          'Full JSON backup file downloaded successfully.',
          'Sampurna JSON backup file download ho gayi.'
        ),
      });
    } catch {
      setLocalFeedback({
        type: 'error',
        text: 'JSON बैकअप निर्यात करने में त्रुटि आई।',
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLocalFeedback(null);

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const validated = parseAndValidateBackupJson(text);
        setPendingImport({ filename: file.name, payload: validated });
      } catch (err) {
        setPendingImport(null);
        setLocalFeedback({
          type: 'error',
          text:
            err instanceof Error
              ? err.message
              : 'बैकअप फ़ाइल पढ़ने में त्रुटि आई।',
        });
      }
    };
    reader.onerror = () => {
      setLocalFeedback({
        type: 'error',
        text: 'फ़ाइल पढ़ने में समस्या आई। कृपया पुनः प्रयास करें।',
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    applyBackupPayloadToLocal(pendingImport.payload);
    setPendingImport(null);
    setLocalFeedback({
      type: 'success',
      text: pickLang(
        languageMode,
        'बैकअप सफलतापूर्वक पुनर्स्थापित हो गया। पृष्ठ रीलोड हो रहा है…',
        'Backup restored successfully. Reloading workspace…',
        'Backup restore ho gaya. Page reload ho raha hai…'
      ),
    });
    window.setTimeout(() => {
      window.location.reload();
    }, 850);
  };

  const pendingCounts = pendingImport
    ? getBackupSummaryCounts(pendingImport.payload)
    : null;

  return (
    <section
      id="backup-cloud-sync"
      aria-labelledby="backup-cloud-sync-heading"
      className="space-y-6 scroll-mt-24"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1] dark:border-[#362E26]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D] dark:text-[#E2623D]">
            {pickLang(
              languageMode,
              'ऐप सेटिंग्स · भाषा, JSON बैकअप एवं सुरक्षित क्लाउड सिंक',
              'App Settings · Language, JSON Backup & Cloud Sync',
              'App Settings · Bhasha, JSON Backup & Cloud Sync'
            )}
          </p>
          <h2
            id="backup-cloud-sync-heading"
            className="font-display text-2xl sm:text-3xl text-[#1C1814] dark:text-[#F4EFE6] mt-1"
          >
            {pickLang(
              languageMode,
              'भाषा, बैकअप एवं क्रॉस-डिवाइस क्लाउड सिंक',
              'Language, Backup & Cross-Device Cloud Sync',
              'Language, Backup & Cross-Device Cloud Sync'
            )}
          </h2>
          <p className="mt-1.5 text-sm text-[#645B50] dark:text-[#B8ADA0] max-w-2xl leading-relaxed">
            {pickLang(
              languageMode,
              'अपनी पसंद की भाषा चुनें, संपूर्ण परिवार कुंडली व साधना डेटा का JSON बैकअप रखें या Google खाते से सभी उपकरणों पर सुरक्षित सिंक करें।',
              'Switch between Hindi, English, or Hinglish, export/restore a complete JSON backup, or sync profiles, Sadhana streaks, and journals across devices.',
              'Apni pasand ki language chunein, family Kundali aur Sadhana data ka JSON backup rakhein ya Google account se sabhi devices par sync karein.'
            )}
          </p>
        </div>
      </div>

      {/* 1. Language Switcher Panel (Hindi / English / Hinglish) */}
      <div className="bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] rounded-lg p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[#1C1814] dark:text-[#F4EFE6]">
            {pickLang(
              languageMode,
              '१. ऐप प्रदर्शन भाषा (हिन्दी / English / Hinglish)',
              '1. Interface Language (Hindi / English / Hinglish)',
              '1. App Display Language (Hindi / English / Hinglish)'
            )}
          </h3>
        </div>
        <p className="mt-1 text-xs text-[#645B50] dark:text-[#B8ADA0]">
          {pickLang(
            languageMode,
            'शीर्ष पट्टी, उप-विभाग, ब्रेडक्रम्ब और मुख्य बटन तुरंत चुनी गई भाषा में बदल जाते हैं। आप शीर्ष बार से भी १-क्लिक में भाषा बदल सकते हैं।',
            'Top navigation, sub-tabs, breadcrumbs, and primary actions switch immediately. You can also toggle language with 1 click from the top header.',
            'Top navigation, sub-tabs aur main controls turant chuni hui language mein badal jaate hain.'
          )}
        </p>

        <div
          role="radiogroup"
          aria-label="ऐप भाषा चुनें"
          className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          {(['hi', 'en', 'hinglish'] as AppLanguageMode[]).map((mode) => {
            const meta = LANGUAGE_MODE_META[mode];
            const selected = languageMode === mode;
            return (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setLanguageMode(mode)}
                className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                  selected
                    ? 'bg-[#FAF8F4] dark:bg-[#26201A] border-[#B83B1D] dark:border-[#E2623D]'
                    : 'bg-[#FFFFFF] dark:bg-[#1D1814] border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#1C1814] dark:text-[#F4EFE6]">
                    {meta.label}
                  </span>
                  <span
                    className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded border ${
                      selected
                        ? 'bg-[#B83B1D] text-[#FAF8F4] border-[#B83B1D]'
                        : 'bg-[#F3EFE7] dark:bg-[#26201A] text-[#645B50] dark:text-[#B8ADA0] border-[#E4DDD1] dark:border-[#362E26]'
                    }`}
                  >
                    {meta.shortBadge}
                  </span>
                </div>
                <p className="text-xs text-[#645B50] dark:text-[#B8ADA0] leading-relaxed">
                  {meta.descHi}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Two-Column Split: Firebase Cloud Sync (7) + Local JSON Backup & Restore (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Cloud Sync Panel */}
        <div className="lg:col-span-7 bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] rounded-lg p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Cloud className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#1C1814] dark:text-[#F4EFE6]">
                    {pickLang(
                      languageMode,
                      '२. सुरक्षित क्लाउड सिंक (Firebase Auth + Firestore)',
                      '2. Cross-Device Cloud Sync (Google Account)',
                      '2. Surakshit Cloud Sync (Google Account)'
                    )}
                  </h3>
                </div>
                <p className="mt-1 text-xs text-[#645B50] dark:text-[#B8ADA0] leading-relaxed">
                  {pickLang(
                    languageMode,
                    'अपनी परिवार कुंडलियाँ, साधना प्रगति, दैनंदिनी, कस्टम व्रत और होमपेज सेटिंग्स को अपने निजी क्लाउड वॉल्ट में सहेजें और किसी भी फ़ोन या लैपटॉप पर प्राप्त करें।',
                    'Securely store your family Kundali profiles, Sadhana streaks, Vedic journals, custom Vrats, and preferences in your private cloud vault.',
                    'Apni family Kundali, Sadhana progress, journal aur custom Vrats ko apne private cloud vault mein save karein.'
                  )}
                </p>
              </div>
            </div>

            {!authReady ? (
              <p className="text-xs text-[#645B50] dark:text-[#B8ADA0]">
                क्लाउड कनेक्शन जाँचा जा रहा है…
              </p>
            ) : !user ? (
              <div className="p-4 bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] rounded-md space-y-3">
                <p className="text-xs text-[#1C1814] dark:text-[#F4EFE6] leading-relaxed">
                  {pickLang(
                    languageMode,
                    'क्लाउड सिंक पूर्णतः वैकल्पिक है — आपका सभी डेटा बिना लॉग-इन के भी इस उपकरण पर ऑफ़लाइन सुरक्षित रहता है।',
                    'Cloud Sync is completely optional — your data always works 100% offline on this device without signing in.',
                    'Cloud Sync optional hai — bina login ke bhi aapka data is device par offline safe rehta hai.'
                  )}
                </p>
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => void signInWithGoogle()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] disabled:opacity-55 text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isSigningIn
                      ? 'लॉग-इन हो रहा है…'
                      : pickLang(
                          languageMode,
                          'Google खाते से लॉग-इन करें',
                          'Sign in with Google',
                          'Google se Sign-in karein'
                        )}
                  </span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Signed-in User Bar */}
                <div className="p-3.5 bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] rounded-md flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1C1814] dark:text-[#F4EFE6] truncate">
                      {user.displayName || 'सूर्य पंचांग उपयोगकर्ता'}
                    </p>
                    <p className="text-[11px] text-[#645B50] dark:text-[#B8ADA0] truncate">
                      {user.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] text-[#1C1814] dark:text-[#F4EFE6] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{pickLang(languageMode, 'लॉग-आउट', 'Sign Out', 'Sign Out')}</span>
                  </button>
                </div>

                {/* Cloud Vault Metadata */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="p-3 bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] rounded-md">
                    <p className="text-[11px] text-[#645B50] dark:text-[#B8ADA0]">क्लाउड प्रोफ़ाइल</p>
                    <p className="mt-0.5 font-mono text-base font-semibold text-[#1C1814] dark:text-[#F4EFE6]">
                      {cloudMeta ? cloudMeta.counts.profilesCount : 0}
                    </p>
                  </div>
                  <div className="p-3 bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] rounded-md">
                    <p className="text-[11px] text-[#645B50] dark:text-[#B8ADA0]">दैनिंदिनी लेख</p>
                    <p className="mt-0.5 font-mono text-base font-semibold text-[#1C1814] dark:text-[#F4EFE6]">
                      {cloudMeta
                        ? cloudMeta.counts.journalCount +
                          cloudMeta.counts.dashaReflectionsCount
                        : 0}
                    </p>
                  </div>
                  <div className="p-3 bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] rounded-md">
                    <p className="text-[11px] text-[#645B50] dark:text-[#B8ADA0]">कस्टम व्रत</p>
                    <p className="mt-0.5 font-mono text-base font-semibold text-[#1C1814] dark:text-[#F4EFE6]">
                      {cloudMeta ? cloudMeta.counts.customVratsCount : 0}
                    </p>
                  </div>
                  <div className="p-3 bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] rounded-md">
                    <p className="text-[11px] text-[#645B50] dark:text-[#B8ADA0]">अंतिम सिंक</p>
                    <p className="mt-0.5 text-[11px] font-medium text-[#1C1814] dark:text-[#F4EFE6] truncate">
                      {formatIsoTimeHi(cloudMeta?.updatedAtIso ?? lastSyncedAt)}
                    </p>
                  </div>
                </div>

                {/* Push & Pull Buttons */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={() => void pushToCloud()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] disabled:opacity-55 text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <CloudUpload className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {isSyncing
                        ? 'सिंक हो रहा है…'
                        : pickLang(
                            languageMode,
                            'क्लाउड में सहेजें (Push)',
                            'Save to Cloud (Push)',
                            'Cloud mein Save karein'
                          )}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={isSyncing || !cloudMeta}
                    onClick={() => void pullFromCloud()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-medium bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] disabled:opacity-50 text-[#1C1814] dark:text-[#F4EFE6] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <CloudDownload className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
                    <span>
                      {pickLang(
                        languageMode,
                        'क्लाउड से पुनर्स्थापित करें (Pull)',
                        'Restore from Cloud (Pull)',
                        'Cloud se Restore karein'
                      )}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {syncNoticeHi && (
              <div
                role="status"
                aria-live="polite"
                className="p-3 bg-[#FAF8F4] dark:bg-[#26201A] border border-[#1B6B46]/40 rounded-md text-xs text-[#1B6B46] dark:text-[#45C486] flex items-center gap-2"
              >
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{syncNoticeHi}</span>
              </div>
            )}

            {syncErrorHi && (
              <div
                role="alert"
                className="p-3 bg-[#FAF8F4] dark:bg-[#26201A] border border-[#9F2B2B]/40 rounded-md text-xs text-[#9F2B2B] dark:text-[#F07373] flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{syncErrorHi}</span>
              </div>
            )}
          </div>

          <div className="p-3 bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] rounded-md flex items-start gap-2.5 text-xs text-[#645B50] dark:text-[#B8ADA0]">
            <ShieldCheck className="w-4 h-4 text-[#1B6B46] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              आपका क्लाउड वॉल्ट केवल आपके सत्यापित Google UID से ही पढ़ा या लिखा जा सकता है। कोई अन्य उपयोगकर्ता आपकी कुंडली या दैनंदिनी नहीं देख सकता।
            </p>
          </div>
        </div>

        {/* Local JSON Export / Import Card */}
        <div className="lg:col-span-5 bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] rounded-lg p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <FileJson className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[#1C1814] dark:text-[#F4EFE6]">
                {pickLang(
                  languageMode,
                  '३. ऑफ़लाइन JSON बैकअप व पुनर्स्थापन',
                  '3. Offline JSON Backup & Restore',
                  '3. Offline JSON Backup & Restore'
                )}
              </h3>
            </div>

            <p className="text-xs text-[#645B50] dark:text-[#B8ADA0] leading-relaxed">
              {pickLang(
                languageMode,
                'बिना किसी खाते के अपने संपूर्ण डेटा की एक .json फ़ाइल सहेजें और नए फ़ोन या ब्राउज़र में १-क्लिक में वापस लाएँ।',
                'Download a portable .json archive of your profiles, journals, Sadhana streaks, and settings, and restore it on any browser offline.',
                'Bina account ke apne poore data ki .json file download karein aur kisi bhi browser mein 1-click mein restore karein.'
              )}
            </p>

            {/* Current Local Data Summary */}
            <div className="p-3.5 bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] rounded-md text-xs space-y-1.5">
              <p className="font-semibold text-[#1C1814] dark:text-[#F4EFE6]">
                इस उपकरण पर वर्तमान डेटा:
              </p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[#645B50] dark:text-[#B8ADA0]">
                <span>कुंडली प्रोफ़ाइल: <strong className="font-mono text-[#1C1814] dark:text-[#F4EFE6]">{localCounts.profilesCount}</strong></span>
                <span>साझेदार प्रोफ़ाइल: <strong className="font-mono text-[#1C1814] dark:text-[#F4EFE6]">{localCounts.partnersCount}</strong></span>
                <span>दैनिंदिनी व चिंतन: <strong className="font-mono text-[#1C1814] dark:text-[#F4EFE6]">{localCounts.journalCount + localCounts.dashaReflectionsCount}</strong></span>
                <span>कस्टम व्रत स्मरण: <strong className="font-mono text-[#1C1814] dark:text-[#F4EFE6]">{localCounts.customVratsCount}</strong></span>
                <span>पसंदीदा भक्ति पाठ: <strong className="font-mono text-[#1C1814] dark:text-[#F4EFE6]">{localCounts.bhaktiFavoritesCount}</strong></span>
                <span>शिशु नाम सूची: <strong className="font-mono text-[#1C1814] dark:text-[#F4EFE6]">{localCounts.babyNamesCount}</strong></span>
              </div>
            </div>

            {/* Export / Import Actions */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleExportJson}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-medium bg-[#1C1814] hover:bg-[#332C25] dark:bg-[#F4EFE6] dark:text-[#14110E] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {pickLang(
                    languageMode,
                    'JSON बैकअप डाउनलोड करें (.json)',
                    'Download JSON Backup (.json)',
                    'JSON Backup Download karein'
                  )}
                </span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-medium bg-[#FAF8F4] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] text-[#1C1814] dark:text-[#F4EFE6] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
                <span>
                  {pickLang(
                    languageMode,
                    'JSON बैकअप फ़ाइल से पुनर्स्थापित करें',
                    'Restore from JSON Backup File',
                    'JSON File se Restore karein'
                  )}
                </span>
              </button>
            </div>

            {/* Import Preview Confirmation */}
            {pendingImport && pendingCounts && (
              <div className="p-3.5 bg-[#FAF8F4] dark:bg-[#26201A] border border-[#B83B1D]/50 rounded-md space-y-2.5 text-xs">
                <p className="font-semibold text-[#1C1814] dark:text-[#F4EFE6]">
                  फ़ाइल मान्य है: {pendingImport.filename}
                </p>
                <p className="text-[#645B50] dark:text-[#B8ADA0]">
                  इसमें {pendingCounts.profilesCount} कुंडली प्रोफ़ाइल,{' '}
                  {pendingCounts.journalCount + pendingCounts.dashaReflectionsCount} दैनंदिनी लेख,{' '}
                  {pendingCounts.customVratsCount} कस्टम व्रत व सभी सेटिंग्स हैं।
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmImport}
                    className="px-3.5 py-1.5 min-h-[34px] font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md cursor-pointer whitespace-nowrap"
                  >
                    हाँ, पुनर्स्थापित करें
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingImport(null)}
                    className="px-3 py-1.5 min-h-[34px] font-medium bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] text-[#645B50] dark:text-[#B8ADA0] rounded-md cursor-pointer whitespace-nowrap"
                  >
                    रद्द करें
                  </button>
                </div>
              </div>
            )}

            {localFeedback && (
              <p
                role="status"
                className={`text-xs font-medium ${
                  localFeedback.type === 'success'
                    ? 'text-[#1B6B46] dark:text-[#45C486]'
                    : 'text-[#9F2B2B] dark:text-[#F07373]'
                }`}
              >
                {localFeedback.text}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
