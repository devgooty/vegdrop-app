'use strict';

/**
 * The cooking helper's answer language.
 *
 * The model path cannot run under test (`config.isTest` short-circuits it),
 * so this pins the two halves that can: the route accepts exactly the twelve
 * codes, and the instruction the model would receive asks for the language's
 * own script and keeps the recipe book's numbers. The client half — which
 * voice reads a reply — is `src/i18n/voiceLanguages.test.js`.
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { startTestServer, stopTestServer, resetDatabase, api, auth, authenticatedUser } = require('./helpers');
const { ANSWER_LANGUAGE_CODES, languageInstruction } = require('../services/agent/languages');
const { SYSTEM_PROMPT } = require('../services/agent/systemPrompt');

test.before(startTestServer);
test.after(stopTestServer);
test.beforeEach(resetDatabase);

test('chat accepts every answer language', async () => {
  const customer = await authenticatedUser('customer');
  for (const language of ANSWER_LANGUAGE_CODES) {
    const res = await api()
      .post('/api/agent/chat')
      .set(auth(customer.accessToken))
      .send({ messages: [{ role: 'user', content: 'cabbage fry' }], context: { language } });
    assert.equal(res.status, 200, `${language}: ${JSON.stringify(res.body)}`);
  }
});

test('chat refuses a language it has no instruction for', async () => {
  const customer = await authenticatedUser('customer');
  const res = await api()
    .post('/api/agent/chat')
    .set(auth(customer.accessToken))
    .send({ messages: [{ role: 'user', content: 'cabbage fry' }], context: { language: 'fr' } });
  assert.equal(res.status, 400);
});

test('chat without a language still works, for clients older than the field', async () => {
  const customer = await authenticatedUser('customer');
  const res = await api()
    .post('/api/agent/chat')
    .set(auth(customer.accessToken))
    .send({ messages: [{ role: 'user', content: 'cabbage fry' }] });
  assert.equal(res.status, 200, JSON.stringify(res.body));
});

test('English adds no instruction, so the prompt is unchanged for it', () => {
  assert.equal(languageInstruction('en'), null);
  assert.equal(languageInstruction(undefined), null);
  assert.equal(languageInstruction('fr'), null);
});

test('every other language asks for its own script and keeps the numbers', () => {
  for (const code of ANSWER_LANGUAGE_CODES.filter((c) => c !== 'en')) {
    const line = languageInstruction(code);
    assert.match(line, /script/, code);
    assert.match(line, /not romanised/, code);
    assert.match(line, /every gram/, code);
    assert.match(line, /starting choice/, code);
  }
  assert.match(languageInstruction('pa'), /Punjabi.*Gurmukhi/);
  assert.match(languageInstruction('mr'), /Marathi.*Devanagari/);
});

test('the prompt follows any language the customer asks for, and keeps it', () => {
  assert.match(SYSTEM_PROMPT, /any language, not only Indian ones/);
  assert.match(SYSTEM_PROMPT, /switch to it and stay in it for the rest of the chat/);
  assert.match(SYSTEM_PROMPT, /what they ask for in the chat wins/);
});
