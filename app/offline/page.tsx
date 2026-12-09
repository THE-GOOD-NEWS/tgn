"use client";

import React from "react";
import { WifiOff, RefreshCw } from "lucide-react";

export default function OfflinePage() {
  const handleRetry = () => {
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  return (
    <main className="min-h-screen w-full bg-[#F6EDDD] text-[#1a1a1a] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white/90 backdrop-blur-sm border border-black/10 rounded-3xl shadow-xl p-8 text-center space-y-6">
        <div className="flex justify-center">
          <div className="w-24 h-24 rounded-2xl bg-[#F6EDDD] border border-black/10 flex items-center justify-center p-2 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/icon-192x192.png"
              alt="THE GOOD NEWS"
              className="w-full h-full object-contain rounded-xl"
            />
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FF9ACC]/25 text-black text-xs font-semibold">
          <WifiOff className="w-3.5 h-3.5" />
          <span>Offline Mode · وضع عدم الاتصال</span>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight">
            You&apos;re currently offline
          </h1>
          <p className="text-sm text-neutral-600 leading-relaxed">
            It looks like you lost your internet connection. Reconnect to keep
            reading the latest positive stories from <strong>THE GOOD NEWS</strong>.
          </p>
          <p className="text-sm text-neutral-500 leading-relaxed" dir="rtl">
            يبدو أنك غير متصل بالإنترنت حالياً. أعد الاتصال لمتابعة أحدث الأخبار
            الحلوة من <strong>ذا جود نيوز</strong>.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRetry}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-black text-[#FFFF32] hover:bg-neutral-800 active:scale-[0.99] transition px-5 py-3.5 font-semibold text-sm shadow-md"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Retry Connection · إعادة المحاولة</span>
        </button>
      </div>
    </main>
  );
}
