import { NextResponse } from "next/server";
import { connectToDatabase } from "@/utils/mongodb";
import WorkshopModel from "@/app/modals/workshopModel";
import WorkshopAttendanceRequestModel from "@/app/modals/workshopAttendanceRequestModel";
import { expireStaleWorkshopPayments } from "@/lib/workshops/expire-stale-payments";

export async function GET() {
  try {
    await connectToDatabase();

    // Lazily expire stale Kashier sessions before counting pending requests (throttled to every 2m)
    await expireStaleWorkshopPayments().catch((err) =>
      console.warn("[Workshops GET] Lazy expire error:", err)
    );

    const workshops = await WorkshopModel.find({ status: { $in: ["active", "coming soon"] } }).sort({ createdAt: -1 }).lean();
    
    // Fetch counts of pending "available" requests for each workshop
    const workshopsWithPending = await Promise.all(
      workshops.map(async (ws: any) => {
        const pendingCount = await WorkshopAttendanceRequestModel.countDocuments({
          workshopId: ws._id,
          status: "pending",
          type: "available"
        });
        return { ...ws, pendingRequests: pendingCount };
      })
    );

    return NextResponse.json({ success: true, data: workshopsWithPending });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
