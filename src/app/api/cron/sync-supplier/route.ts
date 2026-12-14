import { NextRequest, NextResponse } from "next/server";
import { getBrasiliaNow, getLastSupplierSync, syncSupplierPrices } from "@/lib/supplier-sync";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const force = request.nextUrl.searchParams.get("force") === "1";
  const lastSync = getLastSupplierSync();
  const brt = getBrasiliaNow();

  // Daily 12:00 BRT schedule:
  // Run if forced, OR if never synced yet, OR if current BRT hour >= 12 and we haven't synced today (BRT) yet.
  const alreadySyncedToday = Boolean(lastSync?.success && lastSync?.brasiliaDate === brt.dateStr);
  const shouldRunNow = force || !lastSync?.lastSuccessfulAt || (brt.hour >= 12 && !alreadySyncedToday);

  if (!shouldRunNow) {
    return NextResponse.json({
      success: true,
      skipped: true,
      schedule: "Diário às 12:00 (Horário de Brasília)",
      brasiliaTime: `${brt.dateStr} ${String(brt.hour).padStart(2, "0")}:${String(brt.minute).padStart(2, "0")}`,
      lastSync,
    });
  }

  const result = await syncSupplierPrices();
  return NextResponse.json(result, { status: result.success ? 200 : 503 });
}
