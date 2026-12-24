"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import NewsletterPopup from "./NewsletterPopup";
import GoodSpacePopUp from "./GoodSpacePopUp";

const PopupManager = () => {
  const pathname = usePathname() || "";
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (navigator as any).standalone === true;
    setIsStandalone(standalone);
  }, []);

  const isPwaApp = /^\/(en|ar)\/app(\/|$)/.test(pathname);
  const isGoodSpace = pathname.includes("the-good-space");

  // Never show newsletter or promo popups inside the PWA app
  if (isPwaApp) return null;
  if (isGoodSpace) return <GoodSpacePopUp />;
  if (isStandalone) return null;

  return <NewsletterPopup />;
};

export default PopupManager;
