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

const BY_CODE = new Map(VOICE_LANGUAGES.map((lang) => [lang.code, lang]));

export function isVoiceLanguage(code) {
  return BY_CODE.has(code);
}

/** The recogniser/voice locale for a language code; unknown codes are English. */
export function voiceLocale(code) {
  return (BY_CODE.get(code) || BY_CODE.get('en')).locale;
}

/**
 * Which language to READ a reply in.
 *
 * The chosen language when the reply is written in its script, English
 * otherwise. English is the only fallback because it is the only language the
 * offline router writes, and every phone has an English voice.
 */
export function speechLanguageFor(text, chosen) {
  const lang = BY_CODE.get(chosen);
  if (!lang || lang.code === 'en') return 'en';
  return lang.script.test(String(text || '')) ? lang.code : 'en';
}
