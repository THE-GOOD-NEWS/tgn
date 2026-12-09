import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import { ConnectDB } from "@/app/config/db";
import PushSubscriptionModel from "@/app/modals/pushSubscriptionModel";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ConnectDB();

    const subscriptions = await PushSubscriptionModel.find({
      userId: session.user.id,
      isActive: true,
    })
      .sort({ updatedAt: -1 })
      .lean();

    return NextResponse.json({
      subscriptions: subscriptions.map((s: any) => ({
        id: s._id.toString(),
        endpoint: s.endpoint,
        visitorId: s.visitorId || null,
        device: s.device,
        language: s.language || "en",
        lastPushSentAt: s.lastPushSentAt || null,
        lastReceivedAt: s.lastReceivedAt || null,
        unacknowledgedPushCount: s.unacknowledgedPushCount || 0,
        createdAt: s.createdAt,
      })),
    });
  } catch (error) {
    console.error("GET /api/push/subscriptions error:", error);
    return NextResponse.json(
      { error: "Failed to load push subscriptions" },
      { status: 500 }
    );
  }
}
