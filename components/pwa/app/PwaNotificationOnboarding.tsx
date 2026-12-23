"use client";

import React from "react";
import { motion } from "framer-motion";
import { Bell, Sparkles, Loader2, X } from "lucide-react";
import { MOUNIR_COIN_SRC } from "@/lib/pwa/mounir-data";

interface PwaNotificationOnboardingProps {
  open: boolean;
  isAr: boolean;
  busy: boolean;
  errorMsg: string | null;
  needsIOSInstall: boolean;
  onAllow: () => void;
  onSkip: () => void;
}

export function PwaNotificationOnboarding({
  open,
  isAr,
  busy,
  errorMsg,
  needsIOSInstall,
  onAllow,
  onSkip,
}: PwaNotificationOnboardingProps) {
  if (!open) return null;

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? "تفعيل الإشعارات" : "Enable Notifications"}
    >
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 40, scale: 0.94 }}
        transition={{ type: "spring", stiffness: 280, damping: 24 }}
        className="relative w-full max-w-sm rounded-[2rem] bg-[#F6EDDD] border-2 border-black/10 p-6 shadow-2xl overflow-hidden text-[#1A1A1A]"
      >
        {/* Decorative brand glows */}
        <div className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-[#FF9ACC]/45 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-10 -left-10 h-28 w-28 rounded-full bg-[#FFFF32]/50 blur-2xl" />

        <button
          type="button"
          onClick={onSkip}
          aria-label={isAr ? "إغلاق" : "Close"}
          className="absolute top-4 end-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/70 hover:bg-white text-neutral-700 transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative z-10 flex flex-col items-center text-center">
          {/* Animated Mounir Sun Coin */}
          <motion.div
            animate={{ rotate: [0, 8, -8, 0], scale: [1, 1.05, 1] }}
            transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
            className="mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-white/80 border-2 border-[#FFFF32] shadow-lg"
          >
            <img
              src={MOUNIR_COIN_SRC}
              alt="Mounir"
              className="h-20 w-20 object-contain drop-shadow-md"
            />
          </motion.div>

          <div className="inline-flex items-center gap-1 rounded-full bg-[#9966FF]/15 px-3 py-1 text-[11px] font-bold text-[#6D28D9] mb-2">
            <Sparkles className="w-3 h-3" />
            <span>{isAr ? "أهلاً بك في التطبيق" : "Welcome to the App"}</span>
          </div>

          <h2 className="text-xl font-black tracking-tight leading-snug">
            {isAr
              ? "لا تفوّت جرعة الفرح وعملات منير!"
              : "Never miss good news & Mounir drops!"}
          </h2>

          <p className="mt-2 text-xs leading-relaxed text-neutral-700">
            {isAr
              ? "فعّل جميع الإشعارات لتصلك القصص الإيجابية اليومية، تذكيرات السلسلة، ومكافآت منير الإضافية مباشرة على هاتفك."
              : "Turn on notifications to get daily uplifting stories, streak reminders, workshop openings, and bonus Mounir coin drops right on your phone."}
          </p>

          <div className="mt-4 w-full space-y-2 text-start text-[11px] font-semibold text-neutral-800">
            <div className="flex items-center gap-2.5 rounded-xl bg-white/75 px-3 py-2 border border-black/5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFFF32] text-xs">
                ☀️
              </span>
              <span>
                {isAr
                  ? "قصة إيجابية يومية + ١٠ منير"
                  : "Daily good news story +10 Mounir"}
              </span>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl bg-white/75 px-3 py-2 border border-black/5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FF9ACC]/60 text-xs">
                🎟️
              </span>
              <span>
                {isAr
                  ? "تنبيهات ورش Good Space الجديدة"
                  : "Early alerts for new Good Space workshops"}
              </span>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl bg-white/75 px-3 py-2 border border-black/5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#9966FF]/25 text-xs">
                🔥
              </span>
              <span>
                {isAr
                  ? "تذكيرات لطيفة للحفاظ على سلسلتك"
                  : "Friendly nudges to keep your streak alive"}
              </span>
            </div>
          </div>

          {needsIOSInstall && (
            <p className="mt-3 rounded-xl bg-amber-100/90 border border-amber-300 px-3 py-2 text-[11px] text-amber-900">
              {isAr
                ? "على iPhone: افتح التطبيق من الشاشة الرئيسية (Add to Home Screen) لتفعيل الإشعارات."
                : "On iPhone: tap Share → Add to Home Screen, then open the app from your Home Screen to enable push alerts."}
            </p>
          )}

          {errorMsg && (
            <p className="mt-3 w-full rounded-xl bg-red-100 px-3 py-2 text-[11px] font-medium text-red-700">
              {errorMsg}
            </p>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={onAllow}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1A1A1A] text-[#FFFF32] hover:bg-neutral-800 disabled:opacity-60 transition px-5 py-3.5 text-sm font-black shadow-lg active:scale-[0.98]"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Bell className="w-4 h-4" />
            )}
            <span>
              {busy
                ? isAr
                  ? "جارٍ التفعيل..."
                  : "Enabling..."
                : isAr
                ? "السماح بجميع الإشعارات"
                : "Allow All Notifications"}
            </span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={onSkip}
            className="mt-2.5 text-xs font-semibold text-neutral-600 hover:text-black transition py-1"
          >
            {isAr ? "ربما لاحقاً" : "Maybe Later"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
