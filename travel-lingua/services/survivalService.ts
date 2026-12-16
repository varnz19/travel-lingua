import { getApiBaseUrl } from './apiConfig';
import {
  HINDI_CATEGORIES,
  HINDI_PHRASE_PACKS,
  HINDI_TRAVEL_PHRASES,
} from './hindiCurriculum';

export type CourseLanguageCode = 'ja' | 'hi';

export function resolveCourseLanguage(lang?: string | null): CourseLanguageCode {
  const clean = (lang || '').toLowerCase().trim();
  if (clean === 'hi' || clean.includes('hindi') || clean.includes('हिन्दी')) {
    return 'hi';
  }
  return 'ja';
}

export interface WordBreakdownChunk {
  romaji: string;
  script: string;
  meaning: string;
}

export interface TravelPhrase {
  id: string;
  text: string;
  romajiText?: string;
  scriptText?: string;
  translation: string;
  pronunciation: string;
  category:
    | 'basics'
    | 'introduction'
    | 'food'
    | 'restaurants'
    | 'airport'
    | 'shops'
    | 'hotel'
    | 'directions'
    | 'emergency';
  categoryLabel: string;
  audioAvailableOffline: boolean;
  tip?: string;
  chunks?: WordBreakdownChunk[];
}

export interface TravelCategory {
  id: string;
  label: string;
  icon: string;
  description: string;
  samplePhrase: string;
  phraseCount: number;
  packId: string;
  levelTag?: string;
}

export interface PhrasePack {
  id: string;
  title: string;
  category: string;
  description: string;
  icon: string;
  phraseCount: number;
  sizeBytes: string;
  phrases: TravelPhrase[];
}

export const CATEGORIES: TravelCategory[] = [
  {
    id: 'basics',
    label: 'Core Basics & Everyday Words',
    icon: '⭐',
    description: 'Essential yes/no, please, sorry, numbers, and polite survival building blocks.',
    samplePhrase: 'お願いします (Please)',
    phraseCount: 8,
    packId: 'pack_basics',
    levelTag: 'START HERE',
  },
  {
    id: 'introduction',
    label: 'Introduction & Etiquette',
    icon: '👋',
    description: 'Polite greetings, introductions, saying thank you, and asking if English is spoken.',
    samplePhrase: '初めまして (Nice to meet you)',
    phraseCount: 5,
    packId: 'pack_intro',
    levelTag: 'UNIT 1',
  },
  {
    id: 'food',
    label: 'Food & Street Snacks',
    icon: '🍙',
    description: 'Asking for water, identifying dishes, asking about ingredients & allergies.',
    samplePhrase: '水をください (Water, please)',
    phraseCount: 5,
    packId: 'pack_food',
    levelTag: 'UNIT 2',
  },
  {
    id: 'restaurants',
    label: 'Restaurants & Dining',
    icon: '🍜',
    description: 'Requesting menus, chef recommendations, paying the bill & tipping etiquette.',
    samplePhrase: 'メニューをお願いします (Menu, please)',
    phraseCount: 5,
    packId: 'pack_dining',
    levelTag: 'UNIT 3',
  },
  {
    id: 'airport',
    label: 'Airport & Flight Gates',
    icon: '✈️',
    description: 'Boarding gate directions, baggage claim, customs, and airport taxi pickup.',
    samplePhrase: '搭乗口はどこですか？ (Where is boarding gate?)',
    phraseCount: 5,
    packId: 'pack_airport',
    levelTag: 'UNIT 4',
  },
  {
    id: 'shops',
    label: 'Shops & Tax-Free Paying',
    icon: '🛍️',
    description: 'Inquiring prices, tax-free discounts, paying by card, and declined bags.',
    samplePhrase: 'これはいくらですか？ (How much is this?)',
    phraseCount: 5,
    packId: 'pack_shopping',
    levelTag: 'UNIT 5',
  },
  {
    id: 'hotel',
    label: 'Hotel & Luggage Stay',
    icon: '🏨',
    description: 'Check-in procedures, holding luggage before flight, and Wi-Fi credentials.',
    samplePhrase: '予約しています (I have a reservation)',
    phraseCount: 4,
    packId: 'pack_hotel',
    levelTag: 'UNIT 6',
  },
  {
    id: 'directions',
    label: 'Directions & Subway',
    icon: '🗺️',
    description: 'Finding restrooms, train platforms, ticket gates, and asking for directions.',
    samplePhrase: '駅はどこですか？ (Where is train station?)',
    phraseCount: 5,
    packId: 'pack_directions',
    levelTag: 'UNIT 7',
  },
  {
    id: 'emergency',
    label: 'Emergency & Police Help',
    icon: '🚨',
    description: 'Immediate help, police box (Koban), lost passports, and hospital visits.',
    samplePhrase: '助けてください！ (Please help me!)',
    phraseCount: 5,
    packId: 'pack_emergency',
    levelTag: 'UNIT 8',
  },
];

export const TRAVEL_PHRASES: TravelPhrase[] = [
  // ── Core Basics & Everyday Building Blocks ───────
  {
    id: 'tp_basic_1',
    text: 'Hai (はい)',
    translation: 'Yes / I understand',
    pronunciation: 'hah-ee',
    category: 'basics',
    categoryLabel: 'Core Basics',
    audioAvailableOffline: true,
    tip: 'Used both to mean "Yes" and to politely show you are listening.',
    chunks: [{ romaji: 'Hai', script: 'はい', meaning: 'Yes / Got it' }],
  },
  {
    id: 'tp_basic_2',
    text: 'Iie, daijoubu desu (いいえ、大丈夫です)',
    translation: 'No, thank you / It is okay',
    pronunciation: 'ee-eh, dah-ee-joh-boo des',
    category: 'basics',
    categoryLabel: 'Core Basics',
    audioAvailableOffline: true,
    tip: 'Saying "Daijoubu desu" is much softer and more natural than a blunt "No" in Japan.',
    chunks: [
      { romaji: 'Iie', script: 'いいえ', meaning: 'No' },
      { romaji: 'daijoubu', script: '大丈夫', meaning: 'all right / fine' },
      { romaji: 'desu', script: 'です', meaning: 'is (polite)' },
    ],
  },
  {
    id: 'tp_basic_3',
    text: 'Onegaishimasu (お願いします)',
    translation: 'Please (when asking for a service or favor)',
    pronunciation: 'oh-neh-gah-ee-shee-mahs',
    category: 'basics',
    categoryLabel: 'Core Basics',
    audioAvailableOffline: true,
    tip: 'Point at any menu item and add "Onegaishimasu" for an instant polite order!',
    chunks: [
      { romaji: 'Onegai', script: 'お願い', meaning: 'request / wish' },
      { romaji: 'shimasu', script: 'します', meaning: 'I humbly make' },
    ],
  },
  {
    id: 'tp_basic_4',
    text: 'Ohayou gozaimasu (おはようございます)',
    translation: 'Good morning',
    pronunciation: 'oh-hah-yoh goh-zah-ee-mahs',
    category: 'basics',
    categoryLabel: 'Core Basics',
    audioAvailableOffline: true,
    tip: 'Adding "gozaimasu" makes it polite for hotel staff, shopkeepers, and strangers.',
    chunks: [
      { romaji: 'Ohayou', script: 'おはよう', meaning: 'early / morning' },
      { romaji: 'gozaimasu', script: 'ございます', meaning: '(polite ending)' },
    ],
  },
  {
    id: 'tp_basic_5',
    text: 'Konbanwa (こんばんは)',
    translation: 'Good evening',
    pronunciation: 'kohn-bahn-wah',
    category: 'basics',
    categoryLabel: 'Core Basics',
    audioAvailableOffline: true,
    tip: 'Use after sunset when entering izakayas, shops, or hotel lobbies.',
    chunks: [{ romaji: 'Konbanwa', script: 'こんばんは', meaning: 'This evening / Good evening' }],
  },
  {
    id: 'tp_basic_6',
    text: 'Gomen nasai (ごめんなさい)',
    translation: 'I am sorry',
    pronunciation: 'goh-mehn nah-sah-ee',
    category: 'basics',
    categoryLabel: 'Core Basics',
    audioAvailableOffline: true,
    tip: 'Use if you bump into someone on a crowded train; "Sumimasen" also works politely.',
    chunks: [
      { romaji: 'Gomen', script: 'ごめん', meaning: 'pardon / forgiveness' },
      { romaji: 'nasai', script: 'なさい', meaning: 'please grant' },
    ],
  },
  {
    id: 'tp_basic_7',
    text: 'Wakarimasen (わかりません)',
    translation: 'I do not understand',
    pronunciation: 'wah-kah-ree-mah-sehn',
    category: 'basics',
    categoryLabel: 'Core Basics',
    audioAvailableOffline: true,
    tip: 'Pair with a gentle smile and locals will often switch to gestures or simpler words.',
    chunks: [
      { romaji: 'Wakari', script: 'わかり', meaning: 'understand' },
      { romaji: 'masen', script: 'ません', meaning: 'do not (polite)' },
    ],
  },
  {
    id: 'tp_basic_8',
    text: 'Mou ichido onegaishimasu (もう一度お願いします)',
    translation: 'One more time, please',
    pronunciation: 'moh ee-chee-doh oh-neh-gah-ee-shee-mahs',
    category: 'basics',
    categoryLabel: 'Core Basics',
    audioAvailableOffline: true,
    tip: 'Lifesaver when train announcements or fast directions catch you off guard.',
    chunks: [
      { romaji: 'Mou', script: 'もう', meaning: 'again / more' },
      { romaji: 'ichido', script: '一度', meaning: 'one time' },
      { romaji: 'onegaishimasu', script: 'お願いします', meaning: 'please' },
    ],
  },

  // ── Introduction & Basics ────────────────────────
  {
    id: 'tp_intro_1',
    text: 'Hajimemashite (初めまして)',
    translation: 'Nice to meet you',
    pronunciation: 'hah-jee-meh-mahsh-teh',
    category: 'introduction',
    categoryLabel: 'Introduction',
    audioAvailableOffline: true,
    tip: 'Said the very first time you meet someone, usually with a slight bow.',
    chunks: [{ romaji: 'Hajimemashite', script: '初めまして', meaning: 'For the first time (Nice to meet you)' }],
  },
  {
    id: 'tp_intro_2',
    text: 'Konnichiwa (こんにちは)',
    translation: 'Hello / Good afternoon',
    pronunciation: 'kohn-nee-chee-wah',
    category: 'introduction',
    categoryLabel: 'Introduction',
    audioAvailableOffline: true,
    tip: 'Best used from late morning (~10:30 AM) until dusk.',
    chunks: [{ romaji: 'Konnichiwa', script: 'こんにちは', meaning: 'Hello / Good day' }],
  },
  {
    id: 'tp_intro_3',
    text: 'Arigatou gozaimasu (ありがとうございます)',
    translation: 'Thank you very much',
    pronunciation: 'ah-ree-gah-toh goh-zah-ee-mahs',
    category: 'introduction',
    categoryLabel: 'Introduction',
    audioAvailableOffline: true,
    tip: 'The universal polite "Thank you" for staff, drivers, and helpful locals.',
    chunks: [
      { romaji: 'Arigatou', script: 'ありがとう', meaning: 'Thank you' },
      { romaji: 'gozaimasu', script: 'ございます', meaning: 'very much (polite)' },
    ],
  },
  {
    id: 'tp_intro_4',
    text: 'Sumimasen (すみません)',
    translation: 'Excuse me / Pardon me',
    pronunciation: 'soo-mee-mah-sehn',
    category: 'introduction',
    categoryLabel: 'Introduction',
    audioAvailableOffline: true,
    tip: 'Your #1 travel word: gets a waiter’s attention, says excuse me, and even means light thank you!',
    chunks: [{ romaji: 'Sumimasen', script: 'すみません', meaning: 'Excuse me / Sorry to trouble you' }],
  },
  {
    id: 'tp_intro_5',
    text: 'Eigo ga hanasemasu ka? (英語が話せますか？)',
    translation: 'Do you speak English?',
    pronunciation: 'ay-goh gah hah-nah-seh-mahs ka',
    category: 'introduction',
    categoryLabel: 'Introduction',
    audioAvailableOffline: true,
    tip: 'Adding "ka" at the end turns any polite statement into a question!',
    chunks: [
      { romaji: 'Eigo', script: '英語', meaning: 'English' },
      { romaji: 'ga', script: 'が', meaning: '(subject)' },
      { romaji: 'hanasemasu', script: '話せます', meaning: 'can speak' },
      { romaji: 'ka?', script: 'か？', meaning: '(question)' },
    ],
  },

  // ── Food & Drinks ────────────────────────────────
  {
    id: 'tp_food_1',
    text: 'Mizu o kudasai (水をください)',
    translation: 'Water, please',
    pronunciation: 'mee-zoo oh koo-dah-sah-ee',
    category: 'food',
    categoryLabel: 'Food & Drinks',
    audioAvailableOffline: true,
    tip: 'Pattern hack: "[Item] + o + kudasai" lets you ask for any item in Japan!',
    chunks: [
      { romaji: 'Mizu', script: '水', meaning: 'Water' },
      { romaji: 'o', script: 'を', meaning: '(object)' },
      { romaji: 'kudasai', script: 'ください', meaning: 'please give me' },
    ],
  },
  {
    id: 'tp_food_2',
    text: 'Kore wa nan desu ka? (これは何ですか？)',
    translation: 'What is this food / item?',
    pronunciation: 'koh-reh wa nahn des-ka',
    category: 'food',
    categoryLabel: 'Food & Drinks',
    audioAvailableOffline: true,
    tip: 'Point gently with an open hand rather than a single finger when asking.',
    chunks: [
      { romaji: 'Kore', script: 'これ', meaning: 'This' },
      { romaji: 'wa', script: 'は', meaning: 'as for' },
      { romaji: 'nan', script: '何', meaning: 'what' },
      { romaji: 'desu ka?', script: 'ですか？', meaning: 'is it?' },
    ],
  },
  {
    id: 'tp_food_3',
    text: 'Oishii desu! (美味しいです！)',
    translation: 'It is delicious!',
    pronunciation: 'oy-shee des',
    category: 'food',
    categoryLabel: 'Food & Drinks',
    audioAvailableOffline: true,
    tip: 'Chefs at ramen counters and street stalls beam when travelers say this!',
    chunks: [
      { romaji: 'Oishii', script: '美味しい', meaning: 'Delicious' },
      { romaji: 'desu!', script: 'です！', meaning: 'it is!' },
    ],
  },
  {
    id: 'tp_food_4',
    text: 'Aregii ga arimasu (アレルギーがあります)',
    translation: 'I have food allergies',
    pronunciation: 'ah-reh-gee gah ah-ree-mahs',
    category: 'food',
    categoryLabel: 'Food & Drinks',
    audioAvailableOffline: true,
    tip: 'Follow up by showing the allergen name in Japanese characters.',
    chunks: [
      { romaji: 'Aregii', script: 'アレルギー', meaning: 'Allergy' },
      { romaji: 'ga', script: 'が', meaning: '(subject)' },
      { romaji: 'arimasu', script: 'あります', meaning: 'have / exists' },
    ],
  },
  {
    id: 'tp_food_5',
    text: 'Itadakimasu (いただきます)',
    translation: 'Thank you for the meal (said before eating)',
    pronunciation: 'ee-tah-dah-kee-mahs',
    category: 'food',
    categoryLabel: 'Food & Drinks',
    audioAvailableOffline: true,
    tip: 'Put your palms together briefly before picking up your chopsticks.',
    chunks: [{ romaji: 'Itadakimasu', script: 'いただきます', meaning: 'I humbly receive (this meal)' }],
  },

  // ── Restaurants ──────────────────────────────────
  {
    id: 'tp_rest_1',
    text: 'Menyuu o onegaishimasu (メニューをお願いします)',
    translation: 'Menu, please',
    pronunciation: 'meh-nyoo oh oh-neh-gah-ee-shee-mahs',
    category: 'restaurants',
    categoryLabel: 'Restaurants',
    audioAvailableOffline: true,
    tip: 'Ask "Eigo no menyuu" if you want to check for an English menu.',
    chunks: [
      { romaji: 'Menyuu', script: 'メニュー', meaning: 'Menu' },
      { romaji: 'o', script: 'を', meaning: '(object)' },
      { romaji: 'onegaishimasu', script: 'お願いします', meaning: 'please' },
    ],
  },
  {
    id: 'tp_rest_2',
    text: 'Osusume wa nan desu ka? (おすすめは何ですか？)',
    translation: 'What do you recommend?',
    pronunciation: 'oh-soo-soo-meh wa nahn des-ka',
    category: 'restaurants',
    categoryLabel: 'Restaurants',
    audioAvailableOffline: true,
    tip: 'Great way to discover seasonal specialties not highlighted on tourist menus.',
    chunks: [
      { romaji: 'Osusume', script: 'おすすめ', meaning: 'Recommendation' },
      { romaji: 'wa', script: 'は', meaning: 'as for' },
      { romaji: 'nan', script: '何', meaning: 'what' },
      { romaji: 'desu ka?', script: 'ですか？', meaning: 'is it?' },
    ],
  },
  {
    id: 'tp_rest_3',
    text: 'Okaikei o onegaishimasu (お会計をお願いします)',
    translation: 'The bill / check, please',
    pronunciation: 'oh-kah-ee-keh-ee oh oh-neh-gah-ee-shee-mahs',
    category: 'restaurants',
    categoryLabel: 'Restaurants',
    audioAvailableOffline: true,
    tip: 'No tipping in Japan! Most casual spots have you pay at the register near the exit.',
    chunks: [
      { romaji: 'Okaikei', script: 'お会計', meaning: 'The bill / check' },
      { romaji: 'o', script: 'を', meaning: '(object)' },
      { romaji: 'onegaishimasu', script: 'お願いします', meaning: 'please' },
    ],
  },
  {
    id: 'tp_rest_4',
    text: 'Futari desu (二人です)',
    translation: 'Table for two people, please',
    pronunciation: 'foo-tah-ree des',
    category: 'restaurants',
    categoryLabel: 'Restaurants',
    audioAvailableOffline: true,
    tip: 'Solo traveler? Say "Hitori desu" (One person)! Three people is "Sannin desu".',
    chunks: [
      { romaji: 'Futari', script: '二人', meaning: 'Two people' },
      { romaji: 'desu', script: 'です', meaning: 'it is' },
    ],
  },
  {
    id: 'tp_rest_5',
    text: 'Gochisousama deshita (ごちそうさまでした)',
    translation: 'Thank you for the meal (said after eating)',
    pronunciation: 'goh-chee-soh-sah-mah dehsh-tah',
    category: 'restaurants',
    categoryLabel: 'Restaurants',
    audioAvailableOffline: true,
    tip: 'Say this to the staff as you stand up or leave the restaurant—locals love it!',
    chunks: [
      { romaji: 'Gochisousama', script: 'ごちそうさま', meaning: 'It was a feast' },
      { romaji: 'deshita', script: 'でした', meaning: 'was (polite)' },
    ],
  },

  // ── Airport & Flight ─────────────────────────────
  {
    id: 'tp_air_1',
    text: 'Toujouguchi wa doko desu ka? (搭乗口はどこですか？)',
    translation: 'Where is the boarding gate?',
    pronunciation: 'toh-joh-goo-chee wa doh-koh des-ka',
    category: 'airport',
    categoryLabel: 'Airport & Flight',
    audioAvailableOffline: true,
    tip: 'Pattern hack: "[Place] + wa doko desu ka?" means "Where is [Place]?" anywhere!',
    chunks: [
      { romaji: 'Toujouguchi', script: '搭乗口', meaning: 'Boarding gate' },
      { romaji: 'wa', script: 'は', meaning: 'as for' },
      { romaji: 'doko', script: 'どこ', meaning: 'where' },
      { romaji: 'desu ka?', script: 'ですか？', meaning: 'is it?' },
    ],
  },
  {
    id: 'tp_air_2',
    text: 'Nimotsu uketorijo wa doko desu ka? (荷物受取所はどこですか？)',
    translation: 'Where is the baggage claim area?',
    pronunciation: 'nee-moh-tsoo oo-keh-toh-ree-joh wa doh-koh des-ka',
    category: 'airport',
    categoryLabel: 'Airport & Flight',
    audioAvailableOffline: true,
    chunks: [
      { romaji: 'Nimotsu', script: '荷物', meaning: 'Luggage' },
      { romaji: 'uketorijo', script: '受取所', meaning: 'claim area' },
      { romaji: 'wa doko', script: 'はどこ', meaning: 'where' },
      { romaji: 'desu ka?', script: 'ですか？', meaning: 'is it?' },
    ],
  },
  {
    id: 'tp_air_3',
    text: 'Takushii noriba wa doko desu ka? (タクシー乗り場はどこですか？)',
    translation: 'Where is the taxi stand?',
    pronunciation: 'tah-koo-shee noh-ree-bah wa doh-koh des-ka',
    category: 'airport',
    categoryLabel: 'Airport & Flight',
    audioAvailableOffline: true,
    tip: 'Japanese taxi rear doors open and close automatically—stand back as they pull up!',
    chunks: [
      { romaji: 'Takushii', script: 'タクシー', meaning: 'Taxi' },
      { romaji: 'noriba', script: '乗り場', meaning: 'boarding stand' },
      { romaji: 'wa doko', script: 'はどこ', meaning: 'where' },
      { romaji: 'desu ka?', script: 'ですか？', meaning: 'is it?' },
    ],
  },
  {
    id: 'tp_air_4',
    text: 'Kankou de kimashita (観光で来ました)',
    translation: 'I am here for tourism / vacation',
    pronunciation: 'kahn-koh deh kee-mahsh-tah',
    category: 'airport',
    categoryLabel: 'Airport & Flight',
    audioAvailableOffline: true,
    chunks: [
      { romaji: 'Kankou', script: '観光', meaning: 'Sightseeing / Tourism' },
      { romaji: 'de', script: 'で', meaning: 'for / by' },
      { romaji: 'kimashita', script: '来ました', meaning: 'came' },
    ],
  },
  {
    id: 'tp_air_5',
    text: 'Ryougaejo wa doko desu ka? (両替所はどこですか？)',
    translation: 'Where is currency exchange?',
    pronunciation: 'ryoh-gah-eh-joh wa doh-koh des-ka',
    category: 'airport',
    categoryLabel: 'Airport & Flight',
    audioAvailableOffline: true,
    chunks: [
      { romaji: 'Ryougaejo', script: '両替所', meaning: 'Currency exchange' },
      { romaji: 'wa', script: 'は', meaning: 'as for' },
      { romaji: 'doko', script: 'どこ', meaning: 'where' },
      { romaji: 'desu ka?', script: 'ですか？', meaning: 'is it?' },
    ],
  },

  // ── Shops & Paying ───────────────────────────────
  {
    id: 'tp_shop_1',
    text: 'Kore wa ikura desu ka? (これはいくらですか？)',
    translation: 'How much is this?',
    pronunciation: 'koh-reh wa ee-koo-rah des-ka',
    category: 'shops',
    categoryLabel: 'Shops & Paying',
    audioAvailableOffline: true,
    tip: '"Ikura" means "how much"—super easy to remember!',
    chunks: [
      { romaji: 'Kore', script: 'これ', meaning: 'This' },
      { romaji: 'wa', script: 'は', meaning: 'as for' },
      { romaji: 'ikura', script: 'いくら', meaning: 'how much' },
      { romaji: 'desu ka?', script: 'ですか？', meaning: 'is it?' },
    ],
  },
  {
    id: 'tp_shop_2',
    text: 'Kurejitto kaado wa tsukaemasu ka? (クレジットカードは使えますか？)',
    translation: 'Can I pay with a credit card?',
    pronunciation: 'koo-reh-jit-toh kah-doh wa tsoo-kah-eh-mahs ka',
    category: 'shops',
    categoryLabel: 'Shops & Paying',
    audioAvailableOffline: true,
    chunks: [
      { romaji: 'Kurejitto kaado', script: 'クレジットカード', meaning: 'Credit card' },
      { romaji: 'wa', script: 'は', meaning: 'as for' },
      { romaji: 'tsukaemasu ka?', script: '使えますか？', meaning: 'can be used?' },
    ],
  },
  {
    id: 'tp_shop_3',
    text: 'Menzei ni dekimasu ka? (免税にできますか？)',
    translation: 'Can this be tax-free?',
    pronunciation: 'mehn-zeh-ee nee deh-kee-mahs ka',
    category: 'shops',
    categoryLabel: 'Shops & Paying',
    audioAvailableOffline: true,
    tip: 'Keep your physical passport handy—tax-free purchases over ¥5,500 require it!',
    chunks: [
      { romaji: 'Menzei', script: '免税', meaning: 'Tax-free' },
      { romaji: 'ni', script: 'に', meaning: 'into' },
      { romaji: 'dekimasu ka?', script: 'できますか？', meaning: 'can you make?' },
    ],
  },
  {
    id: 'tp_shop_4',
    text: 'Fukuro wa irimasen (袋はいりません)',
    translation: 'I do not need a shopping bag',
    pronunciation: 'foo-koo-roh wa ee-ree-mah-sehn',
    category: 'shops',
    categoryLabel: 'Shops & Paying',
    audioAvailableOffline: true,
    tip: 'Convenience stores (konbini) always ask if you want a paid plastic bag ("Rejibukuro").',
    chunks: [
      { romaji: 'Fukuro', script: '袋', meaning: 'Bag' },
      { romaji: 'wa', script: 'は', meaning: 'as for' },
      { romaji: 'irimasen', script: 'いりません', meaning: 'do not need' },
    ],
  },
  {
    id: 'tp_shop_5',
    text: 'Kore o kudasai (これをください)',
    translation: 'I will take this one, please',
    pronunciation: 'koh-reh oh koo-dah-sah-ee',
    category: 'shops',
    categoryLabel: 'Shops & Paying',
    audioAvailableOffline: true,
    chunks: [
      { romaji: 'Kore', script: 'これ', meaning: 'This one' },
      { romaji: 'o', script: 'を', meaning: '(object)' },
      { romaji: 'kudasai', script: 'ください', meaning: 'please give me' },
    ],
  },

  // ── Hotel & Stay ─────────────────────────────────
  {
    id: 'tp_hotel_1',
    text: 'Yoyaku shiteimasu (予約しています)',
    translation: 'I have a hotel reservation',
    pronunciation: 'yoh-yah-koo shee-teh-ee-mahs',
    category: 'hotel',
    categoryLabel: 'Hotel & Stay',
    audioAvailableOffline: true,
    chunks: [
      { romaji: 'Yoyaku', script: '予約', meaning: 'Reservation' },
      { romaji: 'shiteimasu', script: 'しています', meaning: 'have made' },
    ],
  },
  {
    id: 'tp_hotel_2',
    text: 'Wi-Fi no pasuwaado wa nan desu ka? (Wi-Fiのパスワードは何ですか？)',
    translation: 'What is the Wi-Fi password?',
    pronunciation: 'wah-ee-fah-ee noh pah-soo-wah-doh wa nahn des-ka',
    category: 'hotel',
    categoryLabel: 'Hotel & Stay',
    audioAvailableOffline: true,
    chunks: [
      { romaji: 'Wi-Fi no', script: 'Wi-Fiの', meaning: "Wi-Fi's" },
      { romaji: 'pasuwaado', script: 'パスワード', meaning: 'password' },
      { romaji: 'wa nan desu ka?', script: 'は何ですか？', meaning: 'what is it?' },
    ],
  },
  {
    id: 'tp_hotel_3',
    text: 'Nimotsu o azukatte itadakemasu ka? (荷物を預かっていただけますか？)',
    translation: 'Could you hold my luggage before check-in?',
    pronunciation: 'nee-moh-tsoo oh ah-zoo-kaht-teh ee-tah-dah-keh-mahs ka',
    category: 'hotel',
    categoryLabel: 'Hotel & Stay',
    audioAvailableOffline: true,
    tip: 'Almost all Japanese hotels gladly store bags for free before check-in and after check-out.',
    chunks: [
      { romaji: 'Nimotsu o', script: '荷物を', meaning: 'Luggage' },
      { romaji: 'azukatte', script: '預かって', meaning: 'hold / keep' },
      { romaji: 'itadakemasu ka?', script: 'いただけますか？', meaning: 'could you kindly?' },
    ],
  },
  {
    id: 'tp_hotel_4',
    text: 'Chekkuauto wa nan-ji desu ka? (チェックアウトは何時ですか？)',
    translation: 'What time is check-out?',
    pronunciation: 'chehk-koo-ow-toh wa nahn-jee des-ka',
    category: 'hotel',
    categoryLabel: 'Hotel & Stay',
    audioAvailableOffline: true,
    chunks: [
      { romaji: 'Chekkuauto', script: 'チェックアウト', meaning: 'Check-out' },
      { romaji: 'wa', script: 'は', meaning: 'as for' },
      { romaji: 'nan-ji', script: '何時', meaning: 'what time' },
      { romaji: 'desu ka?', script: 'ですか？', meaning: 'is it?' },
    ],
  },

  // ── Directions ───────────────────────────────────
  {
    id: 'tp_dir_1',
    text: 'Toire wa doko desu ka? (トイレはどこですか？)',
    translation: 'Where is the restroom / toilet?',
    pronunciation: 'toy-reh wa doh-koh des-ka',
    category: 'directions',
    categoryLabel: 'Directions',
    audioAvailableOffline: true,
    tip: 'Train stations and department stores in Japan have spotless free public restrooms.',
    chunks: [
      { romaji: 'Toire', script: 'トイレ', meaning: 'Restroom' },
      { romaji: 'wa', script: 'は', meaning: 'as for' },
      { romaji: 'doko', script: 'どこ', meaning: 'where' },
      { romaji: 'desu ka?', script: 'ですか？', meaning: 'is it?' },
    ],
  },
  {
    id: 'tp_dir_2',
    text: 'Eki wa doko desu ka? (駅はどこですか？)',
    translation: 'Where is the train station?',
    pronunciation: 'eh-kee wa doh-koh des-ka',
    category: 'directions',
    categoryLabel: 'Directions',
    audioAvailableOffline: true,
    chunks: [
      { romaji: 'Eki', script: '駅', meaning: 'Train station' },
      { romaji: 'wa', script: 'は', meaning: 'as for' },
      { romaji: 'doko', script: 'どこ', meaning: 'where' },
      { romaji: 'desu ka?', script: 'ですか？', meaning: 'is it?' },
    ],
  },
  {
    id: 'tp_dir_3',
    text: 'Chikatetsu no noriba wa doko desu ka? (地下鉄の乗り場はどこですか？)',
    translation: 'Where is the subway entrance?',
    pronunciation: 'chee-kah-teht-soo noh noh-ree-bah wa doh-koh des-ka',
    category: 'directions',
    categoryLabel: 'Directions',
    audioAvailableOffline: true,
    chunks: [
      { romaji: 'Chikatetsu no', script: '地下鉄の', meaning: 'Subway' },
      { romaji: 'noriba', script: '乗り場', meaning: 'platform / entrance' },
      { romaji: 'wa doko', script: 'はどこ', meaning: 'where' },
      { romaji: 'desu ka?', script: 'ですか？', meaning: 'is it?' },
    ],
  },
  {
    id: 'tp_dir_4',
    text: 'Koko wa doko desu ka? (ここはどこですか？)',
    translation: 'Where am I on the map?',
    pronunciation: 'koh-koh wa doh-koh des-ka',
    category: 'directions',
    categoryLabel: 'Directions',
    audioAvailableOffline: true,
    chunks: [
      { romaji: 'Koko', script: 'ここ', meaning: 'Here' },
      { romaji: 'wa', script: 'は', meaning: 'as for' },
      { romaji: 'doko', script: 'どこ', meaning: 'where' },
      { romaji: 'desu ka?', script: 'ですか？', meaning: 'is it?' },
    ],
  },
  {
    id: 'tp_dir_5',
    text: 'Massugu itte kudasai (まっすぐ行ってください)',
    translation: 'Go straight ahead, please',
    pronunciation: 'mahs-soo-goo eet-teh koo-dah-sah-ee',
    category: 'directions',
    categoryLabel: 'Directions',
    audioAvailableOffline: true,
    chunks: [
      { romaji: 'Massugu', script: 'まっすぐ', meaning: 'Straight ahead' },
      { romaji: 'itte', script: '行って', meaning: 'go' },
      { romaji: 'kudasai', script: 'ください', meaning: 'please' },
    ],
  },

  // ── Emergency ────────────────────────────────────
  {
    id: 'tp_em_1',
    text: 'Tasukete kudasai! (助けてください！)',
    translation: 'Please help me!',
    pronunciation: 'tah-soo-keh-teh koo-dah-sah-ee',
    category: 'emergency',
    categoryLabel: 'Emergency',
    audioAvailableOffline: true,
    chunks: [
      { romaji: 'Tasukete', script: '助けて', meaning: 'Help / rescue' },
      { romaji: 'kudasai!', script: 'ください！', meaning: 'please!' },
    ],
  },
  {
    id: 'tp_em_2',
    text: 'Pasupooto o nakushimashita (パスポートを無くしました)',
    translation: 'I lost my passport',
    pronunciation: 'pah-soo-poh-toh oh nah-koo-shee-mahsh-tah',
    category: 'emergency',
    categoryLabel: 'Emergency',
    audioAvailableOffline: true,
    chunks: [
      { romaji: 'Pasupooto', script: 'パスポート', meaning: 'Passport' },
      { romaji: 'o', script: 'を', meaning: '(object)' },
      { romaji: 'nakushimashita', script: '無くしました', meaning: 'lost' },
    ],
  },
  {
    id: 'tp_em_3',
    text: 'Kouban wa doko desu ka? (交番はどこですか？)',
    translation: 'Where is the police box (Koban)?',
    pronunciation: 'koh-bahn wa doh-koh des-ka',
    category: 'emergency',
    categoryLabel: 'Emergency',
    audioAvailableOffline: true,
    tip: 'Neighborhood Koban officers help with lost items, directions, and emergencies.',
    chunks: [
      { romaji: 'Kouban', script: '交番', meaning: 'Police box' },
      { romaji: 'wa', script: 'は', meaning: 'as for' },
      { romaji: 'doko', script: 'どこ', meaning: 'where' },
      { romaji: 'desu ka?', script: 'ですか？', meaning: 'is it?' },
    ],
  },
  {
    id: 'tp_em_4',
    text: 'Byouin ni ikitai desu (病院に行きたいです)',
    translation: 'I need to go to a hospital / clinic',
    pronunciation: 'byoh-een nee ee-kee-tah-ee des',
    category: 'emergency',
    categoryLabel: 'Emergency',
    audioAvailableOffline: true,
    chunks: [
      { romaji: 'Byouin', script: '病院', meaning: 'Hospital' },
      { romaji: 'ni', script: 'に', meaning: 'to' },
      { romaji: 'ikitai desu', script: '行きたいです', meaning: 'want to go' },
    ],
  },
  {
    id: 'tp_em_5',
    text: 'Kyuukyuusha o yonde kudasai (救急車を呼んでください)',
    translation: 'Please call an ambulance (119)',
    pronunciation: 'kyoo-kyoo-shah oh yohn-deh koo-dah-sah-ee',
    category: 'emergency',
    categoryLabel: 'Emergency',
    audioAvailableOffline: true,
    tip: 'In Japan, dial 119 for ambulance/fire and 110 for police.',
    chunks: [
      { romaji: 'Kyuukyuusha', script: '救急車', meaning: 'Ambulance' },
      { romaji: 'o', script: 'を', meaning: '(object)' },
      { romaji: 'yonde kudasai', script: '呼んでください', meaning: 'please call' },
    ],
  },
];

export const PHRASE_PACKS: PhrasePack[] = [
  {
    id: 'pack_basics',
    title: 'Core Basics & Everyday Words',
    category: 'basics',
    description: 'Yes/no, please, sorry, good morning/evening, and polite survival words.',
    icon: '⭐',
    phraseCount: 8,
    sizeBytes: '2.3 MB',
    phrases: TRAVEL_PHRASES.filter((p) => p.category === 'basics'),
  },
  {
    id: 'pack_intro',
    title: 'Introduction & Greetings',
    category: 'introduction',
    description: 'Greetings, introductions, politeness, and English queries.',
    icon: '👋',
    phraseCount: 5,
    sizeBytes: '2.1 MB',
    phrases: TRAVEL_PHRASES.filter((p) => p.category === 'introduction'),
  },
  {
    id: 'pack_food',
    title: 'Food & Street Snacks',
    category: 'food',
    description: 'Asking for water, ingredient questions, and allergy alerts.',
    icon: '🍙',
    phraseCount: 5,
    sizeBytes: '2.4 MB',
    phrases: TRAVEL_PHRASES.filter((p) => p.category === 'food'),
  },
  {
    id: 'pack_dining',
    title: 'Restaurant & Dining',
    category: 'restaurants',
    description: 'Menus, recommendations, ordering, and paying the bill.',
    icon: '🍜',
    phraseCount: 5,
    sizeBytes: '2.5 MB',
    phrases: TRAVEL_PHRASES.filter((p) => p.category === 'restaurants'),
  },
  {
    id: 'pack_airport',
    title: 'Airport & Transit',
    category: 'airport',
    description: 'Gates, baggage claim, taxi stands, and arrival procedures.',
    icon: '✈️',
    phraseCount: 5,
    sizeBytes: '2.8 MB',
    phrases: TRAVEL_PHRASES.filter((p) => p.category === 'airport'),
  },
  {
    id: 'pack_shopping',
    title: 'Shops & Payments',
    category: 'shops',
    description: 'Inquiring prices, tax-free discounts, cards, and shopping bags.',
    icon: '🛍️',
    phraseCount: 5,
    sizeBytes: '2.2 MB',
    phrases: TRAVEL_PHRASES.filter((p) => p.category === 'shops'),
  },
  {
    id: 'pack_hotel',
    title: 'Hotel & Lodging',
    category: 'hotel',
    description: 'Check-in, luggage drop, room key, Wi-Fi password.',
    icon: '🏨',
    phraseCount: 4,
    sizeBytes: '1.8 MB',
    phrases: TRAVEL_PHRASES.filter((p) => p.category === 'hotel'),
  },
  {
    id: 'pack_directions',
    title: 'Directions & Subway',
    category: 'directions',
    description: 'Restrooms, train station platforms, finding locations on a map.',
    icon: '🗺️',
    phraseCount: 5,
    sizeBytes: '1.9 MB',
    phrases: TRAVEL_PHRASES.filter((p) => p.category === 'directions'),
  },
  {
    id: 'pack_emergency',
    title: 'Emergency & Medical Help',
    category: 'emergency',
    description: 'Urgent assistance, police box, lost passport, hospital.',
    icon: '🚨',
    phraseCount: 5,
    sizeBytes: '2.0 MB',
    phrases: TRAVEL_PHRASES.filter((p) => p.category === 'emergency'),
  },
];

export function splitPhraseDisplay(fullText: string): { romaji: string; japanese: string } {
  const match = fullText.match(/^(.*?)\s*\((.+?)\)\s*$/);
  if (match) {
    return {
      romaji: match[1].trim(),
      japanese: match[2].trim(),
    };
  }
  return {
    romaji: fullText.trim(),
    japanese: fullText.trim(),
  };
}

export const survivalService = {
  getPhrasesByCategory: (categoryId: string, lang?: string): TravelPhrase[] => {
    const pool =
      resolveCourseLanguage(lang) === 'hi' ? HINDI_TRAVEL_PHRASES : TRAVEL_PHRASES;
    if (!categoryId || categoryId === 'all') {
      return pool;
    }
    return pool.filter((p) => p.category === categoryId);
  },

  getAllPhrases: (lang?: string): TravelPhrase[] => {
    return resolveCourseLanguage(lang) === 'hi' ? HINDI_TRAVEL_PHRASES : TRAVEL_PHRASES;
  },

  getCategoryById: (categoryId: string, lang?: string): TravelCategory | undefined => {
    const cats = resolveCourseLanguage(lang) === 'hi' ? HINDI_CATEGORIES : CATEGORIES;
    return cats.find((c) => c.id === categoryId);
  },

  getCategories: (lang?: string) => {
    return resolveCourseLanguage(lang) === 'hi' ? HINDI_CATEGORIES : CATEGORIES;
  },

  fetchCategoriesFromBackend: async (lang?: string): Promise<TravelCategory[]> => {
    if (resolveCourseLanguage(lang) === 'hi') {
      return HINDI_CATEGORIES;
    }
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/v1/phrases/categories`);
      if (res.ok) {
        const data = await res.json();
        if (data.categories && Array.isArray(data.categories)) {
          const hasBasics = data.categories.some((c: TravelCategory) => c.id === 'basics');
          const merged = hasBasics ? data.categories : [CATEGORIES[0], ...data.categories];
          return merged.map((cat: TravelCategory) => {
            const localMatch = CATEGORIES.find((c) => c.id === cat.id);
            return localMatch ? { ...localMatch, ...cat, levelTag: localMatch.levelTag } : cat;
          });
        }
      }
    } catch (_err) {
      // Backend unreachable, using local categories
    }
    return CATEGORIES;
  },

  getPacks: (lang?: string): PhrasePack[] => {
    return resolveCourseLanguage(lang) === 'hi' ? HINDI_PHRASE_PACKS : PHRASE_PACKS;
  },
};

// Aliases for compatibility
export type SurvivalPhrase = TravelPhrase;
export type SurvivalPack = PhrasePack;
export const SURVIVAL_PHRASES = TRAVEL_PHRASES;
export const SURVIVAL_PACKS = PHRASE_PACKS;
