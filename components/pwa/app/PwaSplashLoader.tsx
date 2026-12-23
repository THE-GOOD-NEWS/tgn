"use client";

import React from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";

interface PwaSplashLoaderProps {
  visible?: boolean;
}

export function PwaSplashLoader({ visible = true }: PwaSplashLoaderProps) {
  const locale = useLocale();
  const gifSrc = locale === "ar" ? "wiigGifar.gif" : "wiigGifen.gif";

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#F6EDDD] overflow-hidden"
          aria-label="Loading The Good News"
        >
          <div className="relative w-[82vw] max-w-[360px] h-[55vh] max-h-[420px]">
            {/* Mobile GIF */}
            <Image
              src={`/wiig/mobile/${gifSrc}`}
              alt="The Good News"
              fill
              className="object-contain md:hidden"
              priority
              unoptimized
            />
            {/* Desktop GIF */}
            <Image
              src={`/wiig/desktop/${gifSrc}`}
              alt="The Good News"
              fill
              className="object-contain hidden md:block"
              priority
              unoptimized
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
