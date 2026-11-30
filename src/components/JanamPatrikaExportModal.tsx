import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  ImageDown,
  Loader2,
  X,
} from 'lucide-react';
import { AshtakavargaReport } from '../lib/ashtakavarga';
import {
  DEFAULT_JANAM_PATRIKA_SECTIONS,
  JANAM_PATRIKA_SECTION_META,
  JanamPatrikaSectionKey,
  JanamPatrikaSectionsConfig,
  RenderedPatrikaPage,
  buildJanamPatrikaFilename,
  buildJanamPatrikaPdfBlob,
  downloadCompleteJanamPatrikaPdf,
  renderJanamPatrikaPages,
} from '../lib/janamPatrikaPdfExporter';
import {
  KundaliExportChartStyle,
  KundaliExportFormat,
  downloadKundaliReport,
  triggerFileDownload,
} from '../lib/kundaliReportExporter';
import { KundaliYogasReport } from '../lib/kundaliYogas';
import { KundaliData, KundaliDoshReport } from '../lib/vedicKundali';
import { VimshottariResult } from '../lib/vimshottariDasha';

interface JanamPatrikaExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  kundali: KundaliData;
  initialChartStyle?: KundaliExportChartStyle;
  gotra?: string;
  doshReport?: KundaliDoshReport;
  yogasReport?: KundaliYogasReport;
  dasha?: VimshottariResult;
  ashtakavarga?: AshtakavargaReport;
}

export const JanamPatrikaExportModal: React.FC<JanamPatrikaExportModalProps> = ({
  isOpen,
  onClose,
  kundali,
  initialChartStyle = 'north',
  gotra: initialGotra = '',
  doshReport,
  yogasReport,
  dasha,
  ashtakavarga,
}) => {
  const [chartStyle, setChartStyle] = useState<KundaliExportChartStyle>(initialChartStyle);
  const [gotraInput, setGotraInput] = useState(initialGotra);
  const [sections, setSections] = useState<JanamPatrikaSectionsConfig>(
    DEFAULT_JANAM_PATRIKA_SECTIONS
  );

  const [isBusy, setIsBusy] = useState(false);
  const [busyMode, setBusyMode] = useState<'full-pdf' | 'preview' | 'quick-pdf' | 'quick-png' | null>(
    null
  );
  const [progress, setProgress] = useState<{
    current: number;
    total: number;
    labelHi: string;
  } | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    textHi: string;
  } | null>(null);

  // In-modal multi-page preview state
  const [previewPages, setPreviewPages] = useState<RenderedPatrikaPage[] | null>(null);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [activePreviewIdx, setActivePreviewIdx] = useState(0);

  useEffect(() => {
    setChartStyle(initialChartStyle);
  }, [initialChartStyle]);

  useEffect(() => {
    setGotraInput(initialGotra);
  }, [initialGotra]);

  // Clear preview if profile or configuration changes
  useEffect(() => {
    setPreviewPages(null);
    setPreviewUrls([]);
    setActivePreviewIdx(0);
  }, [kundali.birthDateStr, kundali.birthTimeStr, kundali.city.id, chartStyle, gotraInput, sections]);

  // Escape key dismissal
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBusy) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isBusy, onClose]);

  const selectedCount = useMemo(
    () => JANAM_PATRIKA_SECTION_META.filter((m) => sections[m.key]).length,
    [sections]
  );

  if (!isOpen) return null;

  const toggleSection = (key: JanamPatrikaSectionKey) => {
    setSections((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      const count = Object.values(next).filter(Boolean).length;
      if (count === 0) return prev; // Keep at least 1 chapter selected
      return next;
    });
  };

  const handleSelectAll = () => {
    setSections({ ...DEFAULT_JANAM_PATRIKA_SECTIONS });
  };

  const handleDownloadFullPdf = async () => {
    setIsBusy(true);
    setBusyMode('full-pdf');
    setFeedback(null);
    setProgress({ current: 1, total: selectedCount, labelHi: 'जन्म पत्रिका तैयार हो रही है…' });

    try {
      // Reuse already-rendered preview pages if available for instant download
      if (previewPages && previewPages.length === selectedCount) {
        const blob = buildJanamPatrikaPdfBlob(previewPages);
        const filename = buildJanamPatrikaFilename(kundali);
        triggerFileDownload(blob, filename);
        setFeedback({
          type: 'success',
          textHi: `संपूर्ण जन्म पत्रिका (${previewPages.length} पृष्ठ PDF) डाउनलोड हो गई।`,
        });
      } else {
        const res = await downloadCompleteJanamPatrikaPdf({
          kundali,
          chartStyle,
          gotra: gotraInput,
          sections,
          doshReport,
          yogasReport,
          dasha,
          ashtakavarga,
          onProgress: (current, total, labelHi) =>
            setProgress({ current, total, labelHi }),
        });
        setFeedback({
          type: 'success',
          textHi: `संपूर्ण जन्म पत्रिका (${res.pageCount} पृष्ठ PDF) डाउनलोड हो गई।`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        textHi:
          err instanceof Error
            ? err.message
            : 'जन्म पत्रिका PDF बनाने में त्रुटि आई। कृपया पुनः प्रयास करें।',
      });
    } finally {
      setIsBusy(false);
      setBusyMode(null);
      setProgress(null);
    }
  };

  const handleGeneratePreview = async () => {
    setIsBusy(true);
    setBusyMode('preview');
    setFeedback(null);
    setProgress({ current: 1, total: selectedCount, labelHi: 'पूर्वावलोकन पृष्ठ तैयार हो रहे हैं…' });

    try {
      const rendered = await renderJanamPatrikaPages({
        kundali,
        chartStyle,
        gotra: gotraInput,
        sections,
        doshReport,
        yogasReport,
        dasha,
        ashtakavarga,
        onProgress: (current, total, labelHi) =>
          setProgress({ current, total, labelHi }),
      });

      const urls = rendered.map((p) => p.canvas.toDataURL('image/jpeg', 0.85));
      setPreviewPages(rendered);
      setPreviewUrls(urls);
      setActivePreviewIdx(0);
    } catch (err) {
      setFeedback({
        type: 'error',
        textHi:
          err instanceof Error
            ? err.message
            : 'पूर्वावलोकन बनाने में त्रुटि आई। कृपया पुनः प्रयास करें।',
      });
    } finally {
      setIsBusy(false);
      setBusyMode(null);
      setProgress(null);
    }
  };

  const handleQuickSinglePageExport = async (format: KundaliExportFormat) => {
    setIsBusy(true);
    setBusyMode(format === 'pdf' ? 'quick-pdf' : 'quick-png');
    setFeedback(null);
    try {
      await downloadKundaliReport(kundali, format, chartStyle);
      setFeedback({
        type: 'success',
        textHi:
          format === 'pdf'
            ? 'संक्षिप्त १-पृष्ठ PDF डाउनलोड हो गई।'
            : 'संक्षिप्त १-पृष्ठ PNG छवि डाउनलोड हो गई।',
      });
    } catch {
      setFeedback({
        type: 'error',
        textHi: 'संक्षिप्त रिपोर्ट डाउनलोड करने में त्रुटि आई।',
      });
    } finally {
      setIsBusy(false);
      setBusyMode(null);
    }
  };

  const isPreviewMode = previewPages !== null && previewUrls.length > 0;
  const currentPreviewPage = isPreviewMode ? previewPages[activePreviewIdx] : null;
  const currentPreviewUrl = isPreviewMode ? previewUrls[activePreviewIdx] : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="janam-patrika-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#1C1814]/65 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) onClose();
      }}
    >
      <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col bg-[#FAF8F4] border border-[#DFD7C8] rounded-xl shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#FFFFFF] border-b border-[#E4DDD1] flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#B83B1D] flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>संपूर्ण मुद्रण-योग्य जन्म पत्रिका (A4 बहु-पृष्ठ PDF)</span>
            </p>
            <h3
              id="janam-patrika-modal-title"
              className="mt-0.5 font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
            >
              {kundali.name.trim()
                ? `${kundali.name.trim()} — संपूर्ण वैदिक जन्म पत्रिका`
                : 'संपूर्ण वैदिक जन्म पत्रिका निर्माण'}
            </h3>
            <p className="mt-1 text-xs text-[#645B50]">
              {kundali.birthDateStr} · {kundali.birthTimeStr} · {kundali.city.nameHi} ·{' '}
              <span className="text-[#1C1814] font-medium">
                {kundali.lagnaRashiNameHi} लग्न · {kundali.avakahada.janmaRashiHi} राशि
              </span>
            </p>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label="बंद करें"
            className="p-2 rounded-md text-[#645B50] hover:text-[#1C1814] hover:bg-[#F3EFE7] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {isPreviewMode && currentPreviewPage && currentPreviewUrl ? (
            /* LIVE MULTI-PAGE PREVIEW MODE */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg px-3.5 py-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewPages(null);
                    setPreviewUrls([]);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#645B50] hover:text-[#1C1814] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span>अध्याय चयन पर लौटें</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={activePreviewIdx === 0}
                    onClick={() => setActivePreviewIdx((i) => Math.max(0, i - 1))}
                    aria-label="पिछला पृष्ठ"
                    className="p-1.5 rounded border border-[#E4DDD1] bg-[#FAF8F4] hover:border-[#B83B1D] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4 text-[#1C1814]" aria-hidden="true" />
                  </button>
                  <span className="text-xs font-medium text-[#1C1814] font-mono tabular-nums px-1">
                    पृष्ठ {activePreviewIdx + 1} / {previewPages.length}
                  </span>
                  <button
                    type="button"
                    disabled={activePreviewIdx >= previewPages.length - 1}
                    onClick={() =>
                      setActivePreviewIdx((i) => Math.min(previewPages.length - 1, i + 1))
                    }
                    aria-label="अगला पृष्ठ"
                    className="p-1.5 rounded border border-[#E4DDD1] bg-[#FAF8F4] hover:border-[#B83B1D] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4 text-[#1C1814]" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Page Jump Strip */}
              <div className="flex flex-wrap items-center gap-1.5">
                {previewPages.map((p, idx) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setActivePreviewIdx(idx)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      idx === activePreviewIdx
                        ? 'bg-[#B83B1D] border-[#B83B1D] text-[#FAF8F4]'
                        : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50] hover:border-[#B83B1D] hover:text-[#1C1814]'
                    }`}
                  >
                    {idx + 1}. {p.titleHi.split('(')[0].trim()}
                  </button>
                ))}
              </div>

              {/* Rendered A4 Sheet Preview */}
              <div className="bg-[#E8E1D5] p-3 sm:p-5 rounded-lg border border-[#D8CFC0] flex justify-center">
                <img
                  src={currentPreviewUrl}
                  alt={`जन्म पत्रिका पृष्ठ ${currentPreviewPage.pageNumber}: ${currentPreviewPage.titleHi}`}
                  className="w-full max-w-[560px] h-auto rounded shadow-lg border border-[#C8BCA8] bg-[#FAF8F4]"
                />
              </div>
            </div>
          ) : (
            /* CONFIGURATION & CHAPTER SELECTION MODE */
            <>
              {/* Chart Style & Optional Gotra Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1C1814] mb-1.5">
                    कुंडली चक्र शैली (D1 एवं D9 हेतु)
                  </label>
                  <div className="inline-flex w-full p-1 bg-[#F3EFE7] rounded-md">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setChartStyle('north')}
                      className={`flex-1 py-1.5 px-3 text-xs font-medium rounded transition-colors cursor-pointer ${
                        chartStyle === 'north'
                          ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                          : 'text-[#645B50] hover:text-[#1C1814]'
                      }`}
                    >
                      उत्तर भारतीय (North)
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setChartStyle('south')}
                      className={`flex-1 py-1.5 px-3 text-xs font-medium rounded transition-colors cursor-pointer ${
                        chartStyle === 'south'
                          ? 'bg-[#FFFFFF] text-[#B83B1D] shadow-xs'
                          : 'text-[#645B50] hover:text-[#1C1814]'
                      }`}
                    >
                      दक्षिण भारतीय (South)
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="patrika-gotra-input"
                    className="block text-xs font-semibold text-[#1C1814] mb-1.5"
                  >
                    गोत्र (आवरण पृष्ठ हेतु · वैकल्पिक)
                  </label>
                  <input
                    id="patrika-gotra-input"
                    type="text"
                    disabled={isBusy}
                    value={gotraInput}
                    onChange={(e) => setGotraInput(e.target.value)}
                    placeholder="उदा. भारद्वाज, कश्यप, वशिष्ठ..."
                    className="w-full px-3 py-1.5 min-h-[34px] text-xs bg-[#FAF8F4] border border-[#E4DDD1] focus:border-[#B83B1D] focus:outline-none rounded-md text-[#1C1814]"
                  />
                </div>
              </div>

              {/* 6-Chapter Checklist */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#1C1814]">
                    शामिल अध्याय चुनें ({selectedCount} / {JANAM_PATRIKA_SECTION_META.length} A4 पृष्ठ)
                  </p>
                  {selectedCount < JANAM_PATRIKA_SECTION_META.length && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={handleSelectAll}
                      className="text-xs font-medium text-[#B83B1D] hover:underline cursor-pointer"
                    >
                      सभी ६ अध्याय चुनें
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {JANAM_PATRIKA_SECTION_META.map((meta) => {
                    const checked = sections[meta.key];
                    return (
                      <button
                        key={meta.key}
                        type="button"
                        disabled={isBusy}
                        onClick={() => toggleSection(meta.key)}
                        aria-pressed={checked}
                        className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer flex items-start gap-3 ${
                          checked
                            ? 'bg-[#FFFFFF] border-[#B83B1D]/60 shadow-2xs'
                            : 'bg-[#F3EFE7]/60 border-[#E4DDD1] opacity-75 hover:opacity-100'
                        }`}
                      >
                        <span
                          className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
                            checked
                              ? 'bg-[#B83B1D] border-[#B83B1D] text-[#FAF8F4]'
                              : 'bg-[#FFFFFF] border-[#C8BCA8]'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3" aria-hidden="true" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold text-[#1C1814] leading-snug">
                            <span className="text-[#B83B1D] mr-1">{meta.chapterNumHi}.</span>
                            {meta.titleHi}
                          </span>
                          <span className="mt-1 block text-[11px] text-[#645B50] leading-relaxed">
                            {meta.subtitleHi}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* Live Generation Progress Bar */}
          {isBusy && progress && (
            <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#1C1814] flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 text-[#B83B1D] animate-spin" aria-hidden="true" />
                  <span>{progress.labelHi}</span>
                </span>
                <span className="font-mono text-[#B83B1D] font-semibold">
                  {progress.current} / {progress.total}
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#ECE5D8] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#B83B1D] transition-all duration-300"
                  style={{
                    width: `${Math.round((progress.current / Math.max(1, progress.total)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Feedback Message */}
          {feedback && (
            <div
              role="status"
              aria-live="polite"
              className={`px-3.5 py-2.5 rounded-md border text-xs font-medium ${
                feedback.type === 'success'
                  ? 'bg-[#EFF7F2] border-[#BDD7C9] text-[#1B6B46]'
                  : 'bg-[#FDF2F2] border-[#E7C2C2] text-[#9F2B2B]'
              }`}
            >
              {feedback.textHi}
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="px-5 sm:px-6 py-4 bg-[#FFFFFF] border-t border-[#E4DDD1] space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {!isPreviewMode ? (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleGeneratePreview()}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-medium bg-[#FAF8F4] border border-[#D8CFC0] hover:border-[#B83B1D] disabled:opacity-55 text-[#1C1814] rounded-md transition-colors cursor-pointer"
              >
                {busyMode === 'preview' ? (
                  <Loader2 className="w-4 h-4 text-[#B83B1D] animate-spin" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4 text-[#B83B1D]" aria-hidden="true" />
                )}
                <span>पृष्ठ पूर्वावलोकन देखें</span>
              </button>
            ) : (
              <span className="text-xs text-[#645B50]">
                सभी {previewPages.length} A4 पृष्ठ तैयार हैं — सीधे PDF डाउनलोड करें
              </span>
            )}

            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleDownloadFullPdf()}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-xs sm:text-sm font-semibold bg-[#B83B1D] hover:bg-[#932D15] disabled:opacity-60 text-[#FAF8F4] rounded-md transition-colors cursor-pointer"
            >
              {busyMode === 'full-pdf' ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {busyMode === 'full-pdf'
                  ? 'संपूर्ण PDF बन रही है…'
                  : `संपूर्ण जन्म पत्रिका डाउनलोड (PDF · ${selectedCount} पृष्ठ)`}
              </span>
            </button>
          </div>

          {/* Compact Secondary Row for Quick Single-Page Summary Exports */}
          <div className="pt-2.5 border-t border-[#EFE9DD] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#645B50]">या त्वरित १-पृष्ठ सारांश डाउनलोड करें:</span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleQuickSinglePageExport('pdf')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] disabled:opacity-50 text-[#1C1814] rounded-md transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                <span>{busyMode === 'quick-pdf' ? 'बन रही है…' : '१-पृष्ठ सारांश (PDF)'}</span>
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleQuickSinglePageExport('png')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] disabled:opacity-50 text-[#1C1814] rounded-md transition-colors cursor-pointer"
              >
                <ImageDown className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                <span>{busyMode === 'quick-png' ? 'बन रही है…' : '१-पृष्ठ छवि (PNG)'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
