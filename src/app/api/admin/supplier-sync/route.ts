import { NextResponse } from "next/server";
import { getLastSupplierSync, syncSupplierPrices } from "@/lib/supplier-sync";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    success: true,
    lastSync: getLastSupplierSync() || null,
    manualMode: false,
    schedule: "Diário às 12:00 (Horário de Brasília)",
  });
}

export async function POST() {
  const result = await syncSupplierPrices();
  return NextResponse.json(result, { status: result.success ? 200 : 503 });
}
