"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useLocale } from "next-intl";
import {
  Bell,
  ShieldCheck,
  ArrowLeft,
  Loader2,
  Lock,
  KeyRound,
  Users,
  DollarSign,
  History,
} from "lucide-react";

interface UserAccess {
  userId: string;
  email: string;
  name: string;
  role: string;
  roleLabel: string;
  permissions: string[];
  hasAnyDashboardAccess: boolean;
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const isAr = locale === "ar";

  const [access, setAccess] = useState<UserAccess | null>(null);
  const [accessLoading, setAccessLoading] = useState(true);
  const [activeDeviceCount, setActiveDeviceCount] = useState<number | null>(
    null
  );

  const loadAccess = useCallback(async () => {
    if (!session?.user?.id) {
      setAccess(null);
      setAccessLoading(false);
      return;
    }
    try {
      const res = await fetch("/api/admin/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setAccess(data);
      } else {
        setAccess(null);
      }
    } catch {
      setAccess(null);
    } finally {
      setAccessLoading(false);
    }
  }, [session?.user?.id]);

  useEffect(() => {
    if (status === "loading") return;
    loadAccess();
    const onAccessUpdated = () => loadAccess();
    window.addEventListener("tgn-admin-access-updated", onAccessUpdated);
    return () =>
      window.removeEventListener("tgn-admin-access-updated", onAccessUpdated);
  }, [status, loadAccess]);

  const canViewNotifications =
    access?.role === "ceo" ||
    access?.permissions?.includes("notifications:view");

  const fetchBadgeCount = useCallback(async () => {
    if (!canViewNotifications) return;
    try {
      const res = await fetch("/api/admin/notifications", {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setActiveDeviceCount(
          typeof data?.stats?.activeDevices === "number"
            ? data.stats.activeDevices
            : 0
        );
      }
    } catch {
      // ignore
    }
  }, [canViewNotifications]);

  useEffect(() => {
    fetchBadgeCount();
    const handler = () => fetchBadgeCount();
    window.addEventListener("tgn-admin-push-updated", handler);
    return () => window.removeEventListener("tgn-admin-push-updated", handler);
  }, [fetchBadgeCount]);

  if (status === "loading" || accessLoading) {
    return (
      <div className="min-h-screen pt-32 pb-16 flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin text-hot-pink" />
          <p className="text-sm font-medium">Loading Dashboard...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen pt-32 pb-16 flex items-center justify-center bg-background px-4">
        <div className="max-w-md w-full rounded-2xl border bg-card p-8 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-[#F6EDDD] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6 text-black" />
          </div>
          <h1 className="text-xl font-bold">Sign In Required</h1>
          <p className="text-sm text-muted-foreground">
            Please sign in with an authorized team account to access the
            dashboard.
          </p>
          <button
            type="button"
            onClick={() => router.push(`/${locale}/auth/login`)}
            className="inline-flex items-center justify-center rounded-xl bg-black text-[#FFFF32] px-5 py-2.5 text-sm font-bold hover:bg-neutral-800 transition"
          >
            Go to Sign In
          </button>
        </div>
      </div>
    );
  }

  if (!access || !access.hasAnyDashboardAccess) {
    return (
      <div className="min-h-screen pt-32 pb-16 flex items-center justify-center bg-background px-4">
        <div className="max-w-md w-full rounded-2xl border bg-card p-8 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-red-100 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6 text-red-700" />
          </div>
          <h1 className="text-xl font-bold">Access Denied</h1>
          <p className="text-sm text-muted-foreground">
            Your account ({session.user?.email}) does not have permission to
            access the dashboard. Contact the CEO to request access.
          </p>
          <Link
            href={`/${locale}`}
            className="inline-flex items-center justify-center rounded-xl border px-5 py-2.5 text-sm font-semibold hover:bg-muted transition"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const hasPerm = (perm: string) =>
    access.role === "ceo" || access.permissions.includes(perm);

  const navItems = [
    {
      href: `/${locale}/admin/notifications`,
      label: isAr ? "إشعارات الدفع (Push)" : "Push Notifications",
      icon: Bell,
      badge: activeDeviceCount,
      visible: hasPerm("notifications:view"),
    },
    {
      href: `/${locale}/admin/finance`,
      label: isAr ? "المالية (الورش)" : "Finance (Workshops)",
      icon: DollarSign,
      badge: null,
      visible: hasPerm("finance:view"),
    },
    {
      href: `/${locale}/admin/roles`,
      label: isAr ? "الأدوار والصلاحيات" : "Roles & Permissions",
      icon: KeyRound,
      badge: null,
      visible: hasPerm("roles:manage"),
    },
    {
      href: `/${locale}/admin/users`,
      label: isAr ? "الفريق والصلاحيات" : "Team & Access",
      icon: Users,
      badge: null,
      visible: hasPerm("users:view"),
    },
    {
      href: `/${locale}/admin/logs`,
      label: isAr ? "سجل التعديلات" : "Audit Logs",
      icon: History,
      badge: null,
      visible: hasPerm("audit:view"),
    },
  ].filter((item) => item.visible);

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className="min-h-screen pt-28 pb-16 bg-neutral-50/70"
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Admin Sidebar */}
          <aside className="w-full lg:w-64 shrink-0">
            <div className="sticky top-28 rounded-2xl border border-black/10 bg-white p-4 shadow-sm space-y-4">
              <div className="flex items-center gap-3 pb-3 border-b border-black/5">
                <div className="w-10 h-10 rounded-xl bg-[#F6EDDD] border border-black/10 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-black" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    {access.roleLabel}
                  </p>
                  <h2 className="text-sm font-extrabold truncate">
                    {access.name}
                  </h2>
                </div>
              </div>

              <nav className="space-y-1.5">
                {navItems.length === 0 ? (
                  <p className="text-xs text-muted-foreground px-2 py-3">
                    {isAr
                      ? "لا توجد تبويبات متاحة لدورك حالياً."
                      : "No tabs assigned to your role yet."}
                  </p>
                ) : (
                  navItems.map((item) => {
                    const Icon = item.icon;
                    const active = pathname?.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                          active
                            ? "bg-[#F6EDDD] text-black border border-black/15 shadow-xs"
                            : "text-neutral-700 hover:bg-neutral-100"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badge !== null && (
                          <span className="inline-flex items-center justify-center min-w-[1.5rem] h-6 px-2 rounded-full bg-black text-[#FFFF32] text-xs font-bold">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })
                )}
              </nav>

              <div className="pt-3 border-t border-black/5">
                <Link
                  href={`/${locale}`}
                  className="flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground transition px-2 py-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{isAr ? "العودة للموقع" : "Back to Website"}</span>
                </Link>
              </div>
            </div>
          </aside>

          {/* Main Admin Content */}
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </div>
    </div>
  );
}
