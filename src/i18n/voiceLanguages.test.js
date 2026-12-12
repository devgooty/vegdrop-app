import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { VOICE_LANGUAGES, voiceLocale, speechLanguageFor, isVoiceLanguage } from './voiceLanguages';
import { speechLocale } from '../services/voiceSearch';

const require = createRequire(import.meta.url);
const { ANSWER_LANGUAGES } = require('../../server/services/agent/languages.js');

describe('voice languages', () => {
  it('offers twelve, English first', () => {
    expect(VOICE_LANGUAGES).toHaveLength(12);
    expect(VOICE_LANGUAGES[0].code).toBe('en');
  });

  it('matches the server list code for code, so no pick is refused with 400', () => {
    expect(VOICE_LANGUAGES.map((l) => l.code).sort()).toEqual(Object.keys(ANSWER_LANGUAGES).sort());
    for (const lang of VOICE_LANGUAGES) expect(ANSWER_LANGUAGES[lang.code].english).toBe(lang.english);
  });

  it('gives every language an Indian locale', () => {
    for (const lang of VOICE_LANGUAGES) expect(lang.locale).toBe(`${lang.code}-IN`);
  });

  it('keeps the three locales the app always had', () => {
    expect(speechLocale('en')).toBe('en-IN');
    expect(speechLocale('hi')).toBe('hi-IN');
    expect(speechLocale('te')).toBe('te-IN');
    expect(speechLocale('ta')).toBe('ta-IN');
    expect(speechLocale('xx')).toBe('en-IN');
    expect(voiceLocale(undefined)).toBe('en-IN');
  });

  it('knows which codes it offers', () => {
    expect(isVoiceLanguage('ur')).toBe(true);
    expect(isVoiceLanguage('fr')).toBe(false);
    expect(isVoiceLanguage(null)).toBe(false);
  });
});

describe('which voice reads a reply', () => {
  it('reads a reply in the chosen language when it is written in that script', () => {
    expect(speechLanguageFor('**தக்காளி சட்னி** செய்யலாம்', 'ta')).toBe('ta');
    expect(speechLanguageFor('ಟೊಮೇಟೊ ಸಾರು', 'kn')).toBe('kn');
    expect(speechLanguageFor('ਆਲੂ ਗੋਭੀ ਬਣਾਓ', 'pa')).toBe('pa');
    expect(speechLanguageFor('آلو گوبھی', 'ur')).toBe('ur');
    expect(speechLanguageFor('আলু পোস্ত', 'bn')).toBe('bn');
  });

  it('reads an English reply in English, whatever was chosen', () => {
    // The offline router answers in English; a Tamil voice handed this reads noise.
    expect(speechLanguageFor("I don't have a tested recipe for that yet.", 'ta')).toBe('en');
    expect(speechLanguageFor('With **tomato** you can make these:', 'ml')).toBe('en');
  });

  it('reads Marathi with the Devanagari test Hindi uses', () => {
    expect(speechLanguageFor('बटाटा भाजी', 'mr')).toBe('mr');
  });

  it('reads a reply in the language it is written in, whatever the picker says', () => {
    // The customer asked for Telugu with the picker on English.
    expect(speechLanguageFor('టమాటా పప్పు చేద్దాం', 'en')).toBe('te');
    expect(speechLanguageFor('தக்காளி சட்னி', 'hi')).toBe('ta');
    expect(speechLanguageFor('টমেটো', 'xx')).toBe('bn');
  });

  it('reads languages beyond the picker by their script', () => {
    expect(speechLanguageFor('Картофель и лук', 'en')).toBe('ru');
    expect(speechLanguageFor('トマトを切ります。玉ねぎも', 'en')).toBe('ja');
    expect(speechLanguageFor('番茄炒蛋', 'en')).toBe('zh');
    expect(speechLanguageFor('토마토', 'en')).toBe('ko');
    expect(speechLanguageFor('มะเขือเทศ', 'en')).toBe('th');
  });

  it('prefers the chosen language when it shares the script', () => {
    expect(speechLanguageFor('बटाटा भाजी', 'mr')).toBe('mr');
    expect(speechLanguageFor('बटाटा भाजी', 'en')).toBe('hi');
  });

  it('reads Latin letters and empty text in English', () => {
    expect(speechLanguageFor('Coupez les tomates', 'ta')).toBe('en');
    expect(speechLanguageFor('', 'te')).toBe('en');
  });

  it('gives speak-only languages a voice locale but keeps them off the mic', () => {
    expect(voiceLocale('ru')).toBe('ru-RU');
    expect(isVoiceLanguage('ru')).toBe(false);
  });
});
