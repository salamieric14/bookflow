import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

export interface ServiceRow {
  id: string;
  title: string;
  category: string;
  description: string;
  duration_min: number;
  price_usd: number;
  active: number;
}

export interface BookingRow {
  id: string;
  confirmation_code: string;
  service_id: string;
  service_title: string;
  customer_name: string;
  customer_email: string;
  booking_date: string;
  time_slot: string;
  amount_usd: number;
  status: "CONFIRMED" | "COMPLETED" | "CANCELLED";
  notes: string;
  created_at: string;
}

export const ALL_TIME_SLOTS = [
  "09:00",
  "10:30",
  "12:00",
  "14:00",
  "15:30",
  "17:00",
];

let dbInstance: DatabaseSync | null = null;

function resolveDbPath(): string {
  const localDir = path.join(process.cwd(), "data");
  try {
    fs.mkdirSync(localDir, { recursive: true });
    return path.join(localDir, "bookflow.db");
  } catch {
    return "/tmp/bookflow.db";
  }
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  const db = new DatabaseSync(resolveDbPath());

  db.exec(`
    CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      duration_min INTEGER NOT NULL,
      price_usd INTEGER NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      confirmation_code TEXT NOT NULL UNIQUE,
      service_id TEXT NOT NULL,
      service_title TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      booking_date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      amount_usd INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('CONFIRMED', 'COMPLETED', 'CANCELLED')),
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);

  const count = db
    .prepare("SELECT COUNT(*) as c FROM services")
    .get() as { c: number };

  if (count.c === 0) {
    seed(db);
  }

  dbInstance = db;
  return db;
}

function seed(db: DatabaseSync) {
  const insertService = db.prepare(
    "INSERT INTO services (id, title, category, description, duration_min, price_usd, active) VALUES (?, ?, ?, ?, ?, ?, 1)"
  );

  insertService.run(
    "srv_01",
    "Full-Stack MVP Architecture Session",
    "Engineering",
    "60-minute deep dive into your product roadmap, database schema, auth model, and deployment plan.",
    60,
    149
  );
  insertService.run(
    "srv_02",
    "Security & Auth Hardening Audit",
    "Cybersecurity",
    "Hands-on review of OWASP Top 10 risks, RBAC enforcement, session cookies, and API rate limiting.",
    90,
    249
  );
  insertService.run(
    "srv_03",
    "Next.js & API Performance Sprint",
    "Optimization",
    "Bottleneck profiling, Core Web Vitals tuning, SQL query indexing, and caching strategy.",
    60,
    189
  );
  insertService.run(
    "srv_04",
    "Production Launch & CI/CD Setup",
    "DevOps",
    "End-to-end Vercel, PostgreSQL/Supabase, environment secrets, and automated GitHub deployment.",
    45,
    129
  );

  const today = new Date().toISOString().slice(0, 10);
  const insertBooking = db.prepare(
    "INSERT INTO bookings (id, confirmation_code, service_id, service_title, customer_name, customer_email, booking_date, time_slot, amount_usd, status, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );

  insertBooking.run(
    "bkg_01",
    "BF-2026-4812",
    "srv_01",
    "Full-Stack MVP Architecture Session",
    "Jordan Blake",
    "jordan@northstar.io",
    today,
    "10:30",
    149,
    "CONFIRMED",
    "Launching a B2B SaaS analytics dashboard in Q1.",
    new Date().toISOString()
  );
  insertBooking.run(
    "bkg_02",
    "BF-2026-4819",
    "srv_02",
    "Security & Auth Hardening Audit",
    "Priya Nair",
    "priya@medvault.health",
    today,
    "14:00",
    249,
    "COMPLETED",
    "Need RLS policy and JWT expiry review before beta.",
    new Date().toISOString()
  );
}
