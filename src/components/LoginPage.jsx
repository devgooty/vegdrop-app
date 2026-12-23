import React, { useState, useRef, useLayoutEffect, useEffect } from 'react';
import { ArrowRight, ArrowLeft, Loader2, Check, Info } from 'lucide-react';
import {
  lookupIdentifier,
  startIdentifierAuth,
  verifyPhoneAuth,
  startRegistration,
  verifyRegistration,
  startVendorRegistration,
  verifyVendorRegistration,
  startRiderRegistration,
  verifyRiderRegistration,
  describeIdentifierProblem,
  describePhoneProblem,
} from '../services/auth';
import { ApiRequestError, NetworkError } from '../services/apiClient';
import { claimBrandFlight, ARRIVAL_MS } from '../lib/brandFlight';
import { marketVegetables } from '../data/mockData';
import { useLanguage } from '../i18n/LanguageContext';
import { LANGUAGES } from '../i18n/translations';

import ReverseOtpPanel from './ReverseOtpPanel';
import OTPBoxGroup from './OTPBoxGroup';

/**
 * Sign in and sign up — passwordless.
 *
 * FLOW
 *
 * One box first: a mobile number. The server is asked whether it has an
 * account, and the flow forks:
 *
 *   existing → reverse OTP (send us a code from that number)
 *   new      → a name, then the same reverse OTP to prove the same number
 *
 * No email address is collected anywhere here. An account is created without
 * one; anyone who wants stall notices adds it from their profile later.
 *
 * CODE FIRST, REVERSE OTP AS THE FALLBACK. Both forks above ask the server to
 * text a code and show a six-box entry. The server answers with no challenge
 * when it cannot or will not send (no transport, a failed send, or a deployment
 * that is still reverse-OTP-only), and that same screen then shows reverse OTP —
 * the path that still works when nothing can be delivered. A user who was sent a
 * code and never got it can switch to reverse OTP from the code screen, when the
 * server says it is available (`reverseAvailable`). The lookup call reveals whether an identifier is
 * registered, which the rest of this flow is careful never to disclose — a
 * deliberate trade for this UX, priced by the tightest rate limit on the
 * server, so never call it while the user is typing.
 *
 * DESIGN
 *
 * Quick-commerce grocery — the register Blinkit, Zepto and Instamart set, which
 * is what this app's customers already recognise as "the app that brings me
 * food": a saturated green hero carrying the delivery promise and real produce,
 * with a white sheet lifted over it holding the form. Tokens live in index.css
 * under `.si-scope`.
 *
 * The screen is meant to read as stocked, not airy — an empty login for a
 * grocery shop looks shut. Density comes from produce and proof, never from
 * decorating the form, which stays plain and high-contrast because it is the
 * part someone has to read at six in the morning.
 *
 * `onLogin` receives the user object the server returns. This component never
 * determines a role and never validates a code — both are server decisions.
 */
/** Matches OTP_RESEND_COOLDOWN_SECONDS on the server; the server is what enforces it. */
const RESEND_SECONDS = 30;

const STEP = {
  IDENTIFIER: 'identifier',
  LOGIN_CODE: 'login-code',
  REGISTER: 'register',
  REGISTER_CODES: 'register-codes',
};

/**
 * The page's own heading, above the card. It tracks the flow rather than
 * staying fixed — "Login" sitting over a card that reads "Create account"
 * contradicts itself.
 */
const PAGE_TITLE_KEY = {
  [STEP.IDENTIFIER]: 'login.pageLogin',
  [STEP.LOGIN_CODE]: 'login.pageLogin',
  [STEP.REGISTER]: 'login.pageSignUp',
  [STEP.REGISTER_CODES]: 'login.pageSignUp',
};

/**
 * Subtitles are kept to a single line at phone width on purpose. Each one that
 * wraps costs 18px, and the whole screen has to clear the viewport without
 * scrolling — the field's own label already says what to type.
 */
const COPY_KEYS = {
  [STEP.IDENTIFIER]: { title: 'login.signIn', sub: 'login.signInSub' },
  [STEP.LOGIN_CODE]: { title: 'login.enterCode', sub: 'login.enterCodeSub' },
  [STEP.REGISTER]: { title: 'login.createAccount', sub: 'login.createAccountSub' },
  [STEP.REGISTER_CODES]: { title: 'login.checkMessages', sub: 'login.checkMessagesSub' },
};

/**
 * Delivery keeps its own static hero — a rider is a visually distinct
 * persona (helmet, scooter) rather than a variation on produce photography,
 * so it has no shared original to drift out of sync with. Served from
 * `public/`, so it's a same-origin file rather than a remote fetch: this is
 * the first paint of the first screen.
 *
 * Shopkeeper keeps its own static hero for the same reason — a stallholder
 * behind a counter is a distinct persona too, not a variation on the same
 * produce photography the customer marquee below is built from.
 */
const DELIVERY_HERO_SRC = '/delivery-hero.webp';
const DELIVERY_HERO_DIMENSIONS = { width: 1024, height: 1024 };
const SHOPKEEPER_HERO_SRC = '/shopkeeper-hero.jpg';
const SHOPKEEPER_HERO_DIMENSIONS = { width: 980, height: 784 };

/**
 * The customer-only hero: two rows of real vegetable photos scrolling
 * in opposite directions around the wordmark, each in its own square box —
 * replaced a plain emoji version. Earlier attempts (the four
 * `initialCategories` cover photos, then narrower vegetable lists) got
 * reverted for either reading as blurry abstract crops or not covering
 * enough of the aisle.
 *
 * `marketVegetables` is shared with `data/mockData.js`, where the same items
 * back their own tappable category tiles on the home screen — a visitor sees
 * the same produce before and after signing in. Split down the middle so
 * both rows carry roughly equal weight regardless of how many items
 * `marketVegetables` grows to.
 *
 * Each row is rendered twice back to back (see the header markup below) so a
 * `translateX(-50%)` loop has no visible seam — the CSS only has to animate
 * exactly one set-width's worth of motion.
 */
const VEG_ROW_A = marketVegetables.slice(0, Math.ceil(marketVegetables.length / 2));
const VEG_ROW_B = marketVegetables.slice(Math.ceil(marketVegetables.length / 2));

/**
 * How each app signs a NEW account up.
 *
 * Every role registers through the same reverse-OTP flow — this app has no
 * passwords, so there is no extra step to insert for a privileged one. The only
 * thing that varies is which endpoint is called, and that is what selects the
 * role, on the server, in routes/auth.js. Nothing here chooses it: this table
 * picks a function and some wording, and a tampered client can only ever reach
 * an endpoint that hardcodes its own role.
 *
 * A table rather than the chain of `isVendor ? … : …` ternaries this replaces —
 * that shape needed a new branch in four places for every role added, which is
 * how the delivery app ended up with no sign-up at all.
 */
const SIGN_UP = {
  customer: {
    start: startRegistration,
    verify: verifyRegistration,
    // The OTP purpose the reverse phone leg must be raised under. It has to
    // match the role's own registration purpose exactly or the server refuses
    // to spend the token — which is the mechanism stopping a code raised for a
    // customer sign-up from minting a shopkeeper.
    reversePurpose: 'registration',
  },
  shopkeeper: {
    start: startVendorRegistration,
    reversePurpose: 'vendor_registration',
    // Also returns `nextStep: 'kyc'`, but the shopkeeper app already checks KYC
    // status on mount for every sign-in, not just a fresh signup, so there is
    // nothing extra to thread through here.
    verify: async (payload) => (await verifyVendorRegistration(payload)).user,
    headingKey: 'login.shopkeeperHeading',
    titleKey: 'login.shopkeeperTitle',
    subKey: 'login.shopkeeperSub',
    codesSubKey: 'login.shopkeeperCodesSub',
  },
  delivery: {
    start: startRiderRegistration,
    verify: verifyRiderRegistration,
    reversePurpose: 'delivery_registration',
    headingKey: 'login.deliveryHeading',
    titleKey: 'login.deliveryTitle',
    subKey: 'login.deliverySub',
    codesSubKey: 'login.deliveryCodesSub',
  },
  developer: {
    headingKey: 'login.developerHeading',
  },
  // Login only — admins are provisioned by a developer, never self-registered here.
  admin: {
    headingKey: 'login.adminHeading',
  },
  // Login only — market owners are promoted, never self-registered here.
  market_owner: {
    headingKey: 'login.pageLogin',
  },
};

/**
 * `onClose`, when given, puts a back arrow in the corner. The storefront passes
 * it: there the shop is still behind this screen, and without a way back a
 * guest who tapped "Sign in" out of curiosity could only finish signing in.
 * The role apps do not — this screen is all they have until someone signs in.
 */
export default function LoginPage({ onLogin, onClose, appType = 'customer', storagePrefix = 'vegdrop_' }) {
  const signUp = SIGN_UP[appType] || SIGN_UP.customer;
  const { language, setLanguage, t } = useLanguage();

  /**
   * Whether this screen is continuing the launch screen rather than replacing
   * it. Answered by whether there is a wordmark position waiting to be claimed
   * — the splash publishes one only when the login screen is what comes next,
   * so nothing here has to be told where the user came from.
   *
   * Only the customer hero has a wordmark in the DOM to fly; the shopkeeper and
   * delivery heroes have theirs painted into the artwork, so the ref stays null
   * and this stays false for them. Signing out and coming back lands here the
   * same way, with no flight to claim and nothing to arrive from.
   */
  const wordmarkRef = useRef(null);
  const [isArriving, setIsArriving] = useState(false);

  // A layout effect because it measures and then paints: the wordmark has to be
  // put back at its origin before the browser draws it at its destination.
  useLayoutEffect(() => {
    if (!claimBrandFlight('wordmark', wordmarkRef.current)) return undefined;

    setIsArriving(true);
    // Dropped once the arrival is over rather than left on, because it lifts
    // the hero's own overflow clip while it is set. Uncancelled on purpose —
    // see the matching note in Header.jsx: a claim is single use, so under
    // StrictMode the second run cannot re-arm what the first run's cleanup
    // would have cancelled, and the class would stay on for good.
    setTimeout(() => setIsArriving(false), ARRIVAL_MS);
    return undefined;
  }, []);

  const [step, setStep] = useState(STEP.IDENTIFIER);

  const [identifier, setIdentifier] = useState(() => {
    return window.localStorage.getItem(`${storagePrefix}remembered_id`) || '';
  });
  const [rememberMe, setRememberMe] = useState(() => {
    return window.localStorage.getItem(`${storagePrefix}remember_me`) === 'true';
  });

  // Registration inputs, pre-filled from whatever was typed in the first box.
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  /** Token from reverse OTP — proves a number when no code was (or could be) sent. */
  const [reversePhoneToken, setReversePhoneToken] = useState(null);

  /**
   * The outbound code that was sent, if one was.
   *
   * `null` after a request means the server sent nothing, which is the cue to
   * show reverse OTP instead. `useReverse` is the user choosing it themselves
   * from the code box.
   */
  const [challenge, setChallenge] = useState(null);
  const [code, setCode] = useState('');
  const [useReverse, setUseReverse] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [codeRequestFailed, setCodeRequestFailed] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  // Discards the answer to a code request the user has since walked away from.
  const requestSeq = useRef(0);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  /**
   * The number a reverse sign-in would be raised against.
   *
   * Always set now that the sign-in box takes nothing but a number. Kept as its
   * own piece of state because the reverse panel needs the normalised form.
   */
  const [loginPhone, setLoginPhone] = useState(null);

  /**
   * Turn any thrown error into something worth showing.
   * A network failure is reported as a failure — never as a reason to fall back
   * to local checking, which is what made the old flow bypassable offline.
   */
  const describeError = (err, fallback) => {
    if (err instanceof NetworkError) {
      return t('login.errNetwork');
    }
    if (err instanceof ApiRequestError) return err.message;
    return fallback;
  };

  const clearCodeState = () => {
    requestSeq.current += 1;
    setChallenge(null);
    setCode('');
    setUseReverse(false);
    setIsSendingCode(false);
    setCodeRequestFailed(false);
    setResendIn(0);
  };

  const resetToStart = () => {
    setError('');
    setReversePhoneToken(null);
    setLoginPhone(null);
    clearCodeState();
    setStep(STEP.IDENTIFIER);
  };

  /**
   * Ask the server to text a code for the current sign-in or sign-up.
   *
   * A reply with no challenge is not an error — it means nothing was sent and
   * reverse OTP takes over. A thrown error is: the number cannot be verified
   * right now, and showing a reverse-OTP panel the server has no channel for
   * would only strand the user.
   */
  const requestCode = async (kind, number) => {
    const seq = (requestSeq.current += 1);
    setError('');
    setCode('');
    setUseReverse(false);
    setCodeRequestFailed(false);
    setChallenge(null);
    setIsSendingCode(true);

    try {
      const result =
        kind === 'login'
          ? await startIdentifierAuth({ identifier: number, app: appType })
          : await signUp.start({ phone: number, name: name.trim() || undefined });
      if (seq !== requestSeq.current) return;

      const sent = kind === 'login' ? result : result.phone;
      if (sent?.challengeId) {
        setChallenge({
          challengeId: sent.challengeId,
          destination: sent.destination,
          reverseAvailable: Boolean(result.reverseAvailable),
        });
        setResendIn(RESEND_SECONDS);
      }
    } catch (err) {
      if (seq !== requestSeq.current) return;
      setCodeRequestFailed(true);
      setError(describeError(err, t('login.errSendCode')));
    } finally {
      if (seq === requestSeq.current) setIsSendingCode(false);
    }
  };

  const resendCode = () =>
    requestCode(step === STEP.LOGIN_CODE ? 'login' : 'register', step === STEP.LOGIN_CODE ? loginPhone : phone.trim());

  /** Step 1: does this identifier have an account? Fork accordingly. */
  const handleContinue = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const problem = describeIdentifierProblem(identifier);
    if (problem) {
      setError(problem);
      return;
    }

    const typed = identifier.trim();

    setError('');
    setIsSubmitting(true);
    if (rememberMe) {
      window.localStorage.setItem(`${storagePrefix}remembered_id`, typed);
      window.localStorage.setItem(`${storagePrefix}remember_me`, 'true');
    } else {
      window.localStorage.removeItem(`${storagePrefix}remembered_id`);
      window.localStorage.removeItem(`${storagePrefix}remember_me`);
    }

    try {
      const { exists } = await lookupIdentifier({ identifier: typed, app: appType });

      if (exists) {
        const number = typed.replace(/\D/g, '').slice(-10);
        setLoginPhone(number);
        setStep(STEP.LOGIN_CODE);
        requestCode('login', number);
        return;
      }

      const provisionedAccountErrors = {
        developer: t('login.errNoDeveloperAccount'),
        admin: t('login.errNoAdminAccount'),
        market_owner: 'No market owner account for this number. Ask a developer to assign the role.',
      };
      if (provisionedAccountErrors[appType]) {
        setError(provisionedAccountErrors[appType]);
        return;
      }

      // New here. Carry the number across so it does not have to be typed again.
      setPhone(typed.replace(/\D/g, '').slice(-10));
      setStep(STEP.REGISTER);
    } catch (err) {
      setError(describeError(err, t('login.errContinue')));
    } finally {
      setIsSubmitting(false);
    }
  };

  /** New account: collect name, then prove the number by reverse OTP. */
  const handleStartRegistration = (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const problem = describePhoneProblem(phone);
    if (problem) {
      setError(problem);
      return;
    }

    setError('');
    setReversePhoneToken(null);
    setStep(STEP.REGISTER_CODES);
    requestCode('register', phone.trim());
  };

  /** New account: spend the reverse-OTP token to create the account. */
  const handleVerifyRegistration = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const typedCode = code.replace(/\s/g, '');
    if (codeEntryActive) {
      if (typedCode.length !== 6) {
        setError(t('login.errAllSix'));
        return;
      }
    } else if (!reversePhoneToken) {
      setError(t('login.errReversePending'));
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      const user = await signUp.verify(
        codeEntryActive
          ? { phoneChallengeId: challenge.challengeId, phoneCode: typedCode, name: name.trim() || undefined }
          : { phoneToken: reversePhoneToken, name: name.trim() || undefined }
      );
      onLogin(user);
    } catch (err) {
      setError(describeError(err, t('login.errCheckCodes')));
    } finally {
      setIsSubmitting(false);
    }
  };

  /** Sign in with the texted code. */
  const handleVerifyLoginCode = async (e) => {
    e.preventDefault();
    if (isSubmitting || !challenge) return;

    const typedCode = code.replace(/\s/g, '');
    if (typedCode.length !== 6) {
      setError(t('login.errAllSix'));
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const user = await verifyPhoneAuth({ challengeId: challenge.challengeId, code: typedCode });
      onLogin(user);
    } catch (err) {
      setError(describeError(err, t('login.errCheckCodes')));
    } finally {
      setIsSubmitting(false);
    }
  };

  /** A code was sent and the user has not chosen reverse OTP instead. */
  const codeEntryActive = Boolean(challenge?.challengeId) && !useReverse;

  let title = t(COPY_KEYS[step].title);
  let sub = t(COPY_KEYS[step].sub);
  if (step === STEP.REGISTER) {
    if (signUp.titleKey) title = t(signUp.titleKey);
    if (signUp.subKey) sub = t(signUp.subKey);
  } else if (step === STEP.REGISTER_CODES) {
    if (signUp.codesSubKey) sub = t(signUp.codesSubKey);
  }
  // Reverse OTP — short verify framing; the panel owns the rest.
  if (step === STEP.LOGIN_CODE) {
    title = t('login.enterCode');
    sub = codeEntryActive ? t('login.enterCodeSubSms') : t('login.enterCodeSub');
  } else if (step === STEP.REGISTER_CODES) {
    title = t('login.enterCode');
    sub = codeEntryActive ? t('login.enterCodeSubSms') : t('login.sendUsCodeSubRegister');
  }

  const fieldClass =
    'w-full bg-[#F1F7F3] border border-[#DCE9E1] rounded-xl px-4 py-3.5 text-[16.5px] text-[#0F1F17] ' +
    'placeholder:text-[#5B6B62]/60 focus:outline-none focus:bg-white focus:border-[#16A34A] ' +
    'focus:ring-[3px] focus:ring-[#16A34A]/18 transition';

  const labelClass = 'block text-[14px] font-bold text-[#0F1F17] mb-2';

  // #0B7A37 rather than the lighter brand green: white 15px bold needs 4.5:1,
  // which #16A34A misses at 3.3. This clears it at 5.4.
  const primaryButton =
    'w-full bg-[#0B7A37] hover:bg-[#08652C] text-white text-[16.5px] font-bold py-4 rounded-xl ' +
    'shadow-[0_8px_18px_-8px_rgba(11,122,55,0.75)] active:translate-y-[1px] transition-all ' +
    'flex items-center justify-center gap-2 ' +
    'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#16A34A]/35 ' +
    'disabled:opacity-55 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-y-0';

  const quietButton =
    'text-[14px] font-bold text-[#0B7A37] hover:text-[#08652C] underline underline-offset-4 ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A]/40 rounded';

  // A definite height, not a minimum: flex-shrink only engages when the
  // container has a real size to overflow, and the shrinking hero is what makes
  // this fit a screen of any height. overflow-y-auto is the safety net for the
  // taller registration step.
  return (
    // Same mobile-frame convention as every logged-in screen (App.jsx,
    // ShopkeeperPanel, SplashScreen): a max-w-md column centered on the
    // page's own background, bordered on both sides. Without this wrapper,
    // .si-scope's white background and the hero's full-bleed rows stretched
    // to the real edges of a desktop browser window instead of stopping at
    // a phone-width frame.
    <div className="flex min-h-[100dvh] justify-center bg-[#F8F5EF]">
      <div
        className={
          'si-scope relative flex h-[100dvh] w-full max-w-md flex-col overflow-y-auto border-x border-gray-200/60 shadow-xl' +
          (appType === 'shopkeeper' ? ' si-scope-shopkeeper' : '') +
          (isArriving ? ' is-brand-arriving' : '')
        }
      >

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label={t('common.back')}
          className="absolute left-3 top-[calc(0.75rem+var(--vd-safe-top))] z-20 w-10 h-10 rounded-full bg-white/90 border border-gray-200 shadow-sm flex items-center justify-center text-[#1B4D3E] cursor-pointer active:scale-95"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
      )}

      {/* Full bleed to the screen edges — the artwork's own white margin is the
          only padding it needs, and the page continues in the same white where
          the crop ends.

          alt names the shop rather than being empty: the wordmark is painted
          into this artwork, so it is the only place the brand is stated. */}
      {/* Shrinks below the image's natural height so the artwork is the only
          thing that gives — the form below is shrink-0.

          The floor lives here rather than on the image: the image is bounded by
          max-height:100% of this box, so a min-height on the image itself would
          let it outgrow its parent and paint over the form. 15rem is where the
          shrinking has to stop before the wordmark itself starts getting
          clipped by the box. */}
      <header className="min-h-[15rem] shrink">
        {appType === 'delivery' ? (
          <div className="si-hero-delivery-wrap">
            <span className="si-speed-line si-speed-line-1" aria-hidden="true" />
            <span className="si-speed-line si-speed-line-2" aria-hidden="true" />
            <span className="si-speed-line si-speed-line-3" aria-hidden="true" />
            <img
              src={DELIVERY_HERO_SRC}
              alt="VegDrop"
              width={DELIVERY_HERO_DIMENSIONS.width}
              height={DELIVERY_HERO_DIMENSIONS.height}
              fetchPriority="high"
              className="si-hero-img si-hero-img-bob"
            />
          </div>
        ) : appType === 'shopkeeper' ? (
          <div className="si-hero-shopkeeper-wrap">
            <img
              src={SHOPKEEPER_HERO_SRC}
              alt="VegDrop"
              width={SHOPKEEPER_HERO_DIMENSIONS.width}
              height={SHOPKEEPER_HERO_DIMENSIONS.height}
              fetchPriority="high"
              className="si-hero-img si-hero-img-shopkeeper"
            />
          </div>
        ) : (
          <div className="si-hero-veg">
            <div className="si-veg-row" aria-hidden="true">
              <div className="si-veg-track si-veg-track-a">
                {[...VEG_ROW_A, ...VEG_ROW_A].map((item, i) => (
                  <span key={i} className="si-veg-chip">
                    <img src={item.imageUrl} alt="" />
                  </span>
                ))}
              </div>
            </div>

            {/* The inner span is what flies: it shrink-wraps the letters,
                where the div around it is as wide as the hero. Measuring the
                div would make the size ratio a ratio of two different things
                — see `.si-hero-wordmark-text` in src/index.css. */}
            <div className="si-hero-wordmark">
              <span className="si-hero-wordmark-text" ref={wordmarkRef}>
                <span className="si-hero-wordmark-veg">Veg</span>
                <span className="si-hero-wordmark-drop">Drop</span>
              </span>
            </div>

            <div className="si-veg-row" aria-hidden="true">
              <div className="si-veg-track si-veg-track-b">
                {[...VEG_ROW_B, ...VEG_ROW_B].map((item, i) => (
                  <span key={i} className="si-veg-chip">
                    <img src={item.imageUrl} alt="" />
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* flex-1, not shrink-0: on the short identifier step the sheet alone
          doesn't reach the bottom of a normal phone screen, leaving a gap of
          bare page background beneath the card. Growing this to fill
          whatever the (shrunk) header left behind — and letting it shrink
          back on the taller registration step, same as before — keeps that
          space inside the column instead of showing as dead space below
          it. */}
      <main className="flex flex-1 flex-col px-4 pt-6 pb-2 sm:px-5 sm:pt-8">
        <div className="mx-auto flex w-full max-w-[26rem] flex-1 flex-col">

          {/* The photo is shared with the customer app, so this heading is the
              one place a shopkeeper or rider is told this screen is theirs.
              Prefixed rather than swapped outright, so "Login" and "Sign up"
              still say what step this is — "Shopkeeper" alone would not. */}
          <h1 className="mb-3 px-1 text-[1.6rem] sm:text-[1.75rem] font-extrabold text-[#0F1F17]">
            {signUp.headingKey
              ? t('login.headingWithRole', {
                  role: t(signUp.headingKey),
                  step: t(PAGE_TITLE_KEY[step]),
                })
              : t(PAGE_TITLE_KEY[step])}
          </h1>

          <section className="si-sheet p-5 sm:p-6">

            {/* h2, not h1: the page heading above the card owns that level, and
                skipping straight back to h1 here would break the outline. */}
            <div className={`si-underline mb-4${step === STEP.LOGIN_CODE ? ' si-underline-center' : ''}`}>
              <h2
                className={
                  step === STEP.LOGIN_CODE
                    ? 'text-[1.45rem] font-black italic tracking-tight text-[#0B7A37]'
                    : 'text-[1.25rem] font-extrabold text-[#0F1F17]'
                }
              >
                {title}
              </h2>
              <p
                className={`mt-1 text-[14.5px] leading-relaxed text-[#5B6B62]${
                  step === STEP.LOGIN_CODE ? ' mx-auto max-w-[20rem]' : ''
                }`}
              >
                {sub}
              </p>
            </div>

            {/* STEP 1 — the mobile number */}
            {step === STEP.IDENTIFIER && (
              <form onSubmit={handleContinue} className="si-step space-y-4">
                {appType === 'customer' && (
                  <a href="/demo/" className="flex items-center justify-between rounded-xl bg-[#EDF7EE] px-4 py-3 text-[#115837]">
                    <span>
                      <strong className="block text-sm">Try demo</strong>
                      <span className="text-xs">Sample account · No real payments or deliveries</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                )}
                <div>
                  <label htmlFor="identifier" className={labelClass}>
                    {t('login.identifier')}
                  </label>
                  <input
                    id="identifier"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    maxLength={20}
                    className={fieldClass}
                    required
                    disabled={isSubmitting}
                  />
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-[#C9D4CD] accent-[#0B7A37] focus:ring-[#16A34A]"
                  />
                  <span className="text-[14.5px] text-[#5B6B62]">{t('login.rememberMe')}</span>
                </label>

                {error && <Notice tone="error">{error}</Notice>}

                <button type="submit" disabled={isSubmitting} className={primaryButton}>
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{t(isSubmitting ? 'login.checking' : 'login.next')}</span>
                  {!isSubmitting && <ArrowRight className="w-4 h-4" />}
                </button>

              </form>
            )}

            {/* STEP 2A — sign in: the texted code, or reverse OTP when none was sent */}
            {step === STEP.LOGIN_CODE && (
              <div className="si-step space-y-4">
                {isSendingCode ? (
                  <SendingNotice label={t('login.sendingCode')} />
                ) : codeRequestFailed ? (
                  <>
                    {error && <Notice tone="error">{error}</Notice>}
                    <button type="button" onClick={resendCode} className={primaryButton}>
                      {t('login.tryAgain')}
                    </button>
                    <div className="text-center">
                      <button type="button" onClick={resetToStart} className={quietButton}>{t('login.startOver')}</button>
                    </div>
                  </>
                ) : codeEntryActive ? (
                  <form onSubmit={handleVerifyLoginCode} className="space-y-4">
                    <CodeEntry
                      destination={challenge.destination}
                      value={code}
                      onChange={setCode}
                      resendIn={resendIn}
                      onResend={resendCode}
                      disabled={isSubmitting}
                      t={t}
                      quietButton={quietButton}
                    />

                    {error && <Notice tone="error">{error}</Notice>}

                    <button type="submit" disabled={isSubmitting} className={primaryButton}>
                      {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                      <span>{t(isSubmitting ? 'login.checking' : 'login.verifyCode')}</span>
                    </button>

                    <div className="flex flex-col items-center gap-2">
                      {challenge.reverseAvailable && (
                        <button type="button" onClick={() => setUseReverse(true)} className={quietButton}>
                          {t('login.useReverseInstead')}
                        </button>
                      )}
                      <button type="button" onClick={resetToStart} className={quietButton}>{t('common.back')}</button>
                    </div>
                  </form>
                ) : (
                  <>
                    <ReverseOtpPanel
                      phone={loginPhone}
                      purpose="login"
                      app={appType}
                      onVerified={({ user: signedIn }) => onLogin(signedIn)}
                      onBack={resetToStart}
                    />

                    {error && <Notice tone="error">{error}</Notice>}

                    {challenge && (
                      <div className="text-center">
                        <button type="button" onClick={() => setUseReverse(false)} className={quietButton}>
                          {t('login.useCodeInstead')}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* STEP 2B — register, name then number */}
            {step === STEP.REGISTER && (
              <form onSubmit={handleStartRegistration} className="si-step space-y-4">
                <Notice tone="info">{t('login.reverseOnly')}</Notice>

                <div>
                  <label htmlFor="phone" className={labelClass}>{t('login.whatsappNumber')}</label>
                  <div className="relative flex items-center">
                    <span className="si-num absolute left-4 text-[15.5px] text-[#5B6B62] pointer-events-none">
                      +91
                    </span>
                    <input
                      id="phone"
                      type="tel"
                      inputMode="numeric"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      maxLength={10}
                      className={`${fieldClass} si-num pl-[3.4rem]`}
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="name" className={labelClass}>
                    {t('login.yourName')}{' '}
                    <span className="font-medium text-[#5B6B62]">{t('login.optional')}</span>
                  </label>
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ramesh Kumar"
                    maxLength={120}
                    className={fieldClass}
                    disabled={isSubmitting}
                  />
                </div>

                {/* Applies immediately, the same way it does in Settings later —
                    so the account this form is about to create starts in
                    whichever language was picked here, not English by default. */}
                <div>
                  <label className={labelClass}>{t('settings.language')}</label>
                  <div className="grid grid-cols-3 gap-2">
                    {LANGUAGES.map((lang) => {
                      const isActive = lang.code === language;
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          onClick={() => setLanguage(lang.code)}
                          aria-pressed={isActive}
                          disabled={isSubmitting}
                          className={`py-2.5 rounded-xl text-[15px] font-bold border transition-all active:scale-95 ${
                            isActive
                              ? 'bg-[#0B7A37] text-white border-[#0B7A37] shadow-[0_4px_10px_-4px_rgba(11,122,55,0.6)]'
                              : 'bg-[#F1F7F3] text-[#0F1F17] border-[#DCE9E1] hover:bg-[#E7F1EA]'
                          }`}
                        >
                          {lang.nativeName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {error && <Notice tone="error">{error}</Notice>}

                <button type="submit" disabled={isSubmitting} className={primaryButton}>
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{t('login.continue')}</span>
                  {!isSubmitting && <ArrowRight className="w-4 h-4" />}
                </button>

                <div className="text-center">
                  <button type="button" onClick={resetToStart} className={quietButton}>{t('common.back')}</button>
                </div>
              </form>
            )}

            {/* STEP 3 — prove the number, then the account exists */}
            {step === STEP.REGISTER_CODES && (
              <form onSubmit={handleVerifyRegistration} className="si-step space-y-4">
                {isSendingCode ? (
                  <SendingNotice label={t('login.sendingCode')} />
                ) : codeRequestFailed ? (
                  <button type="button" onClick={resendCode} className={primaryButton}>
                    {t('login.tryAgain')}
                  </button>
                ) : codeEntryActive ? (
                  <>
                    <CodeEntry
                      destination={challenge.destination}
                      value={code}
                      onChange={setCode}
                      resendIn={resendIn}
                      onResend={resendCode}
                      disabled={isSubmitting}
                      t={t}
                      quietButton={quietButton}
                    />
                    {challenge.reverseAvailable && (
                      <div className="text-center">
                        <button type="button" onClick={() => setUseReverse(true)} className={quietButton}>
                          {t('login.useReverseInstead')}
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div>
                      <label className={labelClass}>{t('login.reversePhoneLabel')}</label>
                      {reversePhoneToken ? (
                        <Notice tone="info">{t('login.reverseVerified')}</Notice>
                      ) : (
                        <ReverseOtpPanel
                          phone={phone.trim()}
                          purpose={signUp.reversePurpose}
                          app={appType}
                          name={name.trim() || undefined}
                          completeHere={false}
                          onVerified={({ token }) => setReversePhoneToken(token)}
                        />
                      )}
                    </div>
                    {challenge && !reversePhoneToken && (
                      <div className="text-center">
                        <button type="button" onClick={() => setUseReverse(false)} className={quietButton}>
                          {t('login.useCodeInstead')}
                        </button>
                      </div>
                    )}
                  </>
                )}

                {error && <Notice tone="error">{error}</Notice>}

                <button
                  type="submit"
                  disabled={
                    isSubmitting ||
                    isSendingCode ||
                    codeRequestFailed ||
                    (codeEntryActive ? code.replace(/\s/g, '').length !== 6 : !reversePhoneToken)
                  }
                  className={primaryButton}
                >
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>{t(isSubmitting ? 'login.checking' : 'login.createAccount')}</span>
                </button>

                <div className="text-center">
                  <button type="button" onClick={resetToStart} className={quietButton}>{t('login.startOver')}</button>
                </div>
              </form>
            )}
          </section>

        </div>
      </main>
      </div>
    </div>
  );
}

/** The six boxes, the number the code went to, and resend. */
function CodeEntry({ destination, value, onChange, resendIn, onResend, disabled, t, quietButton }) {
  return (
    <div className="space-y-3">
      <p className="text-[14px] leading-relaxed text-[#0F1F17]/80">{t('login.codeSentTo', { destination })}</p>
      <fieldset disabled={disabled} className="border-0 p-0 m-0">
        <OTPBoxGroup length={6} value={value} onChange={onChange} tone="brand" />
      </fieldset>
      <div className="text-center">
        <button type="button" onClick={onResend} disabled={resendIn > 0 || disabled} className={`${quietButton} disabled:no-underline disabled:opacity-60 disabled:cursor-not-allowed`}>
          {resendIn > 0 ? t('login.resendIn', { seconds: resendIn }) : t('login.resendCode')}
        </button>
      </div>
    </div>
  );
}

function SendingNotice({ label }) {
  return (
    <p role="status" className="flex items-center gap-2 text-[14px] text-[#0F1F17]/80">
      <Loader2 className="w-4 h-4 animate-spin" />
      <span>{label}</span>
    </p>
  );
}

/** Inline message. Errors state what happened; info explains why we ask. */
function Notice({ tone = 'info', children }) {
  const styles =
    tone === 'error'
      ? 'bg-[#DC2626]/[0.07] border-[#DC2626]/30 text-[#9B1C1C]'
      : 'bg-[#16A34A]/[0.07] border-[#16A34A]/20 text-[#0F1F17]/80';

  return (
    <p
      role={tone === 'error' ? 'alert' : undefined}
      className={`flex gap-2 rounded-xl border px-3.5 py-3 text-[14px] leading-relaxed ${styles}`}
    >
      {tone === 'info' && <Info className="w-3.5 h-3.5 shrink-0 mt-[3px]" />}
      <span>{children}</span>
    </p>
  );
}
