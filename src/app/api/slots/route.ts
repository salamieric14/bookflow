import { NextRequest, NextResponse } from "next/server";
import { ALL_TIME_SLOTS, getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date");
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: "Valid YYYY-MM-DD date parameter is required." },
      { status: 400 }
    );
  }

  const db = getDb();
  const booked = db
    .prepare(
      "SELECT time_slot FROM bookings WHERE booking_date = ? AND status != 'CANCELLED'"
    )
    .all(date) as unknown as { time_slot: string }[];

  const taken = new Set(booked.map((b) => b.time_slot));
  const slots = ALL_TIME_SLOTS.map((time) => ({
    time,
    available: !taken.has(time),
  }));

  return NextResponse.json({ date, slots });
}
