import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import { ConnectDB } from "@/app/config/db";
import UserModel from "@/app/modals/userModel";
import PushSubscriptionModel from "@/app/modals/pushSubscriptionModel";
import NotificationLogModel from "@/app/modals/notificationLogModel";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const visitorId =
      typeof body?.visitorId === "string" && body.visitorId.trim()
        ? body.visitorId.trim()
        : null;
    const endpoint =
      typeof body?.endpoint === "string" && body.endpoint.trim()
        ? body.endpoint.trim()
        : null;

    if (!visitorId && !endpoint) {
      return NextResponse.json({ synced: 0 });
    }

    await ConnectDB();

    const dbUser = await UserModel.findById(session.user.id)
      .select("_id role email")
      .lean<{ _id: any; role?: string; email?: string }>();

    if (!dbUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const orFilters: Record<string, any>[] = [];
    if (visitorId) orFilters.push({ visitorId });
    if (endpoint) orFilters.push({ endpoint });

    const matchingSubs = await PushSubscriptionModel.find({
      $or: orFilters,
      $and: [
        {
          $or: [
            { userId: null },
            { userId: { $exists: false } },
            { userId: { $ne: dbUser._id } },
            { role: "guest" },
          ],
        },
      ],
    });

    if (matchingSubs.length === 0) {
      return NextResponse.json({ synced: 0 });
    }

    const role = dbUser.role || "customer";
    const ids = matchingSubs.map((s) => s._id);

    await PushSubscriptionModel.updateMany(
      { _id: { $in: ids } },
      {
        $set: {
          userId: dbUser._id,
          role,
          isActive: true,
        },
      }
    );

    await NotificationLogModel.create({
      userId: dbUser._id,
      visitorId: visitorId || matchingSubs[0]?.visitorId || null,
      userEmail: dbUser.email || null,
      type: "SUBSCRIPTION_SYNCED",
      channel: "web_push",
      status: "logged",
      reason: `Linked ${matchingSubs.length} guest device(s) to ${role} account`,
    });

    return NextResponse.json({
      success: true,
      synced: matchingSubs.length,
    });
  } catch (error) {
    console.error("POST /api/push/sync error:", error);
    return NextResponse.json(
      { error: "Failed to sync push subscription" },
      { status: 500 }
    );
  }
}
