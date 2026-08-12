import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const payment = await prisma.payment.findUnique({
    where: { id },
    select: { id: true, status: true, punchCardId: true },
  });

  if (!payment) {
    return NextResponse.json({ error: "התשלום לא נמצא" }, { status: 404 });
  }

  const resolved = payment.status !== "PENDING";
  return NextResponse.json({ ...payment, resolved, success: payment.status === "COMPLETED" });
}
