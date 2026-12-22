import crypto from "crypto";
import mongoose from "mongoose";
import { connectToDatabase } from "@/utils/mongodb";
import WorkshopModel from "@/app/modals/workshopModel";
import WorkshopAttendanceRequestModel from "@/app/modals/workshopAttendanceRequestModel";
import { sendMail } from "@/lib/email";
import { sendContactMail } from "@/lib/contactMail";
import { WorkshopConfirmationMail } from "@/lib/emails/WorkshopConfirmationMail";
import {
  resolveFailureReason,
  normalizeLifecycleReason,
} from "@/lib/kashier";

interface PaymentMeta {
  sessionId?: string;
  transactionId?: string;
  processedAt?: Date;
}

async function findRequestByRefOrId(refOrId: string) {
  let reqDoc = await WorkshopAttendanceRequestModel.findOne({
    paymentReference: refOrId,
  });
  if (!reqDoc && mongoose.Types.ObjectId.isValid(refOrId)) {
    reqDoc = await WorkshopAttendanceRequestModel.findById(refOrId);
  }
  return reqDoc;
}

/**
 * Idempotently confirm a paid Kashier workshop request:
 * - Marks paymentStatus: "paid", status: "approved", generates checkInToken
 * - Adds attendee to workshop.attendance (avoiding duplicates)
 * - Sends confirmation email to attendee & notification to admin
 */
export async function confirmPaidWorkshopRequest(
  refOrId: string,
  meta: PaymentMeta = {}
) {
  await connectToDatabase();
  const reqDoc = await findRequestByRefOrId(refOrId);
  if (!reqDoc) {
    console.warn("[Workshop Payment Confirm] Request not found:", refOrId);
    return { found: false, alreadyConfirmed: false };
  }

  // Idempotent guard
  if (reqDoc.paymentStatus === "paid" && reqDoc.status === "approved") {
    return {
      found: true,
      alreadyConfirmed: true,
      request: reqDoc,
    };
  }

  const checkInToken =
    reqDoc.checkInToken ||
    `TGN-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

  reqDoc.paymentMethod = "kashier";
  reqDoc.paymentStatus = "paid";
  reqDoc.status = "approved";
  reqDoc.checkInToken = checkInToken;
  reqDoc.paidAt = meta.processedAt || new Date();
  reqDoc.failureReason = undefined;
  if (meta.sessionId) reqDoc.kashierSessionId = meta.sessionId;
  if (meta.transactionId) reqDoc.kashierTransactionId = meta.transactionId;
  await reqDoc.save();

  const workshop = (await WorkshopModel.findById(reqDoc.workshopId)) as any;
  if (workshop) {
    const alreadyAttending = (workshop.attendance || []).some(
      (a: any) =>
        (a.requestId && a.requestId.toString() === reqDoc._id.toString()) ||
        a.email?.toLowerCase() === reqDoc.email?.toLowerCase()
    );

    if (!alreadyAttending) {
      await WorkshopModel.findByIdAndUpdate(workshop._id, {
        $push: {
          attendance: {
            requestId: reqDoc._id,
            name: reqDoc.name,
            email: reqDoc.email,
            phone: reqDoc.phone,
            checkInToken,
            checkedIn: false,
          },
        },
      });
    }

    // Send branded confirmation email to attendee directly from theGoodNews
    try {
      const firstSession = workshop.availableSessions?.[0];
      const startDateStr = workshop.startDate
        ? new Date(workshop.startDate).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })
        : "TBD";

      const mailBody = WorkshopConfirmationMail({
        participantName: reqDoc.name,
        workshopTitle: workshop.title,
        startDate: startDateStr,
        time: firstSession?.startTime || "TBD",
        location: workshop.location?.altText || "Our Studio",
        rawDate: workshop.startDate,
        checkInToken,
        hasQrCode: workshop.hasQrCode !== false,
        durationMinutes: firstSession?.duration || 120,
        paymentReference: reqDoc.paymentReference || reqDoc._id.toString(),
        amountPaid: reqDoc.amountPaid || workshop.price,
      });

      await sendMail({
        to: reqDoc.email,
        name: reqDoc.name,
        subject: `Confirmation: ${workshop.title} Booking accepted!`,
        body: mailBody,
        from: '"The Good News" <info@thegoodnews-me.com>',
        replyTo: "info@thegoodnews-me.com",
      });
    } catch (emailErr) {
      console.error("[Workshop Payment Confirm] Attendee email error:", emailErr);
    }

    // Send notification email to admin
    try {
      await sendContactMail({
        to: "Info@thegoodnewsms.com",
        name: "Workshop System",
        subject: `Online Payment Confirmed: ${workshop.title} (Kashier)`,
        body: `
          <h2 style="color: #16a34a;">Workshop Online Payment Confirmed (Kashier)</h2>
          <p><strong>Workshop:</strong> ${workshop.title} (${reqDoc.amountPaid || workshop.price} EGP)</p>
          <p><strong>Payment Method:</strong> Kashier (Online)</p>
          <p><strong>Reference:</strong> ${reqDoc.paymentReference || reqDoc._id}</p>
          <p><strong>Transaction ID:</strong> ${reqDoc.kashierTransactionId || "N/A"}</p>
          <p><strong>Status:</strong> Auto-Approved & Confirmed</p>
          <hr />
          <h3>Attendee Details:</h3>
          <p><strong>Name:</strong> ${reqDoc.name}</p>
          <p><strong>Email:</strong> ${reqDoc.email}</p>
          <p><strong>Phone:</strong> ${reqDoc.phone}</p>
          <p><strong>Age:</strong> ${reqDoc.age ?? "N/A"}</p>
          <p><strong>Area:</strong> ${reqDoc.areaOfResidence || "N/A"}</p>
          <p><strong>How they knew:</strong> ${reqDoc.howDidYouKnow}</p>
        `,
        from: reqDoc.email,
      });
    } catch (adminErr) {
      console.error("[Workshop Payment Confirm] Admin email error:", adminErr);
    }
  }

  return {
    found: true,
    alreadyConfirmed: false,
    request: reqDoc,
  };
}

/**
 * Idempotently mark an unpaid Kashier workshop request as failed/expired.
 * Never overwrites an already-paid/approved request.
 */
export async function failUnpaidWorkshopRequest(
  refOrId: string,
  incomingReason?: string | null,
  meta: PaymentMeta = {}
) {
  await connectToDatabase();
  const reqDoc = await findRequestByRefOrId(refOrId);
  if (!reqDoc) {
    return { found: false, finalReason: incomingReason || "FAILED" };
  }

  if (reqDoc.paymentStatus === "paid") {
    return {
      found: true,
      alreadyConfirmed: true,
      finalReason: "ALREADY_PAID",
      request: reqDoc,
    };
  }

  const finalReason = resolveFailureReason(incomingReason, reqDoc.failureReason);
  const lifecycle = normalizeLifecycleReason(finalReason);

  reqDoc.paymentStatus = lifecycle === "EXPIRED" ? "expired" : "failed";
  reqDoc.status = "rejected";
  reqDoc.failureReason = finalReason;
  if (meta.sessionId) reqDoc.kashierSessionId = meta.sessionId;
  if (meta.transactionId) reqDoc.kashierTransactionId = meta.transactionId;
  await reqDoc.save();

  return {
    found: true,
    alreadyConfirmed: false,
    finalReason,
    request: reqDoc,
  };
}
