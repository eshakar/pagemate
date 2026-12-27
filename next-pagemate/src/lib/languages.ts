/** Each language in its own script, so that its readers recognise it. Same codes as the API. */
export const LANGUAGE_GROUPS = [
  {
    label: 'India',
    languages: [
      { code: 'as', name: 'অসমীয়া', english: 'Assamese' },
      { code: 'bn', name: 'বাংলা', english: 'Bengali' },
      { code: 'brx', name: 'बड़ो', english: 'Bodo' },
      { code: 'doi', name: 'डोगरी', english: 'Dogri' },
      { code: 'en', name: 'English', english: 'English' },
      { code: 'gu', name: 'ગુજરાતી', english: 'Gujarati' },
      { code: 'hi', name: 'हिन्दी', english: 'Hindi' },
      { code: 'kn', name: 'ಕನ್ನಡ', english: 'Kannada' },
      { code: 'ks', name: 'کٲشُر', english: 'Kashmiri' },
      { code: 'kok', name: 'कोंकणी', english: 'Konkani' },
      { code: 'mai', name: 'मैथिली', english: 'Maithili' },
      { code: 'ml', name: 'മലയാളം', english: 'Malayalam' },
      { code: 'mni', name: 'ꯃꯩꯇꯩꯂꯣꯟ', english: 'Manipuri' },
      { code: 'mr', name: 'मराठी', english: 'Marathi' },
      { code: 'ne', name: 'नेपाली', english: 'Nepali' },
      { code: 'or', name: 'ଓଡ଼ିଆ', english: 'Odia' },
      { code: 'pa', name: 'ਪੰਜਾਬੀ', english: 'Punjabi' },
      { code: 'sa', name: 'संस्कृतम्', english: 'Sanskrit' },
      { code: 'sat', name: 'ᱥᱟᱱᱛᱟᱲᱤ', english: 'Santali' },
      { code: 'sd', name: 'सिन्धी', english: 'Sindhi' },
      { code: 'ta', name: 'தமிழ்', english: 'Tamil' },
      { code: 'te', name: 'తెలుగు', english: 'Telugu' },
      { code: 'ur', name: 'اردو', english: 'Urdu' },
    ],
  },
  {
    label: 'World',
    languages: [
      { code: 'zh-Hans', name: '简体中文', english: 'Chinese' },
      { code: 'fr', name: 'Français', english: 'French' },
      { code: 'ja', name: '日本語', english: 'Japanese' },
      { code: 'ko', name: '한국어', english: 'Korean' },
      { code: 'es', name: 'Español', english: 'Spanish' },
    ],
  },
] as const;

export type Language = (typeof LANGUAGE_GROUPS)[number]['languages'][number]['code'];
