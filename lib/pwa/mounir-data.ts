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
  icon: "sun" | "heart" | "sparkles" | "bell";
}

export interface MounirReward {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  cost: number;
  badge: LocalizedText;
  accentColor: string;
  emoji: string;
}

export const MOUNIR_COIN_SRC = "/assets/TGN_Sun.png";
export const PWA_STORAGE_KEY = "tgn_pwa_mounir_state_v1";
export const PWA_NOTIF_ONBOARDED_KEY = "tgn_pwa_notif_onboarded_v1";

export const DUMMY_STORIES: GoodNewsStory[] = [
  {
    id: "story-solar-schools",
    category: "science",
    categoryLabel: { en: "Innovation", ar: "ابتكار" },
    emoji: "☀️",
    accentColor: "#FFFF32",
    readTimeMin: 2,
    coins: 10,
    featured: true,
    publishedLabel: { en: "Today • 2 min read", ar: "اليوم • دقيقتين قراءة" },
    title: {
      en: "12 Community Schools Just Switched to 100% Solar Power",
      ar: "١٢ مدرسة مجتمعية تتحول بالكامل إلى الطاقة الشمسية",
    },
    summary: {
      en: "Students now study under bright lights powered by clean desert sunshine — and saved enough money to build new art rooms.",
      ar: "أصبح الطلاب يدرسون بإضاءة نظيفة من شمس الصحراء، ووفّرت المدارس ميزانية لبناء غرف فنية جديدة.",
    },
    body: [
      {
        en: "Over the past semester, volunteers, local engineers, and parents came together to install solar rooftops across 12 neighborhood schools.",
        ar: "خلال الفصل الدراسي الماضي، تعاون متطوعون ومهندسون محليون وأولياء أمور لتركيب ألواح شمسية على أسطح ١٢ مدرسة.",
      },
      {
        en: "Not only are the classrooms cooler and reliably lit all day, the monthly electricity savings are funding brand-new art kits, reading corners, and robotics clubs for over 3,400 students.",
        ar: "لم تصبح الفصول أكثر برودة وإضاءة طوال اليوم فحسب، بل إن التوفير الشهري يموّل الآن أدوات فنية ومكتبات ونوادي روبوتات لأكثر من ٣٬٤٠٠ طالب.",
      },
      {
        en: "One small spark of community teamwork literally turned into sunshine for an entire generation.",
        ar: "شرارة صغيرة من العمل الجماعي تحولت حرفياً إلى طاقة ونور لجيل كامل.",
      },
    ],
  },
  {
    id: "story-free-books-cafe",
    category: "community",
    categoryLabel: { en: "Community", ar: "مجتمع" },
    emoji: "📚",
    accentColor: "#FF9ACC",
    readTimeMin: 2,
    coins: 10,
    publishedLabel: { en: "Today • 2 min read", ar: "اليوم • دقيقتين قراءة" },
    title: {
      en: "A Tiny Café Gives Free Coffee for Every Book Donated",
      ar: "مقهى صغير يقدّم قهوة مجانية مقابل كل كتاب يتم التبرع به",
    },
    summary: {
      en: "In just six weeks, neighbors swapped over 800 stories and built a cozy street library right on the sidewalk.",
      ar: "خلال ستة أسابيع فقط، تبادل الجيران أكثر من ٨٠٠ كتاب وأنشأوا مكتبة دافئة على الرصيف.",
    },
    body: [
      {
        en: "What started as a simple chalkboard sign — 'Leave a story, take a latte' — quickly turned into the neighborhood's favorite Sunday ritual.",
        ar: "ما بدأ كلوحة طباشيرية بسيطة كُتب عليها «اترك كتاباً وخذ قهوة» تحول بسرعة إلى الطقس المفضل للحي كل يوم أحد.",
      },
      {
        en: "Families bring children's books, students trade novels, and seniors share handwritten notes tucked inside the covers. Everything collected is shared freely with local youth centers.",
        ar: "تحضر العائلات كتب الأطفال، ويتبادل الطلاب الروايات، ويترك كبار السن رسائل مكتوبة بخط اليد داخل الصفحات.",
      },
    ],
  },
  {
    id: "story-rooftop-gardens",
    category: "nature",
    categoryLabel: { en: "Nature", ar: "طبيعة" },
    emoji: "🌿",
    accentColor: "#9966FF",
    readTimeMin: 3,
    coins: 15,
    publishedLabel: { en: "Yesterday • 3 min read", ar: "أمس • ٣ دقائق قراءة" },
    title: {
      en: "Young Architects Turn 40 City Rooftops Into Green Gardens",
      ar: "معماريون شباب يحوّلون ٤٠ سطح مبنى إلى حدائق خضراء",
    },
    summary: {
      en: "Fresh mint, tomatoes, and shady seating areas are cooling down apartment blocks and bringing neighbors together.",
      ar: "النعناع الطازج والطماطم وجلسات الظل تبرّد المباني السكنية وتجمع الجيران معاً.",
    },
    body: [
      {
        en: "Using recycled wooden crates and drip irrigation, a team of 25-year-old designers transformed dusty rooftops into thriving urban gardens.",
        ar: "باستخدام صناديق خشبية معاد تدويرها ونظام ري بالتنقيط، حوّل فريق من المصممين الشباب الأسطح المهجورة إلى حدائق نابضة بالحياة.",
      },
      {
        en: "Residents say temperatures on the top floors dropped noticeably, and Friday evening harvests have become a weekly celebration.",
        ar: "يؤكد السكان أن درجات الحرارة في الطوابق العليا انخفضت بشكل ملحوظ، وأصبحت جلسات الحصاد الأسبوعية مناسبة سعيدة للجميع.",
      },
    ],
  },
  {
    id: "story-music-hospital",
    category: "kindness",
    categoryLabel: { en: "Kindness", ar: "لطف" },
    emoji: "🎵",
    accentColor: "#FF9ACC",
    readTimeMin: 2,
    coins: 20,
    publishedLabel: { en: "2 days ago • 2 min read", ar: "قبل يومين • دقيقتين قراءة" },
    title: {
      en: "Weekend Guitarists Bring Live Lullabies to Children's Wards",
      ar: "عازفو جيتار متطوعون يعزفون ألحاناً هادئة في أقسام الأطفال",
    },
    summary: {
      en: "Soft acoustic afternoons are helping young patients smile, relax, and sleep better during recovery.",
      ar: "حفلات مسائية هادئة تساعد الأطفال على الابتسام والاسترخاء والنوم بشكل أفضل خلال فترة التعافي.",
    },
    body: [
      {
        en: "Every Thursday afternoon, six university friends pack their acoustic guitars and visit pediatric wards with gentle melodies and colorful sticker books.",
        ar: "كل خميس، يحمل ستة أصدقاء من الجامعة جيتاراتهم ويزورون أقسام الأطفال بألحان هادئة ودفاتر ملصقات مبهجة.",
      },
      {
        en: "Nurses say the hallway energy shifts completely — parents hum along, kids clap from their beds, and recovery feels a little lighter.",
        ar: "تقول الممرضات إن أجواء القسم تتغير بالكامل؛ الآباء يدندنون مع الألحان والأطفال يصفقون بابتسامة.",
      },
    ],
  },
];

export const DAILY_QUESTS: DailyQuest[] = [
  {
    id: "quest-checkin",
    title: { en: "Daily Sunshine Check-In", ar: "تسجيل حضورك اليومي" },
    description: {
      en: "Tap to greet Mounir and keep your streak glowing.",
      ar: "اضغط لتحية منير والحفاظ على سلسلة أيامك المشرقة.",
    },
    coins: 5,
    icon: "sun",
  },
  {
    id: "quest-vibe",
    title: { en: "Send a Positive Vibe", ar: "أرسل طاقة إيجابية" },
    description: {
      en: "Tap the heart to share good energy with the community.",
      ar: "اضغط لإرسال لمسة لطف وطاقة حلوة لمجتمعنا.",
    },
    coins: 15,
    icon: "heart",
  },
  {
    id: "quest-quote",
    title: { en: "Claim Today's Affirmation", ar: "احصل على رسالة اليوم" },
    description: {
      en: "Read your daily feel-good reminder and earn a bonus.",
      ar: "اقرأ تذكيرك الإيجابي اليومي واكسب عملات إضافية.",
    },
    coins: 10,
    icon: "sparkles",
  },
];

export const MOUNIR_REWARDS: MounirReward[] = [
  {
    id: "reward-workshop-10",
    title: { en: "10% Off Good Space Workshop", ar: "خصم ١٠٪ على ورشة Good Space" },
    description: {
      en: "Save on your next creative workshop booking.",
      ar: "وفّر في حجزك القادم لأي ورشة إبداعية.",
    },
    cost: 60,
    badge: { en: "Popular", ar: "الأكثر طلباً" },
    accentColor: "#FF9ACC",
    emoji: "🎨",
  },
  {
    id: "reward-sticker-pack",
    title: { en: "Mounir Sun Sticker Pack", ar: "مجموعة ستيكرات شمس منير" },
    description: {
      en: "Bright glossy stickers for your laptop & journal.",
      ar: "ستيكرات لامعة ومبهجة للابتوب والمفكرة.",
    },
    cost: 40,
    badge: { en: "Cute", ar: "لطيف" },
    accentColor: "#FFFF32",
    emoji: "✨",
  },
  {
    id: "reward-coffee",
    title: { en: "Community Coffee Voucher", ar: "قسيمة قهوة مجانية" },
    description: {
      en: "Enjoy a warm drink at our next community meetup.",
      ar: "استمتع بمشروبك المفضل في لقائنا المجتمعي القادم.",
    },
    cost: 80,
    badge: { en: "Limited", ar: "محدود" },
    accentColor: "#9966FF",
    emoji: "☕",
  },
  {
    id: "reward-badge",
    title: { en: "Gold Sunbeam Profile Badge", ar: "شارة شعاع الشمس الذهبي" },
    description: {
      en: "Show off your Hope Hero status inside the app.",
      ar: "أبرز لقبك كصانع للأمل داخل التطبيق.",
    },
    cost: 25,
    badge: { en: "Instant", ar: "فوري" },
    accentColor: "#FF9ACC",
    emoji: "🏅",
  },
];

export function getLevelInfo(totalEarned: number, isAr: boolean) {
  if (totalEarned >= 150) {
    return {
      level: 3,
      name: isAr ? "بطل الأمل" : "Hope Hero",
      min: 150,
      next: 300,
      progress: Math.min(100, Math.round(((totalEarned - 150) / 150) * 100)),
    };
  }
  if (totalEarned >= 60) {
    return {
      level: 2,
      name: isAr ? "ناشر البهجة" : "Joy Spreader",
      min: 60,
      next: 150,
      progress: Math.min(100, Math.round(((totalEarned - 60) / 90) * 100)),
    };
  }
  return {
    level: 1,
    name: isAr ? "قارئ الشمس" : "Sunbeam Reader",
    min: 0,
    next: 60,
    progress: Math.min(100, Math.round((totalEarned / 60) * 100)),
  };
}
