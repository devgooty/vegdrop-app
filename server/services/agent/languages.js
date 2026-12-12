'use strict';

/**
 * Languages the cooking helper may be asked to ANSWER in.
 *
 * Server copy of `src/i18n/voiceLanguages.js` (codes and English names only —
 * `server/` is CommonJS and cannot import that ESM file). The client test
 * `voiceLanguages.test.js` requires this module and fails if the two lists
 * drift, so adding a language is one row in each, caught if half-done.
 *
 * `script` is written into the instruction rather than left to the model,
 * because "reply in Punjabi" alone is answered in romanised Punjabi often
 * enough, and a romanised reply cannot be read by a Punjabi voice.
 */
const ANSWER_LANGUAGES = {
  en: { english: 'English', script: 'Latin' },
  hi: { english: 'Hindi', script: 'Devanagari' },
  te: { english: 'Telugu', script: 'Telugu' },
  ta: { english: 'Tamil', script: 'Tamil' },
  kn: { english: 'Kannada', script: 'Kannada' },
  ml: { english: 'Malayalam', script: 'Malayalam' },
  mr: { english: 'Marathi', script: 'Devanagari' },
  gu: { english: 'Gujarati', script: 'Gujarati' },
  bn: { english: 'Bengali', script: 'Bengali' },
  or: { english: 'Odia', script: 'Odia' },
  pa: { english: 'Punjabi', script: 'Gurmukhi' },
  ur: { english: 'Urdu', script: 'Urdu (Nastaliq)' },
};

const ANSWER_LANGUAGE_CODES = Object.keys(ANSWER_LANGUAGES);

/**
 * The system line that sets the answer language, or null for English.
 *
 * English adds nothing, so a customer who never touches the picker gets
 * exactly the prompt they got before — including STYLE's "reply as they
 * write", which is what lets someone type Tenglish with the picker on English.
 *
 * Quantities are restated here on purpose. Translation is where a model is
 * likeliest to "tidy" 150 g into "a handful", and the recipe book's grams are
 * the one thing a customer cannot check until dinner.
 */
function languageInstruction(code) {
  const lang = ANSWER_LANGUAGES[code];
  if (!lang || code === 'en') return null;
  return [
    `LANGUAGE: The customer chose ${lang.english} for this chat and may be speaking through the microphone.`,
    `Reply in ${lang.english}, written in the ${lang.script} script — not romanised — so the phone can read it aloud.`,
    `This is only a starting choice: if the customer writes to you in a different language, or asks for one, follow them instead.`,
    `Translate recipes from get_recipe faithfully: every gram, count, time and step stays exactly as the tool gave it.`,
    `Give each dish name in ${lang.english} with its usual English or Indian name in brackets the first time, so it can be found in the app.`,
  ].join(' ');
}

module.exports = { ANSWER_LANGUAGES, ANSWER_LANGUAGE_CODES, languageInstruction };
