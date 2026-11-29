export interface CityLocation {
  id: string;
  nameHi: string;
  stateHi: string;
  lat: number;
  lon: number;
  tzOffset: number; // hours from UTC, e.g., 5.5 for IST
}

export const INDIAN_CITIES: CityLocation[] = [
  { id: 'delhi', nameHi: 'नई दिल्ली', stateHi: 'दिल्ली', lat: 28.6139, lon: 77.2090, tzOffset: 5.5 },
  { id: 'varanasi', nameHi: 'वाराणसी (काशी)', stateHi: 'उत्तर प्रदेश', lat: 25.3176, lon: 82.9739, tzOffset: 5.5 },
  { id: 'ujjain', nameHi: 'उज्जैन', stateHi: 'मध्य प्रदेश', lat: 23.1765, lon: 75.7885, tzOffset: 5.5 },
  { id: 'mumbai', nameHi: 'मुंबई', stateHi: 'महाराष्ट्र', lat: 19.0760, lon: 72.8777, tzOffset: 5.5 },
  { id: 'jaipur', nameHi: 'जयपुर', stateHi: 'राजस्थान', lat: 26.9124, lon: 75.7873, tzOffset: 5.5 },
  { id: 'ayodhya', nameHi: 'अयोध्या', stateHi: 'उत्तर प्रदेश', lat: 26.7922, lon: 82.1998, tzOffset: 5.5 },
  { id: 'prayagraj', nameHi: 'प्रयागराज', stateHi: 'उत्तर प्रदेश', lat: 25.4358, lon: 81.8463, tzOffset: 5.5 },
  { id: 'haridwar', nameHi: 'हरिद्वार', stateHi: 'उत्तराखंड', lat: 29.9457, lon: 78.1642, tzOffset: 5.5 },
  { id: 'lucknow', nameHi: 'लखनऊ', stateHi: 'उत्तर प्रदेश', lat: 26.8467, lon: 80.9462, tzOffset: 5.5 },
  { id: 'kolkata', nameHi: 'कोलकाता', stateHi: 'पश्चिम बंगाल', lat: 22.5726, lon: 88.3639, tzOffset: 5.5 },
  { id: 'bengaluru', nameHi: 'बेंगलुरु', stateHi: 'कर्नाटक', lat: 12.9716, lon: 77.5946, tzOffset: 5.5 },
  { id: 'chennai', nameHi: 'चेन्नई', stateHi: 'तमिलनाडु', lat: 13.0827, lon: 80.2707, tzOffset: 5.5 },
  { id: 'hyderabad', nameHi: 'हैदराबाद', stateHi: 'तेलंगाना', lat: 17.3850, lon: 78.4867, tzOffset: 5.5 },
  { id: 'ahmedabad', nameHi: 'अहमदाबाद', stateHi: 'गुजरात', lat: 23.0225, lon: 72.5714, tzOffset: 5.5 },
  { id: 'pune', nameHi: 'पुणे', stateHi: 'महाराष्ट्र', lat: 18.5204, lon: 73.8567, tzOffset: 5.5 },
  { id: 'patna', nameHi: 'पटना', stateHi: 'बिहार', lat: 25.5941, lon: 85.1376, tzOffset: 5.5 },
  { id: 'bhopal', nameHi: 'भोपाल', stateHi: 'मध्य प्रदेश', lat: 23.2599, lon: 77.4126, tzOffset: 5.5 },
  { id: 'indore', nameHi: 'इंदौर', stateHi: 'मध्य प्रदेश', lat: 22.7196, lon: 75.8577, tzOffset: 5.5 },
  { id: 'chandigarh', nameHi: 'चंडीगढ़', stateHi: 'चंडीगढ़', lat: 30.7333, lon: 76.7794, tzOffset: 5.5 },
  { id: 'amritsar', nameHi: 'अमृतसर', stateHi: 'पंजाब', lat: 31.6340, lon: 74.8723, tzOffset: 5.5 },
  { id: 'mathura', nameHi: 'मथुरा', stateHi: 'उत्तर प्रदेश', lat: 27.4924, lon: 77.6737, tzOffset: 5.5 },
  { id: 'puri', nameHi: 'पुरी', stateHi: 'ओडिशा', lat: 19.8135, lon: 85.8312, tzOffset: 5.5 },
  { id: 'tirupati', nameHi: 'तिरुपति', stateHi: 'आंध्र प्रदेश', lat: 13.6288, lon: 79.4192, tzOffset: 5.5 },
  { id: 'guwahati', nameHi: 'गुवाहाटी', stateHi: 'असम', lat: 26.1445, lon: 91.7362, tzOffset: 5.5 },
  { id: 'dehradun', nameHi: 'देहरादून', stateHi: 'उत्तराखंड', lat: 30.3165, lon: 78.0322, tzOffset: 5.5 },
  { id: 'ranchi', nameHi: 'राँची', stateHi: 'झारखंड', lat: 23.3441, lon: 85.3096, tzOffset: 5.5 },
  { id: 'srinagar', nameHi: 'श्रीनगर', stateHi: 'जम्मू-कश्मीर', lat: 34.0837, lon: 74.7973, tzOffset: 5.5 },
  { id: 'nagpur', nameHi: 'नागपुर', stateHi: 'महाराष्ट्र', lat: 21.1458, lon: 79.0882, tzOffset: 5.5 },
];

export const DEFAULT_CITY: CityLocation = INDIAN_CITIES[0]; // नई दिल्ली
