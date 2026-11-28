import type { CityLandmarkKey, CityLocation } from '@/types/airQuality';

export const DEFAULT_CITY: CityLocation = {
  id: 'mumbai',
  name: 'Mumbai',
  hindiName: 'मुंबई',
  state: 'Maharashtra',
  latitude: 19.076,
  longitude: 72.8777,
  landmarkKey: 'mumbai',
};

export const INDIAN_CITY_PRESETS: readonly CityLocation[] = [
  DEFAULT_CITY,
  {
    id: 'delhi-ncr',
    name: 'Delhi NCR',
    hindiName: 'दिल्ली एनसीआर',
    state: 'Delhi',
    latitude: 28.6139,
    longitude: 77.209,
    landmarkKey: 'delhi',
  },
  {
    id: 'bengaluru',
    name: 'Bengaluru',
    hindiName: 'बेंगलुरु',
    state: 'Karnataka',
    latitude: 12.9716,
    longitude: 77.5946,
    landmarkKey: 'bengaluru',
  },
  {
    id: 'kolkata',
    name: 'Kolkata',
    hindiName: 'कोलकाता',
    state: 'West Bengal',
    latitude: 22.5726,
    longitude: 88.3639,
    landmarkKey: 'kolkata',
  },
  {
    id: 'lucknow',
    name: 'Lucknow',
    hindiName: 'लखनऊ',
    state: 'Uttar Pradesh',
    latitude: 26.8467,
    longitude: 80.9462,
    landmarkKey: 'lucknow',
  },
  {
    id: 'pune',
    name: 'Pune',
    hindiName: 'पुणे',
    state: 'Maharashtra',
    latitude: 18.5204,
    longitude: 73.8567,
    landmarkKey: 'pune',
  },
  {
    id: 'jaipur',
    name: 'Jaipur',
    hindiName: 'जयपुर',
    state: 'Rajasthan',
    latitude: 26.9124,
    longitude: 75.7873,
    landmarkKey: 'jaipur',
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    hindiName: 'हैदराबाद',
    state: 'Telangana',
    latitude: 17.385,
    longitude: 78.4867,
    landmarkKey: 'hyderabad',
  },
  {
    id: 'chennai',
    name: 'Chennai',
    hindiName: 'चेन्नई',
    state: 'Tamil Nadu',
    latitude: 13.0827,
    longitude: 80.2707,
    landmarkKey: 'chennai',
  },
  {
    id: 'ahmedabad',
    name: 'Ahmedabad',
    hindiName: 'अहमदाबाद',
    state: 'Gujarat',
    latitude: 23.0225,
    longitude: 72.5714,
    landmarkKey: 'ahmedabad',
  },
  {
    id: 'kochi',
    name: 'Kochi',
    hindiName: 'कोच्चि',
    state: 'Kerala',
    latitude: 9.9312,
    longitude: 76.2673,
    landmarkKey: 'kochi',
  },
  {
    id: 'amritsar',
    name: 'Amritsar',
    hindiName: 'अमृतसर',
    state: 'Punjab',
    latitude: 31.634,
    longitude: 74.8723,
    landmarkKey: 'punjab',
  },
  {
    id: 'chandigarh',
    name: 'Chandigarh',
    hindiName: 'चंडीगढ़',
    state: 'Chandigarh',
    latitude: 30.7333,
    longitude: 76.7794,
    landmarkKey: 'chandigarh',
  },
  {
    id: 'agra',
    name: 'Agra',
    hindiName: 'आगरा',
    state: 'Uttar Pradesh',
    latitude: 27.1767,
    longitude: 78.0081,
    landmarkKey: 'agra',
  },
  {
    id: 'guwahati',
    name: 'Guwahati',
    hindiName: 'गुवाहाटी',
    state: 'Assam',
    latitude: 26.1445,
    longitude: 91.7362,
    landmarkKey: 'northeast',
  },
  {
    id: 'shimla',
    name: 'Shimla',
    hindiName: 'शिमला',
    state: 'Himachal Pradesh',
    latitude: 31.1048,
    longitude: 77.1734,
    landmarkKey: 'himalayas',
  },
  {
    id: 'bhubaneswar',
    name: 'Bhubaneswar',
    hindiName: 'भुवनेश्वर',
    state: 'Odisha',
    latitude: 20.2961,
    longitude: 85.8245,
    landmarkKey: 'odisha',
  },
];

/**
 * Geographic bounding box confining GPS and search to India only.
 */
export function isWithinIndiaBounds(lat: number, lon: number): boolean {
  return lat >= 6.0 && lat <= 37.6 && lon >= 68.0 && lon <= 97.5;
}

interface LandmarkMatchRule {
  readonly key: CityLandmarkKey;
  readonly cityTerms: readonly string[];
  readonly stateTerms?: readonly string[];
}

const LANDMARK_MATCH_RULES: readonly LandmarkMatchRule[] = [
  { key: 'mumbai', cityTerms: ['mumbai', 'thane', 'navi mumbai', 'konkan'] },
  { key: 'pune', cityTerms: ['pune', 'nashik', 'nagpur'], stateTerms: ['maharashtra'] },
  {
    key: 'delhi',
    cityTerms: ['delhi', 'noida', 'gurugram', 'gurgaon', 'faridabad', 'ghaziabad'],
    stateTerms: ['delhi'],
  },
  { key: 'agra', cityTerms: ['agra', 'mathura', 'firozabad'] },
  {
    key: 'lucknow',
    cityTerms: ['lucknow', 'kanpur', 'varanasi', 'prayagraj', 'ayodhya'],
    stateTerms: ['uttar pradesh'],
  },
  {
    key: 'jaipur',
    cityTerms: ['jaipur', 'udaipur', 'jodhpur', 'ajmer', 'kota', 'bikaner'],
    stateTerms: ['rajasthan'],
  },
  {
    key: 'hyderabad',
    cityTerms: ['hyderabad', 'warangal', 'visakhapatnam', 'vijayawada'],
    stateTerms: ['telangana', 'andhra pradesh'],
  },
  {
    key: 'bengaluru',
    cityTerms: ['bengaluru', 'bangalore', 'mysuru', 'mysore', 'mangaluru', 'hubballi'],
    stateTerms: ['karnataka'],
  },
  {
    key: 'chennai',
    cityTerms: ['chennai', 'madurai', 'coimbatore', 'tiruchirappalli', 'puducherry'],
    stateTerms: ['tamil nadu', 'puducherry'],
  },
  {
    key: 'kolkata',
    cityTerms: ['kolkata', 'howrah', 'siliguri', 'durgapur'],
    stateTerms: ['west bengal'],
  },
  {
    key: 'ahmedabad',
    cityTerms: ['ahmedabad', 'surat', 'vadodara', 'rajkot', 'gandhinagar'],
    stateTerms: ['gujarat'],
  },
  {
    key: 'kochi',
    cityTerms: ['kochi', 'thiruvananthapuram', 'kozhikode', 'thrissur', 'panaji'],
    stateTerms: ['kerala', 'goa'],
  },
  {
    key: 'chandigarh',
    cityTerms: ['chandigarh', 'mohali', 'panchkula'],
    stateTerms: ['chandigarh'],
  },
  {
    key: 'punjab',
    cityTerms: ['amritsar', 'ludhiana', 'jalandhar', 'patiala', 'rohtak'],
    stateTerms: ['punjab', 'haryana'],
  },
  {
    key: 'northeast',
    cityTerms: ['guwahati', 'shillong', 'imphal', 'aizawl', 'kohima', 'agartala', 'itanagar'],
    stateTerms: ['assam', 'meghalaya', 'manipur', 'nagaland', 'tripura', 'mizoram', 'arunachal'],
  },
  {
    key: 'himalayas',
    cityTerms: ['shimla', 'manali', 'dehradun', 'nainital', 'rishikesh', 'srinagar', 'jammu', 'leh', 'gangtok'],
    stateTerms: ['himachal', 'uttarakhand', 'jammu', 'kashmir', 'ladakh', 'sikkim'],
  },
  {
    key: 'odisha',
    cityTerms: ['bhubaneswar', 'puri', 'cuttack', 'rourkela', 'patna', 'gaya'],
    stateTerms: ['odisha', 'bihar', 'jharkhand'],
  },
];

/**
 * Matches any Indian city or state name to its authentic regional SVG skyline key.
 */
export function inferLandmarkKey(cityName: string, stateName = ''): CityLandmarkKey {
  const city = cityName.toLowerCase();
  const state = stateName.toLowerCase();

  for (const rule of LANDMARK_MATCH_RULES) {
    const matchedCity = rule.cityTerms.some((term) => city.includes(term));
    const matchedState = rule.stateTerms?.some((term) => state.includes(term)) ?? false;
    if (matchedCity || matchedState) {
      return rule.key;
    }
  }
  return 'generic';
}

const LANDMARK_LABELS: Record<CityLandmarkKey, { readonly en: string; readonly hi: string }> = {
  mumbai: { en: 'Gateway of India · Sea Link', hi: 'गेटवे ऑफ इंडिया · सी लिंक' },
  pune: { en: 'Shaniwar Wada · Sahyadri Hills', hi: 'शनिवार वाड़ा · सह्याद्रि' },
  delhi: { en: 'India Gate · Qutub Minar', hi: 'इंडिया गेट · कुतुब मीनार' },
  agra: { en: 'Taj Mahal · Yamuna Horizon', hi: 'ताजमहल · यमुना क्षितिज' },
  lucknow: { en: 'Rumi Darwaza · Avadh Arch', hi: 'रूमी दरवाजा · अवध' },
  jaipur: { en: 'Hawa Mahal · Aravalli Ridge', hi: 'हवा महल · राजस्थान' },
  hyderabad: { en: 'Charminar · Deccan Skyline', hi: 'चारमीनार · तेलंगाना' },
  bengaluru: { en: 'Vidhana Soudha · Gardens', hi: 'विधान सौधा · बेंगलुरु' },
  chennai: { en: 'Gopuram · Marina', hi: 'गोपुरम · मरीना तट' },
  kolkata: { en: 'Howrah Bridge · Victoria', hi: 'हावड़ा ब्रिज · विक्टोरिया' },
  ahmedabad: { en: 'Atal Bridge · Sidi Saiyyed', hi: 'अटल ब्रिज · साबरमती' },
  kochi: { en: 'Kochi Fishing Nets', hi: 'कोच्चि बैकवाटर्स' },
  punjab: { en: 'Golden Temple · Sarovar', hi: 'स्वर्ण मंदिर · सरोवर' },
  chandigarh: { en: 'Open Hand · Sukhna Lake', hi: 'ओपन हैंड · सुखना झील' },
  northeast: { en: 'Brahmaputra · Kamakhya Hills', hi: 'ब्रह्मपुत्र · पूर्वोत्तर पहाड़ियां' },
  himalayas: { en: 'Himalayan Peaks · Deodar Pines', hi: 'हिमालय शिखर · देवदार' },
  odisha: { en: 'Kalinga Temple · Konark Wheel', hi: 'कलिंग मंदिर · कोणार्क चक्र' },
  generic: { en: 'Sanchi Torana · Indian Horizon', hi: 'सांची तोरण · भारतीय क्षितिज' },
};

export function getLandmarkCaption(key: CityLandmarkKey, language: 'en' | 'hi'): string {
  return LANDMARK_LABELS[key][language];
}
