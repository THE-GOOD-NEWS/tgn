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
  Bell,
  BellOff,
  Send,
  Globe,
  RotateCcw,
  Heart,
  Sun,
  Loader2,
  ExternalLink,
  Award,
  User,
  LogIn,
  LogOut,
  UserPlus,
} from "lucide-react";
import {
  DAILY_QUESTS,
  DUMMY_STORIES,
  MOUNIR_COIN_SRC,
  MOUNIR_REWARDS,
  PWA_NOTIF_ONBOARDED_KEY,
  PWA_STORAGE_KEY,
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

interface PwaState {
  balance: number;
  totalEarned: number;
  streak: number;
  claimedStoryIds: string[];
  claimedQuestIds: string[];
  redeemedRewardIds: string[];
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
  claimedQuestIds: [],
  redeemedRewardIds: [],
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

  // Push notification state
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
  const [testingPush, setTestingPush] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingError, setOnboardingError] = useState<string | null>(null);

  // Hide creamy HeroGif splash after initial paint
  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1600);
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

  // Refresh real Web Push subscription status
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

  useEffect(() => {
    let cancelled = false;
    refreshPushState().then(({ subscribed }) => {
      if (cancelled) return;
      try {
        const onboarded = window.localStorage.getItem(PWA_NOTIF_ONBOARDED_KEY);
        if (!onboarded && !subscribed) {
          setTimeout(() => {
            if (!cancelled) setShowOnboarding(true);
          }, 600);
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
    setTimeout(() => setCoinBurst(null), 1600);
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
        ? `مبروك! حصلت على +${story.coins} منير`
        : `Yay! You earned +${story.coins} Mounir!`
    );
    setTimeout(() => setActiveStory(null), 450);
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
      isAr ? `رائع! +${coins} منير أُضيفت لرصيدك` : `Nice! +${coins} Mounir added!`
    );
  };

  const handleRedeemReward = (reward: MounirReward) => {
    if (state.redeemedRewardIds.includes(reward.id)) return;
    if (state.balance < reward.cost) {
      toast.error(
        isAr
          ? `تحتاج ${reward.cost - state.balance} منير إضافي لهذه المكافأة`
          : `You need ${reward.cost - state.balance} more Mounir for this reward`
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
        ? `تم استبدال «${reward.title.ar}» بنجاح!`
        : `Redeemed "${reward.title.en}"! Check your rewards wallet.`
    );
  };

  const handleResetDemo = () => {
    setState(DEFAULT_STATE);
    toast.success(isAr ? "تمت إعادة تعيين التجربة" : "Demo progress reset!");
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
      toast.success(
        isAr
          ? "تم تفعيل جميع الإشعارات بنجاح!"
          : "All notifications enabled!"
      );
    } catch (err: any) {
      setOnboardingError(
        err?.message ||
          (isAr
            ? "تعذر تفعيل الإشعارات الآن. يمكنك تفعيلها لاحقاً من الإعدادات."
            : "Could not enable notifications right now. You can turn them on anytime in Settings.")
      );
    } finally {
      setNotifBusy(false);
    }
  };

  const handleOnboardingSkip = () => {
    markOnboarded();
    setShowOnboarding(false);
  };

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
          isAr ? "تم تفعيل الإشعارات!" : "Notifications turned on!"
        );
      }
    } catch (err: any) {
      toast.error(
        err?.message ||
          (isAr ? "حدث خطأ في إعدادات الإشعارات" : "Could not update notifications")
      );
    } finally {
      setNotifBusy(false);
    }
  };

  const handleSendTestPush = async () => {
    setTestingPush(true);
    try {
      const res = await fetch("/api/push/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: locale }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Test push failed");
      toast.success(
        isAr
          ? "تم إرسال إشعار تجريبي!"
          : "Test notification sent!"
      );
    } catch (err: any) {
      toast.error(err?.message || "Failed to send test notification");
    } finally {
      setTestingPush(false);
    }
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

  const navItems: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "home", label: isAr ? "الرئيسية" : "Home", icon: <Home className="w-5 h-5" /> },
    { id: "stories", label: isAr ? "القصص" : "Stories", icon: <BookOpen className="w-5 h-5" /> },
    { id: "rewards", label: isAr ? "المكافآت" : "Rewards", icon: <Gift className="w-5 h-5" /> },
    { id: "settings", label: isAr ? "الإعدادات" : "Settings", icon: <Settings className="w-5 h-5" /> },
  ];

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className="min-h-screen w-full bg-[#EFE2CB] flex justify-center selection:bg-[#FF9ACC]/40"
    >
      {/* Mobile-first App Frame */}
      <div className="relative w-full max-w-md min-h-screen bg-[#F6EDDD] text-[#1A1A1A] shadow-2xl overflow-x-clip pb-28">
        {/* Soft Decorative Brand Blobs */}
        <div className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[#FF9ACC]/35 blur-3xl" />
        <div className="pointer-events-none absolute top-44 -left-20 h-48 w-48 rounded-full bg-[#FFFF32]/35 blur-3xl" />
        <div className="pointer-events-none absolute bottom-32 -right-16 h-52 w-52 rounded-full bg-[#9966FF]/20 blur-3xl" />

        {/* Celebratory Coin Burst Toast Overlay */}
        <AnimatePresence>
          {coinBurst !== null && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.7 }}
              animate={{ opacity: 1, y: -30, scale: 1.05 }}
              exit={{ opacity: 0, y: -70, scale: 0.9 }}
              className="pointer-events-none fixed top-24 left-1/2 -translate-x-1/2 z-[130] flex items-center gap-2 rounded-full bg-[#1A1A1A] text-[#FFFF32] px-5 py-2.5 shadow-2xl border border-[#FFFF32]/40 font-black text-base"
            >
              <img src={MOUNIR_COIN_SRC} alt="" className="h-6 w-6 object-contain" />
              <span>+{coinBurst} {isAr ? "منير" : "Mounir"}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sticky Top App Header */}
        <header className="sticky top-0 z-40 px-5 pt-4 pb-3 bg-[#F6EDDD]/85 backdrop-blur-xl border-b border-black/5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#9966FF]">
                {isAr ? "ذا جود نيوز" : "THE GOOD NEWS"}
              </p>
              <h1 className="text-lg font-black leading-tight">
                {tab === "home"
                  ? isAr
                    ? "صباح الخير! ☀️"
                    : "Hey, Sunshine! ☀️"
                  : tab === "stories"
                  ? isAr
                    ? "أخبار حلوة"
                    : "Good Stories"
                  : tab === "rewards"
                  ? isAr
                    ? "مكافآت منير"
                    : "Mounir Rewards"
                  : isAr
                  ? "الإعدادات"
                  : "Settings"}
              </h1>
            </div>

            <div className="flex items-center gap-2">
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
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/85 border border-black/10 text-[#1A1A1A] shadow-sm active:scale-95 transition"
              >
                <User className="w-4 h-4" />
              </button>

              {/* Streak Pill */}
              <div className="inline-flex items-center gap-1 rounded-full bg-white/80 border border-black/10 px-2.5 py-1.5 text-xs font-extrabold text-orange-600 shadow-sm">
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
                  className="h-5 w-5 object-contain"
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
                <div className="relative rounded-[2rem] bg-[#1A1A1A] text-[#F6EDDD] p-5 shadow-xl overflow-hidden">
                  <div className="pointer-events-none absolute -top-10 -right-10 h-36 w-36 rounded-full bg-[#FF9ACC]/35 blur-2xl" />
                  <div className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-[#FFFF32]/25 blur-2xl" />

                  <div className="relative z-10 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFF32] text-[#1A1A1A] px-3 py-1 text-[11px] font-black">
                        <img
                          src={MOUNIR_COIN_SRC}
                          alt="Mounir"
                          className="h-4 w-4 object-contain"
                        />
                        {isAr ? `اقرأ واربح +${featuredStory.coins} منير` : `Read & earn +${featuredStory.coins} Mounir`}
                      </span>
                      {state.claimedStoryIds.includes(featuredStory.id) && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 text-emerald-300 px-2.5 py-1 text-[10px] font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          {isAr ? "تمت القراءة" : "Claimed"}
                        </span>
                      )}
                    </div>

                    <h2 className="text-xl font-black leading-snug">
                      {isAr ? featuredStory.title.ar : featuredStory.title.en}
                    </h2>
                    <p className="text-xs text-[#F6EDDD]/80 leading-relaxed">
                      {isAr ? featuredStory.summary.ar : featuredStory.summary.en}
                    </p>

                    <button
                      type="button"
                      onClick={() => setActiveStory(featuredStory)}
                      className="mt-1 inline-flex items-center gap-2 rounded-2xl bg-[#FF9ACC] hover:bg-[#ff85c0] text-[#1A1A1A] px-4 py-2.5 text-xs font-black shadow-md active:scale-95 transition"
                    >
                      <span>
                        {state.claimedStoryIds.includes(featuredStory.id)
                          ? isAr
                            ? "أعد قراءة القصة"
                            : "Read Again"
                          : isAr
                          ? "اقرأ القصة الآن"
                          : "Read This Good News"}
                      </span>
                      <ChevronRight className={`w-4 h-4 ${isAr ? "rotate-180" : ""}`} />
                    </button>
                  </div>
                </div>

                {/* Level Progress Card */}
                <div className="rounded-[1.75rem] bg-white/80 backdrop-blur-sm border border-black/5 p-4 shadow-sm space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-2xl bg-[#FFFF32]/50 border border-black/10 flex items-center justify-center">
                        <img
                          src={MOUNIR_COIN_SRC}
                          alt="Mounir"
                          className="h-9 w-9 object-contain"
                        />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                          {isAr ? `المستوى ${levelInfo.level}` : `Level ${levelInfo.level}`}
                        </p>
                        <p className="text-sm font-black">{levelInfo.name}</p>
                      </div>
                    </div>
                    <span className="text-xs font-extrabold text-[#9966FF]">
                      {state.totalEarned} / {levelInfo.next}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-black/10 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${levelInfo.progress}%` }}
                      transition={{ duration: 0.6 }}
                      className="h-full rounded-full bg-gradient-to-r from-[#FF9ACC] via-[#9966FF] to-[#FFFF32]"
                    />
                  </div>
                </div>

                {/* Daily Quests */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black flex items-center gap-1.5">
                      <Sun className="w-4 h-4 text-[#9966FF]" />
                      <span>{isAr ? "مهام اليوم السريعة" : "Daily Mounir Quests"}</span>
                    </h3>
                    <span className="text-[11px] font-bold text-neutral-500">
                      {state.claimedQuestIds.length}/{DAILY_QUESTS.length}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {DAILY_QUESTS.map((quest) => {
                      const claimed = state.claimedQuestIds.includes(quest.id);
                      const Icon =
                        quest.icon === "heart" ? Heart : Sun;
                      return (
                        <div
                          key={quest.id}
                          className="flex items-center justify-between gap-3 rounded-2xl bg-white/85 border border-black/5 p-3.5 shadow-sm"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`h-10 w-10 shrink-0 rounded-xl flex items-center justify-center ${
                                claimed
                                  ? "bg-emerald-100 text-emerald-700"
                                  : quest.icon === "heart"
                                  ? "bg-[#FF9ACC]/45 text-[#1A1A1A]"
                                  : quest.icon === "sun"
                                  ? "bg-[#FFFF32]/65 text-[#1A1A1A]"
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
                                {isAr ? quest.description.ar : quest.description.en}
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
                              <span>{isAr ? "تم" : "Done"}</span>
                            ) : (
                              <>
                                <span>+{quest.coins}</span>
                                <img
                                  src={MOUNIR_COIN_SRC}
                                  alt=""
                                  className="h-3.5 w-3.5 object-contain"
                                />
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Quick Notification Prompt Banner if not subscribed */}
                {!notifLoading && !isSubscribed && (
                  <button
                    type="button"
                    onClick={() => setShowOnboarding(true)}
                    className="w-full flex items-center justify-between gap-3 rounded-2xl bg-[#9966FF]/15 border border-[#9966FF]/30 p-4 text-start active:scale-[0.98] transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-[#9966FF] text-white flex items-center justify-center shrink-0">
                        <Bell className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-black text-[#1A1A1A]">
                          {isAr ? "فعّل الإشعارات" : "Turn on Good News alerts"}
                        </p>
                        <p className="text-[11px] text-neutral-700">
                          {isAr
                            ? "لا تفوّت عملات منير اليومية!"
                            : "Get notified when +10 Mounir stories drop"}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className={`w-4 h-4 text-[#6D28D9] shrink-0 ${isAr ? "rotate-180" : ""}`} />
                  </button>
                )}

                {/* Link to Explore Good Space */}
                <Link
                  href={`/${locale}/the-good-space`}
                  className="flex items-center justify-between rounded-2xl bg-[#FF9ACC]/30 border border-[#FF9ACC]/60 p-4 hover:bg-[#FF9ACC]/45 transition"
                >
                  <div>
                    <p className="text-xs font-black">
                      {isAr ? "استكشف ورش The Good Space" : "Explore The Good Space"}
                    </p>
                    <p className="text-[11px] text-neutral-700">
                      {isAr
                        ? "احجز ورشتك الإبداعية القادمة"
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
                    { id: "all", label: isAr ? "الكل" : "All" },
                    { id: "science", label: isAr ? "ابتكار" : "Innovation" },
                    { id: "community", label: isAr ? "مجتمع" : "Community" },
                    { id: "nature", label: isAr ? "طبيعة" : "Nature" },
                    { id: "kindness", label: isAr ? "لطف" : "Kindness" },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                        categoryFilter === cat.id
                          ? "bg-[#1A1A1A] text-[#FFFF32]"
                          : "bg-white/80 text-neutral-700 border border-black/10"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* Story Cards */}
                <div className="space-y-3.5">
                  {filteredStories.map((story) => {
                    const claimed = state.claimedStoryIds.includes(story.id);
                    return (
                      <motion.button
                        key={story.id}
                        whileTap={{ scale: 0.98 }}
                        type="button"
                        onClick={() => setActiveStory(story)}
                        className="w-full text-start rounded-[1.75rem] bg-white/90 border border-black/5 p-4 shadow-sm hover:shadow-md transition space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold text-[#1A1A1A]"
                            style={{ backgroundColor: `${story.accentColor}55` }}
                          >
                            <span>{story.emoji}</span>
                            <span>
                              {isAr ? story.categoryLabel.ar : story.categoryLabel.en}
                            </span>
                          </span>

                          {claimed ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-1 text-[10px] font-bold">
                              <CheckCircle2 className="w-3 h-3" />
                              {isAr ? "تم الاستلام" : "Earned"}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#1A1A1A] text-[#FFFF32] px-2.5 py-1 text-[10px] font-black">
                              <img
                                src={MOUNIR_COIN_SRC}
                                alt=""
                                className="h-3.5 w-3.5 object-contain"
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
                      </motion.button>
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
                <div className="rounded-[2rem] bg-gradient-to-br from-[#FF9ACC] via-[#F6EDDD] to-[#FFFF32] border-2 border-black/10 p-6 shadow-md text-center space-y-2">
                  <motion.img
                    animate={{ rotate: [0, 6, -6, 0] }}
                    transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
                    src={MOUNIR_COIN_SRC}
                    alt="Mounir Coin"
                    className="h-16 w-16 mx-auto object-contain drop-shadow-md"
                  />
                  <p className="text-xs font-bold uppercase tracking-widest text-neutral-700">
                    {isAr ? "رصيدك من عملات منير" : "Your Mounir Balance"}
                  </p>
                  <p className="text-4xl font-black text-[#1A1A1A]">
                    {state.balance}
                  </p>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-[11px] font-bold text-[#6D28D9]">
                    <Award className="w-3.5 h-3.5" />
                    <span>{levelInfo.name}</span>
                  </div>
                </div>

                {/* Rewards Grid */}
                <div className="grid grid-cols-1 gap-3">
                  {MOUNIR_REWARDS.map((reward) => {
                    const redeemed = state.redeemedRewardIds.includes(reward.id);
                    const canAfford = state.balance >= reward.cost;
                    return (
                      <div
                        key={reward.id}
                        className="flex items-center justify-between gap-3 rounded-[1.5rem] bg-white/90 border border-black/5 p-4 shadow-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="h-12 w-12 shrink-0 rounded-2xl flex items-center justify-center text-2xl border border-black/5"
                            style={{ backgroundColor: `${reward.accentColor}45` }}
                          >
                            {reward.emoji}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-black leading-snug">
                              {isAr ? reward.title.ar : reward.title.en}
                            </p>
                            <p className="text-[11px] text-neutral-600 line-clamp-1 mt-0.5">
                              {isAr ? reward.description.ar : reward.description.en}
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
                            <span>{isAr ? "تم" : "Owned"}</span>
                          ) : (
                            <>
                              <img
                                src={MOUNIR_COIN_SRC}
                                alt=""
                                className="h-3.5 w-3.5 object-contain"
                              />
                              <span>{reward.cost}</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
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
                <div className="rounded-[1.75rem] bg-white/90 border border-black/5 p-5 shadow-sm space-y-3.5">
                  {authStatus === "authenticated" && session?.user ? (
                    <>
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-11 rounded-full bg-[#FFFF32]/70 border border-black/10 flex items-center justify-center shrink-0">
                          <User className="w-5 h-5 text-[#1A1A1A]" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-black truncate">
                            {session.user.firstName || session.user.name || "Member"}
                          </p>
                          <p className="text-[11px] text-neutral-500 truncate">
                            {session.user.email}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Link
                          href={`/${locale}/account`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1A1A1A] text-[#FFFF32] py-2.5 text-xs font-bold hover:bg-neutral-800 transition"
                        >
                          <User className="w-3.5 h-3.5" />
                          <span>{isAr ? "حسابي" : "My Account"}</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => signOut({ callbackUrl: `/${locale}/app` })}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-black/15 bg-white py-2.5 text-xs font-bold text-red-600 hover:bg-red-50 transition"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>{isAr ? "خروج" : "Sign Out"}</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-11 rounded-2xl bg-[#FF9ACC]/45 flex items-center justify-center shrink-0">
                          <User className="w-5 h-5 text-[#1A1A1A]" />
                        </div>
                        <div>
                          <h3 className="text-sm font-black">
                            {isAr ? "حسابك في ذا جود نيوز" : "Your Good News Account"}
                          </h3>
                          <p className="text-[11px] text-neutral-600">
                            {isAr
                              ? "سجّل دخولك لحفظ اشتراكك وتفضيلاتك"
                              : "Sign in to link your device & saved preferences"}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Link
                          href={`/${locale}/auth/login`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1A1A1A] text-[#FFFF32] py-2.5 text-xs font-black hover:bg-neutral-800 transition"
                        >
                          <LogIn className="w-3.5 h-3.5" />
                          <span>{isAr ? "تسجيل الدخول" : "Log In"}</span>
                        </Link>
                        <Link
                          href={`/${locale}/auth/signup`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF9ACC] text-[#1A1A1A] py-2.5 text-xs font-black hover:bg-[#ff85c0] transition"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>{isAr ? "حساب جديد" : "Sign Up"}</span>
                        </Link>
                      </div>
                    </>
                  )}
                </div>

                {/* Master Push Notifications Toggle Card */}
                <div className="rounded-[1.75rem] bg-white/90 border border-black/5 p-5 shadow-sm space-y-4">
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
                          {isAr ? "الإشعارات الفورية" : "Push Notifications"}
                        </h3>
                        <p className="text-[11px] text-neutral-600 mt-0.5">
                          {isSubscribed
                            ? isAr
                              ? "مفعّلة على هذا الجهاز"
                              : "Enabled on this device"
                            : isAr
                            ? "غير مفعّلة حالياً"
                            : "Currently turned off"}
                        </p>
                      </div>
                    </div>

                    {/* Accessible Pill Toggle Switch */}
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
                        ? "تم حظر الإشعارات من إعدادات المتصفح. يرجى السماح بها ثم إعادة المحاولة."
                        : "Notifications are blocked in your browser/device settings. Please allow them and reload."}
                    </p>
                  )}

                  {isSubscribed && (
                    <button
                      type="button"
                      disabled={testingPush}
                      onClick={handleSendTestPush}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1A1A1A] text-[#FFFF32] py-2.5 text-xs font-black hover:bg-neutral-800 disabled:opacity-60 transition"
                    >
                      {testingPush ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      <span>
                        {isAr ? "إرسال إشعار تجريبي" : "Send Test Notification"}
                      </span>
                    </button>
                  )}
                </div>

                {/* Notification Topic Preferences */}
                <div className="rounded-[1.75rem] bg-white/90 border border-black/5 p-5 shadow-sm space-y-3.5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-neutral-500">
                    {isAr ? "تفضيلات الإشعارات" : "Notification Preferences"}
                  </h3>
                  {(
                    [
                      {
                        key: "dailyGoodNews",
                        label: isAr ? "أخبار اليوم الإيجابية" : "Daily Good News",
                        desc: isAr
                          ? "قصة يومية مع +10 منير"
                          : "One uplifting story with +10 Mounir",
                      },
                      {
                        key: "workshops",
                        label: isAr ? "ورش Good Space" : "Good Space Workshops",
                        desc: isAr
                          ? "مواعيد الورش والأماكن الجديدة"
                          : "New workshop drops & seat alerts",
                      },
                      {
                        key: "streakReminders",
                        label: isAr ? "تذكير السلسلة اليومية" : "Streak Reminders",
                        desc: isAr
                          ? "تذكير لطيف للحفاظ على سلسلتك"
                          : "Gentle nudge to keep your streak going",
                      },
                    ] as const
                  ).map((item) => {
                    const checked = state.notifPrefs[item.key];
                    return (
                      <div
                        key={item.key}
                        className="flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-xs font-bold">{item.label}</p>
                          <p className="text-[11px] text-neutral-500">{item.desc}</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={checked}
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
                            checked ? "bg-[#FF9ACC]" : "bg-black/15"
                          }`}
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

                {/* Language & Utility */}
                <div className="rounded-[1.75rem] bg-white/90 border border-black/5 p-3 shadow-sm space-y-1">
                  <Link
                    href={`/${otherLocale}/app`}
                    className="flex items-center justify-between rounded-2xl px-3.5 py-3 hover:bg-black/5 transition"
                  >
                    <div className="flex items-center gap-3">
                      <Globe className="w-4 h-4 text-[#9966FF]" />
                      <span className="text-xs font-bold">
                        {isAr ? "Switch to English" : "التبديل إلى العربية"}
                      </span>
                    </div>
                    <ChevronRight className={`w-4 h-4 text-neutral-400 ${isAr ? "rotate-180" : ""}`} />
                  </Link>

                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="w-full flex items-center justify-between rounded-2xl px-3.5 py-3 hover:bg-black/5 transition text-start"
                  >
                    <div className="flex items-center gap-3">
                      <RotateCcw className="w-4 h-4 text-neutral-600" />
                      <span className="text-xs font-bold">
                        {isAr ? "إعادة تعيين البيانات التجريبية" : "Reset Demo Mounir Data"}
                      </span>
                    </div>
                  </button>
                </div>

                <Link
                  href={`/${locale}`}
                  className="block text-center text-xs font-bold text-[#9966FF] hover:underline py-2"
                >
                  {isAr ? "العودة للموقع الكامل" : "Open Full Website"}
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Bottom Floating Pill Navigation Bar */}
        <nav
          aria-label="App navigation"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-[24rem]"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        >
          <div className="flex items-center justify-around rounded-full bg-[#1A1A1A]/95 backdrop-blur-xl px-2 py-2 shadow-2xl border border-white/10">
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 rounded-full px-4 py-2 transition-all active:scale-95 ${
                    active ? "text-[#1A1A1A]" : "text-[#F6EDDD]/70 hover:text-[#F6EDDD]"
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

        {/* Interactive Story Reader & Coin Claim Sheet */}
        <StoryReaderSheet
          story={activeStory}
          isAr={isAr}
          isClaimed={
            activeStory ? state.claimedStoryIds.includes(activeStory.id) : false
          }
          onClose={() => setActiveStory(null)}
          onClaim={handleClaimStory}
        />
      </div>
    </div>
  );
}
