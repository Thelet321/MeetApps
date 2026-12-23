import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const RETENTION_DAYS = 7;

/**
 * Weekly cron (see vercel.json): deletes error-log entries older than a week,
 * so the log keeps recent errors for diagnosis without growing forever.
 *
 * Calling it by hand is harmless — it only ever removes entries that are
 * already past retention — but if CRON_SECRET is configured in Vercel, Vercel
 * sends it as a bearer token and we require it.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const { count } = await prisma.errorLog.deleteMany({ where: { createdAt: { lt: cutoff } } });
  return NextResponse.json({ deleted: count });
}
