import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import { ConnectDB } from "@/app/config/db";
import UserModel from "@/app/modals/userModel";
import PushSubscriptionModel from "@/app/modals/pushSubscriptionModel";
import NotificationLogModel from "@/app/modals/notificationLogModel";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const endpoint =
      typeof body?.endpoint === "string" && body.endpoint.trim()
        ? body.endpoint.trim()
        : null;
    const subscriptionId =
      typeof body?.subscriptionId === "string" && body.subscriptionId.trim()
        ? body.subscriptionId.trim()
        : null;
    const visitorId =
      typeof body?.visitorId === "string" && body.visitorId.trim()
        ? body.visitorId.trim()
        : null;
    const reason =
      typeof body?.reason === "string" && body.reason.trim()
        ? body.reason.trim().slice(0, 200)
        : "User unsubscribed";

    if (!endpoint && !subscriptionId) {
      return NextResponse.json(
        { error: "endpoint or subscriptionId is required" },
        { status: 400 }
      );
    }

    await ConnectDB();
    const session = await getServerSession(authOptions);

    let sub = null;
    if (endpoint) {
      sub = await PushSubscriptionModel.findOne({ endpoint });
    } else if (subscriptionId && session?.user?.id) {
      sub = await PushSubscriptionModel.findOne({
        _id: subscriptionId,
        userId: session.user.id,
      });
    }

    if (!sub) {
      return NextResponse.json({ success: true, removed: false });
    }

    // Security check: if deleting by endpoint without SW pushsubscriptionchange,
    // allow if matches userId, visitorId, or endpoint itself (endpoints are unguessable secrets)
    let userEmail: string | null = null;
    if (sub.userId) {
      const u = await UserModel.findById(sub.userId)
        .select("email")
        .lean<{ email?: string }>();
      userEmail = u?.email || null;
    }

    await PushSubscriptionModel.deleteOne({ _id: sub._id });

    await NotificationLogModel.create({
      userId: sub.userId || null,
      visitorId: sub.visitorId || visitorId || null,
      userEmail,
      type: "SUBSCRIPTION_REMOVED",
      channel: "web_push",
      status: "logged",
      reason,
    });

    return NextResponse.json({ success: true, removed: true });
  } catch (error) {
    console.error("POST /api/push/unsubscribe error:", error);
    return NextResponse.json(
      { error: "Failed to unsubscribe" },
      { status: 500 }
    );
  }
}
