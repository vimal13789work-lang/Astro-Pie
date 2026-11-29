import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CityLocation } from '../data/indianCities';
import {
  HINDI_MONTHS_GREGORIAN,
  HINDI_WEEKDAYS_SHORT,
  generateHindiMonthGrid,
} from '../lib/vedicPanchang';

interface HindiCalendarSectionProps {
  selectedDate: Date;
  todayDate: Date;
  city: CityLocation;
  onSelectDate: (date: Date) => void;
}

export const HindiCalendarSection: React.FC<HindiCalendarSectionProps> = ({
  selectedDate,
  todayDate,
  city,
  onSelectDate,
}) => {
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth());

  // Sync calendar view if user selects a date in another month from outside
  React.useEffect(() => {
    setViewYear(selectedDate.getFullYear());
    setViewMonth(selectedDate.getMonth());
  }, [selectedDate]);

  const cells = useMemo(
    () => generateHindiMonthGrid(viewYear, viewMonth, city, todayDate),
    [viewYear, viewMonth, city, todayDate]
  );

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    setViewYear(todayDate.getFullYear());
    setViewMonth(todayDate.getMonth());
    onSelectDate(new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate()));
  };

  const selY = selectedDate.getFullYear();
  const selM = selectedDate.getMonth();
  const selD = selectedDate.getDate();

  return (
    <section
      id="masik-calendar"
      aria-labelledby="masik-calendar-heading"
      className="scroll-mt-20"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#645B50]">
            13. मासिक तिथि दर्शिका एवं दिनांक चयन
          </p>
          <h2
            id="masik-calendar-heading"
            className="font-display text-2xl sm:text-3xl text-[#1C1814] mt-1"
          >
            मासिक हिंदी पंचांग कैलेंडर
          </h2>
        </div>

        {/* Month / Year Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="पिछला महीना"
            className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#E4DDD1] bg-[#FFFFFF] text-[#1C1814] hover:border-[#B83B1D] hover:text-[#B83B1D] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <div className="min-w-[160px] text-center font-display text-lg text-[#1C1814] px-2">
            {HINDI_MONTHS_GREGORIAN[viewMonth]} {viewYear}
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
            onClick={handleJumpToday}
            className="ml-1 px-3.5 h-10 text-xs font-medium rounded-md border border-[#E4DDD1] bg-[#F3EFE7] text-[#1C1814] hover:border-[#B83B1D] hover:text-[#B83B1D] transition-colors cursor-pointer whitespace-nowrap"
          >
            आज
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="mt-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden">
        {/* Weekday Header */}
        <div className="grid grid-cols-7 bg-[#F3EFE7] border-b border-[#E4DDD1]">
          {HINDI_WEEKDAYS_SHORT.map((day, idx) => (
            <div
              key={day}
              className={`py-3 text-center text-xs font-semibold ${
                idx === 0 ? 'text-[#B83B1D]' : 'text-[#645B50]'
              }`}
            >
              {day}
            </div>
          ))}
        </div>

        {/* Date Cells */}
        <div className="grid grid-cols-7 divide-x divide-y divide-[#E4DDD1]">
          {cells.map((cell) => {
            const isSelected =
              cell.date.getFullYear() === selY &&
              cell.date.getMonth() === selM &&
              cell.date.getDate() === selD;

            return (
              <button
                key={cell.date.toISOString()}
                type="button"
                onClick={() => {
                  onSelectDate(cell.date);
                  const topEl = document.getElementById('top');
                  topEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className={`min-h-[76px] sm:min-h-[88px] p-2 sm:p-3 text-left flex flex-col justify-between transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#B83B1D] ${
                  isSelected
                    ? 'bg-[#B83B1D] text-[#FAF8F4]'
                    : cell.isToday
                    ? 'bg-[#F3EFE7] text-[#1C1814]'
                    : cell.isCurrentMonth
                    ? 'bg-[#FFFFFF] text-[#1C1814] hover:bg-[#FAF8F4]'
                    : 'bg-[#FAF8F4]/70 text-[#645B50]/60 hover:bg-[#F3EFE7]/60'
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <span
                    className={`font-mono text-sm sm:text-base font-semibold tabular-nums ${
                      isSelected
                        ? 'text-[#FAF8F4]'
                        : cell.date.getDay() === 0 && cell.isCurrentMonth
                        ? 'text-[#B83B1D]'
                        : ''
                    }`}
                  >
                    {cell.dayNum}
                  </span>
                  {cell.isToday && (
                    <span
                      className={`text-[10px] font-semibold ${
                        isSelected ? 'text-[#FAF8F4]/90' : 'text-[#B83B1D]'
                      }`}
                    >
                      आज
                    </span>
                  )}
                </div>

                <div className="mt-1">
                  <p
                    className={`text-[11px] leading-tight truncate ${
                      isSelected ? 'text-[#FAF8F4]/90' : 'text-[#645B50]'
                    }`}
                  >
                    {cell.pakshaShortHi} {cell.tithiShortHi}
                  </p>
                  {cell.specialTagHi && (
                    <p
                      className={`text-[10px] font-semibold mt-0.5 truncate ${
                        isSelected ? 'text-[#FAF8F4]' : 'text-[#1B6B46]'
                      }`}
                    >
                      {cell.specialTagHi}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-3 text-xs text-[#645B50]">
        किसी भी तिथि पर क्लिक करें — उस दिन का सम्पूर्ण वैदिक पंचांग, सूर्योदय-सूर्यास्त एवं शुभ मुहूर्त तुरंत प्रदर्शित होगा।
      </p>
    </section>
  );
};
