'use strict';

/**
 * REVIEW_LOGIN_PHONE / REVIEW_LOGIN_CODE — the one sign-in that sends nothing.
 *
 * App-store reviewers cannot receive a code at an Indian mobile number, and
 * sign-in here is passwordless, so without this a reviewer gets as far as the
 * code box and no further — and Play rejects an app whose login it cannot get
 * past ("App access"). This lets ONE configured number sign in with ONE fixed
 * code that the owner hands to the reviewer privately in Play Console.
 *
 * It is a static credential on a production server, deliberately, and is kept
 * as narrow as that allows — see services/reviewLogin.js for the account-side
 * half. This file is only the parsing, kept apart from config/env.js so the
 * rules can be tested without a process per case (env.js freezes at load).
 *
 * Rules, each a boot-time failure rather than a warning, because a half-set or
 * guessable static code is worse than none:
 *  - both or neither: a phone without a code (or the reverse) is a typo, not a
 *    choice, and silently running without the feature would surface only as a
 *    store rejection days later;
 *  - the phone normalises exactly as `fields.phone` does in
 *    middleware/validate.js, or the configured number and the typed one could
 *    never compare equal;
 *  - the code is exactly `length` digits, and not one of the shapes anyone
 *    would try first (000000, 123456, 121212, 123123 …). A random code is the
 *    whole of its strength: the per-number limiter and the 5-attempt cap bound
 *    guessing, but only against a code that is not on the first page of a list.
 */

/** Same normalisation as `fields.phone` in middleware/validate.js. */
function normalizePhone(raw) {
  let value = String(raw).trim().replace(/[\s()-]/g, '').replace(/^\+/, '');
  if (value.length === 12 && value.startsWith('91')) value = value.slice(2);
  else if (value.length === 11 && value.startsWith('0')) value = value.slice(1);
  return value;
}

/** True for codes a person would guess first. */
function isGuessableCode(code) {
  if (/^(\d)\1+$/.test(code)) return true; // 000000, 777777
  const digits = [...code].map(Number);
  const step = digits[1] - digits[0];
  if (Math.abs(step) === 1 && digits.every((d, i) => i === 0 || d - digits[i - 1] === step)) {
    return true; // 123456, 456789, 987654
  }
  if (/^(\d\d)\1+$/.test(code) || /^(\d\d\d)\1+$/.test(code)) return true; // 121212, 123123
  return false;
}

/**
 * @param {{ phone?: string, code?: string, length: number }} input
 * @returns {{ enabled: boolean, phone: string, code: string, errors: string[] }}
 */
function parseReviewLogin({ phone, code, length }) {
  const rawPhone = String(phone || '').trim();
  const rawCode = String(code || '').trim();
  const off = { enabled: false, phone: '', code: '', errors: [] };

  if (!rawPhone && !rawCode) return off;

  const errors = [];
  if (!rawPhone || !rawCode) {
    errors.push(
      'REVIEW_LOGIN_PHONE and REVIEW_LOGIN_CODE must be set together (the app-store reviewer sign-in). Set both, or neither.'
    );
    return { ...off, errors };
  }

  const normalized = normalizePhone(rawPhone);
  if (!/^[6-9]\d{9}$/.test(normalized)) {
    errors.push('REVIEW_LOGIN_PHONE must be a valid 10-digit Indian mobile number.');
  }
  if (!new RegExp(`^\\d{${length}}$`).test(rawCode)) {
    errors.push(`REVIEW_LOGIN_CODE must be exactly ${length} digits.`);
  } else if (isGuessableCode(rawCode)) {
    errors.push('REVIEW_LOGIN_CODE is too easy to guess (repeated, sequential or patterned digits). Pick a random one.');
  }

  if (errors.length > 0) return { ...off, errors };
  return { enabled: true, phone: normalized, code: rawCode, errors: [] };
}

module.exports = { parseReviewLogin, isGuessableCode, normalizePhone };
