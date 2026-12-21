import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { ConnectDB } from "@/app/config/db";
import { requirePermission } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requirePermission("finance:view");
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await ConnectDB();

    // Safely query collection counts without breaking if optional models aren't registered yet
    const db = mongoose.connection.db;
    const countSafe = async (collectionName: string) => {
      try {
        if (!db) return 0;
        const exists = await db
          .listCollections({ name: collectionName })
          .toArray();
        if (!exists.length) return 0;
        return await db.collection(collectionName).countDocuments();
      } catch {
        return 0;
      }
    };

    const [workshopsCount, attendanceRequestsCount, packageRequestsCount] =
      await Promise.all([
        countSafe("workshops"),
        countSafe("workshopattendancerequests"),
        countSafe("workshoppackagerequests"),
      ]);

    return NextResponse.json({
      canExport:
        auth.access.role === "ceo" ||
        auth.access.permissions.includes("finance:export"),
      summary: {
        workshopsCount,
        attendanceRequestsCount,
        packageRequestsCount,
        status: "placeholder",
      },
    });
  } catch (error) {
    console.error("GET /api/admin/finance error:", error);
    return NextResponse.json(
      { error: "Failed to load finance overview" },
      { status: 500 }
    );
  }
}
