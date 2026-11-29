import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookText,
  ChevronDown,
  ChevronUp,
  Download,
  Headphones,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';

export interface DashaAudioLordInfo {
  nameHi: string;
  symbol: string;
  house: number;
  houseGroupHi: string;
  shortDomainHi: string;
  rashiNameHi: string;
  dignityShortHi: string;
  ruledSummaryHi: string;
  phalaProseHi: string;
  karakaHi: string;
  sadhanaUpayaHi: string;
  mantraHi: string;
}

export interface DashaAudioAxisInfo {
  codeHi: string;
  nameHi: string;
  distance: number;
  summaryHi: string;
  guidanceHi: string;
}

interface DashaAudioCompanionProps {
  userName?: string;
  lagnaRashiNameHi: string;
  maha: DashaAudioLordInfo;
  antar: DashaAudioLordInfo;
  mutualAxis: DashaAudioAxisInfo;
}

type ChapterId = 'full' | 'mahadasha' | 'antardasha';
type VoiceId = 'Kore' | 'Charon' | 'Zephyr';

interface ScriptSegment {
  titleHi: string;
  textHi: string;
}

const CHAPTER_OPTIONS: { id: ChapterId; labelHi: string; durationHintHi: string }[] = [
  { id: 'full', labelHi: 'संपूर्ण दशा ध्यान', durationHintHi: 'लगभग १.५ मिनट' },
  { id: 'mahadasha', labelHi: 'महादशा चिंतन', durationHintHi: 'लगभग १ मिनट' },
  { id: 'antardasha', labelHi: 'अन्तर्दशा व समन्वय', durationHintHi: 'लगभग १ मिनट' },
];

const VOICE_OPTIONS: { id: VoiceId; labelHi: string }[] = [
  { id: 'Kore', labelHi: 'सौम्य स्वर' },
  { id: 'Charon', labelHi: 'धीर स्वर' },
  { id: 'Zephyr', labelHi: 'मधुर स्वर' },
];

const SPEED_OPTIONS: { rate: number; labelHi: string }[] = [
  { rate: 0.85, labelHi: '0.85x शांत' },
  { rate: 0.95, labelHi: '0.95x ध्यान' },
  { rate: 1.0, labelHi: '1.0x सहज' },
];

function formatTimeMMSS(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function base64WavToObjectUrl(base64: string, mimeType = 'audio/wav'): string {
  const binaryStr = window.atob(base64);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

/**
 * Synthesizes a whisper-soft meditative Tanpura harmonic fifth drone (Om frequency ~136.1 Hz Sa-Pa-Sa)
 * purely via browser Web Audio API so zero external audio files are required.
 */
class AmbientTanpuraDrone {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private nodes: AudioNode[] = [];
  private oscillators: OscillatorNode[] = [];
  private isStarted = false;

  start(): void {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;

      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }

      if (!this.isStarted) {
        const ctx = this.ctx;
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, ctx.currentTime);

        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.setValueAtTime(340, ctx.currentTime);
        lowpass.Q.setValueAtTime(0.7, ctx.currentTime);

        // Subtle breathing LFO for warm organic tanpura shimmer
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.14, ctx.currentTime);
        lfoGain.gain.setValueAtTime(45, ctx.currentTime);
        lfo.connect(lfoGain);
        lfoGain.connect(lowpass.frequency);

        // Sa (136.1 Hz Om tuning), Pa (204.15 Hz), Upper Sa (272.2 Hz)
        const partials: { freq: number; type: OscillatorType; gain: number }[] = [
          { freq: 136.1, type: 'sine', gain: 0.48 },
          { freq: 136.45, type: 'triangle', gain: 0.12 },
          { freq: 204.15, type: 'sine', gain: 0.24 },
          { freq: 272.2, type: 'sine', gain: 0.16 },
        ];

        for (const p of partials) {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = p.type;
          osc.frequency.setValueAtTime(p.freq, ctx.currentTime);
          g.gain.setValueAtTime(p.gain, ctx.currentTime);
          osc.connect(g);
          g.connect(lowpass);
          osc.start();
          this.oscillators.push(osc);
          this.nodes.push(g);
        }

        lfo.start();
        this.oscillators.push(lfo);
        lowpass.connect(master);
        master.connect(ctx.destination);

        this.masterGain = master;
        this.nodes.push(lowpass, lfoGain, master);
        this.isStarted = true;
      }

      if (this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(
          Math.max(0.0001, this.masterGain.gain.value),
          now
        );
        this.masterGain.gain.linearRampToValueAtTime(0.048, now + 1.4);
      }
    } catch {
      // Ignore Web Audio autoplay restrictions gracefully
    }
  }

  fadeOut(): void {
    if (!this.masterGain || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(
        Math.max(0.0001, this.masterGain.gain.value),
        now
      );
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.8);
    } catch {
      // ignore
    }
  }

  dispose(): void {
    try {
      for (const osc of this.oscillators) {
        try {
          osc.stop();
        } catch {
          // ignore
        }
        osc.disconnect();
      }
      for (const node of this.nodes) {
        node.disconnect();
      }
      if (this.ctx) {
        void this.ctx.close();
      }
    } catch {
      // ignore
    } finally {
      this.oscillators = [];
      this.nodes = [];
      this.masterGain = null;
      this.ctx = null;
      this.isStarted = false;
    }
  }
}

function buildMeditativeSegments(
  chapter: ChapterId,
  userName: string | undefined,
  lagnaRashiNameHi: string,
  maha: DashaAudioLordInfo,
  antar: DashaAudioLordInfo,
  mutualAxis: DashaAudioAxisInfo
): ScriptSegment[] {
  const cleanName = userName?.trim();
  const greeting = cleanName ? `${cleanName} जी, ` : '';

  const introSegment: ScriptSegment = {
    titleHi: '१. शांत श्वास एवं ध्यान आवाह्न',
    textHi: `ॐ। ${greeting}एक गहरी, कोमल और शांत श्वास भीतर लें... और धीरे-धीरे बाहर छोड़ें। आज हम आपके ${lagnaRashiNameHi} लग्न के अनुसार वर्तमान विंशोत्तरी दशा की लय को शांतिपूर्वक अनुभव करेंगे।`,
  };

  const mahaSegment: ScriptSegment = {
    titleHi: `२. ${maha.nameHi} महादशा का दीर्घकालिक प्रवाह`,
    textHi: `इस समय आपके जीवन की मुख्य दिशा ${maha.nameHi} महादशा द्वारा निर्मित हो रही है। आपकी कुंडली में ${maha.nameHi} भाव ${maha.house} में ${maha.rashiNameHi} राशि के भीतर स्थित हैं, जहाँ उनका बल ${maha.dignityShortHi} है। ${maha.phalaProseHi} स्वाभाविक रूप से ${maha.nameHi} आपके भीतर ${maha.karakaHi} के गुणों को परिपक्व कर रहे हैं।`,
  };

  const antarSegment: ScriptSegment = {
    titleHi: `३. ${antar.nameHi} अन्तर्दशा का वर्तमान फोकस`,
    textHi: `इस महादशा के भीतर वर्तमान सूक्ष्म चरण ${antar.nameHi} अन्तर्दशा का है। जन्म कुंडली के भाव ${antar.house} में ${antar.rashiNameHi} राशि में विराजमान ${antar.nameHi} इस अवधि में ${antar.shortDomainHi} से जुड़े अनुभवों को केंद्र में ला रहे हैं। ${antar.phalaProseHi}`,
  };

  const synergyClosingSegment: ScriptSegment = {
    titleHi: '४. पारस्परिक समन्वय एवं शांति संकल्प',
    textHi: `${maha.nameHi} और ${antar.nameHi} के बीच ${mutualAxis.nameHi} का संबंध बन रहा है। ${mutualAxis.guidanceHi} इस अवधि के लिए सौम्य साधना यह है: ${maha.sadhanaUpayaHi} मन में इस पावन मंत्र का स्मरण करें: ${maha.mantraHi} समय की इस लय के साथ शांत, सजग और संतुलित रहें। ॐ शांतिः, शांतिः, शांतिः।`,
  };

  if (chapter === 'mahadasha') {
    return [
      introSegment,
      mahaSegment,
      {
        titleHi: '३. महादशा साधना एवं मंत्र चिंतन',
        textHi: `${maha.nameHi} महादशा का सर्वोत्तम उपयोग धैर्य और सजग कर्म से होता है। ${maha.sadhanaUpayaHi} एक शांत श्वास के साथ मंत्र का स्मरण करें: ${maha.mantraHi} ॐ शांतिः, शांतिः, शांतिः।`,
      },
    ];
  }

  if (chapter === 'antardasha') {
    return [
      {
        titleHi: '१. वर्तमान क्षण में स्थिरता',
        textHi: `ॐ। ${greeting}एक शांत श्वास लें और अपने मन को वर्तमान क्षण में स्थिर करें। आइए ${maha.nameHi} महादशा के भीतर सक्रिय ${antar.nameHi} अन्तर्दशा के संकेत को समझें।`,
      },
      antarSegment,
      {
        titleHi: '३. पारस्परिक योग एवं व्यावहारिक संकल्प',
        textHi: `दोनों स्वामियों के बीच ${mutualAxis.nameHi} बन रहा है। ${mutualAxis.summaryHi} ${mutualAxis.guidanceHi} ${antar.sadhanaUpayaHi} ॐ शांतिः, शांतिः, शांतिः।`,
      },
    ];
  }

  return [introSegment, mahaSegment, antarSegment, synergyClosingSegment];
}

export const DashaAudioCompanion: React.FC<DashaAudioCompanionProps> = ({
  userName,
  lagnaRashiNameHi,
  maha,
  antar,
  mutualAxis,
}) => {
  const [chapter, setChapter] = useState<ChapterId>('full');
  const [voice, setVoice] = useState<VoiceId>('Kore');
  const [playbackRate, setPlaybackRate] = useState<number>(0.95);
  const [ambientDroneEnabled, setAmbientDroneEnabled] = useState<boolean>(true);
  const [showScript, setShowScript] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [activeAudioUrl, setActiveAudioUrl] = useState<string | null>(null);
  const [errorHi, setErrorHi] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const droneRef = useRef<AmbientTanpuraDrone | null>(null);
  const activeRequestIdRef = useRef<number>(0);

  const segments = useMemo(
    () =>
      buildMeditativeSegments(
        chapter,
        userName,
        lagnaRashiNameHi,
        maha,
        antar,
        mutualAxis
      ),
    [chapter, userName, lagnaRashiNameHi, maha, antar, mutualAxis]
  );

  const fullScriptHi = useMemo(
    () => segments.map((s) => s.textHi).join('\n\n'),
    [segments]
  );

  const cacheKey = useMemo(
    () => `${voice}|${chapter}|${fullScriptHi}`,
    [voice, chapter, fullScriptHi]
  );

  // Determine which contemplation segment is approximately active based on elapsed ratio
  const activeSegmentIndex = useMemo(() => {
    if (!isPlaying && currentTime === 0) return -1;
    if (duration <= 0) return 0;
    const progress = Math.min(0.999, Math.max(0, currentTime / duration));
    const totalChars = segments.reduce((acc, s) => acc + s.textHi.length, 0);
    if (totalChars <= 0) return 0;
    const targetChar = progress * totalChars;
    let running = 0;
    for (let i = 0; i < segments.length; i++) {
      running += segments[i].textHi.length;
      if (targetChar <= running) return i;
    }
    return segments.length - 1;
  }, [isPlaying, currentTime, duration, segments]);

  const stopPlayback = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
    }
    setIsPlaying(false);
    droneRef.current?.fadeOut();
  }, []);

  // Reset active player smoothly when user changes chapter, voice, or birth chart
  useEffect(() => {
    activeRequestIdRef.current += 1;
    stopPlayback();
    setIsLoading(false);
    setErrorHi(null);
    setCurrentTime(0);
    setDuration(0);

    const existingUrl = audioCacheRef.current.get(cacheKey) ?? null;
    setActiveAudioUrl(existingUrl);
    if (audioRef.current) {
      audioRef.current.src = existingUrl ?? '';
      audioRef.current.currentTime = 0;
    }
  }, [cacheKey, stopPlayback]);

  // Keep playback speed synchronized on active <audio>
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Synchronize ambient Tanpura drone with play state and toggle
  useEffect(() => {
    if (isPlaying && ambientDroneEnabled) {
      if (!droneRef.current) {
        droneRef.current = new AmbientTanpuraDrone();
      }
      droneRef.current.start();
    } else {
      droneRef.current?.fadeOut();
    }
  }, [isPlaying, ambientDroneEnabled]);

  // Cleanup audio object URLs & Web Audio context on unmount
  useEffect(() => {
    const cacheMap = audioCacheRef.current;
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      droneRef.current?.dispose();
      for (const url of cacheMap.values()) {
        URL.revokeObjectURL(url);
      }
      cacheMap.clear();
    };
  }, []);

  const playUrl = useCallback(
    async (url: string) => {
      const audio = audioRef.current;
      if (!audio) return;
      if (audio.src !== url) {
        audio.src = url;
      }
      audio.playbackRate = playbackRate;
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setErrorHi('ब्राउज़र ने ऑडियो स्वतः चलाने से रोका — कृपया पुनः ‘सुनें’ बटन दबाएँ।');
        setIsPlaying(false);
      }
    },
    [playbackRate]
  );

  const handleTogglePlay = async () => {
    setErrorHi(null);
    const audio = audioRef.current;

    if (isPlaying && audio) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    const cachedUrl = audioCacheRef.current.get(cacheKey);
    if (cachedUrl) {
      setActiveAudioUrl(cachedUrl);
      await playUrl(cachedUrl);
      return;
    }

    // Generate meditative Hindi TTS via server-side Gemini 3.8 Flash Lite TTS
    const requestId = ++activeRequestIdRef.current;
    setIsLoading(true);
    try {
      const res = await fetch('/api/dasha-phala-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scriptHi: fullScriptHi,
          voiceName: voice,
          styleHint:
            'Slow, serene, meditative Hindi spiritual narration with gentle breath pauses, warm devotional clarity, and tranquil unhurried pacing',
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        audioBase64?: string;
        mimeType?: string;
        error?: string;
      };

      if (requestId !== activeRequestIdRef.current) return;

      if (!res.ok || !payload.audioBase64) {
        throw new Error(
          payload.error ||
            'ध्यान ऑडियो तैयार करने में अस्थायी समस्या आई। कृपया पुनः प्रयास करें।'
        );
      }

      const objectUrl = base64WavToObjectUrl(
        payload.audioBase64,
        payload.mimeType || 'audio/wav'
      );
      audioCacheRef.current.set(cacheKey, objectUrl);
      setActiveAudioUrl(objectUrl);
      setIsLoading(false);
      await playUrl(objectUrl);
    } catch (err: unknown) {
      if (requestId !== activeRequestIdRef.current) return;
      setIsLoading(false);
      setIsPlaying(false);
      setErrorHi(
        err instanceof Error
          ? err.message
          : 'ध्यान ऑडियो तैयार करने में अस्थायी समस्या आई। कृपया पुनः प्रयास करें।'
      );
    }
  };

  const handleRestart = () => {
    const audio = audioRef.current;
    if (!audio || !activeAudioUrl) return;
    audio.currentTime = 0;
    setCurrentTime(0);
    if (!isPlaying) {
      void playUrl(activeAudioUrl);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(e.target.value);
    setCurrentTime(nextTime);
    if (audioRef.current) {
      audioRef.current.currentTime = nextTime;
    }
  };

  const handleDownload = () => {
    if (!activeAudioUrl) return;
    const link = document.createElement('a');
    link.href = activeAudioUrl;
    link.download = `dasha-dhyan-${chapter}-${voice.toLowerCase()}.wav`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const activeChapterMeta =
    CHAPTER_OPTIONS.find((c) => c.id === chapter) ?? CHAPTER_OPTIONS[0];
  const progressPct =
    duration > 0 ? Math.min(100, Math.round((currentTime / duration) * 100)) : 0;

  return (
    <div
      aria-label="विंशोत्तरी दशा ध्यान श्रवण साथी"
      className="px-5 sm:px-7 py-4 bg-[#FAF8F4] border-b border-[#E4DDD1] space-y-3.5"
    >
      {/* Hidden native audio element for reliable seeking, duration & speed control */}
      <audio
        ref={audioRef}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          if (Number.isFinite(el.duration)) {
            setDuration(el.duration);
          }
          el.playbackRate = playbackRate;
        }}
        onTimeUpdate={(e) => {
          setCurrentTime(e.currentTarget.currentTime);
        }}
        onEnded={() => {
          setIsPlaying(false);
          droneRef.current?.fadeOut();
        }}
        onPause={() => {
          setIsPlaying(false);
        }}
        onPlay={() => {
          setIsPlaying(true);
        }}
      />

      {/* Top Row: Title + Primary Play CTA + Utility Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            onClick={() => void handleTogglePlay()}
            disabled={isLoading}
            aria-label={
              isLoading
                ? 'ध्यान ऑडियो तैयार हो रहा है'
                : isPlaying
                ? 'श्रवण रोकें'
                : 'हिंदी ध्यान श्रवण आरंभ करें'
            }
            className="mt-0.5 inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#B83B1D] hover:bg-[#932D15] disabled:opacity-70 text-[#FAF8F4] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
            ) : isPlaying ? (
              <Pause className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {isLoading
                ? 'स्वर तैयार हो रहा है...'
                : isPlaying
                ? 'रोकें'
                : currentTime > 0 && activeAudioUrl
                ? 'जारी रखें'
                : 'ध्यान श्रवण सुनें'}
            </span>
          </button>

          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1814]">
              <Headphones className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
              <span>दशा ध्यान श्रवण साथी (हिंदी ऑडियो)</span>
            </p>
            <p className="mt-0.5 text-xs text-[#645B50] leading-relaxed">
              <span>
                {maha.nameHi} महादशा व {antar.nameHi} अन्तर्दशा का शांत, ध्यानमय हिंदी वाचन
              </span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#1C1814]">
                {activeChapterMeta.durationHintHi}
              </span>
            </p>
          </div>
        </div>

        {/* Secondary Controls: Tanpura Drone, Speed, Transcript Toggle, Download */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAmbientDroneEnabled((prev) => !prev)}
            aria-pressed={ambientDroneEnabled}
            title="ध्यान के साथ सौम्य तम्बूरा नाद चालू या बंद करें"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              ambientDroneEnabled
                ? 'bg-[#EAF3EE] border-[#1B6B46]/40 text-[#1B6B46]'
                : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50] hover:border-[#B83B1D]'
            }`}
          >
            {ambientDroneEnabled ? (
              <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{ambientDroneEnabled ? 'तम्बूरा नाद: चालू' : 'तम्बूरा नाद: बंद'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowScript((prev) => !prev)}
            aria-expanded={showScript}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookText className="w-3.5 h-3.5 text-[#645B50] shrink-0" aria-hidden="true" />
            <span>{showScript ? 'ध्यान पाठ छुपाएँ' : 'ध्यान पाठ देखें'}</span>
            {showScript ? (
              <ChevronUp className="w-3.5 h-3.5 text-[#645B50]" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-[#645B50]" aria-hidden="true" />
            )}
          </button>

          {activeAudioUrl && (
            <button
              type="button"
              onClick={handleDownload}
              title="ध्यान ऑडियो (WAV) डाउनलोड करें"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-[#645B50] shrink-0" aria-hidden="true" />
              <span>WAV सहेजें</span>
            </button>
          )}
        </div>
      </div>

      {/* Chapter, Voice & Pace Selector Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pt-2.5 border-t border-[#E4DDD1]/80">
        {/* Chapter Choices */}
        <div
          role="group"
          aria-label="ध्यान अध्याय चुनें"
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="text-[11px] font-medium text-[#645B50] mr-1">अध्याय:</span>
          {CHAPTER_OPTIONS.map((opt) => {
            const active = chapter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setChapter(opt.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#FFFFFF] border-[#B83B1D] text-[#B83B1D]'
                    : 'bg-transparent border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                {opt.labelHi}
              </button>
            );
          })}
        </div>

        {/* Voice Persona & Speed */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div role="group" aria-label="वाचक स्वर चुनें" className="flex items-center gap-1">
            <span className="text-[11px] font-medium text-[#645B50] mr-0.5">स्वर:</span>
            {VOICE_OPTIONS.map((v) => {
              const active = voice === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVoice(v.id)}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#1C1814] text-[#FAF8F4]'
                      : 'bg-[#F3EFE7] text-[#645B50] hover:text-[#1C1814]'
                  }`}
                >
                  {v.labelHi}
                </button>
              );
            })}
          </div>

          <div role="group" aria-label="वाचन गति चुनें" className="flex items-center gap-1">
            <span className="text-[11px] font-medium text-[#645B50] mr-0.5">गति:</span>
            {SPEED_OPTIONS.map((s) => {
              const active = playbackRate === s.rate;
              return (
                <button
                  key={s.rate}
                  type="button"
                  onClick={() => setPlaybackRate(s.rate)}
                  className={`px-2 py-1 text-[11px] font-mono tabular-nums rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#1C1814] text-[#FAF8F4]'
                      : 'bg-[#F3EFE7] text-[#645B50] hover:text-[#1C1814]'
                  }`}
                >
                  {s.labelHi}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Playback Scrubber (shown once audio is ready or playing) */}
      {(activeAudioUrl || isLoading) && (
        <div className="pt-2.5 border-t border-[#E4DDD1]/80 flex items-center gap-3">
          {activeAudioUrl && (
            <button
              type="button"
              onClick={handleRestart}
              title="आरंभ से सुनें"
              aria-label="ध्यान ऑडियो आरंभ से सुनें"
              className="p-1.5 bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#645B50] hover:text-[#1C1814] rounded cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          <div className="flex-1 flex items-center gap-3 min-w-0">
            <span className="font-mono text-[11px] tabular-nums text-[#1C1814] shrink-0">
              {formatTimeMMSS(currentTime)}
            </span>

            <div className="relative flex-1 flex items-center">
              <input
                type="range"
                min={0}
                max={duration > 0 ? duration : 100}
                step={0.25}
                value={duration > 0 ? Math.min(currentTime, duration) : 0}
                disabled={!activeAudioUrl || duration <= 0}
                onChange={handleSeek}
                aria-label="ध्यान ऑडियो समय-रेखा"
                className="w-full h-1.5 accent-[#B83B1D] bg-[#E4DDD1] rounded-full cursor-pointer disabled:opacity-50"
              />
            </div>

            <span className="font-mono text-[11px] tabular-nums text-[#645B50] shrink-0">
              {isLoading ? '--:--' : formatTimeMMSS(duration)}
            </span>

            <span className="hidden sm:inline font-mono text-[11px] tabular-nums text-[#645B50] shrink-0">
              ({progressPct}%)
            </span>
          </div>
        </div>
      )}

      {/* Clear Error Message Banner (never masks API failures) */}
      {errorHi && (
        <div
          role="alert"
          className="p-3 bg-[#FCEEE9] border border-[#B83B1D]/30 rounded-md flex items-center justify-between gap-3 text-xs text-[#7D2410]"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-[#B83B1D] shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorHi}</span>
          </div>
          <button
            type="button"
            onClick={() => void handleTogglePlay()}
            className="px-2.5 py-1 bg-[#FFFFFF] border border-[#B83B1D]/40 text-[#B83B1D] font-medium rounded hover:bg-[#FAF8F4] cursor-pointer whitespace-nowrap shrink-0"
          >
            पुनः प्रयास
          </button>
        </div>
      )}

      {/* Collapsible Follow-Along Meditative Hindi Transcript */}
      {showScript && (
        <div className="pt-3 border-t border-[#E4DDD1] space-y-3">
          <p className="text-[11px] font-medium text-[#645B50]">
            ध्यान वाचन पाठ ({activeChapterMeta.labelHi}) — सुनते समय शांत चित्त से अनुसरण करें
          </p>
          <div className="space-y-2.5">
            {segments.map((seg, idx) => {
              const isCurrent = activeSegmentIndex === idx;
              return (
                <div
                  key={seg.titleHi}
                  className={`p-3.5 rounded-md border transition-colors ${
                    isCurrent
                      ? 'bg-[#FFFFFF] border-[#B83B1D]/60'
                      : 'bg-[#FFFFFF]/70 border-[#E4DDD1]'
                  }`}
                >
                  <p
                    className={`text-xs font-semibold ${
                      isCurrent ? 'text-[#B83B1D]' : 'text-[#1C1814]'
                    }`}
                  >
                    {seg.titleHi}
                  </p>
                  <p className="mt-1.5 text-xs sm:text-sm leading-[1.85] text-[#352F29]">
                    {seg.textHi}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
