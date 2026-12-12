'use strict';

/**
 * Indian scripts → the Latin spelling the recipe router already reads.
 *
 * Why this exists: a phone whose recogniser is set to Telugu returns Telugu
 * letters, not "vankaya", and the offline router (`runLocalTurn`) only ever
 * matched Latin text — so with the model unavailable, every spoken question in
 * an Indian language got "I can only read English letters". The model path
 * never needed this; the fallback is the part that has to be right on its own.
 *
 * Two steps, both deterministic:
 *
 * 1. **Transliterate.** Unicode lays out nine Indian scripts (Devanagari,
 *    Bengali, Gurmukhi, Gujarati, Odia, Tamil, Telugu, Kannada, Malayalam) on
 *    the same 128-slot grid inherited from ISCII: the letter for "ka" sits at
 *    offset 0x15 in every one of them. So one table, indexed by offset, reads
 *    all nine. Script-specific rules are few and named below.
 *
 * 2. **Snap to the vocabulary.** A transliteration is A spelling, and the
 *    router's aliases are the spellings people TYPE — "kathirikkai", not
 *    "kattirikkay". Each word is reduced to a skeleton (vowel length, aspiration
 *    and doubled letters dropped) and, when that skeleton belongs to exactly one
 *    word the router knows, replaced by it. A skeleton shared by two known words
 *    is left alone: snapping is a convenience, and a wrong snap would name the
 *    wrong vegetable — the failure this assistant exists to avoid.
 *
 * Only words that CAME from an Indian script are snapped. Latin input passes
 * through untouched, so nothing here can move the router's existing blind-set
 * results.
 */

const PRODUCE = require('../../data/produce.json');
const RECIPES_DATA = require('../../data/recipes.json');

const BLOCKS = [
  { base: 0x0900, name: 'deva' },
  { base: 0x0980, name: 'beng' },
  { base: 0x0a00, name: 'guru' },
  { base: 0x0a80, name: 'gujr' },
  { base: 0x0b00, name: 'orya' },
  { base: 0x0b80, name: 'taml' },
  { base: 0x0c00, name: 'telu' },
  { base: 0x0c80, name: 'knda' },
  { base: 0x0d00, name: 'mlym' },
];

/*
  Scripts whose final inherent vowel is silent: Hindi मटर is "matar", not
  "matara". Telugu, Kannada and Malayalam words end in a spoken vowel
  (వంకాయ is "vankaya"), and Tamil marks a dead final consonant explicitly.
*/
const DROPS_FINAL_A = new Set(['deva', 'guru', 'gujr', 'beng']);

const CONSONANTS = {
  0x15: 'k', 0x16: 'kh', 0x17: 'g', 0x18: 'gh', 0x19: 'ng',
  0x1a: 'ch', 0x1b: 'chh', 0x1c: 'j', 0x1d: 'jh', 0x1e: 'ny',
  0x1f: 't', 0x20: 'th', 0x21: 'd', 0x22: 'dh', 0x23: 'n',
  0x24: 't', 0x25: 'th', 0x26: 'd', 0x27: 'dh', 0x28: 'n', 0x29: 'n',
  0x2a: 'p', 0x2b: 'ph', 0x2c: 'b', 0x2d: 'bh', 0x2e: 'm',
  0x2f: 'y', 0x30: 'r', 0x31: 'r', 0x32: 'l', 0x33: 'l', 0x34: 'zh',
  0x35: 'v', 0x36: 'sh', 0x37: 'sh', 0x38: 's', 0x39: 'h',
  // Odia/Bengali/Devanagari extra letters on the grid.
  0x5c: 'r', 0x5d: 'rh', 0x5f: 'y',
};

const LABIALS = new Set([0x2a, 0x2b, 0x2c, 0x2d, 0x2e]);

const INDEPENDENT_VOWELS = {
  0x05: 'a', 0x06: 'a', 0x07: 'i', 0x08: 'i', 0x09: 'u', 0x0a: 'u',
  0x0b: 'ri', 0x0c: 'li', 0x0d: 'e', 0x0e: 'e', 0x0f: 'e', 0x10: 'ai',
  0x11: 'o', 0x12: 'o', 0x13: 'o', 0x14: 'au', 0x60: 'ri', 0x61: 'li',
};

// Vowel length is dropped on purpose: people type "vankaya" and "vankaaya",
// "alu" and "aloo", and the skeleton step treats them alike anyway.
const VOWEL_SIGNS = {
  0x3e: 'a', 0x3f: 'i', 0x40: 'i', 0x41: 'u', 0x42: 'u', 0x43: 'ri', 0x44: 'ri',
  0x45: 'e', 0x46: 'e', 0x47: 'e', 0x48: 'ai', 0x49: 'o', 0x4a: 'o', 0x4b: 'o', 0x4c: 'au',
  0x55: '', 0x56: 'ai', 0x57: 'au', 0x62: 'li', 0x63: 'li',
};

const VIRAMA = 0x4d;
const NUKTA = 0x3c;
const ANUSVARA = 0x02;
const CANDRABINDU = 0x01;
const VISARGA = 0x03;

// Letters outside the grid, by code point.
const EXTRA = {
  0x0a70: { nasal: true }, // Gurmukhi tippi
  0x0a71: { geminate: true }, // Gurmukhi addak: doubles the next consonant
  0x09ce: { consonant: 't', dead: true }, // Bengali khanda ta
  0x0d7a: { consonant: 'n', dead: true }, // Malayalam chillu letters: a
  0x0d7b: { consonant: 'n', dead: true }, //   consonant with no vowel
  0x0d7c: { consonant: 'r', dead: true },
  0x0d7d: { consonant: 'l', dead: true },
  0x0d7e: { consonant: 'l', dead: true },
  0x0d7f: { consonant: 'k', dead: true },
};

function blockOf(code) {
  for (const block of BLOCKS) if (code >= block.base && code < block.base + 0x80) return block;
  return null;
}

/** Whether text holds any letter from the nine scripts. */
function hasIndicScript(text) {
  for (const ch of String(text || '')) if (blockOf(ch.codePointAt(0))) return true;
  return false;
}

/**
 * Tamil writes k/g, ch/s, t/d, p/b with one letter each and lets position
 * decide. Read the way people romanise: doubled or word-initial is the plain
 * sound ("pachai", "takkali"); after a nasal it is voiced ("kuzhambu",
 * "vendakkai" — the ண்ட); ச between vowels is "s" ("masiyal").
 */
function tamilStop(off, prevOff, prevDead, wordStart) {
  const plain = { 0x15: 'k', 0x1a: 'ch', 0x1f: 't', 0x24: 'th', 0x2a: 'p' }[off];
  if (!plain) return null;
  if (wordStart) return off === 0x1a ? 's' : plain;
  if (prevDead && prevOff === off) return plain;
  const nasal = prevDead && [0x19, 0x1e, 0x23, 0x28, 0x29, 0x2e].includes(prevOff);
  if (nasal) return { 0x15: 'g', 0x1a: 'j', 0x1f: 'd', 0x24: 'd', 0x2a: 'b' }[off];
  return { 0x15: 'k', 0x1a: 's', 0x1f: 'd', 0x24: 'th', 0x2a: 'p' }[off];
}

const SCHWA = '\u0001';
const SCHWA_ALL = /\u0001/g;

/**
 * Hindi-family schwa deletion, on the word just written.
 *
 * The final inherent vowel is silent (मटर "matar"), and so is a medial one
 * between a vowel-led consonant and a consonant that carries its own vowel
 * (सरसों "sarson", not "sarason"). This is the standard right-to-left rule,
 * simplified; it only has to land close enough for the skeleton match.
 */
function deleteSchwas(text) {
  const start = Math.max(text.lastIndexOf(' ') + 1, 0);
  let word = text.slice(start);
  word = word.replace(/\u0001$/, '');
  const V = `[aeiou${SCHWA}]`;
  const C = `[^aeiou${SCHWA}]`;
  const medial = new RegExp(`(${V}${C}+)${SCHWA}(?=${C}+[aeiou])`);
  let guard = 0;
  while (medial.test(word) && guard < 4) {
    word = word.replace(medial, '$1');
    guard += 1;
  }
  return text.slice(0, start) + word;
}

/** Letters → Latin, per the grid. Non-Indic characters pass through. */
function transliterate(text) {
  const chars = Array.from(String(text || '').normalize('NFC'));
  let out = '';
  let pendingA = false; // a consonant waits for its vowel
  let block = null;
  let prevOff = null;
  let prevDead = false;
  let wordStart = true;
  let geminate = false;
  let sawTamil = false;
  // The word's last consonant was joined to the one before it by a virama
  // (स्त in पोस्त). Its inherent vowel is spoken even at the end of a word —
  // पोस्त "posto", मित्र "mitra" — so the final-schwa rule must not take it.
  let joined = false;
  let clusterTail = false;

  // An inherent vowel is written as SCHWA until the word ends, so the
  // Hindi-family deletion rules below can find it; then it becomes "a".
  const closeWord = () => {
    if (pendingA) out += clusterTail ? 'a' : SCHWA;
    pendingA = false;
    clusterTail = false;
    joined = false;
    if (block && DROPS_FINAL_A.has(block.name)) out = deleteSchwas(out);
    out = out.replace(SCHWA_ALL, 'a');
  };
  const flushA = () => {
    if (pendingA) out += SCHWA;
    pendingA = false;
  };

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    const code = ch.codePointAt(0);
    const here = blockOf(code);
    const extra = EXTRA[code];

    if (!here && !extra) {
      closeWord();
      out += ch;
      block = null;
      prevOff = null;
      prevDead = false;
      wordStart = !/[\p{L}\p{N}]/u.test(ch) || wordStart;
      if (/\s|[^\p{L}\p{N}]/u.test(ch)) wordStart = true;
      continue;
    }
    if (here) block = here;
    if (here && here.name === 'taml') sawTamil = true;

    if (extra) {
      if (extra.nasal) { flushA(); out += 'n'; }
      else if (extra.geminate) { flushA(); geminate = true; }
      else if (extra.consonant) { flushA(); out += extra.consonant; prevDead = true; }
      wordStart = false;
      continue;
    }

    const off = code - here.base;

    if (CONSONANTS[off]) {
      flushA();
      let latin = here.name === 'taml' ? tamilStop(off, prevOff, prevDead, wordStart) || CONSONANTS[off] : CONSONANTS[off];
      if (geminate) { latin = latin[0] + latin; geminate = false; }
      out += latin;
      pendingA = true;
      clusterTail = joined;
      joined = false;
      prevOff = off;
      prevDead = false;
      wordStart = false;
      continue;
    }
    if (off === NUKTA) {
      // ज़ → z, फ़ → f: the dotted letters Hindi borrows.
      if (out.endsWith('j')) out = `${out.slice(0, -1)}z`;
      else if (out.endsWith('ph')) out = `${out.slice(0, -2)}f`;
      // ड़ stays "d": people type "tadka" and "pakoda" far more than "tarka".
      continue;
    }
    if (off === VIRAMA) {
      pendingA = false;
      joined = true;
      prevDead = true;
      continue;
    }
    if (VOWEL_SIGNS[off] !== undefined) {
      pendingA = false;
      clusterTail = false;
      joined = false;
      out += VOWEL_SIGNS[off];
      prevDead = false;
      continue;
    }
    if (off === ANUSVARA || off === CANDRABINDU) {
      flushA();
      // Before p/b/m, and at the end of a word, the nasal is "m": కోసంబరి
      // is "kosambari". Elsewhere it takes the next consonant's place: "n".
      const next = chars[i + 1];
      const nextBlock = next ? blockOf(next.codePointAt(0)) : null;
      const nextOff = nextBlock ? next.codePointAt(0) - nextBlock.base : null;
      // Hindi's word-final nasal is "n" — मैं, सरसों, बनाएं.
      const southern = !DROPS_FINAL_A.has(here.name);
      out += (!nextBlock && southern) || LABIALS.has(nextOff) ? 'm' : 'n';
      prevOff = 0x28;
      prevDead = true;
      wordStart = false;
      continue;
    }
    if (off === VISARGA) { flushA(); out += 'h'; continue; }
    if (INDEPENDENT_VOWELS[off] !== undefined) {
      flushA();
      out += INDEPENDENT_VOWELS[off];
      prevDead = false;
      prevOff = null;
      wordStart = false;
      continue;
    }
    if (off >= 0x66 && off <= 0x6f) { flushA(); out += String(off - 0x66); continue; }
    if (code === 0x0964 || code === 0x0965) { closeWord(); out += '.'; continue; }
    // Anything else on the grid (accents, signs with no sound) is dropped.
  }
  closeWord();
  // Tamil writes a doubled stop as one dead letter plus the same letter; the
  // position rule above voices the first ("mudtai"). Doubled stops are never
  // voiced, so put the pair back together.
  if (!sawTamil) return out;
  return out.replace(/dt/g, 'tt').replace(/gk/g, 'kk').replace(/bp/g, 'pp');
}

/*
  English words people write in their own script: ఫ్రై, रेसिपी, கறி. The
  grid reads them phonetically ("phrai"), which no alias spells, so they are
  named here by their skeleton.
*/
const LOANWORDS = {
  prai: 'fry',
  resipi: 'recipe', resipe: 'recipe',
  kari: 'curry', kri: 'curry',
  sup: 'soup', rais: 'rice', palav: 'pulao', pulav: 'pulao',
  biriyani: 'biryani', biryani: 'biryani',
  satni: 'chutney', catni: 'chutney',
  salad: 'salad', salat: 'salad',
  bitrut: 'beetroot', pitrut: 'beetroot', bitrot: 'beetroot',
  paniir: 'paneer', panir: 'paneer',
  masala: 'masala',
  sabji: 'sabzi', sabaji: 'sabzi', sabzi: 'sabzi',
  // दम is "dum": Hindi's inherent vowel is often typed "u" in this word.
  dam: 'dum',
  // Market English, written in the local script: वेज, பீன்ஸ், கேரட்.
  vej: 'veg', vech: 'veg', pej: 'veg',
  pins: 'beans', bins: 'beans', pinis: 'beans', binis: 'beans',
  kerat: 'carrot', kerad: 'carrot', karat: 'carrot', kerot: 'carrot', karet: 'carrot',
  mashrum: 'mushroom', mashrom: 'mushroom', masrum: 'mushroom',
  kyapsikam: 'capsicum', kepsikam: 'capsicum', kapsikam: 'capsicum',
  pulav: 'pulao', pulau: 'pulao',
  // Ordering words, so "టమాటా ఆర్డర్ చేయి" reaches the router's order rule.
  ardar: 'order', ordar: 'order', audar: 'order', ardr: 'order',
  kart: 'cart', karta: 'cart', baskat: 'basket', basket: 'basket',
  mangva: 'mangwa', mangvao: 'mangwao', mangvado: 'mangwa',
};

/**
 * The shape of a word with the spelling choices taken out: vowel length,
 * aspiration, doubled letters, w/v, z/j, a final "ay" for "ai".
 */
function skeleton(word) {
  return String(word)
    .toLowerCase()
    .replace(/aa/g, 'a').replace(/ee|ii/g, 'i').replace(/oo|uu/g, 'u')
    .replace(/([kgcjtdpbs])h/g, '$1')
    .replace(/w/g, 'v').replace(/z/g, 'j').replace(/q/g, 'k').replace(/f/g, 'p')
    .replace(/ay$/, 'ai').replace(/ey$/, 'e')
    .replace(/(.)\1+/g, '$1');
}

/** Tamil has no voiced letters, so a Tamil spelling may differ only in voicing. */
function devoiced(skel) {
  return skel.replace(/g/g, 'k').replace(/j/g, 'c').replace(/d/g, 't').replace(/b/g, 'p');
}

/*
  The router's vocabulary: every word of every produce alias and every recipe
  name and alias. Built once. A skeleton claimed by two different words maps
  to null — ambiguous — and is never snapped.
*/
const VOCAB = (() => {
  const words = new Set();
  const add = (phrase) => {
    for (const w of String(phrase).toLowerCase().split(/[^a-z]+/)) if (w.length >= 2) words.add(w);
  };
  for (const [key, spec] of Object.entries(PRODUCE)) {
    add(key);
    for (const alias of spec.aliases || []) add(alias);
  }
  for (const recipe of RECIPES_DATA.recipes || RECIPES_DATA) {
    add(recipe.name);
    for (const alias of recipe.aliases || []) add(alias);
  }
  const exact = new Map();
  const loose = new Map();
  const claim = (map, key, word) => {
    if (!map.has(key)) map.set(key, word);
    else if (map.get(key) !== word && skeleton(map.get(key)) !== skeleton(word)) map.set(key, null);
  };
  for (const w of words) {
    claim(exact, skeleton(w), w);
    claim(loose, devoiced(skeleton(w)), w);
  }
  return { words, exact, loose };
})();

/** One transliterated word → the router's spelling of it, if there is exactly one. */
function snapWord(word) {
  if (!word || VOCAB.words.has(word)) return word;
  const skel = skeleton(word);
  if (LOANWORDS[skel]) return LOANWORDS[skel];
  const exact = VOCAB.exact.get(skel);
  if (exact) return exact;
  if (exact === null) return word;
  const loose = VOCAB.loose.get(devoiced(skel));
  return loose || word;
}

/**
 * Romanise a message for the offline router. Latin words are kept exactly;
 * only words written in an Indian script are transliterated and snapped.
 */
function romanizeForRouter(text) {
  const value = String(text || '');
  if (!hasIndicScript(value)) return value;
  return value
    .split(/(\s+)/)
    .map((part) => {
      if (!hasIndicScript(part)) return part;
      return transliterate(part)
        .split(/([^a-z]+)/)
        .map((w) => (/^[a-z]+$/.test(w) ? snapWord(w) : w))
        .join('');
    })
    .join('');
}

module.exports = { romanizeForRouter, transliterate, hasIndicScript, skeleton };
