import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, type ServiceRow } from "@/lib/db";

const createServiceSchema = z.object({
  title: z.string().min(3).max(80),
  category: z.string().min(2).max(40),
  description: z.string().min(10).max(240),
  durationMin: z.number().int().min(15).max(240),
  priceUsd: z.number().int().min(10).max(10000),
});

export async function GET() {
  const db = getDb();
  const services = db
    .prepare("SELECT * FROM services WHERE active = 1 ORDER BY price_usd ASC")
    .all() as unknown as ServiceRow[];
  return NextResponse.json({ services });
}

export async function POST(req: NextRequest) {
  const parsed = createServiceSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please provide valid service details." },
      { status: 400 }
    );
  }

  const db = getDb();
  const id = `srv_${crypto.randomBytes(4).toString("hex")}`;
  db.prepare(
    "INSERT INTO services (id, title, category, description, duration_min, price_usd, active) VALUES (?, ?, ?, ?, ?, ?, 1)"
  ).run(
    id,
    parsed.data.title.trim(),
    parsed.data.category.trim(),
    parsed.data.description.trim(),
    parsed.data.durationMin,
    parsed.data.priceUsd
  );

  const service = db
    .prepare("SELECT * FROM services WHERE id = ?")
    .get(id) as unknown as ServiceRow;
  return NextResponse.json({ service }, { status: 201 });
}
