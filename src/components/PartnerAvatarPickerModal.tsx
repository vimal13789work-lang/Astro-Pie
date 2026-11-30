import React, { useRef, useState } from 'react';
import {
  Check,
  ImagePlus,
  Palette,
  Shuffle,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  AVATAR_EMBLEMS,
  AVATAR_PALETTES,
  AvatarEmblemId,
  AvatarPaletteId,
  PartnerAvatarConfig,
  compressImageFileToAvatarDataUrl,
  createDefaultAvatarForName,
  generateRandomAvatarConfig,
} from '../lib/partnerAvatarGenerator';
import { PartnerAvatar } from './PartnerAvatar';

interface PartnerAvatarPickerModalProps {
  isOpen: boolean;
  partnerName: string;
  initialAvatar?: PartnerAvatarConfig;
  onSave: (avatar: PartnerAvatarConfig) => void;
  onClose: () => void;
}

type EditorTab = 'generated' | 'emblem' | 'custom-image';

const PATTERN_PRESETS = [
  { labelHi: 'कमल चक्र', seed: 104 },
  { labelHi: 'यंत्र कोण', seed: 205 },
  { labelHi: 'सूर्य किरण', seed: 306 },
  { labelHi: 'नक्षत्र बिन्दु', seed: 407 },
];

export const PartnerAvatarPickerModal: React.FC<
  PartnerAvatarPickerModalProps
> = ({ isOpen, partnerName, initialAvatar, onSave, onClose }) => {
  const [draft, setDraft] = useState<PartnerAvatarConfig>(() =>
    initialAvatar ? { ...initialAvatar } : createDefaultAvatarForName(partnerName)
  );
  const [activeTab, setActiveTab] = useState<EditorTab>(
    initialAvatar?.mode ?? 'generated'
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handlePaletteSelect = (paletteId: AvatarPaletteId) => {
    setDraft((prev) => ({
      ...prev,
      paletteId,
      mode: activeTab === 'custom-image' ? 'generated' : activeTab,
    }));
    if (activeTab === 'custom-image') {
      setActiveTab('generated');
    }
  };

  const handleEmblemSelect = (emblemId: AvatarEmblemId) => {
    setActiveTab('emblem');
    setDraft((prev) => ({
      ...prev,
      mode: 'emblem',
      emblemId,
    }));
  };

  const handlePatternSeedSelect = (seed: number) => {
    setActiveTab('generated');
    setDraft((prev) => ({
      ...prev,
      mode: 'generated',
      seed,
    }));
  };

  const handleRandomize = () => {
    const generated = generateRandomAvatarConfig(draft);
    setDraft(generated);
    setActiveTab(generated.mode);
    setUploadError(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setIsUploading(true);
    try {
      const dataUrl = await compressImageFileToAvatarDataUrl(file);
      setDraft((prev) => ({
        ...prev,
        mode: 'custom-image',
        imageDataUrl: dataUrl,
      }));
      setActiveTab('custom-image');
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'चित्र अपलोड करने में समस्या हुई।'
      );
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveCustomPhoto = () => {
    const fallback = createDefaultAvatarForName(partnerName);
    setDraft(fallback);
    setActiveTab('generated');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="partner-avatar-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1814]/55 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#FFFFFF] border-b border-[#E4DDD1] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3
              id="partner-avatar-modal-title"
              className="font-display text-lg text-[#1C1814] truncate"
            >
              प्रोफ़ाइल अवतार चुनें या जनरेट करें
            </h3>
            <p className="text-xs text-[#645B50] truncate mt-0.5">
              “{partnerName.trim() || 'नया साथी'}” को सहजता से पहचानने हेतु अवतार निर्दिष्ट करें
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="बंद करें"
            className="p-1.5 text-[#645B50] hover:text-[#1C1814] rounded-md transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Live Preview + One-Tap Generate Strip */}
        <div className="px-5 py-4 bg-[#F3EFE7]/70 border-b border-[#E4DDD1] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <PartnerAvatar name={partnerName} avatar={draft} size="xl" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1C1814] truncate">
                {partnerName.trim() || 'व्यक्ति २'}
              </p>
              <p className="text-[11px] text-[#645B50] mt-0.5">
                {draft.mode === 'custom-image'
                  ? 'कस्टम फ़ोटो अवतार'
                  : draft.mode === 'emblem'
                  ? 'वैदिक प्रतीक अवतार'
                  : 'जनरेटेड मण्डल मोनोग्राम'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRandomize}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold bg-[#FFFFFF] hover:bg-[#B83B1D] text-[#1C1814] hover:text-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>नया अवतार जनरेट करें</span>
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 pt-4">
          <div
            role="tablist"
            aria-label="अवतार शैली चुनें"
            className="grid grid-cols-3 gap-1 p-1 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md"
          >
            {(
              [
                {
                  id: 'generated' as const,
                  label: 'जनरेटेड मण्डल',
                  icon: Sparkles,
                },
                {
                  id: 'emblem' as const,
                  label: 'वैदिक प्रतीक',
                  icon: Palette,
                },
                {
                  id: 'custom-image' as const,
                  label: 'फ़ोटो अपलोड',
                  icon: ImagePlus,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (tab.id === 'generated') {
                      setDraft((prev) => ({
                        ...prev,
                        mode: 'generated',
                        seed: prev.seed ?? 104,
                      }));
                    } else if (tab.id === 'emblem') {
                      setDraft((prev) => ({
                        ...prev,
                        mode: 'emblem',
                        emblemId: prev.emblemId ?? 'lotus',
                      }));
                    }
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[34px] text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#1C1814] text-[#FAF8F4]'
                      : 'text-[#645B50] hover:text-[#1C1814]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Body */}
        <div className="p-5 space-y-4">
          {activeTab === 'generated' && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-medium text-[#645B50] mb-2">
                  ज्यामितीय मण्डल पैटर्न चुनें
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {PATTERN_PRESETS.map((preset) => {
                    const isPicked =
                      draft.mode === 'generated' &&
                      (draft.seed ?? 0) % 4 === preset.seed % 4;
                    return (
                      <button
                        key={preset.seed}
                        type="button"
                        onClick={() => handlePatternSeedSelect(preset.seed)}
                        className={`p-2.5 rounded-md border flex flex-col items-center gap-1.5 transition-colors cursor-pointer ${
                          isPicked
                            ? 'bg-[#FFFFFF] border-[#B83B1D]'
                            : 'bg-[#FFFFFF]/70 border-[#E4DDD1] hover:border-[#B83B1D]/60'
                        }`}
                      >
                        <PartnerAvatar
                          name={partnerName}
                          avatar={{
                            mode: 'generated',
                            paletteId: draft.paletteId,
                            seed: preset.seed,
                          }}
                          size="md"
                        />
                        <span className="text-[11px] font-medium text-[#1C1814] whitespace-nowrap">
                          {preset.labelHi}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'emblem' && (
            <div>
              <p className="text-xs font-medium text-[#645B50] mb-2">
                वैदिक एवं संपादकीय प्रतीक चुनें
              </p>
              <div className="grid grid-cols-4 gap-2">
                {AVATAR_EMBLEMS.map((emblem) => {
                  const isPicked =
                    draft.mode === 'emblem' && draft.emblemId === emblem.id;
                  return (
                    <button
                      key={emblem.id}
                      type="button"
                      onClick={() => handleEmblemSelect(emblem.id)}
                      className={`p-2 rounded-md border flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                        isPicked
                          ? 'bg-[#FFFFFF] border-[#B83B1D]'
                          : 'bg-[#FFFFFF]/70 border-[#E4DDD1] hover:border-[#B83B1D]/60'
                      }`}
                    >
                      <PartnerAvatar
                        name={partnerName}
                        avatar={{
                          mode: 'emblem',
                          paletteId: draft.paletteId,
                          emblemId: emblem.id,
                        }}
                        size="md"
                      />
                      <span className="text-[11px] font-medium text-[#1C1814]">
                        {emblem.labelHi}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'custom-image' && (
            <div className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="p-4 bg-[#FFFFFF] border border-dashed border-[#D5CCBD] rounded-md text-center space-y-2.5">
                <p className="text-xs text-[#645B50]">
                  अपने उपकरण से JPG, PNG या WebP फ़ोटो चुनें — यह स्वतः गोल अवतार के रूप में क्रॉप होकर सहेजी जाएगी।
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] text-xs font-semibold bg-[#1C1814] hover:bg-[#332C26] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    <ImagePlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {isUploading ? 'फ़ोटो तैयार हो रही है...' : 'फ़ोटो चुनें'}
                    </span>
                  </button>

                  {draft.mode === 'custom-image' && draft.imageDataUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveCustomPhoto}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium bg-[#FAF8F4] hover:bg-[#FCEFEF] text-[#9F2B2B] border border-[#E4DDD1] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>फ़ोटो हटाएँ</span>
                    </button>
                  )}
                </div>
                {uploadError && (
                  <p className="text-xs text-[#9F2B2B]">{uploadError}</p>
                )}
              </div>
            </div>
          )}

          {/* Palette Selector (visible for Generated & Emblem tabs) */}
          {activeTab !== 'custom-image' && (
            <div className="pt-2 border-t border-[#E4DDD1]">
              <p className="text-xs font-medium text-[#645B50] mb-2">
                रंग पैलेट चुनें
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {AVATAR_PALETTES.map((palette) => {
                  const isSelected = draft.paletteId === palette.id;
                  return (
                    <button
                      key={palette.id}
                      type="button"
                      onClick={() => handlePaletteSelect(palette.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] text-xs rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#FFFFFF] border-[#1C1814] font-semibold text-[#1C1814]'
                          : 'bg-[#FFFFFF]/70 border-[#E4DDD1] text-[#645B50] hover:border-[#B83B1D]/60'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                        style={{ backgroundColor: palette.accentHex }}
                        aria-hidden="true"
                      />
                      <span>{palette.labelHi}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-[#FFFFFF] border-t border-[#E4DDD1] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 min-h-[38px] text-xs font-medium text-[#645B50] hover:text-[#1C1814] bg-[#FAF8F4] border border-[#E4DDD1] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            रद्द करें
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] text-xs font-semibold bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>अवतार लागू करें</span>
          </button>
        </div>
      </div>
    </div>
  );
};
