"""Idempotent seed data for MY BUSINESS EMPIRE."""

from __future__ import annotations

from decimal import Decimal

from sqlalchemy.orm import Session

from app.db.models import (
    Achievement,
    BusinessCategory,
    Customer,
    CustomerPersonality,
    GameLevel,
    Language,
    Mission,
    Product,
    Property,
    Reward,
    Supplier,
)


def seed_database(db: Session) -> None:
    """Seed all core game data safely (idempotent)."""
    # 1. Languages
    languages = [
        ("en", "English", "English", "en-IN", "en-IN"),
        ("hi", "Hindi", "हिन्दी", "hi-IN", "hi-IN"),
        ("mr", "Marathi", "मराठी", "mr-IN", "mr-IN"),
    ]
    for code, en_name, native, tts, stt in languages:
        if not db.get(Language, code):
            db.add(Language(code=code, name_english=en_name, name_native=native, tts_locale=tts, stt_locale=stt))

    # 2. Seven Game Levels
    levels = [
        (1, "young_entrepreneur", "level_1_title", Decimal("5000"), 0, 0, Decimal("0.80"), {"businesses": ["toy_shop", "lemonade_stall"], "reward": "Bicycle"}),
        (2, "shop_owner", "level_2_title", Decimal("25000"), 70, 3, Decimal("0.60"), {"businesses": ["grocery", "clothing", "stationery"], "reward": "Scooter"}),
        (3, "business_owner", "level_3_title", Decimal("100000"), 75, 5, Decimal("0.55"), {"businesses": ["restaurant", "bakery", "electronics"], "reward": "Car"}),
        (4, "smart_investor", "level_4_title", Decimal("500000"), 80, 7, Decimal("0.50"), {"features": ["real_estate", "investments", "loans"], "reward": "Apartment"}),
        (5, "business_tycoon", "level_5_title", Decimal("2500000"), 82, 8, Decimal("0.45"), {"features": ["malls", "chains", "acquisitions"], "reward": "Sports Car"}),
        (6, "industrialist", "level_6_title", Decimal("10000000"), 85, 9, Decimal("0.40"), {"features": ["factories", "supply_chains", "multi_city"], "reward": "Private Jet"}),
        (7, "global_leader", "level_7_title", Decimal("100000000"), 90, 10, Decimal("0.35"), {"features": ["global_trade", "imports_exports", "multinationals"], "reward": "Global HQ"}),
    ]
    for lvl, slug, tkey, nw, rep, mis, debt, unlock in levels:
        if not db.get(GameLevel, lvl):
            db.add(
                GameLevel(
                    level=lvl,
                    slug=slug,
                    title_key=tkey,
                    required_net_worth=nw,
                    required_reputation=rep,
                    required_missions=mis,
                    max_debt_ratio=debt,
                    unlock_summary=unlock,
                )
            )
    db.flush()

    # 3. Twenty Business Categories (Toy Shop is primary MVP playable shop)
    categories = [
        ("toy_shop", "biz_toy_shop", 1, Decimal("0"), Decimal("50"), Decimal("5"), {"mechanics": ["stock", "pricing", "bargaining"]}, True),
        ("grocery", "biz_grocery", 2, Decimal("8000"), Decimal("100"), Decimal("5"), {"mechanics": ["expiry", "suppliers", "bulk"]}, False),
        ("real_estate", "biz_real_estate", 4, Decimal("50000"), Decimal("500"), Decimal("10"), {"mechanics": ["valuation", "renovation", "rent"]}, False),
        ("restaurant", "biz_restaurant", 3, Decimal("25000"), Decimal("300"), Decimal("5"), {"mechanics": ["recipes", "wastage", "menu"]}, False),
        ("bakery", "biz_bakery", 3, Decimal("20000"), Decimal("250"), Decimal("5"), {"mechanics": ["freshness", "ingredients"]}, False),
        ("clothing", "biz_clothing", 2, Decimal("12000"), Decimal("150"), Decimal("5"), {"mechanics": ["seasons", "sizes", "discounts"]}, False),
        ("electronics", "biz_electronics", 3, Decimal("35000"), Decimal("350"), Decimal("12"), {"mechanics": ["warranty", "returns", "specs"]}, False),
        ("construction", "biz_construction", 5, Decimal("200000"), Decimal("1500"), Decimal("12"), {"mechanics": ["materials", "labour", "deadlines"]}, False),
        ("agriculture", "biz_agriculture", 4, Decimal("60000"), Decimal("400"), Decimal("0"), {"mechanics": ["harvest", "weather", "markets"]}, False),
        ("hotel", "biz_hotel", 5, Decimal("300000"), Decimal("2500"), Decimal("12"), {"mechanics": ["rooms", "hospitality", "ratings"]}, False),
        ("auto_dealership", "biz_auto_dealership", 5, Decimal("400000"), Decimal("3000"), Decimal("18"), {"mechanics": ["financing", "test_drives"]}, False),
        ("digital_marketing", "biz_digital_marketing", 4, Decimal("45000"), Decimal("500"), Decimal("12"), {"mechanics": ["campaigns", "roi", "clients"]}, False),
        ("it_company", "biz_it_company", 5, Decimal("150000"), Decimal("2000"), Decimal("12"), {"mechanics": ["projects", "developers", "sla"]}, False),
        ("delivery", "biz_delivery", 3, Decimal("30000"), Decimal("400"), Decimal("5"), {"mechanics": ["fleet", "routes", "timeliness"]}, False),
        ("jewellery", "biz_jewellery", 5, Decimal("500000"), Decimal("4000"), Decimal("3"), {"mechanics": ["trust", "rates", "craft"]}, False),
        ("event_management", "biz_event_management", 4, Decimal("40000"), Decimal("350"), Decimal("12"), {"mechanics": ["budgets", "vendors", "satisfaction"]}, False),
        ("manufacturing", "biz_manufacturing", 6, Decimal("1000000"), Decimal("10000"), Decimal("12"), {"mechanics": ["raw_materials", "quality_control", "logistics"]}, False),
        ("supermarket_chain", "biz_supermarket_chain", 5, Decimal("350000"), Decimal("4500"), Decimal("5"), {"mechanics": ["multi_branch", "delegation"]}, False),
        ("shopping_mall", "biz_shopping_mall", 5, Decimal("1500000"), Decimal("15000"), Decimal("12"), {"mechanics": ["tenants", "footfall", "leasing"]}, False),
        ("renewable_energy", "biz_renewable_energy", 6, Decimal("2000000"), Decimal("12000"), Decimal("5"), {"mechanics": ["solar", "sustainability", "contracts"]}, False),
    ]
    for cid, nkey, lvl, cost, rent, tax, mech, mvp in categories:
        if not db.get(BusinessCategory, cid):
            db.add(
                BusinessCategory(
                    id=cid,
                    name_key=nkey,
                    unlock_level=lvl,
                    startup_cost=cost,
                    daily_rent=rent,
                    tax_rate_pct=tax,
                    mechanics_json=mech,
                    is_mvp_playable=mvp,
                )
            )
    db.flush()

    # 4. Toy Shop Products (8 colorful, relatable items)
    products = [
        ("rc_car", "toy_shop", "RC Race Car", "रिमोट कार", "रिमोट रेस कार", "🏎️", "#ef4444", Decimal("450"), Decimal("750"), Decimal("20"), 5,
         "Fast rechargeable remote-control car with LED headlights.", "एलईडी लाइट वाली तेज़ रिमोट कंट्रोल कार.", "LED लाईट असलेली वेगवान रिमोट कंट्रोल कार."),
        ("blocks_set", "toy_shop", "Building Blocks", "बिल्डिंग ब्लॉक्स", "बिल्डिंग ब्लॉक्स", "🧱", "#f59e0b", Decimal("250"), Decimal("450"), Decimal("15"), 4,
         "100 colorful interlocking blocks for creative builders.", "100 रंग-बिरंगे क्रिएटिव ब्लॉक्स का सेट.", "100 रंगीबेरंगी क्रिएटिव्ह ब्लॉक्सचा सेट."),
        ("teddy_bear", "toy_shop", "Teddy Bear", "टेडी बियर", "टेडी बेअर", "🧸", "#d97706", Decimal("220"), Decimal("400"), Decimal("12"), 5,
         "Super soft cuddly plush bear — kids' favourite gift.", "मुलायम प्यारा टेडी बियर — बच्चों का पसंदीदा.", "मऊसूत गोंडस टेडी बेअर — मुलांचा आवडता."),
        ("art_kit", "toy_shop", "Art & Craft Kit", "आर्ट और क्राफ्ट किट", "आर्ट अँड क्राफ्ट किट", "🎨", "#ec4899", Decimal("180"), Decimal("340"), Decimal("10"), 4,
         "Crayons, paints, brushes and origami papers in a box.", "रंग, ब्रश और क्राफ्ट पेपर का पूरा सेट.", "रंग, ब्रश आणि क्राफ्ट पेपरचा पूर्ण सेट."),
        ("cricket_set", "toy_shop", "Junior Cricket Set", "क्रिकेट सेट", "ज्युनिअर क्रिकेट सेट", "🏏", "#10b981", Decimal("320"), Decimal("580"), Decimal("20"), 4,
         "Lightweight wooden bat, stumps and soft tennis ball.", "हल्का बैट, स्टंप और टेनिस बॉल का सेट.", "हलकी बॅट, स्टंप आणि टेनिस बॉलचा सेट."),
        ("puzzle_board", "toy_shop", "India Map Puzzle", "इंडिया मैप पज़ल", "भारत नकाशा कोडे", "🧩", "#3b82f6", Decimal("140"), Decimal("270"), Decimal("10"), 5,
         "Fun wooden state puzzle that teaches geography.", "राज्यों को सिखाने वाला मज़ेदार लकड़ी का पज़ल.", "राज्ये शिकवणारे मजेशीर लाकडी कोडे."),
        ("mini_robot", "toy_shop", "Mini Talking Robot", "मिनी रोबोट", "मिनी रोबोट", "🤖", "#6366f1", Decimal("520"), Decimal("880"), Decimal("25"), 5,
         "Smart light-up toy robot that dances and counts.", "गाने और नाचने वाला स्मार्ट मिनी रोबोट.", "नाचणारा आणि मोजणारा स्मार्ट मिनी रोबोट."),
        ("color_pencils", "toy_shop", "Color Pencils Pack", "कलर पेंसिल पैक", "रंगीत पेन्सिल पॅक", "✏️", "#14b8a6", Decimal("60"), Decimal("120"), Decimal("5"), 4,
         "24 smooth bright shades for school projects.", "स्कूल प्रोजेक्ट के लिए 24 चमकदार रंग.", "शाळेच्या प्रोजेक्टसाठी 24 तेजस्वी रंग."),
    ]
    for p in products:
        if not db.get(Product, p[0]):
            db.add(
                Product(
                    id=p[0], category_id=p[1], name_en=p[2], name_hi=p[3], name_mr=p[4],
                    icon_emoji=p[5], color_hex=p[6], base_cost=p[7], suggested_price=p[8],
                    variable_expense=p[9], quality_rating=p[10],
                    description_en=p[11], description_hi=p[12], description_mr=p[13],
                )
            )
    db.flush()

    # 5. Suppliers (5 distinct negotiation profiles)
    suppliers = [
        ("sup_bharat_wholesale", "Bharat Wholesale Hub", "wholesale", 4, 3, 6, Decimal("8"), Decimal("60"), 1, Decimal("0.98"), Decimal("0.88"),
         "Namaste! Order 6 or more units and I can offer a bulk discount.",
         "नमस्ते! 6 या ज़्यादा पीस लेने पर मैं थोक छूट दूँगा।",
         "नमस्कार! 6 किंवा त्यापेक्षा जास्त नग घेतल्यास मी घाऊक सूट देईन."),
        ("sup_pune_dist", "Local Star Distributors", "local_distributor", 4, 2, 5, Decimal("6"), Decimal("30"), 1, Decimal("1.02"), Decimal("0.90"),
         "Hello neighbour! Fast same-day delivery with low shipping cost.",
         "नमस्ते दोस्त! कम डिलीवरी चार्ज में तेज़ सप्लाई मिलेगी।",
         "नमस्कार मित्रा! कमी डिलिव्हरी खर्चात झटपट माल मिळेल."),
        ("sup_makeindia", "HappyToys Factory", "manufacturer", 5, 5, 10, Decimal("12"), Decimal("100"), 2, Decimal("0.92"), Decimal("0.85"),
         "Direct from our factory! Best quality and big savings on large orders.",
         "सीधे फैक्ट्री से! बड़े ऑर्डर पर सबसे बढ़िया दाम मिलेगा।",
         "थेट कारखान्यातून! मोठ्या ऑर्डरवर सर्वोत्तम भाव मिळेल."),
        ("sup_royal", "Royal Premium Imports", "premium", 5, 2, 4, Decimal("5"), Decimal("80"), 1, Decimal("1.10"), Decimal("0.92"),
         "Top-grade gift-boxed toys! Customers love our lasting quality.",
         "प्रीमियम क्वालिटी खिलौने! आपके ग्राहक ज़रूर खुश होंगे।",
         "प्रीमियम दर्जाची खेळणी! तुमचे ग्राहक नक्कीच खूश होतील."),
        ("sup_budget", "SmartSaver Depot", "budget", 3, 3, 8, Decimal("10"), Decimal("40"), 2, Decimal("0.90"), Decimal("0.86"),
         "Lowest starting prices in town — compare quality before ordering!",
         "शहर के सबसे कम दाम — ऑर्डर से पहले क्वालिटी ज़रूर देखें!",
         "शहरातील सर्वात कमी दर — ऑर्डरपूर्वी दर्जा नक्की तपासा!"),
    ]
    for s in suppliers:
        if not db.get(Supplier, s[0]):
            db.add(
                Supplier(
                    id=s[0], name=s[1], supplier_type=s[2], quality_rating=s[3],
                    min_order_qty=s[4], bulk_discount_qty=s[5], bulk_discount_pct=s[6],
                    delivery_charge=s[7], delivery_days=s[8], price_multiplier=s[9],
                    min_acceptable_pct=s[10], greeting_en=s[11], greeting_hi=s[12], greeting_mr=s[13],
                )
            )
    db.flush()

    # 6. All 12 Customer Personalities
    personalities = [
        ("bargainer", "Bargainer", "मोल-भाव करने वाला", "घासाघीस करणारा", Decimal("0.85"), 3, Decimal("0.40"), Decimal("0.96"), Decimal("0.78"), 1, Decimal("1.05"), Decimal("1.04")),
        ("budget", "Budget-Conscious", "बजट का ध्यान रखने वाला", "बजेट जपणारा", Decimal("0.92"), 2, Decimal("0.50"), Decimal("0.92"), Decimal("0.82"), 1, Decimal("0.95"), Decimal("0.98")),
        ("premium", "Premium Buyer", "प्रीमियम ग्राहक", "प्रीमियम ग्राहक", Decimal("0.25"), 3, Decimal("0.95"), Decimal("1.18"), Decimal("1.00"), 1, Decimal("0.90"), Decimal("0.95")),
        ("impatient", "Impatient Buyer", "जल्दी वाला ग्राहक", "घाईत असलेला ग्राहक", Decimal("0.50"), 1, Decimal("0.60"), Decimal("1.05"), Decimal("0.96"), 1, Decimal("1.15"), Decimal("1.18")),
        ("loyal", "Loyal Customer", "पक्का ग्राहक", "विश्वासू ग्राहक", Decimal("0.40"), 4, Decimal("0.75"), Decimal("1.08"), Decimal("0.95"), 2, Decimal("1.00"), Decimal("1.00")),
        ("confused", "Confused Buyer", "सवाल पूछने वाला ग्राहक", "गोंधळलेला ग्राहक", Decimal("0.55"), 4, Decimal("0.70"), Decimal("1.02"), Decimal("0.92"), 1, Decimal("1.12"), Decimal("0.90")),
        ("bulk", "Bulk Purchaser", "थोक खरीदार", "घाऊक खरेदीदार", Decimal("0.80"), 3, Decimal("0.55"), Decimal("0.93"), Decimal("0.80"), 3, Decimal("0.85"), Decimal("0.96")),
        ("difficult", "Difficult Customer", "कठिन ग्राहक", "कठीण ग्राहक", Decimal("0.90"), 2, Decimal("0.85"), Decimal("0.90"), Decimal("0.76"), 1, Decimal("0.88"), Decimal("1.08")),
        ("first_time", "First-Time Visitor", "नया ग्राहक", "पहिल्यांदा आलेला ग्राहक", Decimal("0.60"), 3, Decimal("0.65"), Decimal("1.00"), Decimal("0.90"), 1, Decimal("1.08"), Decimal("1.02")),
        ("returning", "Returning Customer", "दोबारा आया ग्राहक", "पुन्हा आलेला ग्राहक", Decimal("0.45"), 3, Decimal("0.70"), Decimal("1.06"), Decimal("0.94"), 1, Decimal("1.02"), Decimal("1.00")),
        ("price_sensitive", "Price-Sensitive Buyer", "दाम पर ध्यान देने वाला", "किंमत पाहणारा ग्राहक", Decimal("0.95"), 2, Decimal("0.45"), Decimal("0.91"), Decimal("0.79"), 1, Decimal("0.98"), Decimal("1.00")),
        ("quality_conscious", "Quality-Conscious Buyer", "क्वालिटी पसंद ग्राहक", "दर्जा पाहणारा ग्राहक", Decimal("0.35"), 3, Decimal("0.95"), Decimal("1.14"), Decimal("0.98"), 1, Decimal("0.92"), Decimal("0.94")),
    ]
    for cp in personalities:
        if not db.get(CustomerPersonality, cp[0]):
            db.add(
                CustomerPersonality(
                    id=cp[0], name_en=cp[1], name_hi=cp[2], name_mr=cp[3],
                    price_sensitivity=cp[4], patience=cp[5], quality_focus=cp[6],
                    max_willing_pct=cp[7], initial_offer_pct=cp[8], bulk_bonus_qty=cp[9],
                    voice_pitch=cp[10], voice_rate=cp[11],
                )
            )
    db.flush()

    # 7. Customers mapped across all 12 personalities
    customers = [
        ("cust_aarav", "Aarav", "bargainer", "#3b82f6", "kid", "rc_car"),
        ("cust_ananya", "Ananya", "premium", "#ec4899", "parent", "mini_robot"),
        ("cust_rohan", "Rohan", "budget", "#10b981", "parent", "blocks_set"),
        ("cust_meera", "Meera", "impatient", "#f59e0b", "adult", "teddy_bear"),
        ("cust_kabir", "Kabir", "loyal", "#6366f1", "parent", "cricket_set"),
        ("cust_sneha", "Sneha", "confused", "#a855f7", "adult", "puzzle_board"),
        ("cust_vikram", "Vikram", "bulk", "#0ea5e9", "teacher", "color_pencils"),
        ("cust_priya", "Priya", "difficult", "#ef4444", "adult", "rc_car"),
        ("cust_dev", "Dev", "first_time", "#14b8a6", "kid", "art_kit"),
        ("cust_kavita", "Kavita", "returning", "#f97316", "parent", "teddy_bear"),
        ("cust_arjun", "Arjun", "price_sensitive", "#84cc16", "student", "blocks_set"),
        ("cust_pooja", "Pooja", "quality_conscious", "#06b6d4", "parent", "mini_robot"),
    ]
    for c in customers:
        if not db.get(Customer, c[0]):
            db.add(
                Customer(
                    id=c[0], name=c[1], personality_id=c[2], shirt_color=c[3],
                    age_group=c[4], preferred_product_id=c[5],
                )
            )
    db.flush()

    # 8. Missions (10 progressive daily/entrepreneurship challenges)
    missions = [
        ("m_buy_first_stock", 1, "buy_stock", Decimal("5"), Decimal("200"), 4, "planning",
         "Stock Your Shelves", "दुकान में माल भरें", "दुकानात माल भरा",
         "Buy at least 5 toys from a supplier to get started.",
         "शुरुआत करने के लिए सप्लायर से कम से कम 5 खिलौने खरीदें।",
         "सुरुवात करण्यासाठी सप्लायरकडून किमान 5 खेळणी खरेदी करा."),
        ("m_first_3_sales", 1, "sell_units", Decimal("3"), Decimal("300"), 6, "communication",
         "Sell 3 Toys Today", "आज 3 खिलौने बेचें", "आज 3 खेळणी विका",
         "Serve customers and complete 3 unit sales.",
         "ग्राहकों की सेवा करें और 3 खिलौने बेचें।",
         "ग्राहकांना सेवा द्या आणि 3 खेळणी विका."),
        ("m_earn_profit_1000", 1, "earn_profit", Decimal("1000"), Decimal("400"), 8, "financial_awareness",
         "Earn ₹1,000 Profit", "₹1,000 का मुनाफ़ा कमाएं", "₹1,000 नफा कमवा",
         "Make smart prices and earn ₹1,000 total net profit.",
         "सही दाम लगाकर कुल ₹1,000 शुद्ध मुनाफ़ा कमाएं।",
         "योग्य किंमत ठरवून एकूण ₹1,000 निव्वळ नफा कमवा."),
        ("m_serve_5_customers", 1, "serve_customers", Decimal("5"), Decimal("350"), 8, "negotiation",
         "Serve 5 Happy Customers", "5 ग्राहकों की सेवा करें", "5 ग्राहकांना सेवा द्या",
         "Negotiate and close deals with 5 customers.",
         "5 ग्राहकों से बात करें और डील पूरी करें।",
         "5 ग्राहकांशी संवाद साधून व्यवहार पूर्ण करा."),
        ("m_reputation_75", 1, "reputation_target", Decimal("75"), Decimal("500"), 5, "leadership",
         "Reach 75 Reputation", "75 प्रतिष्ठा हासिल करें", "75 प्रतिष्ठा मिळवा",
         "Deliver great service and fair prices to reach 75/100.",
         "अच्छी सेवा और सही दाम से 75/100 प्रतिष्ठा पाएं।",
         "चांगल्या सेवेने आणि योग्य भावाने 75/100 प्रतिष्ठा मिळवा."),
        ("m_sell_10_units", 1, "sell_units", Decimal("10"), Decimal("600"), 10, "mathematics",
         "Top Seller: 10 Toys", "टॉप सेलर: 10 खिलौने", "टॉप सेलर: 10 खेळणी",
         "Sell 10 toys while keeping healthy profit margins.",
         "अच्छा मुनाफ़ा रखते हुए 10 खिलौने बेचें।",
         "चांगला नफा टिकवत 10 खेळणी विका."),
    ]
    for m in missions:
        if not db.get(Mission, m[0]):
            db.add(
                Mission(
                    id=m[0], level_required=m[1], mission_type=m[2], target_value=m[3],
                    reward_cash=m[4], reward_reputation=m[5], skill_tag=m[6],
                    title_en=m[7], title_hi=m[8], title_mr=m[9],
                    desc_en=m[10], desc_hi=m[11], desc_mr=m[12],
                )
            )
    db.flush()

    # 9. Rewards (Productive vs Luxury!)
    rewards = [
        ("rew_display_shelf", "Shiny Display Shelf", "चमकदार डिस्प्ले शेल्फ", "चमकदार डिस्प्ले शेल्फ", "🗄️", "productive", Decimal("800"), 1, 6),
        ("rew_bicycle", "Delivery Bicycle", "डिलीवरी साइकिल", "डिलिव्हरी सायकल", "🚲", "productive", Decimal("1500"), 1, 8),
        ("rew_shop_sign", "LED Glow Signboard", "LED ग्लो बोर्ड", "LED ग्लो बोर्ड", "✨", "productive", Decimal("1200"), 1, 7),
        ("rew_cool_outfit", "Entrepreneur Jacket", "एंटरप्रेन्योर जैकेट", "उद्योजक जॅकेट", "🧥", "luxury", Decimal("900"), 1, 2),
        ("rew_pet_pup", "Shop Mascot Puppy", "दुकान का प्यारा पपी", "दुकानाचा गोंडस पपी", "🐶", "luxury", Decimal("1400"), 1, 4),
        ("rew_scooter", "City Scooter", "सिटी स्कूटर", "सिटी स्कूटर", "🛵", "luxury", Decimal("12000"), 2, 5),
        ("rew_car", "Family Car", "फैमिली कार", "फॅमिली कार", "🚗", "luxury", Decimal("90000"), 3, 8),
        ("rew_apartment", "Sunny Apartment", "सनी अपार्टमेंट", "सनी अपार्टमेंट", "🏢", "productive", Decimal("450000"), 4, 10),
    ]
    for r in rewards:
        if not db.get(Reward, r[0]):
            db.add(
                Reward(
                    id=r[0], name_en=r[1], name_hi=r[2], name_mr=r[3],
                    icon_emoji=r[4], reward_type=r[5], cost=r[6],
                    level_required=r[7], reputation_bonus=r[8],
                )
            )
    db.flush()

    # 10. Achievements
    achievements = [
        ("ach_first_sale", "🎉", "First Sale!", "पहली बिक्री!", "पहिली विक्री!",
         "Completed your very first customer sale.", "आपने अपनी पहली बिक्री पूरी की।", "तुम्ही तुमची पहिली विक्री पूर्ण केली."),
        ("ach_smart_buyer", "📦", "Smart Buyer", "समझदार खरीदार", "हुशार खरेदीदार",
         "Negotiated wholesale stock from a supplier.", "सप्लायर से थोक सामान खरीदा।", "सप्लायरकडून घाऊक माल खरेदी केला."),
        ("ach_voice_pro", "🎤", "Confident Speaker", "आत्मविश्वासी वक्ता", "आत्मविश्वासू वक्ता",
         "Talked to an AI customer using voice or chat.", "AI ग्राहक से बात की।", "AI ग्राहकाशी संवाद साधला."),
        ("ach_math_whiz", "🧮", "Profit Master", "मुनाफ़ा मास्टर", "नफा मास्टर",
         "Earned over ₹1,000 in net profit.", "₹1,000 से अधिक शुद्ध मुनाफ़ा कमाया।", "₹1,000 पेक्षा जास्त निव्वळ नफा कमावला."),
    ]
    for a in achievements:
        if not db.get(Achievement, a[0]):
            db.add(
                Achievement(
                    id=a[0], badge_emoji=a[1], title_en=a[2], title_hi=a[3], title_mr=a[4],
                    desc_en=a[5], desc_hi=a[6], desc_mr=a[7],
                )
            )
    db.flush()

    # 11. Sample Properties (Level 4 Real Estate Preview)
    props = [
        ("prop_corner_shop", None, "Market Corner Shop", "shop", Decimal("350000"), Decimal("350000"), Decimal("18000"), Decimal("2000"), 88, 82),
        ("prop_cozy_flat", None, "Garden View Flat", "apartment", Decimal("550000"), Decimal("550000"), Decimal("24000"), Decimal("3500"), 80, 90),
        ("prop_main_plot", None, "Sunrise Land Plot", "land", Decimal("400000"), Decimal("400000"), Decimal("0"), Decimal("500"), 75, 100),
    ]
    for pr in props:
        if not db.get(Property, pr[0]):
            db.add(
                Property(
                    id=pr[0], owner_id=pr[1], name=pr[2], property_type=pr[3],
                    purchase_price=pr[4], current_value=pr[5], monthly_rent_income=pr[6],
                    maintenance_cost=pr[7], location_score=pr[8], condition_score=pr[9],
                )
            )
    db.commit()
