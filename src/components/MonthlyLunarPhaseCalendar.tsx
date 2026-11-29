import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Moon,
} from 'lucide-react';
import { CityLocation } from '../data/indianCities';
import {
  HINDI_MONTHS_GREGORIAN,
  HINDI_WEEKDAYS_SHORT,
  LunarRitualCategory,
  MonthlyLunarPhaseCell,
  MonthlyMajorLunarEvent,
  formatTimeShortHi,
  generateMonthlyLunarPhaseCalendar,
} from '../lib/vedicPanchang';

interface MonthlyLunarPhaseCalendarProps {
  selectedDate: Date;
  todayDate: Date;
  city: CityLocation;
  onSelectDateAndOpenPanchang: (date: Date) => void;
}

type RitualFilterId = 'all' | 'syzygy' | 'vrat' | 'quarter';

const RITUAL_FILTER_OPTIONS: { id: RitualFilterId; labelHi: string }[] = [
  { id: 'all', labelHi: 'सभी दिन' },
  { id: 'syzygy', labelHi: 'पूर्णिमा व अमावस्या' },
  { id: 'vrat', labelHi: 'एकादशी व प्रदोष' },
  { id: 'quarter', labelHi: 'चतुर्थी व अष्टमी' },
];

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatShortDateHi(date: Date): string {
  return `${date.getDate()} ${HINDI_MONTHS_GREGORIAN[date.getMonth()]}`;
}

/**
 * Computes exact spherical lunar terminator SVG path for a disc centered at (cx, cy).
 * phaseAngleDeg: 0° = New Moon (dark), 90° = First Quarter (right lit),
 * 180° = Full Moon (all lit), 270° = Last Quarter (left lit).
 */
function buildMoonDiscLitPath(cx: number, cy: number, r: number, phaseAngleDeg: number): string {
  const norm = ((phaseAngleDeg % 360) + 360) % 360;
  const rad = (norm * Math.PI) / 180;
  const illum = (1 - Math.cos(rad)) / 2;

  if (illum <= 0.015) return '';
  if (illum >= 0.985) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`;
  }

  const isWaxing = rad < Math.PI;
  const termRx = Math.max(0.4, Math.abs(Math.cos(rad)) * r);

  if (isWaxing) {
    const termSweep = rad < Math.PI / 2 ? 0 : 1;
    return `M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A ${termRx.toFixed(2)} ${r} 0 0 ${termSweep} ${cx} ${cy - r} Z`;
  }

  const termSweep = rad < (3 * Math.PI) / 2 ? 0 : 1;
  return `M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} A ${termRx.toFixed(2)} ${r} 0 0 ${termSweep} ${cx} ${cy - r} Z`;
}

interface MoonPhaseGlyphProps {
  phaseAngle: number;
  size?: number;
  variant?: 'default' | 'purnima' | 'amavasya';
}

const MoonPhaseGlyph: React.FC<MoonPhaseGlyphProps> = ({
  phaseAngle,
  size = 26,
  variant = 'default',
}) => {
  const half = size / 2;
  const r = half - 2.2;
  const litPath = buildMoonDiscLitPath(half, half, r, phaseAngle);

  const ringStroke =
    variant === 'purnima'
      ? '#B83B1D'
      : variant === 'amavasya'
      ? '#1C1814'
      : '#BFB5A4';

  const ringWidth = variant === 'default' ? 1.1 : 1.75;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
      className="shrink-0"
    >
      <circle
        cx={half}
        cy={half}
        r={r}
        fill={variant === 'amavasya' ? '#1C1814' : '#2E2822'}
        stroke={ringStroke}
        strokeWidth={ringWidth}
      />
      {litPath && <path d={litPath} fill="#F4E7C8" />}
      {variant === 'purnima' && (
        <circle
          cx={half}
          cy={half}
          r={r + 1.1}
          fill="none"
          stroke="#B83B1D"
          strokeOpacity={0.35}
          strokeWidth={1}
        />
      )}
    </svg>
  );
};

interface RitualPlanGuide {
  headingHi: string;
  summaryHi: string;
  bestWindowHi: string;
  practicesHi: string[];
  mantraOrCharityHi: string;
}

function getRitualPlanForCell(cell: MonthlyLunarPhaseCell): RitualPlanGuide {
  if (cell.ritualCategory === 'purnima') {
    return {
      headingHi: 'पूर्णिमा महाव्रत, सत्यनारायण कथा एवं चन्द्र अर्घ्य',
      summaryHi:
        'पूर्ण चन्द्र की यह तिथि मन, भाव और संकल्प की पूर्णता का प्रतीक है। इस दिन प्रातः पवित्र स्नान, भगवान श्री सत्यनारायण पूजन और सायंकाल पूर्ण चन्द्र को अर्घ्य देना अत्यंत कल्याणकारी माना जाता है।',
      bestWindowHi: `प्रातः स्नान (${formatTimeShortHi(cell.sunriseMinutes)}) एवं चंद्रोदय के पश्चात् अर्घ्य (${formatTimeShortHi(cell.sunsetMinutes)} के बाद)`,
      practicesHi: [
        'प्रातः स्नान कर जल में गंगाजल या तुलसी दल मिलाकर सूर्य व चन्द्र स्मरण करें।',
        'परिवार सहित श्री सत्यनारायण कथा, विष्णु सहस्रनाम या श्रीसूक्त का पाठ करें।',
        'संध्या के समय कच्चे दूध व जल से पूर्ण चन्द्र को अर्घ्य अर्पित कर ध्यान करें।',
      ],
      mantraOrCharityHi:
        'दान: चावल, श्वेत वस्त्र, खीर या अन्नदान · मंत्र: ॐ सों सोमाय नमः / ॐ नमो भगवते वासुदेवाय',
    };
  }

  if (cell.ritualCategory === 'amavasya') {
    return {
      headingHi: 'अमावस्या पितृ तर्पण, दीपदान एवं मौन साधना',
      summaryHi:
        'नव चन्द्र (अमावस्या) अंतर्मुखी साधना, पितृ कृतज्ञता और पूर्व चक्र की शुद्धि का पावन दिवस है। इस दिन कोलाहल से दूर रहकर तर्पण, दान और आगामी शुक्ल पक्ष के संकल्प की आधारशिला रखी जाती है।',
      bestWindowHi: `प्रातः एवं मध्याह्न पितृ तर्पण (${formatTimeShortHi(cell.sunriseMinutes)} के बाद) · संध्या दीपदान (${formatTimeShortHi(cell.sunsetMinutes)})`,
      practicesHi: [
        'प्रातः स्नान कर पितरों के निमित्त जल, तिल एवं कुशा से श्रद्धापूर्वक तर्पण करें।',
        'पीपल वृक्ष के मूल में जल अर्पित कर संध्या समय तिल के तेल का दीपक प्रज्वलित करें।',
        'अंतर्मन की शांति हेतु मौन ध्यान करें और अगले शुक्ल पक्ष के सात्त्विक संकल्प लिखें।',
      ],
      mantraOrCharityHi:
        'दान: काले तिल, अन्न, गौ-सेवा या वस्त्र दान · मंत्र: ॐ पितृदेवताभ्यो नमः / ॐ नमः शिवाय',
    };
  }

  if (cell.ritualCategory === 'ekadashi') {
    return {
      headingHi: 'एकादशी व्रत, हरि नाम संकीर्तन एवं सात्त्विक संयम',
      summaryHi:
        'एकादशी भगवान श्रीहरि विष्णु को समर्पित श्रेष्ठ उपवास तिथि है। इस दिन अन्न-संयम, फलाहार, ध्यान और भगवद्गीता या विष्णु स्तोत्र के पाठ से चित्त निर्मल व एकाग्र होता है।',
      bestWindowHi: `प्रातः संकल्प (${formatTimeShortHi(cell.sunriseMinutes)}) एवं संध्या दीप-आरती`,
      practicesHi: [
        'प्रातः स्नान के बाद तुलसी दल सहित भगवान विष्णु का पूजन व व्रत संकल्प लें।',
        'दिनभर सात्त्विक आहार या फलाहार रखकर विष्णु सहस्रनाम अथवा गीता पाठ करें।',
        'द्वादशी के प्रातःकाल पारण मुहूर्त में दान के पश्चात व्रत पूर्ण करें।',
      ],
      mantraOrCharityHi:
        'दान: पीले फल, चना दाल या अन्न (द्वादशी पारण पर) · मंत्र: ॐ नमो भगवते वासुदेवाय',
    };
  }

  if (cell.ritualCategory === 'pradosh') {
    return {
      headingHi: 'प्रदोष व्रत एवं संध्या शिव आराधना',
      summaryHi:
        'त्रयोदशी तिथि की संध्या (प्रदोष काल) भगवान शिव और माता पार्वती के पूजन के लिए सर्वाधिक फलदायी मानी जाती है। यह समय मानसिक बाधाओं के शमन और आध्यात्मिक शांति का सूचक है।',
      bestWindowHi: `प्रदोष काल — सूर्यास्त (${formatTimeShortHi(cell.sunsetMinutes)}) से लगभग १ घंटा ३० मिनट तक`,
      practicesHi: [
        'सायंकाल सूर्यास्त से पूर्व पुनः स्नान या हस्त-पाद प्रक्षालन कर स्वच्छ वस्त्र धारण करें।',
        'शिवलिंग पर जल, बिल्वपत्र, भस्म एवं धूप-दीप अर्पित कर शिव पंचाक्षर का जप करें।',
        'प्रदोष कथा या शिव स्तुति का शांत भाव से पाठ करें।',
      ],
      mantraOrCharityHi:
        'दान: दुग्ध, श्वेत मिष्ठान्न या अन्न · मंत्र: ॐ नमः शिवाय / महामृत्युंजय मंत्र',
    };
  }

  if (cell.ritualCategory === 'chaturthi') {
    const isSankashti = cell.tithiNumber === 19;
    return {
      headingHi: isSankashti
        ? 'संकष्टी चतुर्थी व्रत एवं चन्द्र दर्शन पूजन'
        : 'विनायक चतुर्थी — श्री गणेश आराधना',
      summaryHi: isSankashti
        ? 'कृष्ण पक्ष की चतुर्थी विघ्नहर्ता श्री गणेश की उपासना और संध्या चंद्रोदय के पश्चात अर्घ्य देकर व्रत खोलने के लिए प्रसिद्ध है।'
        : 'शुक्ल पक्ष की विनायक चतुर्थी मध्याह्न में श्री गणेश के पूजन, नए संकल्पों के आरंभ और बुद्धि-विवेक की वृद्धि हेतु शुभ मानी जाती है।',
      bestWindowHi: isSankashti
        ? 'संध्या गणेश आरती एवं रात्रि चंद्रोदय के समय अर्घ्य'
        : 'मध्याह्न गणेश पूजन (लगभग ११:०० — १३:३०)',
      practicesHi: [
        'श्री गणेश को दूर्वा, सिंदूर, मोदक अथवा गुड़-तिल का नैवेद्य अर्पित करें।',
        'संकटनाशन गणेश स्तोत्र या गणपति अथर्वशीर्ष का पाठ करें।',
        isSankashti
          ? 'चंद्रोदय होने पर चन्द्रमा को अर्घ्य देकर सात्त्विक भोजन ग्रहण करें।'
          : 'दिन के प्रमुख कार्य गणेश स्मरण के साथ शांत मन से प्रारंभ करें।',
      ],
      mantraOrCharityHi: 'दान: गुड़, तिल, लड्डू या हरे वस्त्र · मंत्र: ॐ गं गणपतये नमः',
    };
  }

  if (cell.ritualCategory === 'ashtami') {
    const isShukla = cell.isShukla;
    return {
      headingHi: isShukla
        ? 'शुक्ल अष्टमी — शक्ति उपासना एवं अर्धचन्द्र चरण'
        : 'कालाष्टमी — भैरव स्मरण एवं आत्मसंयम',
      summaryHi: isShukla
        ? 'शुक्ल पक्ष का अर्धचन्द्र (प्रथम चतुर्थांश) माँ दुर्गा की उपासना, साहस और अधूरे कार्यों को गति देने का श्रेष्ठ दिवस है।'
        : 'कृष्ण पक्ष का अंतिम चतुर्थांश (कालाष्टमी) अनुशासन, समय-प्रबंधन, रक्षा साधना और नकारात्मक प्रवृत्तियों के त्याग का संकेत देता है।',
      bestWindowHi: `प्रातः पूजन एवं संध्या आरती (${formatTimeShortHi(cell.sunsetMinutes)})`,
      practicesHi: [
        isShukla
          ? 'देवी कवच, दुर्गा चालीसा या ललिता स्मरण के साथ दीप प्रज्वलित करें।'
          : 'कालभैरवाष्टक या शिव स्मरण कर संध्या समय सरसों के तेल का दीपक जलाएँ।',
        'अपने मासिक लक्ष्यों की समीक्षा कर अनावश्यक भटकाव से बचें।',
      ],
      mantraOrCharityHi: isShukla
        ? 'दान: फल, मिष्ठान्न या कन्या सम्मान · मंत्र: ॐ दुं दुर्गायै नमः'
        : 'दान: अन्न या श्वान-गौ सेवा · मंत्र: ॐ ह्रीं बटुकाय आपदुद्धारणाय कुरु कुरु बटुकाय ह्रीं',
    };
  }

  if (cell.isShukla) {
    return {
      headingHi: 'शुक्ल पक्ष (वर्धमान चन्द्र) — विस्तार व नवीन आरंभ',
      summaryHi:
        'बढ़ती हुई चन्द्र कलाएँ रचनात्मकता, नए संकल्प, अध्ययन, स्वास्थ्य निर्माण और सकारात्मक आदतों को पोषित करने में सहायक होती हैं।',
      bestWindowHi: `प्रातः ब्रह्ममुहूर्त व सूर्योदय (${formatTimeShortHi(cell.sunriseMinutes)})`,
      practicesHi: [
        'प्रातः सूर्य को जल अर्पित कर अपने मुख्य दैनिक संकल्प की शुरुआत करें।',
        'नए अध्ययन, योजना या दीर्घकालिक साधना अभ्यास को आगे बढ़ाएँ।',
        'संध्या समय शांत दीप प्रज्वलित कर कृतज्ञता अभ्यास करें।',
      ],
      mantraOrCharityHi: 'साधना भाव: वृद्धि, उत्साह व संकल्प · इष्ट स्मरण व गायत्री जप',
    };
  }

  return {
    headingHi: 'कृष्ण पक्ष (क्षीयमाण चन्द्र) — शुद्धि, समापन व स्वाध्याय',
    summaryHi:
      'घटती हुई चन्द्र कलाएँ लंबित कार्यों के समापन, अनावश्यक वस्तुओं के त्याग, ध्यान और आंतरिक संतुलन स्थापित करने के लिए अत्यंत अनुकूल मानी जाती हैं।',
    bestWindowHi: `प्रातः ध्यान (${formatTimeShortHi(cell.sunriseMinutes)}) व संध्या स्वाध्याय`,
    practicesHi: [
      'अधूरे कार्यों को व्यवस्थित रूप से पूर्ण करें और कार्यस्थल व मन की स्वच्छता पर ध्यान दें।',
      'हल्का, सुपाच्य सात्त्विक आहार और नियमित प्राणायाम अपनाएँ।',
      'रात्रि में विश्राम से पूर्व ५–१० मिनट मौन चिंतन करें।',
    ],
    mantraOrCharityHi: 'साधना भाव: विरक्ति, स्पष्टता व शुद्धि · ॐ नमः शिवाय या शांति पाठ',
  };
}

function matchesFilter(cell: MonthlyLunarPhaseCell, filter: RitualFilterId): boolean {
  if (filter === 'all') return true;
  if (filter === 'syzygy') {
    return cell.ritualCategory === 'purnima' || cell.ritualCategory === 'amavasya';
  }
  if (filter === 'vrat') {
    return cell.ritualCategory === 'ekadashi' || cell.ritualCategory === 'pradosh';
  }
  if (filter === 'quarter') {
    return cell.ritualCategory === 'chaturthi' || cell.ritualCategory === 'ashtami';
  }
  return true;
}

export const MonthlyLunarPhaseCalendar: React.FC<MonthlyLunarPhaseCalendarProps> = ({
  selectedDate,
  todayDate,
  city,
  onSelectDateAndOpenPanchang,
}) => {
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth());
  const [ritualFilter, setRitualFilter] = useState<RitualFilterId>('all');
  const [focusedDate, setFocusedDate] = useState<Date>(
    () => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate())
  );

  // Sync month & focused date when parent app date changes
  useEffect(() => {
    setViewYear(selectedDate.getFullYear());
    setViewMonth(selectedDate.getMonth());
    setFocusedDate(
      new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate())
    );
  }, [selectedDate]);

  const calendarData = useMemo(
    () => generateMonthlyLunarPhaseCalendar(viewYear, viewMonth, city, todayDate),
    [viewYear, viewMonth, city, todayDate]
  );

  // Ensure focusedDate always corresponds to a cell in the currently viewed month
  const activeCell = useMemo<MonthlyLunarPhaseCell>(() => {
    const exact = calendarData.cells.find((c) => isSameDay(c.date, focusedDate));
    if (exact && exact.isCurrentMonth) return exact;
    const todayInView = calendarData.cells.find((c) => c.isCurrentMonth && c.isToday);
    if (todayInView) return todayInView;
    const firstPurnima = calendarData.cells.find(
      (c) => c.isCurrentMonth && c.ritualCategory === 'purnima'
    );
    if (firstPurnima) return firstPurnima;
    return calendarData.cells.find((c) => c.isCurrentMonth) ?? calendarData.cells[0];
  }, [calendarData.cells, focusedDate]);

  const activeRitualGuide = useMemo(() => getRitualPlanForCell(activeCell), [activeCell]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
      setFocusedDate(new Date(viewYear - 1, 11, 1));
    } else {
      setViewMonth((m) => m - 1);
      setFocusedDate(new Date(viewYear, viewMonth - 1, 1));
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
      setFocusedDate(new Date(viewYear + 1, 0, 1));
    } else {
      setViewMonth((m) => m + 1);
      setFocusedDate(new Date(viewYear, viewMonth + 1, 1));
    }
  };

  const handleJumpCurrentMonth = () => {
    setViewYear(todayDate.getFullYear());
    setViewMonth(todayDate.getMonth());
    setFocusedDate(
      new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate())
    );
  };

  const renderMajorEventCard = (
    type: 'purnima' | 'amavasya',
    events: MonthlyMajorLunarEvent[]
  ) => {
    const isPurnima = type === 'purnima';
    const headingHi = isPurnima ? 'पूर्णिमा (पूर्ण चन्द्र)' : 'अमावस्या (नव चन्द्र)';
    const subtitleHi = isPurnima
      ? 'सत्यनारायण व्रत, चन्द्र अर्घ्य, तीर्थ स्नान एवं ध्यान'
      : 'पितृ तर्पण, दीपदान, पीपल पूजन एवं मौन साधना';

    return (
      <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-[#E4DDD1]">
          <div className="flex items-center gap-3">
            <MoonPhaseGlyph
              phaseAngle={isPurnima ? 180 : 0}
              size={34}
              variant={isPurnima ? 'purnima' : 'amavasya'}
            />
            <div>
              <h3 className="font-display text-xl text-[#1C1814] leading-snug">{headingHi}</h3>
              <p className="text-xs text-[#645B50] mt-0.5">{subtitleHi}</p>
            </div>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#645B50] shrink-0">
            {isPurnima ? '१००% कला' : '०% कला'}
          </span>
        </div>

        {events.length === 0 ? (
          <div className="py-3 text-sm text-[#645B50] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="leading-relaxed">
              {calendarData.monthNameHi} {calendarData.year} में कोई{' '}
              {isPurnima ? 'पूर्णिमा' : 'अमावस्या'} नहीं पड़ रही है।
            </p>
            <button
              type="button"
              onClick={handleNextMonth}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>अगला माह देखें</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E4DDD1]">
            {events.map((ev, idx) => {
              const isFocused = isSameDay(ev.observanceDate, activeCell.date);
              return (
                <div
                  key={`${ev.type}-${idx}`}
                  className={idx > 0 ? 'pt-4 mt-4 space-y-3' : 'space-y-3'}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <p className="text-xs text-[#645B50]">{ev.titleHi}</p>
                      <p className="font-display text-lg sm:text-xl text-[#1C1814] mt-0.5">
                        {ev.observanceDateStrHi},{' '}
                        <span className="text-[#645B50] font-normal">{ev.weekdayHi}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFocusedDate(ev.observanceDate)}
                      className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                        isFocused
                          ? 'bg-[#1C1814] text-[#FAF8F4] border-[#1C1814]'
                          : 'bg-[#FAF8F4] text-[#1C1814] border-[#E4DDD1] hover:border-[#B83B1D]'
                      }`}
                    >
                      {isFocused ? 'चयनित' : 'अनुष्ठान देखें'}
                    </button>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs pt-2 border-t border-[#E4DDD1]">
                    <div>
                      <dt className="text-[#645B50]">तिथि आरंभ</dt>
                      <dd className="mt-0.5 font-mono tabular-nums text-[#1C1814] font-medium">
                        {formatShortDateHi(ev.tithiStartDate)} ·{' '}
                        {formatTimeShortHi(ev.tithiStartMinutes)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#645B50]">तिथि समाप्ति ({isPurnima ? 'पूर्ण चन्द्र' : 'नव चन्द्र'})</dt>
                      <dd className="mt-0.5 font-mono tabular-nums text-[#1C1814] font-medium">
                        {formatShortDateHi(ev.tithiEndDate)} ·{' '}
                        {formatTimeShortHi(ev.tithiEndMinutes)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#645B50]">चन्द्र राशि व नक्षत्र</dt>
                      <dd className="mt-0.5 text-[#1C1814] font-medium">
                        {ev.chandraRashiHi} · {ev.nakshatraNameHi}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#645B50]">सूर्योदय / सूर्यास्त ({city.nameHi})</dt>
                      <dd className="mt-0.5 font-mono tabular-nums text-[#1C1814] font-medium">
                        {formatTimeShortHi(ev.sunriseMinutes)} / {formatTimeShortHi(ev.sunsetMinutes)}
                      </dd>
                    </div>
                  </dl>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      id="lunar-phase-calendar"
      aria-labelledby="lunar-phase-calendar-heading"
      className="scroll-mt-20 space-y-6"
    >
      {/* Section Header & Month Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#645B50]">
            मासिक चन्द्र कला दर्शिका · {calendarData.hinduMonthsSpanHi} मास · {city.nameHi}
          </p>
          <h2
            id="lunar-phase-calendar-heading"
            className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
          >
            मासिक चन्द्र कला एवं पूर्णिमा–अमावस्या कैलेंडर
          </h2>
          <p className="mt-1.5 text-sm text-[#645B50] max-w-2xl leading-relaxed">
            प्रत्येक दिन की सटीक चन्द्र कला, पूर्णिमा, अमावस्या, एकादशी व प्रदोष तिथियों के साथ अपने
            मासिक व्रत, पूजा और अनुष्ठान की पूर्व-योजना बनाएँ।
          </p>
        </div>

        {/* Month Switcher Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="पिछला महीना"
            className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#E4DDD1] bg-[#FFFFFF] text-[#1C1814] hover:border-[#B83B1D] hover:text-[#B83B1D] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <div className="min-w-[164px] text-center font-display text-lg text-[#1C1814] px-2">
            {calendarData.monthNameHi}{' '}
            <span className="font-mono tabular-nums">{calendarData.year}</span>
          </div>

          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="अगला महीना"
            className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#E4DDD1] bg-[#FFFFFF] text-[#1C1814] hover:border-[#B83B1D] hover:text-[#B83B1D] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleJumpCurrentMonth}
            className="px-3.5 h-10 text-xs font-medium rounded-md border border-[#E4DDD1] bg-[#F3EFE7] text-[#1C1814] hover:border-[#B83B1D] hover:text-[#B83B1D] transition-colors cursor-pointer whitespace-nowrap"
          >
            वर्तमान माह
          </button>
        </div>
      </div>

      {/* Purnima & Amavasya Highlight Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {renderMajorEventCard('purnima', calendarData.purnimaEvents)}
        {renderMajorEventCard('amavasya', calendarData.amavasyaEvents)}
      </div>

      {/* Main Split: Monthly Lunar Grid (8 cols) + Selected Day Ritual Planner (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Interactive Lunar Phase Month Grid */}
        <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
          {/* Toolbar: Filter Buttons & Compact Month Ritual Counts */}
          <div className="px-4 sm:px-5 py-3.5 bg-[#FAF8F4] border-b border-[#E4DDD1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div
              role="group"
              aria-label="अनुष्ठान तिथि फ़िल्टर"
              className="flex flex-wrap items-center gap-1.5"
            >
              {RITUAL_FILTER_OPTIONS.map((opt) => {
                const isActive = ritualFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRitualFilter(opt.id)}
                    aria-pressed={isActive}
                    className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[#1C1814] text-[#FAF8F4]'
                        : 'bg-[#FFFFFF] text-[#645B50] border border-[#E4DDD1] hover:text-[#1C1814] hover:border-[#B83B1D]'
                    }`}
                  >
                    {opt.labelHi}
                  </button>
                );
              })}
            </div>

            <div className="text-xs text-[#645B50] font-mono tabular-nums whitespace-nowrap">
              एकादशी: <strong className="text-[#1C1814]">{calendarData.ekadashiCount}</strong> ·
              प्रदोष: <strong className="text-[#1C1814]">{calendarData.pradoshCount}</strong>
            </div>
          </div>

          {/* Weekday Header */}
          <div className="grid grid-cols-7 bg-[#F3EFE7] border-b border-[#E4DDD1]">
            {HINDI_WEEKDAYS_SHORT.map((day, idx) => (
              <div
                key={day}
                className={`py-2.5 text-center text-xs font-semibold ${
                  idx === 0 ? 'text-[#B83B1D]' : 'text-[#645B50]'
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Lunar Phase Calendar Cells */}
          <div className="grid grid-cols-7 divide-x divide-y divide-[#E4DDD1]">
            {calendarData.cells.map((cell) => {
              const isSelected = isSameDay(cell.date, activeCell.date);
              const isMatch = matchesFilter(cell, ritualFilter);
              const isPurnima = cell.ritualCategory === 'purnima';
              const isAmavasya = cell.ritualCategory === 'amavasya';

              let cellBg = 'bg-[#FFFFFF] hover:bg-[#FAF8F4]';
              if (!cell.isCurrentMonth) {
                cellBg = 'bg-[#FAF8F4]/70 opacity-45 hover:opacity-75';
              } else if (isSelected) {
                cellBg = 'bg-[#F3EFE7] ring-2 ring-inset ring-[#B83B1D]';
              } else if (isPurnima) {
                cellBg = 'bg-[#FDF6EE] hover:bg-[#FAF0E2]';
              } else if (isAmavasya) {
                cellBg = 'bg-[#F4F1EC] hover:bg-[#ECE7DF]';
              }

              const dimNonMatching =
                cell.isCurrentMonth && ritualFilter !== 'all' && !isMatch ? 'opacity-35' : '';

              let ritualTextColor = 'text-[#645B50]';
              if (isPurnima) ritualTextColor = 'text-[#B83B1D] font-semibold';
              else if (isAmavasya) ritualTextColor = 'text-[#1C1814] font-semibold';
              else if (cell.ritualCategory === 'ekadashi')
                ritualTextColor = 'text-[#1B6B46] font-semibold';
              else if (cell.ritualCategory === 'pradosh' || cell.ritualCategory === 'chaturthi')
                ritualTextColor = 'text-[#78350F] font-medium';

              return (
                <button
                  key={`${cell.date.getFullYear()}-${cell.date.getMonth()}-${cell.dayNum}`}
                  type="button"
                  onClick={() => {
                    if (!cell.isCurrentMonth) {
                      setViewYear(cell.date.getFullYear());
                      setViewMonth(cell.date.getMonth());
                    }
                    setFocusedDate(cell.date);
                  }}
                  aria-pressed={isSelected}
                  aria-label={`${cell.dayNum} ${HINDI_MONTHS_GREGORIAN[cell.date.getMonth()]}, ${cell.tithiFullHi}, चन्द्र प्रकाश ${cell.moonIllumination}%`}
                  className={`relative min-h-[88px] sm:min-h-[104px] p-1.5 sm:p-2.5 flex flex-col justify-between text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B83B1D] ${cellBg} ${dimNonMatching}`}
                >
                  {/* Top Row: Day Number + Illumination % */}
                  <div className="flex items-start justify-between gap-1 w-full">
                    <span
                      className={`font-mono tabular-nums text-xs sm:text-sm font-semibold leading-none ${
                        cell.isToday
                          ? 'text-[#B83B1D] underline underline-offset-4'
                          : 'text-[#1C1814]'
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                    <span className="hidden sm:inline font-mono tabular-nums text-[10px] text-[#645B50] leading-none">
                      {cell.moonIllumination}%
                    </span>
                  </div>

                  {/* Center: Live Spherical SVG Moon Phase Disc */}
                  <div className="my-1 flex items-center justify-center">
                    <MoonPhaseGlyph
                      phaseAngle={cell.moonPhaseAngle}
                      size={26}
                      variant={isPurnima ? 'purnima' : isAmavasya ? 'amavasya' : 'default'}
                    />
                  </div>

                  {/* Bottom: Tithi & Ritual Label (Zero-Pill Clean Text) */}
                  <div className="w-full space-y-0.5">
                    <p className="text-[10px] sm:text-[11px] leading-tight text-[#1C1814] truncate">
                      <span className="text-[#645B50]">{cell.pakshaShortHi}</span>{' '}
                      {cell.tithiShortHi}
                    </p>
                    {cell.ritualTagHi && (
                      <p className={`text-[10px] leading-tight truncate ${ritualTextColor}`}>
                        {cell.ritualTagHi}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quiet Typographic Legend Footer */}
          <div className="px-4 sm:px-5 py-3 bg-[#FAF8F4] border-t border-[#E4DDD1] flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-xs text-[#645B50]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="inline-flex items-center gap-1.5">
                <MoonPhaseGlyph phaseAngle={180} size={14} variant="purnima" />
                <span className="text-[#B83B1D] font-medium">पूर्णिमा (पूर्ण चन्द्र)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MoonPhaseGlyph phaseAngle={0} size={14} variant="amavasya" />
                <span className="text-[#1C1814] font-medium">अमावस्या (नव चन्द्र)</span>
              </span>
              <span>
                <strong className="text-[#1B6B46] font-medium">एकादशी</strong> ·{' '}
                <strong className="text-[#78350F] font-medium">प्रदोष / चतुर्थी</strong>
              </span>
            </div>
            <span className="text-[11px]">किसी भी तिथि पर क्लिक कर अनुष्ठान योजना देखें</span>
          </div>
        </div>

        {/* Right 4 Columns: Selected Date Lunar Detail & Ritual Planner */}
        <aside
          aria-label="चयनित तिथि अनुष्ठान योजना"
          className="lg:col-span-4 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6 space-y-5"
        >
          {/* Selected Day Header + Large Moon Disc */}
          <div className="flex items-start gap-4 pb-4 border-b border-[#E4DDD1]">
            <MoonPhaseGlyph
              phaseAngle={activeCell.moonPhaseAngle}
              size={58}
              variant={
                activeCell.ritualCategory === 'purnima'
                  ? 'purnima'
                  : activeCell.ritualCategory === 'amavasya'
                  ? 'amavasya'
                  : 'default'
              }
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-[#645B50]">
                {activeCell.hinduMonthHi} मास · {activeCell.pakshaHi}
              </p>
              <h3 className="font-display text-xl text-[#1C1814] leading-snug mt-0.5">
                {activeCell.dayNum} {HINDI_MONTHS_GREGORIAN[activeCell.date.getMonth()]}{' '}
                <span className="font-mono tabular-nums">{activeCell.date.getFullYear()}</span>
              </h3>
              <p className="text-xs text-[#645B50] mt-0.5">
                {activeCell.weekdayHi} · {activeCell.phaseNameHi}
              </p>
            </div>
          </div>

          {/* Core Astronomical & Panchang Specs */}
          <dl className="divide-y divide-[#E4DDD1] text-xs sm:text-sm">
            <div className="py-2.5 flex items-baseline justify-between gap-3">
              <dt className="text-[#645B50]">तिथि (सूर्योदय)</dt>
              <dd className="text-right font-medium text-[#1C1814]">
                {activeCell.tithiFullHi}
                {activeCell.tithiEndMinutes !== null && (
                  <span className="block text-[11px] font-mono tabular-nums text-[#645B50] font-normal">
                    {formatTimeShortHi(activeCell.tithiEndMinutes)} तक
                  </span>
                )}
              </dd>
            </div>
            <div className="py-2.5 flex items-baseline justify-between gap-3">
              <dt className="text-[#645B50]">चन्द्र प्रकाश व कला</dt>
              <dd className="font-mono tabular-nums font-medium text-[#1C1814]">
                {activeCell.moonIllumination}% · {Math.round(activeCell.moonPhaseAngle)}°
              </dd>
            </div>
            {activeCell.exactSyzygyMinutes !== null && (
              <div className="py-2.5 flex items-baseline justify-between gap-3">
                <dt className="text-[#645B50]">
                  {activeCell.ritualCategory === 'purnima'
                    ? 'सटीक पूर्ण चन्द्र समय'
                    : 'सटीक नव चन्द्र समय'}
                </dt>
                <dd className="font-mono tabular-nums font-semibold text-[#B83B1D]">
                  {formatTimeShortHi(activeCell.exactSyzygyMinutes)}
                </dd>
              </div>
            )}
            <div className="py-2.5 flex items-baseline justify-between gap-3">
              <dt className="text-[#645B50]">नक्षत्र व चन्द्र राशि</dt>
              <dd className="font-medium text-[#1C1814] text-right">
                {activeCell.nakshatraNameHi} · {activeCell.chandraRashiHi}
              </dd>
            </div>
            <div className="py-2.5 flex items-baseline justify-between gap-3">
              <dt className="text-[#645B50]">सूर्योदय / सूर्यास्त</dt>
              <dd className="font-mono tabular-nums text-[#1C1814]">
                {formatTimeShortHi(activeCell.sunriseMinutes)} /{' '}
                {formatTimeShortHi(activeCell.sunsetMinutes)}
              </dd>
            </div>
          </dl>

          {/* Ritual Planning Guidance */}
          <div className="pt-4 border-t border-[#E4DDD1] space-y-3">
            <div className="flex items-start gap-2">
              <Moon className="w-4 h-4 text-[#B83B1D] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-[#645B50]">अनुष्ठान एवं व्रत योजना</p>
                <h4 className="font-display text-base sm:text-lg text-[#1C1814] leading-snug mt-0.5">
                  {activeRitualGuide.headingHi}
                </h4>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#1C1814] leading-relaxed">
              {activeRitualGuide.summaryHi}
            </p>

            <div className="bg-[#FAF8F4] border border-[#E4DDD1] rounded-md p-3 text-xs">
              <p className="font-semibold text-[#1C1814]">उपयुक्त अनुष्ठान समय</p>
              <p className="mt-0.5 text-[#645B50] leading-relaxed">
                {activeRitualGuide.bestWindowHi}
              </p>
            </div>

            <ul className="space-y-1.5 text-xs text-[#1C1814] leading-relaxed list-disc pl-4 marker:text-[#B83B1D]">
              {activeRitualGuide.practicesHi.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>

            <p className="text-xs text-[#645B50] leading-relaxed pt-2 border-t border-[#E4DDD1]">
              {activeRitualGuide.mantraOrCharityHi}
            </p>
          </div>

          {/* Primary Action: Jump to Full Daily Panchang & Muhurats for this Date */}
          <button
            type="button"
            onClick={() => onSelectDateAndOpenPanchang(activeCell.date)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <CalendarDays className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>इस तिथि का पूर्ण पंचांग व मुहूर्त देखें</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>
        </aside>
      </div>
    </section>
  );
};
