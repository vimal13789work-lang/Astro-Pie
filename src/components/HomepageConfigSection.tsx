import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  EyeOff,
  GripVertical,
  Home,
  RotateCcw,
  X,
} from 'lucide-react';
import { useAppSettings } from '../context/AppSettingsContext';
import {
  HOMEPAGE_BLOCK_MAP,
  HOMEPAGE_ROLE_PRESETS,
  HomepageBlockCategoryHi,
  HomepageBlockId,
} from '../types/homepageConfig';

interface HomepageConfigSectionProps {
  onOpenHomepage: () => void;
}

type CategoryFilter = 'all' | 'enabled' | HomepageBlockCategoryHi;
type DropPosition = 'before' | 'after';

const FILTER_OPTIONS: { id: CategoryFilter; labelHi: string }[] = [
  { id: 'all', labelHi: 'सभी फ़ीचर' },
  { id: 'enabled', labelHi: 'केवल सक्रिय' },
  { id: 'पंचांग', labelHi: 'पंचांग' },
  { id: 'जन्म कुंडली', labelHi: 'जन्म कुंडली' },
  { id: 'पूजा-पाठ', labelHi: 'पूजा-पाठ' },
  { id: 'ज्योतिष ज्ञान', labelHi: 'ज्योतिष ज्ञान' },
];

export const HomepageConfigSection: React.FC<HomepageConfigSectionProps> = ({
  onOpenHomepage,
}) => {
  const {
    homepageConfig,
    toggleHomepageBlock,
    reorderHomepageBlocks,
    setAllHomepageBlocks,
    applyHomepagePreset,
    resetHomepageConfig,
  } = useAppSettings();

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [draggedId, setDraggedId] = useState<HomepageBlockId | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    id: HomepageBlockId;
    position: DropPosition;
  } | null>(null);
  const [savedNoticeHi, setSavedNoticeHi] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const activeStackRef = useRef<HTMLDivElement | null>(null);

  const flashSavedNotice = useCallback((messageHi: string) => {
    setSavedNoticeHi(messageHi);
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setSavedNoticeHi(null);
    }, 2400);
  }, []);

  const enabledBlocks = useMemo(
    () =>
      homepageConfig
        .map((item, fullIndex) => ({
          ...item,
          fullIndex,
          meta: HOMEPAGE_BLOCK_MAP[item.id],
        }))
        .filter((item) => item.enabled),
    [homepageConfig]
  );

  const visibleCatalogItems = useMemo(() => {
    return homepageConfig
      .map((item, fullIndex) => ({
        ...item,
        fullIndex,
        meta: HOMEPAGE_BLOCK_MAP[item.id],
      }))
      .filter((entry) => {
        if (categoryFilter === 'all') return true;
        if (categoryFilter === 'enabled') return entry.enabled;
        return entry.meta.categoryHi === categoryFilter;
      });
  }, [homepageConfig, categoryFilter]);

  const commitReorder = useCallback(
    (sourceId: HomepageBlockId, targetId: HomepageBlockId, position: DropPosition) => {
      if (sourceId === targetId) return;
      const fromIndex = homepageConfig.findIndex((b) => b.id === sourceId);
      const rawTargetIndex = homepageConfig.findIndex((b) => b.id === targetId);
      if (fromIndex === -1 || rawTargetIndex === -1) return;

      let toIndex = position === 'after' ? rawTargetIndex + 1 : rawTargetIndex;
      if (fromIndex < toIndex) {
        toIndex -= 1;
      }
      toIndex = Math.max(0, Math.min(homepageConfig.length - 1, toIndex));

      if (fromIndex !== toIndex) {
        reorderHomepageBlocks(fromIndex, toIndex);
        flashSavedNotice('होमपेज क्रम सहेजा गया');
      }
    },
    [homepageConfig, reorderHomepageBlocks, flashSavedNotice]
  );

  const handleDragStart = (e: React.DragEvent<HTMLElement>, id: HomepageBlockId) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e: React.DragEvent<HTMLElement>, targetId: HomepageBlockId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const rect = e.currentTarget.getBoundingClientRect();
    const position: DropPosition =
      e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';

    if (dropTarget?.id !== targetId || dropTarget?.position !== position) {
      setDropTarget({ id: targetId, position });
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLElement>, targetId: HomepageBlockId) => {
    e.preventDefault();
    const sourceId = (draggedId || e.dataTransfer.getData('text/plain')) as HomepageBlockId;
    const position: DropPosition =
      dropTarget?.id === targetId ? dropTarget.position : 'before';

    if (sourceId && sourceId !== targetId) {
      commitReorder(sourceId, targetId, position);
    }
    setDraggedId(null);
    setDropTarget(null);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDropTarget(null);
  };

  // Touch drag support on mobile handles inside the active stack
  const handleTouchStartHandle = (id: HomepageBlockId) => {
    setDraggedId(id);
  };

  const handleTouchMoveHandle = (e: React.TouchEvent<HTMLButtonElement>) => {
    if (!draggedId || !activeStackRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    const rows = activeStackRef.current.querySelectorAll<HTMLElement>('[data-active-block-id]');
    for (const row of Array.from(rows)) {
      const rect = row.getBoundingClientRect();
      if (touch.clientY >= rect.top && touch.clientY <= rect.bottom) {
        const targetId = row.dataset.activeBlockId as HomepageBlockId | undefined;
        if (targetId && targetId !== draggedId) {
          const position: DropPosition =
            touch.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
          setDropTarget({ id: targetId, position });
        }
        break;
      }
    }
  };

  const handleTouchEndHandle = () => {
    if (draggedId && dropTarget && draggedId !== dropTarget.id) {
      commitReorder(draggedId, dropTarget.id, dropTarget.position);
    }
    setDraggedId(null);
    setDropTarget(null);
  };

  const moveEnabledBlockStep = (id: HomepageBlockId, direction: -1 | 1) => {
    const activeIdx = enabledBlocks.findIndex((b) => b.id === id);
    if (activeIdx === -1) return;
    const neighbor = enabledBlocks[activeIdx + direction];
    if (!neighbor) return;
    commitReorder(id, neighbor.id, direction === -1 ? 'before' : 'after');
  };

  return (
    <section
      id="homepage-configuration"
      aria-labelledby="homepage-config-heading"
      className="space-y-5 scroll-mt-24"
    >
      {/* Top Control Bar */}
      <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E4DDD1]">
          <div>
            <p className="text-xs font-medium text-[#645B50]">
              Homepage Configuration · कस्टम होमपेज सेटिंग्स
            </p>
            <h2
              id="homepage-config-heading"
              className="font-display text-xl sm:text-2xl text-[#1C1814] mt-0.5"
            >
              होमपेज फ़ीचर चयन एवं ड्रैग-एंड-ड्रॉप क्रम
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#645B50] leading-relaxed max-w-2xl">
              बाईं सूची से होमपेज पर दिखाए जाने वाले फ़ीचर चालू या बंद करें, और दाईं ओर सक्रिय
              ब्लॉकों को खींचकर (Drag &amp; Drop) अपना मनचाहा क्रम निर्धारित करें।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {savedNoticeHi && (
              <span
                role="status"
                aria-live="polite"
                className="text-xs font-medium text-[#1B6B46] mr-1 whitespace-nowrap"
              >
                {savedNoticeHi}
              </span>
            )}
            <button
              type="button"
              onClick={onOpenHomepage}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>होमपेज देखें ({enabledBlocks.length})</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Quick Presets & Bulk Controls */}
        <div className="pt-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {HOMEPAGE_ROLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  applyHomepagePreset(preset.blockIds);
                  flashSavedNotice(`“${preset.labelHi}” प्रीसेट लागू हुआ`);
                }}
                title={preset.subtitleHi}
                className="px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                {preset.labelHi}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setAllHomepageBlocks(true);
                flashSavedNotice('सभी ब्लॉक सक्रिय किए गए');
              }}
              className="px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              सभी चुनें
            </button>
            <button
              type="button"
              onClick={() => {
                resetHomepageConfig();
                flashSavedNotice('होमपेज खाली किया गया');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#9F2B2B] text-[#645B50] hover:text-[#9F2B2B] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>होमपेज खाली करें</span>
            </button>
          </div>

          <p className="text-xs text-[#645B50] font-mono tabular-nums whitespace-nowrap">
            सक्रिय फ़ीचर: <strong className="text-[#1C1814]">{enabledBlocks.length}</strong> /{' '}
            {homepageConfig.length}
          </p>
        </div>
      </div>

      {/* Main 2-Column Workspace: Left Feature Visibility Catalog (7 cols) + Right Drag-and-Drop Active Order (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 7 Columns: Toggleable Feature Catalog */}
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
          <div className="px-4 py-3 bg-[#FAF8F4] border-b border-[#E4DDD1] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#1C1814]">
                1. होमपेज फ़ीचर चुनें (Visibility)
              </h3>
              <span className="text-[11px] text-[#645B50]">
                स्विच से दिखाएँ या छिपाएँ
              </span>
            </div>

            <div
              role="group"
              aria-label="होमपेज ब्लॉक श्रेणी फ़िल्टर"
              className="flex flex-wrap items-center gap-1.5"
            >
              {FILTER_OPTIONS.map((opt) => {
                const active = categoryFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCategoryFilter(opt.id)}
                    aria-pressed={active}
                    className={`px-2.5 py-1.5 min-h-[32px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#1C1814] text-[#FAF8F4]'
                        : 'bg-[#FFFFFF] text-[#645B50] border border-[#E4DDD1] hover:text-[#1C1814] hover:border-[#B83B1D]'
                    }`}
                  >
                    {opt.labelHi}
                  </button>
                );
              })}
            </div>
          </div>

          {visibleCatalogItems.length === 0 ? (
            <div className="p-8 text-center text-xs sm:text-sm text-[#645B50]">
              इस फ़िल्टर में कोई सक्रिय फ़ीचर नहीं है। “सभी फ़ीचर” चुनकर नए ब्लॉक चालू करें।
            </div>
          ) : (
            <div className="divide-y divide-[#E4DDD1]">
              {visibleCatalogItems.map((entry) => {
                const isDragging = draggedId === entry.id;
                const showTopLine =
                  dropTarget?.id === entry.id &&
                  dropTarget.position === 'before' &&
                  draggedId !== entry.id;
                const showBottomLine =
                  dropTarget?.id === entry.id &&
                  dropTarget.position === 'after' &&
                  draggedId !== entry.id;

                return (
                  <div
                    key={entry.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, entry.id)}
                    onDragOver={(e) => handleDragOver(e, entry.id)}
                    onDrop={(e) => handleDrop(e, entry.id)}
                    onDragEnd={handleDragEnd}
                    className={`relative px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                      isDragging
                        ? 'opacity-45 bg-[#F3EFE7]'
                        : entry.enabled
                        ? 'bg-[#FFFFFF]'
                        : 'bg-[#FAF8F4]/40 hover:bg-[#FAF8F4]'
                    }`}
                  >
                    {showTopLine && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 top-0 h-0.5 bg-[#B83B1D]"
                      />
                    )}
                    {showBottomLine && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-0.5 bg-[#B83B1D]"
                      />
                    )}

                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <span
                        title="खींचकर क्रम बदलें"
                        aria-hidden="true"
                        className="mt-1 text-[#645B50] hover:text-[#1C1814] cursor-grab active:cursor-grabbing shrink-0"
                      >
                        <GripVertical className="w-4 h-4" />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                          <p className="text-sm font-semibold text-[#1C1814]">
                            {entry.meta.titleHi}
                          </p>
                          <span className="text-xs text-[#645B50]">
                            ({entry.meta.subtitleEn})
                          </span>
                          <span className="text-xs text-[#645B50]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-xs text-[#B83B1D] font-medium">
                            {entry.meta.categoryHi}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#645B50] leading-relaxed">
                          {entry.meta.descriptionHi}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={entry.enabled}
                      onClick={() => {
                        toggleHomepageBlock(entry.id);
                        flashSavedNotice(
                          entry.enabled
                            ? `“${entry.meta.titleHi}” होमपेज से हटाया गया`
                            : `“${entry.meta.titleHi}” होमपेज में जोड़ा गया`
                        );
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] min-w-[96px] justify-center text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        entry.enabled
                          ? 'bg-[#1B6B46] border-[#1B6B46] text-[#FAF8F4] hover:bg-[#145335]'
                          : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50] hover:border-[#B83B1D] hover:text-[#1C1814]'
                      }`}
                    >
                      {entry.enabled ? (
                        <>
                          <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>सक्रिय</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>छिपा हुआ</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right 5 Columns: Live Drag-and-Drop Homepage Order Stack */}
        <aside
          aria-label="सक्रिय होमपेज क्रम"
          className="lg:col-span-5 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden"
        >
          <div className="px-4 py-3 bg-[#F3EFE7] border-b border-[#E4DDD1]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#1C1814]">
                2. होमपेज प्रदर्शन क्रम (Drag &amp; Drop)
              </h3>
              <span className="font-mono tabular-nums text-xs text-[#645B50]">
                {enabledBlocks.length} सक्रिय
              </span>
            </div>
            <p className="mt-1 text-xs text-[#645B50]">
              किसी भी सक्रिय ब्लॉक को खींचकर ऊपर–नीचे रखें; होमपेज इसी क्रम में खुलेगा।
            </p>
          </div>

          {enabledBlocks.length === 0 ? (
            <div className="p-6 text-center space-y-2.5">
              <p className="text-sm font-medium text-[#1C1814]">
                अभी कोई ब्लॉक चयनित नहीं है
              </p>
              <p className="text-xs text-[#645B50] leading-relaxed">
                आपका होमपेज अभी खाली है। बाईं ओर से “दैनिक पंचांग सार”, “दैनिक राशिफल”,
                “दैनिक वैदिक मंत्र”, “चन्द्र गोचर” या “दैनिक ग्रह होरा” चालू करें।
              </p>
            </div>
          ) : (
            <div ref={activeStackRef} className="divide-y divide-[#E4DDD1]">
              {enabledBlocks.map((entry, idx) => {
                const isDragging = draggedId === entry.id;
                const showTopLine =
                  dropTarget?.id === entry.id &&
                  dropTarget.position === 'before' &&
                  draggedId !== entry.id;
                const showBottomLine =
                  dropTarget?.id === entry.id &&
                  dropTarget.position === 'after' &&
                  draggedId !== entry.id;

                return (
                  <div
                    key={entry.id}
                    data-active-block-id={entry.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, entry.id)}
                    onDragOver={(e) => handleDragOver(e, entry.id)}
                    onDrop={(e) => handleDrop(e, entry.id)}
                    onDragEnd={handleDragEnd}
                    className={`relative px-4 py-3 flex items-center justify-between gap-2.5 transition-colors ${
                      isDragging ? 'opacity-45 bg-[#F3EFE7]' : 'bg-[#FFFFFF] hover:bg-[#FAF8F4]'
                    }`}
                  >
                    {showTopLine && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 top-0 h-0.5 bg-[#B83B1D]"
                      />
                    )}
                    {showBottomLine && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-0.5 bg-[#B83B1D]"
                      />
                    )}

                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <button
                        type="button"
                        onTouchStart={() => handleTouchStartHandle(entry.id)}
                        onTouchMove={handleTouchMoveHandle}
                        onTouchEnd={handleTouchEndHandle}
                        aria-label={`${entry.meta.titleHi} को खींचकर क्रम बदलें`}
                        title="खींचकर क्रम बदलें"
                        className="p-1 text-[#645B50] hover:text-[#1C1814] cursor-grab active:cursor-grabbing touch-none shrink-0"
                      >
                        <GripVertical className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <span className="font-mono tabular-nums text-xs font-semibold text-[#B83B1D] w-5 shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>

                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-[#1C1814] truncate">
                          {entry.meta.titleHi}
                        </p>
                        <p className="text-[11px] text-[#645B50] truncate">
                          {entry.meta.subtitleEn} · {entry.meta.categoryHi}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveEnabledBlockStep(entry.id, -1)}
                        aria-label={`${entry.meta.titleHi} को ऊपर ले जाएँ`}
                        title="ऊपर ले जाएँ"
                        className="p-1.5 rounded border border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814] hover:border-[#B83B1D] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === enabledBlocks.length - 1}
                        onClick={() => moveEnabledBlockStep(entry.id, 1)}
                        aria-label={`${entry.meta.titleHi} को नीचे ले जाएँ`}
                        title="नीचे ले जाएँ"
                        className="p-1.5 rounded border border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814] hover:border-[#B83B1D] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          toggleHomepageBlock(entry.id);
                          flashSavedNotice(`“${entry.meta.titleHi}” हटाया गया`);
                        }}
                        aria-label={`${entry.meta.titleHi} को होमपेज से हटाएँ`}
                        title="होमपेज से हटाएँ"
                        className="p-1.5 rounded border border-[#E4DDD1] text-[#645B50] hover:text-[#9F2B2B] hover:border-[#9F2B2B] transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {enabledBlocks.length > 0 && (
            <div className="px-4 py-3 bg-[#FAF8F4] border-t border-[#E4DDD1] flex items-center justify-between gap-2 text-xs text-[#645B50]">
              <span>शीर्ष से नीचे यही क्रम होमपेज पर दिखेगा</span>
              <button
                type="button"
                onClick={onOpenHomepage}
                className="font-medium text-[#B83B1D] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                अभी देखें →
              </button>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
};
