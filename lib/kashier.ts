/**
 * Kashier Server-Side API Client for The Good News
 *
 * Mirrors the Payment Sessions V3 API (Hosted Checkout) integration from bok-bok.
 */

export interface KashierCustomer {
  name: string;
  email: string;
  reference: string;
  phone?: string;
}

export interface CreateSessionParams {
  order: string; // e.g. "WS-123456"
  amount: number; // charged in EGP
  currency?: string; // default EGP
  merchantRedirect: string;
  serverWebhook?: string;
  failureRedirect?: boolean;
  customer: KashierCustomer;
  display?: "en" | "ar";
  expireMinutes?: number;
}

export interface KashierSessionResponse {
  status: string;
  sessionUrl: string;
  sessionId?: string;
  _id?: string;
  merchantId?: string;
  order?: string;
  amount?: number;
  currency?: string;
  [key: string]: unknown;
}

export interface KashierSessionDetails {
  status: "CREATED" | "PAID" | "FAILED" | "EXPIRED" | "ABANDONED" | string;
  order?: string;
  amount?: number;
  currency?: string;
  transactionId?: string;
  paymentStatus?: string;
  sessionId?: string;
  _id?: string;
  customer?: {
    reference?: string;
    email?: string;
    name?: string;
  };
  declinedReason?: string;
  [key: string]: unknown;
}

function getBaseUrl(): string {
  const mode = process.env.KASHIER_MODE?.toLowerCase();
  return mode === "live"
    ? "https://api.kashier.io"
    : "https://test-api.kashier.io";
}

function getApiKey(): string {
  const key = process.env.KASHIER_API_KEY;
  if (!key) throw new Error("KASHIER_API_KEY is not configured");
  return key.trim();
}

function getSecretKey(): string {
  const secret = process.env.KASHIER_SECRET_KEY;
  if (!secret) throw new Error("KASHIER_SECRET_KEY is not configured");
  return secret.trim();
}

function getMerchantId(): string {
  const mid = process.env.KASHIER_MERCHANT_ID;
  if (!mid) throw new Error("KASHIER_MERCHANT_ID is not configured");
  return mid.trim();
}

export function isKashierConfigured(): boolean {
  const mid = process.env.KASHIER_MERCHANT_ID?.trim();
  const apiKey = process.env.KASHIER_API_KEY?.trim();
  const secretKey = process.env.KASHIER_SECRET_KEY?.trim();
  if (!mid || !apiKey || !secretKey) return false;
  if (
    mid.includes("XXXXX") ||
    apiKey.startsWith("your-") ||
    secretKey.startsWith("your-")
  ) {
    return false;
  }
  return true;
}

/**
 * Create a Kashier Payment Session (Hosted Checkout).
 * Returns session object containing sessionUrl for browser redirect.
 */
export async function createPaymentSession(
  params: CreateSessionParams
): Promise<KashierSessionResponse> {
  const baseUrl = getBaseUrl();
  const apiKey = getApiKey();
  const secretKey = getSecretKey();
  const merchantId = getMerchantId();

  const expireMinutes = params.expireMinutes || 30;
  const expireAt = new Date(
    Date.now() + expireMinutes * 60 * 1000
  ).toISOString();

  // Kashier strictly requires HTTPS for merchantRedirect
  let merchantRedirect = params.merchantRedirect;
  if (
    merchantRedirect.startsWith("http://localhost") ||
    merchantRedirect.startsWith("http://127.0.0.1")
  ) {
    const fallbackBase =
      (process.env.KASHIER_WEBHOOK_URL?.startsWith("https://")
        ? process.env.KASHIER_WEBHOOK_URL
        : null) ||
      (process.env.NEXT_PUBLIC_BASE_URL?.startsWith("https://")
        ? process.env.NEXT_PUBLIC_BASE_URL
        : null) ||
      "https://thegoodnews-me.com";
    merchantRedirect = merchantRedirect.replace(
      /^http:\/\/[^/]+/,
      fallbackBase.replace(/\/$/, "")
    );
  }

  // Determine serverWebhook URL
  const webhookUrl =
    params.serverWebhook ||
    (process.env.KASHIER_WEBHOOK_URL
      ? process.env.KASHIER_WEBHOOK_URL.includes("/api/payments/kashier/webhook")
        ? process.env.KASHIER_WEBHOOK_URL
        : `${process.env.KASHIER_WEBHOOK_URL.replace(/\/$/, "")}/api/payments/kashier/webhook`
      : null);

  const payload: Record<string, any> = {
    expireAt,
    maxFailureAttempts: 3,
    amount: String(params.amount),
    currency: (params.currency || "EGP").toUpperCase(),
    order: params.order,
    merchantId,
    merchantRedirect,
    // When true, Kashier redirects to merchantRedirect on failure instead of trapping the user
    failureRedirect: params.failureRedirect !== false,
    display: params.display === "ar" ? "ar" : "en",
    type: "one-time",
    allowedMethods: "card,wallet,apple_pay,google_pay",
    customer: {
      reference: params.customer.reference || params.customer.email,
      email: params.customer.email,
      name: params.customer.name,
      ...(params.customer.phone ? { phone: params.customer.phone } : {}),
    },
  };

  if (webhookUrl && webhookUrl.startsWith("https://")) {
    payload.serverWebhook = webhookUrl;
  }

  const response = await fetch(`${baseUrl}/v3/payment/sessions`, {
    method: "POST",
    headers: {
      Authorization: secretKey,
      "api-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Kashier session creation failed:", response.status, errorText);
    throw new Error(`Kashier session error: ${response.status} - ${errorText}`);
  }

  const data = (await response.json()) as KashierSessionResponse;

  if (!data.sessionUrl) {
    console.error("Kashier response missing sessionUrl:", data);
    throw new Error("Kashier did not return a session URL");
  }

  if (!data.sessionId) {
    data.sessionId =
      (data._id as string) ||
      data.sessionUrl.split("/").filter(Boolean).pop() ||
      undefined;
  }

  return data;
}

/**
 * Retrieve session details to verify payment status.
 */
export async function getPaymentSession(
  sessionId: string
): Promise<KashierSessionDetails> {
  const baseUrl = getBaseUrl();
  const apiKey = process.env.KASHIER_API_KEY?.trim();
  const secretKey = process.env.KASHIER_SECRET_KEY?.trim();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (apiKey) headers["api-key"] = apiKey;
  if (secretKey) headers["Authorization"] = secretKey;

  const response = await fetch(
    `${baseUrl}/v3/payment/sessions/${sessionId}`,
    {
      method: "GET",
      headers,
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error(
      `Kashier query session failed (${sessionId}):`,
      response.status,
      errorText
    );
    throw new Error(`Kashier query error: ${response.status}`);
  }

  const raw = (await response.json()) as any;
  const data = (raw?.response || raw?.data || raw) as KashierSessionDetails;
  return data;
}

export function isPaymentSuccessful(
  data: KashierSessionDetails | Record<string, any>
): boolean {
  if (!data) return false;

  const status =
    typeof data.status === "string" ? data.status.toUpperCase() : "";
  const paymentStatus =
    typeof data.paymentStatus === "string"
      ? data.paymentStatus.toUpperCase()
      : "";
  const responseCode = String(
    data.transactionResponseCode ?? data.responseCode ?? ""
  ).trim();

  const successStatuses = new Set([
    "PAID",
    "SUCCESS",
    "APPROVED",
    "CAPTURED",
    "COMPLETED",
  ]);

  if (successStatuses.has(status) || successStatuses.has(paymentStatus)) {
    return true;
  }

  if (responseCode === "00" && !isPaymentFailed(data)) {
    return true;
  }

  return false;
}

export function isPaymentFailed(
  data: KashierSessionDetails | Record<string, any>
): boolean {
  if (!data) return false;

  const status =
    typeof data.status === "string" ? data.status.toUpperCase() : "";
  const paymentStatus =
    typeof data.paymentStatus === "string"
      ? data.paymentStatus.toUpperCase()
      : "";

  return (
    status === "FAILED" ||
    status === "FAILURE" ||
    status === "EXPIRED" ||
    status === "ABANDONED" ||
    status === "CANCELLED" ||
    status === "CANCELED" ||
    paymentStatus === "FAILED" ||
    paymentStatus === "FAILURE" ||
    paymentStatus === "DECLINED" ||
    paymentStatus === "CANCELLED" ||
    paymentStatus === "CANCELED"
  );
}

const GENERIC_FAILURE_MESSAGES = new Set([
  "",
  "FAILED",
  "FAILURE",
  "EXPIRED",
  "UNKNOWN",
  "TIMEOUT",
  "TIMED_OUT",
  "TIMED OUT",
  "SESSION_EXPIRED",
  "SESSION EXPIRED",
  "ORDER EXPIRED",
  "ORDER HAS EXPIRED",
  "ORDER_EXPIRED",
  "CANCELLED",
  "CANCELED",
  "ABANDONED",
]);

export function isGenericFailureMessage(msg?: string | null): boolean {
  if (!msg) return true;
  const norm = msg.trim().toUpperCase();
  return GENERIC_FAILURE_MESSAGES.has(norm);
}

export function normalizeLifecycleReason(msg?: string | null): string | null {
  if (!msg) return null;
  const upper = msg.trim().toUpperCase();
  if (upper.includes("EXPIRE")) return "EXPIRED";
  if (upper.includes("CANCEL")) return "CANCELLED";
  if (upper.includes("ABANDON")) return "ABANDONED";
  return null;
}

export function resolveFailureReason(
  incomingReason?: string | null,
  existingReason?: string | null
): string {
  const hasExisting = !isGenericFailureMessage(existingReason);
  const hasIncoming = !isGenericFailureMessage(incomingReason);

  if (hasExisting && !hasIncoming) {
    return existingReason!.trim();
  }
  if (hasIncoming) {
    return incomingReason!.trim();
  }

  const incomingLifecycle = normalizeLifecycleReason(incomingReason);
  const existingLifecycle = normalizeLifecycleReason(existingReason);

  if (incomingLifecycle) return incomingLifecycle;
  if (existingLifecycle) return existingLifecycle;

  return (incomingReason || existingReason || "FAILED").trim().toUpperCase();
}
