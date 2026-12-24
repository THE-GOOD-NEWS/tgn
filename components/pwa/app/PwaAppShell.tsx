"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useSession, signOut } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  Home,
  BookOpen,
  Gift,
  Settings,
  Flame,
  CheckCircle2,
  ChevronRight,
  Globe,
  RotateCcw,
  Heart,
  Sun,
  ExternalLink,
  Award,
  User,
  LogIn,
  LogOut,
  UserPlus,
  Share2,
  Pencil,
  Lock,
  X,
  Sparkles,
  Copy,
  Check,
  Coffee,
  Bell,
  BellOff,
} from "lucide-react";
import {
  DAILY_QUESTS,
  DUMMY_STORIES,
  LEVELS,
  MOUNIR_COIN_SRC,
  MOUNIR_REWARDS,
  PWA_NOTIF_ONBOARDED_KEY,
  PWA_STORAGE_KEY,
  SPONSORED_PARTNERS,
  getLevelInfo,
  type GoodNewsStory,
  type MounirReward,
} from "@/lib/pwa/mounir-data";
import {
  detectPushEnvironment,
  getActiveBrowserSubscription,
  subscribeCurrentDevice,
  unsubscribeCurrentDevice,
} from "@/lib/push-client";
import { PwaNotificationOnboarding } from "./PwaNotificationOnboarding";
import { StoryReaderSheet } from "./StoryReaderSheet";
import { PwaSplashLoader } from "./PwaSplashLoader";

type TabId = "home" | "stories" | "rewards" | "settings";

interface UserSubmittedStory {
  id: string;
  title: string;
  body: string;
  author: string;
  category: "community" | "science" | "nature" | "kindness";
  createdAt: string;
}

const USER_STORY_REWARD_COINS = 15;

interface PwaState {
  balance: number;
  totalEarned: number;
  streak: number;
  claimedStoryIds: string[];
  sharedStoryIds: string[];
  claimedQuestIds: string[];
  redeemedRewardIds: string[];
  userStories: UserSubmittedStory[];
  appSharedOnce?: boolean;
  notifPrefs: {
    dailyGoodNews: boolean;
    workshops: boolean;
    streakReminders: boolean;
  };
}

const DEFAULT_STATE: PwaState = {
  balance: 25,
  totalEarned: 25,
  streak: 4,
  claimedStoryIds: [],
  sharedStoryIds: [],
  claimedQuestIds: [],
  redeemedRewardIds: [],
  userStories: [],
  appSharedOnce: false,
  notifPrefs: {
    dailyGoodNews: true,
    workshops: true,
    streakReminders: true,
  },
};

export function PwaAppShell() {
  const locale = useLocale();
  const isAr = locale === "ar";
  const otherLocale = isAr ? "en" : "ar";
  const { data: session, status: authStatus } = useSession();

  const [showSplash, setShowSplash] = useState(true);
  const [tab, setTab] = useState<TabId>("home");
  const [state, setState] = useState<PwaState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [activeStory, setActiveStory] = useState<GoodNewsStory | null>(null);
  const [coinBurst, setCoinBurst] = useState<number | null>(null);
  const [showLevelsSheet, setShowLevelsSheet] = useState(false);
  const [showShareSheet, setShowShareSheet] = useState(false);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  // User Story submission form state
  const [storyTitle, setStoryTitle] = useState("");
  const [storyBody, setStoryBody] = useState("");
  const [storyAuthor, setStoryAuthor] = useState("");
  const [storyCategory, setStoryCategory] = useState<
    "community" | "science" | "nature" | "kindness"
  >("kindness");
  const [submittingStory, setSubmittingStory] = useState(false);

  // Push notification state (onboarding + Settings toggle & categories, no test button)
  const [pushEnv, setPushEnv] = useState({
    isIOS: false,
    isStandalone: false,
    isPushSupported: false,
    needsIOSInstall: false,
  });
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [permission, setPermission] = useState<string>("default");
  const [notifLoading, setNotifLoading] = useState(true);
  const [notifBusy, setNotifBusy] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingError, setOnboardingError] = useState<string | null>(null);

  // Hide creamy HeroGif splash after initial paint + open share sheet if ?share=1
  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1400);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("share") === "1") {
        setShowShareSheet(true);
      }
    }
    return () => clearTimeout(timer);
  }, []);

  // Load persisted gamification state
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PWA_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setState({
          ...DEFAULT_STATE,
          ...parsed,
          sharedStoryIds: Array.isArray(parsed?.sharedStoryIds)
            ? parsed.sharedStoryIds
            : [],
          claimedStoryIds: Array.isArray(parsed?.claimedStoryIds)
            ? parsed.claimedStoryIds
            : [],
          claimedQuestIds: Array.isArray(parsed?.claimedQuestIds)
            ? parsed.claimedQuestIds
            : [],
          redeemedRewardIds: Array.isArray(parsed?.redeemedRewardIds)
            ? parsed.redeemedRewardIds
            : [],
          userStories: Array.isArray(parsed?.userStories)
            ? parsed.userStories
            : [],
          notifPrefs: {
            ...DEFAULT_STATE.notifPrefs,
            ...(parsed?.notifPrefs || {}),
          },
        });
      }
    } catch {
      // ignore invalid storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(PWA_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state, hydrated]);

  // Check push status for onboarding and Settings toggle
  const refreshPushState = useCallback(async () => {
    const env = detectPushEnvironment();
    setPushEnv(env);
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
    }
    const sub = await getActiveBrowserSubscription();
    setIsSubscribed(Boolean(sub));
    setNotifLoading(false);
    return { env, subscribed: Boolean(sub) };
  }, []);

  const handleToggleNotifications = async () => {
    setNotifBusy(true);
    try {
      if (isSubscribed) {
        await unsubscribeCurrentDevice("User toggled off in PWA Settings");
        await refreshPushState();
        toast.success(
          isAr ? "تم إيقاف الإشعارات" : "Notifications turned off"
        );
      } else {
        await subscribeCurrentDevice(locale);
        await refreshPushState();
        toast.success(
          isAr ? "تم تفعيل الإشعارات ☀️" : "Notifications turned on ☀️"
        );
      }
    } catch (err: any) {
      toast.error(
        err?.message ||
          (isAr
            ? "تعذر تحديث إعدادات الإشعارات"
            : "Could not update notifications")
      );
    } finally {
      setNotifBusy(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    refreshPushState().then(({ subscribed }) => {
      if (cancelled) return;
      try {
        const onboarded = window.localStorage.getItem(PWA_NOTIF_ONBOARDED_KEY);
        if (!onboarded && !subscribed) {
          setTimeout(() => {
            if (!cancelled) setShowOnboarding(true);
          }, 700);
        }
      } catch {
        // ignore
      }
    });
    return () => {
      cancelled = true;
    };
  }, [refreshPushState]);

  const triggerCoinBurst = (amount: number) => {
    setCoinBurst(amount);
    setTimeout(() => setCoinBurst(null), 1800);
  };

  const handleClaimStory = (story: GoodNewsStory) => {
    if (state.claimedStoryIds.includes(story.id)) return;
    setState((prev) => ({
      ...prev,
      balance: prev.balance + story.coins,
      totalEarned: prev.totalEarned + story.coins,
      claimedStoryIds: [...prev.claimedStoryIds, story.id],
    }));
    triggerCoinBurst(story.coins);
    toast.success(
      isAr
        ? `جامد! خدت +${story.coins} منير ☀️`
        : `Slay! You earned +${story.coins} Mounir ☀️`
    );
    setTimeout(() => setActiveStory(null), 450);
  };

  const performNativeShare = async (
    title: string,
    text: string,
    url: string
  ): Promise<boolean> => {
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title, text, url });
        return true;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        toast.success(
          isAr ? "اتنسخ اللينك! شيره مع صحابك 💌" : "Link copied! Share it 💌"
        );
        return true;
      }
      return true;
    } catch (err: any) {
      // User dismissed share sheet -> don't award coins if explicitly aborted
      if (err?.name === "AbortError") return false;
      return false;
    }
  };

  const handleShareStory = async (story: GoodNewsStory) => {
    const shareUrl = `${window.location.origin}/${locale}/app?story=${story.id}`;
    const title = isAr ? story.title.ar : story.title.en;
    const text = isAr
      ? `شوف الخبر الحلو ده على ذا جود نيوز: ${title} ☀️`
      : `Good news check: ${title} ☀️`;

    const shared = await performNativeShare(title, text, shareUrl);
    if (!shared) return;

    if (!state.sharedStoryIds.includes(story.id)) {
      setState((prev) => ({
        ...prev,
        balance: prev.balance + story.shareCoins,
        totalEarned: prev.totalEarned + story.shareCoins,
        sharedStoryIds: [...prev.sharedStoryIds, story.id],
      }));
      triggerCoinBurst(story.shareCoins);
      toast.success(
        isAr
          ? `عاش! شيرت القصة وخدت +${story.shareCoins} منير`
          : `Nice share! +${story.shareCoins} Mounir added!`
      );
    } else {
      toast.success(
        isAr ? "شكراً إنك بتنشر الفايب الحلو 💛" : "Thanks for spreading good vibes 💛"
      );
    }
  };

  const handleSubmitUserStory = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = storyTitle.trim();
    const cleanBody = storyBody.trim();
    if (!cleanTitle || cleanBody.length < 10) {
      toast.error(
        isAr
          ? "اكتب عنوان وقصة بسيطة (١٠ حروف على الأقل) عشان تكسب النقاط"
          : "Add a title & at least a short story (10+ characters) to earn points"
      );
      return;
    }

    setSubmittingStory(true);
    const displayAuthor =
      storyAuthor.trim() ||
      session?.user?.firstName ||
      session?.user?.name ||
      (isAr ? "حد رايق من المجتمع" : "Community Member");

    const newStory: UserSubmittedStory = {
      id: `user-${Date.now()}`,
      title: cleanTitle,
      body: cleanBody,
      author: displayAuthor,
      category: storyCategory,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      balance: prev.balance + USER_STORY_REWARD_COINS,
      totalEarned: prev.totalEarned + USER_STORY_REWARD_COINS,
      userStories: [newStory, ...prev.userStories],
    }));

    setStoryTitle("");
    setStoryBody("");
    setStoryAuthor("");
    setStoryCategory("kindness");
    setSubmittingStory(false);
    setShowShareSheet(false);
    setTab("stories");
    triggerCoinBurst(USER_STORY_REWARD_COINS);
    toast.success(
      isAr
        ? `تسلم إيدك! قصتك وصلت وهتتراجع من الأدمن الأول وخدت +${USER_STORY_REWARD_COINS} منير 🎉`
        : `Awesome! Your story is submitted for admin review & you earned +${USER_STORY_REWARD_COINS} Mounir 🎉`
    );
  };

  const handleClaimQuest = (questId: string, coins: number) => {
    if (state.claimedQuestIds.includes(questId)) return;
    setState((prev) => ({
      ...prev,
      balance: prev.balance + coins,
      totalEarned: prev.totalEarned + coins,
      claimedQuestIds: [...prev.claimedQuestIds, questId],
    }));
    triggerCoinBurst(coins);
    toast.success(
      isAr ? `رايق! +${coins} منير نزلت في رصيدك` : `Fire! +${coins} Mounir added!`
    );
  };

  const handleRedeemReward = (reward: MounirReward) => {
    if (state.redeemedRewardIds.includes(reward.id)) return;
    if (state.balance < reward.cost) {
      toast.error(
        isAr
          ? `لسه فاضلك ${reward.cost - state.balance} منير وتاخد العرض ده`
          : `You need ${reward.cost - state.balance} more Mounir for this perk`
      );
      return;
    }
    setState((prev) => ({
      ...prev,
      balance: prev.balance - reward.cost,
      redeemedRewardIds: [...prev.redeemedRewardIds, reward.id],
    }));
    toast.success(
      isAr
        ? `مبروك! فتحت «${reward.title.ar}» 🎉`
        : `Unlocked "${reward.title.en}"! Show your code 🎉`
    );
  };

  const handleCopyCode = async (reward: MounirReward) => {
    if (!reward.code) return;
    try {
      await navigator.clipboard.writeText(reward.code);
      setCopiedCodeId(reward.id);
      toast.success(
        isAr ? `اتنسخ الكود: ${reward.code}` : `Code copied: ${reward.code}`
      );
      setTimeout(() => setCopiedCodeId(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleResetDemo = () => {
    setState(DEFAULT_STATE);
    toast.success(isAr ? "رجّعنا التجربة من الأول تمام" : "Demo progress reset!");
  };

  const markOnboarded = () => {
    try {
      window.localStorage.setItem(PWA_NOTIF_ONBOARDED_KEY, "true");
    } catch {
      // ignore
    }
  };

  const handleOnboardingAllow = async () => {
    setOnboardingError(null);
    setNotifBusy(true);
    try {
      await subscribeCurrentDevice(locale);
      await refreshPushState();
      markOnboarded();
      setShowOnboarding(false);
      toast.success(isAr ? "تمام! الإشعارات شغالة ☀️" : "Alerts are live ☀️");
    } catch (err: any) {
      setOnboardingError(
        err?.message ||
          (isAr
            ? "حصلت مشكلة بسيطة دلوقتي، جرب تاني بعدين."
            : "Couldn't enable alerts right now. Try again later.")
      );
    } finally {
      setNotifBusy(false);
    }
  };

  const handleOnboardingSkip = () => {
    markOnboarded();
    setShowOnboarding(false);
  };

  const featuredStory = DUMMY_STORIES[0];
  const levelInfo = useMemo(
    () => getLevelInfo(state.totalEarned, isAr),
    [state.totalEarned, isAr]
  );

  const filteredStories = useMemo(() => {
    if (categoryFilter === "all") return DUMMY_STORIES;
    return DUMMY_STORIES.filter((s) => s.category === categoryFilter);
  }, [categoryFilter]);

  const partnerOffers = useMemo(
    () => MOUNIR_REWARDS.filter((r) => r.isPartnerOffer),
    []
  );
  const appRewards = useMemo(
    () => MOUNIR_REWARDS.filter((r) => !r.isPartnerOffer),
    []
  );

  const navItems: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "home", label: isAr ? "الرئيسية" : "Home", icon: <Home className="w-5 h-5" /> },
    { id: "stories", label: isAr ? "ستوريز" : "Stories", icon: <BookOpen className="w-5 h-5" /> },
    { id: "rewards", label: isAr ? "عروض" : "Rewards", icon: <Gift className="w-5 h-5" /> },
    { id: "settings", label: isAr ? "حسابي" : "Settings", icon: <Settings className="w-5 h-5" /> },
  ];

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className="min-h-screen w-full bg-[#EFE2CB] flex justify-center selection:bg-[#FF9ACC]/40"
    >
      {/* Mobile-first App Frame */}
      <div className="relative w-full max-w-md min-h-screen bg-[#F6EDDD] text-[#1A1A1A] shadow-2xl overflow-x-clip pb-32">
        {/* Soft Decorative Brand Blobs */}
        <div className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[#FF9ACC]/40 blur-3xl" />
        <div className="pointer-events-none absolute top-44 -left-20 h-52 w-52 rounded-full bg-[#FFFF32]/40 blur-3xl" />
        <div className="pointer-events-none absolute bottom-32 -right-16 h-52 w-52 rounded-full bg-[#9966FF]/25 blur-3xl" />

        {/* Celebratory Floating Up Coins Overlay — BIGGER MOUNIR! */}
        <AnimatePresence>
          {coinBurst !== null && (
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.6 }}
              animate={{ opacity: 1, y: -40, scale: 1.12 }}
              exit={{ opacity: 0, y: -110, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
              className="pointer-events-none fixed top-28 left-1/2 -translate-x-1/2 z-[150] flex items-center gap-3 rounded-full bg-[#1A1A1A] text-[#FFFF32] px-6 py-3 shadow-2xl border-2 border-[#FFFF32]/60"
            >
              <motion.img
                animate={{ rotate: [0, -14, 14, 0], scale: [1, 1.15, 1] }}
                transition={{ duration: 0.6 }}
                src={MOUNIR_COIN_SRC}
                alt="Mounir"
                className="h-14 w-14 object-contain drop-shadow-[0_0_12px_rgba(255,255,50,0.65)]"
              />
              <div className="flex flex-col leading-none">
                <span className="text-2xl font-black tracking-tight">
                  +{coinBurst}
                </span>
                <span className="text-[11px] font-extrabold text-[#FF9ACC] uppercase tracking-wider mt-0.5">
                  {isAr ? "منير!" : "MOUNIR!"}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sticky Top App Header */}
        <header className="sticky top-0 z-40 px-5 pt-4 pb-3 bg-[#F6EDDD]/88 backdrop-blur-xl border-b border-black/5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-widest text-[#9966FF]">
                {isAr ? "ذا جود نيوز ✨" : "THE GOOD NEWS ✨"}
              </p>
              <h1 className="text-lg font-black leading-tight truncate">
                {tab === "home"
                  ? isAr
                    ? "يا هلا بالروقان! ☀️"
                    : "Hey, bestie! ☀️"
                  : tab === "stories"
                  ? isAr
                    ? "أخبار تفرّح القلب"
                    : "Good Vibes Feed"
                  : tab === "rewards"
                  ? isAr
                    ? "عروض ومكافآت منير"
                    : "Perks & Rewards"
                  : isAr
                  ? "الإعدادات وحسابك"
                  : "Settings"}
              </h1>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Account / Sign In Button */}
              <button
                type="button"
                onClick={() => setTab("settings")}
                aria-label={
                  authStatus === "authenticated"
                    ? isAr
                      ? "حسابي"
                      : "Account"
                    : isAr
                    ? "تسجيل الدخول"
                    : "Sign In"
                }
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 border border-black/10 text-[#1A1A1A] shadow-sm active:scale-95 transition"
              >
                <User className="w-4 h-4" />
              </button>

              {/* Streak Pill */}
              <div className="inline-flex items-center gap-1 rounded-full bg-white/90 border border-black/10 px-2.5 py-1.5 text-xs font-extrabold text-orange-600 shadow-sm">
                <Flame className="w-3.5 h-3.5 fill-orange-500 text-orange-500" />
                <span>{state.streak}</span>
              </div>

              {/* Mounir Coin Balance Pill */}
              <motion.button
                key={state.balance}
                initial={{ scale: 1.15 }}
                animate={{ scale: 1 }}
                type="button"
                onClick={() => setTab("rewards")}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1A1A1A] text-[#FFFF32] pl-2 pr-3 py-1.5 text-xs font-black shadow-md active:scale-95 transition"
              >
                <img
                  src={MOUNIR_COIN_SRC}
                  alt="Mounir"
                  className="h-6 w-6 object-contain"
                />
                <span>{state.balance}</span>
              </motion.button>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="relative z-10 px-5 pt-5 space-y-6">
          <AnimatePresence mode="wait">
            {/* ───────────────── HOME TAB ───────────────── */}
            {tab === "home" && (
              <motion.div
                key="home"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="space-y-5"
              >
                {/* Hero Featured Gamified Card */}
                <div className="relative rounded-[2.25rem] bg-[#1A1A1A] text-[#F6EDDD] p-5 shadow-xl overflow-hidden">
                  <div className="pointer-events-none absolute -top-10 -right-10 h-40 w-40 rounded-full bg-[#FF9ACC]/40 blur-2xl" />
                  <div className="pointer-events-none absolute -bottom-10 -left-10 h-36 w-36 rounded-full bg-[#FFFF32]/30 blur-2xl" />

                  <div className="relative z-10 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFF32] text-[#1A1A1A] px-3 py-1 text-[11px] font-black shadow-sm">
                        <img
                          src={MOUNIR_COIN_SRC}
                          alt="Mounir"
                          className="h-5 w-5 object-contain"
                        />
                        {isAr
                          ? `اقرأ وخد +${featuredStory.coins} منير`
                          : `Read & grab +${featuredStory.coins} Mounir`}
                      </span>
                      {state.claimedStoryIds.includes(featuredStory.id) && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 text-emerald-300 px-2.5 py-1 text-[10px] font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          {isAr ? "اتقرأت تمام" : "Claimed"}
                        </span>
                      )}
                    </div>

                    <h2 className="text-xl font-black leading-snug">
                      {isAr ? featuredStory.title.ar : featuredStory.title.en}
                    </h2>
                    <p className="text-xs text-[#F6EDDD]/80 leading-relaxed">
                      {isAr ? featuredStory.summary.ar : featuredStory.summary.en}
                    </p>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setActiveStory(featuredStory)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#FF9ACC] hover:bg-[#ff85c0] text-[#1A1A1A] px-4 py-2.5 text-xs font-black shadow-md active:scale-95 transition"
                      >
                        <span>
                          {state.claimedStoryIds.includes(featuredStory.id)
                            ? isAr
                              ? "اقرأها تاني"
                              : "Read Again"
                            : isAr
                            ? "يلا نقرأها"
                            : "Read Now"}
                        </span>
                        <ChevronRight
                          className={`w-4 h-4 ${isAr ? "rotate-180" : ""}`}
                        />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Clickable Level Progress Card (opens ALL levels!) */}
                <button
                  type="button"
                  onClick={() => setShowLevelsSheet(true)}
                  className="w-full text-start rounded-[1.85rem] bg-white/90 hover:bg-white border-2 border-black/5 hover:border-[#9966FF]/40 p-4 shadow-sm hover:shadow-md transition active:scale-[0.98] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-14 w-14 shrink-0 rounded-2xl bg-[#F6EDDD] border border-black/10 overflow-hidden shadow-sm">
                        <img
                          src={levelInfo.image}
                          alt={levelInfo.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-[10px] font-black uppercase tracking-wider text-[#9966FF]">
                            {isAr
                              ? `ليفل ${levelInfo.level} من ${LEVELS.length}`
                              : `Level ${levelInfo.level} of ${LEVELS.length}`}
                          </p>
                          <span className="text-xs">{levelInfo.emoji}</span>
                        </div>
                        <p className="text-sm font-black truncate">
                          {levelInfo.name}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-xs font-black text-[#6D28D9]">
                        {state.totalEarned}/{levelInfo.next}
                      </span>
                      <ChevronRight
                        className={`w-4 h-4 text-neutral-400 ${
                          isAr ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </div>

                  <div className="h-3 w-full rounded-full bg-black/10 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${levelInfo.progress}%` }}
                      transition={{ duration: 0.6 }}
                      className="h-full rounded-full bg-gradient-to-r from-[#FF9ACC] via-[#9966FF] to-[#FFFF32]"
                    />
                  </div>
                  <p className="text-[11px] font-bold text-neutral-500 flex items-center justify-between">
                    <span>
                      {isAr
                        ? "دوس هنا وشوف كل الليفلات 👀"
                        : "Tap to view all levels 👀"}
                    </span>
                    <span className="text-[#9966FF]">
                      {levelInfo.progress}%
                    </span>
                  </p>
                </button>

                {/* Daily Quests */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black flex items-center gap-1.5">
                      <Sun className="w-4 h-4 text-[#9966FF]" />
                      <span>
                        {isAr ? "مهام سريعة النهارده" : "Today's Quick Quests"}
                      </span>
                    </h3>
                    <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-black text-[#6D28D9]">
                      {state.claimedQuestIds.length}/{DAILY_QUESTS.length}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {DAILY_QUESTS.map((quest) => {
                      const claimed = state.claimedQuestIds.includes(quest.id);
                      const Icon =
                        quest.icon === "heart"
                          ? Heart
                          : quest.icon === "sparkles"
                          ? Sparkles
                          : Sun;
                      return (
                        <div
                          key={quest.id}
                          className="flex items-center justify-between gap-3 rounded-[1.5rem] bg-white/90 border border-black/5 p-3.5 shadow-sm"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`h-11 w-11 shrink-0 rounded-2xl flex items-center justify-center ${
                                claimed
                                  ? "bg-emerald-100 text-emerald-700"
                                  : quest.icon === "heart"
                                  ? "bg-[#FF9ACC]/50 text-[#1A1A1A]"
                                  : quest.icon === "sun"
                                  ? "bg-[#FFFF32]/70 text-[#1A1A1A]"
                                  : "bg-[#9966FF]/20 text-[#6D28D9]"
                              }`}
                            >
                              {claimed ? (
                                <CheckCircle2 className="w-5 h-5" />
                              ) : (
                                <Icon className="w-5 h-5" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-black truncate">
                                {isAr ? quest.title.ar : quest.title.en}
                              </p>
                              <p className="text-[11px] text-neutral-600 line-clamp-1">
                                {isAr
                                  ? quest.description.ar
                                  : quest.description.en}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={claimed}
                            onClick={() => handleClaimQuest(quest.id, quest.coins)}
                            className={`shrink-0 inline-flex items-center gap-1 rounded-xl px-3 py-2 text-[11px] font-black transition active:scale-95 ${
                              claimed
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-[#1A1A1A] text-[#FFFF32] hover:bg-neutral-800 shadow-sm"
                            }`}
                          >
                            {claimed ? (
                              <span>{isAr ? "تمام" : "Done"}</span>
                            ) : (
                              <>
                                <span>+{quest.coins}</span>
                                <img
                                  src={MOUNIR_COIN_SRC}
                                  alt=""
                                  className="h-4 w-4 object-contain"
                                />
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Sponsored Partners Section on Homepage */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black flex items-center gap-1.5">
                      <span>🤝</span>
                      <span>
                        {isAr ? "شركاؤنا الجامدين" : "Our Partners"}
                      </span>
                    </h3>
                    <span className="rounded-full bg-[#FFFF32]/80 border border-black/10 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#1A1A1A]">
                      {isAr ? "برعاية" : "Sponsored"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {SPONSORED_PARTNERS.map((partner) => (
                      <div
                        key={partner.id}
                        className="rounded-[1.5rem] bg-white/90 border border-black/5 p-3.5 shadow-sm flex flex-col justify-between gap-2.5 hover:shadow-md transition"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div
                            className={`h-14 w-14 rounded-2xl flex items-center justify-center overflow-hidden border border-black/10 shrink-0 ${
                              partner.logo?.includes("/rewards/") ? "p-0" : "p-1.5"
                            }`}
                            style={{ backgroundColor: `${partner.accentColor}40` }}
                          >
                            {partner.logo ? (
                              <img
                                src={partner.logo}
                                alt={isAr ? partner.name.ar : partner.name.en}
                                className={`h-full w-full ${
                                  partner.logo.includes("/rewards/")
                                    ? "object-cover"
                                    : "object-contain"
                                }`}
                              />
                            ) : (
                              <span className="text-xl">{partner.emoji}</span>
                            )}
                          </div>
                          <span className="rounded-full bg-black/5 px-2 py-0.5 text-[9px] font-extrabold text-neutral-600">
                            {isAr ? partner.badge.ar : partner.badge.en}
                          </span>
                        </div>
                        <div>
                          <p className="text-xs font-black leading-tight">
                            {isAr ? partner.name.ar : partner.name.en}
                          </p>
                          <p className="text-[10px] text-neutral-500 mt-0.5 line-clamp-1">
                            {isAr ? partner.tagline.ar : partner.tagline.en}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Quick CTA to Partner Coffee Offers */}
                  <button
                    type="button"
                    onClick={() => setTab("rewards")}
                    className="w-full flex items-center justify-between gap-3 rounded-2xl bg-[#FFFF32]/55 hover:bg-[#FFFF32]/75 border border-black/10 p-3.5 text-start transition active:scale-[0.98]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-xl bg-[#1A1A1A] text-[#FFFF32] flex items-center justify-center shrink-0">
                        <Coffee className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-black">
                          {isAr
                            ? "بدّل عملات منير بقهوة ببلاش ☕"
                            : "Swap Mounir for free coffee ☕"}
                        </p>
                        <p className="text-[11px] text-neutral-700">
                          {isAr
                            ? "شوف كل عروض شركائنا دلوقتي"
                            : "Check out all partner offers"}
                        </p>
                      </div>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 text-[#1A1A1A] shrink-0 ${
                        isAr ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </section>

                {/* Link to Explore Good Space */}
                <Link
                  href={`/${locale}/the-good-space`}
                  className="flex items-center justify-between rounded-[1.5rem] bg-[#FF9ACC]/35 border border-[#FF9ACC]/60 p-4 hover:bg-[#FF9ACC]/50 transition active:scale-[0.98]"
                >
                  <div>
                    <p className="text-xs font-black">
                      {isAr
                        ? "جرّب ورش The Good Space 🎨"
                        : "Vibe at The Good Space 🎨"}
                    </p>
                    <p className="text-[11px] text-neutral-700">
                      {isAr
                        ? "احجز مكانك في أقرب ورشة إبداعية"
                        : "Book your next creative workshop"}
                    </p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#1A1A1A] shrink-0" />
                </Link>
              </motion.div>
            )}

            {/* ───────────────── STORIES TAB ───────────────── */}
            {tab === "stories" && (
              <motion.div
                key="stories"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="space-y-4"
              >
                {/* Category Chips */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
                  {[
                    { id: "all", label: isAr ? "الكل ✨" : "All ✨" },
                    { id: "science", label: isAr ? "ابتكار" : "Glow Up" },
                    { id: "community", label: isAr ? "مجتمع" : "Community" },
                    { id: "nature", label: isAr ? "طبيعة" : "Earth Love" },
                    { id: "kindness", label: isAr ? "جبر خواطر" : "Kindness" },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-black transition active:scale-95 ${
                        categoryFilter === cat.id
                          ? "bg-[#1A1A1A] text-[#FFFF32]"
                          : "bg-white/85 text-neutral-700 border border-black/10"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* User Submitted Community Stories */}
                {state.userStories.length > 0 && (
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-black uppercase tracking-wider text-[#9966FF]">
                        {isAr ? "قصصكم الحلوة 💌" : "Community Stories 💌"}
                      </h3>
                      <span className="rounded-full bg-[#FF9ACC]/40 px-2 py-0.5 text-[10px] font-black text-[#1A1A1A]">
                        {state.userStories.length}
                      </span>
                    </div>
                    {state.userStories.map((uStory) => (
                      <div
                        key={uStory.id}
                        className="rounded-[1.65rem] bg-gradient-to-br from-[#FF9ACC]/20 to-[#FFFF32]/20 border border-black/10 p-4 shadow-sm space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-[10px] font-black">
                            {isAr ? "قيد المراجعة" : "Pending review"}
                          </span>
                          <span className="text-[10px] font-bold text-neutral-500">
                            {uStory.author}
                          </span>
                        </div>
                        <h4 className="text-sm font-black leading-snug">
                          {uStory.title}
                        </h4>
                        <p className="text-xs text-neutral-700 leading-relaxed">
                          {uStory.body}
                        </p>
                      </div>
                    ))}
                  </section>
                )}

                {/* Story Cards */}
                <div className="space-y-3.5">
                  {filteredStories.map((story) => {
                    const claimed = state.claimedStoryIds.includes(story.id);
                    const shared = state.sharedStoryIds.includes(story.id);
                    return (
                      <div
                        key={story.id}
                        className="rounded-[1.85rem] bg-white/95 border border-black/5 p-4 shadow-sm hover:shadow-md transition space-y-3"
                      >
                        <button
                          type="button"
                          onClick={() => setActiveStory(story)}
                          className="w-full text-start space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-black text-[#1A1A1A]"
                              style={{ backgroundColor: `${story.accentColor}55` }}
                            >
                              <span>{story.emoji}</span>
                              <span>
                                {isAr
                                  ? story.categoryLabel.ar
                                  : story.categoryLabel.en}
                              </span>
                            </span>

                            {claimed ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-1 text-[10px] font-bold">
                                <CheckCircle2 className="w-3 h-3" />
                                {isAr ? "اتحسبت" : "Earned"}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#1A1A1A] text-[#FFFF32] px-2.5 py-1 text-[10px] font-black">
                                <img
                                  src={MOUNIR_COIN_SRC}
                                  alt=""
                                  className="h-4 w-4 object-contain"
                                />
                                +{story.coins}
                              </span>
                            )}
                          </div>

                          <h3 className="text-sm font-black leading-snug">
                            {isAr ? story.title.ar : story.title.en}
                          </h3>
                          <p className="text-xs text-neutral-600 line-clamp-2">
                            {isAr ? story.summary.ar : story.summary.en}
                          </p>
                        </button>

                        <div className="flex items-center justify-between pt-2 border-t border-black/5">
                          <span className="text-[10px] font-bold text-neutral-400">
                            {isAr
                              ? story.publishedLabel.ar
                              : story.publishedLabel.en}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* ───────────────── REWARDS TAB ───────────────── */}
            {tab === "rewards" && (
              <motion.div
                key="rewards"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="space-y-5"
              >
                {/* Mounir Wallet Hero */}
                <div className="rounded-[2.25rem] bg-gradient-to-br from-[#FF9ACC] via-[#F6EDDD] to-[#FFFF32] border-2 border-black/10 p-6 shadow-md text-center space-y-2">
                  <motion.img
                    animate={{ rotate: [0, 8, -8, 0] }}
                    transition={{ repeat: Infinity, duration: 4.5, ease: "easeInOut" }}
                    src={MOUNIR_COIN_SRC}
                    alt="Mounir Coin"
                    className="h-20 w-20 mx-auto object-contain drop-shadow-md"
                  />
                  <p className="text-xs font-black uppercase tracking-widest text-neutral-700">
                    {isAr ? "رصيدك من عملات منير" : "Your Mounir Balance"}
                  </p>
                  <p className="text-4xl font-black text-[#1A1A1A]">
                    {state.balance}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowLevelsSheet(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1.5 text-[11px] font-black text-[#6D28D9] shadow-sm active:scale-95 transition"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>
                      {isAr ? `ليفل ${levelInfo.level}: ` : `Lv.${levelInfo.level}: `}
                      {levelInfo.name}
                    </span>
                  </button>
                </div>

                {/* Partner Offers Section */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black flex items-center gap-1.5">
                      <span>☕</span>
                      <span>
                        {isAr ? "عروض شركائنا" : "Partner Offers"}
                      </span>
                    </h3>
                    <span className="rounded-full bg-[#FF9ACC]/45 px-2.5 py-0.5 text-[10px] font-black text-[#1A1A1A]">
                      {isAr ? "حصري ليك" : "Exclusive"}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {partnerOffers.map((reward) => {
                      const redeemed = state.redeemedRewardIds.includes(reward.id);
                      const canAfford = state.balance >= reward.cost;
                      return (
                        <div
                          key={reward.id}
                          className="rounded-[1.65rem] bg-white/95 border border-black/5 p-4 shadow-sm space-y-3"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className="h-16 w-16 shrink-0 rounded-2xl flex items-center justify-center text-2xl border border-black/10 overflow-hidden"
                                style={{
                                  backgroundColor: `${reward.accentColor}45`,
                                }}
                              >
                                {reward.image ? (
                                  <img
                                    src={reward.image}
                                    alt={isAr ? reward.title.ar : reward.title.en}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  reward.emoji
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="rounded-full bg-[#9966FF]/15 px-2 py-0.5 text-[9px] font-black text-[#6D28D9]">
                                    {isAr
                                      ? reward.partnerName?.ar
                                      : reward.partnerName?.en}
                                  </span>
                                  <span className="text-[9px] font-bold text-neutral-400">
                                    {isAr
                                      ? reward.partnerCategory?.ar
                                      : reward.partnerCategory?.en}
                                  </span>
                                </div>
                                <p className="text-xs font-black leading-snug mt-1">
                                  {isAr ? reward.title.ar : reward.title.en}
                                </p>
                                <p className="text-[11px] text-neutral-600 line-clamp-2 mt-0.5">
                                  {isAr
                                    ? reward.description.ar
                                    : reward.description.en}
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={redeemed}
                              onClick={() => handleRedeemReward(reward)}
                              className={`shrink-0 inline-flex items-center gap-1 rounded-xl px-3 py-2 text-[11px] font-black transition active:scale-95 ${
                                redeemed
                                  ? "bg-emerald-100 text-emerald-800"
                                  : canAfford
                                  ? "bg-[#1A1A1A] text-[#FFFF32] hover:bg-neutral-800 shadow-sm"
                                  : "bg-black/10 text-neutral-500"
                              }`}
                            >
                              {redeemed ? (
                                <span>{isAr ? "معاك!" : "Owned"}</span>
                              ) : (
                                <>
                                  <img
                                    src={MOUNIR_COIN_SRC}
                                    alt=""
                                    className="h-4 w-4 object-contain"
                                  />
                                  <span>{reward.cost}</span>
                                </>
                              )}
                            </button>
                          </div>

                          {/* Show Partner Voucher Code once redeemed */}
                          {redeemed && reward.code && (
                            <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50 border border-dashed border-emerald-400 px-3 py-2">
                              <div>
                                <p className="text-[9px] font-bold uppercase text-emerald-700">
                                  {isAr
                                    ? "وري الكود ده للكاشير"
                                    : "Show code at checkout"}
                                </p>
                                <p className="text-xs font-black tracking-wider text-emerald-900">
                                  {reward.code}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopyCode(reward)}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white px-2.5 py-1.5 text-[10px] font-black active:scale-95 transition"
                              >
                                {copiedCodeId === reward.id ? (
                                  <Check className="w-3 h-3" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                                <span>{isAr ? "نسخ" : "Copy"}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Mounir Swag & Badges */}
                <section className="space-y-3">
                  <h3 className="text-sm font-black flex items-center gap-1.5">
                    <span>✨</span>
                    <span>
                      {isAr ? "هدايا منير جوه التطبيق" : "Mounir Swag & Badges"}
                    </span>
                  </h3>
                  <div className="grid grid-cols-1 gap-2.5">
                    {appRewards.map((reward) => {
                      const redeemed = state.redeemedRewardIds.includes(reward.id);
                      const canAfford = state.balance >= reward.cost;
                      return (
                        <div
                          key={reward.id}
                          className="flex items-center justify-between gap-3 rounded-[1.5rem] bg-white/90 border border-black/5 p-3.5 shadow-sm"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`h-14 w-14 shrink-0 rounded-2xl flex items-center justify-center text-2xl border border-black/10 overflow-hidden ${
                                reward.id === "reward-badge" ? "p-1.5" : "p-0"
                              }`}
                              style={{ backgroundColor: `${reward.accentColor}45` }}
                            >
                              {reward.image ? (
                                <img
                                  src={reward.image}
                                  alt={isAr ? reward.title.ar : reward.title.en}
                                  className={`h-full w-full ${
                                    reward.id === "reward-badge"
                                      ? "object-contain"
                                      : "object-cover"
                                  }`}
                                />
                              ) : (
                                reward.emoji
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-black leading-snug">
                                {isAr ? reward.title.ar : reward.title.en}
                              </p>
                              <p className="text-[11px] text-neutral-600 line-clamp-1 mt-0.5">
                                {isAr
                                  ? reward.description.ar
                                  : reward.description.en}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={redeemed}
                            onClick={() => handleRedeemReward(reward)}
                            className={`shrink-0 inline-flex items-center gap-1 rounded-xl px-3 py-2 text-[11px] font-black transition active:scale-95 ${
                              redeemed
                                ? "bg-emerald-100 text-emerald-800"
                                : canAfford
                                ? "bg-[#1A1A1A] text-[#FFFF32] hover:bg-neutral-800 shadow-sm"
                                : "bg-black/10 text-neutral-500"
                            }`}
                          >
                            {redeemed ? (
                              <span>{isAr ? "معاك!" : "Owned"}</span>
                            ) : (
                              <>
                                <img
                                  src={MOUNIR_COIN_SRC}
                                  alt=""
                                  className="h-4 w-4 object-contain"
                                />
                                <span>{reward.cost}</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </motion.div>
            )}

            {/* ───────────────── SETTINGS TAB ───────────────── */}
            {tab === "settings" && (
              <motion.div
                key="settings"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="space-y-4"
              >
                {/* Account / Login / Sign Up Card */}
                <div className="rounded-[1.85rem] bg-white/95 border border-black/5 p-5 shadow-sm space-y-3.5">
                  {authStatus === "authenticated" && session?.user ? (
                    <>
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-full bg-[#FFFF32]/75 border border-black/10 flex items-center justify-center shrink-0">
                          <User className="w-5 h-5 text-[#1A1A1A]" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-black truncate">
                            {session.user.firstName || session.user.name || "Bestie"}
                          </p>
                          <p className="text-[11px] text-neutral-500 truncate">
                            {session.user.email}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Link
                          href={`/${locale}/account`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1A1A1A] text-[#FFFF32] py-2.5 text-xs font-black hover:bg-neutral-800 transition"
                        >
                          <User className="w-3.5 h-3.5" />
                          <span>{isAr ? "بروفايلي" : "My Account"}</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => signOut({ callbackUrl: `/${locale}/app` })}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-black/15 bg-white py-2.5 text-xs font-black text-red-600 hover:bg-red-50 transition"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>{isAr ? "خروج" : "Sign Out"}</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-2xl bg-[#FF9ACC]/50 flex items-center justify-center shrink-0">
                          <User className="w-5 h-5 text-[#1A1A1A]" />
                        </div>
                        <div>
                          <h3 className="text-sm font-black">
                            {isAr ? "أكونتك في ذا جود نيوز" : "Your Good News Account"}
                          </h3>
                          <p className="text-[11px] text-neutral-600">
                            {isAr
                              ? "سجّل دخول عشان عملاتك وتقدمك يتحفظوا"
                              : "Sign in to save your coins & vibe streak"}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Link
                          href={`/${locale}/auth/login`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1A1A1A] text-[#FFFF32] py-2.5 text-xs font-black hover:bg-neutral-800 transition"
                        >
                          <LogIn className="w-3.5 h-3.5" />
                          <span>{isAr ? "دخول" : "Log In"}</span>
                        </Link>
                        <Link
                          href={`/${locale}/auth/signup`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF9ACC] text-[#1A1A1A] py-2.5 text-xs font-black hover:bg-[#ff85c0] transition"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>{isAr ? "أكونت جديد" : "Sign Up"}</span>
                        </Link>
                      </div>
                    </>
                  )}
                </div>

                {/* Notifications Toggle & Categories (no test notification button) */}
                <div className="rounded-[1.85rem] bg-white/95 border border-black/5 p-5 shadow-sm space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={`h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 ${
                          isSubscribed
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-[#FF9ACC]/45 text-[#1A1A1A]"
                        }`}
                      >
                        {isSubscribed ? (
                          <Bell className="w-5 h-5" />
                        ) : (
                          <BellOff className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <h3 className="text-sm font-black">
                          {isAr ? "الإشعارات" : "Notifications"}
                        </h3>
                        <p className="text-[11px] text-neutral-600 mt-0.5">
                          {isSubscribed
                            ? isAr
                              ? "مفعّلة على الجهاز ده"
                              : "Enabled on this device"
                            : isAr
                            ? "مقفولة حالياً — فعّلها لو حابب"
                            : "Currently turned off"}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={isSubscribed}
                      disabled={notifBusy || notifLoading}
                      onClick={handleToggleNotifications}
                      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                        isSubscribed ? "bg-[#9966FF]" : "bg-black/20"
                      } disabled:opacity-50`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                          isSubscribed
                            ? isAr
                              ? "-translate-x-6"
                              : "translate-x-6"
                            : isAr
                            ? "-translate-x-1"
                            : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>

                  {pushEnv.needsIOSInstall && (
                    <p className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-[11px] text-amber-900">
                      {isAr
                        ? "على iPhone: اضغط Share ثم Add to Home Screen وافتح التطبيق لتفعيل الإشعارات."
                        : "On iPhone/iPad: tap Share → Add to Home Screen, then open the installed app to enable notifications."}
                    </p>
                  )}

                  {permission === "denied" && (
                    <p className="rounded-xl bg-red-50 border border-red-200 p-3 text-[11px] text-red-700">
                      {isAr
                        ? "تم حظر الإشعارات من إعدادات المتصفح. اسمح بها ثم أعد التحميل."
                        : "Notifications are blocked in your browser/device settings. Please allow them and reload."}
                    </p>
                  )}

                  <div className="pt-3 border-t border-black/5 space-y-3">
                    <p className="text-[10px] font-black uppercase tracking-wider text-neutral-500">
                      {isAr ? "أنواع الإشعارات" : "Notification Categories"}
                    </p>
                    {(
                      [
                        {
                          key: "dailyGoodNews",
                          label: isAr ? "أخبار اليوم الإيجابية" : "Daily Good News",
                          desc: isAr
                            ? "ستوري حلوة كل يوم مع عملات منير"
                            : "Daily uplifting stories with Mounir coins",
                        },
                        {
                          key: "workshops",
                          label: isAr ? "ورش وعروض الشركاء" : "Workshops & Partner Offers",
                          desc: isAr
                            ? "مواعيد الورش وعروض القهوة الجديدة"
                            : "New workshops & partner coffee deals",
                        },
                        {
                          key: "streakReminders",
                          label: isAr ? "تذكير الستريك" : "Streak Reminders",
                          desc: isAr
                            ? "تذكير خفيف عشان الستريك ميفصلش"
                            : "Chill nudge to keep your streak going",
                        },
                      ] as const
                    ).map((item) => {
                      const checked = state.notifPrefs[item.key];
                      return (
                        <div
                          key={item.key}
                          className={`flex items-center justify-between gap-3 ${
                            !isSubscribed ? "opacity-50" : ""
                          }`}
                        >
                          <div>
                            <p className="text-xs font-bold">{item.label}</p>
                            <p className="text-[11px] text-neutral-500">
                              {item.desc}
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={checked}
                            disabled={!isSubscribed}
                            onClick={() =>
                              setState((prev) => ({
                                ...prev,
                                notifPrefs: {
                                  ...prev.notifPrefs,
                                  [item.key]: !prev.notifPrefs[item.key],
                                },
                              }))
                            }
                            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                              checked && isSubscribed
                                ? "bg-[#FF9ACC]"
                                : "bg-black/15"
                            } disabled:cursor-not-allowed`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                                checked
                                  ? isAr
                                    ? "-translate-x-6"
                                    : "translate-x-6"
                                  : isAr
                                  ? "-translate-x-1"
                                  : "translate-x-1"
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Language & Utility */}
                <div className="rounded-[1.85rem] bg-white/95 border border-black/5 p-3 shadow-sm space-y-1">
                  <button
                    type="button"
                    onClick={() => setShowLevelsSheet(true)}
                    className="w-full flex items-center justify-between rounded-2xl px-3.5 py-3 hover:bg-black/5 transition text-start"
                  >
                    <div className="flex items-center gap-3">
                      <Award className="w-4 h-4 text-[#9966FF]" />
                      <span className="text-xs font-black">
                        {isAr ? "كل الليفلات والبادجات" : "View All Levels"}
                      </span>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 text-neutral-400 ${
                        isAr ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <Link
                    href={`/${otherLocale}/app`}
                    className="flex items-center justify-between rounded-2xl px-3.5 py-3 hover:bg-black/5 transition"
                  >
                    <div className="flex items-center gap-3">
                      <Globe className="w-4 h-4 text-[#9966FF]" />
                      <span className="text-xs font-black">
                        {isAr ? "Switch to English" : "حوّل لعربي"}
                      </span>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 text-neutral-400 ${
                        isAr ? "rotate-180" : ""
                      }`}
                    />
                  </Link>

                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="w-full flex items-center justify-between rounded-2xl px-3.5 py-3 hover:bg-black/5 transition text-start"
                  >
                    <div className="flex items-center gap-3">
                      <RotateCcw className="w-4 h-4 text-neutral-600" />
                      <span className="text-xs font-black">
                        {isAr
                          ? "إعادة تعيين البيانات التجريبية"
                          : "Reset Demo Progress"}
                      </span>
                    </div>
                  </button>
                </div>

                <Link
                  href={`/${locale}?web=1`}
                  className="block text-center text-xs font-black text-[#9966FF] hover:underline py-2"
                >
                  {isAr ? "افتح الموقع الكامل 🌐" : "Open Full Website 🌐"}
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Bottom Floating Pill Navigation Bar with SHARE button */}
        <nav
          aria-label="App navigation"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1.5rem)] max-w-[26rem]"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        >
          <div className="flex items-center justify-around rounded-full bg-[#1A1A1A]/95 backdrop-blur-xl px-1.5 py-2 shadow-2xl border border-white/10">
            {navItems.slice(0, 2).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 rounded-full px-3 py-2 transition-all active:scale-95 ${
                    active
                      ? "text-[#1A1A1A]"
                      : "text-[#F6EDDD]/75 hover:text-[#F6EDDD]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="pwa-active-pill"
                      transition={{ type: "spring", stiffness: 360, damping: 28 }}
                      className="absolute inset-0 rounded-full bg-[#FFFF32]"
                    />
                  )}
                  <span className="relative z-10">{item.icon}</span>
                  <span className="relative z-10 text-[10px] font-extrabold leading-none">
                    {item.label}
                  </span>
                </button>
              );
            })}

            {/* Center Instagram-style Share/Post Story Button */}
            <button
              type="button"
              onClick={() => setShowShareSheet(true)}
              aria-label={isAr ? "شارك قصتك واكسب نقاط" : "Share your story for points"}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-full px-3 py-2 transition-all active:scale-95 ${
                showShareSheet
                  ? "text-[#1A1A1A]"
                  : "text-[#F6EDDD]/75 hover:text-[#F6EDDD]"
              }`}
            >
              {showShareSheet && (
                <motion.span
                  layoutId="pwa-active-pill"
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  className="absolute inset-0 rounded-full bg-[#FFFF32]"
                />
              )}
              <span className="relative z-10">
                <Pencil className="w-5 h-5 stroke-[2.2]" />
              </span>
              <span className="relative z-10 text-[10px] font-extrabold leading-none">
                {isAr ? "احكي" : "Share"}
              </span>
            </button>

            {navItems.slice(2).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 rounded-full px-3 py-2 transition-all active:scale-95 ${
                    active
                      ? "text-[#1A1A1A]"
                      : "text-[#F6EDDD]/75 hover:text-[#F6EDDD]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="pwa-active-pill"
                      transition={{ type: "spring", stiffness: 360, damping: 28 }}
                      className="absolute inset-0 rounded-full bg-[#FFFF32]"
                    />
                  )}
                  <span className="relative z-10">{item.icon}</span>
                  <span className="relative z-10 text-[10px] font-extrabold leading-none">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* ALL LEVELS Modal / Bottom Sheet */}
        <AnimatePresence>
          {showLevelsSheet && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLevelsSheet(false)}
              className="fixed inset-0 z-[115] flex items-end justify-center bg-black/55 backdrop-blur-sm"
            >
              <motion.div
                dir={isAr ? "rtl" : "ltr"}
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", stiffness: 280, damping: 28 }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-md max-h-[85vh] flex flex-col rounded-t-[2.25rem] bg-[#F6EDDD] text-[#1A1A1A] shadow-2xl overflow-hidden border-t-2 border-black/10"
              >
                <div className="flex justify-center pt-3 pb-1">
                  <div className="h-1.5 w-12 rounded-full bg-black/15" />
                </div>

                <div className="flex items-center justify-between px-6 pt-2 pb-4 border-b border-black/5">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-[#9966FF]">
                      {isAr ? "رحلتك مع منير" : "Your Mounir Journey"}
                    </p>
                    <h2 className="text-lg font-black">
                      {isAr ? "كل الليفلات 🚀" : "All Levels 🚀"}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowLevelsSheet(false)}
                    aria-label={isAr ? "إغلاق" : "Close"}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white/85 shadow-sm active:scale-95 transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                  {LEVELS.map((lvl) => {
                    const reached = state.totalEarned >= lvl.min;
                    const isCurrent = levelInfo.level === lvl.level;
                    const remaining = Math.max(0, lvl.min - state.totalEarned);

                    return (
                      <div
                        key={lvl.level}
                        aria-disabled={!reached}
                        className={`rounded-[1.6rem] p-4 border-2 transition ${
                          isCurrent
                            ? "bg-white border-[#9966FF] shadow-md"
                            : reached
                            ? "bg-white/90 border-emerald-300 shadow-sm"
                            : "bg-black/5 border-black/5 opacity-55 grayscale"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative h-16 w-16 shrink-0 rounded-2xl border border-black/10 overflow-hidden bg-[#F6EDDD] shadow-sm">
                              <img
                                src={lvl.image}
                                alt={isAr ? lvl.name.ar : lvl.name.en}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[10px] font-black uppercase text-neutral-500">
                                  {isAr ? `ليفل ${lvl.level}` : `Level ${lvl.level}`}
                                </span>
                                {isCurrent && (
                                  <span className="rounded-full bg-[#9966FF] text-white px-2 py-0.5 text-[9px] font-black">
                                    {isAr ? "أنت هنا" : "Current"}
                                  </span>
                                )}
                                {!isCurrent && reached && (
                                  <span className="rounded-full bg-emerald-100 text-emerald-700 px-2 py-0.5 text-[9px] font-black">
                                    {isAr ? "مفتوح" : "Unlocked"}
                                  </span>
                                )}
                              </div>
                              <p className="text-sm font-black truncate">
                                {isAr ? lvl.name.ar : lvl.name.en}
                              </p>
                              <p className="text-[11px] text-neutral-600 leading-snug mt-0.5">
                                {isAr ? lvl.perk.ar : lvl.perk.en}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0 text-end">
                            <p className="text-xs font-black text-[#1A1A1A]">
                              {lvl.min}+
                            </p>
                            {!reached && (
                              <p className="text-[9px] font-bold text-neutral-500 mt-0.5">
                                {isAr
                                  ? `فاضل ${remaining}`
                                  : `${remaining} left`}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* SHARE YOUR STORY Bottom Sheet (opened from bottom floating Share button) */}
        <AnimatePresence>
          {showShareSheet && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowShareSheet(false)}
              className="fixed inset-0 z-[115] flex items-end justify-center bg-black/55 backdrop-blur-sm"
            >
              <motion.div
                dir={isAr ? "rtl" : "ltr"}
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", stiffness: 280, damping: 28 }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-md max-h-[88vh] overflow-y-auto rounded-t-[2.25rem] bg-[#F6EDDD] text-[#1A1A1A] p-6 pb-8 shadow-2xl border-t-2 border-black/10 space-y-4"
              >
                <div className="flex justify-center -mt-2 pb-1">
                  <div className="h-1.5 w-12 rounded-full bg-black/15" />
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFF32] px-2.5 py-0.5 text-[10px] font-black text-[#1A1A1A] mb-1.5">
                      <img
                        src={MOUNIR_COIN_SRC}
                        alt=""
                        className="h-4 w-4 object-contain"
                      />
                      {isAr
                        ? `+${USER_STORY_REWARD_COINS} منير على قصتك`
                        : `+${USER_STORY_REWARD_COINS} Mounir for your story`}
                    </span>
                    <h2 className="text-lg font-black">
                      {isAr
                        ? "احكيلنا حاجة حلوة حصلتلك! ☀️"
                        : "Share your good news story! ☀️"}
                    </h2>
                    <p className="text-xs text-neutral-600 mt-0.5">
                      {isAr
                        ? "شارك قصتك أو موقف حلو مع المجتمع وخد عملات منير."
                        : "Tell the community something good that happened & grab Mounir coins."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowShareSheet(false)}
                    aria-label={isAr ? "إغلاق" : "Close"}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/85 shadow-sm"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSubmitUserStory} className="space-y-3.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-hide">
                    {(
                      [
                        { id: "kindness", label: isAr ? "جبر خواطر" : "Kindness", emoji: "💛" },
                        { id: "community", label: isAr ? "مجتمع" : "Community", emoji: "🤝" },
                        { id: "science", label: isAr ? "ابتكار" : "Glow Up", emoji: "⚡" },
                        { id: "nature", label: isAr ? "طبيعة" : "Nature", emoji: "🌿" },
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setStoryCategory(cat.id)}
                        className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-black transition ${
                          storyCategory === cat.id
                            ? "bg-[#1A1A1A] text-[#FFFF32]"
                            : "bg-white/85 text-neutral-700 border border-black/10"
                        }`}
                      >
                        {cat.emoji} {cat.label}
                      </button>
                    ))}
                  </div>

                  <div>
                    <label className="block text-[11px] font-black text-neutral-700 mb-1">
                      {isAr ? "عنوان القصة" : "Story title"}
                    </label>
                    <input
                      type="text"
                      value={storyTitle}
                      onChange={(e) => setStoryTitle(e.target.value)}
                      placeholder={
                        isAr
                          ? "مثلاً: حد ساعدني النهارده في الشارع..."
                          : "e.g., A stranger made my whole day..."
                      }
                      className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-xs font-semibold outline-none focus:border-[#9966FF]"
                      maxLength={80}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-black text-neutral-700 mb-1">
                      {isAr ? "احكيلنا التفاصيل" : "Tell us what happened"}
                    </label>
                    <textarea
                      value={storyBody}
                      onChange={(e) => setStoryBody(e.target.value)}
                      placeholder={
                        isAr
                          ? "احكي الموقف بطريقتك البسيطة، كل حاجة حلوة تستاهل تتقال..."
                          : "Share the moment in your own words..."
                      }
                      rows={4}
                      className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-xs font-semibold outline-none focus:border-[#9966FF] resize-none"
                      maxLength={500}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-black text-neutral-700 mb-1">
                      {isAr ? "اسمك (اختياري)" : "Your name (optional)"}
                    </label>
                    <input
                      type="text"
                      value={storyAuthor}
                      onChange={(e) => setStoryAuthor(e.target.value)}
                      placeholder={
                        isAr ? "سيبه فاضي لو عايز تبقى مجهول" : "Leave empty to stay anonymous"
                      }
                      className="w-full rounded-2xl border border-black/10 bg-white px-4 py-2.5 text-xs font-semibold outline-none focus:border-[#9966FF]"
                      maxLength={40}
                    />
                  </div>

                  <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] font-semibold text-amber-900">
                    {isAr
                      ? "ملاحظة: قصتك هتتراجع من الأدمن الأول قبل ما تظهر لكل الناس."
                      : "Note: Your submitted story will be reviewed by an admin before it goes live."}
                  </p>

                  <button
                    type="submit"
                    disabled={submittingStory}
                    className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#1A1A1A] text-[#FFFF32] hover:bg-neutral-800 disabled:opacity-60 transition px-5 py-3.5 text-sm font-black shadow-lg active:scale-[0.98]"
                  >
                    <span>
                      {isAr
                        ? `انشر قصتك وهات +${USER_STORY_REWARD_COINS} منير`
                        : `Post My Story & grab +${USER_STORY_REWARD_COINS} Mounir`}
                    </span>
                    <img
                      src={MOUNIR_COIN_SRC}
                      alt=""
                      className="h-6 w-6 object-contain"
                    />
                  </button>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Creamy HeroGif Splash Loader */}
        <PwaSplashLoader visible={showSplash} />

        {/* First-Launch Notification Welcome Modal */}
        <PwaNotificationOnboarding
          open={showOnboarding && !showSplash}
          isAr={isAr}
          busy={notifBusy}
          errorMsg={onboardingError}
          needsIOSInstall={pushEnv.needsIOSInstall}
          onAllow={handleOnboardingAllow}
          onSkip={handleOnboardingSkip}
        />

        {/* Interactive Story Reader & Coin Claim / Share Sheet */}
        <StoryReaderSheet
          story={activeStory}
          isAr={isAr}
          isClaimed={
            activeStory ? state.claimedStoryIds.includes(activeStory.id) : false
          }
          isShared={
            activeStory ? state.sharedStoryIds.includes(activeStory.id) : false
          }
          onClose={() => setActiveStory(null)}
          onClaim={handleClaimStory}
          onShare={handleShareStory}
        />
      </div>
    </div>
  );
}
