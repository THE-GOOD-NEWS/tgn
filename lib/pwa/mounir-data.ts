export interface LocalizedText {
  en: string;
  ar: string;
}

export interface GoodNewsStory {
  id: string;
  category: "community" | "science" | "nature" | "kindness";
  categoryLabel: LocalizedText;
  emoji: string;
  accentColor: string;
  readTimeMin: number;
  coins: number;
  shareCoins: number;
  title: LocalizedText;
  summary: LocalizedText;
  body: LocalizedText[];
  publishedLabel: LocalizedText;
  featured?: boolean;
}

export interface DailyQuest {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  coins: number;
  icon: "sun" | "heart" | "sparkles" | "bell" | "share";
}

export interface MounirReward {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  partnerName?: LocalizedText;
  partnerCategory?: LocalizedText;
  code?: string;
  cost: number;
  badge: LocalizedText;
  accentColor: string;
  emoji: string;
  image?: string;
  isPartnerOffer?: boolean;
}

export interface SponsoredPartner {
  id: string;
  name: LocalizedText;
  tagline: LocalizedText;
  badge: LocalizedText;
  logo?: string;
  emoji: string;
  accentColor: string;
  href?: string;
}

export interface LevelDefinition {
  level: number;
  name: LocalizedText;
  perk: LocalizedText;
  emoji: string;
  image: string;
  min: number;
  next: number;
  accentColor: string;
}

export const MOUNIR_COIN_SRC = "/assets/TGN_Sun_coin.png";
export const PWA_STORAGE_KEY = "tgn_pwa_mounir_state_v1";
export const PWA_NOTIF_ONBOARDED_KEY = "tgn_pwa_notif_onboarded_v1";

export const LEVELS: LevelDefinition[] = [
  {
    level: 1,
    name: { en: "Sunbeam Starter", ar: "بداية الرايقين" },
    perk: {
      en: "Daily stories + starter Mounir drops",
      ar: "قصص يومية + بداية تجميع عملات منير",
    },
    emoji: "🌱",
    image: "/mounir/levels/level-1.png",
    min: 0,
    next: 60,
    accentColor: "#FFFF32",
  },
  {
    level: 2,
    name: { en: "Vibe Spreader", ar: "موزّع البوزيتيف" },
    perk: {
      en: "Unlocks partner coffee & snack perks",
      ar: "بيفتحلك عروض القهوة والسناكس من شركائنا",
    },
    emoji: "✨",
    image: "/mounir/levels/level-2.png",
    min: 60,
    next: 150,
    accentColor: "#FF9ACC",
  },
  {
    level: 3,
    name: { en: "Hope Hero", ar: "بطل الفايب الحلو" },
    perk: {
      en: "Bonus coins on shares + exclusive drops",
      ar: "عملات بونص على الشير + هدايا ليميتد",
    },
    emoji: "🔥",
    image: "/mounir/levels/level-3.png",
    min: 150,
    next: 300,
    accentColor: "#9966FF",
  },
  {
    level: 4,
    name: { en: "Good News Icon", ar: "أسطورة الأخبار الحلوة" },
    perk: {
      en: "VIP access to Good Space workshops",
      ar: "أولوية VIP في ورش Good Space",
    },
    emoji: "👑",
    image: "/mounir/levels/level-4.png",
    min: 300,
    next: 500,
    accentColor: "#FFFF32",
  },
  {
    level: 5,
    name: { en: "Main Character", ar: "الـ Main Character" },
    perk: {
      en: "All-access community legend status",
      ar: "أعلى ليفل في مجتمع ذا جود نيوز كله",
    },
    emoji: "🚀",
    image: "/mounir/levels/level-5.png",
    min: 500,
    next: 800,
    accentColor: "#FF9ACC",
  },
];

export const DUMMY_STORIES: GoodNewsStory[] = [
  {
    id: "story-solar-schools",
    category: "science",
    categoryLabel: { en: "Glow Up", ar: "ابتكار جامد" },
    emoji: "☀️",
    accentColor: "#FFFF32",
    readTimeMin: 2,
    coins: 10,
    shareCoins: 5,
    featured: true,
    publishedLabel: { en: "Today • 2 min vibe", ar: "النهارده • دقيقتين قراءة" },
    title: {
      en: "12 Community Schools Just Went 100% Solar-Powered",
      ar: "١٢ مدرسة مجتمعية بقت شغالة بالطاقة الشمسية ١٠٠٪!",
    },
    summary: {
      en: "Students are now vibing under clean desert sunshine — and the savings built brand-new art rooms.",
      ar: "الطلاب دلوقتي بيذاكروا على طاقة شمس نظيفة، والفلوس اللي اتوفرت عملوا بيها أوض رسم وفن جديدة تماماً.",
    },
    body: [
      {
        en: "Over the past semester, volunteers, local engineers, and parents teamed up to install solar rooftops across 12 neighborhood schools.",
        ar: "الترم اللي فات، متطوعين ومهندسين وأهالي اتجمعوا وركّبوا ألواح شمسية فوق أسطح ١٢ مدرسة في الحي.",
      },
      {
        en: "Not only are the classrooms cooler and bright all day, the monthly electricity savings are funding brand-new art kits, chill reading corners, and robotics clubs for over 3,400 students.",
        ar: "الفصول بقت أبرد ومنورة طول اليوم، وكمان التوفير الشهري في الكهربا بيموّل أدوات رسم، كورنرز قراءة رايقة، ونوادي روبوتكس لأكتر من ٣٬٤٠٠ طالب.",
      },
      {
        en: "Proof that when a community locks in together, literally everyone glows up.",
        ar: "لما الناس بتتجمع على خير، النتيجة بتنوّر حياة جيل كامل بجد.",
      },
    ],
  },
  {
    id: "story-free-books-cafe",
    category: "community",
    categoryLabel: { en: "Community", ar: "لمة وناس" },
    emoji: "📚",
    accentColor: "#FF9ACC",
    readTimeMin: 2,
    coins: 10,
    shareCoins: 5,
    publishedLabel: { en: "Today • 2 min vibe", ar: "النهارده • دقيقتين قراءة" },
    title: {
      en: "A Cozy Café Gives Free Coffee for Every Book You Drop Off",
      ar: "كافيه كوزي بيدّي قهوة ببلاش مقابل كل كتاب تتبرع بيه",
    },
    summary: {
      en: "In just six weeks, neighbors swapped 800+ reads and built the cutest street library.",
      ar: "في ٦ أسابيع بس، الناس بدّلت أكتر من ٨٠٠ كتاب وعملوا ألطف مكتبة شارع في المنطقة.",
    },
    body: [
      {
        en: "What started as a simple chalkboard sign — 'Drop a story, grab a latte' — quickly turned into the neighborhood's favorite Sunday hangout.",
        ar: "الفكرة بدأت بيافطة بسيطة مكتوب عليها «سيب كتاب وخد لاتيه»، وبقت بسرعة أحلى خروجة يوم حد في الحي.",
      },
      {
        en: "Families bring kids' books, students trade novels, and seniors leave handwritten notes inside the covers. Everything goes to local youth centers.",
        ar: "الأهالي بتجيب كتب أطفال، والطلبة بتبدّل روايات، والناس بتسيب نوتس لطيفة بخط الإيد جوه الكتب. وكل اللي بيتجمع بيروح لمراكز شباب.",
      },
    ],
  },
  {
    id: "story-rooftop-gardens",
    category: "nature",
    categoryLabel: { en: "Earth Love", ar: "الطبيعة" },
    emoji: "🌿",
    accentColor: "#9966FF",
    readTimeMin: 3,
    coins: 15,
    shareCoins: 5,
    publishedLabel: { en: "Yesterday • 3 min vibe", ar: "امبارح • ٣ دقايق قراءة" },
    title: {
      en: "Young Architects Flipped 40 City Rooftops Into Green Hangouts",
      ar: "شباب معماريين حوّلوا ٤٠ سطح عمارة لروف جاردنز خضرا",
    },
    summary: {
      en: "Fresh mint, tomatoes, and shady chill spots are cooling down apartments and bringing neighbors closer.",
      ar: "نعناع طازة وطماطم وقعدات في الضل بتطرّي الجو على العمارات وتجمع الجيران على روقان.",
    },
    body: [
      {
        en: "Using upcycled wooden crates and smart drip irrigation, a crew of 25-year-old designers turned dusty rooftops into thriving mini parks.",
        ar: "بصناديق خشب معاد تدويرها ونظام ري ذكي، شلة مصممين في العشرينات حولوا الأسطح المهملة لحدائق روف خطيرة.",
      },
      {
        en: "Residents say top-floor heat dropped noticeably, and Friday harvests turned into a weekly block party.",
        ar: "السكان قالوا إن الحر في الأدوار الأخيرة قل جامد، ويوم الجمعة بقى وقت الحصاد والقعدة الحلوة سوا.",
      },
    ],
  },
  {
    id: "story-music-hospital",
    category: "kindness",
    categoryLabel: { en: "Pure Kindness", ar: "جبر خواطر" },
    emoji: "🎵",
    accentColor: "#FF9ACC",
    readTimeMin: 2,
    coins: 20,
    shareCoins: 5,
    publishedLabel: { en: "2 days ago • 2 min vibe", ar: "من يومين • دقيقتين قراءة" },
    title: {
      en: "Weekend Guitarists Play Live Lullabies for Kids in Hospitals",
      ar: "شباب بيلعبوا جيتار متطوعين بيغنّوا للأطفال في المستشفيات",
    },
    summary: {
      en: "Chill acoustic sessions are helping little warriors smile, relax, and sleep way better.",
      ar: "قعدات مزيكا هادية بتخلي الأطفال يبتسموا ويروقوا ويناموا أحسن بكتير وهما بيتعافوا.",
    },
    body: [
      {
        en: "Every Thursday afternoon, six uni besties grab their acoustic guitars and visit pediatric wards with gentle melodies and colorful sticker packs.",
        ar: "كل خميس العصر، ٦ صحاب من الجامعة بياخدوا الجيتارات بتاعتهم ويزوروا عنابر الأطفال بأغاني هادية وباكس ستيكرز ملوّنة.",
      },
      {
        en: "Nurses say the whole floor's energy shifts — parents hum along, kids clap from bed, and healing feels a little lighter.",
        ar: "الممرضات بيقولوا إن طاقة الدور كله بتتغير — الأهالي بتدندن والأطفال بتسقّف من على السرير والتعافي بيبقى أخف بكتير.",
      },
    ],
  },
];

export const DAILY_QUESTS: DailyQuest[] = [
  {
    id: "quest-checkin",
    title: { en: "Daily Vibe Check", ar: "تشيك إن يومي مع منير" },
    description: {
      en: "Tap in to keep your streak glowing.",
      ar: "دوس هنا عشان تحافظ على الستريك بتاعك مولّع.",
    },
    coins: 5,
    icon: "sun",
  },
  {
    id: "quest-vibe",
    title: { en: "Drop Some Good Energy", ar: "ابعت طاقة حلوة" },
    description: {
      en: "Tap the heart & pass the kindness forward.",
      ar: "دوس على القلب وانشر الفايب الإيجابي.",
    },
    coins: 15,
    icon: "heart",
  },
  {
    id: "quest-quote",
    title: { en: "Grab Today's Plot Twist", ar: "خد رسالة التفاؤل بتاعتك" },
    description: {
      en: "Claim your daily main-character reminder.",
      ar: "استلم بوست الثقة اليومي وخد بونص منير.",
    },
    coins: 10,
    icon: "sparkles",
  },
];

export const SPONSORED_PARTNERS: SponsoredPartner[] = [
  {
    id: "partner-yalla",
    name: { en: "Yalla", ar: "Yalla" },
    tagline: { en: "Powering youth vibes", ar: "داعم أساسي للشباب" },
    badge: { en: "Sponsored", ar: "برعاية" },
    logo: "/partners/yalla.png",
    emoji: "⚡",
    accentColor: "#FFFF32",
  },
  {
    id: "partner-roast",
    name: { en: "Roast & Mood Café", ar: "Roast & Mood كافيه" },
    tagline: { en: "Free iced & hot coffee perks", ar: "عروض قهوة ببلاش ليك" },
    badge: { en: "Coffee Partner", ar: "شريك القهوة" },
    logo: "/rewards/offer-coffee.jpg",
    emoji: "☕",
    accentColor: "#FF9ACC",
  },
  {
    id: "partner-good-space",
    name: { en: "The Good Space", ar: "The Good Space" },
    tagline: { en: "Creative workshops & meetups", ar: "ورش إبداعية ولمة حلوة" },
    badge: { en: "Partner", ar: "شريك" },
    logo: "/rewards/offer-workshop.jpg",
    emoji: "🎨",
    accentColor: "#9966FF",
  },
  {
    id: "partner-google",
    name: { en: "Tech & Impact Hub", ar: "شركاء التأثير" },
    tagline: { en: "Backing positive media", ar: "بيدعموا المحتوى الإيجابي" },
    badge: { en: "Sponsored", ar: "برعاية" },
    logo: "/partners/private sector/Google__G__logo.svg.png",
    emoji: "🌟",
    accentColor: "#FFFF32",
  },
];

export const MOUNIR_REWARDS: MounirReward[] = [
  {
    id: "reward-partner-coffee",
    title: {
      en: "Free Cup of Coffee",
      ar: "كوباية قهوة ببلاش ☕",
    },
    description: {
      en: "Redeem at Roast & Mood Coffee Shop — hot or iced!",
      ar: "استبدلها من Roast & Mood كافيه — سخنة أو آيسد على مزاجك!",
    },
    partnerName: { en: "Roast & Mood Café", ar: "Roast & Mood كافيه" },
    partnerCategory: { en: "Coffee Shop", ar: "كوفي شوب" },
    code: "TGN-COFFEE26",
    cost: 45,
    badge: { en: "Partner Offer", ar: "عرض شريك" },
    accentColor: "#FFFF32",
    emoji: "☕",
    image: "/rewards/offer-coffee.jpg",
    isPartnerOffer: true,
  },
  {
    id: "reward-partner-bakery",
    title: {
      en: "50% Off Croissant & Drink",
      ar: "خصم ٥٠٪ على كرواسون ومشروب",
    },
    description: {
      en: "Grab a fresh morning treat at Butter & Crumb Bakery.",
      ar: "دلّع نفسك الصبح بعرض خطير من مخبز Butter & Crumb.",
    },
    partnerName: { en: "Butter & Crumb", ar: "Butter & Crumb" },
    partnerCategory: { en: "Bakery", ar: "بيكري" },
    code: "TGN-BAKERY50",
    cost: 65,
    badge: { en: "Hot Deal", ar: "عرض نار" },
    accentColor: "#FF9ACC",
    emoji: "🥐",
    image: "/rewards/offer-bakery.jpg",
    isPartnerOffer: true,
  },
  {
    id: "reward-partner-cowork",
    title: {
      en: "Free Day Pass at Hub Space",
      ar: "يوم شغل/مذاكرة مجاني",
    },
    description: {
      en: "High-speed Wi-Fi, chill desks & community vibes.",
      ar: "نت سريع وقعدة رايقة لمذاكرتك أو شغلك في Hub Space.",
    },
    partnerName: { en: "Hub Coworking", ar: "Hub Coworking" },
    partnerCategory: { en: "Workspace", ar: "وورك سبيس" },
    code: "TGN-DAYPASS",
    cost: 90,
    badge: { en: "Limited", ar: "كمية محدودة" },
    accentColor: "#9966FF",
    emoji: "💻",
    image: "/rewards/offer-cowork.jpg",
    isPartnerOffer: true,
  },
  {
    id: "reward-workshop-10",
    title: {
      en: "10% Off Good Space Workshop",
      ar: "خصم ١٠٪ على ورشة Good Space",
    },
    description: {
      en: "Save on your next creative workshop hangout.",
      ar: "وفّر في حجز ورشتك الإبداعية الجاية مع صحابك.",
    },
    partnerName: { en: "The Good Space", ar: "The Good Space" },
    partnerCategory: { en: "Workshops", ar: "ورش" },
    code: "TGN-SPACE10",
    cost: 55,
    badge: { en: "Popular", ar: "تريند" },
    accentColor: "#FF9ACC",
    emoji: "🎨",
    image: "/rewards/offer-workshop.jpg",
    isPartnerOffer: true,
  },
  {
    id: "reward-sticker-pack",
    title: {
      en: "Mounir Sun Sticker Pack",
      ar: "باك ستيكرات منير الرايق",
    },
    description: {
      en: "Glossy waterproof stickers for your laptop & bottle.",
      ar: "ستيكرات جلام ولذيذة للابتوب والمج أو الإزازة بتاعتك.",
    },
    cost: 35,
    badge: { en: "Cute", ar: "كيوت" },
    accentColor: "#FFFF32",
    emoji: "✨",
    image: "/rewards/offer-stickers.jpg",
  },
  {
    id: "reward-badge",
    title: {
      en: "Gold Sunbeam Profile Badge",
      ar: "بادج الشمس الدهبي",
    },
    description: {
      en: "Flex your Good News legend status in the app.",
      ar: "اظهر لقبك الجامد جوه التطبيق لكل الناس.",
    },
    cost: 25,
    badge: { en: "Instant", ar: "فوري" },
    accentColor: "#9966FF",
    emoji: "🏅",
    image: "/assets/TGN_Sun_coin.png",
  },
];

export function getLevelInfo(totalEarned: number, isAr: boolean) {
  let current = LEVELS[0];
  for (const lvl of LEVELS) {
    if (totalEarned >= lvl.min) {
      current = lvl;
    }
  }
  const span = Math.max(1, current.next - current.min);
  const progress = Math.min(
    100,
    Math.round(((totalEarned - current.min) / span) * 100)
  );
  return {
    ...current,
    name: isAr ? current.name.ar : current.name.en,
    perk: isAr ? current.perk.ar : current.perk.en,
    progress,
  };
}
