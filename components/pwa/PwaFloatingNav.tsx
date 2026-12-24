"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "next-intl";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { Home, Newspaper, Compass, User, Pencil } from "lucide-react";

/**
 * Persistent floating bottom navigation dock shown ONLY when:
 * 1. The site is running as an installed PWA (standalone mode)
 * 2. The user navigated outside `/{locale}/app` (e.g. exploring The Good Space,
 *    articles, auth, or account pages)
 *
 * Inside `/{locale}/app`, `PwaAppShell` renders its own interactive dock with Share.
 */
export function PwaFloatingNav() {
  const pathname = usePathname() || "";
  const locale = useLocale();
  const isAr = locale === "ar";
  const { status } = useSession();
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (navigator as any).standalone === true;
    setIsStandalone(standalone);
  }, []);

  const isPwaAppHome = /^\/(en|ar)\/app(\/|$)/.test(pathname);
  if (!isStandalone || isPwaAppHome) return null;

  const isGoodNews = /^\/(en|ar)\/the-good-news(\/|$)/.test(pathname);
  const isGoodSpace = /^\/(en|ar)\/the-good-space(\/|$)/.test(pathname);
  const isAccount = /^\/(en|ar)\/(account|auth)(\/|$)/.test(pathname);

  const handleShare = () => {
    window.location.href = `/${locale}/app?share=1`;
  };

  const items = [
    {
      href: `/${locale}/app`,
      label: isAr ? "التطبيق" : "App",
      icon: <Home className="w-4 h-4" />,
      active: false,
    },
    {
      href: `/${locale}/the-good-news`,
      label: isAr ? "الأخبار" : "News",
      icon: <Newspaper className="w-4 h-4" />,
      active: isGoodNews,
    },
    {
      href: `/${locale}/the-good-space`,
      // label: isAr ? "المساحة" : "Space",
      label: "Good Space",
      icon: <Compass className="w-4 h-4" />,
      active: isGoodSpace,
    },
    {
      href:
        status === "authenticated"
          ? `/${locale}/account`
          : `/${locale}/auth/login`,
      label:
        status === "authenticated"
          ? isAr
            ? "حسابي"
            : "Me"
          : isAr
            ? "دخول"
            : "Login",
      icon: <User className="w-4 h-4" />,
      active: isAccount,
    },
  ];

  return (
    <>
      {/* Spacer so page bottom buttons aren't hidden behind the floating dock */}
      <div className="h-24 w-full" aria-hidden="true" />

      <nav
        dir={isAr ? "rtl" : "ltr"}
        aria-label="PWA navigation"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[90] w-[calc(100%-1.5rem)] max-w-[26rem]"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="flex items-center justify-around rounded-full bg-[#1A1A1A]/95 backdrop-blur-xl px-2 py-2 shadow-2xl border border-white/10">
          {items.slice(0, 2).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-full px-3 py-2 transition-all active:scale-95 ${item.active
                  ? "bg-[#FFFF32] text-[#1A1A1A]"
                  : "text-[#F6EDDD]/80 hover:text-[#F6EDDD]"
                }`}
            >
              {item.icon}
              <span className="text-[10px] font-extrabold leading-none">
                {item.label}
              </span>
            </Link>
          ))}

          {/* Center Instagram-style Share/Post Story button — matches dock color */}
          <button
            type="button"
            onClick={handleShare}
            aria-label={isAr ? "شارك قصتك" : "Share your story"}
            className="flex flex-col items-center justify-center gap-0.5 rounded-full text-[#F6EDDD]/80 hover:text-[#F6EDDD] px-3 py-2 transition-all active:scale-95"
          >
            <Pencil className="w-4 h-4 stroke-[2.2]" />
            <span className="text-[10px] font-extrabold leading-none">
              {isAr ? "احكي" : "Share"}
            </span>
          </button>

          {items.slice(2).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-full px-3 py-2 transition-all active:scale-95 ${item.active
                  ? "bg-[#FFFF32] text-[#1A1A1A]"
                  : "text-[#F6EDDD]/80 hover:text-[#F6EDDD]"
                }`}
            >
              {item.icon}
              <span className="text-[10px] font-extrabold leading-none">
                {item.label}
              </span>
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
