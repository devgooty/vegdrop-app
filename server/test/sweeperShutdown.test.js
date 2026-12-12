'use strict';

/**
 * Shutdown must wait for a tick that is already running.
 *
 * index.js used to clear the interval and then close the database, which left a
 * tick in flight to fail against a closed client: every deploy logged
 * "[sweeper] tick failed: Operation interrupted because client was closed" from
 * the outgoing container. stop() now hands back that tick, and shutdown awaits
 * it before disconnecting.
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { startTestServer, stopTestServer, resetDatabase } = require('./helpers');
const config = require('../config/env');
const sweeper = require('../services/sweeper');

test.before(startTestServer);
test.after(stopTestServer);
test.beforeEach(resetDatabase);

test('stop() resolves immediately when the sweeper never started', async () => {
  await sweeper.stop();
});

test('stop() resolves only after the tick already in flight has finished', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  sweeper.start();
  t.mock.timers.tick(config.marketplace.sweeperIntervalSeconds * 1000);

  const idle = sweeper.stop();
  assert.ok(idle instanceof Promise, 'stop() must hand back something shutdown can await');
  await idle;

  // A tick still running would make this one return null through the overlap
  // guard. Getting a result proves the earlier tick finished before stop()
  // resolved, which is what lets shutdown disconnect safely afterwards.
  const result = await sweeper.tick();
  assert.notEqual(result, null);
});
