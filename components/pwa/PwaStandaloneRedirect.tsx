"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLocale } from "next-intl";

/**
 * When launched as an installed PWA (standalone mode), automatically route
 * the home page (`/`, `/en`, `/ar`) into the dedicated gamified mobile app
 * layout at `/{locale}/app` so existing installed PWAs also get the new UI.
 */
export function PwaStandaloneRedirect() {
  const pathname = usePathname() || "";
  const router = useRouter();
  const locale = useLocale();

  useEffect(() => {
    if (typeof window === "undefined") return;

    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (navigator as any).standalone === true;

    if (!isStandalone) return;

    const isHomePath =
      pathname === "/" ||
      pathname === "/en" ||
      pathname === "/en/" ||
      pathname === "/ar" ||
      pathname === "/ar/";

    if (isHomePath) {
      router.replace(`/${locale}/app`);
    }
  }, [pathname, router, locale]);

  return null;
}
