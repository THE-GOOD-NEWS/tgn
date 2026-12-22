import { NextResponse } from "next/server";
import { connectToDatabase } from "@/utils/mongodb";
import WorkshopAttendanceRequestModel from "@/app/modals/workshopAttendanceRequestModel";
import { isPaymentSuccessful, getPaymentSession } from "@/lib/kashier";
import {
  confirmPaidWorkshopRequest,
  failUnpaidWorkshopRequest,
} from "@/lib/workshops/confirm-payment";

export const dynamic = "force-dynamic";

/**
 * POST /api/payments/kashier/webhook
 *
 * Asynchronous server-to-server webhook notification from Kashier.
 */
export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    let payload: Record<string, any> = {};

    try {
      payload = JSON.parse(rawBody);
    } catch {
      console.warn("[Kashier Webhook] Non-JSON payload received:", rawBody);
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    console.log("[Kashier Webhook] Received payload:", JSON.stringify(payload));
    const eventData = payload.data || payload;

    const orderRef =
      eventData.order ||
      eventData.merchantOrderId ||
      eventData.orderId ||
      eventData.orderReference ||
      payload.order ||
      payload.merchantOrderId ||
      payload.orderId;

    const sessionId =
      eventData.sessionId ||
      eventData._id ||
      eventData.id ||
      payload.sessionId ||
      payload._id ||
      payload.id;

    const transactionId =
      eventData.transactionId ||
      eventData.kashierTxId ||
      eventData.kashierOrderId ||
      payload.transactionId;

    const rawProcessedDate =
      eventData.processedAt ||
      eventData.paidAt ||
      eventData.updatedAt ||
      eventData.createdAt ||
      payload.timestamp;
    const parsedProcessedAt = rawProcessedDate
      ? new Date(rawProcessedDate)
      : new Date();
    const processedAt = !Number.isNaN(parsedProcessedAt.getTime())
      ? parsedProcessedAt
      : new Date();

    if (!orderRef && !sessionId) {
      console.error("[Kashier Webhook] Missing order reference and sessionId");
      return NextResponse.json(
        { error: "Missing identifiers" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    let reqDoc = null;

    if (orderRef) {
      reqDoc = await WorkshopAttendanceRequestModel.findOne({
        paymentReference: orderRef,
      });
    }
    if (!reqDoc && sessionId) {
      reqDoc = await WorkshopAttendanceRequestModel.findOne({
        kashierSessionId: sessionId,
      });
    }

    if (!reqDoc) {
      console.warn("[Kashier Webhook] Request not found for:", {
        orderRef,
        sessionId,
      });
      return NextResponse.json(
        { received: true, note: "request_not_found" },
        { status: 200 }
      );
    }

    const eventName = String(
      payload.event || eventData.event || ""
    ).toLowerCase();
    const isExplicitExpiry = eventName.includes("expire");
    const isExplicitCancel = eventName.includes("cancel");
    const isExplicitAbandon = eventName.includes("abandon");

    let success =
      !isExplicitExpiry &&
      !isExplicitCancel &&
      !isExplicitAbandon &&
      (isPaymentSuccessful(eventData) || isPaymentSuccessful(payload));

    let queriedSession: any = null;
    if (
      !success &&
      !isExplicitExpiry &&
      !isExplicitCancel &&
      !isExplicitAbandon &&
      (sessionId || reqDoc.kashierSessionId)
    ) {
      try {
        queriedSession = await getPaymentSession(
          sessionId || reqDoc.kashierSessionId
        );
        success = isPaymentSuccessful(queriedSession);
      } catch (err) {
        console.warn("[Kashier Webhook] Query session fallback error:", err);
      }
    }

    let eventReason: string | null = null;
    if (isExplicitExpiry) eventReason = "EXPIRED";
    else if (isExplicitCancel) eventReason = "CANCELLED";
    else if (isExplicitAbandon) eventReason = "ABANDONED";

    const incomingFailureMsg =
      eventData.failureReason ||
      eventData.declinedReason ||
      queriedSession?.failureReason ||
      queriedSession?.declinedReason ||
      eventReason ||
      eventData.message ||
      eventData.status ||
      eventData.paymentStatus ||
      queriedSession?.status ||
      queriedSession?.paymentStatus ||
      "FAILED";

    const reqRef = reqDoc.paymentReference || reqDoc._id.toString();

    if (success) {
      await confirmPaidWorkshopRequest(reqRef, {
        sessionId: sessionId || reqDoc.kashierSessionId,
        transactionId: transactionId || queriedSession?.transactionId,
        processedAt,
      });
    } else {
      await failUnpaidWorkshopRequest(reqRef, incomingFailureMsg, {
        sessionId: sessionId || reqDoc.kashierSessionId,
        transactionId,
      });
    }

    return NextResponse.json({ received: true, success }, { status: 200 });
  } catch (error: any) {
    console.error("[Kashier Webhook Error]:", error);
    return NextResponse.json(
      { received: true, error: error.message },
      { status: 200 }
    );
  }
}
