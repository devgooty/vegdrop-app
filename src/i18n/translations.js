/**
 * Translation strings.
 *
 * Covers the chrome that is on screen everywhere — bottom navigation, panel
 * headers, and the language picker itself — across all three apps (customer,
 * shopkeeper, delivery), plus the small set of buttons those settings screens
 * share (Save/Cancel/Sign out). It does not cover every string in the apps:
 * product names, order details and the deeper screens stay in English for
 * now. That is a real scope line, not an oversight — translating those
 * accurately is a much larger, ongoing task, and a wrong translation on a
 * price or a delivery address is worse than an English one a shopkeeper or
 * rider already reads today.
 *
 * Language names are never translated — "हिंदी" is shown even when the
 * current language is English or Telugu, so someone who cannot read the
 * current language can still find their own in the list. That is the
 * standard convention for language pickers.
 */

export const LANGUAGES = [
  { code: 'en', nativeName: 'English' },
  { code: 'hi', nativeName: 'हिंदी' },
  { code: 'te', nativeName: 'తెలుగు' },
];

export const DEFAULT_LANGUAGE = 'en';

const STRINGS = {
  // --- Customer bottom nav (BottomNav.jsx) ----------------------------------
  'nav.home': { en: 'Home', hi: 'होम', te: 'హోమ్' },
  'nav.prices': { en: 'Prices', hi: 'भाव', te: 'ధరలు' },
  'nav.cook': { en: 'AI Cook', hi: 'AI रसोई', te: 'AI వంట' },
  'nav.cart': { en: 'Cart', hi: 'कार्ट', te: 'కార్ట్' },
  'nav.orders': { en: 'Orders', hi: 'ऑर्डर', te: 'ఆర్డర్లు' },
  'nav.account': { en: 'Account', hi: 'खाता', te: 'ఖాతా' },

  // --- Shopkeeper nav (ShopkeeperPanel.jsx) ---------------------------------
  'nav.products': { en: 'Products', hi: 'उत्पाद', te: 'ఉత్పత్తులు' },
  'nav.analytics': { en: 'Analytics', hi: 'विश्लेषण', te: 'విశ్లేషణ' },
  'nav.profile': { en: 'Profile', hi: 'प्रोफ़ाइल', te: 'ప్రొఫైల్' },

  // --- Delivery nav (DeliveryPanel.jsx) -------------------------------------
  'nav.map': { en: 'Map', hi: 'नक़्शा', te: 'మ్యాప్' },
  'nav.trips': { en: 'Trips', hi: 'ट्रिप', te: 'ట్రిప్‌లు' },

  // --- Delivery panel headers ------------------------------------------------
  'header.dashboard': { en: 'Dashboard', hi: 'डैशबोर्ड', te: 'డాష్‌బోర్డ్' },
  'header.activeTasks': { en: 'Active Tasks', hi: 'सक्रिय कार्य', te: 'యాక్టివ్ టాస్క్‌లు' },
  'header.liveRoute': { en: 'Live Route', hi: 'लाइव रूट', te: 'లైవ్ రూట్' },
  'header.deliveries': { en: 'Deliveries', hi: 'डिलीवरी', te: 'డెలివరీలు' },
  'header.myProfile': { en: 'My Profile', hi: 'मेरी प्रोफ़ाइल', te: 'నా ప్రొఫైల్' },

  // --- Shopkeeper panel headers ----------------------------------------------
  'header.shopSettings': { en: 'Shop Settings', hi: 'दुकान सेटिंग्स', te: 'షాప్ సెట్టింగ్‌లు' },

  // --- Settings / language picker, shared by all three panels ----------------
  'settings.language': { en: 'Language', hi: 'भाषा', te: 'భాష' },
  'settings.languageHint': {
    en: 'Choose the language for menus and buttons across the app.',
    hi: 'ऐप में मेनू और बटन के लिए भाषा चुनें।',
    te: 'యాప్‌లో మెనూలు మరియు బటన్ల కోసం భాషను ఎంచుకోండి.',
  },

  // --- App permissions (AccountPermissions.jsx) -------------------------------
  'permissions.title': { en: 'App Permissions', hi: 'ऐप अनुमतियाँ', te: 'యాప్ అనుమతులు' },
  'permissions.location': { en: 'Location', hi: 'लोकेशन', te: 'లొకేషన్' },
  'permissions.locationHint': {
    en: 'Finds markets and stalls that deliver to your address.',
    hi: 'आपके पते तक डिलीवर करने वाले बाज़ार और स्टॉल ढूँढने के लिए।',
    te: 'మీ చిరునామాకు డెలివరీ చేసే మార్కెట్లు, స్టాల్స్‌ను కనుగొనడానికి.',
  },
  'permissions.microphone': { en: 'Microphone', hi: 'माइक्रोफ़ोन', te: 'మైక్రోఫోన్' },
  'permissions.microphoneHint': {
    en: 'Used for voice search.',
    hi: 'वॉइस सर्च के लिए इस्तेमाल होता है।',
    te: 'వాయిస్ సెర్చ్ కోసం ఉపయోగిస్తారు.',
  },
  'permissions.statusGranted': { en: 'Allowed', hi: 'अनुमति है', te: 'అనుమతించబడింది' },
  'permissions.statusDenied': { en: 'Blocked', hi: 'ब्लॉक है', te: 'బ్లాక్ చేయబడింది' },
  'permissions.statusPrompt': { en: 'Not asked yet', hi: 'अभी नहीं पूछा गया', te: 'ఇంకా అడగలేదు' },
  'permissions.statusUnknown': { en: 'Unknown', hi: 'अज्ञात', te: 'తెలియదు' },
  'permissions.allow': { en: 'Allow', hi: 'अनुमति दें', te: 'అనుమతించు' },
  'permissions.requesting': { en: 'Requesting…', hi: 'माँगा जा रहा है…', te: 'అభ్యర్థిస్తోంది…' },
  'permissions.deniedHint': {
    en: 'Blocked in your browser. Open your browser’s site settings to allow it.',
    hi: 'आपके ब्राउज़र में ब्लॉक है। इसे अनुमति देने के लिए ब्राउज़र की साइट सेटिंग खोलें।',
    te: 'మీ బ్రౌజర్‌లో బ్లాక్ చేయబడింది. అనుమతించడానికి బ్రౌజర్ సైట్ సెట్టింగ్‌లను తెరవండి.',
  },
  'permissions.note': {
    en: 'These are your browser’s own permissions for this app — VegDrop only ever asks for what a screen you open actually needs.',
    hi: 'ये इस ऐप के लिए आपके ब्राउज़र की अपनी अनुमतियाँ हैं — VegDrop केवल वही माँगता है जो आपके खोले गए स्क्रीन को वाकई चाहिए।',
    te: 'ఇవి ఈ యాప్ కోసం మీ బ్రౌజర్ యొక్క సొంత అనుమతులు — మీరు తెరిచిన స్క్రీన్‌కు నిజంగా అవసరమైనది మాత్రమే VegDrop అడుగుతుంది.',
  },

  // --- Shared buttons ----------------------------------------------------------
  'common.save': { en: 'Save', hi: 'सहेजें', te: 'సేవ్ చేయండి' },
  'common.cancel': { en: 'Cancel', hi: 'रद्द करें', te: 'రద్దు చేయండి' },
  'common.edit': { en: 'Edit', hi: 'बदलें', te: 'మార్చండి' },
  'common.signOut': { en: 'Sign Out', hi: 'लॉग आउट', te: 'లాగ్ అవుట్' },
  'common.back': { en: 'Back', hi: 'वापस', te: 'వెనుకకు' },
  'common.change': { en: 'Change', hi: 'बदलें', te: 'మార్చు' },
  'common.close': { en: 'Close', hi: 'बंद करें', te: 'మూసివేయి' },
  'common.delete': { en: 'Delete', hi: 'हटाएँ', te: 'తొలగించు' },

  // --- List -> catalog results (ListShoppingResults.jsx) ----------------------
  'listResults.title': { en: 'Your list, in stock', hi: 'आपकी सूची, स्टॉक में', te: 'మీ జాబితా, స్టాక్‌లో' },
  'listResults.matched': {
    en: '{found} of {total} items found',
    hi: '{total} में से {found} वस्तुएँ मिलीं',
    te: '{total}లో {found} అంశాలు దొరికాయి',
  },
  'listResults.resultsFor': { en: 'Results for', hi: 'परिणाम', te: 'ఫలితాలు' },
  'listResults.seeAll': { en: 'See all', hi: 'सभी देखें', te: 'అన్నీ చూడండి' },
  'listResults.noMatch': {
    en: 'This market does not stock it right now.',
    hi: 'यह बाज़ार अभी इसे नहीं रखता।',
    te: 'ఈ మార్కెట్‌లో ఇది ప్రస్తుతం లేదు.',
  },
  'notepad.buildCart': { en: 'Find these in the shop', hi: 'इन्हें दुकान में खोजें', te: 'వీటిని షాప్‌లో వెతకండి' },

  // --- Notepad entry chooser (NotepadChooser.jsx) -----------------------------
  'notepad.chooserTitle': { en: 'Add to My List', hi: 'मेरी सूची में जोड़ें', te: 'నా జాబితాకు జోడించండి' },
  'notepad.chooserSubtitle': {
    en: 'Say it or write it — whatever’s quicker',
    hi: 'बोलकर या लिखकर — जो भी आसान लगे',
    te: 'చెప్పండి లేదా రాయండి — ఏది సులభమైతే అది',
  },
  'notepad.sayIt': { en: 'Say it', hi: 'बोलकर बताएँ', te: 'చెప్పండి' },
  'notepad.writeIt': { en: 'Write it', hi: 'लिखें', te: 'రాయండి' },

  // --- Notepad modal (NotepadModal.jsx) ---------------------------------------
  'notepad.placeholder': { en: 'Add something to remember…', hi: 'याद रखने के लिए कुछ जोड़ें…', te: 'గుర్తుంచుకోవడానికి ఏదైనా జోడించండి…' },
  'notepad.add': { en: 'Add', hi: 'जोड़ें', te: 'జోడించు' },
  'notepad.emptyTitle': { en: 'Your list is empty', hi: 'आपकी सूची खाली है', te: 'మీ జాబితా ఖాళీగా ఉంది' },
  'notepad.emptySub': {
    en: 'Jot down anything you don’t want to forget to buy.',
    hi: 'जो कुछ भी खरीदना नहीं भूलना चाहते, वह यहाँ लिखें।',
    te: 'కొనడం మర్చిపోకూడదు అనుకున్నది ఇక్కడ రాయండి.',
  },
  'notepad.markDone': { en: 'Mark as done', hi: 'पूरा किया गया चिह्नित करें', te: 'పూర్తయినట్లు గుర్తించండి' },
  'notepad.markUndone': { en: 'Mark as not done', hi: 'अधूरा चिह्नित करें', te: 'పూర్తికానట్లు గుర్తించండి' },
  'notepad.itemCount': { en: '{count} item(s)', hi: '{count} वस्तु(एँ)', te: '{count} అంశాలు' },
  'notepad.clearChecked': { en: 'Clear {count} done', hi: '{count} पूरे किए साफ़ करें', te: '{count} పూర్తయినవి తొలగించు' },
  'notepad.voiceAdd': { en: 'Add by voice', hi: 'आवाज़ से जोड़ें', te: 'వాయిస్‌తో జోడించండి' },
  'notepad.voicePermission': {
    en: 'Allow the microphone to add items by voice.',
    hi: 'आवाज़ से आइटम जोड़ने के लिए माइक्रोफ़ोन की अनुमति दें।',
    te: 'వాయిస్‌తో అంశాలు జోడించడానికి మైక్ అనుమతి ఇవ్వండి.',
  },
  'notepad.voiceUnsupported': {
    en: 'Voice add needs Chrome or Edge on this device.',
    hi: 'आवाज़ से जोड़ने के लिए Chrome या Edge चाहिए।',
    te: 'వాయిస్‌తో జోడించడానికి Chrome లేదా Edge కావాలి.',
  },
  'notepad.voiceNetwork': {
    en: 'Voice add needs a network connection.',
    hi: 'आवाज़ से जोड़ने के लिए नेटवर्क चाहिए।',
    te: 'వాయిస్‌తో జోడించడానికి నెట్‌వర్క్ కావాలి.',
  },
  'notepad.voiceFailed': {
    en: 'Voice add failed. Type it instead.',
    hi: 'आवाज़ से जोड़ना नहीं हुआ। टाइप करें।',
    te: 'వాయిస్‌తో జోడించడం విఫలమైంది. టైప్ చేయండి.',
  },

  // --- Voice list, one item at a time (VoiceListSession.jsx) -----------------
  'voiceList.first': { en: 'Say an item', hi: 'कोई सामान बोलें', te: 'ఒక వస్తువు పేరు చెప్పండి' },
  'voiceList.next': { en: 'Next item?', hi: 'अगला सामान?', te: 'తర్వాతి వస్తువు?' },
  'voiceList.pausedFirst': {
    en: 'Tap the mic and say an item',
    hi: 'माइक दबाएँ और सामान बोलें',
    te: 'మైక్ నొక్కి వస్తువు పేరు చెప్పండి',
  },
  'voiceList.pausedNext': {
    en: 'Tap the mic for the next item',
    hi: 'अगले सामान के लिए माइक दबाएँ',
    te: 'తర్వాతి వస్తువు కోసం మైక్ నొక్కండి',
  },
  'voiceList.hint': {
    en: 'One item at a time. Say “done” or tap OK when you’re finished.',
    hi: 'एक बार में एक सामान। पूरा होने पर “बस” बोलें या OK दबाएँ।',
    te: 'ఒక్కోసారి ఒక్క వస్తువు. అయిపోయాక “చాలు” అని చెప్పండి లేదా OK నొక్కండి.',
  },
  'voiceList.ok': { en: 'OK · Show {count} items', hi: 'OK · {count} सामान दिखाएँ', te: 'OK · {count} వస్తువులు చూపించు' },
  'voiceList.okOne': { en: 'OK · Show 1 item', hi: 'OK · 1 सामान दिखाएँ', te: 'OK · 1 వస్తువు చూపించు' },
  'voiceList.okEmpty': { en: 'OK', hi: 'OK', te: 'OK' },
  'voiceList.remove': { en: 'Remove {item}', hi: '{item} हटाएँ', te: '{item} తొలగించు' },
  'voiceList.listLabel': { en: 'Items you said', hi: 'आपके बोले गए सामान', te: 'మీరు చెప్పిన వస్తువులు' },

  // --- Header (Header.jsx) ---------------------------------------------------
  'header.searchLabel': { en: 'Search the shop', hi: 'दुकान में खोजें', te: 'షాప్‌లో వెతకండి' },
  'header.searchPlaceholder': {
    en: 'Search harvest...',
    hi: 'ताज़ी उपज खोजें...',
    te: 'తాజా పంట కోసం వెతకండి...',
  },
  'header.clearSearch': { en: 'Clear search', hi: 'खोज हटाएँ', te: 'వెతుకులాట తొలగించు' },
  'header.backFromSearch': { en: 'Back', hi: 'वापस', te: 'వెనక్కి' },
  'header.voiceSearch': { en: 'Search by voice', hi: 'आवाज़ से खोजें', te: 'వాయిస్‌తో వెతకండి' },
  'header.myList': { en: 'My List', hi: 'मेरी सूची', te: 'నా జాబితా' },
  'header.voiceStop': { en: 'Stop listening', hi: 'सुनना बंद करें', te: 'వినడం ఆపండి' },
  'header.voiceSpeakNow': { en: 'Speak now', hi: 'अब बोलें', te: 'ఇప్పుడు మాట్లాడండి' },
  'header.voiceClose': { en: 'Close voice search', hi: 'आवाज़ खोज बंद करें', te: 'వాయిస్ సెర్చ్ మూసివేయండి' },

  'header.voiceListening': { en: 'Listening… speak a product', hi: 'सुन रहे हैं… उत्पाद बोलें', te: 'వింటున్నాం… ఉత్పత్తి చెప్పండి' },
  'header.voiceUnsupported': {
    en: 'Voice search needs Chrome or Edge on this device.',
    hi: 'आवाज़ से खोज के लिए Chrome या Edge चाहिए।',
    te: 'వాయిస్ సెర్చ్‌కు Chrome లేదా Edge కావాలి.',
  },
  'header.voicePermission': {
    en: 'Allow the microphone to search by voice.',
    hi: 'आवाज़ से खोजने के लिए माइक्रोफ़ोन की अनुमति दें।',
    te: 'వాయిస్‌తో వెతకడానికి మైక్ అనుమతి ఇవ్వండి.',
  },
  'header.voiceNoSpeech': {
    en: 'Did not catch that — tap the mic and try again.',
    hi: 'सुनाई नहीं दिया — माइक दबाकर फिर बोलें।',
    te: 'వినిపించలేదు — మైక్ నొక్కి మళ్లీ చెప్పండి.',
  },
  'header.voiceNetwork': {
    en: 'Voice search needs a network connection.',
    hi: 'आवाज़ से खोज के लिए नेटवर्क चाहिए।',
    te: 'వాయిస్ సెర్చ్‌కు నెట్‌వర్క్ కావాలి.',
  },
  'header.voiceFailed': {
    en: 'Voice search failed. Type the name instead.',
    hi: 'आवाज़ से खोज नहीं हुई। नाम लिखें।',
    te: 'వాయిస్ సెర్చ్ కాలేదు. పేరు టైప్ చేయండి.',
  },
  'header.openWallet': { en: 'Open VegWallet', hi: 'VegWallet खोलें', te: 'VegWallet తెరవండి' },

  // --- Delivery address bar (HomeHeroBanner.jsx) -----------------------------
  'delivery.deliverTo': { en: 'Deliver to:', hi: 'यहाँ डिलीवरी:', te: 'ఇక్కడికి డెలివరీ:' },
  // Two English wordings for the same label — "Deliver to:" once there is an
  // address, "Delivery to:" before. Kept as separate keys so the English is
  // unchanged; both read the same in Telugu and Hindi.
  'delivery.deliveryTo': { en: 'Delivery to:', hi: 'यहाँ डिलीवरी:', te: 'ఇక్కడికి డెలివరీ:' },
  'delivery.setAddress': {
    en: 'Set your delivery address',
    hi: 'अपना डिलीवरी पता डालें',
    te: 'మీ డెలివరీ చిరునామా పెట్టండి',
  },
  'delivery.detectGps': { en: 'Detect GPS', hi: 'GPS पता लगाएँ', te: 'GPS గుర్తించు' },
  'delivery.changeAddressTitle': {
    en: 'Change Delivery Address (Street, Village, District, State & Pincode)',
    hi: 'डिलीवरी पता बदलें (गली, गाँव, ज़िला, राज्य और पिनकोड)',
    te: 'డెలివరీ చిరునామా మార్చండి (వీధి, గ్రామం, జిల్లా, రాష్ట్రం & పిన్‌కోడ్)',
  },
  'delivery.locating': { en: 'Locating...', hi: 'पता लगाया जा रहा है...', te: 'గుర్తిస్తోంది...' },
  'delivery.noGeolocation': {
    en: 'Geolocation is not supported by your browser.',
    hi: 'आपका ब्राउज़र लोकेशन का समर्थन नहीं करता।',
    te: 'మీ బ్రౌజర్ లొకేషన్‌ను సపోర్ట్ చేయదు.',
  },

  // --- Home hero carousel (HomeHeroBanner.jsx) -------------------------------
  'hero.organicTitle': {
    en: '100% Organic Fresh Produce',
    hi: '100% जैविक ताज़ी उपज',
    te: '100% సేంద్రియ తాజా ఉత్పత్తులు',
  },
  /**
   * Deliberately promises no time. This read "15-Minute Doorstep Delivery",
   * which a hyperlocal round cannot guarantee, and the banner repeated it in
   * the tag, the subtitle and the per-slide ETA. The offer beneath it —
   * hero.freeDelivery200 — carries the actual promise, and that one the
   * checkout enforces.
   */
  'hero.expressTitle': {
    en: 'Delivered Fresh to Your Doorstep',
    hi: 'ताज़ा सामान आपके दरवाज़े तक',
    te: 'తాజా సరుకులు మీ ఇంటి వద్దకు',
  },
  'hero.exoticTitle': {
    en: 'Exotic Fruit & Veggie Special',
    hi: 'विदेशी फल और सब्ज़ी स्पेशल',
    te: 'ఎగ్జాటిక్ పండ్లు & కూరగాయల స్పెషల్',
  },
  'hero.flat20': { en: 'Flat 20% OFF', hi: 'सीधे 20% छूट', te: 'ఫ్లాట్ 20% తగ్గింపు' },
  'hero.freeDelivery200': {
    en: 'Free Delivery on ₹200+',
    hi: '₹200+ पर मुफ़्त डिलीवरी',
    te: '₹200+ పై ఉచిత డెలివరీ',
  },
  'hero.upto35': { en: 'Up to 35% OFF', hi: '35% तक छूट', te: '35% వరకు తగ్గింపు' },
  'hero.shopNow': { en: 'Shop Now', hi: 'अभी खरीदें', te: 'ఇప్పుడే కొనండి' },
  // The carousel dots carry no text, so this is the only name they have.
  'hero.goToSlide': { en: 'Go to offer {n}', hi: 'ऑफ़र {n} पर जाएँ', te: 'ఆఫర్ {n}కి వెళ్లండి' },

  /* Collection cards. Each names a real slice of the catalogue rather than a
     campaign, so a card can never advertise an offer the shop is not running —
     the products underneath are the offer. */
  'hero.leafyTitle': { en: 'Leafy & Fresh', hi: 'हरी पत्तेदार', te: 'ఆకుకూరలు' },
  'hero.leafySub': {
    en: 'Picked this morning',
    hi: 'आज सुबह तोड़ी गई',
    te: 'ఈ ఉదయం కోసినవి',
  },
  'hero.organicPicksTitle': { en: 'Organic Picks', hi: 'जैविक चुनिंदा', te: 'సేంద్రియ ఎంపికలు' },
  'hero.organicPicksSub': {
    en: 'Grown without chemicals',
    hi: 'बिना रसायन उगाया',
    te: 'రసాయనాలు లేకుండా పండించినవి',
  },
  'hero.exoticPicksTitle': { en: 'Exotic & Herbs', hi: 'विदेशी और जड़ी-बूटी', te: 'ఎగ్జాటిక్ & మూలికలు' },
  'hero.exoticPicksSub': {
    en: 'Something different tonight',
    hi: 'आज कुछ अलग',
    te: 'ఈ రాత్రి కొత్తగా',
  },
  'hero.savingsTitle': { en: 'Biggest Savings', hi: 'सबसे बड़ी बचत', te: 'అతిపెద్ద ఆదా' },
  'hero.savingsSub': {
    en: 'Lowest prices right now',
    hi: 'अभी सबसे कम दाम',
    te: 'ఇప్పుడు అత్యల్ప ధరలు',
  },
  'hero.budgetTitle': { en: 'Budget Picks', hi: 'बजट चुनिंदा', te: 'బడ్జెట్ ఎంపికలు' },
  'hero.budgetSub': {
    en: 'Everything under ₹50',
    hi: '₹50 से कम में सब कुछ',
    te: '₹50 లోపు అన్నీ',
  },
  'hero.veggiesTitle': { en: 'Fresh Vegetables', hi: 'ताज़ी सब्ज़ियाँ', te: 'తాజా కూరగాయలు' },
  'hero.veggiesSub': {
    en: 'The everyday aisle',
    hi: 'रोज़ की ज़रूरत',
    te: 'రోజువారీ అవసరాలు',
  },
  'hero.seeAll': { en: 'See all', hi: 'सभी देखें', te: 'అన్నీ చూడండి' },
  'hero.off': { en: '{n}% OFF', hi: '{n}% छूट', te: '{n}% తగ్గింపు' },
  'hero.goToCollection': {
    en: 'Go to {name}',
    hi: '{name} पर जाएँ',
    te: '{name}కి వెళ్లండి',
  },

  /* Deal-store cards under the photo hero. The badge is a real threshold or
     a sale mark — never a ₹1 price checkout will not charge. */
  'deal.budgetBadge': { en: '₹50', hi: '₹50', te: '₹50' },
  'deal.budgetTitle': { en: 'Store', hi: 'स्टोर', te: 'స్టోర్' },
  'deal.savingsBadge': { en: 'Sale', hi: 'सेल', te: 'సేల్' },
  'deal.savingsTitle': { en: 'Store', hi: 'स्टोर', te: 'స్టోర్' },
  'deal.select': { en: 'Select', hi: 'चुनें', te: 'ఎంచుకోండి' },

  // --- Search discovery (SearchDiscovery.jsx) --------------------------------
  // Shown the moment the search field is tapped, before anything is typed.
  'discovery.bestDeals': { en: 'Best deals right now', hi: 'अभी के बेहतरीन सौदे', te: 'ఇప్పటి ఉత్తమ డీల్స్' },
  'discovery.topRated': { en: 'Top rated by shoppers', hi: 'ख़रीदारों की पसंद', te: 'కొనుగోలుదారుల ఎంపిక' },
  'discovery.seeAll': { en: 'See all', hi: 'सभी देखें', te: 'అన్నీ చూడండి' },
  'discovery.percentOff': { en: '{n}% OFF', hi: '{n}% छूट', te: '{n}% తగ్గింపు' },
  'discovery.addNamed': { en: 'Add {name} to basket', hi: '{name} टोकरी में डालें', te: '{name} బుట్టలో వేయండి' },
  'discovery.recent': { en: 'Recent', hi: 'हाल ही में', te: 'ఇటీవల' },
  'discovery.popular': { en: 'Popular in this market', hi: 'इस बाज़ार में लोकप्रिय', te: 'ఈ మార్కెట్‌లో పాపులర్' },
  'discovery.empty': {
    en: 'Type to search this market’s harvest.',
    hi: 'इस बाज़ार की उपज खोजने के लिए लिखें।',
    te: 'ఈ మార్కెట్ ఉత్పత్తులను వెతకడానికి టైప్ చేయండి.',
  },
  // The placeholder cycles real produce names, so it never suggests something
  // this market does not sell.
  'header.searchFor': { en: 'Search for ‘{item}’', hi: '‘{item}’ खोजें', te: '‘{item}’ వెతకండి' },

  // --- Categories (Categories.jsx) -------------------------------------------
  'categories.title': { en: 'Categories', hi: 'श्रेणियाँ', te: 'విభాగాలు' },
  'categories.farmSections': {
    en: '{count} Farm Sections',
    hi: '{count} खेत विभाग',
    te: '{count} వ్యవసాయ విభాగాలు',
  },
  'categories.explore': { en: 'Explore harvest', hi: 'उपज देखें', te: 'పంటను చూడండి' },
  'categories.noMarkets': {
    en: 'No markets deliver here yet',
    hi: 'यहाँ अभी कोई बाज़ार डिलीवरी नहीं करता',
    te: 'ఇక్కడికి ఇంకా ఏ మార్కెట్ డెలివరీ చేయడం లేదు',
  },
  'categories.noMarketsHint': {
    en: 'We are opening in new areas all the time.',
    hi: 'हम लगातार नए इलाकों में खुल रहे हैं।',
    te: 'మేము ఎప్పటికప్పుడు కొత్త ప్రాంతాల్లో ప్రారంభిస్తున్నాము.',
  },

  // --- Product card / detail --------------------------------------------------
  'product.add': { en: 'Add', hi: 'जोड़ें', te: 'చేర్చు' },
  'stockAlert.notifyMe': { en: 'Notify me', hi: 'मुझे बताएं', te: 'నాకు తెలియజేయండి' },
  'stockAlert.on': { en: 'Notifying', hi: 'सूचना चालू', te: 'తెలియజేస్తాం' },
  'stockAlert.following': { en: "We'll tell you when it's back in stock.", hi: 'स्टॉक में आने पर हम बताएंगे।', te: 'స్టాక్ వచ్చినప్పుడు మేము తెలియజేస్తాం.' },
  'stockAlert.signIn': { en: 'Sign in to get back-in-stock alerts.', hi: 'स्टॉक अलर्ट के लिए साइन इन करें।', te: 'స్టాక్ అలర్ట్‌ల కోసం సైన్ ఇన్ చేయండి.' },
  'stockAlert.tooMany': { en: 'You are already following 50 items.', hi: 'आप पहले से 50 सामान फ़ॉलो कर रहे हैं।', te: 'మీరు ఇప్పటికే 50 వస్తువులను ఫాలో చేస్తున్నారు.' },
  'stockAlert.failed': { en: 'Could not save. Try again.', hi: 'सेव नहीं हुआ। फिर कोशिश करें।', te: 'సేవ్ కాలేదు. మళ్లీ ప్రయత్నించండి.' },
  'stockAlert.back': { en: '{name} is back in stock!', hi: '{name} फिर से स्टॉक में है!', te: '{name} మళ్లీ స్టాక్‌లో ఉంది!' },
  'product.soldOut': { en: 'Sold Out', hi: 'स्टॉक ख़त्म', te: 'స్టాక్ అయిపోయింది' },
  'product.organic': { en: 'Organic', hi: 'जैविक', te: 'సేంద్రియం' },
  'product.today': { en: 'Today', hi: 'आज', te: 'ఈరోజు' },
  'product.selectWeight': { en: 'Select Weight', hi: 'वज़न चुनें', te: 'బరువు ఎంచుకోండి' },
  'product.baseQuantity': { en: 'Base Quantity:', hi: 'मूल मात्रा:', te: 'ప్రాథమిక పరిమాణం:' },
  'product.mrp': { en: 'M.R.P:', hi: 'एम.आर.पी:', te: 'ఎం.ఆర్.పి:' },
  'product.save': { en: 'Save {percent}%', hi: '{percent}% बचाएँ', te: '{percent}% ఆదా' },
  'product.reviews': {
    en: '({count} ratings from delivered orders)',
    hi: '(डिलीवर हुए ऑर्डर से {count} रेटिंग)',
    te: '(డెలివరీ అయిన ఆర్డర్ల నుండి {count} రేటింగ్‌లు)',
  },
  'product.pesticideFree': { en: '100% Pesticide Free', hi: '100% कीटनाशक मुक्त', te: '100% పురుగుమందులు లేనివి' },
  'product.pesticideFreeSub': { en: 'Lab tested clean harvest', hi: 'लैब में जाँची गई साफ़ उपज', te: 'ల్యాబ్‌లో పరీక్షించిన శుభ్రమైన పంట' },
  'product.fastDelivery': { en: '15-Min Delivery', hi: '15 मिनट डिलीवरी', te: '15 నిమిషాల డెలివరీ' },
  'product.fastDeliverySub': { en: 'Cold chain fresh express', hi: 'कोल्ड चेन फ्रेश एक्सप्रेस', te: 'కోల్డ్ చైన్ ఫ్రెష్ ఎక్స్‌ప్రెస్' },
  'product.storyTitle': { en: 'Harvest Story & Details', hi: 'उपज की कहानी और विवरण', te: 'పంట కథ & వివరాలు' },
  'product.share': { en: 'Share {name}', hi: '{name} साझा करें', te: '{name} షేర్ చేయండి' },
  'product.like': { en: 'Save to wishlist', hi: 'विशलिस्ट में सहेजें', te: 'విష్‌లిస్ట్‌కి సేవ్ చేయండి' },
  'product.unlike': { en: 'Remove from wishlist', hi: 'विशलिस्ट से हटाएँ', te: 'విష్‌లిస్ట్ నుండి తొలగించండి' },
  'product.backTo': { en: 'Back to {category}', hi: '{category} पर वापस', te: '{category}కి వెనుకకు' },
  'product.category': { en: 'Category', hi: 'श्रेणी', te: 'విభాగం' },
  'product.moreFrom': { en: 'More from {category}', hi: '{category} से और', te: '{category} నుండి మరిన్ని' },
  'product.thisSection': { en: 'this section', hi: 'इस विभाग', te: 'ఈ విభాగం' },
  'product.alsoLike': { en: 'You might also like', hi: 'ये भी पसंद आ सकते हैं', te: 'ఇవి కూడా నచ్చవచ్చు' },

  // --- My Orders (CustomerOrders.jsx) ------------------------------------------
  //
  // Order line item names are NOT translated here. A cart line stores the name
  // as it stood when the order was placed, and that record is what the market
  // and the rider packed against — rewriting it per reader would make the
  // customer's copy of an order disagree with everyone else's.
  'orders.title': { en: 'My Orders', hi: 'मेरे ऑर्डर', te: 'నా ఆర్డర్లు' },
  'orders.subtitle': {
    en: 'Track purchases & subscriptions',
    hi: 'ख़रीद और सदस्यता देखें',
    te: 'కొనుగోళ్లు, సబ్‌స్క్రిప్షన్‌లు చూడండి',
  },
  'orders.tabRecent': { en: 'Recent Orders', hi: 'हाल के ऑर्डर', te: 'ఇటీవలి ఆర్డర్లు' },
  'orders.tabScheduled': { en: 'Scheduled Deliveries', hi: 'निर्धारित डिलीवरी', te: 'షెడ్యూల్ చేసిన డెలివరీలు' },
  'orders.scheduledLocked': {
    en: 'Scheduled deliveries are not available right now.',
    hi: 'निर्धारित डिलीवरी अभी उपलब्ध नहीं है।',
    te: 'షెడ్యూల్ చేసిన డెలివరీలు ప్రస్తుతం అందుబాటులో లేవు.',
  },
  'orders.noneTitle': { en: 'No Orders Yet!', hi: 'अभी कोई ऑर्डर नहीं!', te: 'ఇంకా ఆర్డర్లు లేవు!' },
  'orders.noneBody': {
    en: 'You haven’t placed any orders with VegDrop yet. Start exploring fresh produce!',
    hi: 'आपने अभी तक VegDrop पर कोई ऑर्डर नहीं किया। ताज़ी उपज देखना शुरू करें!',
    te: 'మీరు ఇంకా VegDropలో ఏ ఆర్డర్ చేయలేదు. తాజా పంటను చూడటం మొదలుపెట్టండి!',
  },
  'orders.startShopping': { en: 'Start Shopping', hi: 'ख़रीदारी शुरू करें', te: 'కొనుగోలు మొదలుపెట్టండి' },
  'orders.online': { en: 'Online', hi: 'ऑनलाइन', te: 'ఆన్‌లైన్' },
  'orders.orderItems': { en: 'Order Items', hi: 'ऑर्डर की वस्तुएँ', te: 'ఆర్డర్ వస్తువులు' },
  'orders.rateThisOrder': { en: 'How was this order?', hi: 'यह ऑर्डर कैसा रहा?', te: 'ఈ ఆర్డర్ ఎలా ఉంది?' },
  'orders.ratingCommentPlaceholder': { en: 'Tell us more (optional)', hi: 'और बताइए (वैकल्पिक)', te: 'ఇంకా చెప్పండి (ఐచ్ఛికం)' },
  'orders.submitRating': { en: 'Send rating', hi: 'रेटिंग भेजें', te: 'రేటింగ్ పంపండి' },
  'orders.youRated': { en: 'You rated', hi: 'आपकी रेटिंग', te: 'మీ రేటింగ్' },
  'orders.thanksForRating': { en: 'Thanks for rating your order!', hi: 'रेटिंग देने के लिए धन्यवाद!', te: 'రేటింగ్ ఇచ్చినందుకు ధన్యవాదాలు!' },
  'orders.ratingFailed': { en: 'Could not send your rating. Try again.', hi: 'रेटिंग नहीं भेजी जा सकी। फिर कोशिश करें।', te: 'రేటింగ్ పంపలేకపోయాం. మళ్లీ ప్రయత్నించండి.' },
  'issue.report': { en: 'Report a problem', hi: 'समस्या बताएं', te: 'సమస్యను తెలియజేయండి' },
  'issue.whatWentWrong': { en: 'What went wrong?', hi: 'क्या गड़बड़ हुई?', te: 'ఏమి తప్పు జరిగింది?' },
  'issue.kind.missing': { en: 'Item missing', hi: 'सामान नहीं आया', te: 'వస్తువు రాలేదు' },
  'issue.kind.damaged': { en: 'Damaged', hi: 'खराब / टूटा हुआ', te: 'పాడైపోయింది' },
  'issue.kind.wrong_item': { en: 'Wrong item', hi: 'गलत सामान', te: 'తప్పు వస్తువు' },
  'issue.kind.quality': { en: 'Not fresh', hi: 'ताज़ा नहीं', te: 'తాజాగా లేదు' },
  'issue.kind.other': { en: 'Something else', hi: 'कुछ और', te: 'ఇంకేదైనా' },
  'issue.whichItems': { en: 'Which items?', hi: 'कौन से सामान?', te: 'ఏ వస్తువులు?' },
  'issue.notePlaceholder': { en: 'Tell us a little more (optional)', hi: 'थोड़ा और बताएं (वैकल्पिक)', te: 'కొంచెం వివరంగా చెప్పండి (ఐచ్ఛికం)' },
  'issue.noteNeeded': { en: 'Please tell us what went wrong.', hi: 'कृपया बताएं क्या गड़बड़ हुई।', te: 'దయచేసి ఏమి తప్పు జరిగిందో చెప్పండి.' },
  'issue.send': { en: 'Send report', hi: 'रिपोर्ट भेजें', te: 'రిపోర్ట్ పంపండి' },
  'issue.within48h': { en: 'You can report a problem up to 48 hours after delivery.', hi: 'डिलीवरी के 48 घंटे तक समस्या बता सकते हैं।', te: 'డెలివరీ అయిన 48 గంటల వరకు సమస్యను తెలియజేయవచ్చు.' },
  'issue.sent': { en: 'Report sent. We will look into it.', hi: 'रिपोर्ट भेज दी गई। हम देखेंगे।', te: 'రిపోర్ట్ పంపబడింది. మేము పరిశీలిస్తాము.' },
  'issue.failed': { en: 'Could not send the report. Try again.', hi: 'रिपोर्ट नहीं भेज सके। फिर कोशिश करें।', te: 'రిపోర్ట్ పంపలేకపోయాం. మళ్లీ ప్రయత్నించండి.' },
  'issue.windowClosed': { en: 'Problems can only be reported within 48 hours of delivery.', hi: 'समस्या डिलीवरी के 48 घंटे के अंदर ही बताई जा सकती है।', te: 'డెలివరీ అయిన 48 గంటల్లోపే సమస్యను తెలియజేయవచ్చు.' },
  'issue.status.open': { en: 'We are looking into this.', hi: 'हम इसे देख रहे हैं।', te: 'మేము దీన్ని పరిశీలిస్తున్నాము.' },
  'issue.status.resolved': { en: 'Resolved.', hi: 'हल हो गया।', te: 'పరిష్కరించబడింది.' },
  'issue.status.rejected': { en: 'Closed without a refund.', hi: 'बिना रिफंड के बंद किया गया।', te: 'రీఫండ్ లేకుండా మూసివేయబడింది.' },
  'issue.refunded': { en: '₹{amount} refunded to your wallet.', hi: '₹{amount} आपके वॉलेट में लौटाए गए।', te: '₹{amount} మీ వాలెట్‌కు తిరిగి జమ చేయబడింది.' },
  'tracking.eta': { en: 'Arriving in about {minutes} min', hi: 'लगभग {minutes} मिनट में पहुंचेगा', te: 'సుమారు {minutes} నిమిషాల్లో వస్తారు' },
  'tracking.away': { en: '{km} km away', hi: '{km} किमी दूर', te: '{km} కి.మీ దూరంలో' },
  'tracking.waitingGps': { en: 'Your rider is on the way. Waiting for their location…', hi: 'राइडर रास्ते में है। उनकी लोकेशन का इंतज़ार…', te: 'రైడర్ దారిలో ఉన్నారు. వారి లొకేషన్ కోసం ఎదురుచూస్తున్నాం…' },
  'tracking.estimateNote': { en: 'Time is an estimate from distance. Traffic can change it.', hi: 'समय दूरी से अनुमान है। ट्रैफ़िक से बदल सकता है।', te: 'సమయం దూరం ఆధారంగా అంచనా. ట్రాఫిక్ వల్ల మారవచ్చు.' },
  'tip.title': { en: 'Tip your rider', hi: 'राइडर को टिप दें', te: 'రైడర్‌కు టిప్ ఇవ్వండి' },
  'tip.sub': { en: 'Paid from your wallet. 100% goes to the rider.', hi: 'वॉलेट से। पूरी राशि राइडर को जाती है।', te: 'వాలెట్ నుండి. మొత్తం రైడర్‌కే వెళ్తుంది.' },
  'tip.given': { en: 'You tipped ₹{amount}. Thank you!', hi: 'आपने ₹{amount} टिप दी। धन्यवाद!', te: 'మీరు ₹{amount} టిప్ ఇచ్చారు. ధన్యవాదాలు!' },
  'tip.thanks': { en: 'Tip sent to your rider.', hi: 'टिप राइडर को भेज दी गई।', te: 'టిప్ రైడర్‌కు పంపబడింది.' },
  'tip.noBalance': { en: 'Not enough wallet balance. Add money first.', hi: 'वॉलेट में पैसे कम हैं। पहले पैसे जोड़ें।', te: 'వాలెట్‌లో సరిపడా బ్యాలెన్స్ లేదు. ముందు డబ్బు జోడించండి.' },
  'tip.failed': { en: 'Could not send the tip. Try again.', hi: 'टिप नहीं भेज सके। फिर कोशिश करें।', te: 'టిప్ పంపలేకపోయాం. మళ్లీ ప్రయత్నించండి.' },
  'bill.view': { en: 'View bill', hi: 'बिल देखें', te: 'బిల్ చూడండి' },
  'bill.title': { en: 'Bill', hi: 'बिल', te: 'బిల్' },
  'bill.order': { en: 'Order', hi: 'ऑर्डर', te: 'ఆర్డర్' },
  'bill.date': { en: 'Date', hi: 'तारीख', te: 'తేదీ' },
  'bill.subtotal': { en: 'Items total', hi: 'सामान का कुल', te: 'వస్తువుల మొత్తం' },
  'bill.delivery': { en: 'Delivery fee', hi: 'डिलीवरी शुल्क', te: 'డెలివరీ ఛార్జీ' },
  'bill.total': { en: 'Total paid', hi: 'कुल भुगतान', te: 'మొత్తం చెల్లింపు' },
  'bill.paidBy': { en: 'Paid by', hi: 'भुगतान का तरीका', te: 'చెల్లింపు విధానం' },
  'bill.cod': { en: 'Cash on delivery', hi: 'कैश ऑन डिलीवरी', te: 'క్యాష్ ఆన్ డెలివరీ' },
  'bill.wallet': { en: 'VegDrop wallet', hi: 'VegDrop वॉलेट', te: 'VegDrop వాలెట్' },
  'bill.tip': { en: 'Rider tip (separate)', hi: 'राइडर टिप (अलग से)', te: 'రైడర్ టిప్ (వేరుగా)' },
  'bill.notGst': { en: 'This is a receipt, not a GST tax invoice.', hi: 'यह रसीद है, GST टैक्स इनवॉइस नहीं।', te: 'ఇది రసీదు మాత్రమే, GST టాక్స్ ఇన్వాయిస్ కాదు.' },
  'bill.share': { en: 'Share bill', hi: 'बिल शेयर करें', te: 'బిల్ షేర్ చేయండి' },
  'bill.copied': { en: 'Bill copied.', hi: 'बिल कॉपी हो गया।', te: 'బిల్ కాపీ అయింది.' },
  'bill.shareFailed': { en: 'Could not share the bill.', hi: 'बिल शेयर नहीं हो सका।', te: 'బిల్ షేర్ చేయలేకపోయాం.' },
  'bill.close': { en: 'Close', hi: 'बंद करें', te: 'మూసివేయండి' },
  'coupon.title': { en: 'Have a promo code?', hi: 'प्रोमो कोड है?', te: 'ప్రోమో కోడ్ ఉందా?' },
  'coupon.placeholder': { en: 'Enter code', hi: 'कोड डालें', te: 'కోడ్ నమోదు చేయండి' },
  'coupon.apply': { en: 'Apply', hi: 'लगाएं', te: 'వర్తింపజేయండి' },
  'coupon.added': { en: '₹{amount} added to your wallet!', hi: '₹{amount} आपके वॉलेट में जुड़ गए!', te: '₹{amount} మీ వాలెట్‌లో జమ అయింది!' },
  'coupon.invalid': { en: 'That code is not valid.', hi: 'यह कोड मान्य नहीं है।', te: 'ఈ కోడ్ చెల్లదు.' },
  'coupon.used': { en: 'You already used this code.', hi: 'आप यह कोड पहले ही इस्तेमाल कर चुके हैं।', te: 'మీరు ఈ కోడ్‌ను ఇప్పటికే వాడారు.' },
  'coupon.usedUp': { en: 'This code has been fully used.', hi: 'यह कोड पूरा इस्तेमाल हो चुका है।', te: 'ఈ కోడ్ పూర్తిగా వాడబడింది.' },
  'coupon.tooMany': { en: 'Too many tries. Try again later.', hi: 'बहुत ज़्यादा कोशिशें। बाद में कोशिश करें।', te: 'చాలా ప్రయత్నాలు. తర్వాత ప్రయత్నించండి.' },
  'coupon.failed': { en: 'Could not apply the code. Try again.', hi: 'कोड नहीं लग सका। फिर कोशिश करें।', te: 'కోడ్ వర్తించలేదు. మళ్లీ ప్రయత్నించండి.' },
  'orders.reorder': { en: 'Order again', hi: 'फिर से ऑर्डर करें', te: 'మళ్లీ ఆర్డర్ చేయండి' },
  'toast.reorderAdded': {
    en: '{count} items added to your cart at today’s prices.',
    hi: 'आज के दाम पर {count} चीज़ें कार्ट में जोड़ी गईं।',
    te: 'ఈ రోజు ధరలకు {count} వస్తువులు కార్ట్‌లో చేర్చాం.',
  },
  'toast.reorderSome': {
    en: '{count} items added. Not available now: {missing}',
    hi: '{count} चीज़ें जोड़ी गईं। अभी उपलब्ध नहीं: {missing}',
    te: '{count} వస్తువులు చేర్చాం. ఇప్పుడు అందుబాటులో లేవు: {missing}',
  },
  'toast.reorderNone': {
    en: 'None of these items are available here right now.',
    hi: 'इनमें से कोई भी चीज़ अभी यहाँ उपलब्ध नहीं है।',
    te: 'ఇందులో ఏ వస్తువూ ఇప్పుడు ఇక్కడ అందుబాటులో లేదు.',
  },
  'orders.cancel': { en: 'Cancel order', hi: 'ऑर्डर रद्द करें', te: 'ఆర్డర్ రద్దు చేయండి' },
  'orders.sourcingRetry': {
    en: 'Checking another market nearby (try {attempt}).',
    hi: 'पास का दूसरा बाज़ार देखा जा रहा है (प्रयास {attempt})।',
    te: 'దగ్గరలోని మరో మార్కెట్‌ను చూస్తున్నాం (ప్రయత్నం {attempt}).',
  },
  'orders.sourcingFirst': {
    en: 'Finding a stall to fill your order. This usually takes under a minute.',
    hi: 'आपका ऑर्डर पूरा करने के लिए दुकान खोजी जा रही है। इसमें आम तौर पर एक मिनट से कम लगता है।',
    te: 'మీ ఆర్డర్ పూర్తి చేయడానికి దుకాణం వెతుకుతున్నాం. సాధారణంగా నిమిషం లోపే అవుతుంది.',
  },
  'orders.partialAvailable': {
    en: '{available} of {total} items are available here.',
    hi: '{total} में से {available} वस्तुएँ यहाँ उपलब्ध हैं।',
    te: '{total}లో {available} వస్తువులు ఇక్కడ అందుబాటులో ఉన్నాయి.',
  },
  'orders.partialMissing': { en: 'Not available: {items}.', hi: 'उपलब्ध नहीं: {items}।', te: 'అందుబాటులో లేవు: {items}.' },
  'orders.partialSend': { en: 'Send the {count} available', hi: 'उपलब्ध {count} भेजें', te: 'అందుబాటులో ఉన్న {count} పంపండి' },
  'orders.partialRefund': { en: ' · ₹{amount} back', hi: ' · ₹{amount} वापस', te: ' · ₹{amount} తిరిగి' },
  'orders.partialPayLess': { en: ' · pay ₹{amount} less', hi: ' · ₹{amount} कम दें', te: ' · ₹{amount} తక్కువ చెల్లించండి' },
  'orders.partialRetry': {
    en: 'Try another market for everything',
    hi: 'पूरे ऑर्डर के लिए दूसरा बाज़ार आज़माएँ',
    te: 'మొత్తానికి మరో మార్కెట్ ప్రయత్నించండి',
  },
  'orders.packingNote': {
    en: 'Accepted — your order is being packed and can no longer be cancelled.',
    hi: 'स्वीकार — आपका ऑर्डर पैक हो रहा है और अब रद्द नहीं किया जा सकता।',
    te: 'ఆమోదించారు — మీ ఆర్డర్ ప్యాక్ అవుతోంది, ఇక రద్దు చేయలేరు.',
  },
  // Four keys rather than two with a "was/were" placeholder: an English verb
  // slotted into a Hindi or Telugu sentence lands in the wrong place and in the
  // wrong script, and neither language inflects this the way English does.
  'orders.droppedRefundedOne': {
    en: ' {items} could not be sourced and was refunded.',
    hi: ' {items} नहीं मिल सका और उसका पैसा वापस कर दिया गया।',
    te: ' {items} దొరకలేదు, ఆ డబ్బు తిరిగి ఇచ్చేశాం.',
  },
  'orders.droppedRefundedMany': {
    en: ' {items} could not be sourced and were refunded.',
    hi: ' {items} नहीं मिल सके और उनका पैसा वापस कर दिया गया।',
    te: ' {items} దొరకలేదు, ఆ డబ్బు తిరిగి ఇచ్చేశాం.',
  },
  'orders.droppedRemovedOne': {
    en: ' {items} could not be sourced and was removed.',
    hi: ' {items} नहीं मिल सका और उसे हटा दिया गया।',
    te: ' {items} దొరకలేదు, దాన్ని తీసేశాం.',
  },
  'orders.droppedRemovedMany': {
    en: ' {items} could not be sourced and were removed.',
    hi: ' {items} नहीं मिल सके और उन्हें हटा दिया गया।',
    te: ' {items} దొరకలేదు, వాటిని తీసేశాం.',
  },
  'orders.awaitingRider': {
    en: 'Packed and waiting for a rider.',
    hi: 'पैक हो चुका है, राइडर का इंतज़ार है।',
    te: 'ప్యాక్ అయ్యింది, రైడర్ కోసం ఎదురుచూస్తోంది.',
  },
  'orders.collecting': {
    en: 'Your rider is collecting from the stalls.',
    hi: 'आपका राइडर दुकानों से सामान ले रहा है।',
    te: 'మీ రైడర్ దుకాణాల నుండి తీసుకుంటున్నారు.',
  },
  'orders.failedNote': {
    en: 'No stall nearby could fill this one, so it was cancelled and your money refunded. Try a different market.',
    hi: 'पास की कोई दुकान इसे पूरा नहीं कर सकी, इसलिए यह रद्द हो गया और आपका पैसा वापस कर दिया गया। दूसरा बाज़ार आज़माएँ।',
    te: 'దగ్గరలోని ఏ దుకాణమూ దీన్ని పూర్తి చేయలేకపోయింది, కాబట్టి రద్దు చేసి మీ డబ్బు తిరిగి ఇచ్చేశాం. వేరే మార్కెట్ ప్రయత్నించండి.',
  },
  'orders.trackLive': { en: 'Track Your Order Live 🚴', hi: 'अपना ऑर्डर लाइव देखें 🚴', te: 'మీ ఆర్డర్‌ను లైవ్‌లో చూడండి 🚴' },

  // Handover codes. The shop, a stall and the customer are each SHOWN a code;
  // the rider TYPES it. See services/handover.js on the server.
  'handover.pickupTitle': { en: 'Pickup code', hi: 'पिकअप कोड', te: 'పికప్ కోడ్' },
  'handover.deliveryTitle': { en: 'Delivery code', hi: 'डिलीवरी कोड', te: 'డెలివరీ కోడ్' },
  'handover.stallPickupTitle': {
    en: 'Stall {number} pickup code',
    hi: 'स्टॉल {number} पिकअप कोड',
    te: 'స్టాల్ {number} పికప్ కోడ్',
  },
  'handover.shopHint': {
    en: 'Read this to the rider at the counter. Once they enter it, hand the order over.',
    hi: 'काउंटर पर राइडर को यह कोड बताएं। उनके डालते ही ऑर्डर सौंप दें।',
    te: 'కౌంటర్ వద్ద రైడర్‌కు ఈ కోడ్ చెప్పండి. వారు నమోదు చేశాక ఆర్డర్ అప్పగించండి.',
  },
  'handover.stallHint': {
    en: 'Read this to the rider when they collect. Every stall on an order has its own code.',
    hi: 'सामान लेते समय राइडर को यह कोड बताएं। ऑर्डर के हर स्टॉल का अपना कोड होता है।',
    te: 'సామాను తీసుకునేటప్పుడు రైడర్‌కు ఈ కోడ్ చెప్పండి. ఆర్డర్‌లోని ప్రతి స్టాల్‌కు వేరే కోడ్ ఉంటుంది.',
  },
  'handover.deliveryHint': {
    en: 'Share this with your delivery partner only once your order is in your hands.',
    hi: 'यह कोड डिलीवरी पार्टनर को तभी बताएं जब ऑर्डर आपके हाथ में हो।',
    te: 'ఆర్డర్ మీ చేతికి వచ్చాకే ఈ కోడ్‌ను డెలివరీ భాగస్వామికి చెప్పండి.',
  },
  'handover.loading': { en: 'Getting your code…', hi: 'आपका कोड लाया जा रहा है…', te: 'మీ కోడ్ తెస్తోంది…' },
  'handover.loadFailed': { en: 'Could not load the code.', hi: 'कोड लोड नहीं हो सका।', te: 'కోడ్ లోడ్ కాలేదు.' },
  'handover.retry': { en: 'Retry', hi: 'फिर कोशिश करें', te: 'మళ్ళీ ప్రయత్నించండి' },
  'handover.confirmed': {
    en: 'Code confirmed — handed over.',
    hi: 'कोड की पुष्टि हो गई — सौंप दिया गया।',
    te: 'కోడ్ నిర్ధారించబడింది — అప్పగించబడింది.',
  },
  'handover.locked': { en: 'Code locked', hi: 'कोड लॉक हो गया', te: 'కోడ్ లాక్ అయింది' },
  'handover.lockedBody': {
    en: 'The wrong code was entered too many times. Get a new one and read that instead.',
    hi: 'गलत कोड कई बार डाला गया। नया कोड लें और वही बताएं।',
    te: 'తప్పు కోడ్ చాలాసార్లు నమోదు చేశారు. కొత్త కోడ్ తీసుకుని అది చెప్పండి.',
  },
  'handover.newCode': { en: 'New code', hi: 'नया कोड', te: 'కొత్త కోడ్' },
  'handover.reissueFailed': { en: 'Could not issue a new code.', hi: 'नया कोड नहीं बन सका।', te: 'కొత్త కోడ్ ఇవ్వలేకపోయాం.' },
  'handover.triesLeft': {
    en: '{count} wrong tries left before it locks',
    hi: '{count} गलत प्रयास बाकी, फिर यह लॉक हो जाएगा',
    te: 'లాక్ అయ్యే ముందు {count} తప్పు ప్రయత్నాలు మిగిలాయి',
  },
  'handover.askShop': {
    en: 'Ask {name} for the code on their screen.',
    hi: '{name} से उनकी स्क्रीन पर दिखा कोड पूछें।',
    te: '{name} స్క్రీన్‌పై ఉన్న కోడ్ అడగండి.',
  },
  'handover.askCustomer': {
    en: 'Ask {name} for the code in their VegDrop app.',
    hi: '{name} से उनके VegDrop ऐप में दिखा कोड पूछें।',
    te: '{name} VegDrop యాప్‌లో ఉన్న కోడ్ అడగండి.',
  },
  'handover.theShop': { en: 'the shop', hi: 'दुकान', te: 'దుకాణం' },
  'handover.theStall': { en: 'the stall', hi: 'स्टॉल', te: 'స్టాల్' },
  'handover.theCustomer': { en: 'the customer', hi: 'ग्राहक', te: 'కస్టమర్' },
  'handover.confirmPickup': { en: 'Confirm pickup', hi: 'पिकअप पक्का करें', te: 'పికప్ నిర్ధారించండి' },
  'handover.confirmCollection': { en: 'Confirm collection', hi: 'सामान लेना पक्का करें', te: 'సేకరణ నిర్ధారించండి' },
  'handover.confirmDelivery': { en: 'Confirm delivery', hi: 'डिलीवरी पक्की करें', te: 'డెలివరీ నిర్ధారించండి' },
  'handover.entryFailed': { en: 'That did not work. Try again.', hi: 'यह नहीं हुआ। फिर कोशिश करें।', te: 'అది పని చేయలేదు. మళ్ళీ ప్రయత్నించండి.' },
  'handover.err.wrong': {
    en: "That code doesn't match — ask them to read it again. {count} tries left.",
    hi: 'कोड मेल नहीं खाता — उनसे दोबारा पढ़ने को कहें। {count} प्रयास बाकी।',
    te: 'కోడ్ సరిపోలలేదు — మళ్ళీ చదవమని అడగండి. {count} ప్రయత్నాలు మిగిలాయి.',
  },
  'handover.err.locked': {
    en: 'Too many wrong codes. Ask them to tap "New code" and read you the new one.',
    hi: 'बहुत बार गलत कोड। उनसे "नया कोड" दबाकर नया कोड बताने को कहें।',
    te: 'చాలాసార్లు తప్పు కోడ్. "కొత్త కోడ్" నొక్కి కొత్తది చెప్పమని అడగండి.',
  },
  'handover.err.notIssued': {
    en: 'Ask them to open this order in their app — the code appears there.',
    hi: 'उनसे ऐप में यह ऑर्डर खोलने को कहें — कोड वहीं दिखेगा।',
    te: 'వారి యాప్‌లో ఈ ఆర్డర్ తెరవమని అడగండి — కోడ్ అక్కడ కనిపిస్తుంది.',
  },

  // Market fulfilment stages
  'stage.sourcing': { en: 'Finding a stall', hi: 'दुकान खोजी जा रही है', te: 'దుకాణం వెతుకుతోంది' },
  'stage.partial_review': { en: 'Needs your answer', hi: 'आपके जवाब का इंतज़ार', te: 'మీ సమాధానం కావాలి' },
  'stage.packing': { en: 'Being packed', hi: 'पैक हो रहा है', te: 'ప్యాక్ అవుతోంది' },
  'stage.awaiting_rider': { en: 'Ready for pickup', hi: 'पिकअप के लिए तैयार', te: 'పికప్‌కు సిద్ధం' },
  'stage.collecting': { en: 'Rider collecting', hi: 'राइडर ले रहा है', te: 'రైడర్ తీసుకుంటున్నారు' },
  'stage.dispatched': { en: 'On the way', hi: 'रास्ते में', te: 'దారిలో ఉంది' },
  'stage.delivered': { en: 'Delivered', hi: 'पहुँच गया', te: 'డెలివరీ అయ్యింది' },
  'stage.failed': { en: 'Could not fill', hi: 'पूरा नहीं हो सका', te: 'పూర్తి కాలేదు' },
  'stage.cancelled': { en: 'Cancelled', hi: 'रद्द', te: 'రద్దు' },
  'stage.awaitingRiderLong': { en: 'Waiting for a rider', hi: 'राइडर का इंतज़ार', te: 'రైడర్ కోసం ఎదురుచూపు' },
  'stage.hint.sourcing': {
    en: 'Stalls in the market are deciding who can fill this.',
    hi: 'बाज़ार की दुकानें तय कर रही हैं कि इसे कौन पूरा कर सकता है।',
    te: 'దీన్ని ఎవరు పూర్తి చేయగలరో మార్కెట్‌లోని దుకాణాలు నిర్ణయిస్తున్నాయి.',
  },
  'stage.hint.packing': {
    en: 'Your vegetables are being bagged.',
    hi: 'आपकी सब्ज़ियाँ थैले में रखी जा रही हैं।',
    te: 'మీ కూరగాయలను సంచిలో సర్దుతున్నారు.',
  },
  'stage.hint.awaiting_rider': {
    en: 'Packed, and waiting for someone to collect it.',
    hi: 'पैक हो चुका है, कोई लेने आए इसका इंतज़ार है।',
    te: 'ప్యాక్ అయ్యింది, ఎవరైనా తీసుకెళ్లడం కోసం ఎదురుచూపు.',
  },
  'stage.hint.collecting': {
    en: 'A rider is walking the stalls to pick everything up.',
    hi: 'एक राइडर सब कुछ लेने के लिए दुकानों में घूम रहा है।',
    te: 'ఒక రైడర్ అన్నీ తీసుకోవడానికి దుకాణాల్లో తిరుగుతున్నారు.',
  },
  'stage.hint.dispatched': { en: 'It has left the market.', hi: 'यह बाज़ार से निकल चुका है।', te: 'ఇది మార్కెట్ నుండి బయలుదేరింది.' },

  // Scheduled deliveries
  'sched.all': { en: 'All', hi: 'सभी', te: 'అన్నీ' },
  'sched.daily': { en: 'Daily', hi: 'रोज़ाना', te: 'ప్రతిరోజూ' },
  'sched.weekly': { en: 'Weekly', hi: 'साप्ताहिक', te: 'వారానికి' },
  'sched.monthly': { en: 'Monthly', hi: 'मासिक', te: 'నెలకు' },
  'sched.dailyDelivery': { en: '📅 Daily Delivery', hi: '📅 रोज़ाना डिलीवरी', te: '📅 ప్రతిరోజూ డెలివరీ' },
  'sched.weeklyDelivery': { en: '🗓️ Weekly Delivery', hi: '🗓️ साप्ताहिक डिलीवरी', te: '🗓️ వారానికి డెలివరీ' },
  'sched.monthlyDelivery': { en: '📆 Monthly Delivery', hi: '📆 मासिक डिलीवरी', te: '📆 నెలకు డెలివరీ' },
  'sched.generic': { en: 'Scheduled', hi: 'निर्धारित', te: 'షెడ్యూల్ చేసినది' },
  'sched.pickDate': { en: 'Pick Date', hi: 'तारीख़ चुनें', te: 'తేదీ ఎంచుకోండి' },
  'sched.pickDates': { en: 'Pick Dates', hi: 'तारीख़ें चुनें', te: 'తేదీలు ఎంచుకోండి' },
  'sched.hintWeekly': {
    en: 'Select 3 to 7 days for weekly delivery',
    hi: 'साप्ताहिक डिलीवरी के लिए 3 से 7 दिन चुनें',
    te: 'వారానికి డెలివరీ కోసం 3 నుండి 7 రోజులు ఎంచుకోండి',
  },
  'sched.hintMonthly': { en: 'Select at least 15 days', hi: 'कम से कम 15 दिन चुनें', te: 'కనీసం 15 రోజులు ఎంచుకోండి' },
  'sched.hintDaily': {
    en: 'Schedule your cart for delivery',
    hi: 'अपनी टोकरी की डिलीवरी तय करें',
    te: 'మీ బుట్ట డెలివరీని షెడ్యూల్ చేయండి',
  },
  'sched.deliveryDate': { en: 'Delivery Date', hi: 'डिलीवरी की तारीख़', te: 'డెలివరీ తేదీ' },
  'sched.needMoreOne': { en: 'Please select 1 more day.', hi: 'कृपया 1 दिन और चुनें।', te: 'దయచేసి మరో 1 రోజు ఎంచుకోండి.' },
  'sched.needMore': {
    en: 'Please select at least {count} more days.',
    hi: 'कृपया कम से कम {count} दिन और चुनें।',
    te: 'దయచేసి కనీసం మరో {count} రోజులు ఎంచుకోండి.',
  },
  'sched.summaryDays': { en: 'Order Summary ({count} days)', hi: 'ऑर्डर सारांश ({count} दिन)', te: 'ఆర్డర్ సారాంశం ({count} రోజులు)' },
  'sched.summaryOneDay': { en: 'Order Summary (1 day)', hi: 'ऑर्डर सारांश (1 दिन)', te: 'ఆర్డర్ సారాంశం (1 రోజు)' },
  'sched.itemCount': { en: '{count} items', hi: '{count} वस्तुएँ', te: '{count} వస్తువులు' },
  'sched.cartEmpty': { en: 'Your cart is empty.', hi: 'आपकी टोकरी खाली है।', te: 'మీ బుట్ట ఖాళీగా ఉంది.' },
  'sched.cartEmptyHint': {
    en: 'Add items to schedule a delivery.',
    hi: 'डिलीवरी तय करने के लिए वस्तुएँ जोड़ें।',
    te: 'డెలివరీ షెడ్యూల్ చేయడానికి వస్తువులు జోడించండి.',
  },
  'sched.goToStore': { en: 'Go to Store', hi: 'दुकान पर जाएँ', te: 'షాప్‌కు వెళ్లండి' },
  'sched.totalForDays': { en: 'Total for {count} days:', hi: '{count} दिन का कुल:', te: '{count} రోజుల మొత్తం:' },
  'sched.total': { en: 'Total:', hi: 'कुल:', te: 'మొత్తం:' },
  'sched.scheduleDelivery': { en: 'Schedule Delivery', hi: 'डिलीवरी तय करें', te: 'డెలివరీ షెడ్యూల్ చేయండి' },
  'sched.noneAll': { en: 'No Active Schedules', hi: 'कोई सक्रिय शेड्यूल नहीं', te: 'యాక్టివ్ షెడ్యూల్‌లు లేవు' },
  'sched.noneFiltered': { en: 'No {frequency} Schedules', hi: 'कोई {frequency} शेड्यूल नहीं', te: '{frequency} షెడ్యూల్‌లు లేవు' },
  'sched.noneAllBody': {
    en: 'Subscribe to your daily essentials to automate your deliveries!',
    hi: 'रोज़ की ज़रूरतों की सदस्यता लें और डिलीवरी अपने आप होने दें!',
    te: 'రోజువారీ అవసరాలకు సబ్‌స్క్రైబ్ చేసి డెలివరీలను ఆటోమేటిక్ చేసుకోండి!',
  },
  'sched.noneFilteredBody': {
    en: 'You don’t have any {frequency} delivery schedules yet.',
    hi: 'आपके पास अभी कोई {frequency} डिलीवरी शेड्यूल नहीं है।',
    te: 'మీకు ఇంకా ఏ {frequency} డెలివరీ షెడ్యూల్ లేదు.',
  },
  'sched.explore': { en: 'Explore Essentials', hi: 'ज़रूरी सामान देखें', te: 'అవసరమైనవి చూడండి' },
  'sched.existing': { en: 'Existing Schedules', hi: 'मौजूदा शेड्यूल', te: 'ఉన్న షెడ్యూల్‌లు' },
  'sched.active': { en: 'Active', hi: 'सक्रिय', te: 'యాక్టివ్' },
  'sched.paused': { en: 'Paused', hi: 'रुका हुआ', te: 'ఆపివేసినది' },
  'sched.nextDelivery': { en: 'Next Delivery: {date}', hi: 'अगली डिलीवरी: {date}', te: 'తదుపరి డెలివరీ: {date}' },
  'sched.pricedOnDay': { en: 'priced on the day', hi: 'उसी दिन की क़ीमत', te: 'ఆ రోజు ధర ప్రకారం' },
  'sched.subscribedItems': { en: 'Subscribed Items', hi: 'सदस्यता की वस्तुएँ', te: 'సబ్‌స్క్రైబ్ చేసిన వస్తువులు' },
  'sched.item': { en: 'Item', hi: 'वस्तु', te: 'వస్తువు' },
  'sched.pause': { en: 'Pause Delivery', hi: 'डिलीवरी रोकें', te: 'డెలివరీ ఆపండి' },
  'sched.resume': { en: 'Resume Delivery', hi: 'डिलीवरी फिर शुरू करें', te: 'డెలివరీ మళ్లీ మొదలుపెట్టండి' },
  'sched.cancelSubscription': { en: 'Cancel Subscription', hi: 'सदस्यता रद्द करें', te: 'సబ్‌స్క్రిప్షన్ రద్దు చేయండి' },
  'sched.confirmStop': {
    en: 'Stop this repeat delivery? Orders already placed are unaffected.',
    hi: 'यह दोहराई जाने वाली डिलीवरी बंद करें? पहले से किए गए ऑर्डर पर कोई असर नहीं होगा।',
    te: 'ఈ పునరావృత డెలివరీని ఆపాలా? ఇప్పటికే చేసిన ఆర్డర్లపై ఎలాంటి ప్రభావం ఉండదు.',
  },
  'sched.errChange': {
    en: 'Could not change that repeat delivery.',
    hi: 'वह दोहराई जाने वाली डिलीवरी बदली नहीं जा सकी।',
    te: 'ఆ పునరావృత డెలివరీని మార్చలేకపోయాం.',
  },
  'sched.errStop': {
    en: 'Could not stop that repeat delivery.',
    hi: 'वह दोहराई जाने वाली डिलीवरी रोकी नहीं जा सकी।',
    te: 'ఆ పునరావృత డెలివరీని ఆపలేకపోయాం.',
  },
  'sched.maxWeekly': {
    en: 'You can select up to 7 days maximum for a weekly schedule.',
    hi: 'साप्ताहिक शेड्यूल के लिए ज़्यादा से ज़्यादा 7 दिन चुने जा सकते हैं।',
    te: 'వారపు షెడ్యూల్‌కు గరిష్ఠంగా 7 రోజులు మాత్రమే ఎంచుకోగలరు.',
  },
  'sched.maxMonthly': {
    en: 'You can select up to 30 days maximum.',
    hi: 'ज़्यादा से ज़्यादा 30 दिन चुने जा सकते हैं।',
    te: 'గరిష్ఠంగా 30 రోజులు మాత్రమే ఎంచుకోగలరు.',
  },
  'orders.progressTitle': { en: 'Order progress', hi: 'ऑर्डर की प्रगति', te: 'ఆర్డర్ పురోగతి' },
  'orders.progressSub': { en: 'Order #{id} • {name}', hi: 'ऑर्डर #{id} • {name}', te: 'ఆర్డర్ #{id} • {name}' },
  'orders.deliveringTo': { en: 'Delivering to', hi: 'यहाँ डिलीवरी', te: 'ఇక్కడికి డెలివరీ' },

  // What a standing order actually does, in words (services/schedules.js).
  // Weekday names come from `toLocaleDateString`, not a table here — the
  // browser already knows them in every locale and would only go stale if
  // copied.
  'recur.everyDay': { en: 'Every day', hi: 'हर दिन', te: 'ప్రతిరోజూ' },
  'recur.weekly': { en: 'Weekly', hi: 'साप्ताहिक', te: 'వారానికి' },
  'recur.monthly': { en: 'Monthly', hi: 'मासिक', te: 'నెలకు' },
  'recur.everyDays': { en: 'Every {days}', hi: 'हर {days}', te: 'ప్రతి {days}' },
  'recur.monthlyOn': {
    en: 'Monthly on the {days}',
    hi: 'हर महीने {days} को',
    te: 'ప్రతి నెలా {days}న',
  },
  'recur.and': { en: ' and ', hi: ' और ', te: ' మరియు ' },

  // --- Purchase history (AccountHistory.jsx) -----------------------------------
  'history.lifetimeSpent': { en: 'Total Lifetime Spent', hi: 'कुल आजीवन ख़र्च', te: 'మొత్తం జీవితకాల ఖర్చు' },
  'history.totalOrders': { en: 'Total Orders', hi: 'कुल ऑर्डर', te: 'మొత్తం ఆర్డర్లు' },
  'history.itemsPurchased': { en: 'Items Purchased', hi: 'ख़रीदी वस्तुएँ', te: 'కొన్న వస్తువులు' },
  'history.recent': { en: 'Recent Order History', hi: 'हाल का ऑर्डर इतिहास', te: 'ఇటీవలి ఆర్డర్ చరిత్ర' },
  'history.none': { en: 'No orders yet', hi: 'अभी कोई ऑर्डर नहीं', te: 'ఇంకా ఆర్డర్లు లేవు' },
  'history.noneHint': {
    en: 'Your history will appear here once you buy something.',
    hi: 'कुछ ख़रीदते ही आपका इतिहास यहाँ दिखने लगेगा।',
    te: 'మీరు ఏదైనా కొన్న వెంటనే మీ చరిత్ర ఇక్కడ కనిపిస్తుంది.',
  },
  'history.cash': { en: 'Cash', hi: 'नक़द', te: 'నగదు' },
  // The coarse order status, as the server words it.
  'status.Pending': { en: 'Pending', hi: 'लंबित', te: 'పెండింగ్' },
  'status.Preparing': { en: 'Preparing', hi: 'तैयार हो रहा है', te: 'సిద్ధమవుతోంది' },
  'status.OutForDelivery': { en: 'Out for Delivery', hi: 'डिलीवरी के लिए निकला', te: 'డెలివరీకి బయలుదేరింది' },
  'status.Delivered': { en: 'Delivered', hi: 'पहुँच गया', te: 'డెలివరీ అయ్యింది' },
  'status.Cancelled': { en: 'Cancelled', hi: 'रद्द', te: 'రద్దు' },

  // --- Location permission primer (LocationPrimer.jsx) -------------------------
  'primer.title': { en: 'Show shops near you?', hi: 'आपके पास की दुकानें दिखाएँ?', te: 'మీ దగ్గరి దుకాణాలు చూపించమా?' },
  'primer.body': {
    en: 'We use your location only to show the shops and markets that can deliver to you. It is never shared with anyone else.',
    hi: 'हम आपकी लोकेशन सिर्फ़ यह दिखाने के लिए इस्तेमाल करते हैं कि कौन सी दुकानें और बाज़ार आप तक डिलीवरी कर सकते हैं। यह किसी और के साथ कभी साझा नहीं की जाती।',
    te: 'మీకు డెలివరీ చేయగల దుకాణాలు, మార్కెట్లను చూపడానికి మాత్రమే మేము మీ లొకేషన్ వాడతాం. ఇది వేరెవరితోనూ ఎప్పుడూ పంచుకోబడదు.',
  },
  'primer.notNow': { en: 'Not now', hi: 'अभी नहीं', te: 'ఇప్పుడు వద్దు' },
  'primer.allow': { en: 'Allow location', hi: 'लोकेशन की अनुमति दें', te: 'లొకేషన్‌ను అనుమతించండి' },

  // --- Location sheet (LocationRequiredSheet.jsx) -------------------------------
  'locSheet.permissionTitle': {
    en: 'Location permission not enabled',
    hi: 'लोकेशन की अनुमति चालू नहीं है',
    te: 'లొకేషన్ అనుమతి ఆన్‌లో లేదు',
  },
  'locSheet.offTitle': {
    en: 'Device location is off',
    hi: 'डिवाइस की लोकेशन बंद है',
    te: 'పరికరం లొకేషన్ ఆఫ్‌లో ఉంది',
  },
  'locSheet.body': {
    en: 'Please enable location for a better delivery experience.',
    hi: 'बेहतर डिलीवरी अनुभव के लिए कृपया लोकेशन चालू करें।',
    te: 'మెరుగైన డెలివరీ అనుభవం కోసం దయచేసి లొకేషన్ ఆన్ చేయండి.',
  },
  'locSheet.enable': { en: 'Enable device location', hi: 'डिवाइस लोकेशन चालू करें', te: 'పరికరం లొకేషన్ ఆన్ చేయండి' },
  'locSheet.manual': { en: 'Select location manually', hi: 'लोकेशन ख़ुद चुनें', te: 'లొకేషన్‌ను మీరే ఎంచుకోండి' },
  'locSheet.blockedApp': {
    en: 'Turn on Location under Permissions in the Settings page that just opened, then come back.',
    hi: 'अभी खुले सेटिंग्स पेज में Permissions के अंदर Location चालू करें, फिर वापस आएँ।',
    te: 'ఇప్పుడు తెరిచిన సెట్టింగ్స్ పేజీలో Permissions కింద Location ఆన్ చేసి, తిరిగి రండి.',
  },
  'locSheet.blockedBrowser': {
    en: 'Location is blocked for this site. Allow it from the lock icon next to the address bar.',
    hi: 'इस साइट के लिए लोकेशन बंद है। एड्रेस बार के पास ताले वाले आइकन से अनुमति दें।',
    te: 'ఈ సైట్‌కు లొకేషన్ బ్లాక్ అయింది. అడ్రస్ బార్ పక్కన ఉన్న తాళం గుర్తు నుండి అనుమతించండి.',
  },
  'locSheet.stillOff': {
    en: 'Location is still off. You can pick your address on the map instead.',
    hi: 'लोकेशन अब भी बंद है। आप नक्शे पर अपना पता चुन सकते हैं।',
    te: 'లొకేషన్ ఇంకా ఆఫ్‌లో ఉంది. మీరు మ్యాప్‌లో మీ చిరునామా ఎంచుకోవచ్చు.',
  },

  // Picking an address by hand (MapLocationPicker.jsx, manual mode)
  'map.searchPlaceholder': { en: 'Search area, street or pincode', hi: 'इलाक़ा, गली या पिनकोड खोजें', te: 'ప్రాంతం, వీధి లేదా పిన్‌కోడ్ వెతకండి' },
  'map.searchNone': { en: 'No places found. Try a pincode.', hi: 'कोई जगह नहीं मिली। पिनकोड से खोजें।', te: 'ఏ ప్రదేశమూ దొరకలేదు. పిన్‌కోడ్‌తో వెతకండి.' },
  'map.searchFailed': { en: 'Search failed. Check your connection.', hi: 'खोज नहीं हो सकी। कनेक्शन जाँचें।', te: 'వెతకడం విఫలమైంది. కనెక్షన్ చూడండి.' },
  'map.tapToPin': {
    en: 'Search above, or tap the map to drop your pin.',
    hi: 'ऊपर खोजें, या पिन लगाने के लिए नक्शे पर टैप करें।',
    te: 'పైన వెతకండి, లేదా పిన్ పెట్టడానికి మ్యాప్‌పై నొక్కండి.',
  },

  // --- Address picker (MapLocationPicker.jsx) ----------------------------------
  //
  // `place.type` is not here: it is an emoji plus an OpenStreetMap tag value
  // ("🏪 convenience"), and translating one half of a string the map data owns
  // would leave the other half English anyway.
  'map.detecting': { en: 'Getting your exact location...', hi: 'आपकी सटीक लोकेशन ली जा रही है...', te: 'మీ కచ్చితమైన లొకేషన్ తీసుకుంటున్నాం...' },
  'map.allowGps': { en: 'Please allow GPS access if prompted', hi: 'पूछे जाने पर GPS की अनुमति दें', te: 'అడిగితే GPS అనుమతి ఇవ్వండి' },
  'map.redetect': { en: 'Re-detect Location', hi: 'लोकेशन फिर से पता करें', te: 'లొకేషన్ మళ్లీ గుర్తించండి' },
  'map.gpsDenied': {
    en: '⚠️ GPS access denied. Please enable location in your browser settings and tap Re-detect.',
    hi: '⚠️ GPS की अनुमति नहीं मिली। ब्राउज़र सेटिंग्स में लोकेशन चालू करें और "फिर से पता करें" दबाएँ।',
    te: '⚠️ GPS అనుమతి నిరాకరించారు. బ్రౌజర్ సెట్టింగ్‌లలో లొకేషన్ ఆన్ చేసి "మళ్లీ గుర్తించండి" నొక్కండి.',
  },
  'map.exactLocation': { en: 'Your Exact Location', hi: 'आपकी सटीक लोकेशन', te: 'మీ కచ్చితమైన లొకేషన్' },
  'map.fetching': { en: 'Fetching...', hi: 'लिया जा रहा है...', te: 'తీసుకుంటోంది...' },
  'map.fetchingAddress': { en: 'Fetching exact address...', hi: 'सटीक पता लिया जा रहा है...', te: 'కచ్చితమైన చిరునామా తీసుకుంటోంది...' },
  'map.waitingGps': { en: 'Waiting for GPS...', hi: 'GPS का इंतज़ार...', te: 'GPS కోసం ఎదురుచూపు...' },
  'map.nearbyTitle': { en: 'Nearby Markets & Shops', hi: 'पास के बाज़ार और दुकानें', te: 'దగ్గరి మార్కెట్లు & దుకాణాలు' },
  'map.scanning': { en: 'Scanning for nearby markets...', hi: 'पास के बाज़ार खोजे जा रहे हैं...', te: 'దగ్గరి మార్కెట్ల కోసం వెతుకుతోంది...' },
  'map.noneNearby': {
    en: 'No registered markets found nearby.',
    hi: 'पास में कोई रजिस्टर्ड बाज़ार नहीं मिला।',
    te: 'దగ్గరలో నమోదైన మార్కెట్లు దొరకలేదు.',
  },
  'map.noneNearbyHint': {
    en: 'This area may not be mapped on OpenStreetMap yet.',
    hi: 'यह इलाक़ा शायद अभी OpenStreetMap पर दर्ज नहीं है।',
    te: 'ఈ ప్రాంతం బహుశా ఇంకా OpenStreetMapలో నమోదు కాలేదు.',
  },
  'map.distanceAway': { en: '{distance} away', hi: '{distance} दूर', te: '{distance} దూరం' },
  'map.pincodeLabel': { en: 'Verify/Edit Pincode', hi: 'पिनकोड जाँचें/बदलें', te: 'పిన్‌కోడ్ చూడండి/మార్చండి' },
  'map.pincodePlaceholder': { en: 'Enter correct 6-digit Pincode', hi: 'सही 6 अंकों का पिनकोड डालें', te: 'సరైన 6 అంకెల పిన్‌కోడ్ నమోదు చేయండి' },
  'map.confirm': { en: 'Confirm & Deliver Here', hi: 'पक्का करें और यहीं डिलीवरी', te: 'నిర్ధారించి ఇక్కడికే డెలివరీ' },
  'map.addressFailed': { en: 'Could not fetch address.', hi: 'पता नहीं मिल सका।', te: 'చిరునామా తీసుకోలేకపోయాం.' },
  'map.permissionDenied': {
    en: 'Location permission denied. Please enable GPS.',
    hi: 'लोकेशन की अनुमति नहीं मिली। कृपया GPS चालू करें।',
    te: 'లొకేషన్ అనుమతి నిరాకరించారు. దయచేసి GPS ఆన్ చేయండి.',
  },

  // --- Independent shops (NearbyShops.jsx) -------------------------------------
  'shops.nearYou': { en: 'Local shops near you', hi: 'आपके पास की दुकानें', te: 'మీ దగ్గరి స్థానిక దుకాణాలు' },
  'shops.nearbyCount': { en: '{count} nearby', hi: '{count} पास में', te: '{count} దగ్గరలో' },
  'shops.shoppingHere': {
    en: '{km} km away · shopping from here',
    hi: '{km} किमी दूर · यहीं से ख़रीदारी',
    te: '{km} కి.మీ దూరం · ఇక్కడి నుండే కొనుగోలు',
  },
  'shops.buyDirect': {
    en: 'Buy straight from a shop in your area',
    hi: 'अपने इलाक़े की दुकान से सीधे ख़रीदें',
    te: 'మీ ప్రాంతంలోని దుకాణం నుండి నేరుగా కొనండి',
  },
  'shops.tooFar': { en: '{km} km · too far to deliver', hi: '{km} किमी · डिलीवरी के लिए बहुत दूर', te: '{km} కి.మీ · డెలివరీకి చాలా దూరం' },
  'shops.withAddress': { en: '{km} km · {address}', hi: '{km} किमी · {address}', te: '{km} కి.మీ · {address}' },
  'shops.distanceOnly': { en: '{km} km', hi: '{km} किमी', te: '{km} కి.మీ' },

  // Basket coverage. A shop can only take an order it can fill completely, so
  // these say what a shop HAS rather than only how far away it is.
  'shops.canFillCount': {
    en: '{count} can fill your basket',
    hi: '{count} आपकी पूरी टोकरी दे सकती हैं',
    te: '{count} మీ బుట్ట మొత్తం ఇవ్వగలవు',
  },
  'shops.hasWholeBasket': {
    en: 'Has all {total} items · {km} km',
    hi: 'सभी {total} चीज़ें हैं · {km} किमी',
    te: 'మొత్తం {total} వస్తువులు ఉన్నాయి · {km} కి.మీ',
  },
  'shops.hasSomeOfBasket': {
    en: 'Has {covered} of your {total} items',
    hi: 'आपकी {total} में से {covered} चीज़ें हैं',
    te: 'మీ {total} వస్తువులలో {covered} ఉన్నాయి',
  },
  'shops.bestMatch': { en: 'Best match', hi: 'सबसे बेहतर', te: 'ఉత్తమం' },
  'shops.noneCanFill': {
    en: 'No shop has your whole basket',
    hi: 'किसी दुकान के पास पूरी टोकरी नहीं है',
    te: 'ఏ దుకాణంలోనూ మీ బుట్ట మొత్తం లేదు',
  },
  // Points at the market above, which splits one order across several stalls
  // and so can fill a basket no single shop can.
  'shops.noneCanFillHint': {
    en: 'Order from a market instead, or remove an item',
    hi: 'इसके बजाय मंडी से ऑर्डर करें, या कोई चीज़ हटाएँ',
    te: 'బదులుగా మార్కెట్ నుండి ఆర్డర్ చేయండి, లేదా ఒక వస్తువును తీసివేయండి',
  },

  // --- Sign in / sign up (LoginPage.jsx) ---------------------------------------
  //
  // Shared by all three apps, including the role-specific wording. The
  // shopkeeper and delivery panels behind this screen are still English, but
  // the language picker sits on this very card — translating half of what it
  // visibly controls would read as broken rather than as consistent.
  'login.pageLogin': { en: 'Login', hi: 'लॉगिन', te: 'లాగిన్' },
  'login.pageSignUp': { en: 'Sign up', hi: 'साइन अप', te: 'సైన్ అప్' },
  'login.headingWithRole': { en: '{role} {step}', hi: '{role} {step}', te: '{role} {step}' },
  'login.signIn': { en: 'Sign in', hi: 'साइन इन', te: 'సైన్ ఇన్' },
  'login.signInSub': {
    en: 'Confirm your number. No password.',
    hi: 'अपना नंबर पक्का करें। कोई पासवर्ड नहीं।',
    te: 'మీ నంబర్‌ను నిర్ధారించండి. పాస్‌వర్డ్ లేదు.',
  },
  'login.sendUsCode': { en: 'Send us this code', hi: 'हमें यह कोड भेजें', te: 'ఈ కోడ్‌ను మాకు పంపండి' },
  'login.sendUsCodeSub': {
    en: 'Open WhatsApp, hit send, and you’re in.',
    hi: 'WhatsApp खोलें, भेजें दबाएँ, और आप अंदर हैं।',
    te: 'WhatsApp తెరిచి పంపండి నొక్కండి — మీరు లోపలికి వచ్చేస్తారు.',
  },
  'login.sendUsCodeSubRegister': {
    en: 'Open WhatsApp, hit send, and we’ll create your account.',
    hi: 'WhatsApp खोलें, भेजें दबाएँ, और हम आपका खाता बना देंगे।',
    te: 'WhatsApp తెరిచి పంపండి నొక్కండి — మేము మీ ఖాతాను సృష్టిస్తాం.',
  },
  'login.yourNumber': { en: 'Your number', hi: 'आपका नंबर', te: 'మీ నంబర్' },
  'login.enterCode': { en: 'Verify Login', hi: 'लॉगिन सत्यापित करें', te: 'లాగిన్ ధృవీకరించండి' },
  /*
    Matches the Unique Skins reverse-OTP framing: the customer sends US a code
    from the phone that holds their SIM — nothing is delivered to them.
  */
  'login.enterCodeSub': {
    en: 'Send a code from your mobile to finish.',
    hi: 'पूरा करने के लिए अपने मोबाइल से कोड भेजें।',
    te: 'పూర్తి చేయడానికి మీ మొబైల్ నుండి కోడ్ పంపండి.',
  },
  /*
    Code first, reverse OTP as the fallback: the server texts a code, and the
    sign-in screen offers "send us a message" when none was sent or none arrived.
  */
  'login.enterCodeSubSms': {
    en: 'Enter the code we texted you.',
    hi: 'हमारे भेजे गए कोड को दर्ज करें।',
    te: 'మేము పంపిన కోడ్‌ను నమోదు చేయండి.',
  },
  'login.codeSentTo': {
    en: 'We texted a 6-digit code to {destination}.',
    hi: 'हमने {destination} पर 6 अंकों का कोड भेजा है।',
    te: 'మేము {destination} కు 6 అంకెల కోడ్ పంపాము.',
  },
  'login.sendingCode': { en: 'Sending your code…', hi: 'आपका कोड भेज रहे हैं…', te: 'మీ కోడ్ పంపుతున్నాం…' },
  'login.verifyCode': { en: 'Verify', hi: 'सत्यापित करें', te: 'ధృవీకరించండి' },
  'login.resendCode': { en: 'Resend code', hi: 'कोड दोबारा भेजें', te: 'కోడ్ మళ్లీ పంపండి' },
  'login.resendIn': {
    en: 'Resend code in {seconds}s',
    hi: '{seconds} सेकंड में कोड दोबारा भेजें',
    te: '{seconds} సెకన్లలో కోడ్ మళ్లీ పంపండి',
  },
  'login.useReverseInstead': {
    en: 'Didn’t get it? Verify by sending us a message',
    hi: 'कोड नहीं मिला? हमें संदेश भेजकर सत्यापित करें',
    te: 'కోడ్ రాలేదా? మాకు సందేశం పంపి ధృవీకరించండి',
  },
  'login.useCodeInstead': {
    en: 'Text me a code instead',
    hi: 'इसके बजाय मुझे कोड भेजें',
    te: 'బదులుగా నాకు కోడ్ పంపండి',
  },
  'login.tryAgain': { en: 'Try again', hi: 'फिर कोशिश करें', te: 'మళ్లీ ప్రయత్నించండి' },
  'login.errSendCode': {
    en: 'Could not send the code. Please try again.',
    hi: 'कोड नहीं भेज सके। कृपया फिर कोशिश करें।',
    te: 'కోడ్ పంపలేకపోయాం. దయచేసి మళ్లీ ప్రయత్నించండి.',
  },
  'login.createAccount': { en: 'Create account', hi: 'खाता बनाएँ', te: 'ఖాతా సృష్టించండి' },
  /*
    Registration proves the phone and asks for nothing else but a name. It used
    to prove two contacts and this line still asked for both, so it named a
    field the form no longer has.
  */
  'login.createAccountSub': {
    en: 'You’re new here. Just your name and number.',
    hi: 'आप यहाँ नए हैं। बस अपना नाम और नंबर।',
    te: 'మీరు ఇక్కడ కొత్త. మీ పేరు, నంబర్ చాలు.',
  },
  'login.checkMessages': { en: 'Confirm your number', hi: 'अपना नंबर पक्का करें', te: 'మీ నంబర్‌ను నిర్ధారించండి' },
  'login.checkMessagesSub': {
    en: 'Send us the code below from your phone.',
    hi: 'नीचे दिया कोड अपने फ़ोन से हमें भेजें।',
    te: 'కింద ఉన్న కోడ్‌ను మీ ఫోన్ నుండి మాకు పంపండి.',
  },
  'login.shopkeeperHeading': { en: 'Shopkeeper', hi: 'दुकानदार', te: 'దుకాణదారు' },
  'login.shopkeeperTitle': { en: 'Register your stall', hi: 'अपनी दुकान रजिस्टर करें', te: 'మీ దుకాణాన్ని నమోదు చేయండి' },
  // Vendor sign-up is the customer flow plus the bank check — one contact.
  'login.shopkeeperSub': {
    en: 'You’re new here. Your name and number, then a quick account check.',
    hi: 'आप यहाँ नए हैं। अपना नाम और नंबर, फिर एक छोटी खाता जाँच।',
    te: 'మీరు ఇక్కడ కొత్త. మీ పేరు, నంబర్, ఆ తర్వాత చిన్న ఖాతా తనిఖీ.',
  },
  'login.shopkeeperCodesSub': {
    en: 'Confirm your number. You’ll verify your bank account next.',
    hi: 'अपना नंबर पक्का करें। अगला क़दम आपके बैंक खाते की पुष्टि है।',
    te: 'మీ నంబర్‌ను నిర్ధారించండి. తర్వాత మీ బ్యాంక్ ఖాతాను ధృవీకరిస్తారు.',
  },
  'login.deliveryHeading': { en: 'Delivery Agent', hi: 'डिलीवरी एजेंट', te: 'డెలివరీ ఏజెంట్' },
  'login.deliveryTitle': { en: 'Sign up to deliver', hi: 'डिलीवरी के लिए साइन अप करें', te: 'డెలివరీ కోసం సైన్ అప్ చేయండి' },
  'login.deliverySub': {
    en: 'You’re new here. Just your name and number.',
    hi: 'आप यहाँ नए हैं। बस अपना नाम और नंबर।',
    te: 'మీరు ఇక్కడ కొత్త. మీ పేరు, నంబర్ చాలు.',
  },
  'login.deliveryCodesSub': {
    en: 'Confirm your number, and you can go on duty straight away.',
    hi: 'अपना नंबर पक्का करें, और आप तुरंत ड्यूटी पर जा सकते हैं।',
    te: 'మీ నంబర్‌ను నిర్ధారించండి, వెంటనే డ్యూటీలో చేరవచ్చు.',
  },
  'login.identifier': { en: 'Mobile number', hi: 'मोबाइल नंबर', te: 'మొబైల్ నంబర్' },
  'login.rememberMe': {
    en: 'Remember me on this device',
    hi: 'इस डिवाइस पर मुझे याद रखें',
    te: 'ఈ పరికరంలో నన్ను గుర్తుంచుకో',
  },
  'login.checking': { en: 'Checking', hi: 'जाँच रहे हैं', te: 'పరిశీలిస్తోంది' },
  'login.next': { en: 'Next', hi: 'आगे', te: 'తరువాత' },
  'login.sentTo': { en: 'Sent to', hi: 'यहाँ भेजा', te: 'ఇక్కడికి పంపాం' },
  'login.sixDigitCode': { en: 'Six-digit code', hi: 'छह अंकों का कोड', te: 'ఆరు అంకెల కోడ్' },
  'login.verifyAndSignIn': { en: 'Verify and sign in', hi: 'पुष्टि करें और साइन इन करें', te: 'ధృవీకరించి సైన్ ఇన్ చేయండి' },
  'login.twoWays': {
    en: 'We’ll prove this number is yours. That’s the whole of signing up.',
    hi: 'हम साबित करेंगे कि यह नंबर आपका है। साइन अप बस इतना ही है।',
    te: 'ఈ నంబర్ మీదేనని నిరూపిస్తాం. సైన్ అప్ అంతే.',
  },
  'login.reverseOnly': {
    en: 'Confirm your number by sending us a quick WhatsApp or SMS message.',
    hi: 'WhatsApp या SMS से एक छोटा संदेश भेजकर अपना नंबर पक्का करें।',
    te: 'WhatsApp లేదా SMS ద్వారా చిన్న సందేశం పంపి మీ నంబర్‌ను నిర్ధారించండి.',
  },
  'login.yourNumber': { en: 'Your number', hi: 'आपका नंबर', te: 'మీ నంబర్' },
  'login.continue': { en: 'Continue', hi: 'आगे बढ़ें', te: 'కొనసాగండి' },
  'login.whatsappNumber': { en: 'WhatsApp number', hi: 'WhatsApp नंबर', te: 'WhatsApp నంబర్' },
  'login.emailAddress': { en: 'Email address', hi: 'ईमेल पता', te: 'ఇమెయిల్ చిరునామా' },
  'login.yourName': { en: 'Your name', hi: 'आपका नाम', te: 'మీ పేరు' },
  'login.optional': { en: '— optional', hi: '— वैकल्पिक', te: '— ఐచ్ఛికం' },
  'login.sending': { en: 'Sending', hi: 'भेजा जा रहा है', te: 'పంపుతోంది' },
  'login.sendMyCodes': { en: 'Continue', hi: 'आगे बढ़ें', te: 'కొనసాగండి' },
  'login.startOver': { en: 'Start over', hi: 'फिर से शुरू करें', te: 'మళ్లీ మొదలుపెట్టండి' },
  'login.whatsappDown': {
    en: 'WhatsApp could not reach this number. Send us a message instead, or try again in a moment.',
    hi: 'WhatsApp इस नंबर तक नहीं पहुँच सका। इसके बजाय हमें एक संदेश भेजें, या थोड़ी देर बाद कोशिश करें।',
    te: 'WhatsApp ఈ నంబర్‌ను చేరలేకపోయింది. బదులుగా మాకు సందేశం పంపండి, లేదా కాసేపు తర్వాత ప్రయత్నించండి.',
  },
  'login.whatsappLabel': { en: 'WhatsApp', hi: 'WhatsApp', te: 'WhatsApp' },
  'login.emailLabel': { en: 'Email', hi: 'ईमेल', te: 'ఇమెయిల్' },

  // Reverse OTP — the user sends us the code instead of receiving one.
  'login.sendCodeInstead': {
    en: "Didn't get a code? Send us one instead",
    hi: 'कोड नहीं मिला? इसके बजाय हमें एक भेजें',
    te: 'కోడ్ రాలేదా? బదులుగా మాకు ఒకటి పంపండి',
  },
  'login.typeCodeInstead': {
    en: 'Type a code instead',
    hi: 'इसके बजाय कोड टाइप करें',
    te: 'బదులుగా కోడ్ టైప్ చేయండి',
  },
  'login.reversePhoneLabel': {
    en: 'Confirm your number',
    hi: 'अपना नंबर पक्का करें',
    te: 'మీ నంబర్‌ను నిర్ధారించండి',
  },
  'login.reverseVerified': {
    en: 'Number confirmed. Creating your account…',
    hi: 'नंबर पक्का हो गया। आपका खाता बन रहा है…',
    te: 'నంబర్ నిర్ధారించబడింది. మీ ఖాతా సృష్టిస్తున్నాం…',
  },
  'login.errReversePending': {
    en: 'Send us the message from your number first, then continue.',
    hi: 'पहले अपने नंबर से हमें संदेश भेजें, फिर आगे बढ़ें।',
    te: 'ముందుగా మీ నంబర్ నుండి మాకు సందేశం పంపండి, తర్వాత కొనసాగండి.',
  },
  'login.errNetwork': {
    en: 'Could not reach the server. Check your connection and try again.',
    hi: 'सर्वर तक नहीं पहुँच सके। अपना कनेक्शन जाँचें और फिर कोशिश करें।',
    te: 'సర్వర్‌కు చేరలేకపోయాం. మీ కనెక్షన్ చూసి మళ్లీ ప్రయత్నించండి.',
  },
  'login.errContinue': {
    en: 'Could not continue. Please try again.',
    hi: 'आगे नहीं बढ़ सके। कृपया फिर कोशिश करें।',
    te: 'ముందుకు వెళ్లలేకపోయాం. దయచేసి మళ్లీ ప్రయత్నించండి.',
  },
  'login.errAllSix': { en: 'Enter all six digits.', hi: 'सभी छह अंक डालें।', te: 'ఆరు అంకెలూ నమోదు చేయండి.' },
  'login.errExpired': {
    en: 'This sign-in expired. Start again.',
    hi: 'यह साइन-इन समाप्त हो गया। फिर से शुरू करें।',
    te: 'ఈ సైన్-ఇన్ గడువు ముగిసింది. మళ్లీ మొదలుపెట్టండి.',
  },
  'login.errBadCode': {
    en: 'That code did not work. Try again.',
    hi: 'वह कोड काम नहीं आया। फिर कोशिश करें।',
    te: 'ఆ కోడ్ పని చేయలేదు. మళ్లీ ప్రయత్నించండి.',
  },
  'login.errNoDeveloperAccount': {
    en: 'No developer account for this number. Ask an admin to grant access.',
    hi: 'इस नंबर पर डेवलपर खाता नहीं है। एक एडमिन से पहुँच माँगें।',
    te: 'ఈ నంబర్‌కు developer account లేదు. admin access కోసం అడగండి.',
  },
  'login.errNoAdminAccount': {
    en: 'No admin account for this number. Ask a developer to grant access.',
    hi: 'इस नंबर पर एडमिन खाता नहीं है। एक डेवलपर से पहुँच माँगें।',
    te: 'ఈ నంబర్‌కు admin account లేదు. developer access కోసం అడగండి.',
  },
  'login.developerHeading': {
    en: 'Developer',
    hi: 'डेवलपर',
    te: 'Developer',
  },
  'login.adminHeading': {
    en: 'Admin',
    hi: 'एडमिन',
    te: 'Admin',
  },
  'login.errSendCodes': {
    en: 'Could not send the codes. Please try again.',
    hi: 'कोड नहीं भेजे जा सके। कृपया फिर कोशिश करें।',
    te: 'కోడ్‌లను పంపలేకపోయాం. దయచేసి మళ్లీ ప్రయత్నించండి.',
  },
  'login.errOutboundUnavailable': {
    en: 'We could not send a code to your phone right now. Send us the code from WhatsApp instead.',
    hi: 'अभी आपके फ़ोन पर कोड नहीं भेजा जा सका। कृपया WhatsApp से हमें कोड भेजें।',
    te: 'ఇప్పుడు మీ ఫోన్‌కు కోడ్ పంపలేకపోయాం. దయచేసి WhatsApp నుండి మాకు కోడ్ పంపండి.',
  },
  'login.errSixEmail': {
    en: 'Enter all six digits from your email.',
    hi: 'अपने ईमेल वाले सभी छह अंक डालें।',
    te: 'మీ ఇమెయిల్‌లోని ఆరు అంకెలూ నమోదు చేయండి.',
  },
  'login.errSixWhatsapp': {
    en: 'Enter all six digits from WhatsApp.',
    hi: 'WhatsApp वाले सभी छह अंक डालें।',
    te: 'WhatsAppలోని ఆరు అంకెలూ నమోదు చేయండి.',
  },
  'login.errCheckCodes': {
    en: 'That did not work. Check the codes and try again.',
    hi: 'यह काम नहीं आया। कोड जाँचें और फिर कोशिश करें।',
    te: 'అది పని చేయలేదు. కోడ్‌లు చూసి మళ్లీ ప్రయత్నించండి.',
  },

  // --- Toasts and confirmations (App.jsx) --------------------------------------
  //
  // Only the customer-facing ones. The developer and market-owner panels are
  // English throughout, so translating just their toasts would leave a Telugu
  // sentence floating over an English screen.
  //
  // A server error message (`err.message`) is shown as it arrives. It is
  // English, and translating it would mean matching on wording that the server
  // is free to change — the `err.code` branches below exist precisely so the
  // cases worth wording ourselves are keyed on a code instead.
  'toast.signInToSchedule': {
    en: 'Sign in to set up a repeat delivery.',
    hi: 'दोहराई जाने वाली डिलीवरी सेट करने के लिए साइन इन करें।',
    te: 'పునరావృత డెలివరీ పెట్టడానికి సైన్ ఇన్ చేయండి.',
  },
  'toast.basketEmpty': { en: 'Your basket is empty!', hi: 'आपकी टोकरी खाली है!', te: 'మీ బుట్ట ఖాళీగా ఉంది!' },
  'toast.cartEmpty': { en: 'Your cart is empty.', hi: 'आपकी टोकरी खाली है।', te: 'మీ బుట్ట ఖాళీగా ఉంది.' },
  'toast.pickWeekday': {
    en: 'Pick at least one day of the week.',
    hi: 'हफ़्ते का कम से कम एक दिन चुनें।',
    te: 'వారంలో కనీసం ఒక రోజు ఎంచుకోండి.',
  },
  'toast.pickMonthDay': {
    en: 'Pick at least one day of the month.',
    hi: 'महीने का कम से कम एक दिन चुनें।',
    te: 'నెలలో కనీసం ఒక రోజు ఎంచుకోండి.',
  },
  'toast.scheduleCreated': {
    en: '{recurrence} — first delivery {date} 📅',
    hi: '{recurrence} — पहली डिलीवरी {date} 📅',
    te: '{recurrence} — మొదటి డెలివరీ {date} 📅',
  },
  'toast.scheduleFailed': {
    en: 'Could not set up that repeat delivery.',
    hi: 'वह दोहराई जाने वाली डिलीवरी सेट नहीं हो सकी।',
    te: 'ఆ పునరావృత డెలివరీని పెట్టలేకపోయాం.',
  },
  'toast.welcomeBack': { en: 'Welcome back, {name}! 🌿', hi: 'वापसी पर स्वागत है, {name}! 🌿', te: 'మళ్లీ స్వాగతం, {name}! 🌿' },
  'toast.signedOut': { en: 'Signed out. See you soon, {name}! 👋', hi: 'लॉग आउट हो गए। जल्द मिलते हैं, {name}! 👋', te: 'లాగ్ అవుట్ అయ్యారు. త్వరలో కలుద్దాం, {name}! 👋' },
  'toast.confirmLogoutEverywhere': {
    en: 'Sign out on every device?\n\nEvery other phone, tablet and browser signed in to this account will be signed out immediately, and so will this one. Use this if you think someone else has access to your account.',
    hi: 'हर डिवाइस से लॉग आउट करें?\n\nइस खाते में साइन इन हर दूसरा फ़ोन, टैबलेट और ब्राउज़र तुरंत लॉग आउट हो जाएगा, और यह भी। अगर आपको लगता है कि किसी और के पास आपके खाते की पहुँच है तो इसका इस्तेमाल करें।',
    te: 'ప్రతి పరికరం నుండి లాగ్ అవుట్ చేయాలా?\n\nఈ ఖాతాలో సైన్ ఇన్ అయిన ప్రతి ఇతర ఫోన్, టాబ్లెట్, బ్రౌజర్ వెంటనే లాగ్ అవుట్ అవుతాయి, ఇదీ అవుతుంది. మీ ఖాతా వేరొకరికి అందుబాటులో ఉందని అనిపిస్తే దీన్ని వాడండి.',
  },
  'toast.loggedOutEverywhere': {
    en: 'All devices signed out. Sign in again to continue, {name}. 🔒',
    hi: 'सभी डिवाइस लॉग आउट हो गए। जारी रखने के लिए फिर साइन इन करें, {name}। 🔒',
    te: 'అన్ని పరికరాలు లాగ్ అవుట్ అయ్యాయి. కొనసాగించడానికి మళ్లీ సైన్ ఇన్ చేయండి, {name}. 🔒',
  },
  'toast.confirmDeleteAccount': {
    en: '⚠️ Delete your account? Your name, phone number and saved details are removed and you are signed out everywhere. Past orders stay in the shop records. This cannot be undone.',
    hi: '⚠️ अपना खाता मिटाएँ? आपका नाम, फ़ोन नंबर और सेव की गई जानकारी हट जाएगी और हर जगह से साइन आउट हो जाएगा। पुराने ऑर्डर दुकान के रिकॉर्ड में रहेंगे। यह वापस नहीं होगा।',
    te: '⚠️ మీ ఖాతాను తొలగించాలా? మీ పేరు, ఫోన్ నంబర్, సేవ్ చేసిన వివరాలు తొలగిపోతాయి, అన్ని చోట్ల సైన్ అవుట్ అవుతారు. పాత ఆర్డర్లు దుకాణ రికార్డుల్లో ఉంటాయి. ఇది తిరిగి రాదు.',
  },
  'toast.deleteNeedsAdmin': {
    en: 'Staff accounts are closed by the platform team. Contact support.',
    hi: 'स्टाफ़ खाते प्लेटफ़ॉर्म टीम बंद करती है। सहायता से संपर्क करें।',
    te: 'సిబ్బంది ఖాతాలను ప్లాట్‌ఫారమ్ బృందం మూసివేస్తుంది. సపోర్ట్‌ను సంప్రదించండి.',
  },
  'toast.deleteOpenOrders': {
    en: 'You have an order in progress. Delete your account after it is delivered or cancelled.',
    hi: 'आपका एक ऑर्डर चल रहा है। डिलीवर या रद्द होने के बाद खाता मिटाएँ।',
    te: 'మీ ఆర్డర్ ఒకటి జరుగుతోంది. అది డెలివరీ లేదా రద్దు అయ్యాక ఖాతా తొలగించండి.',
  },
  'toast.deleteWalletNotEmpty': {
    en: 'Your wallet still has money. Use it first, then delete your account.',
    hi: 'आपके वॉलेट में अभी पैसे हैं। पहले उन्हें इस्तेमाल करें, फिर खाता मिटाएँ।',
    te: 'మీ వాలెట్‌లో ఇంకా డబ్బు ఉంది. ముందు దాన్ని వాడండి, తర్వాత ఖాతా తొలగించండి.',
  },
  'toast.deleteEarningsPending': {
    en: 'We still owe you earnings. Delete your account after they are paid out.',
    hi: 'आपकी कमाई का भुगतान अभी बाक़ी है। भुगतान के बाद खाता मिटाएँ।',
    te: 'మీకు ఇంకా సంపాదన చెల్లించాల్సి ఉంది. చెల్లింపు అయ్యాక ఖాతా తొలగించండి.',
  },
  'toast.deleteFailed': {
    en: 'Could not delete your account. Please try again.',
    hi: 'आपका खाता मिटाया नहीं जा सका। कृपया फिर कोशिश करें।',
    te: 'మీ ఖాతాను తొలగించలేకపోయాం. దయచేసి మళ్లీ ప్రయత్నించండి.',
  },
  'toast.accountDeleted': {
    en: 'Your account was permanently deleted. 👋',
    hi: 'आपका खाता हमेशा के लिए मिटा दिया गया। 👋',
    te: 'మీ ఖాతా శాశ్వతంగా తొలగించబడింది. 👋',
  },
  'toast.nameAndPhoneRequired': {
    en: 'Name and mobile number are required.',
    hi: 'नाम और मोबाइल नंबर ज़रूरी हैं।',
    te: 'పేరు, మొబైల్ నంబర్ తప్పనిసరి.',
  },
  'toast.profileUpdated': {
    en: 'Profile updated successfully!',
    hi: 'प्रोफ़ाइल सफलतापूर्वक बदल गई!',
    te: 'ప్రొఫైల్ విజయవంతంగా మారింది!',
  },
  'toast.profileUpdateFailed': {
    en: 'Could not update your profile.',
    hi: 'आपकी प्रोफ़ाइल बदली नहीं जा सकी।',
    te: 'మీ ప్రొఫైల్‌ను మార్చలేకపోయాం.',
  },
  'toast.phoneUpdated': {
    en: 'Mobile number updated. Other devices have been signed out. 🔒',
    hi: 'मोबाइल नंबर बदल गया। दूसरे डिवाइस लॉग आउट कर दिए गए। 🔒',
    te: 'మొబైల్ నంబర్ మారింది. ఇతర పరికరాలు లాగ్ అవుట్ అయ్యాయి. 🔒',
  },
  'toast.switchedMarket': {
    en: 'Switched to {market}. Your cart was cleared — prices differ by market.',
    hi: '{market} पर चले गए। आपकी टोकरी ख़ाली कर दी गई — हर बाज़ार की क़ीमतें अलग होती हैं।',
    te: '{market}కి మారారు. మీ బుట్ట ఖాళీ చేశాం — ప్రతి మార్కెట్‌లో ధరలు వేరుగా ఉంటాయి.',
  },
  'toast.switchedShop': {
    en: 'Shopping from {shop}. Your cart was cleared — prices differ by shop.',
    hi: 'अब {shop} से ख़रीदारी। आपकी टोकरी ख़ाली कर दी गई — हर दुकान की क़ीमतें अलग होती हैं।',
    te: 'ఇప్పుడు {shop} నుండి కొనుగోలు. మీ బుట్ట ఖాళీ చేశాం — ప్రతి దుకాణంలో ధరలు వేరుగా ఉంటాయి.',
  },
  'toast.soldOut': { en: '“{name}” is sold out!', hi: '“{name}” का स्टॉक ख़त्म है!', te: '“{name}” స్టాక్ అయిపోయింది!' },
  'toast.alreadyCredited': {
    en: 'This payment was already credited.',
    hi: 'यह भुगतान पहले ही जमा हो चुका है।',
    te: 'ఈ చెల్లింపు ఇప్పటికే జమ అయ్యింది.',
  },
  'toast.walletToppedUp': { en: 'Wallet topped up! 💰', hi: 'वॉलेट रिचार्ज हो गया! 💰', te: 'వాలెట్ రీఛార్జ్ అయ్యింది! 💰' },
  'toast.signInToOrder': {
    en: 'Please sign in to place an order.',
    hi: 'ऑर्डर करने के लिए कृपया साइन इन करें।',
    te: 'ఆర్డర్ చేయడానికి దయచేసి సైన్ ఇన్ చేయండి.',
  },
  'toast.paidChangeToWallet': {
    en: 'Paid ₹{paid}. ₹{change} stays in your VegWallet.',
    hi: '₹{paid} चुकाए। ₹{change} आपके VegWallet में रहेंगे।',
    te: '₹{paid} చెల్లించారు. ₹{change} మీ VegWalletలో ఉంటాయి.',
  },
  'toast.paymentFailed': {
    en: 'Payment failed. Your order was not placed.',
    hi: 'भुगतान नहीं हुआ। आपका ऑर्डर नहीं लगा।',
    te: 'చెల్లింపు జరగలేదు. మీ ఆర్డర్ నమోదు కాలేదు.',
  },
  'toast.orderSourcing': {
    en: 'Order {id} placed! Finding a stall at {market} 🧺',
    hi: 'ऑर्डर {id} लग गया! {market} में दुकान खोजी जा रही है 🧺',
    te: 'ఆర్డర్ {id} నమోదైంది! {market}లో దుకాణం వెతుకుతున్నాం 🧺',
  },
  'toast.orderAccepted': {
    en: 'Order {id} accepted and being packed 🚀',
    hi: 'ऑर्डर {id} स्वीकार हुआ और पैक हो रहा है 🚀',
    te: 'ఆర్డర్ {id} ఆమోదించారు, ప్యాక్ అవుతోంది 🚀',
  },
  'toast.orderPlaced': {
    en: 'Order {id} placed! Estimated delivery: 10 mins 🚀',
    hi: 'ऑर्डर {id} लग गया! अनुमानित डिलीवरी: 10 मिनट 🚀',
    te: 'ఆర్డర్ {id} నమోదైంది! అంచనా డెలివరీ: 10 నిమిషాలు 🚀',
  },
  'toast.noServer': {
    en: 'Could not reach the server. Your order was not placed.',
    hi: 'सर्वर तक नहीं पहुँच सके। आपका ऑर्डर नहीं लगा।',
    te: 'సర్వర్‌కు చేరలేకపోయాం. మీ ఆర్డర్ నమోదు కాలేదు.',
  },
  'toast.marketCannotFill': {
    en: '{market} is not selling one of these today. Try another market.',
    hi: '{market} आज इनमें से एक नहीं बेच रहा। दूसरा बाज़ार आज़माएँ।',
    te: '{market} ఈరోజు వీటిలో ఒకటి అమ్మడం లేదు. వేరే మార్కెట్ ప్రయత్నించండి.',
  },
  'toast.thisMarket': { en: 'This market', hi: 'यह बाज़ार', te: 'ఈ మార్కెట్' },
  'toast.thatMarket': { en: 'That market', hi: 'वह बाज़ार', te: 'ఆ మార్కెట్' },
  'toast.thatShop': { en: 'That shop', hi: 'वह दुकान', te: 'ఆ దుకాణం' },
  'toast.anotherMarket': { en: 'another market', hi: 'दूसरे बाज़ार', te: 'మరో మార్కెట్' },
  'toast.marketClosed': { en: '{market} has closed. Pick another one.', hi: '{market} बंद हो गया। दूसरा चुनें।', te: '{market} మూసేశారు. వేరేది ఎంచుకోండి.' },
  'toast.shopClosed': { en: '{shop} has closed. Pick another one.', hi: '{shop} बंद हो गई। दूसरी चुनें।', te: '{shop} మూసేశారు. వేరేది ఎంచుకోండి.' },
  // Named rather than generic: which shop, and what the customer can do about
  // it. A shop order is all-or-nothing, so there is no partial to fall back on.
  'toast.shopCannotFill': {
    en: '{shop} no longer has everything in your basket. Pick another shop or a market.',
    hi: '{shop} के पास अब आपकी पूरी टोकरी नहीं है। दूसरी दुकान या मंडी चुनें।',
    te: '{shop} వద్ద ఇప్పుడు మీ బుట్ట మొత్తం లేదు. వేరే దుకాణం లేదా మార్కెట్ ఎంచుకోండి.',
  },
  // Ordering from one shop means ordering that shop's own rows, and finding
  // out which they are is a question answered from a point on the map.
  'toast.shopNeedsLocation': {
    en: 'Set your delivery location so we can order from this shop.',
    hi: 'अपनी डिलीवरी जगह चुनें ताकि हम इस दुकान से ऑर्डर कर सकें।',
    te: 'ఈ దుకాణం నుండి ఆర్డర్ చేయడానికి మీ డెలివరీ ప్రాంతాన్ని ఎంచుకోండి.',
  },
  'toast.shopCheckFailed': {
    en: 'Could not check what that shop has in stock. Try again.',
    hi: 'उस दुकान का स्टॉक जाँच नहीं सके। दोबारा कोशिश करें।',
    te: 'ఆ దుకాణం స్టాక్‌ను తనిఖీ చేయలేకపోయాం. మళ్లీ ప్రయత్నించండి.',
  },
  'toast.shopJoinedMarket': {
    en: '{shop} has moved into a market. Pick the market instead.',
    hi: '{shop} अब एक बाज़ार में चली गई है। उसकी जगह बाज़ार चुनें।',
    te: '{shop} ఇప్పుడు ఒక మార్కెట్‌లోకి మారింది. బదులుగా ఆ మార్కెట్ ఎంచుకోండి.',
  },
  'toast.orderFailed': {
    en: 'Could not place your order. Please try again.',
    hi: 'आपका ऑर्डर नहीं लग सका। कृपया फिर कोशिश करें।',
    te: 'మీ ఆర్డర్ నమోదు కాలేదు. దయచేసి మళ్లీ ప్రయత్నించండి.',
  },
  'toast.paymentSafe': {
    en: 'Your payment is safe in your VegWallet. Nothing was lost.',
    hi: 'आपका पैसा आपके VegWallet में सुरक्षित है। कुछ भी नहीं गया।',
    te: 'మీ డబ్బు మీ VegWalletలో సురక్షితంగా ఉంది. ఏమీ పోలేదు.',
  },
  'toast.orderCancelled': {
    en: 'Order cancelled. Any payment has been refunded to your wallet.',
    hi: 'ऑर्डर रद्द हो गया। जो भी भुगतान हुआ था वह आपके वॉलेट में वापस आ गया है।',
    te: 'ఆర్డర్ రద్దైంది. చెల్లించిన డబ్బు మీ వాలెట్‌కు తిరిగి వచ్చింది.',
  },
  'toast.orderLocked': {
    en: 'A stall just accepted your order — it is being packed now.',
    hi: 'एक दुकान ने अभी आपका ऑर्डर ले लिया — यह पैक हो रहा है।',
    te: 'ఒక దుకాణం ఇప్పుడే మీ ఆర్డర్ తీసుకుంది — ఇది ప్యాక్ అవుతోంది.',
  },
  'toast.cancelFailed': {
    en: 'Could not cancel that order.',
    hi: 'वह ऑर्डर रद्द नहीं हो सका।',
    te: 'ఆ ఆర్డర్‌ను రద్దు చేయలేకపోయాం.',
  },
  'toast.partialRefunded': {
    en: 'On its way. ₹{amount} for the unavailable items is back in your wallet.',
    hi: 'रवाना हो गया। जो नहीं मिला उसके ₹{amount} आपके वॉलेट में वापस आ गए हैं।',
    te: 'బయలుదేరింది. దొరకని వస్తువుల ₹{amount} మీ వాలెట్‌కు తిరిగి వచ్చాయి.',
  },
  'toast.partialCod': {
    en: 'On its way. You will only be charged for what arrives.',
    hi: 'रवाना हो गया। जो पहुँचेगा उसी का पैसा लिया जाएगा।',
    te: 'బయలుదేరింది. వచ్చిన వాటికే డబ్బు తీసుకుంటాం.',
  },
  'toast.alreadySorted': {
    en: 'Already sorted — your order is on its way.',
    hi: 'पहले ही तय हो चुका — आपका ऑर्डर रास्ते में है।',
    te: 'ఇప్పటికే పరిష్కారమైంది — మీ ఆర్డర్ దారిలో ఉంది.',
  },
  'toast.updateOrderFailed': {
    en: 'Could not update that order.',
    hi: 'वह ऑर्डर बदला नहीं जा सका।',
    te: 'ఆ ఆర్డర్‌ను మార్చలేకపోయాం.',
  },
  'toast.lookingElsewhere': {
    en: 'Looking in {market} for the full order.',
    hi: 'पूरे ऑर्डर के लिए {market} में देखा जा रहा है।',
    te: 'పూర్తి ఆర్డర్ కోసం {market}లో చూస్తున్నాం.',
  },
  'toast.noOtherMarket': {
    en: 'No other market nearby has the rest. Send what is available, or cancel.',
    hi: 'बाक़ी सामान पास के किसी दूसरे बाज़ार में नहीं है। जो उपलब्ध है वह भेजें, या रद्द करें।',
    te: 'మిగిలినవి దగ్గరలోని మరే మార్కెట్‌లోనూ లేవు. అందుబాటులో ఉన్నవి పంపండి, లేదా రద్దు చేయండి.',
  },
  'toast.orderMovedOn': {
    en: 'That order has already moved on.',
    hi: 'वह ऑर्डर आगे बढ़ चुका है।',
    te: 'ఆ ఆర్డర్ ఇప్పటికే ముందుకు వెళ్లిపోయింది.',
  },
  'toast.retryFailed': {
    en: 'Could not try another market.',
    hi: 'दूसरा बाज़ार आज़माया नहीं जा सका।',
    te: 'మరో మార్కెట్‌ను ప్రయత్నించలేకపోయాం.',
  },
  'toast.itemGone': {
    en: 'That item is no longer available.',
    hi: 'वह वस्तु अब उपलब्ध नहीं है।',
    te: 'ఆ వస్తువు ఇక అందుబాటులో లేదు.',
  },
  'toast.linkCopied': {
    en: 'Link copied — paste it anywhere to share this item.',
    hi: 'लिंक कॉपी हो गया — इसे कहीं भी चिपकाकर यह वस्तु साझा करें।',
    te: 'లింక్ కాపీ అయ్యింది — ఎక్కడైనా పేస్ట్ చేసి ఈ వస్తువును షేర్ చేయండి.',
  },
  'toast.shareFailed': {
    en: 'Could not share this item.',
    hi: 'यह वस्तु साझा नहीं हो सकी।',
    te: 'ఈ వస్తువును షేర్ చేయలేకపోయాం.',
  },

  'toast.appLinkCopied': {
    en: 'Link copied — paste it anywhere to share VegDrop.',
    hi: 'लिंक कॉपी हो गया — इसे कहीं भी चिपकाकर VegDrop साझा करें।',
    te: 'లింక్ కాపీ అయ్యింది — ఎక్కడైనా పేస్ట్ చేసి VegDrop షేర్ చేయండి.',
  },
  'toast.appShareFailed': {
    en: 'Could not share the app.',
    hi: 'ऐप साझा नहीं हो सकी।',
    te: 'యాప్‌ను షేర్ చేయలేకపోయాం.',
  },

  // --- VegWallet (WalletModal.jsx) ---------------------------------------------
  //
  // A ledger row's `label` and `note` are NOT here. They arrive from the server
  // already worded ("Order VD-1043 payment"), so translating them means adding
  // keys server-side and sending one — not guessing at the wording client-side.
  'wallet.availableBalance': { en: 'Available Balance', hi: 'उपलब्ध बैलेंस', te: 'అందుబాటులో ఉన్న బ్యాలెన్స్' },
  'wallet.addMoney': { en: 'Add Money', hi: 'पैसे जोड़ें', te: 'డబ్బు జోడించండి' },
  'wallet.history': { en: 'History', hi: 'इतिहास', te: 'చరిత్ర' },
  'wallet.recent': { en: 'Recent Transactions', hi: 'हाल के लेन-देन', te: 'ఇటీవలి లావాదేవీలు' },
  'wallet.noTransactions': { en: 'No transactions yet.', hi: 'अभी कोई लेन-देन नहीं।', te: 'ఇంకా లావాదేవీలు లేవు.' },
  'wallet.balShort': { en: 'Bal ₹{amount}', hi: 'बैलेंस ₹{amount}', te: 'బ్యాలెన్స్ ₹{amount}' },
  'wallet.balanceAfter': { en: 'Balance ₹{amount}', hi: 'बैलेंस ₹{amount}', te: 'బ్యాలెన్స్ ₹{amount}' },
  'wallet.backToWallet': { en: 'Back to Wallet', hi: 'वॉलेट पर वापस', te: 'వాలెట్‌కి వెనుకకు' },
  'wallet.rechargeTitle': { en: 'Recharge Wallet', hi: 'वॉलेट रिचार्ज', te: 'వాలెట్ రీఛార్జ్' },
  'wallet.rechargeSub': {
    en: 'Enter amount to add via secure checkout',
    hi: 'सुरक्षित चेकआउट से जोड़ने के लिए राशि डालें',
    te: 'సురక్షిత చెక్అవుట్ ద్వారా జోడించడానికి మొత్తాన్ని నమోదు చేయండి',
  },
  'wallet.amountLabel': { en: 'Amount (₹)', hi: 'राशि (₹)', te: 'మొత్తం (₹)' },
  'wallet.quickSelect': { en: 'Quick Select Amount', hi: 'तुरंत राशि चुनें', te: 'త్వరిత మొత్తం ఎంపిక' },
  'wallet.payViaUpi': { en: 'Pay via UPI app', hi: 'UPI ऐप से भुगतान', te: 'UPI యాప్ ద్వారా చెల్లించండి' },
  'wallet.secured': {
    en: 'Secured by Razorpay • Min ₹10 • Max ₹50,000',
    hi: 'Razorpay से सुरक्षित • कम से कम ₹10 • ज़्यादा से ज़्यादा ₹50,000',
    te: 'Razorpay ద్వారా సురక్షితం • కనిష్ఠం ₹10 • గరిష్ఠం ₹50,000',
  },
  'wallet.waiting': { en: 'Waiting for payment…', hi: 'भुगतान का इंतज़ार…', te: 'చెల్లింపు కోసం వేచి ఉంది…' },
  'wallet.addAmount': { en: 'Add ₹{amount}', hi: '₹{amount} जोड़ें', te: '₹{amount} జోడించండి' },
  'wallet.otherMethods': {
    en: 'Card, netbanking & more',
    hi: 'कार्ड, नेटबैंकिंग और अन्य',
    te: 'కార్డ్, నెట్‌బ్యాంకింగ్ & మరిన్ని',
  },
  'wallet.historyTitle': { en: 'Transaction History', hi: 'लेन-देन इतिहास', te: 'లావాదేవీల చరిత్ర' },
  'wallet.enterAmount': { en: 'Enter an amount to add.', hi: 'जोड़ने के लिए राशि डालें।', te: 'జోడించాల్సిన మొత్తాన్ని నమోదు చేయండి.' },
  'wallet.minTopUp': { en: 'The smallest top-up is ₹10.', hi: 'सबसे कम रिचार्ज ₹10 है।', te: 'కనీస రీఛార్జ్ ₹10.' },
  'wallet.maxTopUp': { en: 'The largest top-up is ₹50,000.', hi: 'सबसे ज़्यादा रिचार्ज ₹50,000 है।', te: 'గరిష్ఠ రీఛార్జ్ ₹50,000.' },
  'wallet.cancelled': {
    en: 'Payment was cancelled. Nothing was charged.',
    hi: 'भुगतान रद्द हो गया। कुछ भी नहीं कटा।',
    te: 'చెల్లింపు రద్దైంది. ఏమీ కట్ కాలేదు.',
  },
  'wallet.unconfirmed': {
    en: 'We could not confirm the payment. If you were charged it will appear in your balance shortly.',
    hi: 'हम भुगतान की पुष्टि नहीं कर सके। अगर पैसे कटे हैं तो वे जल्द ही आपके बैलेंस में दिखेंगे।',
    te: 'చెల్లింపును నిర్ధారించలేకపోయాం. డబ్బు కట్ అయితే త్వరలో మీ బ్యాలెన్స్‌లో కనిపిస్తుంది.',
  },

  // --- Category detail (CategoryDetailView.jsx) --------------------------------
  'categoryView.items': { en: '{count} Items', hi: '{count} वस्तुएँ', te: '{count} వస్తువులు' },
  'categoryView.itemOne': { en: '1 Item', hi: '1 वस्तु', te: '1 వస్తువు' },
  'categoryView.freshHarvest': { en: 'Fresh Harvest', hi: 'ताज़ी उपज', te: 'తాజా పంట' },
  'categoryView.farmFresh': { en: '100% Farm Fresh', hi: '100% खेत से ताज़ा', te: '100% పొలం నుండి తాజా' },
  'categoryView.blurb': {
    en: 'Handpicked daily fresh produce directly from local organic farms',
    hi: 'स्थानीय जैविक खेतों से सीधे, रोज़ हाथ से चुनी ताज़ी उपज',
    te: 'స్థానిక సేంద్రియ పొలాల నుండి నేరుగా, ప్రతిరోజూ చేతితో ఎంచిన తాజా పంట',
  },
  'categoryView.searchIn': {
    en: 'Search in {category}...',
    hi: '{category} में खोजें...',
    te: '{category}లో వెతకండి...',
  },
  'categoryView.mostPopular': { en: 'Most Popular', hi: 'सबसे लोकप्रिय', te: 'అత్యంత ప్రసిద్ధం' },
  'categoryView.noneMatching': {
    en: 'No items found in this section matching your filter.',
    hi: 'इस विभाग में आपके फ़िल्टर से मेल खाती कोई वस्तु नहीं मिली।',
    te: 'ఈ విభాగంలో మీ ఫిల్టర్‌కు సరిపోయే వస్తువులు దొరకలేదు.',
  },
  'product.harvestDetails': { en: 'Harvest Details', hi: 'उपज विवरण', te: 'పంట వివరాలు' },
  'product.certifiedOrganic': {
    en: '100% Certified Organic',
    hi: '100% प्रमाणित जैविक',
    te: '100% ధృవీకరించిన సేంద్రియం',
  },
  'product.decrease': { en: 'Decrease', hi: 'घटाएँ', te: 'తగ్గించు' },
  'product.increase': { en: 'Increase', hi: 'बढ़ाएँ', te: 'పెంచు' },
  'product.decreaseQty': { en: 'Decrease quantity', hi: 'मात्रा घटाएँ', te: 'పరిమాణం తగ్గించు' },
  'product.increaseQty': { en: 'Increase quantity', hi: 'मात्रा बढ़ाएँ', te: 'పరిమాణం పెంచు' },
  'product.storyBody': {
    en: 'Freshly harvested from organic partner farms in Ooty and Nilgiri hills. Grown using sustainable composting without chemical pesticides. Rich in essential vitamins, minerals, and natural antioxidants.',
    hi: 'ऊटी और नीलगिरि की पहाड़ियों के जैविक साझेदार खेतों से ताज़ा तोड़ी गई उपज। रासायनिक कीटनाशकों के बिना, टिकाऊ खाद से उगाई गई। ज़रूरी विटामिन, खनिज और प्राकृतिक एंटीऑक्सीडेंट से भरपूर।',
    te: 'ఊటీ, నీలగిరి కొండల్లోని సేంద్రియ భాగస్వామ్య పొలాల నుండి తాజాగా కోసినవి. రసాయన పురుగుమందులు లేకుండా, స్థిరమైన కంపోస్టుతో పండించినవి. అవసరమైన విటమిన్లు, ఖనిజాలు, సహజ యాంటీఆక్సిడెంట్లు సమృద్ధిగా ఉన్నాయి.',
  },

  // --- The stall's own photo of the produce (ProductDetailView) ----------------
  'freshPhoto.title': {
    en: 'Photographed at the market',
    hi: 'बाज़ार में ली गई तस्वीर',
    te: 'మార్కెట్‌లో తీసిన ఫోటో',
  },
  'freshPhoto.alt': {
    en: 'The produce currently on the stall',
    hi: 'दुकान पर अभी रखी उपज',
    te: 'ప్రస్తుతం దుకాణంలో ఉన్న పంట',
  },
  'freshPhoto.caption': {
    en: 'Taken {age} by a stall in this market — not a catalogue picture.',
    hi: 'इस बाज़ार की एक दुकान ने {age} ली — यह कैटलॉग की तस्वीर नहीं है।',
    te: 'ఈ మార్కెట్‌లోని ఒక దుకాణం {age} తీసింది — ఇది కేటలాగ్ ఫోటో కాదు.',
  },
  'freshPhoto.ageToday': { en: 'today', hi: 'आज', te: 'ఈరోజు' },
  'freshPhoto.ageMinutes': {
    en: '{count} minutes ago',
    hi: '{count} मिनट पहले',
    te: '{count} నిమిషాల క్రితం',
  },
  'freshPhoto.ageHourOne': { en: '1 hour ago', hi: '1 घंटा पहले', te: '1 గంట క్రితం' },
  'freshPhoto.ageHours': { en: '{count} hours ago', hi: '{count} घंटे पहले', te: '{count} గంటల క్రితం' },
  'freshPhoto.ageYesterday': { en: 'yesterday', hi: 'कल', te: 'నిన్న' },

  // --- Basket (CartModal.jsx) -------------------------------------------------
  'cart.title': { en: 'Your Basket ({count})', hi: 'आपकी टोकरी ({count})', te: 'మీ బుట్ట ({count})' },
  'cart.empty': { en: 'Your basket is empty.', hi: 'आपकी टोकरी खाली है।', te: 'మీ బుట్ట ఖాళీగా ఉంది.' },
  'cart.subtotal': { en: 'Subtotal', hi: 'उप-योग', te: 'ఉప మొత్తం' },
  'cart.deliveryFee': { en: 'Delivery Fee', hi: 'डिलीवरी शुल्क', te: 'డెలివరీ ఛార్జీ' },
  'cart.free': { en: 'FREE', hi: 'मुफ़्त', te: 'ఉచితం' },
  'cart.grandTotal': { en: 'Grand Total', hi: 'कुल योग', te: 'మొత్తం' },
  'cart.deliveringTo': { en: 'Delivering to', hi: 'यहाँ डिलीवरी', te: 'ఇక్కడికి డెలివరీ' },
  'cart.noAddress': { en: 'No delivery address yet', hi: 'अभी कोई डिलीवरी पता नहीं', te: 'ఇంకా డెలివరీ చిరునామా లేదు' },
  'cart.noAddressHint': {
    en: 'Set one from the address bar at the top of the shop.',
    hi: 'दुकान के ऊपर पता बार से इसे सेट करें।',
    te: 'షాప్ పైన ఉన్న చిరునామా బార్ నుండి దీన్ని పెట్టండి.',
  },
  'cart.selectPayment': { en: 'Select Payment Method', hi: 'भुगतान का तरीका चुनें', te: 'చెల్లింపు విధానం ఎంచుకోండి' },
  'cart.cod': { en: 'Cash on Delivery', hi: 'डिलीवरी पर नकद', te: 'డెలివరీ సమయంలో నగదు' },
  'cart.codSub': { en: 'Pay at Doorstep', hi: 'घर पर भुगतान करें', te: 'ఇంటి వద్ద చెల్లించండి' },
  'cart.walletBalance': { en: 'Bal: ₹{amount}', hi: 'शेष: ₹{amount}', te: 'బ్యాలెన్స్: ₹{amount}' },
  'cart.placeOrder': { en: 'Place Order • ₹{total} ({method})', hi: 'ऑर्डर करें • ₹{total} ({method})', te: 'ఆర్డర్ చేయండి • ₹{total} ({method})' },
  'cart.payWith': { en: 'Pay ₹{amount} • {method}', hi: '₹{amount} चुकाएँ • {method}', te: '₹{amount} చెల్లించండి • {method}' },
  'cart.waitingPayment': { en: 'Waiting for payment…', hi: 'भुगतान का इंतज़ार…', te: 'చెల్లింపు కోసం వేచి ఉంది…' },
  'cart.cannotPlace': { en: 'Cannot place this order yet', hi: 'यह ऑर्डर अभी नहीं हो सकता', te: 'ఈ ఆర్డర్ ఇంకా చేయలేరు' },
  'cart.confirmed': { en: 'Order Confirmed!', hi: 'ऑर्डर पक्का!', te: 'ఆర్డర్ ఖరారైంది!' },
  'cart.confirmedSub': {
    en: 'Your fresh produce will be delivered to your doorstep in 15-20 minutes.',
    hi: 'आपकी ताज़ी उपज 15-20 मिनट में आपके घर पहुँचेगी।',
    te: 'మీ తాజా ఉత్పత్తులు 15-20 నిమిషాల్లో మీ ఇంటికి చేరుతాయి.',
  },
  'cart.paidVia': { en: 'Paid via {method}', hi: '{method} से भुगतान', te: '{method} ద్వారా చెల్లించారు' },
  'cart.removeItem': { en: 'Remove entirely', hi: 'पूरी तरह हटाएँ', te: 'పూర్తిగా తొలగించు' },
  'cart.each': { en: '₹{price} each', hi: '₹{price} प्रति', te: 'ఒక్కొక్కటి ₹{price}' },
  'cart.billDetails': { en: 'Bill details', hi: 'बिल विवरण', te: 'బిల్లు వివరాలు' },
  'cart.freeDeliveryProgress': {
    en: 'Add ₹{amount} more for free delivery',
    hi: 'मुफ़्त डिलीवरी के लिए ₹{amount} और जोड़ें',
    te: 'ఉచిత డెలివరీ కోసం మరో ₹{amount} జోడించండి',
  },
  'cart.freeDeliveryEarned': {
    en: 'Free delivery unlocked',
    hi: 'मुफ़्त डिलीवरी मिल गई',
    te: 'ఉచిత డెలివరీ లభించింది',
  },
  'cart.emptySub': {
    en: 'Add some fresh produce and it will show up here.',
    hi: 'कुछ ताज़ा सामान जोड़ें, वह यहाँ दिखेगा।',
    te: 'కొన్ని తాజా సరుకులు జోడించండి, ఇక్కడ కనిపిస్తాయి.',
  },

  // --- Search (SearchResultsView / SearchSuggestions) -------------------------
  'search.resultsFor': { en: 'Results for “{query}”', hi: '“{query}” के परिणाम', te: '“{query}” ఫలితాలు' },
  'search.itemCount': { en: '{count} Items', hi: '{count} वस्तुएँ', te: '{count} వస్తువులు' },
  'search.refine': { en: 'Refine your search', hi: 'खोज को सीमित करें', te: 'వెతుకులాటను మెరుగుపరచండి' },
  'search.showing': { en: 'Showing {count} products', hi: '{count} उत्पाद दिख रहे हैं', te: '{count} ఉత్పత్తులు చూపిస్తోంది' },
  'search.sort': { en: 'Sort results', hi: 'परिणाम क्रमबद्ध करें', te: 'ఫలితాలను క్రమబద్ధీకరించు' },
  'search.bestMatch': { en: 'Best Match', hi: 'सबसे मिलता-जुलता', te: 'ఉత్తమ సరిపోలిక' },
  'search.priceLowHigh': { en: 'Price: Low to High', hi: 'क़ीमत: कम से ज़्यादा', te: 'ధర: తక్కువ నుండి ఎక్కువ' },
  'search.priceHighLow': { en: 'Price: High to Low', hi: 'क़ीमत: ज़्यादा से कम', te: 'ధర: ఎక్కువ నుండి తక్కువ' },
  'search.topRated': { en: 'Top Rated', hi: 'सबसे बढ़िया रेटिंग', te: 'అత్యుత్తమ రేటింగ్' },
  'search.seeAll': { en: 'See all matches', hi: 'सभी परिणाम देखें', te: 'అన్ని ఫలితాలు చూడండి' },
  'search.searchFor': { en: 'Search for', hi: 'खोजें', te: 'వెతకండి' },
  'search.section': { en: 'Section · {count} items', hi: 'विभाग · {count} वस्तुएँ', te: 'విభాగం · {count} వస్తువులు' },
  'search.options': { en: '{count} options', hi: '{count} विकल्प', te: '{count} ఎంపికలు' },
  'search.suggestions': { en: 'Search suggestions', hi: 'खोज सुझाव', te: 'వెతుకులాట సూచనలు' },
  'search.wholeShop': {
    en: 'Search the whole shop...',
    hi: 'पूरी दुकान में खोजें...',
    te: 'షాప్ అంతటా వెతకండి...',
  },
  'search.organic': { en: 'Organic', hi: 'जैविक', te: 'సేంద్రియం' },
  'search.itemOne': { en: '1 Item', hi: '1 वस्तु', te: '1 వస్తువు' },
  'search.showingOne': { en: 'Showing 1 product', hi: '1 उत्पाद दिख रहा है', te: '1 ఉత్పత్తి చూపిస్తోంది' },
  'search.nothingMatching': {
    en: 'Nothing matching “{query}”',
    hi: '“{query}” से कुछ नहीं मिला',
    te: '“{query}”కి ఏమీ దొరకలేదు',
  },
  'search.tryWithoutOrganic': {
    en: 'Try turning off the Organic filter, or search for something else.',
    hi: 'जैविक फ़िल्टर हटाकर देखें, या कुछ और खोजें।',
    te: 'సేంద్రియ ఫిల్టర్ తీసేసి చూడండి, లేదా వేరే ఏదైనా వెతకండి.',
  },
  'search.checkSpelling': {
    en: 'Check the spelling, or try a shorter word.',
    hi: 'वर्तनी जाँचें, या छोटा शब्द आज़माएँ।',
    te: 'స్పెల్లింగ్ చూడండి, లేదా చిన్న పదం ప్రయత్నించండి.',
  },

  // --- Rewards & spin wheel ---------------------------------------------------
  'rewards.title': { en: 'Rewards', hi: 'इनाम', te: 'రివార్డులు' },
  'rewards.tokensEarned': { en: 'Reward Tokens Earned', hi: 'कमाए गए टोकन', te: 'సంపాదించిన టోకెన్లు' },
  'rewards.tokens': { en: 'tokens', hi: 'टोकन', te: 'టోకెన్లు' },
  'rewards.countedSpend': { en: 'Counted Spend', hi: 'गिना गया ख़र्च', te: 'లెక్కించిన ఖర్చు' },
  'rewards.earningOrders': { en: 'Earning Orders', hi: 'कमाई वाले ऑर्डर', te: 'సంపాదన ఆర్డర్లు' },
  'rewards.howYouEarn': { en: 'How you earn', hi: 'आप कैसे कमाते हैं', te: 'మీరు ఎలా సంపాదిస్తారు' },
  'rewards.tokenHistory': { en: 'Token History', hi: 'टोकन इतिहास', te: 'టోకెన్ చరిత్ర' },
  'rewards.noTokens': { en: 'No tokens yet', hi: 'अभी कोई टोकन नहीं', te: 'ఇంకా టోకెన్లు లేవు' },
  'rewards.tokenOne': { en: 'token', hi: 'टोकन', te: 'టోకెన్' },
  // One sentence rather than the English original's bolded fragments. The bold
  // could only be kept by splitting the sentence at fixed points, and the point
  // those numbers fall at is different in each language.
  'rewards.rule': {
    en: 'Every ₹{rupees} in a single order earns you {tokens} tokens. Tokens are counted per order, so a bigger basket earns more than the same total split up. Cancelled orders don’t earn.',
    hi: 'एक ही ऑर्डर में हर ₹{rupees} पर {tokens} टोकन मिलते हैं। टोकन हर ऑर्डर के हिसाब से गिने जाते हैं, इसलिए एक बड़ी टोकरी उतने ही कुल ख़र्च को बाँटने से ज़्यादा कमाती है। रद्द ऑर्डर पर कुछ नहीं मिलता।',
    te: 'ఒకే ఆర్డర్‌లో ప్రతి ₹{rupees}కి {tokens} టోకెన్లు వస్తాయి. టోకెన్లు ఆర్డర్ వారీగా లెక్కిస్తారు, కాబట్టి ఒకే మొత్తాన్ని విడగొట్టడం కంటే పెద్ద బుట్టకే ఎక్కువ వస్తాయి. రద్దైన ఆర్డర్లకు ఏమీ రావు.',
  },
  'rewards.shortfall': {
    en: 'Your last order was ₹{rupees} short of another {tokens} tokens. Worth topping up next time.',
    hi: 'आपका पिछला ऑर्डर {tokens} और टोकन से ₹{rupees} पीछे रह गया। अगली बार थोड़ा और जोड़ना फ़ायदे का है।',
    te: 'మీ చివరి ఆర్డర్ మరో {tokens} టోకెన్లకు ₹{rupees} తక్కువైంది. వచ్చేసారి కొంచెం ఎక్కువ చేస్తే మంచిది.',
  },
  'rewards.firstTokens': {
    en: 'Spend ₹{rupees} in one order to earn your first {tokens} tokens.',
    hi: 'अपने पहले {tokens} टोकन के लिए एक ऑर्डर में ₹{rupees} ख़र्च करें।',
    te: 'మీ మొదటి {tokens} టోకెన్ల కోసం ఒకే ఆర్డర్‌లో ₹{rupees} ఖర్చు చేయండి.',
  },
  'rewards.orderTotal': { en: 'Order total ₹{amount}', hi: 'ऑर्डर कुल ₹{amount}', te: 'ఆర్డర్ మొత్తం ₹{amount}' },
  'rewards.spendNote': {
    en: 'Tokens buy spins on the Lucky Spin above. There is no cash redemption yet — your balance keeps counting up from every order in the meantime.',
    hi: 'टोकन से ऊपर दिए लकी स्पिन घुमाए जा सकते हैं। नक़द में बदलने की सुविधा अभी नहीं है — तब तक हर ऑर्डर से आपका बैलेंस बढ़ता रहेगा।',
    te: 'పైన ఉన్న లక్కీ స్పిన్ తిప్పడానికి టోకెన్లు వాడొచ్చు. నగదుగా మార్చుకునే సదుపాయం ఇంకా లేదు — అప్పటివరకు ప్రతి ఆర్డర్‌తో మీ బ్యాలెన్స్ పెరుగుతూనే ఉంటుంది.',
  },
  'spin.title': { en: 'Lucky Spin', hi: 'लकी स्पिन', te: 'లక్కీ స్పిన్' },
  'spin.cost': {
    en: 'Costs {cost} tokens a go. You have {left} to spend.',
    hi: 'हर बार {cost} टोकन लगते हैं। आपके पास {left} हैं।',
    te: 'ఒక్కసారికి {cost} టోకెన్లు. మీ దగ్గర {left} ఉన్నాయి.',
  },
  'spin.spinning': { en: 'Spinning…', hi: 'घूम रहा है…', te: 'తిరుగుతోంది…' },
  'spin.spinFor': { en: 'Spin for {cost} tokens', hi: '{cost} टोकन में घुमाएँ', te: '{cost} టోకెన్లతో తిప్పండి' },
  'spin.needMore': { en: 'Need {count} more tokens', hi: '{count} और टोकन चाहिए', te: 'ఇంకా {count} టోకెన్లు కావాలి' },
  'spin.youWon': { en: 'You won the {prize}!', hi: 'आपने {prize} जीता!', te: 'మీరు {prize} గెలిచారు!' },
  'spin.recentSpins': { en: 'Recent spins', hi: 'हाल के स्पिन', te: 'ఇటీవలి స్పిన్‌లు' },
  'spin.prize.eggBasket': { en: 'Egg Basket', hi: 'अंडा टोकरी', te: 'గుడ్ల బుట్ట' },
  'spin.prize.knife': { en: 'Kitchen Knife', hi: 'रसोई चाकू', te: 'వంటగది కత్తి' },
  'spin.prize.juiceGlass': { en: 'Juice Glass', hi: 'जूस गिलास', te: 'జ్యూస్ గ్లాస్' },
  'spin.prize.slicer': { en: '2-in-1 Vegetable Slicer', hi: '2-इन-1 सब्ज़ी स्लाइसर', te: '2-ఇన్-1 కూరగాయల స్లైసర్' },
  'spin.prize.none': { en: 'Better Luck Next Time', hi: 'अगली बार शुभकामनाएँ', te: 'మళ్లీసారి అదృష్టం' },
  'spin.prize.short.eggBasket': { en: 'Egg Basket', hi: 'अंडा', te: 'గుడ్లు' },
  'spin.prize.short.knife': { en: 'Knife', hi: 'चाकू', te: 'కత్తి' },
  'spin.prize.short.juiceGlass': { en: 'Juice Glass', hi: 'गिलास', te: 'గ్లాస్' },
  'spin.prize.short.slicer': { en: 'Slicer', hi: 'स्लाइसर', te: 'స్లైసర్' },
  'spin.prize.short.none': { en: 'Try Again', hi: 'फिर से', te: 'మళ్లీ' },
  'spin.wheelAria': {
    en: 'Prize wheel with {count} segments',
    hi: '{count} हिस्सों वाला इनाम चक्र',
    te: '{count} భాగాల బహుమతి చక్రం',
  },
  'spin.unknownPrize': { en: 'Unknown prize', hi: 'अज्ञात इनाम', te: 'తెలియని బహుమతి' },
  'spin.disclaimer': {
    en: 'Spins and prizes are recorded on this device only and can’t be claimed yet — this is a preview of the rewards store. Nothing is dispatched for a win.',
    hi: 'स्पिन और इनाम सिर्फ़ इसी डिवाइस पर दर्ज होते हैं और अभी लिए नहीं जा सकते — यह इनाम स्टोर की एक झलक है। जीत पर कुछ भेजा नहीं जाता।',
    te: 'స్పిన్‌లు, బహుమతులు ఈ పరికరంలో మాత్రమే నమోదవుతాయి, ఇంకా తీసుకోలేరు — ఇది రివార్డ్ స్టోర్ ముందస్తు రూపం. గెలిచినా ఏమీ పంపబడదు.',
  },

  // --- Account tab, signed out (App.jsx) ---------------------------------------
  'account.guestTitle': { en: 'Guest User', hi: 'अतिथि उपयोगकर्ता', te: 'అతిథి వినియోగదారు' },
  'account.guestBody': {
    en: 'Log in to access your Customer account or privileged Role Panels (Shopkeeper, Delivery, Developer, Market Owner).',
    hi: 'अपने ग्राहक खाते या विशेष रोल पैनल (दुकानदार, डिलीवरी, डेवलपर, मार्केट ओनर) तक पहुँचने के लिए लॉग इन करें।',
    te: 'మీ కస్టమర్ ఖాతా లేదా ప్రత్యేక రోల్ ప్యానెల్స్ (దుకాణదారు, డెలివరీ, డెవలపర్, మార్కెట్ ఓనర్) కోసం లాగిన్ చేయండి.',
  },
  'account.goToSignIn': { en: 'Go to Sign In Page', hi: 'साइन इन पेज पर जाएँ', te: 'సైన్ ఇన్ పేజీకి వెళ్లండి' },

  // --- Account menu -----------------------------------------------------------
  'account.quickWallet': { en: 'VegWallet', hi: 'VegWallet', te: 'VegWallet' },
  'account.purchaseHistory': { en: 'Purchase History', hi: 'ख़रीद इतिहास', te: 'కొనుగోలు చరిత్ర' },
  'account.purchaseHistorySub': {
    en: 'Track your past orders and total spending',
    hi: 'अपने पुराने ऑर्डर और कुल ख़र्च देखें',
    te: 'మీ గత ఆర్డర్లు మరియు మొత్తం ఖర్చు చూడండి',
  },
  'account.profileDetails': { en: 'Profile Details', hi: 'प्रोफ़ाइल विवरण', te: 'ప్రొఫైల్ వివరాలు' },
  'account.profileDetailsSub': {
    en: 'View and edit your personal information',
    hi: 'अपनी निजी जानकारी देखें और बदलें',
    te: 'మీ వ్యక్తిగత సమాచారాన్ని చూడండి, మార్చండి',
  },
  'account.editProfile': { en: 'Edit Profile Details', hi: 'प्रोफ़ाइल विवरण बदलें', te: 'ప్రొఫైల్ వివరాలు మార్చండి' },

  // --- Profile picture (AvatarPicker.jsx) -------------------------------------
  'profile.name': { en: 'Name', hi: 'नाम', te: 'పేరు' },
  'profile.email': { en: 'Email address', hi: 'ईमेल पता', te: 'ఇమెయిల్ చిరునామా' },
  'profile.phone': { en: 'Mobile number', hi: 'मोबाइल नंबर', te: 'మొబైల్ నంబర్' },
  'profile.notAdded': { en: 'Not added', hi: 'जोड़ा नहीं गया', te: 'జోడించలేదు' },
  'avatar.title': { en: 'Profile Picture', hi: 'प्रोफ़ाइल फ़ोटो', te: 'ప్రొఫైల్ ఫోటో' },
  'avatar.change': { en: 'Change profile picture', hi: 'प्रोफ़ाइल फ़ोटो बदलें', te: 'ప్రొఫైల్ ఫోటో మార్చండి' },
  'avatar.save': { en: 'Save picture', hi: 'फ़ोटो सहेजें', te: 'ఫోటో సేవ్ చేయండి' },
  'avatar.subtitle': { en: 'Pick one, then save.', hi: 'एक चुनें, फिर सहेजें।', te: 'ఒకటి ఎంచుకుని సేవ్ చేయండి.' },
  'avatar.people': { en: 'People', hi: 'लोग', te: 'వ్యక్తులు' },
  'avatar.surprise': { en: 'Surprise me', hi: 'कुछ भी चुनें', te: 'ఏదైనా ఎంచుకో' },
  'avatar.peopleHint': {
    en: 'Pick a face above to choose its skin tone and hair.',
    hi: 'त्वचा का रंग और बाल चुनने के लिए ऊपर एक चेहरा चुनें।',
    te: 'చర్మ ఛాయ, జుట్టు ఎంచుకోవడానికి పైన ఒక ముఖాన్ని ఎంచుకోండి.',
  },
  'avatar.produce': { en: 'Fresh picks', hi: 'ताज़ा चुनाव', te: 'తాజా ఎంపికలు' },
  'avatar.skin': { en: 'Skin tone', hi: 'त्वचा का रंग', te: 'చర్మ ఛాయ' },
  'avatar.hair': { en: 'Hair', hi: 'बाल', te: 'జుట్టు' },
  'avatar.working': { en: 'Saving…', hi: 'सहेजा जा रहा है…', te: 'సేవ్ అవుతోంది…' },
  'avatar.updated': { en: 'Profile picture updated.', hi: 'प्रोफ़ाइल फ़ोटो बदल दी गई।', te: 'ప్రొఫైల్ ఫోటో మారింది.' },
  'avatar.failed': {
    en: 'Could not update your profile picture.',
    hi: 'प्रोफ़ाइल फ़ोटो नहीं बदल सकी।',
    te: 'ప్రొఫైల్ ఫోటో మార్చలేకపోయాం.',
  },
  'account.savedAddress': { en: 'Saved Address', hi: 'सहेजा गया पता', te: 'సేవ్ చేసిన చిరునామా' },
  'account.shareApp': { en: 'Share App', hi: 'ऐप शेयर करें', te: 'యాప్ షేర్ చేయండి' },
  'account.shareAppSub': {
    en: 'Tell a friend where the fresh produce is',
    hi: 'किसी दोस्त को ताज़ा सामान के बारे में बताएँ',
    te: 'తాజా కూరగాయల గురించి స్నేహితుడికి చెప్పండి',
  },
  'account.rateApp': { en: 'Rate App', hi: 'ऐप को रेट करें', te: 'యాప్‌ను రేట్ చేయండి' },
  'account.rateAppSub': {
    en: 'Tell us how VegDrop is doing',
    hi: 'बताएँ VegDrop कैसा चल रहा है',
    te: 'VegDrop ఎలా ఉందో మాకు చెప్పండి',
  },
  'account.savedAddressSub': {
    en: 'Manage your delivery address',
    hi: 'अपना डिलीवरी पता प्रबंधित करें',
    te: 'మీ డెలివరీ చిరునామాను నిర్వహించండి',
  },
  'rateApp.title': { en: 'Rate VegDrop', hi: 'VegDrop को रेट करें', te: 'VegDropను రేట్ చేయండి' },
  'rateApp.subtitle': {
    en: 'How has shopping with us been?',
    hi: 'हमारे साथ खरीदारी का अनुभव कैसा रहा?',
    te: 'మాతో షాపింగ్ ఎలా ఉంది?',
  },
  'rateApp.starLabel': { en: '{count} star', hi: '{count} स्टार', te: '{count} స్టార్' },
  'rateApp.commentPlaceholder': {
    en: "Anything you'd like us to know? (optional)",
    hi: 'कुछ बताना चाहेंगे? (वैकल्पिक)',
    te: 'మాకు చెప్పాలనుకుంటున్నారా? (ఐచ్ఛికం)',
  },
  'rateApp.submit': { en: 'Submit', hi: 'सबमिट करें', te: 'సమర్పించండి' },
  'rateApp.working': { en: 'Sending…', hi: 'भेजा जा रहा है…', te: 'పంపుతోంది…' },
  'rateApp.thanks': { en: 'Thanks for the feedback!', hi: 'फ़ीडबैक के लिए धन्यवाद!', te: 'ఫీడ్‌బ్యాక్‌కు ధన్యవాదాలు!' },

  'account.savedAddressNote': {
    en: 'This is the address orders are delivered to, and what markets and shops near you are found from.',
    hi: 'यह पता ही ऑर्डर डिलीवर करने और आपके आस-पास के मार्केट व दुकानें खोजने के लिए इस्तेमाल होता है।',
    te: 'ఆర్డర్లు డెలివరీ చేసేది, మీకు దగ్గరలోని మార్కెట్లు, దుకాణాలు కనుక్కునేది — ఈ చిరునామా ఆధారంగానే.',
  },
  'account.changeAddress': { en: 'Change Address', hi: 'पता बदलें', te: 'చిరునామా మార్చండి' },
  'account.removeAddress': { en: 'Remove Address', hi: 'पता हटाएँ', te: 'చిరునామా తొలగించండి' },
  'account.wishlist': { en: 'My Wishlist', hi: 'मेरी विशलिस्ट', te: 'నా విష్‌లిస్ట్' },
  'account.wishlistSub': {
    en: 'Products you have saved for later',
    hi: 'आपके सहेजे हुए प्रॉडक्ट',
    te: 'మీరు సేవ్ చేసిన ఉత్పత్తులు',
  },
  'account.wishlistEmpty': { en: 'Your wishlist is empty', hi: 'आपकी विशलिस्ट खाली है', te: 'మీ విష్‌లిస్ట్ ఖాళీగా ఉంది' },
  'account.wishlistEmptySub': {
    en: 'Tap the heart on any product to save it here.',
    hi: 'किसी भी प्रॉडक्ट पर दिल के निशान को दबाकर उसे यहाँ सहेजें।',
    te: 'ఏదైనా ఉత్పత్తిపై హార్ట్ నొక్కి దాన్ని ఇక్కడ సేవ్ చేయండి.',
  },
  'account.removeFromWishlist': { en: 'Remove from wishlist', hi: 'विशलिस्ट से हटाएँ', te: 'విష్‌లిస్ట్ నుండి తొలగించండి' },
  'account.signOutAllDevices': {
    en: 'Sign out on all devices',
    hi: 'सभी डिवाइस से लॉग आउट करें',
    te: 'అన్ని పరికరాల నుండి లాగ్ అవుట్ చేయండి',
  },

  // The headings that separate one group of account settings from the next.
  // Short on purpose: they are signposts between groups, not titles anyone
  // reads twice.
  'account.sectionSession': { en: 'Session', hi: 'सत्र', te: 'సెషన్' },
  'account.dangerZone': {
    // Not a literal translation of "danger zone" in either — the English is an
    // idiom from developer tooling, and what it has to communicate here is that
    // what follows cannot be undone.
    en: 'Danger Zone',
    hi: 'ख़तरनाक कार्रवाई',
    te: 'ప్రమాదకర చర్యలు',
  },
  'account.dangerZoneSub': {
    en: 'Deleting your account is permanent. Your orders, wallet balance and reward tokens go with it.',
    hi: 'खाता हटाना स्थायी है। आपके ऑर्डर, वॉलेट बैलेंस और रिवॉर्ड टोकन भी चले जाएंगे।',
    te: 'ఖాతా తొలగింపు శాశ్వతం. మీ ఆర్డర్లు, వాలెట్ బ్యాలెన్స్ మరియు రివార్డ్ టోకెన్లు కూడా పోతాయి.',
  },
  'account.deleteAccount': { en: 'Delete Account', hi: 'खाता हटाएँ', te: 'ఖాతా తొలగించండి' },

  'list.harvested': { en: '{count} Harvested', hi: '{count} उपज', te: '{count} పంటలు' },
  'list.onlyLeft': { en: 'Only {count} left', hi: 'सिर्फ़ {count} बचे', te: 'కేవలం {count} మిగిలాయి' },
  'list.seeAll': { en: 'See All', hi: 'सभी देखें', te: 'అన్నీ చూడండి' },
  'list.quickView': { en: 'Quick View', hi: 'झलक देखें', te: 'త్వరిత వీక్షణ' },
  'market.retry': { en: 'Retry', hi: 'फिर कोशिश करें', te: 'మళ్లీ ప్రయత్నించండి' },
  'market.needAddressTitle': {
    en: 'Set your delivery address',
    hi: 'अपना डिलीवरी पता डालें',
    te: 'మీ డెలివరీ చిరునామా పెట్టండి',
  },
  'market.needAddressHint': {
    en: 'We need it to show the markets that can reach you.',
    hi: 'आप तक पहुँचने वाले बाज़ार दिखाने के लिए यह ज़रूरी है।',
    te: 'మీకు చేరగల మార్కెట్లను చూపడానికి ఇది అవసరం.',
  },
  // The ETA line under the hero offer. Two whole sentences rather than one with
  // a "your door" fallback substituted in: Telugu marks the destination with a
  // case suffix on the place itself (`{place}కి`), so a fallback that already
  // carries one would come out doubled.

  'market.finding': {
    en: 'Finding markets near you…',
    hi: 'आपके पास के बाज़ार खोजे जा रहे हैं…',
    te: 'మీ దగ్గరి మార్కెట్లను వెతుకుతోంది…',
  },
  'market.noneTitle': {
    en: 'No markets deliver here yet',
    hi: 'यहाँ अभी कोई बाज़ार डिलीवरी नहीं करता',
    te: 'ఇక్కడికి ఇంకా ఏ మార్కెట్ డెలివరీ చేయదు',
  },
  'market.noneHint': {
    en: 'We are opening in new areas all the time.',
    hi: 'हम लगातार नए इलाक़ों में शुरू कर रहे हैं।',
    te: 'మేము ఎప్పటికప్పుడు కొత్త ప్రాంతాల్లో ప్రారంభిస్తున్నాం.',
  },
  'market.shoppingFrom': { en: 'Shopping from', hi: 'यहाँ से ख़रीदारी', te: 'ఇక్కడి నుండి కొనుగోలు' },
  'market.choose': { en: 'Choose a market', hi: 'बाज़ार चुनें', te: 'మార్కెట్ ఎంచుకోండి' },
  // Stall counts are split into a one/many pair rather than built by appending
  // an "s": Hindi and Telugu do not pluralise this the way English does, and a
  // string assembled from fragments in English order comes out wrong in both.
  'market.summaryOne': {
    en: '{km} km away · 1 stall open',
    hi: '{km} किमी दूर · 1 दुकान खुली',
    te: '{km} కి.మీ దూరం · 1 దుకాణం తెరిచి ఉంది',
  },
  'market.summaryMany': {
    en: '{km} km away · {stalls} stalls open',
    hi: '{km} किमी दूर · {stalls} दुकानें खुली',
    te: '{km} కి.మీ దూరం · {stalls} దుకాణాలు తెరిచి ఉన్నాయి',
  },
  'market.rowOne': {
    en: '{km} km · 1 stall open',
    hi: '{km} किमी · 1 दुकान खुली',
    te: '{km} కి.మీ · 1 దుకాణం తెరిచి ఉంది',
  },
  'market.rowMany': {
    en: '{km} km · {stalls} stalls open',
    hi: '{km} किमी · {stalls} दुकानें खुली',
    te: '{km} కి.మీ · {stalls} దుకాణాలు తెరిచి ఉన్నాయి',
  },
  'market.rowClosed': {
    en: '{km} km · closed right now',
    hi: '{km} किमी · अभी बंद है',
    te: '{km} కి.మీ · ప్రస్తుతం మూసివేసి ఉంది',
  },
  'market.rowTooFar': {
    en: '{km} km · too far to deliver',
    hi: '{km} किमी · डिलीवरी के लिए बहुत दूर',
    te: '{km} కి.మీ · డెలివరీకి చాలా దూరం',
  },

  // --- Checkout blockers (App.jsx) --------------------------------------------
  'checkout.needMarket': {
    en: 'We need your delivery address before we can pick a market to fill this order. Set it from the address bar at the top of the shop.',
    hi: 'इस ऑर्डर के लिए बाज़ार चुनने से पहले हमें आपका डिलीवरी पता चाहिए। दुकान के ऊपर पता बार से इसे डालें।',
    te: 'ఈ ఆర్డర్‌కు మార్కెట్ ఎంచుకోవడానికి ముందు మీ డెలివరీ చిరునామా కావాలి. షాప్ పైన ఉన్న చిరునామా బార్ నుండి పెట్టండి.',
  },
  'checkout.needStreetAddress': {
    en: 'Add the street address the rider should deliver to. Tap the address bar at the top of the shop.',
    hi: 'वह पता डालें जहाँ राइडर को डिलीवरी करनी है। दुकान के ऊपर पता बार पर टैप करें।',
    te: 'రైడర్ డెలివరీ చేయాల్సిన చిరునామా పెట్టండి. షాప్ పైన ఉన్న చిరునామా బార్‌ను తాకండి.',
  },

  'account.rewardsSub': {
    en: 'Earn {tokens} tokens for every ₹{rupees} you spend',
    hi: 'हर ₹{rupees} ख़र्च पर {tokens} टोकन कमाएँ',
    te: 'మీరు ఖర్చు చేసే ప్రతి ₹{rupees}కి {tokens} టోకెన్లు సంపాదించండి',
  },

  // --- Price Tracker (PriceHistory.jsx) ---------------------------------------
  'price.title': { en: 'Price Tracker', hi: 'क़ीमत ट्रैकर', te: 'ధరల ట్రాకర్' },
  'price.subtitleMarket': {
    en: 'Price changes at {market} over the last {days} days',
    hi: '{market} में पिछले {days} दिनों के क़ीमत बदलाव',
    te: 'గత {days} రోజుల్లో {market}లో ధరల మార్పులు',
  },
  'price.subtitleNoMarket': {
    en: 'Pick a market to see how its prices have moved',
    hi: 'क़ीमतें कैसे बदलीं यह देखने के लिए बाज़ार चुनें',
    te: 'ధరలు ఎలా మారాయో చూడటానికి ఒక మార్కెట్ ఎంచుకోండి',
  },
  'price.rising': { en: 'Rising', hi: 'बढ़ रही', te: 'పెరుగుతున్నవి' },
  'price.falling': { en: 'Falling', hi: 'घट रही', te: 'తగ్గుతున్నవి' },
  'price.steady': { en: 'Steady', hi: 'स्थिर', te: 'స్థిరం' },
  'price.needMarket': {
    en: 'Prices are set by each market, so a trend only means something once you have chosen one. Pick a market on the home screen and its price changes will show up here.',
    hi: 'क़ीमतें हर बाज़ार अपनी तय करता है, इसलिए बाज़ार चुनने पर ही रुझान का मतलब बनता है। होम स्क्रीन पर बाज़ार चुनें, उसके क़ीमत बदलाव यहाँ दिखेंगे।',
    te: 'ధరలను ప్రతి మార్కెట్ తనే నిర్ణయిస్తుంది, కాబట్టి మీరు ఒకటి ఎంచుకున్నాకే ధోరణికి అర్థం ఉంటుంది. హోమ్ స్క్రీన్‌లో ఒక మార్కెట్ ఎంచుకోండి, దాని ధరల మార్పులు ఇక్కడ కనిపిస్తాయి.',
  },
  'price.loadFailed': {
    en: 'Could not load price history just now. Pull down to try again.',
    hi: 'अभी क़ीमत इतिहास नहीं आ सका। फिर कोशिश करने के लिए नीचे खींचें।',
    te: 'ప్రస్తుతం ధరల చరిత్ర రాలేదు. మళ్లీ ప్రయత్నించడానికి కిందికి లాగండి.',
  },
  'price.noneRecorded': {
    en: 'No price changes recorded at {market} yet. This fills in as the market updates its sheet — it does not estimate what prices might have been.',
    hi: '{market} में अभी कोई क़ीमत बदलाव दर्ज नहीं हुआ। बाज़ार जैसे-जैसे अपनी सूची बदलेगा, यह भरता जाएगा — यह अंदाज़ा नहीं लगाता कि क़ीमतें क्या रही होंगी।',
    te: '{market}లో ఇంకా ఏ ధరల మార్పూ నమోదు కాలేదు. మార్కెట్ తన జాబితాను మార్చే కొద్దీ ఇది నిండుతుంది — ధరలు ఎలా ఉండేవో ఇది ఊహించదు.',
  },
  'price.searchItems': { en: 'Search items...', hi: 'वस्तुएँ खोजें...', te: 'వస్తువులను వెతకండి...' },
  'price.all': { en: 'All', hi: 'सभी', te: 'అన్నీ' },
  'price.loading': { en: 'Loading price history…', hi: 'क़ीमत इतिहास आ रहा है…', te: 'ధరల చరిత్ర వస్తోంది…' },
  'price.noChanges': { en: 'no changes', hi: 'कोई बदलाव नहीं', te: 'మార్పులు లేవు' },
  'price.today': { en: 'today', hi: 'आज', te: 'ఈరోజు' },
  'price.inForce': { en: 'in force', hi: 'अभी लागू', te: 'ప్రస్తుతం అమల్లో' },
  'price.oneOnRecord': {
    en: 'One price on record — it has not changed in this window.',
    hi: 'रिकॉर्ड में एक ही क़ीमत — इस अवधि में यह नहीं बदली।',
    te: 'రికార్డులో ఒకే ధర — ఈ వ్యవధిలో ఇది మారలేదు.',
  },
  'price.changesRecorded': {
    en: '{count} price changes recorded. The line holds flat between changes because that is what the price did.',
    hi: '{count} क़ीमत बदलाव दर्ज हैं। दो बदलावों के बीच लकीर सपाट रहती है क्योंकि क़ीमत ने वही किया।',
    te: '{count} ధరల మార్పులు నమోదయ్యాయి. మార్పుల మధ్య గీత సమాంతరంగా ఉంటుంది, ఎందుకంటే ధర అలాగే ఉంది.',
  },

  // --- Launch screen (SplashScreen.jsx) -------------------------------------
  // "VegDrop" itself is never here: it is a logotype, not a label, and it is
  // drawn the same way in every language.
  'splash.brandline': {
    en: 'Artisanal Fresh Basket',
    hi: 'ताज़ी सब्ज़ियों की टोकरी',
    te: 'తాజా కూరగాయల బుట్ట',
  },
  'splash.shopkeeper': { en: 'Shopkeeper', hi: 'दुकानदार', te: 'దుకాణదారు' },
  'splash.delivery': { en: 'Delivery Partner', hi: 'डिलीवरी पार्टनर', te: 'డెలివరీ భాగస్వామి' },
  'splash.tagline1': {
    en: 'Fresh from the market',
    hi: 'बाज़ार से सीधे ताज़ा',
    te: 'మార్కెట్ నుండి తాజాగా',
  },
  'splash.tagline2': { en: 'to your door', hi: 'आपके दरवाज़े तक', te: 'మీ ఇంటి వరకు' },
  // Three greetings for four skies — see readSky() in SplashScreen.jsx for why
  // the late-night one is not "good night" in any of these languages.
  'splash.greetMorning': { en: 'Good morning', hi: 'सुप्रभात', te: 'శుభోదయం' },
  'splash.greetAfternoon': { en: 'Good afternoon', hi: 'नमस्कार', te: 'శుభ మధ్యాహ్నం' },
  'splash.greetEvening': { en: 'Good evening', hi: 'शुभ संध्या', te: 'శుభ సాయంత్రం' },
  // --- Cooking assistant: the home greeting card and the cart handover ------
  // The greeting is translated because it is the first thing the app says to
  // someone, and a greeting in a language the reader did not choose is the one
  // string where English is actively unwelcoming. The chat's own chrome below
  // is translated for the same reason; the model's replies come back in
  // whatever language the customer writes in, which is handled in the prompt,
  // not here.
  'assistant.hello': { en: 'Hello!', hi: 'नमस्ते!', te: 'నమస్కారం!' },
  'assistant.homeIntro': {
    en: 'I can find a recipe and put the vegetables straight into your cart.',
    hi: 'मैं रेसिपी ढूँढकर सब्ज़ियाँ सीधे आपके कार्ट में डाल सकता हूँ।',
    te: 'నేను వంటకం వెతికి కూరగాయలను నేరుగా మీ కార్ట్‌లో వేయగలను.',
  },
  'assistant.askVeggies': {
    en: 'Which vegetables do you want to buy?',
    hi: 'आप कौन सी सब्ज़ियाँ ख़रीदना चाहते हैं?',
    te: 'మీరు ఏమేం కూరగాయలు కొనాలనుకుంటున్నారు?',
  },
  'assistant.askCook': {
    en: 'What do you want to cook?',
    hi: 'आप क्या बनाना चाहते हैं?',
    te: 'మీరు ఏం వంటకం చేయాలనుకుంటున్నారు?',
  },
  'assistant.openCta': { en: 'Ask the helper', hi: 'सहायक से पूछें', te: 'సహాయకుడిని అడగండి' },
  'assistant.title': { en: 'Cooking helper', hi: 'रसोई सहायक', te: 'వంట సహాయకుడు' },
  'assistant.subtitle': {
    en: 'Dish or vegetables → recipe → cart',
    hi: 'व्यंजन या सब्ज़ियाँ → रेसिपी → कार्ट',
    te: 'వంటకం లేదా కూరగాయలు → రెసిపీ → కార్ట్',
  },
  'assistant.greeting': {
    en: "Name a dish \u2014 gutti vankaya, aloo gobi, palak paneer \u2014 or tell me which vegetables you have. I'll give you a tested recipe and can put the vegetables in your cart.",
    hi: 'कोई व्यंजन बताइए \u2014 गुट्टी वंकाया, आलू गोभी, पालक पनीर \u2014 या बताइए आपके पास कौन सी सब्ज़ियाँ हैं। मैं परखी हुई रेसिपी दूँगा और सब्ज़ियाँ आपके कार्ट में डाल सकता हूँ।',
    te: 'ఒక వంటకం పేరు చెప్పండి \u2014 గుత్తి వంకాయ, ఆలూ గోబీ, పాలక్ పనీర్ \u2014 లేదా మీ దగ్గర ఏమేం కూరగాయలు ఉన్నాయో చెప్పండి. పరీక్షించిన రెసిపీ ఇస్తాను, కూరగాయలను మీ కార్ట్‌లో వేయగలను.',
  },
  'assistant.placeholder': {
    en: 'Gutti vankaya\u2026 or I have potato, beans\u2026',
    hi: 'गुट्टी वंकाया\u2026 या मेरे पास आलू, बीन्स हैं\u2026',
    te: 'గుత్తి వంకాయ\u2026 లేదా నా దగ్గర బంగాళాదుంప, బీన్స్ ఉన్నాయి\u2026',
  },
  'assistant.thinking': { en: 'Thinking\u2026', hi: 'सोच रहा हूँ\u2026', te: 'ఆలోచిస్తున్నాను\u2026' },
  'assistant.working': { en: 'Working on it\u2026', hi: 'कर रहा हूँ\u2026', te: 'చేస్తున్నాను\u2026' },
  'assistant.basketTitle': { en: 'Your basket', hi: 'आपकी टोकरी', te: 'మీ బాస్కెట్' },
  'assistant.addToCart': { en: 'Add to cart', hi: 'कार्ट में डालें', te: 'కార్ట్‌లో వేయి' },
  'assistant.orderNow': { en: 'Order now', hi: 'अभी ऑर्डर करें', te: 'ఇప్పుడే ఆర్డర్ చేయి' },
  'assistant.cancel': { en: 'Cancel', hi: 'रद्द करें', te: 'రద్దు చేయి' },
  'assistant.total': { en: 'Total', hi: 'कुल', te: 'మొత్తం' },
  'assistant.deliveryFee': { en: 'Delivery', hi: 'डिलीवरी', te: 'డెలివరీ' },
  // {items} is a comma-joined list, so it carries its own separators and the
  // sentence has to read naturally around a list of any length.
  'assistant.addedToCart': {
    en: 'Added to your cart: {items}. Your cart is open \u2014 check it, then carry on to payment. Anything else you need?',
    hi: 'आपके कार्ट में डाल दिया: {items}. कार्ट खुला है \u2014 देख लीजिए, फिर भुगतान पर आगे बढ़िए। कुछ और चाहिए?',
    te: 'మీ కార్ట్‌లో వేశాను: {items}. కార్ట్ తెరిచి ఉంది \u2014 చూసుకుని, తర్వాత పేమెంట్‌కి కొనసాగండి. ఇంకేమైనా కావాలా?',
  },
  // Receipts for a cart the helper filled because the customer asked it to
  // order. The cart is NOT opened, so these must not say it is.
  'assistant.autoAdded': {
    en: 'In your cart: {items}. Check it and pay when you are ready.',
    hi: 'आपके कार्ट में: {items}. देख लीजिए, तैयार हों तो भुगतान कीजिए।',
    te: 'మీ కార్ట్‌లో: {items}. చూసుకుని, సిద్ధమైనప్పుడు పేమెంట్ చేయండి.',
  },
  'assistant.autoAddedSome': {
    en: 'In your cart: {items}. Not sold here right now: {missing}.',
    hi: 'आपके कार्ट में: {items}. यहाँ अभी नहीं मिल रहा: {missing}.',
    te: 'మీ కార్ట్‌లో: {items}. ఇక్కడ ఇప్పుడు దొరకడం లేదు: {missing}.',
  },
  'assistant.cartUndo': { en: 'Undo', hi: 'वापस लें', te: 'వెనక్కి' },
  'assistant.viewCart': { en: 'View cart', hi: 'कार्ट देखें', te: 'కార్ట్ చూడండి' },
  'assistant.cartUndone': {
    en: 'Taken out of your cart again.',
    hi: 'कार्ट से वापस निकाल दिया।',
    te: 'కార్ట్ నుండి మళ్ళీ తీసేశాను.',
  },
  'assistant.addedNothing': {
    en: 'I could not put those in the cart \u2014 this market is not selling them right now. Ask me for something else and I will check again.',
    hi: 'मैं उन्हें कार्ट में नहीं डाल सका \u2014 यह बाज़ार उन्हें अभी नहीं बेच रहा। कुछ और पूछिए, मैं फिर देखता हूँ।',
    te: 'వాటిని కార్ట్‌లో వేయలేకపోయాను \u2014 ఈ మార్కెట్ ఇప్పుడు వాటిని అమ్మడం లేదు. వేరే ఏదైనా అడగండి, మళ్ళీ చూస్తాను.',
  },
  'assistant.addedSome': {
    en: 'Added: {items}. I could not find {missing} in this market, so that is not in the cart. Your cart is open \u2014 carry on to payment when you are ready.',
    hi: 'डाल दिया: {items}. {missing} इस बाज़ार में नहीं मिला, इसलिए वह कार्ट में नहीं है। कार्ट खुला है \u2014 तैयार हों तो भुगतान पर बढ़िए।',
    te: 'వేశాను: {items}. {missing} ఈ మార్కెట్‌లో దొరకలేదు, అది కార్ట్‌లో లేదు. కార్ట్ తెరిచి ఉంది \u2014 సిద్ధంగా ఉన్నప్పుడు పేమెంట్‌కి కొనసాగండి.',
  },
  'assistant.signInPrompt': {
    en: 'Sign in to chat with the cooking helper.',
    hi: 'रसोई सहायक से बात करने के लिए साइन इन करें।',
    te: 'వంట సహాయకుడితో మాట్లాడటానికి సైన్ ఇన్ చేయండి.',
  },

  // --- The cooking assistant's own mic (CookingAssistant.jsx) ---------------
  // It dictates into the message box for the shopper to check before sending.
  // These were hard-coded in English and Telugu, so a Hindi shopper got English.
  'assistant.voice.language': { en: 'Voice language', hi: 'आवाज़ की भाषा', te: 'వాయిస్ భాష' },
  'assistant.voice.readAloud': { en: 'Read replies aloud', hi: 'जवाब सुनाएं', te: 'సమాధానాలు వినండి' },
  'assistant.voice.listening': { en: 'Listening\u2026', hi: 'सुन रहा हूँ\u2026', te: 'వింటున్నాను\u2026' },
  'assistant.voice.hint': {
    en: 'Speak, check your message, then send.',
    hi: 'बोलें, संदेश देखें, फिर भेजें।',
    te: 'మాట్లాడి, సందేశాన్ని చూసి పంపండి.',
  },
  'assistant.voice.unavailable': {
    en: 'Voice input is not available here. Please type your message.',
    hi: 'यहाँ आवाज़ से लिखना उपलब्ध नहीं है। कृपया टाइप करें।',
    te: 'ఈ పరికరంలో వాయిస్ అందుబాటులో లేదు. దయచేసి టైప్ చేయండి.',
  },
  'assistant.voice.denied': {
    en: 'Microphone access was denied. Allow it in your phone settings, or type your message.',
    hi: 'माइक की अनुमति नहीं मिली। फ़ोन की सेटिंग में अनुमति दें, या टाइप करें।',
    te: 'మైక్ అనుమతి లేదు. ఫోన్ సెట్టింగ్స్‌లో అనుమతించండి, లేదా టైప్ చేయండి.',
  },
  'assistant.voice.notHeard': {
    en: 'Could not hear you. Tap the microphone to try again, or type.',
    hi: 'आवाज़ सुनाई नहीं दी। माइक दबाकर फिर कोशिश करें, या टाइप करें।',
    te: 'మీ మాట వినబడలేదు. మళ్ళీ మైక్ నొక్కండి, లేదా టైప్ చేయండి.',
  },
  'assistant.voice.startFailed': {
    en: 'Could not start the microphone. Please try again.',
    hi: 'माइक शुरू नहीं हो सका। फिर कोशिश करें।',
    te: 'మైక్ మొదలవలేదు. మళ్ళీ ప్రయత్నించండి.',
  },
  'assistant.voice.speak': { en: 'Speak to the cooking helper', hi: 'रसोई सहायक से बोलें', te: 'వంట సహాయకుడితో మాట్లాడండి' },
  'assistant.voice.stop': { en: 'Stop listening', hi: 'सुनना बंद करें', te: 'వినడం ఆపండి' },

  // --- The voice agent (lib/voiceScreen.js, hooks/useVoiceAgent.js) ---------
  // Spoken aloud, so these are written to be HEARD: short sentences, no
  // brackets, no abbreviations a text-to-speech engine reads as letters.
  'voice.screen.home': { en: 'You are on the home screen.', hi: 'आप होम स्क्रीन पर हैं।', te: 'మీరు హోమ్ స్క్రీన్‌లో ఉన్నారు.' },
  'voice.screen.homeAt': {
    en: 'You are on the home screen, shopping at {market}.',
    hi: 'आप होम स्क्रीन पर हैं, {market} से खरीद रहे हैं।',
    te: 'మీరు హోమ్ స్క్రీన్‌లో ఉన్నారు, {market} నుంచి కొంటున్నారు.',
  },
  'voice.screen.prices': { en: "You are on today's prices.", hi: 'आप आज के भाव देख रहे हैं।', te: 'మీరు ఈ రోజు ధరలు చూస్తున్నారు.' },
  'voice.screen.cook': { en: 'You are with the cooking helper.', hi: 'आप रसोई सहायक के साथ हैं।', te: 'మీరు వంట సహాయకుడితో ఉన్నారు.' },
  'voice.screen.orders': { en: 'You are on your orders.', hi: 'आप अपने ऑर्डर देख रहे हैं।', te: 'మీరు మీ ఆర్డర్లు చూస్తున్నారు.' },
  'voice.screen.account': { en: 'You are on your account.', hi: 'आप अपने खाते में हैं।', te: 'మీరు మీ ఖాతాలో ఉన్నారు.' },
  'voice.screen.cart': { en: 'You are looking at your cart.', hi: 'आप अपना कार्ट देख रहे हैं।', te: 'మీరు మీ కార్ట్ చూస్తున్నారు.' },
  'voice.screen.offers': { en: 'You are looking at the offers.', hi: 'आप ऑफर देख रहे हैं।', te: 'మీరు ఆఫర్లు చూస్తున్నారు.' },
  'voice.screen.wallet': { en: 'You are looking at your wallet.', hi: 'आप अपना वॉलेट देख रहे हैं।', te: 'మీరు మీ వాలెట్ చూస్తున్నారు.' },
  'voice.screen.signIn': { en: 'The sign in screen is open.', hi: 'साइन इन स्क्रीन खुली है।', te: 'సైన్ ఇన్ స్క్రీన్ తెరిచి ఉంది.' },
  'voice.screen.mapPicker': { en: 'You are choosing your delivery location on the map.', hi: 'आप नक्शे पर अपनी डिलीवरी जगह चुन रहे हैं।', te: 'మీరు మ్యాప్‌లో డెలివరీ స్థలం ఎంచుకుంటున్నారు.' },
  'voice.screen.product': { en: 'A vegetable page is open.', hi: 'एक सब्ज़ी का पेज खुला है।', te: 'ఒక కూరగాయ పేజీ తెరిచి ఉంది.' },
  'voice.screen.productNamed': { en: 'You are looking at {name}.', hi: 'आप {name} देख रहे हैं।', te: 'మీరు {name} చూస్తున్నారు.' },
  'voice.screen.category': { en: 'A category is open.', hi: 'एक श्रेणी खुली है।', te: 'ఒక విభాగం తెరిచి ఉంది.' },
  'voice.screen.categoryNamed': { en: 'You are looking at {name}.', hi: 'आप {name} देख रहे हैं।', te: 'మీరు {name} చూస్తున్నారు.' },
  'voice.screen.search': { en: 'The search is open.', hi: 'खोज खुली है।', te: 'వెతుకుడు తెరిచి ఉంది.' },
  'voice.screen.searchFor': { en: 'You searched for {query}.', hi: 'आपने {query} खोजा।', te: 'మీరు {query} కోసం వెతికారు.' },
  'voice.screen.unknown': { en: 'I am not sure which screen this is.', hi: 'मुझे पक्का नहीं कि यह कौन सी स्क्रीन है।', te: 'ఇది ఏ స్క్రీన్ అని నాకు స్పష్టంగా తెలియదు.' },

  // Screen names, spoken after "Opening ..." — the nav labels read oddly in a
  // sentence ("Opening AI Cook"), so these are the names people say.
  'voice.target.home': { en: 'the home screen', hi: 'होम स्क्रीन', te: 'హోమ్ స్క్రీన్' },
  'voice.target.prices': { en: "today's prices", hi: 'आज के भाव', te: 'ఈ రోజు ధరలు' },
  'voice.target.cook': { en: 'the cooking helper', hi: 'रसोई सहायक', te: 'వంట సహాయకుడు' },
  'voice.target.cart': { en: 'your cart', hi: 'आपका कार्ट', te: 'మీ కార్ట్' },
  'voice.target.orders': { en: 'your orders', hi: 'आपके ऑर्डर', te: 'మీ ఆర్డర్లు' },
  'voice.target.account': { en: 'your account', hi: 'आपका खाता', te: 'మీ ఖాతా' },
  'voice.target.offers': { en: 'the offers', hi: 'ऑफर', te: 'ఆఫర్లు' },
  'voice.target.search': { en: 'the search', hi: 'खोज', te: 'వెతుకుడు' },

  'voice.cart.empty': { en: 'Your cart is empty.', hi: 'आपका कार्ट खाली है।', te: 'మీ కార్ట్ ఖాళీగా ఉంది.' },
  'voice.cart.line': { en: '{name}, {count} packs', hi: '{name}, {count} पैक', te: '{name}, {count} ప్యాక్‌లు' },
  'voice.cart.all': { en: 'Your cart has {items}. Total {total} rupees.', hi: 'आपके कार्ट में {items} है। कुल {total} रुपये।', te: 'మీ కార్ట్‌లో {items} ఉంది. మొత్తం {total} రూపాయలు.' },
  'voice.cart.someAndMore': {
    en: 'Your cart has {items}, and {more} more. Total {total} rupees.',
    hi: 'आपके कार्ट में {items}, और {more} चीज़ें हैं। कुल {total} रुपये।',
    te: 'మీ కార్ట్‌లో {items}, మరో {more} ఉన్నాయి. మొత్తం {total} రూపాయలు.',
  },

  'voice.added': { en: 'Added {items} to your cart.', hi: '{items} कार्ट में डाल दिया।', te: '{items} కార్ట్‌లో వేశాను.' },
  'voice.removed': { en: 'Removed {items} from your cart.', hi: '{items} कार्ट से हटा दिया।', te: '{items} కార్ట్ నుంచి తీసేశాను.' },
  'voice.cleared': { en: 'Your cart is empty now.', hi: 'आपका कार्ट अब खाली है।', te: 'మీ కార్ట్ ఇప్పుడు ఖాళీ.' },
  'voice.undo': { en: 'Undo', hi: 'वापस लाएं', te: 'వెనక్కి తెచ్చు' },
  'voice.undone': { en: 'Your cart is back as it was.', hi: 'कार्ट पहले जैसा कर दिया।', te: 'కార్ట్ మళ్ళీ మునుపటిలా ఉంది.' },
  'voice.notFound': { en: 'I could not find {items} here.', hi: 'मुझे यहाँ {items} नहीं मिला।', te: 'ఇక్కడ {items} దొరకలేదు.' },
  'voice.notInCart': { en: '{items} is not in your cart.', hi: '{items} आपके कार्ट में नहीं है।', te: '{items} మీ కార్ట్‌లో లేదు.' },
  'voice.opening': { en: 'Opening {screen}.', hi: '{screen} खोल रहा हूँ।', te: '{screen} తెరుస్తున్నాను.' },
  'voice.payment': {
    en: 'Payment has to be done by you. I have opened the cart, please check and pay.',
    hi: 'भुगतान आपको ही करना होगा। मैंने कार्ट खोल दिया है, देख कर भुगतान करें।',
    te: 'చెల్లింపు మీరే చేయాలి. కార్ట్ తెరిచాను, చూసి చెల్లించండి.',
  },
  'voice.blocked': {
    en: 'Voice is set to {mode}. Change it in Account to let me do that.',
    hi: 'वॉइस {mode} पर है। यह करने देने के लिए खाते में बदलें।',
    te: 'వాయిస్ {mode} లో ఉంది. ఇది చేయనివ్వాలంటే ఖాతాలో మార్చండి.',
  },
  'voice.micBlocked': {
    en: 'The microphone is blocked. Allow it in your phone settings.',
    hi: 'माइक्रोफ़ोन बंद है। फ़ोन की सेटिंग में इसकी अनुमति दें।',
    te: 'మైక్రోఫోన్ బ్లాక్ అయింది. ఫోన్ సెట్టింగ్స్‌లో అనుమతి ఇవ్వండి.',
  },
  'voice.offline': { en: 'No connection, so I could not listen.', hi: 'कनेक्शन नहीं है, मैं सुन नहीं पाया।', te: 'కనెక్షన్ లేదు, నేను వినలేకపోయాను.' },
  'voice.silent.language': {
    en: 'Your phone has no voice for this language. Install it in Settings, or switch the app language.',
    hi: 'आपके फ़ोन में इस भाषा की आवाज़ नहीं है। सेटिंग में इंस्टॉल करें, या ऐप की भाषा बदलें।',
    te: 'మీ ఫోన్‌లో ఈ భాషకు వాయిస్ లేదు. సెట్టింగ్స్‌లో ఇన్‌స్టాల్ చేయండి, లేదా యాప్ భాష మార్చండి.',
  },
  'voice.silent.engine': {
    en: 'Could not speak. Check the media volume, and that a speech engine is installed.',
    hi: 'बोल नहीं सका। मीडिया वॉल्यूम देखें, और स्पीच इंजन इंस्टॉल है या नहीं।',
    te: 'మాట్లాడలేకపోయాను. మీడియా వాల్యూమ్ చూడండి, స్పీచ్ ఇంజన్ ఉందో లేదో చూడండి.',
  },
  'voice.notHeard': { en: 'I did not catch that.', hi: 'मैं समझ नहीं पाया।', te: 'నాకు అర్థం కాలేదు.' },
  'voice.signInFirst': { en: 'Please sign in first.', hi: 'पहले साइन इन करें।', te: 'ముందు సైన్ ఇన్ చేయండి.' },

  'voice.help.off': { en: 'Voice is switched off. Turn it on in Account.', hi: 'वॉइस बंद है। खाते में चालू करें।', te: 'వాయిస్ ఆఫ్‌లో ఉంది. ఖాతాలో ఆన్ చేయండి.' },
  'voice.help.low': {
    en: 'I can talk about cooking. Ask me a dish, or tell me which vegetables you have.',
    hi: 'मैं खाना पकाने की बात कर सकता हूँ। कोई व्यंजन पूछें, या बताएं आपके पास कौन सी सब्ज़ियाँ हैं।',
    te: 'నేను వంట గురించి మాట్లాడగలను. ఒక వంటకం అడగండి, లేదా మీ దగ్గర ఏ కూరగాయలు ఉన్నాయో చెప్పండి.',
  },
  'voice.help.medium': {
    en: 'I can tell you what is on the screen, read your cart, and talk about cooking.',
    hi: 'मैं बता सकता हूँ स्क्रीन पर क्या है, कार्ट पढ़ सकता हूँ, और खाना पकाने की बात कर सकता हूँ।',
    te: 'స్క్రీన్‌లో ఏముందో చెప్పగలను, కార్ట్ చదవగలను, వంట గురించి మాట్లాడగలను.',
  },
  'voice.help.high': {
    en: 'I can open screens, add and remove vegetables, read your cart and the offers, and talk about cooking. Payment you do yourself.',
    hi: 'मैं स्क्रीन खोल सकता हूँ, सब्ज़ियाँ डाल और हटा सकता हूँ, कार्ट और ऑफर पढ़ सकता हूँ, और खाना पकाने की बात कर सकता हूँ। भुगतान आप खुद करें।',
    te: 'నేను స్క్రీన్‌లు తెరవగలను, కూరగాయలు వేయగలను తీసేయగలను, కార్ట్ ఆఫర్లు చదవగలను, వంట గురించి మాట్లాడగలను. చెల్లింపు మీరే చేయాలి.',
  },

  // --- Voice settings (AccountVoiceSettings.jsx) ----------------------------
  'voice.settings.title': { en: 'Voice assistant', hi: 'वॉइस सहायक', te: 'వాయిస్ సహాయకుడు' },
  'voice.settings.subtitle': {
    en: 'How much of the app the voice assistant may control.',
    hi: 'वॉइस सहायक ऐप का कितना हिस्सा चला सकता है।',
    te: 'వాయిస్ సహాయకుడు యాప్‌లో ఎంత వరకు నడపగలడు.',
  },
  'voice.settings.off': { en: 'Off', hi: 'बंद', te: 'ఆఫ్' },
  'voice.settings.offHint': { en: 'No voice anywhere.', hi: 'कहीं भी वॉइस नहीं।', te: 'ఎక్కడా వాయిస్ లేదు.' },
  'voice.settings.low': { en: 'Low', hi: 'कम', te: 'తక్కువ' },
  'voice.settings.lowHint': { en: 'Only in the AI Cook tab.', hi: 'सिर्फ़ AI रसोई में।', te: 'AI వంటలో మాత్రమే.' },
  'voice.settings.medium': { en: 'Medium', hi: 'मध्यम', te: 'మధ్యస్థం' },
  'voice.settings.mediumHint': {
    en: 'Also tells you what is on the screen and reads your cart.',
    hi: 'स्क्रीन पर क्या है यह भी बताता है और कार्ट पढ़ता है।',
    te: 'స్క్రీన్‌లో ఏముందో చెబుతుంది, కార్ట్ చదువుతుంది.',
  },
  'voice.settings.high': { en: 'High', hi: 'पूरा', te: 'పూర్తి' },
  'voice.settings.highHint': {
    en: 'Also opens screens and changes your cart. Never payment.',
    hi: 'स्क्रीन भी खोलता है और कार्ट बदलता है। भुगतान कभी नहीं।',
    te: 'స్క్రీన్‌లు తెరుస్తుంది, కార్ట్ మారుస్తుంది. చెల్లింపు ఎప్పుడూ కాదు.',
  },
  'voice.settings.unsupported': {
    en: 'This device cannot listen. Voice needs a microphone the browser can use.',
    hi: 'यह डिवाइस सुन नहीं सकता। वॉइस के लिए ब्राउज़र को माइक चाहिए।',
    te: 'ఈ పరికరం వినలేదు. వాయిస్‌కి బ్రౌజర్ వాడగల మైక్ కావాలి.',
  },
  'voice.settings.payNote': {
    en: 'Payment is never done by voice, in any setting.',
    hi: 'भुगतान किसी भी सेटिंग में वॉइस से नहीं होता।',
    te: 'ఏ సెట్టింగ్‌లోనూ చెల్లింపు వాయిస్‌తో జరగదు.',
  },
  'voice.listen': { en: 'Speak', hi: 'बोलें', te: 'మాట్లాడండి' },
  'voice.listening': { en: 'Listening\u2026', hi: 'सुन रहा हूँ\u2026', te: 'వింటున్నాను\u2026' },
};

/**
 * @param {string} key
 * @param {'en'|'hi'|'te'} language
 * @param {Record<string, string|number>} [vars] values for `{name}` placeholders
 * @returns {string} the translated string, or the English one if the key
 *   exists but this language is missing it, or the raw key as a last resort
 *   so a typo shows up as visibly wrong text rather than a blank label.
 *
 * Placeholders are named (`{count}`), never positional, because word order
 * differs between these three languages — Telugu and Hindi both put the verb
 * last, so a string built by concatenating fragments in English order comes out
 * wrong. Naming them lets a translation move them wherever its grammar needs.
 *
 * A placeholder with no matching value is left as-is rather than blanked, so a
 * missed variable reads as an obvious `{count}` on screen instead of a sentence
 * with a hole in it.
 */
export function translate(key, language, vars) {
  const entry = STRINGS[key];
  if (!entry) return key;

  const template = entry[language] || entry[DEFAULT_LANGUAGE] || key;
  if (!vars) return template;

  return template.replace(/\{(\w+)\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
  );
}
