import { Metadata } from "next";
import { PwaAppShell } from "@/components/pwa/app/PwaAppShell";

export const metadata: Metadata = {
  title: "THE GOOD NEWS APP",
  description: "Read uplifting stories, earn Mounir coins, and unlock community rewards.",
};

export default function PwaAppPage() {
  return <PwaAppShell />;
}
