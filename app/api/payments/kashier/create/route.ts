import crypto from "crypto";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/utils/mongodb";
import WorkshopModel from "@/app/modals/workshopModel";
import WorkshopAttendanceRequestModel from "@/app/modals/workshopAttendanceRequestModel";
import {
  createPaymentSession,
  isKashierConfigured,
} from "@/lib/kashier";
import { expireStaleWorkshopPayments } from "@/lib/workshops/expire-stale-payments";

export const dynamic = "force-dynamic";

function resolveKashierUrls(request: Request, locale: string, reference: string) {
  const rawOrigin =
    request.headers.get("origin") ||
    (request.headers.get("referer")
      ? new URL(request.headers.get("referer")!).origin
      : null) ||
    process.env.NEXT_PUBLIC_BASE_URL ||
    "";

  const publicDomain =
    (process.env.KASHIER_WEBHOOK_URL?.startsWith("https://")
      ? process.env.KASHIER_WEBHOOK_URL
      : null) ||
    (rawOrigin.startsWith("https://") ? rawOrigin : null) ||
    (process.env.NEXT_PUBLIC_BASE_URL?.startsWith("https://")
      ? process.env.NEXT_PUBLIC_BASE_URL
      : null) ||
    "https://thegoodnews-me.com";

  const cleanDomain = publicDomain
    .replace(/\/$/, "")
    .replace(/\/api\/payments\/kashier\/webhook$/, "");
  const merchantRedirect = `${cleanDomain}/api/payments/kashier/return?locale=${encodeURIComponent(
    locale
  )}&ref=${encodeURIComponent(reference)}`;
  const serverWebhook = `${cleanDomain}/api/payments/kashier/webhook`;

  return { merchantRedirect, serverWebhook };
}

/**
 * POST /api/payments/kashier/create
 *
 * Initiates an online payment session with Kashier for a workshop seat.
 */
export async function POST(request: Request) {
  try {
    if (!isKashierConfigured()) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Online payment (Kashier) is not configured yet. Please add real Kashier keys to .env.local or use Instapay.",
        },
        { status: 503 }
      );
    }

    await connectToDatabase();

    // Lazily expire stale Kashier sessions before checking capacity (throttled to every 2m)
    await expireStaleWorkshopPayments().catch((err) =>
      console.warn("[Kashier Create] Lazy expire error:", err)
    );

    const body = await request.json();
    const {
      slug,
      name,
      email,
      phone,
      age,
      areaOfResidence,
      howDidYouKnow,
      notes,
      locale = "en",
    } = body;

    if (
      !slug ||
      !name?.trim() ||
      !email?.trim() ||
      !phone?.trim() ||
      !age ||
      !areaOfResidence ||
      !howDidYouKnow
    ) {
      return NextResponse.json(
        { success: false, message: "Missing required fields" },
        { status: 400 }
      );
    }

    const workshop = (await WorkshopModel.findOne({ slug })) as any;
    if (!workshop) {
      return NextResponse.json(
        { success: false, message: "Workshop not found" },
        { status: 404 }
      );
    }

    const price = Number(workshop.price) || 0;
    if (price <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Free workshops do not require online payment",
        },
        { status: 400 }
      );
    }

    const filledSeats = workshop.attendance?.length || 0;
    if (workshop.slots <= filledSeats) {
      return NextResponse.json(
        {
          success: false,
          message: "This workshop is currently full. Please join the waitlist.",
        },
        { status: 409 }
      );
    }

    const reference = `WS-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}-${Date.now().toString().slice(-4)}`;

    const newRequest = await WorkshopAttendanceRequestModel.create({
      workshopId: workshop._id,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim().toLowerCase(),
      howDidYouKnow,
      areaOfResidence,
      age: Number(age),
      type: "available",
      instapayImage: "",
      paymentMethod: "kashier",
      paymentStatus: "awaiting_payment",
      paymentReference: reference,
      amountPaid: price,
      status: "pending",
      notes: notes || "",
      seen: false,
    });

    const { merchantRedirect, serverWebhook } = resolveKashierUrls(
      request,
      locale,
      reference
    );

    try {
      const sessionResponse = await createPaymentSession({
        order: reference,
        amount: price,
        currency: "EGP",
        merchantRedirect,
        serverWebhook,
        failureRedirect: true,
        customer: {
          reference: email.trim().toLowerCase(),
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
        },
        display: locale === "ar" ? "ar" : "en",
      });

      const sessionId = sessionResponse.sessionId || "";
      newRequest.kashierSessionId = sessionId;
      await newRequest.save();

      return NextResponse.json({
        success: true,
        sessionUrl: sessionResponse.sessionUrl,
        reference,
        sessionId,
      });
    } catch (kashierErr: any) {
      await WorkshopAttendanceRequestModel.findByIdAndDelete(newRequest._id);
      throw kashierErr;
    }
  } catch (error: any) {
    console.error("[Kashier Create Workshop Payment Error]:", error);
    return NextResponse.json(
      {
        success: false,
        message: error?.message || "Failed to initiate online payment",
      },
      { status: 500 }
    );
  }
}
