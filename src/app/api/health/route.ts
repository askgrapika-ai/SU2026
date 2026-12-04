import { NextResponse } from "next/server";
import { getPersistenceStatus } from "@/lib/persistence/cloud-store";
import { ensureAppStateHydrated } from "@/lib/persistence/state-sync";
import { getRegistrationStats } from "@/lib/registrations/store";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureAppStateHydrated();
  const persistence = getPersistenceStatus();
  const regStats = getRegistrationStats();

  return NextResponse.json({
    ok: true,
    timestamp: new Date().toISOString(),
    persistence,
    counts: {
      registrations: regStats.totalRegistrations,
      preRegistrations: regStats.preRegistrations,
      spotRegistrations: regStats.spotRegistrations,
    },
  });
}
