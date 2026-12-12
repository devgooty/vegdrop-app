/**
 * The languages the cooking helper can LISTEN and SPEAK in.
 *
 * This is deliberately a different list from `LANGUAGES` in `translations.js`.
 * That one is the app's own wording — every button and label exists in each
 * language on it, hand-written, so adding a row there is a translation job
 * across two thousand strings. This one only needs three things per language,
 * none of which we write ourselves:
 *
 *   - the phone's recogniser to understand it (`locale`, BCP-47),
 *   - the phone's voice to read it (same `locale`),
 *   - the model to answer in it (`english` names it in the prompt).
 *
 * So a Tamil shopper can talk to the cooking helper in Tamil while the screen
 * around it stays in English, Hindi or Telugu. Widening the app's UI is a
 * separate decision and is not implied by a row here.
 *
 * `script` is the Unicode block the language is written in. It decides which
 * voice reads a reply: a reply containing none of it (the offline recipe
 * router answers in English whatever was asked) is read in the English voice,
 * because a Tamil voice given English text either reads it as garbage or says
 * nothing at all.
 *
 * The server keeps its own copy of the codes and names, in
 * `server/services/agent/languages.js` — `server/` is CommonJS and cannot
 * import this file. `voiceLanguages.test.js` fails if the two drift.
 */

export const VOICE_LANGUAGES = [
  { code: 'en', nativeName: 'English', english: 'English', locale: 'en-IN', script: /[A-Za-z]/ },
  { code: 'hi', nativeName: 'हिन्दी', english: 'Hindi', locale: 'hi-IN', script: /[ऀ-ॿ]/ },
  { code: 'te', nativeName: 'తెలుగు', english: 'Telugu', locale: 'te-IN', script: /[ఀ-౿]/ },
  { code: 'ta', nativeName: 'தமிழ்', english: 'Tamil', locale: 'ta-IN', script: /[஀-௿]/ },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', english: 'Kannada', locale: 'kn-IN', script: /[ಀ-೿]/ },
  { code: 'ml', nativeName: 'മലയാളം', english: 'Malayalam', locale: 'ml-IN', script: /[ഀ-ൿ]/ },
  // Marathi is written in Devanagari, like Hindi — the script test cannot tell
  // them apart, and does not need to: either voice can read either.
  { code: 'mr', nativeName: 'मराठी', english: 'Marathi', locale: 'mr-IN', script: /[ऀ-ॿ]/ },
  { code: 'gu', nativeName: 'ગુજરાતી', english: 'Gujarati', locale: 'gu-IN', script: /[઀-૿]/ },
  { code: 'bn', nativeName: 'বাংলা', english: 'Bengali', locale: 'bn-IN', script: /[ঀ-৿]/ },
  { code: 'or', nativeName: 'ଓଡ଼ିଆ', english: 'Odia', locale: 'or-IN', script: /[଀-୿]/ },
  { code: 'pa', nativeName: 'ਪੰਜਾਬੀ', english: 'Punjabi', locale: 'pa-IN', script: /[਀-੿]/ },
  // Urdu in India is ur-IN; the Arabic block covers its Nastaliq letters.
  { code: 'ur', nativeName: 'اردو', english: 'Urdu', locale: 'ur-IN', script: /[؀-ۿ]/ },
];

/**
 * Scripts the VOICE can recognise in a reply, beyond the twelve the mic offers.
 *
 * The model answers in whatever language the customer writes or asks for —
 * Arabic, Chinese, Russian — and the mic list cannot grow to match, because a
 * recogniser has to be told the language before it hears a word. Reading is
 * different: the reply is already written, and its letters say which voice to
 * use. So these are speak-only. A language written in Latin letters (French,
 * Spanish) cannot be told from English this way and is read by the English
 * voice — understandable, with the wrong accent.
 */
const SPEAK_ONLY = [
  { code: 'ar', english: 'Arabic', locale: 'ar-SA', script: /[\u0600-\u06FF]/ },
  // Japanese before Chinese: Japanese text carries kanji too, and only its
  // kana tell the two apart.
  { code: 'ja', english: 'Japanese', locale: 'ja-JP', script: /[\u3040-\u30FF]/ },
  { code: 'zh', english: 'Chinese', locale: 'zh-CN', script: /[\u4E00-\u9FFF]/ },
  { code: 'ko', english: 'Korean', locale: 'ko-KR', script: /[\uAC00-\uD7AF]/ },
  { code: 'ru', english: 'Russian', locale: 'ru-RU', script: /[\u0400-\u04FF]/ },
  { code: 'th', english: 'Thai', locale: 'th-TH', script: /[\u0E00-\u0E7F]/ },
  { code: 'el', english: 'Greek', locale: 'el-GR', script: /[\u0370-\u03FF]/ },
  { code: 'he', english: 'Hebrew', locale: 'he-IL', script: /[\u0590-\u05FF]/ },
  { code: 'si', english: 'Sinhala', locale: 'si-LK', script: /[\u0D80-\u0DFF]/ },
];

const BY_CODE = new Map([...VOICE_LANGUAGES, ...SPEAK_ONLY].map((lang) => [lang.code, lang]));

/** Codes the mic offers — speak-only scripts are not on the picker. */
const MIC_CODES = new Set(VOICE_LANGUAGES.map((lang) => lang.code));

export function isVoiceLanguage(code) {
  return MIC_CODES.has(code);
}

/** The recogniser/voice locale for a language code; unknown codes are English. */
export function voiceLocale(code) {
  return (BY_CODE.get(code) || BY_CODE.get('en')).locale;
}

/**
 * Which language to READ a reply in: the one it is WRITTEN in.
 *
 * It used to be the picker's language, which meant a customer who asked the
 * helper to "reply in Tamil" with the picker on English got a Tamil reply read
 * by an English voice. The letters on the page are the better witness.
 *
 * Where one script serves several languages (Devanagari: Hindi and Marathi;
 * Arabic letters: Urdu and Arabic) the chosen one wins if it shares the
 * script, otherwise the first listed — the voices are close enough to read
 * each other's text, which a voice for a different script is not. Latin
 * letters, or no letters at all, read in English.
 */
export function speechLanguageFor(text, chosen) {
  const value = String(text || '');
  const picked = BY_CODE.get(chosen);
  if (picked && picked.code !== 'en' && picked.script.test(value)) return picked.code;
  for (const lang of BY_CODE.values()) {
    if (lang.code !== 'en' && lang.script.test(value)) return lang.code;
  }
  return 'en';
}
