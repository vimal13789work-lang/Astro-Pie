import React, { useMemo } from 'react';
import { ArrowRight, Clock, Compass, ShieldAlert } from 'lucide-react';
import {
  PanchangData,
  formatTimeShortHi,
  inspectMomentOfDay,
} from '../lib/vedicPanchang';

interface DailyQuickGuideProps {
  panchang: PanchangData;
  isToday: boolean;
  liveMinute: number;
  onInspectOnDial: (minute: number) => void;
  onOpenGlossary: () => void;
}

export const DailyQuickGuide: React.FC<DailyQuickGuideProps> = ({
  panchang,
  isToday,
  liveMinute,
  onInspectOnDial,
  onOpenGlossary,
}) => {
  const referenceMinute = isToday ? liveMinute : panchang.solarNoonMinutes;
  const moment = useMemo(
    () => inspectMomentOfDay(panchang, referenceMinute),
    [panchang, referenceMinute]
  );

  const bestWindow =
    panchang.shubhMuhurats.find((w) => w.id === 'abhijit') ??
    panchang.shubhMuhurats.find((w) => w.id === 'amrit-kaal') ??
    panchang.shubhMuhurats[0];

  const rahuKaal = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');

  const qualityTextClass =
    moment.overallQuality === 'ati-shubh' || moment.overallQuality === 'shubh'
      ? 'text-[#1B6B46]'
      : moment.overallQuality === 'ashubh'
      ? 'text-[#9F2B2B]'
      : 'text-[#8A5A12]';

  return (
    <section
      aria-label="आज का सरल मार्गदर्शन"
      className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#B83B1D]">
            सरल दैनिक सार · एक नज़र में आज का निर्णय
          </p>
          <h2 className="mt-0.5 font-display text-xl sm:text-2xl text-[#1C1814]">
            {isToday ? 'आज का दिन आसान भाषा में समझें' : `${panchang.dateStrHi} का सरल सार`}
          </h2>
        </div>

        <button
          type="button"
          onClick={onOpenGlossary}
          className="text-xs font-medium text-[#B83B1D] hover:text-[#932D15] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
        >
          तिथि, नक्षत्र व मुहूर्त क्या हैं? →
        </button>
      </div>

      <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Card 1: Right Now / Noon Quality */}
        <div className="bg-[#FAF8F4] border border-[#E4DDD1] rounded-md p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-[#645B50]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
                <span>{isToday ? 'अभी का समय' : 'मध्याह्न स्थिति'}</span>
              </span>
              <span className={`font-semibold ${qualityTextClass}`}>
                {moment.overallLabelHi}
              </span>
            </div>
            <p className="mt-2 font-mono text-sm font-semibold tabular-nums text-[#1C1814]">
              {formatTimeShortHi(referenceMinute)}
              {moment.activeChoghadiya ? ` · ${moment.activeChoghadiya.nameHi}` : ''}
            </p>
            <p className="mt-2 text-xs text-[#645B50] leading-relaxed">
              {moment.summaryHi}
            </p>
          </div>
          {moment.activeHora && (
            <p className="mt-3 pt-2.5 border-t border-[#E4DDD1] text-xs text-[#645B50]">
              सक्रिय होरा: <strong className="text-[#1C1814] font-medium">{moment.activeHora.nameHi}</strong>
            </p>
          )}
        </div>

        {/* Card 2: Best Window Today */}
        <div className="bg-[#FAF8F4] border border-[#E4DDD1] rounded-md p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-[#645B50]">
              <span className="inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-[#1B6B46]" aria-hidden="true" />
                <span>सर्वोत्तम शुभ समय</span>
              </span>
              <span className="font-semibold text-[#1B6B46]">कार्य आरंभ हेतु श्रेष्ठ</span>
            </div>
            {bestWindow ? (
              <>
                <p className="mt-2 text-sm font-semibold text-[#1C1814]">
                  {bestWindow.nameHi}
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#1B6B46]">
                  {formatTimeShortHi(bestWindow.startMinutes)} — {formatTimeShortHi(bestWindow.endMinutes)}
                </p>
                <p className="mt-2 text-xs text-[#645B50] leading-relaxed">
                  {bestWindow.descriptionHi}
                </p>
              </>
            ) : (
              <p className="mt-2 text-xs text-[#645B50]">
                शुभ चौघड़िया और बृहस्पति/शुक्र होरा में कार्य आरंभ करें।
              </p>
            )}
          </div>

          {bestWindow && (
            <button
              type="button"
              onClick={() => {
                const mid = Math.round((bestWindow.startMinutes + bestWindow.endMinutes) / 2);
                onInspectOnDial(mid);
                const el = document.getElementById('surya-chakra');
                el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="mt-3 pt-2.5 border-t border-[#E4DDD1] inline-flex items-center gap-1 text-xs font-medium text-[#B83B1D] hover:text-[#932D15] cursor-pointer"
            >
              <span>सूर्य चक्र पर इस समय को देखें</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Card 3: Caution & Disha Shool */}
        <div className="bg-[#FAF8F4] border border-[#E4DDD1] rounded-md p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-[#645B50]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-[#9F2B2B]" aria-hidden="true" />
                <span>आज की सावधानी</span>
              </span>
              <span className="font-semibold text-[#9F2B2B]">नया कार्य टालें</span>
            </div>
            {rahuKaal && (
              <>
                <p className="mt-2 text-sm font-semibold text-[#1C1814]">राहुकाल</p>
                <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#9F2B2B]">
                  {formatTimeShortHi(rahuKaal.startMinutes)} — {formatTimeShortHi(rahuKaal.endMinutes)}
                </p>
              </>
            )}
            <p className="mt-2 text-xs text-[#645B50] leading-relaxed">
              दिशा शूल: <strong className="text-[#1C1814] font-medium">{panchang.dishaShoolHi}</strong>। यदि यात्रा आवश्यक हो, तो {panchang.dishaShoolRemedyHi}।
            </p>
          </div>

          <p className="mt-3 pt-2.5 border-t border-[#E4DDD1] text-xs text-[#645B50]">
            नित्य कार्य व पूजा-पाठ सामान्य रूप से किए जा सकते हैं।
          </p>
        </div>
      </div>
    </section>
  );
};
