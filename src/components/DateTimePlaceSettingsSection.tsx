import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Crosshair,
  Globe,
  MapPin,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  CityLocation,
  CityRegion,
  INDIAN_CITIES,
  matchesCityQuery,
} from '../data/indianCities';
import {
  PanchangData,
  formatCoordsHi,
  formatTimeShortHi,
} from '../lib/vedicPanchang';

interface DateTimePlaceSettingsSectionProps {
  panchang: PanchangData;
  selectedDate: Date;
  selectedCity: CityLocation;
  liveMinute: number;
  customTimeMinute: number | null;
  onSelectDate: (date: Date) => void;
  onSelectCity: (city: CityLocation) => void;
  onChangeCustomTimeMinute: (minute: number | null) => void;
}

function toInputDateValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function minutesToTimeInput(totalMinutes: number): string {
  const safe = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const DateTimePlaceSettingsSection: React.FC<
  DateTimePlaceSettingsSectionProps
> = ({
  panchang,
  selectedDate,
  selectedCity,
  liveMinute,
  customTimeMinute,
  onSelectDate,
  onSelectCity,
  onChangeCustomTimeMinute,
}) => {
  const [cityQuery, setCityQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<'all' | CityRegion>('all');
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [customLat, setCustomLat] = useState(String(selectedCity.lat));
  const [customLon, setCustomLon] = useState(String(selectedCity.lon));
  const [customTz, setCustomTz] = useState(String(selectedCity.tzOffset));
  const [showCustomCoords, setShowCustomCoords] = useState(false);

  const activeTimeMinute = customTimeMinute ?? liveMinute;
  const isCustomTime = customTimeMinute !== null;

  const indiaCount = useMemo(
    () => INDIAN_CITIES.filter((c) => c.region !== 'global').length,
    []
  );
  const globalCount = INDIAN_CITIES.length - indiaCount;

  const filteredCities = useMemo(() => {
    return INDIAN_CITIES.filter((c) => {
      if (regionFilter === 'india' && c.region === 'global') return false;
      if (regionFilter === 'global' && c.region !== 'global') return false;
      return matchesCityQuery(c, cityQuery);
    });
  }, [cityQuery, regionFilter]);

  const handleDateInputChange = (val: string) => {
    if (!val) return;
    const parts = val.split('-').map(Number);
    if (parts.length === 3 && !parts.some(Number.isNaN)) {
      onSelectDate(new Date(parts[0], parts[1] - 1, parts[2]));
    }
  };

  const handleQuickOffset = (daysOffset: number) => {
    const now = new Date();
    onSelectDate(
      new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysOffset)
    );
  };

  const handleTimeInputChange = (val: string) => {
    if (!val) return;
    const parts = val.split(':').map(Number);
    if (parts.length === 2 && !parts.some(Number.isNaN)) {
      const mins = Math.max(0, Math.min(1439, parts[0] * 60 + parts[1]));
      onChangeCustomTimeMinute(mins);
    }
  };

  const handleUseGeolocation = () => {
    if (!('geolocation' in navigator)) {
      setGeoMessage('आपके ब्राउज़र में स्थान सेवा उपलब्ध नहीं है।');
      return;
    }
    setGeoLoading(true);
    setGeoMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        const tzOffset = -new Date().getTimezoneOffset() / 60;
        onSelectCity({
          id: 'current-gps',
          nameHi: 'वर्तमान स्थान',
          stateHi: formatCoordsHi(lat, lon),
          lat,
          lon,
          tzOffset,
        });
        setCustomLat(String(lat));
        setCustomLon(String(lon));
        setCustomTz(String(tzOffset));
        setGeoLoading(false);
        setGeoMessage('आपका वर्तमान स्थान सफलतापूर्वक चयनित किया गया।');
      },
      () => {
        setGeoLoading(false);
        setGeoMessage(
          'स्थान की अनुमति प्राप्त नहीं हुई। कृपया नीचे सूची से शहर चुनें।'
        );
      },
      { timeout: 8000 }
    );
  };

  const handleApplyCustomCoords = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = parseFloat(customLat);
    const lon = parseFloat(customLon);
    const tz = parseFloat(customTz);
    if (
      Number.isNaN(lat) ||
      Number.isNaN(lon) ||
      Number.isNaN(tz) ||
      lat < -66 ||
      lat > 66 ||
      lon < -180 ||
      lon > 180 ||
      tz < -12 ||
      tz > 14
    ) {
      setGeoMessage(
        'कृपया मान्य अक्षांश (-66 से 66), देशांतर (-180 से 180) व समय क्षेत्र (-12 से +14) दर्ज करें।'
      );
      return;
    }
    onSelectCity({
      id: 'custom-coords',
      nameHi: 'चयनित निर्देशांक',
      stateHi: formatCoordsHi(lat, lon),
      lat,
      lon,
      tzOffset: tz,
    });
    setGeoMessage('कस्टम अक्षांश, देशांतर व समय क्षेत्र लागू कर दिए गए हैं।');
  };

  return (
    <section
      id="datetime-place-settings"
      aria-labelledby="datetime-place-heading"
      className="space-y-5 scroll-mt-24"
    >
      {/* Active Reference Summary Header */}
      <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E4DDD1]">
          <div>
            <p className="text-xs text-[#645B50]">
              Date, Time &amp; Place · पंचांग व मुहूर्त गणना आधार
            </p>
            <h2
              id="datetime-place-heading"
              className="font-display text-xl sm:text-2xl text-[#1C1814] mt-0.5"
            >
              तिथि, समय एवं स्थान सेटिंग्स
            </h2>
          </div>

          <div className="text-xs text-[#645B50] font-mono tabular-nums">
            सक्रिय:{' '}
            <strong className="text-[#1C1814]">
              {panchang.dateStrHi} · {formatTimeShortHi(activeTimeMinute)} ·{' '}
              {selectedCity.nameHi}
            </strong>
          </div>
        </div>

        {/* Date & Time 2-Column Controls */}
        <div className="pt-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Date Selector */}
          <div className="space-y-3">
            <label
              htmlFor="settings-panchang-date"
              className="flex items-center gap-2 text-sm font-semibold text-[#1C1814]"
            >
              <Calendar className="w-4 h-4 text-[#B83B1D]" aria-hidden="true" />
              <span>दिनांक (Date)</span>
            </label>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                id="settings-panchang-date"
                type="date"
                value={toInputDateValue(selectedDate)}
                onChange={(e) => handleDateInputChange(e.target.value)}
                className="px-3.5 py-2 min-h-[40px] bg-[#FAF8F4] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md font-mono text-sm text-[#1C1814] outline-none"
              />

              <button
                type="button"
                onClick={() => handleQuickOffset(-1)}
                className="px-3 py-2 min-h-[40px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] rounded-md hover:border-[#B83B1D] hover:text-[#B83B1D] cursor-pointer whitespace-nowrap"
              >
                बीता कल
              </button>
              <button
                type="button"
                onClick={() => handleQuickOffset(0)}
                className="px-3 py-2 min-h-[40px] text-xs font-medium bg-[#F3EFE7] border border-[#E4DDD1] rounded-md hover:border-[#B83B1D] hover:text-[#B83B1D] cursor-pointer whitespace-nowrap"
              >
                आज
              </button>
              <button
                type="button"
                onClick={() => handleQuickOffset(1)}
                className="px-3 py-2 min-h-[40px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] rounded-md hover:border-[#B83B1D] hover:text-[#B83B1D] cursor-pointer whitespace-nowrap"
              >
                आने वाला कल
              </button>
            </div>

            <p className="text-xs text-[#645B50]">
              {panchang.weekdayHi} · {panchang.purnimantaMonthHi} मास (
              {panchang.pakshaHi}) · विक्रम संवत् {panchang.vikramSamvat}
            </p>
          </div>

          {/* Time Selector */}
          <div className="space-y-3 lg:border-l lg:border-[#E4DDD1] lg:pl-6">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="settings-panchang-time"
                className="flex items-center gap-2 text-sm font-semibold text-[#1C1814]"
              >
                <Clock className="w-4 h-4 text-[#B83B1D]" aria-hidden="true" />
                <span>समय (Time)</span>
              </label>

              <span
                className={`text-xs font-medium ${
                  isCustomTime ? 'text-[#B83B1D]' : 'text-[#1B6B46]'
                }`}
              >
                {isCustomTime ? 'कस्टम समय सक्रिय' : 'लाइव घड़ी सक्रिय'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                id="settings-panchang-time"
                type="time"
                value={minutesToTimeInput(activeTimeMinute)}
                onChange={(e) => handleTimeInputChange(e.target.value)}
                className="px-3.5 py-2 min-h-[40px] bg-[#FAF8F4] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md font-mono text-sm text-[#1C1814] outline-none"
              />

              <button
                type="button"
                onClick={() => onChangeCustomTimeMinute(null)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium border rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  !isCustomTime
                    ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                    : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D]'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>वर्तमान समय (Live)</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onChangeCustomTimeMinute(Math.round(panchang.sunriseMinutes))
                }
                className="px-3 py-2 min-h-[40px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] rounded-md hover:border-[#B83B1D] cursor-pointer whitespace-nowrap"
              >
                सूर्योदय
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeCustomTimeMinute(Math.round(panchang.solarNoonMinutes))
                }
                className="px-3 py-2 min-h-[40px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] rounded-md hover:border-[#B83B1D] cursor-pointer whitespace-nowrap"
              >
                मध्याह्न
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeCustomTimeMinute(Math.round(panchang.sunsetMinutes))
                }
                className="px-3 py-2 min-h-[40px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] rounded-md hover:border-[#B83B1D] cursor-pointer whitespace-nowrap"
              >
                सूर्यास्त
              </button>
            </div>

            <p className="text-xs text-[#645B50]">
              चयनित समय के अनुसार ग्रह होरा, मुहूर्त स्थिति और सूर्य चक्र स्वतः अद्यतन होंगे।
            </p>
          </div>
        </div>
      </div>

      {/* Place / City Selection Panel */}
      <div className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E4DDD1]">
          <label
            htmlFor="settings-city-search"
            className="flex items-center gap-2 text-sm font-semibold text-[#1C1814]"
          >
            <MapPin className="w-4 h-4 text-[#B83B1D]" aria-hidden="true" />
            <span>स्थान / नगर (Place)</span>
            <span className="text-xs font-normal text-[#645B50]">
              · चयनित: <strong className="text-[#1C1814]">{selectedCity.nameHi}</strong> (
              {formatCoordsHi(selectedCity.lat, selectedCity.lon)})
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleUseGeolocation}
              disabled={geoLoading}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D] hover:text-[#932D15] cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {geoLoading ? 'स्थान खोजा जा रहा है...' : 'वर्तमान स्थान उपयोग करें'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowCustomCoords((s) => !s)}
              className="text-xs font-medium text-[#645B50] hover:text-[#1C1814] underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              {showCustomCoords ? 'निर्देशांक छुपाएं' : 'अक्षांश-देशांतर दर्ज करें'}
            </button>
          </div>
        </div>

        {geoMessage && (
          <p className="text-xs text-[#8A5A12] font-medium">{geoMessage}</p>
        )}

        {showCustomCoords && (
          <form
            onSubmit={handleApplyCustomCoords}
            className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label
                htmlFor="settings-lat-input"
                className="block text-xs text-[#645B50] mb-1"
              >
                अक्षांश (Latitude)
              </label>
              <input
                id="settings-lat-input"
                type="number"
                step="0.0001"
                value={customLat}
                onChange={(e) => setCustomLat(e.target.value)}
                className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md font-mono text-xs text-[#1C1814]"
              />
            </div>
            <div>
              <label
                htmlFor="settings-lon-input"
                className="block text-xs text-[#645B50] mb-1"
              >
                देशांतर (Longitude)
              </label>
              <input
                id="settings-lon-input"
                type="number"
                step="0.0001"
                value={customLon}
                onChange={(e) => setCustomLon(e.target.value)}
                className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md font-mono text-xs text-[#1C1814]"
              />
            </div>
            <div>
              <label
                htmlFor="settings-tz-input"
                className="block text-xs text-[#645B50] mb-1"
              >
                समय क्षेत्र (UTC±घंटे)
              </label>
              <input
                id="settings-tz-input"
                type="number"
                step="0.5"
                value={customTz}
                onChange={(e) => setCustomTz(e.target.value)}
                className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md font-mono text-xs text-[#1C1814]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 min-h-[38px] text-xs font-medium bg-[#1C1814] text-[#FAF8F4] rounded-md hover:bg-[#332C26] cursor-pointer whitespace-nowrap"
            >
              निर्देशांक लागू करें
            </button>
          </form>
        )}

        {/* Region Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', labelHi: `सभी (${INDIAN_CITIES.length})` },
              { id: 'india', labelHi: `भारत (${indiaCount})` },
              { id: 'global', labelHi: `विश्व / NRI (${globalCount})` },
            ] as const
          ).map((tab) => {
            const active = regionFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRegionFilter(tab.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4] dark:bg-[#F4EFE6] dark:border-[#F4EFE6] dark:text-[#14110E]'
                    : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#645B50] hover:border-[#B83B1D] hover:text-[#1C1814]'
                }`}
              >
                {tab.id === 'global' && (
                  <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
                )}
                <span>{tab.labelHi}</span>
              </button>
            );
          })}
        </div>

        {/* City Search Input */}
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#645B50] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="settings-city-search"
            type="text"
            value={cityQuery}
            onChange={(e) => setCityQuery(e.target.value)}
            placeholder="हिंदी या English में शहर खोजें (वाराणसी, उज्जैन, Surat, London, New York, Dubai)..."
            className="w-full pl-10 pr-4 py-2.5 min-h-[40px] bg-[#FAF8F4] border border-[#E4DDD1] focus:border-[#B83B1D] rounded-md text-sm text-[#1C1814] placeholder:text-[#645B50]/70 outline-none"
          />
        </div>

        {/* City Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 max-h-[260px] overflow-y-auto pr-1">
          {filteredCities.map((city) => {
            const isActive = city.id === selectedCity.id;
            const tzStr = `UTC${city.tzOffset >= 0 ? '+' : ''}${city.tzOffset}`;
            return (
              <button
                key={city.id}
                type="button"
                onClick={() => {
                  onSelectCity(city);
                  setCustomLat(String(city.lat));
                  setCustomLon(String(city.lon));
                  setCustomTz(String(city.tzOffset));
                  setGeoMessage(null);
                }}
                className={`p-3 text-left rounded-md border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#B83B1D] text-[#FAF8F4] border-[#B83B1D]'
                    : 'bg-[#FAF8F4] text-[#1C1814] border-[#E4DDD1] hover:border-[#B83B1D]'
                }`}
              >
                <p className="text-sm font-semibold truncate">{city.nameHi}</p>
                <p
                  className={`text-xs truncate mt-0.5 ${
                    isActive ? 'text-[#FAF8F4]/85' : 'text-[#645B50]'
                  }`}
                >
                  {city.stateHi}
                  {city.region === 'global' ? ` · ${tzStr}` : ''}
                </p>
              </button>
            );
          })}
          {filteredCities.length === 0 && (
            <p className="col-span-full py-6 text-center text-xs text-[#645B50]">
              कोई शहर नहीं मिला। कृपया अन्य नाम खोजें अथवा अक्षांश-देशांतर दर्ज करें।
            </p>
          )}
        </div>
      </div>
    </section>
  );
};
