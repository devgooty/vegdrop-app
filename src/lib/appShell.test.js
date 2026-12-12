import { describe, it, expect } from 'vitest';
import { pinnedShell } from './appShell';

describe('pinnedShell', () => {
  it('pins the shopkeeper and delivery APKs', () => {
    expect(pinnedShell('?shell=shopkeeper')).toBe('shopkeeper');
    expect(pinnedShell('?shell=delivery')).toBe('delivery');
  });

  it('leaves the customer APK and the browser unpinned', () => {
    expect(pinnedShell('')).toBeNull();
    expect(pinnedShell('?shell=customer')).toBeNull();
  });

  it('ignores a shell it does not know, so a typed URL cannot reach admin this way', () => {
    expect(pinnedShell('?shell=admin')).toBeNull();
    expect(pinnedShell('?shell=developer')).toBeNull();
  });
});
