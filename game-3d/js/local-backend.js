/* MY BUSINESS EMPIRE — Standalone Deterministic Local Backend (for GitHub Pages / Offline Play)
 * Mirrors the FastAPI backend routes with exact integer-paise arithmetic and localStorage persistence.
 * Automatically activates when hosted on GitHub Pages or when the Python server is offline.
 */
window.MBE_LOCAL_BACKEND = (() => {
  const STORE_KEY = "mbe_local_db_v1";
  const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const toStr = (n) => round2(n).toFixed(2);
  const fmtINR = (n) => window.MBE_I18N.formatINR(n);

  const LEVELS = [
    { level: 1, slug: "young_entrepreneur", titles: { en: "Young Entrepreneur", hi: "युवा उद्यमी", mr: "युवा उद्योजक" }, required_net_worth: "5000.00", required_reputation: 0, required_missions: 0, max_debt_ratio: "0.80" },
    { level: 2, slug: "shop_owner", titles: { en: "Shop Owner", hi: "दुकान मालिक", mr: "दुकान मालक" }, required_net_worth: "25000.00", required_reputation: 70, required_missions: 3, max_debt_ratio: "0.60" },
    { level: 3, slug: "business_owner", titles: { en: "Business Owner", hi: "बिज़नेस ओनर", mr: "व्यवसाय मालक" }, required_net_worth: "100000.00", required_reputation: 75, required_missions: 5, max_debt_ratio: "0.55" },
    { level: 4, slug: "smart_investor", titles: { en: "Smart Investor", hi: "समझदार निवेशक", mr: "हुशार गुंतवणूकदार" }, required_net_worth: "500000.00", required_reputation: 80, required_missions: 7, max_debt_ratio: "0.50" },
    { level: 5, slug: "business_tycoon", titles: { en: "Business Tycoon", hi: "बिज़नेस टाइकून", mr: "बिझनेस टायकून" }, required_net_worth: "2500000.00", required_reputation: 82, required_missions: 8, max_debt_ratio: "0.45" },
    { level: 6, slug: "industrialist", titles: { en: "Industrialist", hi: "उद्योगपति", mr: "उद्योगपती" }, required_net_worth: "10000000.00", required_reputation: 85, required_missions: 9, max_debt_ratio: "0.40" },
    { level: 7, slug: "global_leader", titles: { en: "Global Business Leader", hi: "ग्लोबल बिज़नेस लीडर", mr: "ग्लोबल बिझनेस लीडर" }, required_net_worth: "100000000.00", required_reputation: 90, required_missions: 10, max_debt_ratio: "0.35" },
  ];

  const CATEGORIES = [
    ["toy_shop", "Toy Shop", 1, true], ["grocery", "Grocery Store", 2, false], ["real_estate", "Real Estate", 4, false],
    ["restaurant", "Restaurant", 3, false], ["bakery", "Bakery", 3, false], ["clothing", "Clothing Store", 2, false],
    ["electronics", "Electronics", 3, false], ["construction", "Construction", 5, false], ["agriculture", "Agriculture", 4, false],
    ["hotel", "Hotel Business", 5, false], ["auto_dealership", "Auto Dealership", 5, false], ["digital_marketing", "Digital Marketing", 4, false],
    ["it_company", "IT Company", 5, false], ["delivery", "Delivery Company", 3, false], ["jewellery", "Jewellery Shop", 5, false],
    ["event_management", "Event Management", 4, false], ["manufacturing", "Manufacturing", 6, false], ["supermarket_chain", "Supermarket Chain", 5, false],
    ["shopping_mall", "Shopping Mall", 5, false], ["renewable_energy", "Renewable Energy", 6, false],
  ];

  const PRODUCTS = [
    { id: "rc_car", category_id: "toy_shop", icon: "🏎️", color: "#ef4444", base_cost: 450, suggested_price: 750, variable_expense: 20, quality_rating: 5, name_en: "RC Race Car", name_hi: "रिमोट कार", name_mr: "रिमोट रेस कार", desc_en: "Fast rechargeable remote-control car with LED headlights.", desc_hi: "एलईडी लाइट वाली तेज़ रिमोट कंट्रोल कार.", desc_mr: "LED लाईट असलेली वेगवान रिमोट कंट्रोल कार." },
    { id: "blocks_set", category_id: "toy_shop", icon: "🧱", color: "#f59e0b", base_cost: 250, suggested_price: 450, variable_expense: 15, quality_rating: 4, name_en: "Building Blocks", name_hi: "बिल्डिंग ब्लॉक्स", name_mr: "बिल्डिंग ब्लॉक्स", desc_en: "100 colorful interlocking blocks for creative builders.", desc_hi: "100 रंग-बिरंगे क्रिएटिव ब्लॉक्स का सेट.", desc_mr: "100 रंगीबेरंगी क्रिएटिव्ह ब्लॉक्सचा सेट." },
    { id: "teddy_bear", category_id: "toy_shop", icon: "🧸", color: "#d97706", base_cost: 220, suggested_price: 400, variable_expense: 12, quality_rating: 5, name_en: "Teddy Bear", name_hi: "टेडी बियर", name_mr: "टेडी बेअर", desc_en: "Super soft cuddly plush bear — kids' favourite gift.", desc_hi: "मुलायम प्यारा टेडी बियर — बच्चों का पसंदीदा.", desc_mr: "मऊसूत गोंडस टेडी बेअर — मुलांचा आवडता." },
    { id: "art_kit", category_id: "toy_shop", icon: "🎨", color: "#ec4899", base_cost: 180, suggested_price: 340, variable_expense: 10, quality_rating: 4, name_en: "Art & Craft Kit", name_hi: "आर्ट और क्राफ्ट किट", name_mr: "आर्ट अँड क्राफ्ट किट", desc_en: "Crayons, paints, brushes and origami papers in a box.", desc_hi: "रंग, ब्रश और क्राफ्ट पेपर का पूरा सेट.", desc_mr: "रंग, ब्रश आणि क्राफ्ट पेपरचा पूर्ण सेट." },
    { id: "cricket_set", category_id: "toy_shop", icon: "🏏", color: "#10b981", base_cost: 320, suggested_price: 580, variable_expense: 20, quality_rating: 4, name_en: "Junior Cricket Set", name_hi: "क्रिकेट सेट", name_mr: "ज्युनिअर क्रिकेट सेट", desc_en: "Lightweight wooden bat, stumps and soft tennis ball.", desc_hi: "हल्का बैट, स्टंप और टेनिस बॉल का सेट.", desc_mr: "हलकी बॅट, स्टंप आणि टेनिस बॉलचा सेट." },
    { id: "puzzle_board", category_id: "toy_shop", icon: "🧩", color: "#3b82f6", base_cost: 140, suggested_price: 270, variable_expense: 10, quality_rating: 5, name_en: "India Map Puzzle", name_hi: "इंडिया मैप पज़ल", name_mr: "भारत नकाशा कोडे", desc_en: "Fun wooden state puzzle that teaches geography.", desc_hi: "राज्यों को सिखाने वाला मज़ेदार लकड़ी का पज़ल.", desc_mr: "राज्ये शिकवणारे मजेशीर लाकडी कोडे." },
    { id: "mini_robot", category_id: "toy_shop", icon: "🤖", color: "#6366f1", base_cost: 520, suggested_price: 880, variable_expense: 25, quality_rating: 5, name_en: "Mini Talking Robot", name_hi: "मिनी रोबोट", name_mr: "मिनी रोबोट", desc_en: "Smart light-up toy robot that dances and counts.", desc_hi: "गाने और नाचने वाला स्मार्ट मिनी रोबोट.", desc_mr: "नाचणारा आणि मोजणारा स्मार्ट मिनी रोबोट." },
    { id: "color_pencils", category_id: "toy_shop", icon: "✏️", color: "#14b8a6", base_cost: 60, suggested_price: 120, variable_expense: 5, quality_rating: 4, name_en: "Color Pencils Pack", name_hi: "कलर पेंसिल पैक", name_mr: "रंगीत पेन्सिल पॅक", desc_en: "24 smooth bright shades for school projects.", desc_hi: "स्कूल प्रोजेक्ट के लिए 24 चमकदार रंग.", desc_mr: "शाळेच्या प्रोजेक्टसाठी 24 तेजस्वी रंग." },
  ];

  const SUPPLIERS = [
    { id: "sup_bharat_wholesale", name: "Bharat Wholesale Hub", supplier_type: "wholesale", quality_rating: 4, min_order_qty: 3, bulk_discount_qty: 6, bulk_discount_pct: 8, delivery_charge: 60, delivery_days: 1, price_multiplier: 0.98, min_acceptable_pct: 0.88, greeting_en: "Namaste! Order 6+ units for a bulk discount.", greeting_hi: "नमस्ते! 6+ पीस पर थोक छूट मिलेगी।", greeting_mr: "नमस्कार! 6+ नगांवर घाऊक सूट मिळेल." },
    { id: "sup_pune_dist", name: "Local Star Distributors", supplier_type: "local_distributor", quality_rating: 4, min_order_qty: 2, bulk_discount_qty: 5, bulk_discount_pct: 6, delivery_charge: 30, delivery_days: 1, price_multiplier: 1.02, min_acceptable_pct: 0.90, greeting_en: "Hello neighbour! Fast delivery with low shipping.", greeting_hi: "नमस्ते दोस्त! कम डिलीवरी चार्ज में तेज़ सप्लाई।", greeting_mr: "नमस्कार मित्रा! कमी डिलिव्हरी खर्चात झटपट माल." },
    { id: "sup_makeindia", name: "HappyToys Factory", supplier_type: "manufacturer", quality_rating: 5, min_order_qty: 5, bulk_discount_qty: 10, bulk_discount_pct: 12, delivery_charge: 100, delivery_days: 2, price_multiplier: 0.92, min_acceptable_pct: 0.85, greeting_en: "Direct from factory! Best bulk savings.", greeting_hi: "सीधे फैक्ट्री से! बड़े ऑर्डर पर बढ़िया दाम।", greeting_mr: "थेट कारखान्यातून! मोठ्या ऑर्डरवर सर्वोत्तम भाव." },
    { id: "sup_royal", name: "Royal Premium Imports", supplier_type: "premium", quality_rating: 5, min_order_qty: 2, bulk_discount_qty: 4, bulk_discount_pct: 5, delivery_charge: 80, delivery_days: 1, price_multiplier: 1.10, min_acceptable_pct: 0.92, greeting_en: "Top-grade gift-boxed toys!", greeting_hi: "प्रीमियम क्वालिटी खिलौने!", greeting_mr: "प्रीमियम दर्जाची खेळणी!" },
    { id: "sup_budget", name: "SmartSaver Depot", supplier_type: "budget", quality_rating: 3, min_order_qty: 3, bulk_discount_qty: 8, bulk_discount_pct: 10, delivery_charge: 40, delivery_days: 2, price_multiplier: 0.90, min_acceptable_pct: 0.86, greeting_en: "Lowest starting prices — compare quality first!", greeting_hi: "सबसे कम दाम — क्वालिटी ज़रूर देखें!", greeting_mr: "सर्वात कमी दर — दर्जा नक्की तपासा!" },
  ];

  const PERSONALITIES = {
    bargainer: { en: "Bargainer", hi: "मोल-भाव करने वाला", mr: "घासाघीस करणारा", patience: 3, maxPct: 0.96, initPct: 0.78, bulk: 1, pitch: 1.05, rate: 1.04 },
    budget: { en: "Budget-Conscious", hi: "बजट का ध्यान रखने वाला", mr: "बजेट जपणारा", patience: 2, maxPct: 0.92, initPct: 0.82, bulk: 1, pitch: 0.95, rate: 0.98 },
    premium: { en: "Premium Buyer", hi: "प्रीमियम ग्राहक", mr: "प्रीमियम ग्राहक", patience: 3, maxPct: 1.18, initPct: 1.00, bulk: 1, pitch: 0.90, rate: 0.95 },
    impatient: { en: "Impatient Buyer", hi: "जल्दी वाला ग्राहक", mr: "घाईत असलेला ग्राहक", patience: 1, maxPct: 1.05, initPct: 0.96, bulk: 1, pitch: 1.15, rate: 1.18 },
    loyal: { en: "Loyal Customer", hi: "पक्का ग्राहक", mr: "विश्वासू ग्राहक", patience: 4, maxPct: 1.08, initPct: 0.95, bulk: 2, pitch: 1.00, rate: 1.00 },
    confused: { en: "Confused Buyer", hi: "सवाल पूछने वाला", mr: "गोंधळलेला ग्राहक", patience: 4, maxPct: 1.02, initPct: 0.92, bulk: 1, pitch: 1.12, rate: 0.90 },
    bulk: { en: "Bulk Purchaser", hi: "थोक खरीदार", mr: "घाऊक खरेदीदार", patience: 3, maxPct: 0.93, initPct: 0.80, bulk: 3, pitch: 0.85, rate: 0.96 },
    difficult: { en: "Difficult Customer", hi: "कठिन ग्राहक", mr: "कठीण ग्राहक", patience: 2, maxPct: 0.90, initPct: 0.76, bulk: 1, pitch: 0.88, rate: 1.08 },
    first_time: { en: "First-Time Visitor", hi: "नया ग्राहक", mr: "पहिल्यांदा आलेला", patience: 3, maxPct: 1.00, initPct: 0.90, bulk: 1, pitch: 1.08, rate: 1.02 },
    returning: { en: "Returning Customer", hi: "दोबारा आया ग्राहक", mr: "पुन्हा आलेला", patience: 3, maxPct: 1.06, initPct: 0.94, bulk: 1, pitch: 1.02, rate: 1.00 },
    price_sensitive: { en: "Price-Sensitive", hi: "दाम पर ध्यान देने वाला", mr: "किंमत पाहणारा", patience: 2, maxPct: 0.91, initPct: 0.79, bulk: 1, pitch: 0.98, rate: 1.00 },
    quality_conscious: { en: "Quality-Conscious", hi: "क्वालिटी पसंद", mr: "दर्जा पाहणारा", patience: 3, maxPct: 1.14, initPct: 0.98, bulk: 1, pitch: 0.92, rate: 0.94 },
  };

  const CUSTOMERS = [
    ["cust_aarav", "Aarav", "bargainer", "#3b82f6", "rc_car"],
    ["cust_ananya", "Ananya", "premium", "#ec4899", "mini_robot"],
    ["cust_rohan", "Rohan", "budget", "#10b981", "blocks_set"],
    ["cust_meera", "Meera", "impatient", "#f59e0b", "teddy_bear"],
    ["cust_kabir", "Kabir", "loyal", "#6366f1", "cricket_set"],
    ["cust_sneha", "Sneha", "confused", "#a855f7", "puzzle_board"],
    ["cust_vikram", "Vikram", "bulk", "#0ea5e9", "color_pencils"],
    ["cust_priya", "Priya", "difficult", "#ef4444", "rc_car"],
    ["cust_dev", "Dev", "first_time", "#14b8a6", "art_kit"],
    ["cust_kavita", "Kavita", "returning", "#f97316", "teddy_bear"],
    ["cust_arjun", "Arjun", "price_sensitive", "#84cc16", "blocks_set"],
    ["cust_pooja", "Pooja", "quality_conscious", "#06b6d4", "mini_robot"],
  ];

  const REWARDS = [
    { id: "rew_display_shelf", icon: "🗄️", reward_type: "productive", cost: 800, level_required: 1, reputation_bonus: 6, name_en: "Shiny Display Shelf", name_hi: "चमकदार डिस्प्ले शेल्फ", name_mr: "चमकदार डिस्प्ले शेल्फ" },
    { id: "rew_bicycle", icon: "🚲", reward_type: "productive", cost: 1500, level_required: 1, reputation_bonus: 8, name_en: "Delivery Bicycle", name_hi: "डिलीवरी साइकिल", name_mr: "डिलिव्हरी सायकल" },
    { id: "rew_shop_sign", icon: "✨", reward_type: "productive", cost: 1200, level_required: 1, reputation_bonus: 7, name_en: "LED Glow Signboard", name_hi: "LED ग्लो बोर्ड", name_mr: "LED ग्लो बोर्ड" },
    { id: "rew_cool_outfit", icon: "🧥", reward_type: "luxury", cost: 900, level_required: 1, reputation_bonus: 2, name_en: "Entrepreneur Jacket", name_hi: "एंटरप्रेन्योर जैकेट", name_mr: "उद्योजक जॅकेट" },
    { id: "rew_pet_pup", icon: "🐶", reward_type: "luxury", cost: 1400, level_required: 1, reputation_bonus: 4, name_en: "Shop Mascot Puppy", name_hi: "दुकान का प्यारा पपी", name_mr: "दुकानाचा गोंडस पपी" },
    { id: "rew_sports_car", icon: "🏎️", reward_type: "luxury", cost: 6500, level_required: 1, reputation_bonus: 12, name_en: "Red Turbo Sports Car", name_hi: "रेड स्पोर्ट्स कार", name_mr: "रेड स्पोर्ट्स कार" },
    { id: "rew_scooter", icon: "🛵", reward_type: "luxury", cost: 12000, level_required: 2, reputation_bonus: 5, name_en: "City Scooter", name_hi: "सिटी स्कूटर", name_mr: "सिटी स्कूटर" },
    { id: "rew_car", icon: "🚗", reward_type: "luxury", cost: 90000, level_required: 3, reputation_bonus: 8, name_en: "Family Car", name_hi: "फैमिली कार", name_mr: "फॅमिली कार" },
    { id: "rew_apartment", icon: "🏢", reward_type: "productive", cost: 450000, level_required: 4, reputation_bonus: 10, name_en: "Sunny Apartment", name_hi: "सनी अपार्टमेंट", name_mr: "सनी अपार्टमेंट" },
  ];

  const PROPERTIES = [
    { id: "prop_corner_shop", name: "Market Corner Shop", property_type: "shop", purchase_price: "350000.00", current_value: "350000.00", monthly_rent_income: "18000.00", maintenance_cost: "2000.00", location_score: 88 },
    { id: "prop_cozy_flat", name: "Garden View Flat", property_type: "apartment", purchase_price: "550000.00", current_value: "550000.00", monthly_rent_income: "24000.00", maintenance_cost: "3500.00", location_score: 80 },
    { id: "prop_main_plot", name: "Sunrise Land Plot", property_type: "land", purchase_price: "400000.00", current_value: "400000.00", monthly_rent_income: "0.00", maintenance_cost: "500.00", location_score: 75 },
  ];

  const EVENTS = [
    {
      id: "heavy_rain", weather: "rain", icon: "🌧️",
      title: { en: "Heavy Rain Alert!", hi: "तेज़ बारिश की चेतावनी!", mr: "मुसळधार पावसाचा इशारा!" },
      description: { en: "Monsoon rain slowed down foot traffic. What should your shop do?", hi: "बारिश से ग्राहक कम आ रहे हैं। आप क्या करेंगे?", mr: "पावसामुळे ग्राहक कमी येत आहेत. तुम्ही काय कराल?" },
      choices: [
        { id: "rain_offer", cash_delta: -150, reputation_delta: 8, label: { en: "Rainy-day offer (Cost ₹150, +8 rep)", hi: "बारिश ऑफर (खर्च ₹150, +8 प्रतिष्ठा)", mr: "पावसाळी ऑफर (खर्च ₹150, +8 प्रतिष्ठा)" }, outcome: { en: "Warm service turned a rainy day into loyal buyers!", hi: "अच्छे व्यवहार से ग्राहक खुश हुए!", mr: "चांगल्या सेवेमुळे ग्राहक खूश झाले!" } },
        { id: "rain_save", cash_delta: 0, reputation_delta: 2, label: { en: "Save cash & organize stock (₹0, +2 rep)", hi: "पैसे बचाएं व स्टॉक जमाएं (₹0, +2 प्रतिष्ठा)", mr: "पैसे वाचवा व स्टॉक लावा (₹0, +2 प्रतिष्ठा)" }, outcome: { en: "Smart cash preservation!", hi: "समझदारी से पैसे बचाए!", mr: "हुशारीने पैसे वाचवले!" } },
      ],
    },
    {
      id: "school_order", weather: "clear", icon: "🏫",
      title: { en: "School Gift Inquiry!", hi: "स्कूल से बड़ा ऑर्डर!", mr: "शाळेकडून मोठी ऑर्डर!" },
      description: { en: "A nearby school wants gift toys for Children's Day!", hi: "पास का स्कूल बाल दिवस पर खिलौने लेना चाहता है!", mr: "जवळच्या शाळेला बालदिनासाठी खेळणी हवी आहेत!" },
      choices: [
        { id: "wrap_order", cash_delta: 600, reputation_delta: 10, label: { en: "Accept & gift-wrap (+₹600, +10 rep)", hi: "स्वीकार करें (+₹600, +10 प्रतिष्ठा)", mr: "स्वीकारा (+₹600, +10 प्रतिष्ठा)" }, outcome: { en: "Teachers loved your service!", hi: "टीचर्स को आपकी सेवा पसंद आई!", mr: "शिक्षकांना तुमची सेवा आवडली!" } },
        { id: "donate_toys", cash_delta: 200, reputation_delta: 15, label: { en: "Donate 2 extra toys (+₹200, +15 rep)", hi: "2 खिलौने दान करें (+₹200, +15 प्रतिष्ठा)", mr: "2 खेळणी भेट द्या (+₹200, +15 प्रतिष्ठा)" }, outcome: { en: "Wonderful social responsibility!", hi: "बहुत अच्छी सामाजिक सोच!", mr: "छान सामाजिक जाणीव!" } },
      ],
    },
  ];

  const DEFAULT_SKILLS = [
    "mathematics", "financial_awareness", "logical_reasoning", "decision_making",
    "negotiation", "communication", "planning", "problem_solving", "creativity", "leadership", "risk_awareness",
  ];

  const lf = (obj, base, lang) => obj[`${base}_${lang}`] || obj[`${base}_en`] || "";

  function loadDB() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || "null") || { players: {} }; }
    catch (_) { return { players: {} }; }
  }
  function saveDB(db) { localStorage.setItem(STORE_KEY, JSON.stringify(db)); }

  function buildCatalog(lang = "en") {
    return {
      ai_mode: "mock_dev",
      levels: LEVELS.map((l) => ({ ...l, title: l.titles[lang] || l.titles.en })),
      categories: CATEGORIES.map(([id, name, unlock_level, is_mvp_playable]) => ({ id, name, unlock_level, is_mvp_playable })),
      products: PRODUCTS.map((p) => ({ ...p, name: lf(p, "name", lang), description: lf(p, "desc", lang), base_cost: toStr(p.base_cost), suggested_price: toStr(p.suggested_price), variable_expense: toStr(p.variable_expense) })),
      suppliers: SUPPLIERS.map((s) => ({ ...s, greeting: lf(s, "greeting", lang), bulk_discount_pct: toStr(s.bulk_discount_pct), delivery_charge: toStr(s.delivery_charge), price_multiplier: String(s.price_multiplier) })),
      rewards: REWARDS.map((r) => ({ ...r, name: lf(r, "name", lang), cost: toStr(r.cost) })),
      properties: PROPERTIES,
    };
  }

  function advanceMission(p, types, delta, abs = false) {
    p.missions.forEach((m) => {
      if (m.completed || !types.includes(m.mission_type)) return;
      m.progress = abs ? Number(delta) : m.progress + Number(delta);
      if (m.progress >= m.target) {
        m.progress = m.target;
        m.completed = true;
      }
    });
  }

  function bumpSkill(p, name, delta) {
    const s = p.skills.find((x) => x.skill_name === name);
    if (s) { s.score = Math.max(0, Math.min(100, s.score + delta)); s.events_count++; }
  }

  function buildState(p) {
    const lang = p.player.language_code;
    const invList = PRODUCTS.map((prod) => {
      const slot = p.inventory[prod.id] || { qty: 0, avg_cost: prod.base_cost, selling_price: prod.suggested_price };
      const unitProfit = round2(slot.selling_price - slot.avg_cost - prod.variable_expense);
      const margin = slot.selling_price > 0 ? round2((unitProfit / slot.selling_price) * 100) : 0;
      return {
        product_id: prod.id, name: lf(prod, "name", lang), icon: prod.icon, color: prod.color,
        description: lf(prod, "desc", lang), quality_rating: prod.quality_rating,
        quantity: slot.qty, avg_unit_cost: toStr(slot.avg_cost), selling_price: toStr(slot.selling_price),
        suggested_price: toStr(prod.suggested_price), variable_expense: toStr(prod.variable_expense),
        unit_profit: toStr(unitProfit), unit_margin_pct: toStr(margin),
      };
    });
    const invVal = round2(invList.reduce((s, i) => s + Number(i.avg_unit_cost) * i.quantity, 0));
    const assetsVal = round2(p.owned_rewards.reduce((s, rid) => {
      const r = REWARDS.find((x) => x.id === rid);
      return s + (r ? (r.reward_type === "productive" ? r.cost : r.cost * 0.8) : 0);
    }, 0));
    const cash = round2(p.player.cash_balance);
    const totalAssets = round2(cash + invVal + assetsVal);
    const grossProfit = round2(p.totals.revenue - p.totals.cogs - p.totals.expenses);
    const netProfit = round2(grossProfit - p.totals.tax);
    const completed = p.missions.filter((m) => m.completed).length;
    const nextLvl = LEVELS.find((l) => l.level === p.player.current_level + 1);
    const nwPct = nextLvl ? Math.min(100, Math.round((totalAssets / Number(nextLvl.required_net_worth)) * 100)) : 100;

    return {
      ai_mode: "mock_dev",
      player: { ...p.player, cash_balance: toStr(cash) },
      business: { ...p.business },
      inventory: invList,
      finance: {
        cash: toStr(cash), inventory_value: toStr(invVal), other_assets_value: toStr(assetsVal),
        total_assets: toStr(totalAssets), total_liabilities: "0.00", net_worth: toStr(totalAssets),
        total_revenue: toStr(p.totals.revenue), total_cogs: toStr(p.totals.cogs),
        total_expenses: toStr(p.totals.expenses), gross_profit: toStr(grossProfit),
        gross_margin_pct: p.totals.revenue > 0 ? toStr((grossProfit / p.totals.revenue) * 100) : "0.00",
        tax_paid: toStr(p.totals.tax), net_profit: toStr(netProfit),
        net_margin_pct: p.totals.revenue > 0 ? toStr((netProfit / p.totals.revenue) * 100) : "0.00",
        is_loss: netProfit < 0, transactions: p.transactions.slice(0, 40),
      },
      missions: p.missions.map((m) => ({
        id: m.id, title: lf(m, "title", lang), description: lf(m, "desc", lang),
        progress: toStr(m.progress), target: toStr(m.target), completed: m.completed,
        claimed: m.claimed, reward_cash: toStr(m.reward_cash), reward_reputation: m.reward_reputation, skill_tag: m.skill_tag,
      })),
      owned_rewards: p.owned_rewards,
      progression: { current_level: p.player.current_level, next_level: nextLvl ? nextLvl.level : null, progress_pct: nwPct },
      skills: p.skills,
      reviews: p.reviews.slice(0, 8),
      progress_stats: p.stats,
      settings: p.settings,
      parent_controls: p.parent_controls,
    };
  }

  function extractPrice(text) {
    const m = (text || "").replace(/,/g, "").match(/\d+(?:\.\d{1,2})?/g);
    if (!m) return null;
    const big = m.map(Number).filter((x) => x >= 10);
    return big.length ? big[big.length - 1] : Number(m[m.length - 1]);
  }

  async function handle(rawPath, opts = {}) {
    const [path, qs] = rawPath.split("?");
    const params = new URLSearchParams(qs || "");
    const method = (opts.method || "GET").toUpperCase();
    const body = opts.body ? JSON.parse(opts.body) : {};
    const db = loadDB();

    if (path === "/health") {
      return { status: "ok", app: "MY BUSINESS EMPIRE (GitHub Pages Standalone)", ai_mode: "mock_dev", offline: true, languages: ["en", "hi", "mr"] };
    }
    if (path === "/catalog") {
      return buildCatalog(params.get("lang") || "en");
    }
    if (path === "/players" && method === "POST") {
      if (!body.parent_consent) throw new Error("Parental/guardian consent is required.");
      const id = "p_" + Math.random().toString(36).slice(2, 10);
      const bizId = "b_" + Math.random().toString(36).slice(2, 10);
      const p = {
        parent_pin: body.parent_pin || "1234",
        player: {
          id, display_name: body.display_name || "Aarav", age_band: body.age_band || "8-10",
          language_code: body.language_code || "en", avatar_config: body.avatar_config || { shirt: "#ff6b35", skin: "#f1c27d", hair: "#2d1b0e", accessory: "cap" },
          cash_balance: 5000, current_level: 1, day_number: 1, tutorial_completed: false, tutorial_skipped: Boolean(body.tutorial_skipped),
        },
        business: { id: bizId, name: body.shop_name || "Wonder Toy Shop", category_id: "toy_shop", tagline: "Smart Fun, Fair Prices!", brand_color: "#ff6b35", level_upgrade: 1, reputation_score: 65, daily_rent: "50.00" },
        inventory: {
          teddy_bear: { qty: 2, avg_cost: 220, selling_price: 400 },
          puzzle_board: { qty: 2, avg_cost: 140, selling_price: 270 },
          color_pencils: { qty: 3, avg_cost: 60, selling_price: 120 },
        },
        totals: { revenue: 0, cogs: 0, expenses: 0, tax: 0 },
        transactions: [{ id: "tx_open", tx_type: "reward", amount: "5000.00", profit_delta: "0.00", description: "Starting virtual capital (Level 1)", day_number: 1, created_at: new Date().toISOString() }],
        missions: [
          { id: "m_buy_first_stock", mission_type: "buy_stock", progress: 0, target: 5, completed: false, claimed: false, reward_cash: 200, reward_reputation: 4, skill_tag: "planning", title_en: "Stock Your Shelves", title_hi: "दुकान में माल भरें", title_mr: "दुकानात माल भरा", desc_en: "Buy at least 5 toys from a supplier.", desc_hi: "सप्लायर से कम से कम 5 खिलौने खरीदें।", desc_mr: "सप्लायरकडून किमान 5 खेळणी खरेदी करा." },
          { id: "m_first_3_sales", mission_type: "sell_units", progress: 0, target: 3, completed: false, claimed: false, reward_cash: 300, reward_reputation: 6, skill_tag: "communication", title_en: "Sell 3 Toys Today", title_hi: "आज 3 खिलौने बेचें", title_mr: "आज 3 खेळणी विका", desc_en: "Complete 3 unit sales.", desc_hi: "3 खिलौने बेचें।", desc_mr: "3 खेळणी विका." },
          { id: "m_earn_profit_1000", mission_type: "earn_profit", progress: 0, target: 1000, completed: false, claimed: false, reward_cash: 400, reward_reputation: 8, skill_tag: "financial_awareness", title_en: "Earn ₹1,000 Profit", title_hi: "₹1,000 मुनाफ़ा कमाएं", title_mr: "₹1,000 नफा कमवा", desc_en: "Earn ₹1,000 total net profit.", desc_hi: "कुल ₹1,000 शुद्ध मुनाफ़ा कमाएं।", desc_mr: "एकूण ₹1,000 निव्वळ नफा कमवा." },
          { id: "m_serve_5_customers", mission_type: "serve_customers", progress: 0, target: 5, completed: false, claimed: false, reward_cash: 350, reward_reputation: 8, skill_tag: "negotiation", title_en: "Serve 5 Customers", title_hi: "5 ग्राहकों की सेवा करें", title_mr: "5 ग्राहकांना सेवा द्या", desc_en: "Close deals with 5 buyers.", desc_hi: "5 ग्राहकों से डील करें।", desc_mr: "5 ग्राहकांशी व्यवहार करा." },
        ],
        owned_rewards: [],
        customer_memory: {},
        skills: DEFAULT_SKILLS.map((skill_name) => ({ skill_name, score: 45, events_count: 0, mistakes_corrected: 0 })),
        reviews: [],
        stats: { completed_lessons: [], total_sales_count: 0, total_negotiations_won: 0, total_walkaways: 0, loss_sales_count: 0, active_event: null },
        settings: { language_code: body.language_code || "en", sound_volume: 80, music_volume: 45, graphics_quality: "medium", voice_enabled: true, code_switching_enabled: false, captions_enabled: true },
        parent_controls: { consent_given: true, voice_allowed: true, max_daily_minutes: 90, play_minutes_today: 0 },
        seen_keys: {},
      };
      db.players[id] = p;
      saveDB(db);
      return buildState(p);
    }

    const mState = path.match(/^\/players\/([^/]+)\/state$/);
    if (mState) {
      const p = db.players[mState[1]];
      if (!p) throw new Error("Player not found.");
      return buildState(p);
    }

    const mSet = path.match(/^\/players\/([^/]+)\/settings$/);
    if (mSet && method === "PUT") {
      const p = db.players[mSet[1]];
      if (!p) throw new Error("Player not found.");
      Object.assign(p.settings, body);
      if (body.language_code) p.player.language_code = body.language_code;
      saveDB(db);
      return { status: "ok" };
    }

    const mPar = path.match(/^\/players\/([^/]+)\/parent-controls$/);
    if (mPar && method === "PUT") {
      const p = db.players[mPar[1]];
      if (!p) throw new Error("Player not found.");
      if (body.parent_pin !== p.parent_pin) throw new Error("Incorrect parent PIN.");
      if (body.age_band) p.player.age_band = body.age_band;
      if (body.max_daily_minutes) p.parent_controls.max_daily_minutes = body.max_daily_minutes;
      if (typeof body.voice_allowed === "boolean") p.parent_controls.voice_allowed = body.voice_allowed;
      saveDB(db);
      return { status: "ok" };
    }

    if (path === "/shop/price" && method === "POST") {
      const p = Object.values(db.players).find((x) => x.business.id === body.business_id);
      if (!p) throw new Error("Business not found.");
      const prod = PRODUCTS.find((x) => x.id === body.product_id);
      const cur = p.inventory[body.product_id] || { qty: 0, avg_cost: prod.base_cost, selling_price: prod.suggested_price };
      cur.selling_price = Number(body.selling_price);
      p.inventory[body.product_id] = cur;
      saveDB(db);
      return { product_id: prod.id, selling_price: toStr(cur.selling_price) };
    }

    if (path === "/suppliers/negotiate" && method === "POST") {
      const p = db.players[body.player_id];
      const sup = SUPPLIERS.find((x) => x.id === body.supplier_id);
      const prod = PRODUCTS.find((x) => x.id === body.product_id);
      const lang = p.player.language_code;
      const base = round2(prod.base_cost * sup.price_multiplier);
      const quoted = body.quantity >= sup.bulk_discount_qty ? round2(base * (1 - sup.bulk_discount_pct / 100)) : base;
      const floor = round2(base * sup.min_acceptable_pct);
      const offer = round2(body.offer_unit_price);
      if (offer >= floor) {
        return { decision: "accept", agreed_unit_price: toStr(offer), delivery_charge: toStr(sup.delivery_charge), reply: { en: `Agreed! ${sup.name} can supply ${body.quantity}x at ${fmtINR(offer)} each.`, hi: `मंज़ूर! ${fmtINR(offer)} प्रति पीस में माल मिलेगा।`, mr: `मंजूर! ${fmtINR(offer)} प्रति नग दराने माल मिळेल.` }[lang] || `Agreed at ${fmtINR(offer)}!` };
      }
      const counter = round2((floor + quoted) / 2);
      return { decision: "counter", counter_unit_price: toStr(counter), delivery_charge: toStr(sup.delivery_charge), reply: { en: `Too low! Lowest I can do is ${fmtINR(counter)} each.`, hi: `इतना कम नहीं हो पाएगा। मेरा आख़िरी दाम ${fmtINR(counter)} है।`, mr: `इतके कमी होणार नाही. माझा शेवटचा भाव ${fmtINR(counter)} आहे.` }[lang] || `Lowest is ${fmtINR(counter)}.` };
    }

    if (path === "/suppliers/buy" && method === "POST") {
      const p = db.players[body.player_id];
      if (p.seen_keys[body.idempotency_key]) return { duplicate: true };
      const sup = SUPPLIERS.find((x) => x.id === body.supplier_id);
      const prod = PRODUCTS.find((x) => x.id === body.product_id);
      if (body.quantity < sup.min_order_qty) throw new Error(`Minimum order quantity for ${sup.name} is ${sup.min_order_qty}.`);
      const floor = round2(prod.base_cost * sup.price_multiplier * sup.min_acceptable_pct);
      if (Number(body.agreed_unit_price) < floor) throw new Error(`Supplier minimum price is ${fmtINR(floor)}.`);
      const total = round2(Number(body.agreed_unit_price) * body.quantity + sup.delivery_charge);
      if (p.player.cash_balance < total) throw new Error(`Need ${fmtINR(total)}, have ${fmtINR(p.player.cash_balance)}.`);
      p.player.cash_balance = round2(p.player.cash_balance - total);
      p.totals.expenses = round2(p.totals.expenses + sup.delivery_charge);
      const cur = p.inventory[prod.id] || { qty: 0, avg_cost: 0, selling_price: prod.suggested_price };
      const effCost = total / body.quantity;
      cur.avg_cost = round2((cur.qty * cur.avg_cost + body.quantity * effCost) / (cur.qty + body.quantity));
      cur.qty += body.quantity;
      p.inventory[prod.id] = cur;
      p.seen_keys[body.idempotency_key] = true;
      p.transactions.unshift({ id: "tx_" + Date.now(), tx_type: "purchase", amount: toStr(-total), profit_delta: toStr(-sup.delivery_charge), description: `Bought ${body.quantity}x ${prod.name_en} from ${sup.name}`, day_number: p.player.day_number, created_at: new Date().toISOString() });
      advanceMission(p, ["buy_stock"], body.quantity);
      bumpSkill(p, "planning", 3);
      saveDB(db);
      return { duplicate: false, quantity_added: body.quantity, total_paid: toStr(total), cash_balance: toStr(p.player.cash_balance) };
    }

    if (path === "/customers/spawn" && method === "POST") {
      const p = db.players[params.get("player_id")];
      const lang = p.player.language_code;
      const [cid, name, pid, shirt, pref] = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
      const pers = PERSONALITIES[pid];
      const stocked = PRODUCTS.filter((x) => (p.inventory[x.id]?.qty || 0) > 0);
      const prod = stocked.length ? stocked[Math.floor(Math.random() * stocked.length)] : PRODUCTS.find((x) => x.id === pref);
      const inv = p.inventory[prod.id] || { qty: 0, avg_cost: prod.base_cost, selling_price: prod.suggested_price };
      const qty = stocked.length ? Math.max(1, Math.min(inv.qty, pers.bulk)) : 1;
      const budget = Math.round(prod.suggested_price * pers.maxPct);
      const opening = Math.max(50, Math.round(inv.selling_price * pers.initPct));
      const pname = lf(prod, "name", lang);
      const greets = {
        en: `Hello! I'm ${name}. I'd like ${qty}x ${pname}. Could you do ${fmtINR(opening)} each?`,
        hi: `नमस्ते! मैं ${name} हूँ। मुझे ${qty} ${pname} चाहिए। क्या ${fmtINR(opening)} प्रति पीस मिलेगा?`,
        mr: `नमस्कार! मी ${name} आहे. मला ${qty} ${pname} हवे आहेत. ${fmtINR(opening)} प्रति नग चालेल का?`,
      };
      return {
        customer_id: cid, name, personality_id: pid, personality_name: pers[lang] || pers.en,
        shirt_color: shirt, voice_pitch: pers.pitch, voice_rate: pers.rate,
        visits_count: p.customer_memory[cid] || 0, product_id: prod.id, product_name: pname,
        product_icon: prod.icon, quantity: qty, in_stock: stocked.length > 0,
        selling_price: toStr(inv.selling_price), unit_cost: toStr(inv.avg_cost),
        opening_offer_unit: toStr(opening), patience: pers.patience,
        greeting: greets[lang] || greets.en, budget_token: String(budget),
      };
    }

    if (path === "/customers/chat" && method === "POST") {
      const p = db.players[body.player_id];
      const lang = p.player.language_code;
      const cust = CUSTOMERS.find((x) => x[0] === body.customer_id);
      const pers = PERSONALITIES[cust[2]];
      const offer = body.explicit_offer_unit != null ? Number(body.explicit_offer_unit) : extractPrice(body.message);
      const budget = Number(body.customer_budget_unit || 400);
      if (offer == null) {
        return { decision: "chat", ai_mode: "mock_dev", reply: { en: "Could you share your price in ₹?", hi: "कृपया ₹ में अपना दाम बताएं।", mr: "कृपया ₹ मध्ये तुमचा भाव सांगा." }[lang], teaching_tip: "Check your cost price before offering a discount!" };
      }
      if (offer <= budget) {
        return { decision: "accept", ai_mode: "mock_dev", satisfaction_delta: 8, reply: { en: `Deal! ${fmtINR(offer)} each sounds fair.`, hi: `पक्का! ${fmtINR(offer)} एकदम सही है।`, mr: `पक्का! ${fmtINR(offer)} अगदी योग्य आहे.` }[lang], teaching_tip: "Great negotiation! Profit = Selling − Cost − Expense." };
      }
      if (body.round_number >= pers.patience) {
        p.stats.total_walkaways++;
        saveDB(db);
        return { decision: "walk_away", ai_mode: "mock_dev", satisfaction_delta: -6, reply: { en: "Sorry, that's above my budget today.", hi: "माफ़ कीजिए, यह मेरे बजट से बाहर है।", mr: "माफ करा, हे माझ्या बजेटबाहेर आहे." }[lang], teaching_tip: "Try meeting halfway next time!" };
      }
      const counter = Math.max(50, Math.round(Math.min(offer - 10, budget) / 10) * 10);
      return { decision: "counter", ai_mode: "mock_dev", customer_offer_unit: toStr(counter), satisfaction_delta: 0, reply: { en: `A bit high! Can we do ${fmtINR(counter)} each?`, hi: `थोड़ा ज़्यादा है! क्या ${fmtINR(counter)} होगा?`, mr: `थोडे महाग आहे! ${fmtINR(counter)} चालेल का?` }[lang], teaching_tip: "Meet halfway only if you still make a profit!" };
    }

    if (path === "/customers/sell" && method === "POST") {
      const p = db.players[body.player_id];
      if (p.seen_keys[body.idempotency_key]) return { duplicate: true };
      const prod = PRODUCTS.find((x) => x.id === body.product_id);
      const inv = p.inventory[prod.id];
      if (!inv || inv.qty < body.quantity) throw new Error("Not enough stock! Buy from a Supplier first.");
      const revenue = round2(Number(body.agreed_unit_price) * body.quantity - Number(body.discount_total || 0));
      const cogs = round2(inv.avg_cost * body.quantity);
      const varExp = round2(prod.variable_expense * body.quantity);
      const gross = round2(revenue - cogs - varExp);
      const tax = gross > 0 ? round2(gross * 0.05) : 0;
      const net = round2(gross - tax);
      inv.qty -= body.quantity;
      p.player.cash_balance = round2(p.player.cash_balance + revenue - tax);
      p.totals.revenue = round2(p.totals.revenue + revenue);
      p.totals.cogs = round2(p.totals.cogs + cogs);
      p.totals.expenses = round2(p.totals.expenses + varExp);
      p.totals.tax = round2(p.totals.tax + tax);
      p.business.reputation_score = Math.max(0, Math.min(100, p.business.reputation_score + (net >= 0 ? 2 : -1)));
      p.customer_memory[body.customer_id] = (p.customer_memory[body.customer_id] || 0) + 1;
      p.stats.total_sales_count++;
      p.seen_keys[body.idempotency_key] = true;
      p.transactions.unshift({ id: "tx_" + Date.now(), tx_type: "sale", amount: toStr(revenue), profit_delta: toStr(net), description: `Sold ${body.quantity}x ${prod.name_en} (Profit ${fmtINR(net)})`, day_number: p.player.day_number, created_at: new Date().toISOString() });
      advanceMission(p, ["sell_units"], body.quantity);
      if (net > 0) advanceMission(p, ["earn_profit"], net);
      advanceMission(p, ["serve_customers"], 1);
      bumpSkill(p, "mathematics", 3);
      bumpSkill(p, "financial_awareness", net >= 0 ? 4 : -2);
      saveDB(db);
      return { duplicate: false, revenue: toStr(revenue), net_profit: toStr(net), tax: toStr(tax), cash_balance: toStr(p.player.cash_balance) };
    }

    if (path === "/missions/claim" && method === "POST") {
      const p = db.players[body.player_id];
      const m = p.missions.find((x) => x.id === body.mission_id);
      if (!m || !m.completed || m.claimed) throw new Error("Mission cannot be claimed.");
      m.claimed = true;
      p.player.cash_balance = round2(p.player.cash_balance + m.reward_cash);
      p.business.reputation_score = Math.min(100, p.business.reputation_score + m.reward_reputation);
      p.transactions.unshift({ id: "tx_" + Date.now(), tx_type: "reward", amount: toStr(m.reward_cash), profit_delta: toStr(m.reward_cash), description: `Mission reward: ${m.title_en}`, day_number: p.player.day_number, created_at: new Date().toISOString() });
      saveDB(db);
      return { reward_cash: toStr(m.reward_cash) };
    }

    if (path === "/rewards/buy" && method === "POST") {
      const p = db.players[body.player_id];
      const r = REWARDS.find((x) => x.id === body.reward_id);
      if (p.owned_rewards.includes(r.id)) throw new Error("Already owned.");
      if (p.player.cash_balance < r.cost) throw new Error(`Need ${fmtINR(r.cost)}.`);
      p.player.cash_balance = round2(p.player.cash_balance - r.cost);
      p.business.reputation_score = Math.min(100, p.business.reputation_score + r.reputation_bonus);
      p.owned_rewards.push(r.id);
      p.transactions.unshift({ id: "tx_" + Date.now(), tx_type: r.reward_type === "luxury" ? "luxury" : "purchase", amount: toStr(-r.cost), profit_delta: "0.00", description: `Acquired: ${r.name_en}`, day_number: p.player.day_number, created_at: new Date().toISOString() });
      saveDB(db);
      return { reward_id: r.id };
    }

    if (path === "/day/advance" && method === "POST") {
      const p = db.players[params.get("player_id")];
      p.player.day_number++;
      const rent = Math.min(p.player.cash_balance, 50);
      p.player.cash_balance = round2(p.player.cash_balance - rent);
      p.totals.expenses = round2(p.totals.expenses + rent);
      p.transactions.unshift({ id: "tx_" + Date.now(), tx_type: "rent", amount: toStr(-rent), profit_delta: toStr(-rent), description: `Day ${p.player.day_number} shop rent`, day_number: p.player.day_number, created_at: new Date().toISOString() });
      saveDB(db);
      return { day_number: p.player.day_number, rent_paid: toStr(rent) };
    }

    if (path === "/events/next" && method === "POST") {
      const p = db.players[params.get("player_id")];
      const ev = EVENTS[Math.floor(Math.random() * EVENTS.length)];
      p.stats.active_event = ev;
      saveDB(db);
      return ev;
    }

    if (path === "/events/resolve" && method === "POST") {
      const p = db.players[body.player_id];
      const ev = EVENTS.find((e) => e.id === body.event_id);
      const ch = ev.choices.find((c) => c.id === body.choice_id);
      p.player.cash_balance = round2(p.player.cash_balance + ch.cash_delta);
      p.business.reputation_score = Math.max(0, Math.min(100, p.business.reputation_score + ch.reputation_delta));
      p.stats.active_event = null;
      saveDB(db);
      return { outcome: ch.outcome[p.player.language_code] || ch.outcome.en };
    }

    if (path === "/academy/complete" && method === "POST") {
      const p = db.players[body.player_id];
      if (!p.stats.completed_lessons.includes(body.lesson_id)) {
        p.stats.completed_lessons.push(body.lesson_id);
        bumpSkill(p, "financial_awareness", 5);
        bumpSkill(p, "logical_reasoning", 3);
        saveDB(db);
      }
      return { completed_lessons: p.stats.completed_lessons };
    }

    if (path === "/wallet/tx" && method === "POST") {
      const p = db.players[body.player_id];
      if (!p) throw new Error("Player not found.");
      const amt = round2(Number(body.amount || 0));
      if (amt < 0 && p.player.cash_balance + amt < 0) {
        throw new Error(`Not enough cash! Need ${fmtINR(-amt)}.`);
      }
      p.player.cash_balance = round2(p.player.cash_balance + amt);
      if (amt > 0 && body.tx_type === "sale") p.totals.revenue = round2(p.totals.revenue + amt);
      if (amt < 0 && (body.tx_type === "salary" || body.tx_type === "expense")) p.totals.expenses = round2(p.totals.expenses + Math.abs(amt));
      p.transactions.unshift({
        id: "tx_" + Date.now() + "_" + Math.floor(Math.random() * 999),
        tx_type: body.tx_type || (amt >= 0 ? "sale" : "property"),
        amount: toStr(amt),
        profit_delta: toStr(body.profit_delta != null ? Number(body.profit_delta) : amt),
        description: body.description || "Empire transaction",
        day_number: p.player.day_number,
        created_at: new Date().toISOString(),
      });
      if (p.transactions.length > 80) p.transactions.length = 80;
      saveDB(db);
      return { cash_balance: toStr(p.player.cash_balance) };
    }

    throw new Error(`Unsupported route in standalone mode: ${path}`);
  }

  return { handle };
})();
