import { describe, it, expect } from 'vitest';
import { awaitsRiderAccept } from './riderJobs';

const shopOffer = { shopName: 'Anand Vegetables', status: 'Preparing', assignedTo: 'r1', riderAccepted: false };

describe('awaitsRiderAccept', () => {
  it('is true for a shop order offered to the rider and not yet answered', () => {
    expect(awaitsRiderAccept(shopOffer)).toBe(true);
  });

  it('is false once the rider has accepted the shop order', () => {
    expect(awaitsRiderAccept({ ...shopOffer, riderAccepted: true })).toBe(false);
  });

  it('is false for a market job the rider already took (assigned, never riderAccepted)', () => {
    // The shape a market claim leaves behind: assignedTo set, riderAcceptedAt null.
    expect(
      awaitsRiderAccept({ marketName: 'Mehdipatnam Rythu Bazaar', shopName: null, status: 'Preparing', assignedTo: 'r1', riderAccepted: false })
    ).toBe(false);
  });

  it('is false for a direct order with neither shop nor market', () => {
    expect(awaitsRiderAccept({ status: 'Preparing', assignedTo: 'r1', riderAccepted: false })).toBe(false);
  });

  it('is false when nobody is assigned, or the order has moved on', () => {
    expect(awaitsRiderAccept({ ...shopOffer, assignedTo: null })).toBe(false);
    expect(awaitsRiderAccept({ ...shopOffer, status: 'Out for Delivery' })).toBe(false);
    expect(awaitsRiderAccept(null)).toBe(false);
  });
});
