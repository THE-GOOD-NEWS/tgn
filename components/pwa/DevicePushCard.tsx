"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useLocale } from "next-intl";
import {
  Bell,
  BellOff,
  CheckCircle2,
  Loader2,
  Send,
  Share,
  Smartphone,
  PlusSquare,
  AlertCircle,
} from "lucide-react";
import {
  detectPushEnvironment,
  getActiveBrowserSubscription,
  subscribeCurrentDevice,
  unsubscribeCurrentDevice,
} from "@/lib/push-client";

interface DevicePushCardProps {
  title?: string;
  description?: string;
  onSubscriptionChanged?: () => void;
}

export function DevicePushCard({
  title,
  description,
  onSubscriptionChanged,
}: DevicePushCardProps) {
  const locale = useLocale();
  const isAr = locale === "ar";

  const [env, setEnv] = useState({
    isIOS: false,
    isStandalone: false,
    isPushSupported: false,
    needsIOSInstall: false,
  });
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [permission, setPermission] = useState<string>("default");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const refreshState = useCallback(async () => {
    const detected = detectPushEnvironment();
    setEnv(detected);
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
    }
    const sub = await getActiveBrowserSubscription();
    setIsSubscribed(Boolean(sub));
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshState();
  }, [refreshState]);

  const handleSubscribe = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await subscribeCurrentDevice(locale);
      await refreshState();
      setFeedback({
        type: "success",
        text: isAr
          ? "تم تفعيل الإشعارات على هذا الجهاز بنجاح!"
          : "This device is now subscribed to push notifications!",
      });
      onSubscriptionChanged?.();
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err?.message || "Failed to subscribe this device.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleUnsubscribe = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await unsubscribeCurrentDevice("User disabled push from device card");
      await refreshState();
      setFeedback({
        type: "success",
        text: isAr
          ? "تم إيقاف الإشعارات على هذا الجهاز."
          : "Push notifications disabled on this device.",
      });
      onSubscriptionChanged?.();
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err?.message || "Failed to unsubscribe.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSendTest = async () => {
    setTesting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/push/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: locale }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Test push failed");
      }
      setFeedback({
        type: "success",
        text: isAr
          ? `تم إرسال إشعار تجريبي إلى ${data.deliveredCount} جهاز!`
          : `Test push sent to ${data.deliveredCount} device(s)!`,
      });
      onSubscriptionChanged?.();
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err?.message || "Failed to send test push.",
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-black/10 bg-[#F6EDDD]/60 p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FF9ACC]/40 border border-black/10 flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5 text-black" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">
              {title || (isAr ? "إشعارات هذا الجهاز" : "This Device Push Notifications")}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {description ||
                (isAr
                  ? "اشترك بهذا الجهاز لاستقبال الإشعارات واختبار وصولها فوراً."
                  : "Subscribe this browser/phone and send yourself an instant test notification.")}
            </p>
          </div>
        </div>

        {!loading && (
          <span
            className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${
              isSubscribed
                ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                : "bg-neutral-200 text-neutral-700"
            }`}
          >
            {isSubscribed ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isAr ? "مفعّل" : "Subscribed"}
              </>
            ) : (
              <>
                <BellOff className="w-3.5 h-3.5" />
                {isAr ? "غير مفعّل" : "Not Subscribed"}
              </>
            )}
          </span>
        )}
      </div>

      {/* iOS Safari Add to Home Screen instructions */}
      {env.needsIOSInstall && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-950 space-y-2">
          <p className="font-bold flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              {isAr
                ? "لمستخدمي iPhone / Safari (iOS 16.4+):"
                : "iPhone / iPad Safari (iOS 16.4+):"}
            </span>
          </p>
          <ol className="list-decimal list-inside space-y-1 text-amber-900">
            <li className="flex items-center gap-1.5 flex-wrap">
              <span>
                {isAr ? "1. اضغط على زر المشاركة" : "1. Tap the Share button"}
              </span>
              <Share className="w-3.5 h-3.5 inline" />
              <span>{isAr ? "في شريط Safari." : "in Safari's toolbar."}</span>
            </li>
            <li className="flex items-center gap-1.5 flex-wrap">
              <span>
                {isAr
                  ? "2. اختر «إضافة إلى الشاشة الرئيسية»"
                  : '2. Tap "Add to Home Screen"'}
              </span>
              <PlusSquare className="w-3.5 h-3.5 inline" />
            </li>
            <li>
              {isAr
                ? "3. افتح تطبيق THE GOOD NEWS من الشاشة الرئيسية ثم اضغط تفعيل الإشعارات."
                : "3. Open the installed THE GOOD NEWS app from your Home Screen, then tap Subscribe."}
            </li>
          </ol>
        </div>
      )}

      {permission === "denied" && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-800">
          {isAr
            ? "تم حظر الإشعارات في إعدادات المتصفح. يرجى السماح بالإشعارات من إعدادات الموقع ثم إعادة المحاولة."
            : "Notifications are blocked in your browser settings. Please allow notifications for this site and reload."}
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        {!isSubscribed ? (
          <button
            type="button"
            disabled={busy || loading || !env.isPushSupported}
            onClick={handleSubscribe}
            className="inline-flex items-center gap-2 rounded-xl bg-black text-[#FFFF32] hover:bg-neutral-800 disabled:opacity-50 transition px-4 py-2.5 text-xs font-bold shadow-sm"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Bell className="w-4 h-4" />
            )}
            <span>
              {isAr ? "تفعيل الإشعارات على هذا الجهاز" : "Subscribe This Device"}
            </span>
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={testing}
              onClick={handleSendTest}
              className="inline-flex items-center gap-2 rounded-xl bg-black text-[#FFFF32] hover:bg-neutral-800 disabled:opacity-50 transition px-4 py-2.5 text-xs font-bold shadow-sm"
            >
              {testing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>{isAr ? "إرسال إشعار تجريبي" : "Send Test Notification"}</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={handleUnsubscribe}
              className="inline-flex items-center gap-2 rounded-xl border border-black/15 bg-white hover:bg-red-50 hover:text-red-700 hover:border-red-200 disabled:opacity-50 transition px-4 py-2.5 text-xs font-semibold"
            >
              {busy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <BellOff className="w-4 h-4" />
              )}
              <span>{isAr ? "إلغاء الاشتراك" : "Unsubscribe Device"}</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
