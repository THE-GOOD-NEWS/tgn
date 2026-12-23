import { NextRequest, NextResponse } from "next/server";
import { expireStaleWorkshopPayments } from "@/lib/workshops/expire-stale-payments";

export const dynamic = "force-dynamic";

/**
 * GET/POST /api/payments/expire
 *
 * Manual or scheduled cleanup endpoint for abandoned Kashier workshop sessions.
 * In production, protects with `Authorization: Bearer <CRON_SECRET>` if `CRON_SECRET` is set.
 */
async function handleExpire(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && process.env.NODE_ENV === "production") {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
  }

  try {
    const result = await expireStaleWorkshopPayments({ force: true });
    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (err: any) {
    console.error("[Kashier Expire Error]:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to expire stale payments" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return handleExpire(request);
}

export async function POST(request: NextRequest) {
  return handleExpire(request);
}
