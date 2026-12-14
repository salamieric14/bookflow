import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ALL_TIME_SLOTS, getDb, type BookingRow, type ServiceRow } from "@/lib/db";
import { checkRateLimit } from "@/lib/rateLimit";

const createBookingSchema = z.object({
  serviceId: z.string().min(1),
  customerName: z.string().min(2).max(80),
  customerEmail: z.string().email(),
  bookingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().refine((v) => ALL_TIME_SLOTS.includes(v), "Invalid time slot"),
  notes: z.string().max(300).optional().default(""),
});

const patchBookingSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["CONFIRMED", "COMPLETED", "CANCELLED"]),
});

export async function GET() {
  const db = getDb();
  const bookings = db
    .prepare("SELECT * FROM bookings ORDER BY created_at DESC")
    .all() as unknown as BookingRow[];
  return NextResponse.json({ bookings });
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Too many booking requests. Please wait a minute and retry." },
      { status: 429 }
    );
  }

  const parsed = createBookingSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check your booking details and try again." },
      { status: 400 }
    );
  }

  const db = getDb();
  // Server-side price lookup (prevents client price tampering)
  const service = db
    .prepare("SELECT * FROM services WHERE id = ? AND active = 1")
    .get(parsed.data.serviceId) as unknown as ServiceRow | undefined;

  if (!service) {
    return NextResponse.json(
      { error: "Selected service is no longer available." },
      { status: 404 }
    );
  }

  // Conflict-free slot check (prevents double-booking)
  const conflict = db
    .prepare(
      "SELECT id FROM bookings WHERE booking_date = ? AND time_slot = ? AND status != 'CANCELLED'"
    )
    .get(parsed.data.bookingDate, parsed.data.timeSlot) as
    | { id: string }
    | undefined;

  if (conflict) {
    return NextResponse.json(
      { error: "That time slot was just booked. Please pick another time." },
      { status: 409 }
    );
  }

  const id = `bkg_${crypto.randomBytes(4).toString("hex")}`;
  const code = `BF-2026-${crypto.randomInt(1000, 9999)}`;
  const now = new Date().toISOString();

  db.prepare(
    "INSERT INTO bookings (id, confirmation_code, service_id, service_title, customer_name, customer_email, booking_date, time_slot, amount_usd, status, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'CONFIRMED', ?, ?)"
  ).run(
    id,
    code,
    service.id,
    service.title,
    parsed.data.customerName.trim(),
    parsed.data.customerEmail.trim().toLowerCase(),
    parsed.data.bookingDate,
    parsed.data.timeSlot,
    service.price_usd,
    parsed.data.notes.trim(),
    now
  );

  const booking = db
    .prepare("SELECT * FROM bookings WHERE id = ?")
    .get(id) as unknown as BookingRow;
  return NextResponse.json({ booking }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const parsed = patchBookingSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid booking status update." },
      { status: 400 }
    );
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM bookings WHERE id = ?")
    .get(parsed.data.id) as { id: string } | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  db.prepare("UPDATE bookings SET status = ? WHERE id = ?").run(
    parsed.data.status,
    parsed.data.id
  );
  return NextResponse.json({ ok: true });
}
