import { NextResponse } from "next/server";
import { getCurrentUserAccess } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const access = await getCurrentUserAccess();
    if (!access) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(access);
  } catch (error) {
    console.error("GET /api/admin/me error:", error);
    return NextResponse.json(
      { error: "Failed to load user access" },
      { status: 500 }
    );
  }
}
