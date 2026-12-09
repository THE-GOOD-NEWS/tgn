"use client";

const VISITOR_ID_KEY = "tgn_push_visitor_id";
const ENDPOINT_KEY = "tgn_push_endpoint";
const SNOOZE_UNTIL_KEY = "tgn_push_snooze_until";

function generateUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getOrCreateVisitorId(): string {
  if (typeof window === "undefined") return "";
  try {
    let id = window.localStorage.getItem(VISITOR_ID_KEY);
    if (!id) {
      id = generateUuid();
      window.localStorage.setItem(VISITOR_ID_KEY, id);
    }
    return id;
  } catch {
    return generateUuid();
  }
}

export function resetVisitorId(): string {
  if (typeof window === "undefined") return "";
  const id = generateUuid();
  try {
    window.localStorage.setItem(VISITOR_ID_KEY, id);
  } catch {
    // ignore
  }
  return id;
}

export function getStoredEndpoint(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ENDPOINT_KEY);
  } catch {
    return null;
  }
}

export function setStoredEndpoint(endpoint: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ENDPOINT_KEY, endpoint);
  } catch {
    // ignore
  }
}

export function clearStoredEndpoint(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(ENDPOINT_KEY);
  } catch {
    // ignore
  }
}

export function isPromptSnoozed(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(SNOOZE_UNTIL_KEY);
    if (!raw) return false;
    const until = Number(raw);
    return Number.isFinite(until) && Date.now() < until;
  } catch {
    return false;
  }
}

export function snoozePrompt(days = 7): void {
  if (typeof window === "undefined") return;
  try {
    const until = Date.now() + days * 24 * 60 * 60 * 1000;
    window.localStorage.setItem(SNOOZE_UNTIL_KEY, String(until));
  } catch {
    // ignore
  }
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function detectPushEnvironment() {
  if (typeof window === "undefined") {
    return {
      isIOS: false,
      isStandalone: false,
      isPushSupported: false,
      needsIOSInstall: false,
    };
  }

  const ua = navigator.userAgent || "";
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isStandalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as any).standalone === true;

  const hasApis =
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;

  const needsIOSInstall = isIOS && !isStandalone;
  const isPushSupported = hasApis && !needsIOSInstall;

  return {
    isIOS,
    isStandalone,
    isPushSupported,
    needsIOSInstall,
  };
}

export async function getActiveBrowserSubscription(): Promise<PushSubscription | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  try {
    const reg = await navigator.serviceWorker.getRegistration("/");
    if (!reg || !reg.pushManager) return null;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function subscribeCurrentDevice(language: string = "en") {
  const env = detectPushEnvironment();
  if (!env.isPushSupported) {
    throw new Error(
      env.needsIOSInstall
        ? "On iPhone/iPad, tap Share → Add to Home Screen first, then open the installed app to enable push notifications."
        : "Push notifications are not supported in this browser."
    );
  }

  const configRes = await fetch("/api/push/config", { cache: "no-store" });
  const config = await configRes.json();
  if (!config?.configured || !config?.vapidPublicKey) {
    throw new Error("Push notifications are not configured on the server yet.");
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error(
      permission === "denied"
        ? "Notification permission was denied in your browser settings."
        : "Notification permission was dismissed."
    );
  }

  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(config.vapidPublicKey),
    });
  }

  const visitorId = getOrCreateVisitorId();
  const subJson = subscription.toJSON();

  const res = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      subscription: {
        endpoint: subJson.endpoint,
        keys: subJson.keys,
      },
      visitorId,
      language: language.startsWith("ar") ? "ar" : "en",
    }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.error || "Failed to register push subscription.");
  }

  if (subJson.endpoint) {
    setStoredEndpoint(subJson.endpoint);
  }

  return { subscription, visitorId };
}

export async function unsubscribeCurrentDevice(reason = "User disabled push") {
  const visitorId = getOrCreateVisitorId();
  let endpoint = getStoredEndpoint();

  try {
    const sub = await getActiveBrowserSubscription();
    if (sub) {
      endpoint = sub.endpoint;
      await sub.unsubscribe();
    }
  } catch {
    // ignore browser unsubscribe error
  }

  if (endpoint) {
    await fetch("/api/push/unsubscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint, visitorId, reason }),
    }).catch(() => {});
  }

  clearStoredEndpoint();
  resetVisitorId();
}
