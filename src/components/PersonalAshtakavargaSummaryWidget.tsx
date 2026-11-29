import React, { useMemo } from 'react';
import { ArrowRight, Compass, TrendingDown, TrendingUp } from 'lucide-react';
import { useUserProfile } from '../context/UserProfileContext';

interface PersonalAshtakavargaSummaryWidgetProps {
  onOpenFullAshtakavarga: () => void;
}

// House-specific practical Hindi guidance when a house holds the highest SAV bindus
const STRONGEST_HOUSE_ACTION_TIPS_HI: Record<number, string> = {
  1: 'प्रथम भाव (व्यक्तित्व) सर्वाधिक सबल है — नए कार्यों में स्वयं नेतृत्व करें, आत्मविश्वास के साथ निर्णय लें और नियमित प्रातःकालीन दिनचर्या से अपनी ऊर्जा को शीर्ष पर रखें।',
  2: 'द्वितीय भाव (धन, वाणी व कुटुम्ब) सर्वाधिक सबल है — मधुर संवाद, व्यवस्थित बचत और दीर्घकालिक वित्तीय योजनाएँ आपको सहज समृद्धि देंगी।',
  3: 'तृतीय भाव (पराक्रम, कौशल व संवाद) सर्वाधिक सबल है — लेखन, प्रस्तुति, नेटवर्किंग और नए कौशल सीखने से करियर में तीव्र प्रगति मिलेगी।',
  4: 'चतुर्थ भाव (सुख, गृह व मानसिक शांति) सर्वाधिक सबल है — घर-परिवार का सहयोग, शांत कार्य-वातावरण और अचल संपत्ति से जुड़े निर्णय आपके लिए विशेष फलदायी रहेंगे।',
  5: 'पंचम भाव (बुद्धि, रचनात्मकता व शिक्षा) सर्वाधिक सबल है — नवाचार, अध्ययन, सलाहकार भूमिका और सृजनात्मक परियोजनाओं में आगे बढ़ना सर्वश्रेष्ठ परिणाम देगा।',
  6: 'षष्ठ भाव (सेवा, अनुशासन व प्रतिस्पर्धा) सर्वाधिक सबल है — प्रतियोगी परीक्षाओं, समस्या-समाधान और नियमित कार्य-अनुशासन के बल पर आप कठिन लक्ष्य आसानी से पार करेंगे।',
  7: 'सप्तम भाव (साझेदारी, जनसंपर्क व दांपत्य) सर्वाधिक सबल है — सहयोगी साझेदारी, ग्राहक संबंध और टीमवर्क के माध्यम से बड़े अवसर स्वतः प्राप्त होंगे।',
  8: 'अष्टम भाव (शोध, गहराई व रूपांतरण) सर्वाधिक सबल है — गहन विश्लेषण, अनुसंधान, वित्त/बीमा प्रबंधन और धैर्यपूर्ण रणनीति से अप्रत्याशित लाभ संभव है।',
  9: 'नवम भाव (भाग्य, धर्म व उच्च ज्ञान) सर्वाधिक सबल है — गुरुजनों के मार्गदर्शन, उच्च शिक्षा, यात्रा और नैतिक मूल्यों पर आधारित निर्णयों से भाग्योदय होगा।',
  10: 'दशम भाव (कर्म, प्रतिष्ठा व करियर) सर्वाधिक सबल है — अपने पेशेवर लक्ष्यों और बड़ी जिम्मेदारियों को प्राथमिकता दें; कार्यक्षेत्र में मान-सम्मान और स्थायित्व प्रबल है।',
  11: 'एकादश भाव (लाभ, आय व मित्र-समुदाय) सर्वाधिक सबल है — बड़े लक्ष्यों, आय के विविध स्रोतों और प्रभावशाली संपर्क-सूत्रों का उपयोग करने से इच्छित फल शीघ्र मिलेंगे।',
  12: 'द्वादश भाव (विदेश, साधना व सूक्ष्म दृष्टि) सर्वाधिक सबल है — वैश्विक/ऑनलाइन अवसरों, ध्यान-साधना और संतुलित व्यय प्रबंधन से विशेष उन्नति होगी।',
};

export const PersonalAshtakavargaSummaryWidget: React.FC<
  PersonalAshtakavargaSummaryWidgetProps
> = ({ onOpenFullAshtakavarga }) => {
  const { ashtakavargaReport, kundali } = useUserProfile();

  const { highestHouse, lowestHouse, spread } = useMemo(() => {
    const sortedDesc = [...ashtakavargaReport.houses].sort(
      (a, b) => b.savBindus - a.savBindus || a.houseNumber - b.houseNumber
    );
    const highest = sortedDesc[0] ?? ashtakavargaReport.houses[0];
    const lowest =
      sortedDesc[sortedDesc.length - 1] ?? ashtakavargaReport.houses[0];
    return {
      highestHouse: highest,
      lowestHouse: lowest,
      spread: highest.savBindus - lowest.savBindus,
    };
  }, [ashtakavargaReport.houses]);

  const highestPct = Math.min(100, Math.round((highestHouse.savBindus / 44) * 100));
  const lowestPct = Math.min(100, Math.round((lowestHouse.savBindus / 44) * 100));
  const actionableTipHi =
    STRONGEST_HOUSE_ACTION_TIPS_HI[highestHouse.houseNumber] ??
    'अपने सर्वाधिक सबल भाव से जुड़े जीवन क्षेत्र में नियमित पहल करें — ग्रह-बल आपका सहज सहयोग करेगा।';

  return (
    <article
      id="personal-ashtakavarga-summary"
      aria-labelledby="personal-av-heading"
      className="p-5 sm:p-6 bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg flex flex-col justify-between gap-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#E4DDD1]">
        <div>
          <p className="text-xs font-medium text-[#1B6B46]">
            व्यक्तिगत अष्टकवर्ग सारांश · कुल {ashtakavargaReport.totalSavBindus} सर्वाष्टक बिंदु
          </p>
          <h3
            id="personal-av-heading"
            className="mt-1 font-display text-xl sm:text-2xl text-[#1C1814] leading-snug"
          >
            सर्वाधिक सबल एवं सचेत भाव विश्लेषण
          </h3>
          <p className="mt-1 text-xs text-[#645B50]">
            {kundali.lagnaRashiNameHi} लग्न के अनुसार १२ भावों में बिंदु वितरण · केंद्र औसत{' '}
            <span className="font-mono tabular-nums font-medium text-[#1C1814]">
              {ashtakavargaReport.kendraAvg}
            </span>{' '}
            · त्रिकोण औसत{' '}
            <span className="font-mono tabular-nums font-medium text-[#1C1814]">
              {ashtakavargaReport.trikonaAvg}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenFullAshtakavarga}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap self-start shrink-0"
        >
          <span>पूर्ण अष्टकवर्ग ग्रिड</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#B83B1D]" aria-hidden="true" />
        </button>
      </div>

      {/* Highest vs Lowest Bindu Houses Side-by-Side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Highest Bindu House */}
        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B6B46]">
                <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>सर्वाधिक बिंदु वाला भाव</span>
              </span>
              <span className="font-mono text-2xl font-bold tabular-nums text-[#1B6B46] leading-none">
                {highestHouse.savBindus}
                <span className="text-xs font-normal text-[#645B50] ml-1">बिंदु</span>
              </span>
            </div>

            <p className="mt-2 font-display text-lg text-[#1C1814]">
              भाव {highestHouse.houseNumber} · {highestHouse.titleHi}
            </p>
            <p className="mt-0.5 text-xs text-[#645B50]">
              {highestHouse.rashiNameHi} राशि · {highestHouse.domainHi}
            </p>
          </div>

          <div>
            <div className="h-2 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1B6B46] rounded-full transition-[width] duration-300"
                style={{ width: `${highestPct}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-[#645B50]">
              <span>स्थिति: {highestHouse.tierLabelHi}</span>
              <span className="font-mono tabular-nums">मानक: 28+ शुभ</span>
            </div>
          </div>
        </div>

        {/* Lowest Bindu House */}
        <div className="p-4 bg-[#FAF8F4] border border-[#E4DDD1] rounded-md flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9F2B2B]">
                <TrendingDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>न्यूनतम बिंदु वाला भाव</span>
              </span>
              <span className="font-mono text-2xl font-bold tabular-nums text-[#9F2B2B] leading-none">
                {lowestHouse.savBindus}
                <span className="text-xs font-normal text-[#645B50] ml-1">बिंदु</span>
              </span>
            </div>

            <p className="mt-2 font-display text-lg text-[#1C1814]">
              भाव {lowestHouse.houseNumber} · {lowestHouse.titleHi}
            </p>
            <p className="mt-0.5 text-xs text-[#645B50]">
              {lowestHouse.rashiNameHi} राशि · {lowestHouse.domainHi}
            </p>
          </div>

          <div>
            <div className="h-2 w-full bg-[#E4DDD1] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#9F2B2B] rounded-full transition-[width] duration-300"
                style={{ width: `${lowestPct}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-[#645B50]">
              <span>स्थिति: {lowestHouse.tierLabelHi}</span>
              <span className="font-mono tabular-nums">अंतर: {spread} बिंदु</span>
            </div>
          </div>
        </div>
      </div>

      {/* Actionable Tip Based on Strongest House */}
      <div className="p-4 bg-[#F3EFE7] border border-[#E4DDD1] rounded-md flex items-start gap-3">
        <Compass
          className="w-4 h-4 text-[#B83B1D] mt-0.5 shrink-0"
          aria-hidden="true"
        />
        <div className="text-xs sm:text-sm leading-relaxed">
          <p className="font-semibold text-[#1C1814]">
            सबल भाव {highestHouse.houseNumber} के लिए व्यावहारिक सुझाव:
          </p>
          <p className="mt-1 text-[#463F37]">{actionableTipHi}</p>
        </div>
      </div>
    </article>
  );
};
