import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { ChevronRight, ChevronLeft, Minus, Plus } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { productName, productWeight } from '../i18n/catalog';
import { unitsOf } from '../services/packs';

/**
 * The home hero: a peeking carousel of collection photographs AND two
 * store-list cards, all cut from the market's own sheet, whose colour is
 * handed up to tint the header above them.
 *
 * The photo slides are the original banners — a headline, one honest line,
 * Shop Now. The store slides are the ₹1-store shape (badge, four rows, See
 * all) without the ₹1 price, because checkout does not run that deal.
 *
 * The track auto-advances. It pauses while a finger or mouse is on it, and
 * while the tab is hidden, so it cannot steal a tap or burn frames in the
 * background. `prefers-reduced-motion` turns the timer off entirely.
 */

const ROW_COUNT = 4;
const AUTO_MS = 5000;
/** Share of a card that must be inside the track for it to count as the centred one. */
const ACTIVE_RATIO = 0.55;

function heroPhoto(id) {
  return `https://images.unsplash.com/photo-${id}?w=700&h=500&fit=crop&auto=format&q=70`;
}

const COLLECTIONS = [
  {
    key: 'leafy',
    title: 'hero.leafyTitle',
    subtitle: 'hero.leafySub',
    categoryId: 1,
    photo: heroPhoto('1540420773420-3366772f4999'),
    header: 'rgba(209, 242, 222, 0.88)',
    wash: '#D1F2DE',
    bg: '#0E6B3F',
    glow: '#2FA56A',
    pick: (list) => list.filter((p) => p.categoryId === 1),
  },
  {
    key: 'savings',
    title: 'hero.savingsTitle',
    subtitle: 'hero.savingsSub',
    categoryId: 2,
    photo: heroPhoto('1624668430039-0175a0fbf006'),
    header: 'rgba(255, 221, 216, 0.88)',
    wash: '#FFDDD8',
    bg: '#C7362B',
    glow: '#F27A5E',
    pick: (list) => list.filter((p) => p.oldPrice > p.price),
  },
  {
    key: 'organic',
    title: 'hero.organicPicksTitle',
    subtitle: 'hero.organicPicksSub',
    categoryId: 3,
    photo: heroPhoto('1619566636858-adf3ef46400b'),
    header: 'rgba(255, 234, 196, 0.88)',
    wash: '#FFEAC4',
    bg: '#C06A0A',
    glow: '#F2B441',
    pick: (list) => list.filter((p) => p.isOrganic),
  },
  {
    key: 'budget',
    title: 'hero.budgetTitle',
    subtitle: 'hero.budgetSub',
    categoryId: 2,
    photo: heroPhoto('1678954157605-38cc2f12c780'),
    header: 'rgba(210, 234, 252, 0.88)',
    wash: '#D2EAFC',
    bg: '#0B5E8E',
    glow: '#3AA3DB',
    pick: (list) => list.filter((p) => p.price <= 50),
  },
  {
    key: 'veggies',
    title: 'hero.veggiesTitle',
    subtitle: 'hero.veggiesSub',
    categoryId: 2,
    photo: heroPhoto('1566385101042-1a0aa0c1268c'),
    header: 'rgba(214, 240, 236, 0.88)',
    wash: '#D6F0EC',
    bg: '#0F766E',
    glow: '#3CB8A8',
    pick: (list) => list.filter((p) => p.categoryId === 2),
  },
  {
    key: 'exotic',
    title: 'hero.exoticPicksTitle',
    subtitle: 'hero.exoticPicksSub',
    categoryId: 4,
    photo: heroPhoto('1608686207856-001b95cf60ca'),
    header: 'rgba(233, 222, 252, 0.88)',
    wash: '#E9DEFC',
    bg: '#5B2BB5',
    glow: '#9A6BEA',
    pick: (list) => list.filter((p) => p.categoryId === 4),
  },
];

const STORES = [
  {
    key: 'deal-budget',
    title: 'deal.budgetTitle',
    subtitle: 'hero.budgetSub',
    badge: 'deal.budgetBadge',
    pick: (list) => [...list.filter((p) => p.price <= 50)].sort((a, b) => a.price - b.price),
    header: 'rgba(226, 218, 252, 0.88)',
    theme: {
      wash: '#E2DAFC',
      top: 'linear-gradient(135deg, #6D3FD6 0%, #4A22A8 100%)',
      body: '#FFFFFF',
      footer: '#EFE9FE',
      badge: '#FFD84D',
      badgeInk: '#3E1B8F',
      badgeRing: '#FFFFFF',
      ink: '#FFFFFF',
      sub: 'rgba(255, 255, 255, 0.82)',
      accent: '#4A22A8',
      selectBorder: '#C9B8F5',
      selectFill: '#F3EEFF',
      selectInk: '#4A22A8',
      coin: 'rgba(255, 255, 255, 0.16)',
      dot: '#5B2BB5',
    },
  },
  {
    key: 'deal-savings',
    title: 'deal.savingsTitle',
    subtitle: 'hero.savingsSub',
    badge: 'deal.savingsBadge',
    pick: (list) =>
      [...list.filter((p) => Number(p.oldPrice) > Number(p.price))].sort(
        (a, b) => discountPercent(b) - discountPercent(a)
      ),
    header: 'rgba(255, 221, 216, 0.88)',
    theme: {
      wash: '#FFDDD8',
      top: 'linear-gradient(135deg, #E2483A 0%, #B0271E 100%)',
      body: '#FFFFFF',
      footer: '#FFECE9',
      badge: '#FFFFFF',
      badgeInk: '#B0271E',
      badgeRing: '#FFD3CC',
      ink: '#FFFFFF',
      sub: 'rgba(255, 255, 255, 0.85)',
      accent: '#B0271E',
      selectBorder: '#F6B8AE',
      selectFill: '#FFF1EE',
      selectInk: '#B0271E',
      coin: 'rgba(255, 255, 255, 0.18)',
      dot: '#C7362B',
    },
  },
];

/** The tint the header falls back to before any card has claimed the screen. */
export const DEFAULT_HERO_ACCENT = {
  header: 'rgba(250, 247, 242, 0.72)',
  wash: '#FAF7F2',
};

/**
 * One short buzz when the carousel settles on a different card.
 *
 * `navigator.vibrate` is Android-only — Safari has never implemented the
 * Vibration API on iOS, in-app or otherwise — so this is a no-op there rather
 * than a broken feature; nothing here needs to detect that, an absent method
 * just fails the `typeof` check silently. 15ms rather than a longer buzz: this
 * fires on every card change, and anything longer starts to feel like the UI
 * is complaining rather than confirming a swipe landed.
 */
function vibrateOnce() {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(15);
  }
}

function inStock(product) {
  return product?.isActive !== false && Number(product?.stock ?? 0) > 0;
}

function discountPercent(product) {
  const old = Number(product?.oldPrice);
  const now = Number(product?.price);
  if (!Number.isFinite(old) || !Number.isFinite(now) || old <= now || now <= 0) return 0;
  return Math.round(((old - now) / old) * 100);
}

function lineKey(item) {
  const units = unitsOf(item);
  const catalog = String(item.catalogItem || item.originalId || item.id);
  return units > 1 ? `${catalog}::x${units}` : catalog;
}

function qtyInCart(cartItems, product) {
  const key = lineKey(product);
  return cartItems.find((line) => lineKey(line) === key)?.quantity ?? 0;
}

function majorityCategory(items, categories) {
  const counts = new Map();
  for (const item of items) {
    counts.set(item.categoryId, (counts.get(item.categoryId) || 0) + 1);
  }
  let bestId = items[0]?.categoryId;
  let best = 0;
  for (const [id, count] of counts) {
    if (count > best) {
      best = count;
      bestId = id;
    }
  }
  return categories.find((c) => c.id === bestId) || categories[0];
}

function cardTitle(card) {
  return card.kind === 'store' ? card.store.title : card.title;
}

function cardAccent(card) {
  if (!card) return DEFAULT_HERO_ACCENT;
  if (card.kind === 'store') {
    return { header: card.store.header, wash: card.store.theme.wash };
  }
  return { header: card.header, wash: card.wash };
}

function cardDot(card) {
  return card.kind === 'store' ? card.store.theme.dot : card.bg;
}

function CoinDecor({ color }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <span className="absolute top-2 right-16 h-5 w-5 rounded-full" style={{ background: color }} />
      <span className="absolute top-7 right-8 h-3.5 w-3.5 rounded-full" style={{ background: color }} />
      <span className="absolute -top-1 right-28 h-2.5 w-2.5 rounded-full" style={{ background: color }} />
    </div>
  );
}

function DealRow({ product, qty, theme, onAdd, onAdjust, onOpen, t, language }) {
  const name = productName(product, language);
  const weight = productWeight(product.weight, language);
  const soldOut = !inStock(product);
  const hasOld = Number(product.oldPrice) > Number(product.price);

  return (
    <div className="flex items-center gap-2.5 px-3 py-2">
      <button
        type="button"
        onClick={() => onOpen(product)}
        className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-white border border-black/5 cursor-pointer"
        aria-label={name}
      >
        <img
          src={product.image}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover"
          onError={(e) => {
            e.target.src = 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=300';
          }}
        />
      </button>

      <button
        type="button"
        onClick={() => onOpen(product)}
        className="min-w-0 flex-1 text-left cursor-pointer"
      >
        <p className="text-[13.5px] font-bold text-[#2D2A26] leading-tight truncate">{name}</p>
        {weight ? (
          <p className="text-[11.5px] font-semibold text-[#8A7E6B] mt-0.5">{weight}</p>
        ) : null}
      </button>

      {soldOut ? (
        <span className="shrink-0 text-[11.5px] font-bold text-slate-400 px-2">
          {t('product.soldOut')}
        </span>
      ) : qty > 0 ? (
        <div className="shrink-0 flex items-center rounded-lg border border-black/5 bg-white">
          <button
            type="button"
            onClick={(e) => onAdjust(product, -1, e)}
            className="p-1.5 cursor-pointer active:scale-90"
            title={t('product.decreaseQty')}
            aria-label={t('product.decreaseQty')}
          >
            <Minus className="w-3 h-3 stroke-[3]" style={{ color: theme.selectInk }} />
          </button>
          <span className="text-[12.5px] font-black min-w-4 text-center" style={{ color: theme.selectInk }}>
            {qty}
          </span>
          <button
            type="button"
            onClick={(e) => onAdjust(product, 1, e)}
            className="p-1.5 cursor-pointer active:scale-90"
            title={t('product.increaseQty')}
            aria-label={t('product.increaseQty')}
          >
            <Plus className="w-3 h-3 stroke-[3]" style={{ color: theme.selectInk }} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={(e) => onAdd(product, e)}
          aria-label={t('discovery.addNamed', { name })}
          className="shrink-0 text-[12.5px] font-extrabold px-2.5 py-1 rounded-lg cursor-pointer active:scale-95"
          style={{
            color: theme.selectInk,
            background: theme.selectFill,
            boxShadow: `inset 0 0 0 1px ${theme.selectBorder}`,
          }}
        >
          {t('deal.select')}
        </button>
      )}

      <div className="shrink-0 w-10 text-right leading-tight">
        {hasOld ? (
          <p className="text-[10.5px] font-semibold text-[#9A8F7C] line-through">₹{product.oldPrice}</p>
        ) : null}
        <p className="text-[14.5px] font-black text-[#2D2A26]">₹{product.price}</p>
      </div>
    </div>
  );
}

function NavArrows({ idx, count, prevLabel, nextLabel, onPrev, onNext }) {
  return (
    <>
      {idx > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPrev();
          }}
          aria-label={prevLabel}
          className="absolute left-2 top-1/2 -translate-y-1/2 z-10 bg-white/85 hover:bg-white text-[#1B4D3E] border border-black/5 rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-sm"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      )}
      {idx < count - 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onNext();
          }}
          aria-label={nextLabel}
          className="absolute right-2 top-1/2 -translate-y-1/2 z-10 bg-white/85 hover:bg-white text-[#1B4D3E] border border-black/5 rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-sm"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </>
  );
}

export default function HomeHeroBanner({
  products = [],
  categories = [],
  cartItems = [],
  onAddToCart,
  onUpdateQuantity,
  onSelectProduct,
  onExplore,
  onAccentChange,
}) {
  const { t, language } = useLanguage();
  const trackRef = useRef(null);
  const pausedRef = useRef(false);
  const resumeTimer = useRef(0);
  const activeRef = useRef(0);
  /**
   * The card index last buzzed for — a ref rather than `active` state, because
   * a hard flick can report the same card twice (the instant jump, then the
   * browser's snap correction) before React has committed the first update,
   * and comparing against state saw the stale value both times and buzzed
   * twice for one card change.
   */
  const lastVibratedRef = useRef(0);
  const [active, setActive] = useState(0);

  const cards = useMemo(() => {
    const sellable = products.filter(inStock);
    const photos = COLLECTIONS.filter((c) => c.pick(sellable).length > 0).map((c) => ({
      kind: 'photo',
      ...c,
    }));
    const stores = STORES.map((store) => ({
      kind: 'store',
      key: store.key,
      store,
      items: store.pick(sellable),
    })).filter((c) => c.items.length >= 2);
    return [...stores, ...photos];
  }, [products]);

  useEffect(() => {
    setActive((i) => (i >= cards.length ? Math.max(0, cards.length - 1) : i));
  }, [cards.length]);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    onAccentChange?.(cardAccent(cards[active]));
  }, [active, cards, onAccentChange]);

  useEffect(() => () => onAccentChange?.(DEFAULT_HERO_ACCENT), [onAccentChange]);

  /**
   * Which card is centred, reported by the browser rather than measured here.
   *
   * This used to be a scroll handler that, on every animation frame of a
   * slide, read `offsetLeft`/`offsetWidth` of every card to find the one
   * nearest the middle. Each read forces a layout of the whole document, so a
   * single auto-advance -- every 5 s, on a screen nobody is touching -- cost a
   * full-page layout per frame for the length of the smooth scroll. Profiled
   * at 6x CPU throttle it was the single largest cost of the idle home screen,
   * and the lag reported on low-end phones. An IntersectionObserver computes
   * the same answer off the main thread's critical path and calls back only
   * when a card crosses the line, so the scroll itself costs nothing here.
   *
   * A card counts as centred once ACTIVE_RATIO of it is inside the track. Cards
   * are 94% of the track's width, so at most one can pass that at a time, and
   * the switch lands just past the midpoint of a swipe -- where the eye and
   * the finger already agree the card has changed.
   */
  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.intersectionRatio < ACTIVE_RATIO) continue;
          const nearest = Array.prototype.indexOf.call(track.children, entry.target);
          if (nearest < 0) continue;
          // One buzz per card change, and only for a change the shopper made.
          // The auto-advance moves the same track, so the phone used to buzz
          // every 5 s with nobody touching it. `pausedRef` is set by every
          // touch, hover and page scroll, and is false exactly when the
          // auto-advance is what is moving the track. The ref, not `active`,
          // is compared because a hard flick can report the same card twice
          // before React commits the first update.
          if (nearest !== lastVibratedRef.current) {
            if (pausedRef.current) vibrateOnce();
            lastVibratedRef.current = nearest;
          }
          setActive(nearest);
        }
      },
      { root: track, threshold: [ACTIVE_RATIO] }
    );
    Array.from(track.children).forEach((child) => io.observe(child));
    return () => io.disconnect();
  }, [cards]);

  const scrollToCard = useCallback((index) => {
    const track = trackRef.current;
    const clamped = Math.max(0, Math.min(index, (track?.children.length ?? 1) - 1));
    const child = track?.children[clamped];
    if (!track || !child) return;
    track.scrollTo({
      left: child.offsetLeft - (track.clientWidth - child.offsetWidth) / 2,
      behavior: 'smooth',
    });
  }, []);

  useEffect(() => {
    if (cards.length < 2) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce.matches) return undefined;

    const id = window.setInterval(() => {
      if (pausedRef.current || document.hidden) return;
      const len = cards.length;
      if (len < 2) return;
      scrollToCard((activeRef.current + 1) % len);
    }, AUTO_MS);

    return () => window.clearInterval(id);
  }, [cards.length, scrollToCard]);

  useEffect(
    () => () => {
      window.clearTimeout(resumeTimer.current);
    },
    []
  );

  const pauseAuto = () => {
    pausedRef.current = true;
    window.clearTimeout(resumeTimer.current);
  };

  const resumeAutoSoon = () => {
    window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => {
      pausedRef.current = false;
    }, AUTO_MS);
  };

  /**
   * The carousel does not advance itself while the page is being scrolled.
   *
   * Advancing is not cheap, and not because of anything in this component:
   * `scrollToCard` reads `offsetLeft`/`offsetWidth` to centre the next card,
   * and the centred card used to be found by reading geometry again on every
   * scroll frame (it is now an IntersectionObserver, which reads nothing). Measured on
   * the customer home screen at ~45ms each — reading `scrollLeft` on its own
   * costs the same, so this is the price of laying the page out, not of the
   * loop, and caching the card offsets would save nothing.
   *
   * Ninety milliseconds is invisible on a still screen and is a dropped frame
   * against a moving one, which is exactly how it was reported: the app
   * feeling like it lurched while scrolling up to the top. The banner sits at
   * the top of the page, so scrolling there is precisely when the two collide.
   *
   * Pausing costs nothing: by the time the shopper is scrolling, the thing
   * being advanced is either leaving the screen or already gone. This reuses
   * the same pause the touch handlers use, so a page scroll and a swipe put
   * the carousel in the same state, and it restarts on the same timer.
   *
   * Listening rather than throttling deliberately — the handler only writes a
   * ref and resets a timeout, so it does no layout work of its own and there is
   * nothing here worth rAF-batching.
   */
  useEffect(() => {
    const onPageScroll = () => {
      pauseAuto();
      resumeAutoSoon();
    };
    window.addEventListener('scroll', onPageScroll, { passive: true });
    return () => window.removeEventListener('scroll', onPageScroll);
    // pauseAuto/resumeAutoSoon only touch refs, so the first render's closures
    // stay correct for the life of the component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAdd = (product, event) => {
    onAddToCart?.(product, event);
  };

  const handleAdjust = (product, delta, event) => {
    if (delta > 0) {
      onAddToCart?.(product, event);
      return;
    }
    const line = cartItems.find((item) => lineKey(item) === lineKey(product));
    if (line) onUpdateQuantity?.(line.id, delta);
  };

  if (cards.length === 0) return null;

  const activeWash = cardAccent(cards[active]).wash;

  return (
    <section
      className="relative pt-2 pb-1"
      onMouseEnter={pauseAuto}
      onMouseLeave={() => {
        pausedRef.current = false;
      }}
      onTouchStart={pauseAuto}
      onTouchEnd={resumeAutoSoon}
    >
      {/*
        A colour fade behind the carousel, kept in step with the header's own
        `--vd-hero-accent` transition above it — both move on the same 700ms
        ease-out, because a browser will not interpolate one `background-image`
        gradient into another; it snaps at the very first frame. That was the
        actual bug: the header takes 700ms to fade to a new card's tint, this
        layer used to jump the instant the card changed, and for as long as the
        header lagged, two mismatched hues sat flush against each other at the
        seam between them — a visible line that grew and healed on every card
        change, including the automatic ones nobody had touched.

        `background-color` animates natively, so the fix moves the colour onto
        that (matching the header's own mechanism) and gets the vertical fade
        from a static mask instead of a gradient that has to change colour —
        a mask's shape never needs to transition, only the fill underneath it.
      */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 bottom-0 -z-10 transition-colors duration-700 ease-out"
        style={{
          backgroundColor: activeWash,
          WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 55%, transparent 100%)',
          maskImage: 'linear-gradient(to bottom, black 0%, black 55%, transparent 100%)',
        }}
      />

      {/*
        snap-mandatory alone only guarantees the track SETTLES on a card —
        it says nothing about how many it may pass through to get there. A
        fast flick has enough momentum to sail two or three cards past the
        next one before the browser decelerates enough to lock on, which is
        the "scrolls too much" a single swipe was producing. `snap-always`
        (scroll-snap-stop) on each card below is what turns "nearest card
        once it stops" into "the very next card, always" — supported in
        every evergreen browser, iOS Safari included since 15.
      */}
      <div
        ref={trackRef}
        className="vd-hero-track flex gap-3 overflow-x-auto snap-x snap-mandatory px-4 pb-2 items-stretch"
      >
        {cards.map((card, idx) => {
          const prevLabel = t('hero.goToCollection', { name: t(cardTitle(cards[idx - 1] || card)) });
          const nextLabel = t('hero.goToCollection', { name: t(cardTitle(cards[idx + 1] || card)) });

          if (card.kind === 'store') {
            const { store, items } = card;
            const { theme } = store;
            const rows = items.slice(0, ROW_COUNT);
            const category = majorityCategory(items, categories);
            return (
              <article
                key={card.key}
                className="group relative snap-center snap-always shrink-0 w-[94%] min-h-80 flex flex-col rounded-3xl overflow-hidden border border-black/[0.06] shadow-md"
                style={{ backgroundColor: theme.body }}
              >
                <header className="relative px-3 pt-3.5 pb-3" style={{ backgroundImage: theme.top }}>
                  <CoinDecor color={theme.coin} />
                  <div className="relative flex items-center gap-2.5">
                    <div
                      className="h-11 min-w-11 px-1.5 shrink-0 rounded-xl flex items-center justify-center shadow-sm"
                      style={{
                        backgroundColor: theme.badge,
                        boxShadow: `inset 0 0 0 1.5px ${theme.badgeRing}`,
                      }}
                    >
                      <span
                        className="text-[14.5px] font-black tracking-tight leading-none"
                        style={{ color: theme.badgeInk }}
                      >
                        {t(store.badge)}
                      </span>
                    </div>
                    <h2 className="text-[23.5px] font-black tracking-tight leading-none" style={{ color: theme.ink }}>
                      {t(store.title)}
                    </h2>
                    <p
                      className="ml-auto max-w-[42%] text-right text-[11.5px] font-bold leading-snug"
                      style={{ color: theme.sub }}
                    >
                      {t(store.subtitle)}
                    </p>
                  </div>
                </header>

                <div className="flex-1 divide-y divide-black/[0.05]">
                  {rows.map((product) => (
                    <DealRow
                      key={product.id}
                      product={product}
                      qty={qtyInCart(cartItems, product)}
                      theme={theme}
                      onAdd={handleAdd}
                      onAdjust={handleAdjust}
                      onOpen={(item) => onSelectProduct?.(item)}
                      t={t}
                      language={language}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onExplore?.(category)}
                  className="w-full py-2.5 text-[14.5px] font-extrabold cursor-pointer active:opacity-80"
                  style={{ backgroundColor: theme.footer, color: theme.accent }}
                >
                  {t('hero.seeAll')}
                  <span className="tracking-tighter"> &gt;&gt;</span>
                </button>

                <NavArrows
                  idx={idx}
                  count={cards.length}
                  prevLabel={prevLabel}
                  nextLabel={nextLabel}
                  onPrev={() => scrollToCard(idx - 1)}
                  onNext={() => scrollToCard(idx + 1)}
                />
              </article>
            );
          }

          const category = categories.find((c) => c.id === card.categoryId);
          return (
            <article
              key={card.key}
              className="group relative snap-center snap-always shrink-0 w-[94%] min-h-80 self-stretch rounded-3xl overflow-hidden border border-black/[0.06] shadow-md"
              style={{ backgroundColor: card.bg }}
            >
              <img
                src={card.photo}
                alt=""
                aria-hidden="true"
                loading="lazy"
                fetchPriority={idx === 0 ? 'high' : 'low'}
                className="absolute right-0 top-0 h-full w-[64%] object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  backgroundImage: `radial-gradient(circle at 0% 0%, ${card.glow}66 0%, transparent 45%), linear-gradient(to right, ${card.bg} 0%, ${card.bg} 46%, ${card.bg}00 78%)`,
                }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-10 -left-10 h-36 w-36 rounded-full border-[14px] opacity-20"
                style={{ borderColor: card.glow }}
              />

              <div className="absolute inset-0 flex flex-col justify-center gap-3 p-5 w-[62%]">
                <div className="space-y-1.5">
                  <h2 className="font-vintage text-[25px] font-black leading-[1.08] tracking-tight text-white drop-shadow-sm">
                    {t(card.title)}
                  </h2>
                  <p className="text-[13.5px] font-bold leading-snug text-white/85">{t(card.subtitle)}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onExplore?.(category)}
                  className="self-start flex items-center gap-1 px-5 py-2.5 rounded-full text-sm font-extrabold bg-white shadow-md cursor-pointer active:scale-95 transition-transform"
                  style={{ color: card.bg }}
                >
                  <span>{t('hero.shopNow')}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <NavArrows
                idx={idx}
                count={cards.length}
                prevLabel={prevLabel}
                nextLabel={nextLabel}
                onPrev={() => scrollToCard(idx - 1)}
                onNext={() => scrollToCard(idx + 1)}
              />
            </article>
          );
        })}
      </div>

      <div className="flex justify-center gap-1.5 pt-1">
        {cards.map((card, idx) => (
          <button
            key={card.key}
            onClick={() => scrollToCard(idx)}
            aria-label={t('hero.goToCollection', { name: t(cardTitle(card)) })}
            aria-current={active === idx}
            className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
              active === idx ? 'w-5' : 'w-1.5 bg-black/15'
            }`}
            style={active === idx ? { backgroundColor: cardDot(card) } : undefined}
          />
        ))}
      </div>
    </section>
  );
}
