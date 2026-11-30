import React, { useMemo, useState } from 'react';
import { MapPin, Search, X, Crosshair, Calendar, Globe } from 'lucide-react';
import {
  CityLocation,
  CityRegion,
  INDIAN_CITIES,
  matchesCityQuery,
} from '../data/indianCities';
import { formatCoordsHi } from '../lib/vedicPanchang';

interface DateCityModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: Date;
  selectedCity: CityLocation;
  onSelectDate: (date: Date) => void;
  onSelectCity: (city: CityLocation) => void;
}

function toInputDateValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const DateCityModal: React.FC<DateCityModalProps> = ({
  isOpen,
  onClose,
  selectedDate,
  selectedCity,
  onSelectDate,
  onSelectCity,
}) => {
  const [cityQuery, setCityQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<'all' | CityRegion>('all');
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [customLat, setCustomLat] = useState(String(selectedCity.lat));
  const [customLon, setCustomLon] = useState(String(selectedCity.lon));
  const [customTz, setCustomTz] = useState(String(selectedCity.tzOffset));
  const [showCustomCoords, setShowCustomCoords] = useState(false);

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

  if (!isOpen) return null;

  const handleDateInputChange = (val: string) => {
    if (!val) return;
    const parts = val.split('-').map(Number);
    if (parts.length === 3 && !parts.some(Number.isNaN)) {
      onSelectDate(new Date(parts[0], parts[1] - 1, parts[2]));
    }
  };

  const handleQuickOffset = (daysOffset: number) => {
    const now = new Date();
    onSelectDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysOffset));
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
        setGeoMessage('स्थान की अनुमति प्राप्त नहीं हुई। कृपया नीचे सूची से शहर चुनें।');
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
      setGeoMessage('कृपया मान्य अक्षांश (-66 से 66), देशांतर (-180 से 180) व समय क्षेत्र (-12 से +14) दर्ज करें।');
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
    setGeoMessage('कस्टम अक्षांश-देशांतर व समय क्षेत्र लागू कर दिए गए हैं।');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="picker-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1814]/50 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-[#FAF8F4] border border-[#E4DDD1] rounded-lg shadow-xl">
        {/* Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-[#FAF8F4] border-b border-[#E4DDD1]">
          <div>
            <h2 id="picker-modal-title" className="font-display text-2xl text-[#1C1814]">
              तिथि एवं स्थान का चयन
            </h2>
            <p className="text-xs text-[#645B50] mt-0.5">
              सटीक सूर्योदय, सूर्यास्त एवं पंचांग गणना हेतु तिथि व नगर चुनें
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="बंद करें"
            className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#E4DDD1] bg-[#FFFFFF] text-[#1C1814] hover:border-[#B83B1D] hover:text-[#B83B1D] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Date Selection Block */}
          <div>
            <label
              htmlFor="panchang-date-input"
              className="flex items-center gap-2 text-sm font-semibold text-[#1C1814]"
            >
              <Calendar className="w-4 h-4 text-[#B83B1D]" aria-hidden="true" />
              <span>दिनांक चुनें</span>
            </label>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <input
                id="panchang-date-input"
                type="date"
                value={toInputDateValue(selectedDate)}
                onChange={(e) => handleDateInputChange(e.target.value)}
                className="px-3.5 py-2 min-h-[42px] bg-[#FFFFFF] border border-[#E4DDD1] rounded-md font-mono text-sm text-[#1C1814] focus:outline-2 focus:outline-[#B83B1D]"
              />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickOffset(-1)}
                  className="px-3 py-2 min-h-[40px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] rounded-md hover:border-[#B83B1D] hover:text-[#B83B1D] cursor-pointer"
                >
                  बीता कल
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickOffset(0)}
                  className="px-3 py-2 min-h-[40px] text-xs font-medium bg-[#F3EFE7] border border-[#E4DDD1] rounded-md hover:border-[#B83B1D] hover:text-[#B83B1D] cursor-pointer"
                >
                  आज
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickOffset(1)}
                  className="px-3 py-2 min-h-[40px] text-xs font-medium bg-[#FFFFFF] border border-[#E4DDD1] rounded-md hover:border-[#B83B1D] hover:text-[#B83B1D] cursor-pointer"
                >
                  आने वाला कल
                </button>
              </div>
            </div>
          </div>

          <hr className="border-[#E4DDD1]" />

          {/* City Selection Block */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="city-search-input"
                className="flex items-center gap-2 text-sm font-semibold text-[#1C1814]"
              >
                <MapPin className="w-4 h-4 text-[#B83B1D]" aria-hidden="true" />
                <span>नगर / स्थान चुनें</span>
              </label>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleUseGeolocation}
                  disabled={geoLoading}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B83B1D] hover:text-[#932D15] cursor-pointer disabled:opacity-50"
                >
                  <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{geoLoading ? 'स्थान खोजा जा रहा है...' : 'वर्तमान स्थान उपयोग करें'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCustomCoords((s) => !s)}
                  className="text-xs font-medium text-[#645B50] hover:text-[#1C1814] underline underline-offset-4 cursor-pointer"
                >
                  {showCustomCoords ? 'निर्देशांक छुपाएं' : 'अक्षांश-देशांतर'}
                </button>
              </div>
            </div>

            {geoMessage && (
              <p className="mt-2 text-xs text-[#9A6314] font-medium">{geoMessage}</p>
            )}

            {showCustomCoords && (
              <form
                onSubmit={handleApplyCustomCoords}
                className="mt-3 p-4 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
              >
                <div>
                  <label htmlFor="lat-input" className="block text-xs text-[#645B50] mb-1">
                    अक्षांश (Latitude)
                  </label>
                  <input
                    id="lat-input"
                    type="number"
                    step="0.0001"
                    value={customLat}
                    onChange={(e) => setCustomLat(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md font-mono text-xs text-[#1C1814]"
                  />
                </div>
                <div>
                  <label htmlFor="lon-input" className="block text-xs text-[#645B50] mb-1">
                    देशांतर (Longitude)
                  </label>
                  <input
                    id="lon-input"
                    type="number"
                    step="0.0001"
                    value={customLon}
                    onChange={(e) => setCustomLon(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#E4DDD1] rounded-md font-mono text-xs text-[#1C1814]"
                  />
                </div>
                <div>
                  <label htmlFor="tz-input" className="block text-xs text-[#645B50] mb-1">
                    UTC (±घंटे)
                  </label>
                  <input
                    id="tz-input"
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
                  लागू करें
                </button>
              </form>
            )}

            {/* Region Filter Tabs */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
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
                        : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50] hover:border-[#B83B1D] hover:text-[#1C1814]'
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

            {/* Search Box */}
            <div className="relative mt-2.5">
              <Search
                className="w-4 h-4 text-[#645B50] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="city-search-input"
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="हिंदी या English में शहर खोजें (वाराणसी, Surat, London, New York, Dubai)..."
                className="w-full pl-10 pr-4 py-2.5 min-h-[42px] bg-[#FFFFFF] border border-[#E4DDD1] rounded-md text-sm text-[#1C1814] placeholder:text-[#645B50]/70 focus:outline-2 focus:outline-[#B83B1D]"
              />
            </div>

            {/* City Grid */}
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[250px] overflow-y-auto pr-1">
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
                        : 'bg-[#FFFFFF] text-[#1C1814] border-[#E4DDD1] hover:border-[#B83B1D]'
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
        </div>

        {/* Modal Footer */}
        <div className="sticky bottom-0 px-6 py-4 bg-[#F3EFE7] border-t border-[#E4DDD1] flex items-center justify-between gap-4">
          <p className="text-xs text-[#645B50] truncate">
            चयनित: <strong className="text-[#1C1814]">{selectedCity.nameHi}</strong> ({formatCoordsHi(selectedCity.lat, selectedCity.lon)})
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 min-h-[40px] text-sm font-medium bg-[#B83B1D] text-[#FAF8F4] rounded-md hover:bg-[#932D15] transition-colors cursor-pointer whitespace-nowrap"
          >
            पंचांग देखें
          </button>
        </div>
      </div>
    </div>
  );
};
