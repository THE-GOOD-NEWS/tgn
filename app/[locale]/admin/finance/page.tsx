"use client";

import React, { useEffect, useState } from "react";
import {
  DollarSign,
  Loader2,
  AlertTriangle,
  CalendarCheck,
  Package,
  GraduationCap,
  Clock,
} from "lucide-react";

interface FinanceResponse {
  canExport: boolean;
  summary: {
    workshopsCount: number;
    attendanceRequestsCount: number;
    packageRequestsCount: number;
    status: string;
  };
}

export default function AdminFinancePage() {
  const [data, setData] = useState<FinanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/finance", { cache: "no-store" });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json?.error || "Access denied");
        }
        setData(json);
      } catch (err: any) {
        setError(err?.message || "Failed to load finance overview");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="rounded-2xl border bg-white p-12 flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-hot-pink" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800 space-y-2">
        <p className="font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          Access Restricted
        </p>
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1">
          <Clock className="w-3.5 h-3.5" />
          <span>Ready for Workshops Reports</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2">
          <DollarSign className="w-6 h-6 text-emerald-700" />
          <span>Finance (Workshops)</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Protected by <code>finance:view</code>. The CEO can grant or revoke
          access for any role or individual from Roles &amp; Permissions.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase">
              Workshops
            </span>
            <GraduationCap className="w-4 h-4 text-purple-700" />
          </div>
          <p className="text-3xl font-extrabold mt-2">
            {data.summary.workshopsCount}
          </p>
        </div>

        <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase">
              Attendance Requests
            </span>
            <CalendarCheck className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-3xl font-extrabold mt-2">
            {data.summary.attendanceRequestsCount}
          </p>
        </div>

        <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase">
              Package Requests
            </span>
            <Package className="w-4 h-4 text-amber-700" />
          </div>
          <p className="text-3xl font-extrabold mt-2">
            {data.summary.packageRequestsCount}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-dashed border-black/20 bg-[#F6EDDD]/50 p-8 text-center space-y-2">
        <p className="text-base font-extrabold text-foreground">
          Workshops Revenue &amp; Financial Reports Coming Soon
        </p>
        <p className="text-xs text-muted-foreground max-w-md mx-auto">
          This tab is wired to the dynamic permission system (`finance:view` /
          `finance:export`). Detailed revenue charts, payout logs, and CSV
          exports for <code>/workshops</code> can be plugged directly into{" "}
          <code>/api/admin/finance</code>.
        </p>
      </div>
    </div>
  );
}
