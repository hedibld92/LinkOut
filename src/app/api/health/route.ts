import { NextResponse } from "next/server";
import { checkDatabaseConnection } from "@/lib/storage";

export async function GET() {
  const db = await checkDatabaseConnection();

  return NextResponse.json({
    ok: db.ok,
    storage: db.mode,
    database: db.ok ? "connected" : "error",
    hint: db.error,
  });
}
