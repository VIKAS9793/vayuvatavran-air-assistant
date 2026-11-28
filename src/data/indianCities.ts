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

export function inferLandmarkKey(cityName: string, stateName = ''): CityLandmarkKey {
  const city = cityName.toLowerCase();
  const state = stateName.toLowerCase();

  if (city.includes('mumbai') || city.includes('thane') || city.includes('navi mumbai') || city.includes('konkan')) {
    return 'mumbai';
  }
  if (city.includes('pune') || city.includes('nashik') || city.includes('nagpur') || state.includes('maharashtra')) {
    return 'pune';
  }
  if (
    city.includes('delhi') ||
    city.includes('noida') ||
    city.includes('gurugram') ||
    city.includes('gurgaon') ||
    city.includes('faridabad') ||
    city.includes('ghaziabad') ||
    state.includes('delhi')
  ) {
    return 'delhi';
  }
  if (city.includes('agra') || city.includes('mathura') || city.includes('firozabad')) {
    return 'agra';
  }
  if (
    city.includes('lucknow') ||
    city.includes('kanpur') ||
    city.includes('varanasi') ||
    city.includes('prayagraj') ||
    city.includes('ayodhya') ||
    state.includes('uttar pradesh')
  ) {
    return 'lucknow';
  }
  if (
    city.includes('jaipur') ||
    city.includes('udaipur') ||
    city.includes('jodhpur') ||
    city.includes('ajmer') ||
    city.includes('kota') ||
    city.includes('bikaner') ||
    state.includes('rajasthan')
  ) {
    return 'jaipur';
  }
  if (
    city.includes('hyderabad') ||
    city.includes('warangal') ||
    city.includes('visakhapatnam') ||
    city.includes('vijayawada') ||
    state.includes('telangana') ||
    state.includes('andhra pradesh')
  ) {
    return 'hyderabad';
  }
  if (
    city.includes('bengaluru') ||
    city.includes('bangalore') ||
    city.includes('mysuru') ||
    city.includes('mysore') ||
    city.includes('mangaluru') ||
    city.includes('hubballi') ||
    state.includes('karnataka')
  ) {
    return 'bengaluru';
  }
  if (
    city.includes('chennai') ||
    city.includes('madurai') ||
    city.includes('coimbatore') ||
    city.includes('tiruchirappalli') ||
    city.includes('puducherry') ||
    state.includes('tamil nadu') ||
    state.includes('puducherry')
  ) {
    return 'chennai';
  }
  if (
    city.includes('kolkata') ||
    city.includes('howrah') ||
    city.includes('siliguri') ||
    city.includes('durgapur') ||
    state.includes('west bengal')
  ) {
    return 'kolkata';
  }
  if (
    city.includes('ahmedabad') ||
    city.includes('surat') ||
    city.includes('vadodara') ||
    city.includes('rajkot') ||
    city.includes('gandhinagar') ||
    state.includes('gujarat')
  ) {
    return 'ahmedabad';
  }
  if (
    city.includes('kochi') ||
    city.includes('thiruvananthapuram') ||
    city.includes('kozhikode') ||
    city.includes('thrissur') ||
    state.includes('kerala') ||
    state.includes('goa') ||
    city.includes('panaji')
  ) {
    return 'kochi';
  }
  if (
    city.includes('chandigarh') ||
    city.includes('mohali') ||
    city.includes('panchkula') ||
    state.includes('chandigarh')
  ) {
    return 'chandigarh';
  }
  if (
    city.includes('amritsar') ||
    city.includes('ludhiana') ||
    city.includes('jalandhar') ||
    city.includes('patiala') ||
    city.includes('rohtak') ||
    state.includes('punjab') ||
    state.includes('haryana')
  ) {
    return 'punjab';
  }
  if (
    city.includes('guwahati') ||
    city.includes('shillong') ||
    city.includes('imphal') ||
    city.includes('aizawl') ||
    city.includes('kohima') ||
    city.includes('agartala') ||
    city.includes('itanagar') ||
    state.includes('assam') ||
    state.includes('meghalaya') ||
    state.includes('manipur') ||
    state.includes('nagaland') ||
    state.includes('tripura') ||
    state.includes('mizoram') ||
    state.includes('arunachal')
  ) {
    return 'northeast';
  }
  if (
    city.includes('shimla') ||
    city.includes('manali') ||
    city.includes('dehradun') ||
    city.includes('nainital') ||
    city.includes('rishikesh') ||
    city.includes('srinagar') ||
    city.includes('jammu') ||
    city.includes('leh') ||
    city.includes('gangtok') ||
    state.includes('himachal') ||
    state.includes('uttarakhand') ||
    state.includes('jammu') ||
    state.includes('kashmir') ||
    state.includes('ladakh') ||
    state.includes('sikkim')
  ) {
    return 'himalayas';
  }
  if (
    city.includes('bhubaneswar') ||
    city.includes('puri') ||
    city.includes('cuttack') ||
    city.includes('rourkela') ||
    city.includes('patna') ||
    city.includes('gaya') ||
    state.includes('odisha') ||
    state.includes('bihar') ||
    state.includes('jharkhand')
  ) {
    return 'odisha';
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
