import { describe, it, expect } from 'vitest';
import { planReorder, MAX_PACKS } from './reorder';

const shelf = [
  { id: 'tom', name: 'Tomato', stock: 10 },
  { id: 'onion-shop', name: 'Onion', catalogItem: 'onion', stock: 5 },
  { id: 'okra', name: 'Okra', stock: 0 },
];

describe('planReorder', () => {
  it('puts back lines the shelf sells, at the same quantity', () => {
    const { add, missing } = planReorder([{ id: 'tom', name: 'Tomato', quantity: 3 }], shelf);
    expect(add).toEqual([{ product: shelf[0], quantity: 3 }]);
    expect(missing).toEqual([]);
  });

  it('matches a catalog item to a shop listing of it', () => {
    const { add } = planReorder([{ id: 'onion', name: 'Onion', quantity: 1 }], shelf);
    expect(add[0].product.id).toBe('onion-shop');
  });

  it('reports sold-out and unknown lines instead of guessing by name', () => {
    const { add, missing } = planReorder(
      [
        { id: 'okra', name: 'Okra', quantity: 1 },
        { id: 'other-tomato', name: 'Tomato', quantity: 1 },
      ],
      shelf
    );
    expect(add).toEqual([]);
    expect(missing).toEqual(['Okra', 'Tomato']);
  });

  it('caps a line so a past bulk order cannot fill the basket', () => {
    const { add } = planReorder([{ id: 'tom', name: 'Tomato', quantity: 40 }], shelf);
    expect(add[0].quantity).toBe(MAX_PACKS);
  });
});
