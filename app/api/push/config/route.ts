import { NextResponse } from "next/server";
import { getPublicVapidKey, isPushConfigured } from "@/lib/web-push";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isPushConfigured();
  return NextResponse.json({
    configured,
    vapidPublicKey: configured ? getPublicVapidKey() : null,
  });
}
