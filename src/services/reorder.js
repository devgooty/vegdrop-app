/**
 * "Order again": which of a past order's lines can go back in the basket from
 * the shelf the shopper is looking at now.
 *
 * Matched on ids only, never on names. A past line names the product row it
 * was bought as; the shelf on screen is the market or shop selected today. The
 * same row (same market or shop) matches on its id, and a catalog item matches
 * a shop listing of it through `catalogItem`. Anything else is reported as
 * missing rather than guessed: "Tomato" at one seller and "Tomato" at another
 * are not the same thing to the server, and a near miss puts something in the
 * basket the shopper did not choose (the same rule services/sourcing.js keeps).
 *
 * Quantities are capped at MAX_PACKS a line, the same ceiling spoken adds have,
 * so a past bulk order cannot silently fill a basket.
 */
export const MAX_PACKS = 10;

const idOf = (p) => String(p?.originalId ?? p?.id ?? '');

export function planReorder(orderItems = [], shelf = []) {
  const add = [];
  const missing = [];

  for (const item of orderItems) {
    const wanted = String(item?.id ?? '');
    const product =
      shelf.find((p) => idOf(p) === wanted && !p.units) ||
      shelf.find((p) => idOf(p) === wanted) ||
      shelf.find((p) => p.catalogItem && String(p.catalogItem) === wanted);

    if (!wanted || !product || product.stock === 0) {
      missing.push(item?.name || '');
      continue;
    }
    const quantity = Math.max(1, Math.min(MAX_PACKS, Number(item.quantity) || 1));
    const already = add.find((a) => a.product === product);
    if (already) already.quantity = Math.min(MAX_PACKS, already.quantity + quantity);
    else add.push({ product, quantity });
  }

  return { add, missing: missing.filter(Boolean) };
}
