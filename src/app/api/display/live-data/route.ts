import { NextRequest, NextResponse } from "next/server";
import { getPublicDisplayData } from "@/lib/display/store";
import { ensureAppStateHydrated } from "@/lib/persistence/state-sync";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    await ensureAppStateHydrated();
    const { searchParams } = new URL(request.url);
    const dayParam = searchParams.get("day");
    let day: (1 | 2 | 3) | undefined;
    if (dayParam === "1" || dayParam === "2" || dayParam === "3") {
      day = parseInt(dayParam, 10) as 1 | 2 | 3;
    }

    const payload = getPublicDisplayData(day);

    return NextResponse.json(payload, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    });
  } catch (error: any) {
    console.error("Error generating public live display payload:", error);
    return NextResponse.json(
      { error: "Failed to compile live display data", message: error?.message || "Unknown error" },
      { status: 500 }
    );
  }
}
