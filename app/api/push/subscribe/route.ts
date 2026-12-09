import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import { ConnectDB } from "@/app/config/db";
import UserModel from "@/app/modals/userModel";
import PushSubscriptionModel from "@/app/modals/pushSubscriptionModel";
import NotificationLogModel from "@/app/modals/notificationLogModel";
import { parseDeviceInfo } from "@/lib/web-push";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const subscription = body?.subscription;
    const visitorId =
      typeof body?.visitorId === "string" && body.visitorId.trim()
        ? body.visitorId.trim().slice(0, 100)
        : null;
    const language =
      typeof body?.language === "string" && body.language.startsWith("ar")
        ? "ar"
        : "en";

    if (
      !subscription?.endpoint ||
      typeof subscription.endpoint !== "string" ||
      !subscription?.keys?.p256dh ||
      !subscription?.keys?.auth
    ) {
      return NextResponse.json(
        { error: "Invalid push subscription payload" },
        { status: 400 }
      );
    }

    await ConnectDB();

    const session = await getServerSession(authOptions);
    let userId: string | null = null;
    let role = "guest";
    let userEmail: string | null = null;

    if (session?.user?.id) {
      const dbUser = await UserModel.findById(session.user.id)
        .select("_id role email")
        .lean<{ _id: any; role?: string; email?: string }>();
      if (dbUser) {
        userId = dbUser._id.toString();
        role = dbUser.role || "customer";
        userEmail = dbUser.email || null;
      }
    }

    if (!userId && !visitorId) {
      return NextResponse.json(
        { error: "visitorId is required for guest subscriptions" },
        { status: 400 }
      );
    }

    const ua = req.headers.get("user-agent") || "";
    const device = parseDeviceInfo(ua);

    const existing = await PushSubscriptionModel.findOne({
      endpoint: subscription.endpoint,
    });

    if (existing) {
      existing.keys = {
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
      };
      existing.device = device;
      existing.language = language;
      existing.isActive = true;
      if (visitorId) existing.visitorId = visitorId;
      if (userId) {
        existing.userId = userId as any;
        existing.role = role;
      }
      await existing.save();

      return NextResponse.json({
        success: true,
        updated: true,
        id: existing._id.toString(),
      });
    }

    const created = await PushSubscriptionModel.create({
      userId: userId || null,
      visitorId,
      role,
      endpoint: subscription.endpoint,
      keys: {
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
      },
      device,
      language,
      isActive: true,
      unacknowledgedPushCount: 0,
    });

    await NotificationLogModel.create({
      userId: userId || null,
      visitorId,
      userEmail,
      type: "SUBSCRIPTION_CREATED",
      channel: "web_push",
      status: "logged",
      reason: `${device.label} (${role})`,
    });

    return NextResponse.json(
      {
        success: true,
        created: true,
        id: created._id.toString(),
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("POST /api/push/subscribe error:", error);
    return NextResponse.json(
      { error: "Failed to save push subscription" },
      { status: 500 }
    );
  }
}
