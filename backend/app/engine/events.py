"""Fair random business challenge & event generator scaled by level."""

from __future__ import annotations

import random

BUSINESS_EVENTS = [
    {
        "id": "heavy_rain",
        "min_level": 1,
        "weather": "rain",
        "icon": "🌧️",
        "title": {
            "en": "Heavy Rain Alert!",
            "hi": "तेज़ बारिश की चेतावनी!",
            "mr": "मुसळधार पावसाचा इशारा!",
        },
        "description": {
            "en": "Monsoon rain slowed down foot traffic. What should your shop do today?",
            "hi": "बारिश के कारण दुकान में ग्राहक कम आ रहे हैं। आज आप क्या करेंगे?",
            "mr": "पावसामुळे दुकानात ग्राहक कमी येत आहेत. आज तुम्ही काय कराल?",
        },
        "choices": [
            {
                "id": "rain_umbrella_promo",
                "label": {
                    "en": "Run a cozy rainy-day offer (Cost ₹150, +8 reputation)",
                    "hi": "बारिश स्पेशल ऑफर चलाएं (खर्च ₹150, +8 प्रतिष्ठा)",
                    "mr": "पावसाळी स्पेशल ऑफर सुरू करा (खर्च ₹150, +8 प्रतिष्ठा)",
                },
                "cash_delta": -150,
                "reputation_delta": 8,
                "skill": "marketing",
                "outcome_en": "Great thinking! Warm hospitality turned a slow day into loyal customers.",
                "outcome_hi": "बहुत बढ़िया सोच! अच्छे व्यवहार से बारिश में भी ग्राहक खुश हुए।",
                "outcome_mr": "छान विचार! चांगल्या सेवेमुळे पावसातही ग्राहक खूश झाले.",
            },
            {
                "id": "rain_wait",
                "label": {
                    "en": "Save money & organize stock (Cost ₹0, +2 reputation)",
                    "hi": "पैसे बचाएं और स्टॉक व्यवस्थित करें (खर्च ₹0, +2 प्रतिष्ठा)",
                    "mr": "पैसे वाचवा आणि स्टॉक व्यवस्थित लावा (खर्च ₹0, +2 प्रतिष्ठा)",
                },
                "cash_delta": 0,
                "reputation_delta": 2,
                "skill": "planning",
                "outcome_en": "Smart cash preservation! Your shelves look spotless for sunny days.",
                "outcome_hi": "समझदारी से पैसे बचाए! आपकी दुकान अगले दिन के लिए तैयार है।",
                "outcome_mr": "हुशारीने पैसे वाचवले! तुमचे दुकान पुढील दिवसासाठी सज्ज आहे.",
            },
        ],
    },
    {
        "id": "electricity_spike",
        "min_level": 1,
        "weather": "clear",
        "icon": "⚡",
        "title": {
            "en": "Higher Electricity Bill",
            "hi": "बिजली का बिल बढ़ गया",
            "mr": "विजेचे बिल वाढले",
        },
        "description": {
            "en": "Summer cooling pushed your shop electricity bill up by ₹200.",
            "hi": "गर्मी में कूलिंग के कारण बिजली का बिल ₹200 बढ़ गया।",
            "mr": "उन्हाळ्यात कूलिंगमुळे विजेचे बिल ₹200 ने वाढले आहे.",
        },
        "choices": [
            {
                "id": "pay_and_save_energy",
                "label": {
                    "en": "Pay ₹200 & switch to LED bulbs (+5 reputation, saves later)",
                    "hi": "₹200 भरें और LED बल्ब लगाएं (+5 प्रतिष्ठा)",
                    "mr": "₹200 भरा आणि LED बल्ब वापरा (+5 प्रतिष्ठा)",
                },
                "cash_delta": -200,
                "reputation_delta": 5,
                "skill": "risk_management",
                "outcome_en": "Responsible choice! Paying bills on time keeps your shop trustworthy.",
                "outcome_hi": "ज़िम्मेदार निर्णय! समय पर बिल भरने से दुकान पर भरोसा बढ़ता है।",
                "outcome_mr": "जबाबदार निर्णय! वेळेवर बिल भरल्याने दुकानावरील विश्वास वाढतो.",
            },
            {
                "id": "delay_bill",
                "label": {
                    "en": "Delay payment (₹0 now, -6 reputation penalty)",
                    "hi": "बिल बाद में भरें (अभी ₹0, -6 प्रतिष्ठा)",
                    "mr": "बिल नंतर भरा (आत्ता ₹0, -6 प्रतिष्ठा)",
                },
                "cash_delta": 0,
                "reputation_delta": -6,
                "skill": "finance",
                "outcome_en": "Delaying bills hurts your business reputation and risks late fees.",
                "outcome_hi": "बिल टालने से दुकान की छवि खराब होती है और जुर्माना लग सकता है।",
                "outcome_mr": "बिल टाळल्याने दुकानाची प्रतिमा खराब होते आणि दंड लागू शकतो.",
            },
        ],
    },
    {
        "id": "bulk_school_order",
        "min_level": 1,
        "weather": "clear",
        "icon": "🏫",
        "title": {
            "en": "School Gift Inquiry!",
            "hi": "स्कूल से बड़े ऑर्डर का मौका!",
            "mr": "शाळेकडून मोठ्या ऑर्डरची संधी!",
        },
        "description": {
            "en": "A nearby school wants small gift toys for Children's Day!",
            "hi": "पास का स्कूल बाल दिवस के लिए गिफ्ट खिलौने खरीदना चाहता है!",
            "mr": "जवळच्या शाळेला बालदिनासाठी भेटवस्तूंची खेळणी हवी आहेत!",
        },
        "choices": [
            {
                "id": "sponsor_wrap",
                "label": {
                    "en": "Accept & gift-wrap them (+₹600 bonus, +10 reputation)",
                    "hi": "स्वीकार करें और गिफ्ट पैक करें (+₹600 बोनस, +10 प्रतिष्ठा)",
                    "mr": "स्वीकारा आणि गिफ्ट पॅक करा (+₹600 बोनस, +10 प्रतिष्ठा)",
                },
                "cash_delta": 600,
                "reputation_delta": 10,
                "skill": "leadership",
                "outcome_en": "Awesome! Teachers loved your service and recommended your shop to parents.",
                "outcome_hi": "शानदार! टीचर्स को आपकी सेवा पसंद आई और उन्होंने माता-पिता को भी बताया।",
                "outcome_mr": "छान! शिक्षकांना तुमची सेवा आवडली आणि त्यांनी पालकांनाही सुचवले.",
            },
            {
                "id": "donate_two_toys",
                "label": {
                    "en": "Donate 2 extra toys to library (+₹200, +15 reputation)",
                    "hi": "लाइब्रेरी को 2 खिलौने दान करें (+₹200, +15 प्रतिष्ठा)",
                    "mr": "लायब्ररीला 2 खेळणी भेट द्या (+₹200, +15 प्रतिष्ठा)",
                },
                "cash_delta": 200,
                "reputation_delta": 15,
                "skill": "social_responsibility",
                "outcome_en": "Wonderful social responsibility! The whole neighbourhood admires your shop.",
                "outcome_hi": "बहुत अच्छी सामाजिक सोच! पूरे मोहल्ले ने आपकी दुकान की तारीफ़ की।",
                "outcome_mr": "खूप चांगली सामाजिक जाणीव! संपूर्ण परिसराने तुमच्या दुकानाचे कौतुक केले.",
            },
        ],
    },
    {
        "id": "competitor_sale",
        "min_level": 1,
        "weather": "clear",
        "icon": "🏪",
        "title": {
            "en": "Competitor Flash Sale!",
            "hi": "पड़ोसी दुकान पर सेल!",
            "mr": "शेजारच्या दुकानात सेल!",
        },
        "description": {
            "en": "A rival toy shop announced 10% off. How will you respond?",
            "hi": "एक दूसरी खिलौनों की दुकान ने 10% छूट दी है। आप क्या करेंगे?",
            "mr": "दुसऱ्या खेळण्यांच्या दुकानाने 10% सूट जाहीर केली आहे. तुम्ही काय कराल?",
        },
        "choices": [
            {
                "id": "service_upgrade",
                "label": {
                    "en": "Offer friendly demo & warranty cards (Cost ₹100, +9 reputation)",
                    "hi": "बेहतर सेवा और डेमो दें (खर्च ₹100, +9 प्रतिष्ठा)",
                    "mr": "चांगली सेवा आणि डेमो द्या (खर्च ₹100, +9 प्रतिष्ठा)",
                },
                "cash_delta": -100,
                "reputation_delta": 9,
                "skill": "problem_solving",
                "outcome_en": "Smart! Cutting prices isn't the only way — great service wins loyal buyers.",
                "outcome_hi": "समझदारी! सिर्फ़ दाम घटाना ज़रूरी नहीं — अच्छी सेवा से ग्राहक टिके रहते हैं।",
                "outcome_mr": "हुशारी! फक्त किंमत कमी करणे गरजेचे नसते — चांगली सेवा ग्राहक टिकवते.",
            },
            {
                "id": "keep_quality",
                "label": {
                    "en": "Focus on quality & stay calm (Cost ₹0, +3 reputation)",
                    "hi": "गुणवत्ता पर ध्यान दें (खर्च ₹0, +3 प्रतिष्ठा)",
                    "mr": "दर्जावर लक्ष द्या (खर्च ₹0, +3 प्रतिष्ठा)",
                },
                "cash_delta": 0,
                "reputation_delta": 3,
                "skill": "decision_making",
                "outcome_en": "You avoided a risky price war and protected your profit margins!",
                "outcome_hi": "आपने बिना कारण नुकसान से बचकर अपना मुनाफ़ा सुरक्षित रखा!",
                "outcome_mr": "तुम्ही अनावश्यक तोटा टाळून तुमचा नफा सुरक्षित ठेवला!",
            },
        ],
    },
]


def pick_random_event(player_level: int = 1, seed: int | None = None) -> dict:
    """Select a fair event matching the player's current level."""
    rng = random.Random(seed)
    eligible = [ev for ev in BUSINESS_EVENTS if ev["min_level"] <= player_level]
    return rng.choice(eligible) if eligible else BUSINESS_EVENTS[0]
