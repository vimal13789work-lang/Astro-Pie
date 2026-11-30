import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Headphones,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  ScrollText,
  Volume2,
  Wifi,
  X,
} from 'lucide-react';
import { PanchangData } from '../lib/vedicPanchang';
import { useUserProfile } from '../context/UserProfileContext';
import { useAppSettings } from '../context/AppSettingsContext';
import {
  DEVOTIONAL_VOICE_OPTIONS,
  GeminiTtsVoiceId,
  buildWeightedTimeline,
  fetchGeminiTtsAudioUrl,
  formatAudioTime,
} from '../lib/bhaktiAudioEngine';

const STORAGE_GOTRA_KEY = 'surya_panchang_sankalp_gotra_v1';

const COMMON_GOTRAS = [
  'कश्यप',
  'भारद्वाज',
  'वशिष्ठ',
  'शांडिल्य',
  'गौतम',
  'अत्रि',
  'पराशर',
  'गर्ग',
  'विश्वामित्र',
];

const SANKALP_PURPOSES: {
  id: string;
  labelHi: string;
  sanskritLine: string;
  hindiLine: string;
}[] = [
  {
    id: 'nitya',
    labelHi: 'दैनिक नित्य पूजा व कल्याण',
    sanskritLine:
      'मम आत्मनः श्रुति-स्मृति-पुराणोक्त फलप्राप्त्यर्थं सकुटुम्बस्य क्षेम-स्थैर्य-आयुः-आरोग्य-ऐश्वर्य-अभिवृद्ध्यर्थं नित्य-देवपूजनम् अहं करिष्ये।',
    hindiLine:
      'मेरे एवं समस्त परिवार के कल्याण, दीर्घायु, आरोग्य, शांति और शुभ समृद्धि हेतु मैं आज का नित्य देव पूजन प्रारंभ करता/करती हूँ।',
  },
  {
    id: 'shanti',
    labelHi: 'गृह शांति व नवग्रह अनुकूलता',
    sanskritLine:
      'मम सपरिवारस्य गृह-शान्त्यर्थं समस्त-नवग्रह-पीड़ा-निवारणार्थं च शुभ-फल-प्राप्तये श्रीपरमेश्वर-प्रीत्यर्थं पूजनं जपं च करिष्ये।',
    hindiLine:
      'मेरे घर में शांति, सकारात्मक ऊर्जा तथा नवग्रहों की अनुकूल कृपा प्राप्त करने हेतु मैं श्रद्धापूर्वक यह पूजन एवं जप संकल्प लेता/लेती हूँ।',
  },
  {
    id: 'vidya',
    labelHi: 'विद्या, करियर व कार्य सिद्धि',
    sanskritLine:
      'मम बुद्धि-विद्या-विवेक-वृद्ध्यर्थं समस्त-कार्य-सिद्धि-प्राप्त्यर्थं च श्रीगणेश-सरस्वती-कृपा-प्राप्तये अद्य पूजनम् अहं करिष्ये।',
    hindiLine:
      'मेरी विद्या, विवेक, कार्यक्षेत्र में उन्नति तथा शुभ कार्यों की सिद्धि के लिए मैं ईश्वर की कृपा का स्मरण करते हुए यह पूजन करता/करती हूँ।',
  },
  {
    id: 'arogya',
    labelHi: 'आरोग्य व मानसिक शांति',
    sanskritLine:
      'मम सपरिवारस्य कायिक-वाचिक-मानसिक-दोष-निवारणार्थं उत्तम-स्वास्थ्य-प्रशान्ति-प्राप्तये च अद्य पूजनं ध्यानं च करिष्ये।',
    hindiLine:
      'मेरे एवं परिवार के उत्तम स्वास्थ्य, रोग-निवारण और मानसिक शांति की कामना से मैं आज का यह पूजन व ध्यान अर्पित करता/करती हूँ।',
  },
];

interface SankalpStep {
  labelHi: string;
  textHi: string;
}

interface SankalpGeneratorCardProps {
  panchang: PanchangData;
  isOpen: boolean;
  onClose: () => void;
}

export const SankalpGeneratorCard: React.FC<SankalpGeneratorCardProps> = ({
  panchang,
  isOpen,
  onClose,
}) => {
  const { profile, updateProfile } = useUserProfile();
  const { isOffline, setMode } = useAppSettings();

  const [devoteeName, setDevoteeName] = useState(profile.name.trim());
  const [gotra, setGotra] = useState(() => {
    if (profile.gotra?.trim()) return profile.gotra.trim();
    try {
      return localStorage.getItem(STORAGE_GOTRA_KEY) || 'कश्यप';
    } catch {
      return 'कश्यप';
    }
  });
  const [purposeId, setPurposeId] = useState(SANKALP_PURPOSES[0].id);
  const [copied, setCopied] = useState(false);

  // Guided Gemini AI Pandit Recitation State
  const [voiceId, setVoiceId] = useState<GeminiTtsVoiceId>('Charon');
  const [playbackRate, setPlaybackRate] = useState<number>(0.88);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);
  const [audioErrorHi, setAudioErrorHi] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (profile.name.trim()) {
      setDevoteeName(profile.name.trim());
    }
    if (profile.gotra?.trim()) {
      setGotra(profile.gotra.trim());
    }
  }, [profile.name, profile.gotra]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_GOTRA_KEY, gotra);
    } catch {
      // ignore
    }
  }, [gotra]);

  const selectedPurpose =
    SANKALP_PURPOSES.find((p) => p.id === purposeId) ?? SANKALP_PURPOSES[0];

  const sankalpScripts = useMemo(() => {
    const tithiName = panchang.limbs[0]?.nameHi || 'शुभ तिथि';
    const nakshatraName = panchang.limbs[2]?.nameHi || 'शुभ नक्षत्र';
    const yogaName = panchang.limbs[3]?.nameHi || 'शुभ योग';
    const displayName = devoteeName.trim() || 'साधक';
    const displayGotra = gotra.trim() || 'कश्यप';
    const cityName = panchang.city.nameHi;

    const steps: SankalpStep[] = [
      {
        labelHi: '१. श्रीविष्णु स्मरण',
        textHi: 'ॐ विष्णवे नमः, ॐ विष्णवे नमः, ॐ विष्णवे नमः।',
      },
      {
        labelHi: '२. देश-काल व क्षेत्र संकल्प',
        textHi: `अद्य ब्रह्मणो द्वितीयपरार्धे श्रीश्वेतवाराहकल्पे वैवस्वतमन्वन्तरे अष्टाविंशतितमे कलियुगे कलिप्रथमचरणे जम्बूद्वीपे भरतखण्डे आर्यावर्तान्तर्गत ${cityName} क्षेत्रे,`,
      },
      {
        labelHi: '३. संवत्सर, मास, तिथि व नक्षत्र',
        textHi: `विक्रम संवत् ${panchang.vikramSamvat}, ${panchang.ayanaHi}, ${panchang.rituHi}, ${panchang.purnimantaMonthHi} मासे, ${panchang.pakshaHi} पक्षे, ${tithiName} तिथौ, ${panchang.weekdayHi} वासरे, ${nakshatraName} नक्षत्रे, ${yogaName} योगे,`,
      },
      {
        labelHi: '४. गोत्र एवं यजमान नाम',
        textHi: `${displayGotra} गोत्रोत्पन्नः अहं "${displayName}" नामा,`,
      },
      {
        labelHi: '५. पूजन उद्देश्य व कामना',
        textHi: selectedPurpose.sanskritLine,
      },
      {
        labelHi: '६. ईश्वरार्पण',
        textHi: 'ॐ तत्सत् श्रीपरमेश्वरार्पणमस्तु।',
      },
    ];

    const sanskrit = steps.map((s) => s.textHi).join('\n');
    const timeline = buildWeightedTimeline(steps.map((s) => s.textHi));

    const hindi = `आज विक्रम संवत् ${panchang.vikramSamvat}, ${panchang.purnimantaMonthHi} मास, ${panchang.pakshaHi}, ${tithiName}, ${panchang.weekdayHi}, ${nakshatraName} नक्षत्र के पावन संयोग में, ${cityName} स्थान पर स्थित, ${displayGotra} गोत्र से मैं ${displayName}, ${selectedPurpose.hindiLine}`;

    return { steps, timeline, sanskrit, hindi, tithiName, nakshatraName };
  }, [panchang, devoteeName, gotra, selectedPurpose]);

  // Invalidate cached audio when Sankalp text or voice changes
  useEffect(() => {
    abortRef.current?.abort();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setAudioUrl(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setActiveStepIdx(null);
    setAudioErrorHi(null);
  }, [sankalpScripts.sanskrit, voiceId]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, audioUrl]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  // Synchronized step highlighter while AI Pandit recites
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    const tick = () => {
      const el = audioRef.current;
      if (el && el.duration > 0 && Number.isFinite(el.duration)) {
        const now = el.currentTime;
        setCurrentTime(now);
        const ratio = Math.max(0, Math.min(0.9999, now / el.duration));
        const seg = sankalpScripts.timeline.find(
          (t) => ratio >= t.startRatio && ratio < t.endRatio
        );
        setActiveStepIdx(seg?.index ?? sankalpScripts.steps.length - 1);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, sankalpScripts.timeline, sankalpScripts.steps.length]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    const full = `आज का व्यक्तिगत पूजा संकल्प (${panchang.dateStrHi})\n\n${sankalpScripts.sanskrit}\n\nसरल हिंदी भावार्थ:\n${sankalpScripts.hindi}`;
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleGenerateOrToggleAudio = async (seekStepIdx?: number) => {
    if (isLoadingAudio) return;

    if (audioUrl && audioRef.current) {
      const el = audioRef.current;
      if (typeof seekStepIdx === 'number' && el.duration > 0) {
        const seg = sankalpScripts.timeline[seekStepIdx];
        if (seg) {
          el.currentTime = el.duration * seg.startRatio;
          setCurrentTime(el.currentTime);
          setActiveStepIdx(seekStepIdx);
        }
        el.play()
          .then(() => setIsPlaying(true))
          .catch(() => {});
        return;
      }

      if (isPlaying) {
        el.pause();
        setIsPlaying(false);
      } else {
        el.play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
      return;
    }

    if (isOffline) {
      setAudioErrorHi(
        'AI पंडित स्वर में संकल्प पाठ सुनने के लिए ऑनलाइन मोड चालू करें।'
      );
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setAudioErrorHi(null);
    setIsLoadingAudio(true);

    try {
      const { objectUrl } = await fetchGeminiTtsAudioUrl({
        scriptHi: sankalpScripts.sanskrit,
        voiceName: voiceId,
        mode: 'sankalp',
        signal: controller.signal,
      });

      setAudioUrl(objectUrl);

      window.requestAnimationFrame(() => {
        const el = audioRef.current;
        if (!el) return;
        el.src = objectUrl;
        el.playbackRate = playbackRate;

        const playNow = () => {
          setDuration(el.duration || 0);
          if (typeof seekStepIdx === 'number' && el.duration > 0) {
            const seg = sankalpScripts.timeline[seekStepIdx];
            if (seg) el.currentTime = el.duration * seg.startRatio;
          }
          el.play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        };

        if (el.readyState >= 1) {
          playNow();
        } else {
          el.onloadedmetadata = playNow;
        }
      });
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setAudioErrorHi(
        err instanceof Error
          ? err.message
          : 'संकल्प ऑडियो तैयार करने में त्रुटि आई। कृपया पुनः प्रयास करें।'
      );
    } finally {
      setIsLoadingAudio(false);
    }
  };

  return (
    <section
      id="pooja-sankalp-generator"
      aria-labelledby="sankalp-heading"
      className="bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] rounded-lg overflow-hidden"
    >
      <audio
        ref={audioRef}
        preload="none"
        onEnded={() => {
          setIsPlaying(false);
          setActiveStepIdx(null);
        }}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        className="hidden"
      />

      {/* Header */}
      <div className="px-4 sm:px-6 py-4 bg-[#FAF8F4] dark:bg-[#26201A] border-b border-[#E4DDD1] dark:border-[#362E26] flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-[#645B50] dark:text-[#B8ADA0]">
            सजीव पंचांग आधारित · विक्रम संवत् {panchang.vikramSamvat} · {sankalpScripts.tithiName} · {sankalpScripts.nakshatraName}
          </p>
          <h3
            id="sankalp-heading"
            className="mt-0.5 font-display text-xl text-[#1C1814] dark:text-[#F4EFE6] flex items-center gap-2"
          >
            <ScrollText className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
            <span>व्यक्तिगत पूजा संकल्प एवं सस्वर मार्गदर्शित पाठ</span>
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="संकल्प बंद करें"
          className="p-1.5 text-[#645B50] hover:text-[#1C1814] dark:hover:text-[#F4EFE6] rounded cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Inputs */}
      <div className="p-4 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label
              htmlFor="sankalp-name"
              className="block text-xs font-medium text-[#645B50] dark:text-[#B8ADA0] mb-1.5"
            >
              यजमान का नाम
            </label>
            <input
              id="sankalp-name"
              type="text"
              value={devoteeName}
              onChange={(e) => setDevoteeName(e.target.value)}
              placeholder="अपना नाम लिखें..."
              maxLength={50}
              className="w-full px-3 py-2 min-h-[38px] text-sm bg-[#FAF8F4] dark:bg-[#14110E] border border-[#E4DDD1] dark:border-[#362E26] focus:border-[#B83B1D] rounded-md text-[#1C1814] dark:text-[#F4EFE6] outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="sankalp-gotra"
              className="block text-xs font-medium text-[#645B50] dark:text-[#B8ADA0] mb-1.5"
            >
              गोत्र (Gotra)
            </label>
            <input
              id="sankalp-gotra"
              type="text"
              value={gotra}
              onChange={(e) => {
                setGotra(e.target.value);
                updateProfile({ gotra: e.target.value });
              }}
              placeholder="जैसे: कश्यप, भारद्वाज..."
              maxLength={40}
              className="w-full px-3 py-2 min-h-[38px] text-sm bg-[#FAF8F4] dark:bg-[#14110E] border border-[#E4DDD1] dark:border-[#362E26] focus:border-[#B83B1D] rounded-md text-[#1C1814] dark:text-[#F4EFE6] outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="sankalp-purpose"
              className="block text-xs font-medium text-[#645B50] dark:text-[#B8ADA0] mb-1.5"
            >
              पूजा का उद्देश्य / कामना
            </label>
            <select
              id="sankalp-purpose"
              value={purposeId}
              onChange={(e) => setPurposeId(e.target.value)}
              className="w-full px-3 py-2 min-h-[38px] text-sm bg-[#FAF8F4] dark:bg-[#14110E] border border-[#E4DDD1] dark:border-[#362E26] focus:border-[#B83B1D] rounded-md text-[#1C1814] dark:text-[#F4EFE6] outline-none cursor-pointer"
            >
              {SANKALP_PURPOSES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.labelHi}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Gotra Choices */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[#645B50] dark:text-[#B8ADA0] mr-1">प्रमुख गोत्र:</span>
          {COMMON_GOTRAS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => {
                setGotra(g);
                updateProfile({ gotra: g });
              }}
              className={`px-2.5 py-1 text-xs rounded border transition-colors cursor-pointer whitespace-nowrap ${
                gotra === g
                  ? 'bg-[#B83B1D] border-[#B83B1D] text-[#FAF8F4]'
                  : 'bg-[#FAF8F4] dark:bg-[#26201A] border-[#E4DDD1] dark:border-[#362E26] text-[#1C1814] dark:text-[#F4EFE6] hover:border-[#B83B1D]'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        {/* Guided AI Sankalp Recitation Box */}
        <div className="p-5 bg-[#FAF8F4] dark:bg-[#14110E] border border-[#E4DDD1] dark:border-[#362E26] rounded-md space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#E4DDD1] dark:border-[#362E26]">
            <div>
              <p className="text-xs font-semibold text-[#B83B1D] flex items-center gap-1.5">
                <Headphones className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>शुद्ध संस्कृत संकल्प पाठ (दाहिने हाथ में जल, अक्षत व पुष्प लेकर साथ दोहराएँ)</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <select
                aria-label="संकल्प स्वर चुनें"
                value={voiceId}
                onChange={(e) => setVoiceId(e.target.value as GeminiTtsVoiceId)}
                className="px-2.5 py-1.5 min-h-[34px] text-xs bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] rounded text-[#1C1814] dark:text-[#F4EFE6] outline-none cursor-pointer"
              >
                {DEVOTIONAL_VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.labelHi}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() =>
                  setPlaybackRate((prev) => (prev < 0.95 ? 1.0 : 0.88))
                }
                title="मार्गदर्शित पाठ गति बदलें"
                className="px-2.5 py-1.5 min-h-[34px] text-[11px] font-medium bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] text-[#1C1814] dark:text-[#F4EFE6] rounded cursor-pointer whitespace-nowrap"
              >
                {playbackRate < 0.95 ? '0.88x साथ बोलें' : '1.0x सहज'}
              </button>

              <button
                type="button"
                disabled={isLoadingAudio}
                onClick={() => void handleGenerateOrToggleAudio()}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[34px] text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  isPlaying
                    ? 'bg-[#1C1814] text-[#FAF8F4]'
                    : 'bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4]'
                } disabled:opacity-60`}
              >
                {isLoadingAudio ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                    <span>स्वर तैयार...</span>
                  </>
                ) : isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>रोकें</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{audioUrl ? 'पुनः सुनें' : 'AI मार्गदर्शित संकल्प सुनें'}</span>
                  </>
                )}
              </button>

              {audioUrl && (
                <button
                  type="button"
                  onClick={() => void handleGenerateOrToggleAudio(0)}
                  aria-label="आरंभ से सुनें"
                  className="p-2 min-h-[34px] bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] text-[#645B50] hover:text-[#1C1814] rounded-md cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] dark:bg-[#1D1814] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] text-[#1C1814] dark:text-[#F4EFE6] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#1B6B46] shrink-0" aria-hidden="true" />
                    <span className="text-[#1B6B46]">कॉपी हुआ</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>कॉपी</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Live Scrubber when Sankalp Audio is Loaded */}
          {audioUrl && (
            <div className="flex items-center gap-3">
              <Volume2 className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span className="text-[11px] font-mono tabular-nums text-[#645B50] w-10">
                {formatAudioTime(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={duration > 0 ? duration : 1}
                step={0.1}
                value={Math.min(currentTime, duration || 1)}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  if (audioRef.current && Number.isFinite(next)) {
                    audioRef.current.currentTime = next;
                    setCurrentTime(next);
                  }
                }}
                aria-label="संकल्प ऑडियो प्रगति"
                className="flex-1 accent-[#B83B1D] h-1.5 cursor-pointer"
              />
              <span className="text-[11px] font-mono tabular-nums text-[#645B50] w-10 text-right">
                {formatAudioTime(duration)}
              </span>
            </div>
          )}

          {audioErrorHi && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9F2B2B] dark:text-[#F07373]">
              <span className="inline-flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{audioErrorHi}</span>
              </span>
              {isOffline && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('online');
                    setAudioErrorHi(null);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-[#B83B1D] text-[#FAF8F4] rounded cursor-pointer"
                >
                  <Wifi className="w-3 h-3" aria-hidden="true" />
                  <span>ऑनलाइन मोड चालू करें</span>
                </button>
              )}
            </div>
          )}

          {/* 6 Synchronized Liturgical Sankalp Steps */}
          <div className="space-y-2">
            {sankalpScripts.steps.map((step, idx) => {
              const isHighlighted = activeStepIdx === idx;
              return (
                <div
                  key={step.labelHi}
                  onClick={() => {
                    if (audioUrl) void handleGenerateOrToggleAudio(idx);
                  }}
                  className={`p-2.5 rounded-md transition-all duration-200 ${
                    audioUrl ? 'cursor-pointer hover:bg-[#FFFFFF]/70 dark:hover:bg-[#1D1814]/70' : ''
                  } ${
                    isHighlighted
                      ? 'bg-[#FCEEE9] dark:bg-[#2F1E17] border-l-2 border-[#B83B1D]'
                      : 'border-l-2 border-transparent'
                  }`}
                >
                  <p className="text-[11px] font-semibold text-[#B83B1D] mb-0.5">
                    {step.labelHi}
                  </p>
                  <p
                    className={`font-display text-base sm:text-[17px] leading-relaxed ${
                      isHighlighted
                        ? 'text-[#1C1814] dark:text-[#FAF8F4] font-semibold'
                        : 'text-[#1C1814] dark:text-[#F4EFE6]'
                    }`}
                  >
                    {step.textHi}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[#E4DDD1] dark:border-[#362E26]">
            <p className="text-xs font-semibold text-[#645B50] dark:text-[#B8ADA0] mb-1">
              सरल हिंदी भावार्थ
            </p>
            <p className="text-xs sm:text-sm leading-relaxed text-[#645B50] dark:text-[#B8ADA0]">
              {sankalpScripts.hindi}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
