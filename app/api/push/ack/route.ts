import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { ConnectDB } from "@/app/config/db";
import PushSubscriptionModel from "@/app/modals/pushSubscriptionModel";
import NotificationLogModel from "@/app/modals/notificationLogModel";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const event = body?.event === "clicked" ? "clicked" : "received";
    const endpoint =
      typeof body?.endpoint === "string" && body.endpoint.trim()
        ? body.endpoint.trim()
        : null;
    const logId =
      typeof body?.logId === "string" &&
      mongoose.Types.ObjectId.isValid(body.logId)
        ? body.logId
        : null;

    await ConnectDB();

    const ops: Promise<any>[] = [];

    if (endpoint) {
      ops.push(
        PushSubscriptionModel.updateOne(
          { endpoint },
          {
            $set: {
              lastReceivedAt: new Date(),
              unacknowledgedPushCount: 0,
              isActive: true,
            },
          }
        )
      );
    }

    if (logId) {
      const incField =
        event === "clicked" ? { clickedCount: 1 } : { receivedCount: 1 };
      ops.push(
        NotificationLogModel.updateOne({ _id: logId }, { $inc: incField })
      );
    }

    if (ops.length > 0) {
      await Promise.all(ops);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/push/ack error:", error);
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
