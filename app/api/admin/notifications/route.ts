import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { ConnectDB } from "@/app/config/db";
import UserModel from "@/app/modals/userModel";
import PushSubscriptionModel from "@/app/modals/pushSubscriptionModel";
import NotificationLogModel from "@/app/modals/notificationLogModel";
import {
  isPushConfigured,
  requireAdminSession,
  sanitizeRelativeUrl,
  sendPushToSubscriptions,
} from "@/lib/web-push";

export const dynamic = "force-dynamic";

function computeHealthStatus(sub: {
  lastReceivedAt?: Date | null;
  unacknowledgedPushCount?: number;
}): "Verified on Device" | "Subscribed" | "Unresponsive" {
  if ((sub.unacknowledgedPushCount || 0) >= 2) return "Unresponsive";
  if (sub.lastReceivedAt) return "Verified on Device";
  return "Subscribed";
}

export async function GET() {
  try {
    const auth = await requireAdminSession();
    if (!auth.authorized) {
      return NextResponse.json(
        { error: auth.status === 401 ? "Unauthorized" : "Forbidden" },
        { status: auth.status }
      );
    }

    await ConnectDB();

    const [subscriptions, broadcasts, activityLogs] = await Promise.all([
      PushSubscriptionModel.find({ isActive: true })
        .sort({ updatedAt: -1 })
        .lean(),
      NotificationLogModel.find({ type: "ADMIN_BROADCAST" })
        .sort({ createdAt: -1 })
        .limit(30)
        .lean(),
      NotificationLogModel.find({
        type: {
          $in: [
            "SUBSCRIPTION_CREATED",
            "SUBSCRIPTION_SYNCED",
            "SUBSCRIPTION_REMOVED",
            "SUBSCRIPTION_EXPIRED",
            "ADMIN_BROADCAST",
          ],
        },
      })
        .sort({ createdAt: -1 })
        .limit(40)
        .lean(),
    ]);

    // Fetch linked users in one query
    const userIds = Array.from(
      new Set(
        subscriptions
          .map((s: any) => (s.userId ? s.userId.toString() : null))
          .filter(Boolean)
      )
    );

    const users = userIds.length
      ? await UserModel.find({ _id: { $in: userIds } })
          .select("_id firstName lastName username email role")
          .lean()
      : [];

    const userMap = new Map<string, any>();
    for (const u of users as any[]) {
      userMap.set(u._id.toString(), u);
    }

    const uniqueRegisteredUserIds = new Set<string>();
    const uniqueGuestKeys = new Set<string>();
    const roleCounts: Record<string, number> = {};
    let unresponsiveCount = 0;

    const devices = subscriptions.map((sub: any) => {
      const uid = sub.userId ? sub.userId.toString() : null;
      const linkedUser = uid ? userMap.get(uid) || null : null;
      const effectiveRole = linkedUser?.role || sub.role || "guest";
      const health = computeHealthStatus(sub);
      if (health === "Unresponsive") unresponsiveCount++;

      if (uid && linkedUser) {
        uniqueRegisteredUserIds.add(uid);
        roleCounts[effectiveRole] = (roleCounts[effectiveRole] || 0) + 1;
      } else {
        uniqueGuestKeys.add(sub.visitorId || sub._id.toString());
      }

      const fullName = linkedUser
        ? [linkedUser.firstName, linkedUser.lastName]
            .filter(Boolean)
            .join(" ")
            .trim() ||
          linkedUser.username ||
          linkedUser.email
        : null;

      return {
        id: sub._id.toString(),
        endpoint: sub.endpoint,
        visitorId: sub.visitorId || null,
        role: effectiveRole,
        language: sub.language || "en",
        device: sub.device || {
          browser: "Unknown",
          os: "Unknown",
          deviceType: "desktop",
          label: "Unknown Device",
        },
        linkedAccount: linkedUser
          ? {
              id: linkedUser._id.toString(),
              name: fullName,
              email: linkedUser.email || "",
              role: linkedUser.role || "customer",
            }
          : null,
        lastPushSentAt: sub.lastPushSentAt || null,
        lastReceivedAt: sub.lastReceivedAt || null,
        unacknowledgedPushCount: sub.unacknowledgedPushCount || 0,
        healthStatus: health,
        createdAt: sub.createdAt,
      };
    });

    return NextResponse.json({
      configured: isPushConfigured(),
      stats: {
        activeDevices: devices.length,
        totalSubscribers: uniqueRegisteredUserIds.size + uniqueGuestKeys.size,
        registeredUsers: uniqueRegisteredUserIds.size,
        roleCounts,
        guests: uniqueGuestKeys.size,
        unresponsiveCount,
      },
      devices,
      broadcasts: broadcasts.map((b: any) => ({
        id: b._id.toString(),
        title: b.title || "",
        body: b.body || "",
        url: b.url || "/",
        audience: b.audience || "all",
        status: b.status || "sent",
        deliveredCount: b.deliveredCount || 0,
        receivedCount: b.receivedCount || 0,
        clickedCount: b.clickedCount || 0,
        expiredRemovedCount: b.expiredRemovedCount || 0,
        failedCount: b.failedCount || 0,
        createdAt: b.createdAt,
      })),
      logs: activityLogs.map((l: any) => ({
        id: l._id.toString(),
        type: l.type,
        visitorId: l.visitorId || null,
        userEmail: l.userEmail || null,
        audience: l.audience || null,
        title: l.title || null,
        status: l.status || "logged",
        reason: l.reason || null,
        deliveredCount: l.deliveredCount || 0,
        expiredRemovedCount: l.expiredRemovedCount || 0,
        createdAt: l.createdAt,
      })),
    });
  } catch (error) {
    console.error("GET /api/admin/notifications error:", error);
    return NextResponse.json(
      { error: "Failed to load admin notifications dashboard" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdminSession();
    if (!auth.authorized) {
      return NextResponse.json(
        { error: auth.status === 401 ? "Unauthorized" : "Forbidden" },
        { status: auth.status }
      );
    }

    if (!isPushConfigured()) {
      return NextResponse.json(
        { error: "Web Push VAPID keys are not configured on the server" },
        { status: 503 }
      );
    }

    const body = await req.json();
    const audience = typeof body?.audience === "string" ? body.audience : "all";
    const targetEmail =
      typeof body?.targetEmail === "string"
        ? body.targetEmail.trim().toLowerCase()
        : "";
    const titleEn = typeof body?.titleEn === "string" ? body.titleEn.trim() : "";
    const bodyEn = typeof body?.bodyEn === "string" ? body.bodyEn.trim() : "";
    const titleAr = typeof body?.titleAr === "string" ? body.titleAr.trim() : "";
    const bodyAr = typeof body?.bodyAr === "string" ? body.bodyAr.trim() : "";
    const fallbackTitle =
      titleEn || titleAr || (typeof body?.title === "string" ? body.title.trim() : "");
    const fallbackBody =
      bodyEn || bodyAr || (typeof body?.body === "string" ? body.body.trim() : "");
    const url = sanitizeRelativeUrl(body?.url);

    if (!fallbackTitle || !fallbackBody) {
      return NextResponse.json(
        { error: "Title and message body are required" },
        { status: 400 }
      );
    }

    await ConnectDB();

    let query: Record<string, any> = { isActive: true };
    let audienceLabel = audience;

    if (audience === "registered") {
      query.userId = { $ne: null };
      audienceLabel = "Registered Users";
    } else if (audience === "guests") {
      query.$or = [{ userId: null }, { userId: { $exists: false } }];
      audienceLabel = "Guests Only";
    } else if (audience.startsWith("role:")) {
      const targetRole = audience.slice("role:".length).trim();
      query.role = targetRole;
      query.userId = { $ne: null };
      audienceLabel = `Role: ${targetRole}`;
    } else if (audience === "email") {
      if (!targetEmail) {
        return NextResponse.json(
          { error: "Target email is required for Specific Email audience" },
          { status: 400 }
        );
      }
      const targetUser = await UserModel.findOne({
        email: { $regex: `^${targetEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
      })
        .select("_id email")
        .lean<{ _id: any; email: string }>();

      if (!targetUser) {
        return NextResponse.json(
          { error: `No user found with email ${targetEmail}` },
          { status: 404 }
        );
      }
      query.userId = targetUser._id;
      audienceLabel = `Email: ${targetUser.email}`;
    } else {
      audienceLabel = "All Subscribers";
    }

    const targets = await PushSubscriptionModel.find(query);

    if (targets.length === 0) {
      return NextResponse.json(
        { error: "No active subscribed devices match the selected audience" },
        { status: 404 }
      );
    }

    // Create notification_logs entry first so logId is embedded in push payloads
    const log = await NotificationLogModel.create({
      userId: auth.adminUser._id,
      userEmail: auth.adminUser.email || null,
      type: "ADMIN_BROADCAST",
      channel: "web_push",
      audience: audienceLabel,
      title: titleEn && titleAr ? `${titleEn} / ${titleAr}` : fallbackTitle,
      body: bodyEn && bodyAr ? `${bodyEn} / ${bodyAr}` : fallbackBody,
      url,
      status: "sending",
    });

    const logId = log._id.toString();

    let totalDelivered = 0;
    let totalExpired = 0;
    let totalFailed = 0;

    // Split by language when both English and Arabic copy are provided
    if (titleEn && bodyEn && titleAr && bodyAr) {
      const arTargets = targets.filter((t) => t.language === "ar");
      const enTargets = targets.filter((t) => t.language !== "ar");

      if (enTargets.length > 0) {
        const enRes = await sendPushToSubscriptions(
          enTargets,
          { title: titleEn, body: bodyEn, url, logId },
          25
        );
        totalDelivered += enRes.deliveredCount;
        totalExpired += enRes.expiredRemovedCount;
        totalFailed += enRes.failedCount;
      }
      if (arTargets.length > 0) {
        const arRes = await sendPushToSubscriptions(
          arTargets,
          { title: titleAr, body: bodyAr, url, logId },
          25
        );
        totalDelivered += arRes.deliveredCount;
        totalExpired += arRes.expiredRemovedCount;
        totalFailed += arRes.failedCount;
      }
    } else {
      const res = await sendPushToSubscriptions(
        targets,
        { title: fallbackTitle, body: fallbackBody, url, logId },
        25
      );
      totalDelivered = res.deliveredCount;
      totalExpired = res.expiredRemovedCount;
      totalFailed = res.failedCount;
    }

    log.deliveredCount = totalDelivered;
    log.expiredRemovedCount = totalExpired;
    log.failedCount = totalFailed;
    log.status =
      totalDelivered > 0
        ? totalFailed > 0
          ? "partial"
          : "sent"
        : "failed";
    await log.save();

    return NextResponse.json({
      success: true,
      logId,
      targetCount: targets.length,
      deliveredCount: totalDelivered,
      expiredRemovedCount: totalExpired,
      failedCount: totalFailed,
    });
  } catch (error: any) {
    console.error("POST /api/admin/notifications error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to send broadcast notification" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireAdminSession();
    if (!auth.authorized) {
      return NextResponse.json(
        { error: auth.status === 401 ? "Unauthorized" : "Forbidden" },
        { status: auth.status }
      );
    }

    await ConnectDB();

    const { searchParams } = new URL(req.url);
    const body = await req.json().catch(() => ({}));
    const pruneUnresponsive =
      searchParams.get("pruneUnresponsive") === "true" ||
      body?.pruneUnresponsive === true;
    const id = searchParams.get("id") || body?.id;

    if (pruneUnresponsive) {
      const unresponsive = await PushSubscriptionModel.find({
        unacknowledgedPushCount: { $gte: 2 },
      }).lean();

      if (unresponsive.length === 0) {
        return NextResponse.json({ success: true, removedCount: 0 });
      }

      const ids = unresponsive.map((s: any) => s._id);
      await PushSubscriptionModel.deleteMany({ _id: { $in: ids } });

      await NotificationLogModel.create({
        userId: auth.adminUser._id,
        userEmail: auth.adminUser.email || null,
        type: "SUBSCRIPTION_REMOVED",
        channel: "web_push",
        status: "logged",
        reason: `Admin pruned ${unresponsive.length} unresponsive device(s) (2+ unconfirmed pushes)`,
      });

      return NextResponse.json({
        success: true,
        removedCount: unresponsive.length,
      });
    }

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Valid subscription id is required" },
        { status: 400 }
      );
    }

    const sub = await PushSubscriptionModel.findById(id);
    if (!sub) {
      return NextResponse.json(
        { error: "Subscription not found" },
        { status: 404 }
      );
    }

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
      visitorId: sub.visitorId || null,
      userEmail,
      type: "SUBSCRIPTION_REMOVED",
      channel: "web_push",
      status: "logged",
      reason: `Removed by admin (${auth.adminUser.email || "admin"})`,
    });

    return NextResponse.json({ success: true, removedCount: 1 });
  } catch (error) {
    console.error("DELETE /api/admin/notifications error:", error);
    return NextResponse.json(
      { error: "Failed to remove subscription" },
      { status: 500 }
    );
  }
}
