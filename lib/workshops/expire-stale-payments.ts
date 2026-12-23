import { connectToDatabase } from "@/utils/mongodb";
import WorkshopAttendanceRequestModel from "@/app/modals/workshopAttendanceRequestModel";
import {
  getPaymentSession,
  isKashierConfigured,
  isPaymentFailed,
  isPaymentSuccessful,
} from "@/lib/kashier";
import {
  confirmPaidWorkshopRequest,
  failUnpaidWorkshopRequest,
} from "@/lib/workshops/confirm-payment";

// In-memory throttle for lazy on-demand triggers (at most once per 2 minutes)
let lastRunAt = 0;
const MIN_INTERVAL_MS = 2 * 60 * 1000;

export interface ExpireResult {
  skipped?: boolean;
  processedRecent: number;
  expiredStale: number;
  confirmedLate: number;
}

/**
 * Clean up stale/abandoned Kashier workshop payment requests:
 * 1. Checks awaiting_payment requests created 5–30 minutes ago against Kashier API
 *    (confirms late payments or fails declined/expired ones).
 * 2. Marks any awaiting_payment requests older than 30 minutes as expired
 *    so they stop blocking workshop seats (`pendingRequests`).
 *
 * Pass `force: true` from `/api/payments/expire` to bypass the 2-minute throttle.
 */
export async function expireStaleWorkshopPayments(options?: {
  force?: boolean;
}): Promise<ExpireResult> {
  const nowMs = Date.now();
  if (!options?.force && nowMs - lastRunAt < MIN_INTERVAL_MS) {
    return { skipped: true, processedRecent: 0, expiredStale: 0, confirmedLate: 0 };
  }
  lastRunAt = nowMs;

  await connectToDatabase();

  const now = new Date(nowMs);
  const fiveMinutesAgo = new Date(nowMs - 5 * 60 * 1000);
  const thirtyMinutesAgo = new Date(nowMs - 30 * 60 * 1000);

  let processedRecent = 0;
  let confirmedLate = 0;
  let expiredStale = 0;

  // 1. Verify recent awaiting_payment requests (5m to 30m old) against Kashier
  if (isKashierConfigured()) {
    const recentRequests = await WorkshopAttendanceRequestModel.find({
      paymentMethod: "kashier",
      paymentStatus: "awaiting_payment",
      kashierSessionId: { $exists: true, $ne: "" },
      createdAt: { $lt: fiveMinutesAgo, $gte: thirtyMinutesAgo },
    })
      .limit(20)
      .select("paymentReference kashierSessionId");

    processedRecent = recentRequests.length;

    for (const r of recentRequests) {
      if (!r.kashierSessionId) continue;
      const ref = r.paymentReference || r._id.toString();
      try {
        const session = await getPaymentSession(r.kashierSessionId);
        if (isPaymentSuccessful(session)) {
          await confirmPaidWorkshopRequest(ref, {
            sessionId: r.kashierSessionId,
            transactionId: session.transactionId,
            processedAt: new Date(),
          });
          confirmedLate++;
        } else if (
          isPaymentFailed(session) ||
          (session.expireAt && new Date(session.expireAt as string) < now)
        ) {
          const reason =
            (session.declinedReason as string) ||
            (session.status as string) ||
            "EXPIRED";
          await failUnpaidWorkshopRequest(ref, reason, {
            sessionId: r.kashierSessionId,
            transactionId: session.transactionId,
          });
          expiredStale++;
        }
      } catch (err) {
        console.warn("[Kashier Expire] Session check failed for", ref, err);
      }
    }
  }

  // 2. Expire all stale awaiting_payment requests older than 30 minutes
  const staleRequests = await WorkshopAttendanceRequestModel.find({
    paymentMethod: "kashier",
    paymentStatus: "awaiting_payment",
    createdAt: { $lt: thirtyMinutesAgo },
  }).select("paymentReference kashierSessionId");

  for (const r of staleRequests) {
    const ref = r.paymentReference || r._id.toString();
    await failUnpaidWorkshopRequest(ref, "EXPIRED", {
      sessionId: r.kashierSessionId,
    });
    expiredStale++;
  }

  return {
    processedRecent,
    expiredStale,
    confirmedLate,
  };
}
