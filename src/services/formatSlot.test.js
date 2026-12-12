import { describe, it, expect } from 'vitest';
import { formatSlot } from './orders';

describe('formatSlot', () => {
  // 06:00 IST on 12 Dec = 00:30 UTC. Whatever zone the test machine is in,
  // the label must be the market's.
  const now = new Date('2026-12-12T00:30:00Z');

  it('shows market time whatever the phone zone is', () => {
    const label = formatSlot(
      { start: '2026-12-13T01:30:00.000Z', end: '2026-12-13T03:30:00.000Z' },
      { now, locale: 'en-IN' }
    );
    expect(label).toMatch(/^Tomorrow, 7:00\s?am–9:00\s?am$/i);
  });

  it('decides today by the market day, not UTC', () => {
    // 19:00 IST on 12 Dec is 13:30 UTC; "now" is 00:30 UTC the same IST day.
    const label = formatSlot(
      { start: '2026-12-12T13:30:00.000Z', end: '2026-12-12T15:30:00.000Z' },
      { now, locale: 'en-IN' }
    );
    expect(label.startsWith('Today')).toBe(true);
  });

  it('is empty for an as-soon-as-possible order', () => {
    expect(formatSlot(null)).toBe('');
  });
});
