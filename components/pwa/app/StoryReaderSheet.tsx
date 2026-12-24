"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Clock, CheckCircle2, Share2 } from "lucide-react";
import { GoodNewsStory, MOUNIR_COIN_SRC } from "@/lib/pwa/mounir-data";

interface StoryReaderSheetProps {
  story: GoodNewsStory | null;
  isAr: boolean;
  isClaimed: boolean;
  isShared: boolean;
  onClose: () => void;
  onClaim: (story: GoodNewsStory) => void;
  onShare: (story: GoodNewsStory) => void;
}

export function StoryReaderSheet({
  story,
  isAr,
  isClaimed,
  isShared,
  onClose,
  onClaim,
  onShare,
}: StoryReaderSheetProps) {
  return (
    <AnimatePresence>
      {story && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[110] flex items-end justify-center bg-black/55 backdrop-blur-sm"
        >
          <motion.div
            dir={isAr ? "rtl" : "ltr"}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 280, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md max-h-[88vh] flex flex-col rounded-t-[2.25rem] bg-[#F6EDDD] text-[#1A1A1A] shadow-2xl overflow-hidden border-t-2 border-black/10"
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="h-1.5 w-12 rounded-full bg-black/15" />
            </div>

            {/* Close button */}
            <button
              type="button"
              onClick={onClose}
              aria-label={isAr ? "إغلاق" : "Close"}
              className="absolute top-4 end-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/85 hover:bg-white shadow-sm text-neutral-700 transition active:scale-95"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Scrollable Story Body */}
            <div className="flex-1 overflow-y-auto px-6 pt-2 pb-6 space-y-5">
              <div
                className="rounded-[1.75rem] p-5 border border-black/10 relative overflow-hidden"
                style={{ backgroundColor: `${story.accentColor}45` }}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-black text-[#1A1A1A] shadow-sm">
                    <span>{story.emoji}</span>
                    <span>
                      {isAr ? story.categoryLabel.ar : story.categoryLabel.en}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-neutral-700 bg-white/75 px-2.5 py-1 rounded-full">
                    <Clock className="w-3 h-3" />
                    {story.readTimeMin} {isAr ? "د" : "min"}
                  </span>
                </div>

                <h2 className="text-xl font-black leading-snug tracking-tight">
                  {isAr ? story.title.ar : story.title.en}
                </h2>
                <p className="mt-2 text-xs font-semibold text-neutral-700">
                  {isAr ? story.publishedLabel.ar : story.publishedLabel.en}
                </p>
              </div>

              <div className="space-y-4 text-[15px] leading-relaxed text-neutral-800">
                <p className="font-extrabold text-[#1A1A1A]">
                  {isAr ? story.summary.ar : story.summary.en}
                </p>
                {story.body.map((para, idx) => (
                  <p key={idx}>{isAr ? para.ar : para.en}</p>
                ))}
              </div>
            </div>

            {/* Bottom Actions Bar: Claim + Share for Points */}
            <div className="border-t border-black/10 bg-white/90 backdrop-blur-md px-5 pt-4 pb-6 space-y-2.5">
              {/* Share Story for Mounir Points */}
              <button
                type="button"
                onClick={() => onShare(story)}
                className={`w-full flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-black transition active:scale-[0.98] ${
                  isShared
                    ? "bg-[#9966FF]/15 text-[#6D28D9] border border-[#9966FF]/30"
                    : "bg-[#FF9ACC] hover:bg-[#ff85c0] text-[#1A1A1A] shadow-sm"
                }`}
              >
                <Share2 className="w-4 h-4" />
                <span>
                  {isShared
                    ? isAr
                      ? "شير تاني مع صحابك 💌 (استلمت النقاط)"
                      : "Share again with friends 💌 (Bonus claimed)"
                    : isAr
                    ? `شير القصة وخد +${story.shareCoins} منير`
                    : `Share story & grab +${story.shareCoins} Mounir`}
                </span>
                {!isShared && (
                  <img
                    src={MOUNIR_COIN_SRC}
                    alt="Mounir"
                    className="h-5 w-5 object-contain"
                  />
                )}
              </button>

              {/* Claim Reading Points */}
              {isClaimed ? (
                <div className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-100 border border-emerald-200 px-5 py-3.5 text-sm font-black text-emerald-800">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>
                    {isAr
                      ? `تمام! خدت +${story.coins} منير على القصة دي`
                      : `Nice! You already got +${story.coins} Mounir`}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onClaim(story)}
                  className="w-full flex items-center justify-center gap-2.5 rounded-2xl bg-[#1A1A1A] text-[#FFFF32] hover:bg-neutral-800 active:scale-[0.98] transition px-5 py-3.5 text-sm font-black shadow-xl"
                >
                  <span>
                    {isAr
                      ? `خلّصت! هات +${story.coins} منير`
                      : `Done reading! Grab +${story.coins} Mounir`}
                  </span>
                  <img
                    src={MOUNIR_COIN_SRC}
                    alt="Mounir"
                    className="h-6 w-6 object-contain"
                  />
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
