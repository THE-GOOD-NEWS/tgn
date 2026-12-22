import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/utils/mongodb";
import WorkshopModel from "@/app/modals/workshopModel";
import WorkshopAttendanceRequestModel from "@/app/modals/workshopAttendanceRequestModel";
import {
  getPaymentSession,
  isPaymentSuccessful,
  isPaymentFailed,
} from "@/lib/kashier";
import {
  confirmPaidWorkshopRequest,
  failUnpaidWorkshopRequest,
} from "@/lib/workshops/confirm-payment";

export const dynamic = "force-dynamic";

function getRedirectBaseUrl(request: NextRequest): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  const host = request.headers.get("host");
  if (host) {
    const isLocal = host.includes("localhost") || host.includes("127.0.0.1");
    const proto = isLocal
      ? "http"
      : request.headers.get("x-forwarded-proto") || "https";
    return `${proto}://${host}`;
  }

  if (process.env.NEXT_PUBLIC_BASE_URL) {
    return process.env.NEXT_PUBLIC_BASE_URL.replace(/\/$/, "");
  }

  return "http://localhost:3000";
}

async function handleReturn(request: NextRequest) {
  await connectToDatabase();
  const url = new URL(request.url);
  const locale = url.searchParams.get("locale") || "en";

  let ref =
    url.searchParams.get("ref") ||
    url.searchParams.get("order") ||
    url.searchParams.get("orderId") ||
    url.searchParams.get("merchantOrderId");

  let sessionId =
    url.searchParams.get("sessionId") ||
    url.searchParams.get("id") ||
    url.searchParams.get("session_id");

  let paymentStatus =
    url.searchParams.get("paymentStatus") || url.searchParams.get("status");

  let transactionId =
    url.searchParams.get("transactionId") || url.searchParams.get("kashierTxId");

  let failureReason =
    url.searchParams.get("failureReason") ||
    url.searchParams.get("declinedReason") ||
    url.searchParams.get("message") ||
    url.searchParams.get("error");

  if (request.method === "POST") {
    try {
      const contentType = request.headers.get("content-type") || "";
      if (
        contentType.includes("application/x-www-form-urlencoded") ||
        contentType.includes("multipart/form-data")
      ) {
        const formData = await request.formData();
        ref =
          (formData.get("ref") as string) ||
          (formData.get("order") as string) ||
          ref;
        sessionId =
          (formData.get("sessionId") as string) ||
          (formData.get("id") as string) ||
          sessionId;
        paymentStatus =
          (formData.get("paymentStatus") as string) ||
          (formData.get("status") as string) ||
          paymentStatus;
        transactionId =
          (formData.get("transactionId") as string) ||
          (formData.get("kashierTxId") as string) ||
          transactionId;
        failureReason =
          (formData.get("failureReason") as string) ||
          (formData.get("declinedReason") as string) ||
          failureReason;
      } else if (contentType.includes("application/json")) {
        const json = await request.json();
        ref = json.ref || json.order || json.orderId || ref;
        sessionId = json.sessionId || json.id || sessionId;
        paymentStatus = json.paymentStatus || json.status || paymentStatus;
        transactionId = json.transactionId || json.kashierTxId || transactionId;
        failureReason =
          json.failureReason ||
          json.declinedReason ||
          json.message ||
          failureReason;
      }
    } catch (e) {
      console.warn("[Kashier Return] Could not parse POST body:", e);
    }
  }

  let reqDoc = null;
  if (ref) {
    reqDoc = await WorkshopAttendanceRequestModel.findOne({
      paymentReference: ref,
    });
  }
  if (!reqDoc && sessionId) {
    reqDoc = await WorkshopAttendanceRequestModel.findOne({
      kashierSessionId: sessionId,
    });
  }

  const baseUrl = getRedirectBaseUrl(request);

  if (!reqDoc) {
    console.error("[Kashier Return] Workshop request not found:", {
      ref,
      sessionId,
    });
    return NextResponse.redirect(
      `${baseUrl}/${locale}/the-good-space?error=payment_not_found`,
      303
    );
  }

  const activeSessionId = sessionId || reqDoc.kashierSessionId;
  const rawStatus = (paymentStatus || "").toUpperCase();
  let isSuccess = isPaymentSuccessful({
    status: rawStatus,
    paymentStatus: rawStatus,
  });
  let isExplicitFailure = isPaymentFailed({
    status: rawStatus,
    paymentStatus: rawStatus,
  });

  if (!isSuccess && !isExplicitFailure && activeSessionId) {
    try {
      const sessionDetails = await getPaymentSession(activeSessionId);
      isSuccess = isPaymentSuccessful(sessionDetails);
      isExplicitFailure = isPaymentFailed(sessionDetails);
      if (!transactionId && sessionDetails.transactionId) {
        transactionId = sessionDetails.transactionId;
      }
      if (sessionDetails.declinedReason) {
        failureReason = sessionDetails.declinedReason;
      }
    } catch (apiErr) {
      console.warn(
        "[Kashier Return] Failed to verify session with Kashier:",
        apiErr
      );
    }
  }

  const reqRef = reqDoc.paymentReference || reqDoc._id.toString();

  if (isSuccess) {
    await confirmPaidWorkshopRequest(reqRef, {
      sessionId: activeSessionId,
      transactionId: transactionId || undefined,
      processedAt: new Date(),
    });

    return NextResponse.redirect(
      `${baseUrl}/${locale}/the-good-space/success?type=kashier&ref=${encodeURIComponent(
        reqRef
      )}`,
      303
    );
  } else {
    const incomingReason = failureReason || paymentStatus || "FAILED";
    const { finalReason } = await failUnpaidWorkshopRequest(
      reqRef,
      incomingReason,
      {
        sessionId: activeSessionId,
        transactionId: transactionId || undefined,
      }
    );

    const workshop = (await WorkshopModel.findById(reqDoc.workshopId)
      .select("slug")
      .lean()) as any;
    const targetPath = workshop?.slug
      ? `/${locale}/the-good-space/${workshop.slug}`
      : `/${locale}/the-good-space`;

    return NextResponse.redirect(
      `${baseUrl}${targetPath}?payment=failed&reason=${encodeURIComponent(
        finalReason
      )}`,
      303
    );
  }
}

export async function GET(request: NextRequest) {
  return handleReturn(request);
}

export async function POST(request: NextRequest) {
  return handleReturn(request);
}
