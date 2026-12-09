"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useLocale } from "next-intl";
import {
  Bell,
  Users,
  UserCheck,
  UserX,
  Smartphone,
  Send,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Activity,
  Loader2,
  Sparkles,
} from "lucide-react";
import { DevicePushCard } from "@/components/pwa/DevicePushCard";

interface AdminDevice {
  id: string;
  endpoint: string;
  visitorId: string | null;
  role: string;
  language: string;
  device: {
    browser: string;
    os: string;
    deviceType: string;
    label: string;
  };
  linkedAccount: {
    id: string;
    name: string;
    email: string;
    role: string;
  } | null;
  lastPushSentAt: string | null;
  lastReceivedAt: string | null;
  unacknowledgedPushCount: number;
  healthStatus: "Verified on Device" | "Subscribed" | "Unresponsive";
  createdAt: string;
}

interface AdminBroadcast {
  id: string;
  title: string;
  body: string;
  url: string;
  audience: string;
  status: string;
  deliveredCount: number;
  receivedCount: number;
  clickedCount: number;
  expiredRemovedCount: number;
  failedCount: number;
  createdAt: string;
}

interface AdminLog {
  id: string;
  type: string;
  visitorId: string | null;
  userEmail: string | null;
  audience: string | null;
  title: string | null;
  status: string;
  reason: string | null;
  deliveredCount: number;
  expiredRemovedCount: number;
  createdAt: string;
}

interface DashboardData {
  configured: boolean;
  stats: {
    activeDevices: number;
    totalSubscribers: number;
    registeredUsers: number;
    roleCounts: Record<string, number>;
    guests: number;
    unresponsiveCount: number;
  };
  devices: AdminDevice[];
  broadcasts: AdminBroadcast[];
  logs: AdminLog[];
}

const URL_PRESETS = [
  { label: "Home (/)", value: "/" },
  { label: "Articles (EN)", value: "/en/the-good-news/articles" },
  { label: "Articles (AR)", value: "/ar/the-good-news/articles" },
  { label: "The Good Space", value: "/en/the-good-space" },
  { label: "Workshops", value: "/en/workshops" },
  { label: "Forsa Helwa", value: "/en/the-good-news/forsa-helwa" },
];

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

export default function AdminNotificationsPage() {
  const locale = useLocale();
  const isAr = locale === "ar";

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Composer state
  const [audience, setAudience] = useState("all");
  const [targetEmail, setTargetEmail] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [bodyEn, setBodyEn] = useState("");
  const [titleAr, setTitleAr] = useState("");
  const [bodyAr, setBodyAr] = useState("");
  const [url, setUrl] = useState("/");
  const [sending, setSending] = useState(false);
  const [sendFeedback, setSendFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Cleanup state
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [pruning, setPruning] = useState(false);

  const loadData = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/notifications", {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || "Failed to load notifications data");
      }
      setData(json);
      window.dispatchEvent(new Event("tgn-admin-push-updated"));
    } catch (err: any) {
      setError(err?.message || "Error loading dashboard");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendFeedback(null);

    if (!titleEn.trim() && !titleAr.trim()) {
      setSendFeedback({
        type: "error",
        text: "Please enter a notification title (English and/or Arabic).",
      });
      return;
    }
    if (!bodyEn.trim() && !bodyAr.trim()) {
      setSendFeedback({
        type: "error",
        text: "Please enter a notification message body (English and/or Arabic).",
      });
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audience,
          targetEmail: audience === "email" ? targetEmail : undefined,
          titleEn: titleEn.trim(),
          bodyEn: bodyEn.trim(),
          titleAr: titleAr.trim(),
          bodyAr: bodyAr.trim(),
          url: url.trim() || "/",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || "Broadcast failed");
      }
      setSendFeedback({
        type: "success",
        text: `Broadcast sent! Accepted by push server: ${json.deliveredCount} · Expired removed: ${json.expiredRemovedCount} · Failed: ${json.failedCount}`,
      });
      setTitleEn("");
      setBodyEn("");
      setTitleAr("");
      setBodyAr("");
      await loadData(true);
    } catch (err: any) {
      setSendFeedback({
        type: "error",
        text: err?.message || "Failed to send broadcast.",
      });
    } finally {
      setSending(false);
    }
  };

  const handleRemoveDevice = async (id: string) => {
    setRemovingId(id);
    try {
      const res = await fetch(`/api/admin/notifications?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await loadData(true);
      }
    } finally {
      setRemovingId(null);
    }
  };

  const handlePruneUnresponsive = async () => {
    setPruning(true);
    try {
      const res = await fetch("/api/admin/notifications?pruneUnresponsive=true", {
        method: "DELETE",
      });
      if (res.ok) {
        await loadData(true);
      }
    } finally {
      setPruning(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border bg-white p-12 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="w-7 h-7 animate-spin text-hot-pink" />
          <p className="text-sm">Loading Push Notifications dashboard...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800 space-y-3">
        <p className="font-bold">Could not load Push Notifications dashboard</p>
        <p className="text-sm">{error}</p>
        <button
          type="button"
          onClick={() => loadData()}
          className="rounded-xl bg-red-700 text-white px-4 py-2 text-xs font-bold"
        >
          Retry
        </button>
      </div>
    );
  }

  const roleSummary = Object.entries(data.stats.roleCounts)
    .map(([r, c]) => `${r}: ${c}`)
    .join(" · ");

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-700 mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>PWA &amp; Web Push</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            {isAr ? "إشعارات الدفع (Push Notifications)" : "Push Notifications"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Send manual broadcasts, monitor on-device delivery health, and manage
            subscribed devices.
          </p>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => loadData(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-black/15 bg-white hover:bg-[#F6EDDD]/60 transition px-4 py-2.5 text-xs font-bold shadow-xs self-start"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
          <span>Refresh Live Data</span>
        </button>
      </div>

      {!data.configured && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">VAPID keys are not configured</p>
            <p className="text-xs mt-0.5">
              Set <code>NEXT_PUBLIC_VAPID_PUBLIC_KEY</code>,{" "}
              <code>VAPID_PRIVATE_KEY</code>, and <code>VAPID_SUBJECT</code> in
              your environment variables to enable Web Push sending.
            </p>
          </div>
        </div>
      )}

      {/* 1. Live Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase">
              Active Devices
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#F6EDDD] flex items-center justify-center">
              <Smartphone className="w-4 h-4 text-black" />
            </div>
          </div>
          <p className="text-3xl font-extrabold mt-2">{data.stats.activeDevices}</p>
          <p className="text-xs text-muted-foreground mt-1">
            {data.stats.unresponsiveCount > 0
              ? `${data.stats.unresponsiveCount} unresponsive`
              : "All endpoints healthy"}
          </p>
        </div>

        <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase">
              Total Subscribers
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#FF9ACC]/30 flex items-center justify-center">
              <Users className="w-4 h-4 text-black" />
            </div>
          </div>
          <p className="text-3xl font-extrabold mt-2">
            {data.stats.totalSubscribers}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Unique users &amp; guest visitors
          </p>
        </div>

        <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase">
              Registered Users
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center">
              <UserCheck className="w-4 h-4 text-emerald-800" />
            </div>
          </div>
          <p className="text-3xl font-extrabold mt-2">
            {data.stats.registeredUsers}
          </p>
          <p className="text-xs text-muted-foreground mt-1 truncate">
            {roleSummary || "No linked accounts yet"}
          </p>
        </div>

        <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase">
              Guests
            </span>
            <div className="w-9 h-9 rounded-xl bg-purple-100 flex items-center justify-center">
              <UserX className="w-4 h-4 text-purple-800" />
            </div>
          </div>
          <p className="text-3xl font-extrabold mt-2">{data.stats.guests}</p>
          <p className="text-xs text-muted-foreground mt-1">
            Auto-link when they sign in
          </p>
        </div>
      </div>

      {/* 2. Composer + 5. Admin's Own Device Card */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 rounded-2xl border border-black/10 bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-black text-[#FFFF32] flex items-center justify-center">
              <Send className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold">
                Send Manual Push Notification
              </h2>
              <p className="text-xs text-muted-foreground">
                Sent in batches of 25 with automatic on-device receipt &amp; click
                tracking.
              </p>
            </div>
          </div>

          <form onSubmit={handleSendBroadcast} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wide text-neutral-600">
                  Target Audience
                </label>
                <select
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  className="w-full rounded-xl border border-black/15 px-3 py-2.5 text-sm font-medium bg-white"
                >
                  <option value="all">All Subscribers (Registered + Guests)</option>
                  <option value="registered">Registered Users Only</option>
                  <option value="role:admin">Role: Admins</option>
                  <option value="role:moderator">Role: Moderators</option>
                  <option value="role:customer">Role: Customers</option>
                  <option value="guests">Guests Only</option>
                  <option value="email">Specific Email</option>
                </select>
              </div>

              {audience === "email" ? (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wide text-neutral-600">
                    User Email
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="reader@example.com"
                    value={targetEmail}
                    onChange={(e) => setTargetEmail(e.target.value)}
                    className="w-full rounded-xl border border-black/15 px-3 py-2.5 text-sm"
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wide text-neutral-600">
                    Click Target URL (Relative)
                  </label>
                  <input
                    type="text"
                    placeholder="/en/the-good-news/articles"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    className="w-full rounded-xl border border-black/15 px-3 py-2.5 text-sm font-mono"
                  />
                </div>
              )}
            </div>

            {audience === "email" && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wide text-neutral-600">
                  Click Target URL (Relative)
                </label>
                <input
                  type="text"
                  placeholder="/en/the-good-news/articles"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full rounded-xl border border-black/15 px-3 py-2.5 text-sm font-mono"
                />
              </div>
            )}

            {/* Quick URL presets */}
            <div className="flex flex-wrap gap-1.5">
              {URL_PRESETS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setUrl(p.value)}
                  className={`text-[11px] px-2.5 py-1 rounded-full border transition font-medium ${
                    url === p.value
                      ? "bg-black text-[#FFFF32] border-black"
                      : "bg-[#F6EDDD]/60 text-neutral-700 border-black/10 hover:bg-[#F6EDDD]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Bilingual Title & Body */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              <div className="space-y-3 rounded-xl border border-black/10 bg-neutral-50/70 p-3.5">
                <p className="text-xs font-bold text-neutral-700">
                  English Message
                </p>
                <input
                  type="text"
                  placeholder="Title (e.g. New Good Story is Live!)"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  maxLength={120}
                  className="w-full rounded-lg border border-black/15 px-3 py-2 text-sm"
                />
                <textarea
                  rows={3}
                  placeholder="Message body in English..."
                  value={bodyEn}
                  onChange={(e) => setBodyEn(e.target.value)}
                  maxLength={300}
                  className="w-full rounded-lg border border-black/15 px-3 py-2 text-sm resize-none"
                />
              </div>

              <div
                dir="rtl"
                className="space-y-3 rounded-xl border border-black/10 bg-neutral-50/70 p-3.5"
              >
                <p className="text-xs font-bold text-neutral-700">
                  الرسالة بالعربية (اختياري)
                </p>
                <input
                  type="text"
                  placeholder="العنوان (مثال: قصة حلوة جديدة دلوقتي!)"
                  value={titleAr}
                  onChange={(e) => setTitleAr(e.target.value)}
                  maxLength={120}
                  className="w-full rounded-lg border border-black/15 px-3 py-2 text-sm"
                />
                <textarea
                  rows={3}
                  placeholder="نص الإشعار بالعربية..."
                  value={bodyAr}
                  onChange={(e) => setBodyAr(e.target.value)}
                  maxLength={300}
                  className="w-full rounded-lg border border-black/15 px-3 py-2 text-sm resize-none"
                />
              </div>
            </div>

            {sendFeedback && (
              <div
                className={`rounded-xl px-4 py-3 text-xs font-semibold ${
                  sendFeedback.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-red-50 text-red-800 border border-red-200"
                }`}
              >
                {sendFeedback.text}
              </div>
            )}

            <button
              type="submit"
              disabled={sending || !data.configured}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-black text-[#FFFF32] hover:bg-neutral-800 disabled:opacity-50 transition px-5 py-3 text-sm font-bold shadow-sm"
            >
              {sending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>{sending ? "Sending Broadcast..." : "Send Push Notification"}</span>
            </button>
          </form>
        </div>

        {/* Admin's Own Device Card */}
        <div className="space-y-4">
          <DevicePushCard
            title="Admin's Own Device"
            description="Subscribe your own phone or desktop browser and test live push delivery immediately."
            onSubscriptionChanged={() => loadData(true)}
          />
          <div className="rounded-2xl border border-black/10 bg-white p-4 text-xs text-muted-foreground space-y-1.5">
            <p className="font-bold text-foreground">Delivery Health Legend</p>
            <p>
              <span className="font-semibold text-emerald-700">
                Verified on Device:
              </span>{" "}
              Service Worker confirmed receipt via <code>/api/push/ack</code>.
            </p>
            <p>
              <span className="font-semibold text-sky-700">Subscribed:</span>{" "}
              Active endpoint, awaiting first verified receipt.
            </p>
            <p>
              <span className="font-semibold text-amber-700">Unresponsive:</span>{" "}
              2+ consecutive pushes without on-device acknowledgement (candidate
              for pruning).
            </p>
          </div>
        </div>
      </div>

      {/* 3. Subscribed Devices & Delivery Health Table */}
      <div className="rounded-2xl border border-black/10 bg-white shadow-xs overflow-hidden">
        <div className="p-5 border-b border-black/5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Bell className="w-4 h-4 text-hot-pink" />
              <span>Subscribed Devices &amp; Delivery Health</span>
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {data.devices.length} active device subscription(s)
            </p>
          </div>

          <button
            type="button"
            disabled={pruning || data.stats.unresponsiveCount === 0}
            onClick={handlePruneUnresponsive}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:opacity-40 text-amber-900 px-3.5 py-2 text-xs font-bold transition self-start"
          >
            {pruning ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
            <span>
              Prune Unresponsive ({data.stats.unresponsiveCount})
            </span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-neutral-50 border-b border-black/5 text-neutral-600 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3 font-bold">Device</th>
                <th className="px-4 py-3 font-bold">Visitor ID</th>
                <th className="px-4 py-3 font-bold">Linked Account</th>
                <th className="px-4 py-3 font-bold">Last Sent</th>
                <th className="px-4 py-3 font-bold">Last Received</th>
                <th className="px-4 py-3 font-bold">Health Status</th>
                <th className="px-4 py-3 font-bold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {data.devices.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-muted-foreground"
                  >
                    No subscribed devices yet. Use the &ldquo;Admin&apos;s Own
                    Device&rdquo; card above to subscribe your device first!
                  </td>
                </tr>
              ) : (
                data.devices.map((dev) => (
                  <tr key={dev.id} className="hover:bg-neutral-50/60">
                    <td className="px-4 py-3">
                      <p className="font-bold text-foreground">
                        {dev.device.label}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {dev.device.deviceType} · {dev.language.toUpperCase()}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {dev.visitorId ? (
                        <code className="font-mono text-[11px] bg-neutral-100 px-2 py-1 rounded select-all break-all">
                          {dev.visitorId}
                        </code>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {dev.linkedAccount ? (
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="inline-block px-1.5 py-0.5 rounded bg-[#F6EDDD] border border-black/10 text-[10px] font-bold uppercase">
                              {dev.linkedAccount.role}
                            </span>
                            <span className="font-semibold text-foreground">
                              {dev.linkedAccount.name}
                            </span>
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            {dev.linkedAccount.email}
                          </p>
                        </div>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600 text-[11px] font-medium">
                          Guest (Not Linked)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                      {formatDateTime(dev.lastPushSentAt)}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                      {formatDateTime(dev.lastReceivedAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {dev.healthStatus === "Verified on Device" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-[11px]">
                          <CheckCircle2 className="w-3 h-3" />
                          Verified on Device
                        </span>
                      )}
                      {dev.healthStatus === "Subscribed" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-100 text-sky-800 font-semibold text-[11px]">
                          <Clock className="w-3 h-3" />
                          Subscribed
                        </span>
                      )}
                      {dev.healthStatus === "Unresponsive" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-semibold text-[11px]">
                          <AlertTriangle className="w-3 h-3" />
                          Unresponsive ({dev.unacknowledgedPushCount})
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={removingId === dev.id}
                        onClick={() => handleRemoveDevice(dev.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 px-2.5 py-1.5 text-[11px] font-bold transition"
                      >
                        {removingId === dev.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Trash2 className="w-3 h-3" />
                        )}
                        <span>Remove</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Recent Manual Broadcasts Table */}
      <div className="rounded-2xl border border-black/10 bg-white shadow-xs overflow-hidden">
        <div className="p-5 border-b border-black/5">
          <h2 className="text-lg font-extrabold">Recent Manual Broadcasts</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Track push server acceptance vs. verified on-device Service Worker
            acknowledgements and clicks.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-neutral-50 border-b border-black/5 text-neutral-600 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3 font-bold">Date</th>
                <th className="px-4 py-3 font-bold">Title / Body</th>
                <th className="px-4 py-3 font-bold">Audience</th>
                <th className="px-4 py-3 font-bold text-center">
                  Push Server Accepted
                </th>
                <th className="px-4 py-3 font-bold text-center">
                  Received on Device (SW Ack)
                </th>
                <th className="px-4 py-3 font-bold text-center">
                  Expired Removed
                </th>
                <th className="px-4 py-3 font-bold text-center">Clicked</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {data.broadcasts.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    No manual broadcasts sent yet.
                  </td>
                </tr>
              ) : (
                data.broadcasts.map((b) => (
                  <tr key={b.id} className="hover:bg-neutral-50/60">
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                      {formatDateTime(b.createdAt)}
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <p className="font-bold text-foreground truncate">
                        {b.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground line-clamp-2">
                        {b.body}
                      </p>
                      <code className="text-[10px] text-purple-700">{b.url}</code>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-full bg-[#F6EDDD] border border-black/10 font-semibold text-[11px]">
                        {b.audience}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-foreground">
                      {b.deliveredCount}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-emerald-700">
                      {b.receivedCount}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-amber-700">
                      {b.expiredRemovedCount}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-purple-700">
                      {b.clickedCount}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. Push Activity & Cleanup Logs */}
      <div className="rounded-2xl border border-black/10 bg-white shadow-xs overflow-hidden">
        <div className="p-5 border-b border-black/5">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <Activity className="w-4 h-4 text-purple-700" />
            <span>Push Activity &amp; Cleanup Logs</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Last 40 subscription lifecycle, sync, expiration, and broadcast
            events.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-neutral-50 border-b border-black/5 text-neutral-600 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3 font-bold">Time</th>
                <th className="px-4 py-3 font-bold">Event</th>
                <th className="px-4 py-3 font-bold">Visitor ID</th>
                <th className="px-4 py-3 font-bold">Linked Email</th>
                <th className="px-4 py-3 font-bold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {data.logs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    No activity logs recorded yet.
                  </td>
                </tr>
              ) : (
                data.logs.map((log) => (
                  <tr key={log.id} className="hover:bg-neutral-50/60">
                    <td className="px-4 py-2.5 whitespace-nowrap text-muted-foreground">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                          log.type === "SUBSCRIPTION_CREATED"
                            ? "bg-emerald-100 text-emerald-800"
                            : log.type === "SUBSCRIPTION_SYNCED"
                            ? "bg-sky-100 text-sky-800"
                            : log.type === "SUBSCRIPTION_EXPIRED"
                            ? "bg-amber-100 text-amber-900"
                            : log.type === "SUBSCRIPTION_REMOVED"
                            ? "bg-red-100 text-red-800"
                            : "bg-purple-100 text-purple-800"
                        }`}
                      >
                        {log.type}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      {log.visitorId ? (
                        <code className="font-mono text-[11px] bg-neutral-100 px-1.5 py-0.5 rounded select-all">
                          {log.visitorId}
                        </code>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-foreground">
                      {log.userEmail || (
                        <span className="text-muted-foreground">Guest</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      {log.type === "ADMIN_BROADCAST"
                        ? `${log.title || "Broadcast"} (${log.audience || "all"}) — accepted: ${log.deliveredCount}`
                        : log.reason || "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
