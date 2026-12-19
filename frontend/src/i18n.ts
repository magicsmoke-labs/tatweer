import React, { createContext, useContext, useEffect, useState } from "react";
import type { BarrierDesignId, RiskLevel, SectorStatus } from "./types/simulation";

export type Lang = "en" | "ar";

const LANG_STORAGE_KEY = "sitr_lang";

export const TRANSLATIONS = {
  en: {
    brandTitle: "SITR",
    brandSubtitle: "Al Dhafra Action Room",
    trackBadge: "Tatweer Track 1",
    liveTelemetry: "LIVE TELEMETRY",
    liveShort: "LIVE",
    cachedTelemetry: "CACHED",
    cachedShort: "CACHED",
    liveTelemetryTipTitle: "Live Open-Meteo Telemetry",
    liveTelemetryTipBody:
      "Streaming real-time hourly wind, gusts, dew point, solar irradiance, ET₀ evapotranspiration, and suspended desert dust (µg/m³) from Open-Meteo.",
    cachedTelemetryTipTitle: "Offline Climatology / Simulated Cache",
    cachedTelemetryTipBody:
      "Using serverless Al Dhafra fallback climatology or Shamal storm stress-test profile.",
    syncing: "SYNCING...",
    sectorNominal: "SECTOR NOMINAL",
    sectorElevated: "SECTOR ELEVATED",
    shamalAlert: "SHAMAL ALERT",
    liveAlDhafra: "Live Al Dhafra",
    liveAlDhafraShort: "Live",
    liveAlDhafraTipTitle: "Live Al Dhafra Weather",
    liveAlDhafraTipBody:
      "Streams real-time 24-hour wind, temperature, and humidity across all 4 Al Dhafra corridors (with automatic offline backup).",
    shamalGust: "15 m/s NW Shamal Gust",
    shamalGustCompact: "Shamal 15 m/s",
    shamalGustShort: "15 m/s",
    shamalGustTipTitle: "15 m/s NW Shamal Gust",
    shamalGustTipBody:
      "Simulates a severe ~54 km/h Northwest Shamal sandstorm across Al Dhafra so you can stress-test corridors and watch wind streamlines accelerate into amber sand streaks.",
    guide: "Guide",
    exportSiteSpec: "Export Site Spec",
    exportShort: "Export",
    exportCsv: "Export Site Spec (CSV)",
    exportJson: "Export BOM (JSON)",
    moreActions: "More actions",
    corridorsLabel: "Corridors",
    closeDrawer: "Close",
    activeThreatFeed: "Active Threat Feed",
    mobilizing: "mobilizing",
    loadingSectors: "Loading Al Dhafra sectors...",
    alDhafraOverview: "Al Dhafra",
    activeWindField: "Active wind field",
    updating: "UPDATING...",
    customPin: "CUSTOM PIN",
    normalIncidence: "normal",
    gusts: "Gusts",
    dust: "Dust",
    simulateMitigateTab: "SIMULATE · MITIGATE",
    hideTab: "Hide",
    customCorridorTitle: "Custom Al Dhafra Corridor",
    pinDropBadge: "Pin Drop",
    customCorridorCitation:
      "Custom Al Dhafra coordinate dropped on the theater map. Tune barrier porosity, geometry, and Ma Hawa irrigation below.",
    barrierDesignHeading: "Date-palm barrier design",
    maHawaAwg: "Ma Hawa AWG",
    on: "ON",
    off: "OFF",
    optBadge: "OPT",
    length: "Length",
    height: "Height",
    azimuth: "Azimuth",
    sandBlocked: "Sand blocked",
    captureEfficiency: "Capture efficiency",
    palmWasteRepurposed: "Palm waste repurposed",
    datePalmsPruned: "Date palms pruned",
    clearingCostSaved: "Clearing cost & CO₂ saved",
    co2Avoided: "CO₂ avoided",
    leewardShelteredZone: "Leeward sheltered zone",
    downwindReach: "Downwind reach",
    bioStabilizationTitle: "Bio-Stabilization Loop",
    bioStabilizationSubtitle:
      "Palm barrier shelters leeward zone → Solar AWG harvests night moisture → Native roots lock the dune.",
    awgHarvesting: "HARVESTING",
    awgStandby: "SOLAR CHARGING / STANDBY",
    awgPaused: "AWG PAUSED",
    condensing: "condensing",
    solarCharging: "solar charging",
    waterYield: "Water yield",
    solarBank: "Solar bank",
    nativeFloraSustained: "Native flora sustained",
    tankerTripsAvoided: "Tanker trips avoided",
    saplings: "saplings",
    et0InWake: "ET₀ in wake",
    remoteBowsers: "10,000 L remote bowsers",
    ecoCompliancePill:
      "100% Solar · Zero Groundwater Extraction · Biodegradable Palm Fronds",
    awgPausedNote: "Ma Hawa AWG bio-stabilization is paused.",
    enableAwg: "Enable AWG",
    spacing: "Spacing",
    posts: "Posts",
    panels: "Panels",
    bundles: "Bundles",
    service: "Service",
    wakeChartTitle: "Downwind aerodynamic wake (−5H to +20H)",
    compareAll3: "Compare all 3 designs",
    comparingAll3: "Comparing all 3 designs",
    velocity: "Velocity",
    sandCapture: "Sand capture",
    shelterLimitText: "0H barrier · u/u₀ ≤ 0.725 shelter",
    forecastChartTitle: "24-hour sand flux & wind forecast",
    forecastChartSubtitle:
      "Bagnold cubic saltation (u − uₜ)³ · Amber bars indicate threshold exceedance",
    peak: "Peak",
    exceedance: "exceedance",
    onboardingBadge: "SITR (سِتْر) · Quick Guide",
    onboardingTitle: "AI-Powered Desert Protection for Al Dhafra",
    onboardingIntro:
      "Test circular date-palm sand fences and Ma Hawa solar water stabilization across real desert corridors in 3 steps.",
    dontShowAgain: "Don't show this again",
    enterConsole: "Enter Console",
    steps: [
      {
        num: "01",
        accent: "#10B981",
        title: "Pick a Corridor or Drop a Pin",
        body: "Explore Etihad Rail, Liwa date farms, E45 Highway, Al Mirfa Coast, or click anywhere on the Al Dhafra map.",
      },
      {
        num: "02",
        accent: "#F59E0B",
        title: "Test a Shamal Storm & Compare Barriers",
        body: "Flip on the 15 m/s NW Shamal Gust and toggle Compare All 3 Designs to see why the 40% date-palm lattice beats denser or sparser fences.",
      },
      {
        num: "03",
        accent: "#10B981",
        title: "Hover Anything for Plain-English Info",
        body: "Every slider, barrier option, KPI metric, and chart label sweeps away the sand to explain itself on hover.",
      },
    ],
    corridors: {
      etihad_rail: {
        tag: "ETIHAD RAIL",
        short: "Etihad Rail",
        name: "Etihad Rail Corridor (Habshan – Al Ruwais)",
        category: "Freight Rail Shielding",
      },
      liwa_oasis: {
        tag: "LIWA FARMS",
        short: "Liwa Oasis Date Farms",
        name: "Liwa Oasis Date Farms",
        category: "Agricultural Perimeter",
      },
      e45_highway: {
        tag: "E45 HWY",
        short: "E45 Madinat Zayed Hwy",
        name: "E45 Madinat Zayed Highway",
        category: "Roadway Drift Mitigation",
      },
      al_mirfa_coastal: {
        tag: "AL MIRFA",
        short: "Al Mirfa Coastal Buffer",
        name: "Al Mirfa Coastal Buffer",
        category: "High-Wind Coastal Corridor",
      },
    } as Record<string, { tag: string; short: string; name: string; category: string }>,
    designs: {
      dense_weave: {
        name: "Dense Weave",
        tipTitle: "Dense Weave · 22% Porosity",
        tipBody:
          "Tightly woven palm fronds (22% open gaps). Cuts wind abruptly right behind the fence, but creates swirling vortices that cause fast self-burial in sand.",
      },
      cross_lattice: {
        name: "Cross-Lattice",
        tipTitle: "Cross-Lattice · 40% Porosity (Optimal)",
        tipBody:
          "The aerodynamic sweet spot (40% open gaps). Controlled air bleeds through the lattice so swirling eddies cannot form—casting the longest calm shelter zone (up to 15× height) without burying itself.",
      },
      spaced_vertical: {
        name: "Open Palisade",
        tipTitle: "Open Palisade · 56% Porosity",
        tipBody:
          "Widely spaced vertical palm ribs (56% open gaps). Uses fewer fronds, but lets too much fast wind and blowing sand slip through during strong storms.",
      },
      control: {
        name: "Control",
        tipTitle: "Unobstructed Control",
        tipBody: "Open desert baseline with no sand barrier installed.",
      },
    } as Record<BarrierDesignId, { name: string; tipTitle: string; tipBody: string }>,
    risks: {
      LOW: "LOW",
      MODERATE: "MODERATE",
      HIGH: "HIGH",
      CRITICAL: "CRITICAL",
    } as Record<RiskLevel, string>,
    tooltips: {
      lengthTitle: "Corridor Length",
      lengthBody:
        "How long a stretch of railway, highway, or farm border you are shielding—from a 500 m dune crossing up to a 10 km corridor.",
      heightTitle: "Barrier Height (H)",
      heightBody:
        "Height of the palm-frond fence. Taller barriers cast a proportionally longer calm zone downwind—a 2 m fence shelters twice as far as a 1 m fence.",
      azimuthTitle: "Corridor Azimuth",
      azimuthBody:
        "Compass direction the road or railway runs (0° = North–South, 90° = East–West). Barriers intercept the most sand when built broadside to incoming winds.",
      maHawaTitle: "Ma Hawa Solar AWG",
      maHawaBody:
        "Estimates daily freshwater pulled from desert air by Ma Hawa solar atmospheric water generators to drip-irrigate native Ghaf, Arta, and Rimth shrubs—permanently locking dunes with living roots.",
      sandBlockedTitle: "Annual Sand Blocked",
      sandBlockedBody:
        "Tonnes of wind-blown desert sand intercepted each year before it can foul rail tracks, bury highway lanes, or encroach on date farms.",
      palmWasteTitle: "Palm Waste Repurposed",
      palmWasteBody:
        "Tonnes of dry pruned Al Dhafra date-palm fronds upcycled into protective lattice panels instead of being burned or landfilled.",
      costSavedTitle: "Clearing Cost & CO₂ Saved",
      costSavedBody:
        "Estimated annual savings in bulldozer/haulage sand-clearing maintenance (AED) plus diesel and agricultural frond-burning emissions avoided (kg CO₂).",
      shelteredZoneTitle: "Leeward Sheltered Zone",
      shelteredZoneBody:
        "Meters of calm, protected ground stretching downwind behind the fence where wind slows enough for blowing sand to settle and native shrubs to root.",
      waterYieldTitle: "Daily AWG Water Yield",
      waterYieldBody:
        "Freshwater condensed from desert air over 24h when relative humidity is ≥ 45%, boosted by the calmer microclimate behind the palm-frond barrier.",
      solarBankTitle: "Solar Energy Bank",
      solarBankBody:
        "Daily photovoltaic energy harvested from live Open-Meteo shortwave solar radiation (W/m²) to power nocturnal AWG condensation off-grid.",
      floraTitle: "Native Flora Sustained (Live ET₀)",
      floraBody:
        "Native desert saplings (Ghaf & saltbush) sustained in the barrier's sheltered wake, computed using live FAO evapotranspiration (ET₀) reduced by the windbreak microclimate.",
      tankerTitle: "Desert Water Tanker Trips Avoided",
      tankerBody:
        "Annual 10,000 L desert water-bowser deliveries eliminated for remote Liwa and Al Dhafra corridors by harvesting atmospheric moisture on site.",
    },
  },
  ar: {
    brandTitle: "سِتْر",
    brandSubtitle: "غرفة عمليات الظفرة",
    trackBadge: "تطوير · مسار البيئة",
    liveTelemetry: "بيانات مباشرة",
    cachedTelemetry: "بيانات محفوظة",
    liveTelemetryTipTitle: "بيانات أوبن ميتيو المباشرة",
    liveTelemetryTipBody:
      "بث مباشر كل ساعة لسرعة الرياح والهبات ونقطة الندى والإشعاع الشمسي والتبخر والغبار العالق (µg/m³) في منطقة الظفرة.",
    cachedTelemetryTipTitle: "بيانات مناخية احتياطية / محاكاة",
    cachedTelemetryTipBody:
      "استخدام البيانات المناخية الاحتياطية لمنطقة الظفرة أو وضع محاكاة عاصفة الشمال.",
    syncing: "جارٍ التحديث...",
    sectorNominal: "القطاع مستقر",
    sectorElevated: "نشاط رملي متوسط",
    shamalAlert: "إنذار عاصفة شمال",
    liveAlDhafra: "الطقس المباشر",
    liveAlDhafraTipTitle: "الطقس المباشر للظفرة",
    liveAlDhafraTipBody:
      "عرض مباشر للرياح والحرارة والرطوبة خلال 24 ساعة عبر ممرات الظفرة الأربعة مع نسخة احتياطية تلقائية.",
    shamalGust: "عاصفة شمال 15 م/ث",
    shamalGustTipTitle: "محاكاة عاصفة شمال 15 م/ث",
    shamalGustTipBody:
      "محاكاة عاصفة رملية شمالية غربية (~54 كم/س) لاختبار كفاءة الحواجز في أسوأ الظروف ومشاهدة مسارات الرياح الرملية.",
    guide: "الدليل",
    exportSiteSpec: "تصدير المواصفات",
    activeThreatFeed: "رصد التهديدات الرملية",
    liveShort: "مباشر",
    cachedShort: "مخزّن",
    liveAlDhafraShort: "مباشر",
    shamalGustCompact: "شمال 15 م/ث",
    shamalGustShort: "شمال 15",
    corridorsLabel: "الممرات",
    moreActions: "المزيد",
    exportShort: "تصدير",
    exportCsv: "تصدير المواصفات (CSV)",
    exportJson: "تصدير المواد (JSON)",
    closeDrawer: "إغلاق",
    mobilizing: "ممر نشط",
    loadingSectors: "جارٍ تحميل قطاعات الظفرة...",
    alDhafraOverview: "نظرة عامة",
    activeWindField: "حقل الرياح النشط",
    updating: "تحديث...",
    customPin: "موقع مخصص",
    normalIncidence: "عمودي",
    gusts: "الهبات",
    dust: "الغبار",
    simulateMitigateTab: "محاكاة · حماية",
    hideTab: "إخفاء",
    customCorridorTitle: "ممر مخصص في الظفرة",
    pinDropBadge: "نقطة مخصصة",
    customCorridorCitation:
      "إحداثي مخصص في صحراء الظفرة. اضبط مسامية حاجز سعف النخيل وأبعاده ونظام ماء هوا أدناه.",
    barrierDesignHeading: "تصميم حاجز سعف النخيل",
    maHawaAwg: "ماء هوا AWG",
    on: "مفعّل",
    off: "متوقف",
    optBadge: "أمثل",
    length: "الطول",
    height: "الارتفاع",
    azimuth: "الاتجاه",
    sandBlocked: "الرمال المحجوزة",
    captureEfficiency: "كفاءة الحجز",
    palmWasteRepurposed: "سعف النخيل المُدوّر",
    datePalmsPruned: "نخلة مُقلّمة",
    clearingCostSaved: "التكلفة والكربون الموفّر",
    co2Avoided: "كربون مُتجنّب",
    leewardShelteredZone: "منطقة الحماية الخلفية",
    downwindReach: "المدى المحمي",
    bioStabilizationTitle: "حلقة التثبيت الحيوي",
    bioStabilizationSubtitle:
      "حاجز السعف يهدئ الرياح ← مولد ماء هوا يحصد الرطوبة ليلاً ← ريّ النباتات المحلية لتثبيت الكثبان دائماً.",
    awgHarvesting: "حصاد الرطوبة",
    awgStandby: "شحن شمسي / استعداد",
    awgPaused: "متوقف",
    condensing: "تكثيف",
    solarCharging: "شحن شمسي",
    waterYield: "إنتاج المياه",
    solarBank: "الطاقة الشمسية",
    nativeFloraSustained: "الشتلات المحلية المروية",
    tankerTripsAvoided: "رحلات الصهاريج الموفرة",
    saplings: "شتلة",
    et0InWake: "انخفاض التبخر",
    remoteBowsers: "صهريج 10,000 لتر",
    ecoCompliancePill:
      "100% طاقة شمسية · صفر استنزاف للمياه الجوفية · سعف نخيل قابل للتحلل",
    awgPausedNote: "تم إيقاف نظام التثبيت الحيوي (ماء هوا) مؤقتاً.",
    enableAwg: "تفعيل ماء هوا",
    spacing: "التباعد",
    posts: "الأعمدة",
    panels: "الألواح",
    bundles: "الحزم",
    service: "الصيانة",
    wakeChartTitle: "المقطع الديناميكي للرياح (−5H إلى +20H)",
    compareAll3: "مقارنة التصاميم الثلاثة",
    comparingAll3: "عرض مقارنة التصاميم",
    velocity: "السرعة",
    sandCapture: "ترسب الرمال",
    shelterLimitText: "حاجز 0H · حد الحماية u/u₀ ≤ 0.725",
    forecastChartTitle: "توقعات زحف الرمال والرياح (24 ساعة)",
    forecastChartSubtitle:
      "تدفق باغنولد المكعّب (u − uₜ)³ · الأعمدة الكهرمانية تشير لتجاوز حد تحرك الرمال",
    peak: "الذروة",
    exceedance: "تجاوز",
    onboardingBadge: "سِتْر · الدليل السريع",
    onboardingTitle: "حماية ذكية لصحراء الظفرة بسعف النخيل",
    onboardingIntro:
      "اختبر حواجز سعف النخيل الدائرية ونظام ماء هوا الشمسي لحماية الممرات الحيوية في 3 خطوات.",
    dontShowAgain: "عدم الإظهار مجدداً",
    enterConsole: "دخول غرفة العمليات",
    steps: [
      {
        num: "01",
        accent: "#10B981",
        title: "اختر ممراً أو ضع دبوساً على الخريطة",
        body: "استكشف قطار الاتحاد ومزارع ليوا وطريق E45 والمرفأ أو انقر على أي نقطة في صحراء الظفرة.",
      },
      {
        num: "02",
        accent: "#F59E0B",
        title: "اختبر عاصفة الشمال وقارن الحواجز",
        body: "فعّل عاصفة الشمال 15 م/ث وقارن التصاميم لترى تفوق الشبكة المتقاطعة 40% على الحواجز الكثيفة والمفتوحة.",
      },
      {
        num: "03",
        accent: "#10B981",
        title: "مرّر المؤشر للشرح الفوري",
        body: "كل مؤشر ومزلاج ورسم بياني يشرح معناه الهندسي بوضوح عند تمرير المؤشر فوقه.",
      },
    ],
    corridors: {
      etihad_rail: {
        tag: "قطار الاتحاد",
        short: "قطار الاتحاد",
        name: "ممر قطار الاتحاد (حبشان – الرويس)",
        category: "حماية سكة الشحن",
      },
      liwa_oasis: {
        tag: "مزارع ليوا",
        short: "مزارع واحة ليوا",
        name: "مزارع نخيل واحة ليوا",
        category: "حزام زراعي",
      },
      e45_highway: {
        tag: "طريق E45",
        short: "طريق E45 مدينة زايد",
        name: "طريق E45 مدينة زايد – ليوا",
        category: "حماية الطرق السريعة",
      },
      al_mirfa_coastal: {
        tag: "المرفأ",
        short: "حاجز المرفأ الساحلي",
        name: "حاجز المرفأ الساحلي",
        category: "ممر ساحلي عالي الرياح",
      },
    } as Record<string, { tag: string; short: string; name: string; category: string }>,
    designs: {
      dense_weave: {
        name: "نسيج كثيف",
        tipTitle: "نسيج كثيف · مسامية 22%",
        tipBody:
          "سعف منسوج بإحكام (فراغات 22%). يخفض الرياح فجأة خلف السياج لكنه يولّد دوامات قوية تؤدي إلى دفن الحاجز سريعاً بالرمال.",
      },
      cross_lattice: {
        name: "شبكة متقاطعة",
        tipTitle: "شبكة متقاطعة · مسامية 40% (الأمثل)",
        tipBody:
          "النقطة المثلى ديناميكياً (فراغات 40%). تسمح بمرور تيار هوائي لطيف يمنع الدوامات ويمنح أطول منطقة حماية حتى 15 ضعف الارتفاع دون دفن ذاتي.",
      },
      spaced_vertical: {
        name: "حاجز مفتوح",
        tipTitle: "حاجز مفتوح · مسامية 56%",
        tipBody:
          "أضلاع متباعدة (فراغات 56%). يستهلك سعفاً أقل لكنه يسمح بتسرب رياح ورمال أكثر أثناء عواصف الشمال القوية.",
      },
      control: {
        name: "بدون حاجز",
        tipTitle: "خط أساس مفتوح",
        tipBody: "صحراء مفتوحة دون أي حاجز رملي للمقارنة.",
      },
    } as Record<BarrierDesignId, { name: string; tipTitle: string; tipBody: string }>,
    risks: {
      LOW: "منخفض",
      MODERATE: "متوسط",
      HIGH: "مرتفع",
      CRITICAL: "حرج",
    } as Record<RiskLevel, string>,
    tooltips: {
      lengthTitle: "طول الممر",
      lengthBody:
        "طول مقطع السكة أو الطريق أو المزرعة المطلوب حمايته من 500 متر حتى 10 كم.",
      heightTitle: "ارتفاع الحاجز (H)",
      heightBody:
        "ارتفاع سياج سعف النخيل. كلما زاد الارتفاع تضاعف طول المنطقة الهادئة المحمية خلفه.",
      azimuthTitle: "اتجاه الممر",
      azimuthBody:
        "زاوية امتداد الطريق أو السكة. يحقق الحاجز أعلى كفاءة عندما يواجه الرياح الشمالية الغربية بشكل عمودي.",
      maHawaTitle: "مولد ماء هوا الشمسي",
      maHawaBody:
        "يحسب المياه العذبة المستخلصة من رطوبة الهواء لتقطير شتلات الغاف والأرطى والرمث وتثبيت الرمال جذرياً.",
      sandBlockedTitle: "الرمال المحجوزة سنوياً",
      sandBlockedBody:
        "كمية الرمال المتطايرة بالأطنان التي يتم اعتراضها سنوياً قبل وصولها للسكة أو الطريق أو المزارع.",
      palmWasteTitle: "سعف النخيل المُدوّر",
      palmWasteBody:
        "أطنان سعف النخيل الجاف من مزارع الظفرة المُعاد تدويرها في ألواح الحاجز بدلاً من حرقها.",
      costSavedTitle: "التكلفة والكربون الموفّر",
      costSavedBody:
        "الوفورات السنوية من تقليل جرف الرمال بالمعدات الثقيلة (درهم) والانبعاثات الكربونية المُتجنّبة (كغ).",
      shelteredZoneTitle: "منطقة الحماية الخلفية",
      shelteredZoneBody:
        "المسافة الهادئة خلف الحاجز حيث تضعف الرياح وتترسب الرمال وتنمو النباتات المحلية بأمان.",
      waterYieldTitle: "إنتاج المياه اليومي",
      waterYieldBody:
        "المياه العذبة المكثفة من هواء الصحراء خلال 24 ساعة عندما تتجاوز الرطوبة 45%.",
      solarBankTitle: "بنك الطاقة الشمسية",
      solarBankBody:
        "الطاقة الشمسية المحصودة يومياً من الإشعاع الشمسي المباشر لتشغيل التكثيف الليلي دون شبكة كهرباء.",
      floraTitle: "الشتلات المحلية المروية",
      floraBody:
        "عدد شتلات الغاف والنباتات الصحراوية التي يرويها النظام اعتماداً على معدل التبخر المباشر (ET₀).",
      tankerTitle: "رحلات الصهاريج الموفرة",
      tankerBody:
        "عدد رحلات صهاريج المياه (10,000 لتر) التي يتم الاستغناء عنها سنوياً في المواقع الصحراوية البعيدة.",
    },
  },
} as const;

export type TranslationBundle = (typeof TRANSLATIONS)[Lang];

export function translateSectorStatus(status: SectorStatus, lang: Lang): string {
  const t = TRANSLATIONS[lang];
  if (status === "SHAMAL ALERT") return t.shamalAlert;
  if (status === "ELEVATED") return t.sectorElevated;
  return t.sectorNominal;
}

export function buildVerdictText(params: {
  lang: Lang;
  designId: BarrierDesignId;
  captureEfficiencyPct: number;
  shelteredZoneH: number;
  palmWasteTonnes: number;
  maHawaEnabled: boolean;
  nativeSaplings: number;
}): string {
  const {
    lang,
    designId,
    captureEfficiencyPct,
    shelteredZoneH,
    palmWasteTonnes,
    maHawaEnabled,
    nativeSaplings,
  } = params;

  const eff = Math.round(captureEfficiencyPct);
  const reachH = shelteredZoneH.toFixed(1);
  const palmT = palmWasteTonnes.toFixed(1);
  const saplingsStr = nativeSaplings.toLocaleString();

  if (lang === "ar") {
    const awgSuffix =
      maHawaEnabled && nativeSaplings > 0
        ? ` + مولد ماء هوا الشمسي يروي ${saplingsStr} شتلة محلية دون استنزاف المياه الجوفية.`
        : ".";
    if (designId === "cross_lattice") {
      return `الشبكة المتقاطعة 40% هي الخيار الأمثل هنا—تقلل زحف الرمال بنسبة ${eff}% عبر منطقة محمية بطول ${reachH}H مع تدوير ${palmT} طن من سعف النخيل${awgSuffix}`;
    }
    if (designId === "dense_weave") {
      return `النسيج الكثيف 22% يحجز الرمال فوراً عند السياج لكنه يولّد دوامات أشد—الشبكة المتقاطعة 40% تمنح حماية أطول (${reachH}H مقابل 14.8H)${awgSuffix}`;
    }
    return `الحاجز المفتوح 56% يسمح بمرور رياح أكبر—مناسب للمناطق الهادئة؛ اختر 40% لعواصف الشمال القوية (كفاءة ${eff}% عبر ${reachH}H)${awgSuffix}`;
  }

  const awgSuffix =
    maHawaEnabled && nativeSaplings > 0
      ? ` + solar AWG sustains ${saplingsStr} native saplings with zero groundwater.`
      : ".";

  if (designId === "cross_lattice") {
    return `40% Cross-Lattice is optimal here—cuts downwind sand drift by ${eff}% across a ${reachH}H shelter zone while repurposing ${palmT} t of palm waste${awgSuffix}`;
  }
  if (designId === "dense_weave") {
    return `22% Dense traps sand immediately near the fence, but creates stronger leeward turbulence—40% Cross-Lattice gives longer shelter reach (${reachH}H vs 14.8H)${awgSuffix}`;
  }
  return `56% Open lets more wind bleed through—best for low-drift corridors; switch to 40% Cross-Lattice for heavy Shamal gusts (${eff}% capture across ${reachH}H)${awgSuffix}`;
}

interface LanguageContextValue {
  lang: Lang;
  isRtl: boolean;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: TranslationBundle;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  isRtl: false,
  setLang: () => {},
  toggleLang: () => {},
  t: TRANSLATIONS.en,
});

function readStoredLang(): Lang {
  try {
    const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === "ar" || stored === "en") return stored;
  } catch {
    // Ignore storage errors in restricted contexts
  }
  return "en";
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [lang, setLangState] = useState<Lang>(readStoredLang);

  const setLang = (next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const value: LanguageContextValue = {
    lang,
    isRtl: lang === "ar",
    setLang,
    toggleLang: () => setLang(lang === "en" ? "ar" : "en"),
    t: TRANSLATIONS[lang],
  };

  return React.createElement(LanguageContext.Provider, { value }, children);
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
