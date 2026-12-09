import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import { ConnectDB } from "@/app/config/db";
import PushSubscriptionModel from "@/app/modals/pushSubscriptionModel";
import NotificationLogModel from "@/app/modals/notificationLogModel";
import { isPushConfigured, sendPushToSubscriptions } from "@/lib/web-push";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!isPushConfigured()) {
      return NextResponse.json(
        { error: "Web Push is not configured on the server" },
        { status: 503 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const language = body?.language === "ar" ? "ar" : "en";

    await ConnectDB();

    const subs = await PushSubscriptionModel.find({
      userId: session.user.id,
      isActive: true,
    });

    if (subs.length === 0) {
      return NextResponse.json(
        { error: "No subscribed devices found for your account" },
        { status: 404 }
      );
    }

    const title =
      language === "ar"
        ? "إشعار تجريبي من ذا جود نيوز ✨"
        : "Test Notification from THE GOOD NEWS ✨";
    const messageBody =
      language === "ar"
        ? "ممتاز! جهازك متصل بنجاح وجاهز لاستقبال أخبارنا الحلوة."
        : "Great news! Your device is connected and ready for positive updates.";
    const url = language === "ar" ? "/ar" : "/en";

    const log = await NotificationLogModel.create({
      userId: session.user.id,
      userEmail: session.user.email || null,
      type: "USER_TEST",
      channel: "web_push",
      audience: `self:${session.user.email || session.user.id}`,
      title,
      body: messageBody,
      url,
      status: "sending",
    });

    const result = await sendPushToSubscriptions(subs, {
      title,
      body: messageBody,
      url,
      logId: log._id.toString(),
    });

    log.deliveredCount = result.deliveredCount;
    log.expiredRemovedCount = result.expiredRemovedCount;
    log.failedCount = result.failedCount;
    log.status =
      result.deliveredCount > 0
        ? result.failedCount > 0
          ? "partial"
          : "sent"
        : "failed";
    await log.save();

    return NextResponse.json({
      success: result.deliveredCount > 0,
      logId: log._id.toString(),
      ...result,
    });
  } catch (error: any) {
    console.error("POST /api/push/test error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to send test notification" },
      { status: 500 }
    );
  }
}
