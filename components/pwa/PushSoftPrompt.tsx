"use client";

import React, { useEffect, useState, useRef } from "react";
import { useSession } from "next-auth/react";
import { useLocale } from "next-intl";
import { usePathname } from "next/navigation";
import { Bell, X, Sparkles, Loader2 } from "lucide-react";
import {
  clearStoredEndpoint,
  detectPushEnvironment,
  getActiveBrowserSubscription,
  getOrCreateVisitorId,
  getStoredEndpoint,
  isPromptSnoozed,
  resetVisitorId,
  snoozePrompt,
  subscribeCurrentDevice,
} from "@/lib/push-client";

export function PushSoftPrompt() {
  const { data: session, status } = useSession();
  const locale = useLocale();
  const pathname = usePathname() || "";
  const isAr = locale === "ar";
  const isPwaAppRoute = /^\/(en|ar)\/app(\/|$)/.test(pathname);

  const [visible, setVisible] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const syncedUserRef = useRef<string | null>(null);

  // 1. Stale subscription cleanup on revisit + check whether to show soft-prompt
  useEffect(() => {
    let cancelled = false;
    let showTimer: ReturnType<typeof setTimeout> | null = null;

    const init = async () => {
      if (typeof window === "undefined") return;
      const env = detectPushEnvironment();
      // Only prompt for notifications inside the installed PWA (never on desktop/browser tabs)
      if (!env.isStandalone) return;
      const storedEndpoint = getStoredEndpoint();
      const visitorId = getOrCreateVisitorId();

      // Detect revoked permission or missing browser subscription on revisit
      if (storedEndpoint) {
        const perm =
          "Notification" in window ? Notification.permission : "denied";
        const activeSub = await getActiveBrowserSubscription();

        if (
          perm === "denied" ||
          !activeSub ||
          activeSub.endpoint !== storedEndpoint
        ) {
          await fetch("/api/push/unsubscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              endpoint: storedEndpoint,
              visitorId,
              reason:
                perm === "denied"
                  ? "Permission revoked by user"
                  : "Browser subscription missing on revisit",
            }),
          }).catch(() => {});
          clearStoredEndpoint();
          resetVisitorId();
        }
      }

      if (!env.isPushSupported) return;
      if (Notification.permission === "denied") return;

      // Already subscribed? Don't show prompt
      const currentSub = await getActiveBrowserSubscription();
      if (currentSub) return;

      // Snoozed? Don't show prompt
      if (isPromptSnoozed()) return;

      // Check server config before showing prompt
      try {
        const cfgRes = await fetch("/api/push/config", { cache: "no-store" });
        const cfg = await cfgRes.json();
        if (!cfg?.configured) return;
      } catch {
        return;
      }

      if (!cancelled) {
        // Gentle delay so it doesn't flash immediately on first paint
        showTimer = setTimeout(() => {
          if (!cancelled) setVisible(true);
        }, 4500);
      }
    };

    init();

    return () => {
      cancelled = true;
      if (showTimer) clearTimeout(showTimer);
    };
  }, []);

  // 2. Automatically sync guest subscription to authenticated account upon login/registration
  useEffect(() => {
    if (status !== "authenticated" || !session?.user?.id) return;
    if (syncedUserRef.current === session.user.id) return;
    syncedUserRef.current = session.user.id;

    const sync = async () => {
      try {
        const visitorId = getOrCreateVisitorId();
        const activeSub = await getActiveBrowserSubscription();
        const endpoint = activeSub?.endpoint || getStoredEndpoint();
        if (!visitorId && !endpoint) return;

        await fetch("/api/push/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitorId, endpoint }),
        });
      } catch {
        // Best-effort sync
      }
    };

    sync();
  }, [status, session?.user?.id]);

  const handleDismiss = () => {
    snoozePrompt(7);
    setVisible(false);
  };

  const handleEnable = async () => {
    setErrorMsg(null);
    setSubscribing(true);
    try {
      await subscribeCurrentDevice(locale);
      setVisible(false);
    } catch (err: any) {
      setErrorMsg(
        err?.message ||
          (isAr
            ? "تعذر تفعيل الإشعارات. يرجى المحاولة لاحقاً."
            : "Could not enable notifications. Please try again.")
      );
    } finally {
      setSubscribing(false);
    }
  };

  if (!visible || isPwaAppRoute) return null;

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:end-5 sm:bottom-5 z-50 sm:max-w-sm animate-in fade-in slide-in-from-bottom-4 duration-300"
      role="dialog"
      aria-label={isAr ? "تفعيل الإشعارات" : "Enable Notifications"}
    >
      <div className="relative rounded-2xl bg-[#F6EDDD] border-2 border-black/15 shadow-2xl p-4 text-[#1a1a1a]">
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={isAr ? "إغلاق" : "Dismiss"}
          className="absolute top-3 end-3 p-1 rounded-full text-neutral-600 hover:text-black hover:bg-black/5 transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-3 pe-6">
          <div className="w-11 h-11 rounded-xl bg-[#FF9ACC] border border-black/10 flex items-center justify-center shrink-0 shadow-sm">
            <Bell className="w-5 h-5 text-black" />
          </div>
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-purple-700">
              <Sparkles className="w-3 h-3" />
              <span>{isAr ? "ذا جود نيوز" : "THE GOOD NEWS"}</span>
            </div>
            <h3 className="text-sm font-extrabold leading-snug">
              {isAr
                ? "استقبل أخبارنا الحلوة أولاً بأول!"
                : "Get uplifting stories first!"}
            </h3>
            <p className="text-xs text-neutral-700 leading-relaxed">
              {isAr
                ? "فعّل الإشعارات لتصلك أحدث المقالات الإيجابية والورش والفرص المميزة مباشرة على جهازك."
                : "Enable push notifications for new positive stories, workshops, and exclusive community updates."}
            </p>
          </div>
        </div>

        {errorMsg && (
          <p className="mt-2.5 text-xs text-red-700 bg-red-100/80 rounded-lg px-2.5 py-1.5">
            {errorMsg}
          </p>
        )}

        <div className="mt-3.5 flex items-center gap-2">
          <button
            type="button"
            disabled={subscribing}
            onClick={handleEnable}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-black text-[#FFFF32] hover:bg-neutral-800 disabled:opacity-60 transition px-3.5 py-2.5 text-xs font-bold shadow-sm"
          >
            {subscribing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Bell className="w-3.5 h-3.5" />
            )}
            <span>
              {subscribing
                ? isAr
                  ? "جارٍ التفعيل..."
                  : "Enabling..."
                : isAr
                ? "تفعيل الإشعارات"
                : "Enable Notifications"}
            </span>
          </button>

          <button
            type="button"
            disabled={subscribing}
            onClick={handleDismiss}
            className="rounded-xl border border-black/15 bg-white/70 hover:bg-white transition px-3.5 py-2.5 text-xs font-semibold text-neutral-700"
          >
            {isAr ? "لاحقاً" : "Later"}
          </button>
        </div>
      </div>
    </div>
  );
}
