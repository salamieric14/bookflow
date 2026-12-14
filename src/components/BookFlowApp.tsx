"use client";

import { useState, useEffect, useCallback, type FormEvent } from "react";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import {
  Calendar,
  Clock,
  CheckCircle2,
  Sparkles,
  Sun,
  Moon,
  LayoutDashboard,
  Store,
  Plus,
  AlertTriangle,
  ShieldCheck,
  DollarSign,
} from "lucide-react";

interface Service {
  id: string;
  title: string;
  category: string;
  description: string;
  duration_min: number;
  price_usd: number;
}

interface Slot {
  time: string;
  available: boolean;
}

interface Booking {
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

const APPLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function BookFlowApp() {
  const [dark, setDark] = useState(false);
  const [mode, setMode] = useState<"storefront" | "admin">("storefront");
  const [services, setServices] = useState<Service[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<Booking | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  // Admin new service form
  const [srvTitle, setSrvTitle] = useState("");
  const [srvCat, setSrvCat] = useState("Engineering");
  const [srvDesc, setSrvDesc] = useState("");
  const [srvDuration, setSrvDuration] = useState("60");
  const [srvPrice, setSrvPrice] = useState("199");

  useEffect(() => {
    const saved = window.localStorage.getItem("bf-theme");
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    const isDark = saved ? saved === "dark" : prefersDark;
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  function toggleTheme() {
    setDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      window.localStorage.setItem("bf-theme", next ? "dark" : "light");
      return next;
    });
  }

  const loadData = useCallback(async () => {
    const [sRes, bRes] = await Promise.all([
      fetch("/api/services"),
      fetch("/api/bookings"),
    ]);
    if (sRes.ok) {
      const list = (await sRes.json()).services as Service[];
      setServices(list);
      setSelectedService((prev) => prev ?? list[0] ?? null);
    }
    if (bRes.ok) {
      setBookings((await bRes.json()).bookings);
    }
  }, []);

  const loadSlots = useCallback(async (targetDate: string) => {
    const res = await fetch(`/api/slots?date=${targetDate}`);
    if (res.ok) {
      const data = await res.json();
      setSlots(data.slots);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    loadSlots(date);
    setSelectedSlot("");
  }, [date, loadSlots]);

  async function handleBook(e: FormEvent) {
    e.preventDefault();
    if (!selectedService || !selectedSlot) {
      setErrorMsg("Please select both a service and an available time slot.");
      return;
    }
    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: selectedService.id,
          customerName,
          customerEmail,
          bookingDate: date,
          timeSlot: selectedSlot,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not complete booking.");
        await loadSlots(date);
        return;
      }
      setReceipt(data.booking);
      setCustomerName("");
      setCustomerEmail("");
      setNotes("");
      setSelectedSlot("");
      await Promise.all([loadData(), loadSlots(date)]);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleBookingStatus(id: string, status: Booking["status"]) {
    const res = await fetch("/api/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      await Promise.all([loadData(), loadSlots(date)]);
    }
  }

  async function handleAddService(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: srvTitle,
        category: srvCat,
        description: srvDesc,
        durationMin: Number(srvDuration),
        priceUsd: Number(srvPrice),
      }),
    });
    if (res.ok) {
      setSrvTitle("");
      setSrvDesc("");
      await loadData();
    }
  }

  const confirmedRevenue = bookings
    .filter((b) => b.status !== "CANCELLED")
    .reduce((sum, b) => sum + b.amount_usd, 0);
  const upcomingCount = bookings.filter((b) => b.status === "CONFIRMED").length;
  const completedCount = bookings.filter((b) => b.status === "COMPLETED").length;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f] transition-colors duration-300 dark:bg-[#0b0d12] dark:text-white">
        {/* Frosted Apple Navbar */}
        <header className="sticky top-0 z-40 border-b border-black/[0.07] bg-white/75 backdrop-blur-2xl transition-colors duration-300 dark:border-white/[0.08] dark:bg-[#11141d]/80">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0071e3] text-white shadow-sm">
                <Calendar className="h-4 w-4" />
              </span>
              <div>
                <span className="block text-sm font-semibold">BookFlow</span>
                <span className="block text-[11px] text-[#6e6e73] dark:text-[#a1a1a6]">
                  Booking &amp; Commerce Platform
                </span>
              </div>
            </div>

            <div className="relative inline-flex rounded-full bg-[#e8e8ed] p-1 dark:bg-[#1a1e2a]">
              {[
                { id: "storefront", label: "Storefront", icon: Store },
                { id: "admin", label: "Admin Ops", icon: LayoutDashboard },
              ].map((item) => {
                const Icon = item.icon;
                const active = mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMode(item.id as typeof mode)}
                    className={`relative z-10 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "text-[#1d1d1f] dark:text-white"
                        : "text-[#6e6e73] dark:text-[#a1a1a6]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="bf-mode-pill"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="absolute inset-0 -z-10 rounded-full bg-white shadow-sm dark:bg-[#2a3042]"
                      />
                    )}
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={toggleTheme}
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-3 text-xs font-semibold text-[#1d1d1f] shadow-sm dark:border-white/[0.12] dark:bg-white/[0.08] dark:text-white"
            >
              {dark ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  Light
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[#0071e3]" />
                  Dark
                </>
              )}
            </motion.button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <AnimatePresence mode="wait">
            {mode === "storefront" ? (
              <motion.div
                key="mode-storefront"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3, ease: APPLE_EASE }}
              >
                <div className="max-w-2xl">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3]/10 px-3 py-1 text-xs font-semibold text-[#0071e3] dark:bg-[#0071e3]/20 dark:text-[#66b2ff]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Server-Verified Pricing &amp; Conflict-Free Scheduling
                  </span>
                  <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-5xl">
                    Book a session in seconds.
                  </h1>
                  <p className="mt-2.5 text-base text-[#6e6e73] dark:text-[#a1a1a6]">
                    Pick a service, choose a live available time slot, and
                    receive instant confirmation. Double-booking is prevented at
                    the API level.
                  </p>
                </div>

                {/* Animated Receipt Banner */}
                <AnimatePresence>
                  {receipt && (
                    <motion.div
                      initial={{ opacity: 0, y: -12, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.3, ease: APPLE_EASE }}
                      className="mt-6 rounded-3xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-5 w-5" />
                          Booking Confirmed — {receipt.confirmation_code}
                        </div>
                        <button
                          type="button"
                          onClick={() => setReceipt(null)}
                          className="text-xs underline opacity-75"
                        >
                          Dismiss
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs text-[#424245] dark:text-[#d1d1d6]">
                        {receipt.service_title} for {receipt.customer_name} on{" "}
                        <strong>{receipt.booking_date}</strong> at{" "}
                        <strong>{receipt.time_slot}</strong> · Server-verified
                        total: <strong>${receipt.amount_usd}</strong>.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="mt-8 grid gap-6 lg:grid-cols-5">
                  {/* Service Catalog */}
                  <div className="space-y-3 lg:col-span-3">
                    {services.map((srv, idx) => {
                      const isSelected = selectedService?.id === srv.id;
                      return (
                        <motion.button
                          key={srv.id}
                          type="button"
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            delay: idx * 0.05,
                            duration: 0.35,
                            ease: APPLE_EASE,
                          }}
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.99 }}
                          onClick={() => setSelectedService(srv)}
                          className={`w-full rounded-[24px] border p-5 text-left transition-all ${
                            isSelected
                              ? "border-[#0071e3] bg-white shadow-[0_12px_30px_-14px_rgba(0,113,227,0.3)] ring-1 ring-[#0071e3] dark:bg-[#161b28]"
                              : "border-black/[0.06] bg-white/90 hover:border-black/[0.14] dark:border-white/[0.08] dark:bg-[#141720]"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#f5f5f7] px-2.5 py-0.5 text-[11px] font-semibold text-[#6e6e73] dark:bg-white/[0.08] dark:text-[#a1a1a6]">
                                <Sparkles className="h-3 w-3 text-[#0071e3]" />
                                {srv.category}
                              </span>
                              <h2 className="mt-2 text-base font-semibold">
                                {srv.title}
                              </h2>
                              <p className="mt-1 text-xs leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
                                {srv.description}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <span className="block text-xl font-semibold">
                                ${srv.price_usd}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] text-[#6e6e73] dark:text-[#a1a1a6]">
                                <Clock className="h-3 w-3" />
                                {srv.duration_min} min
                              </span>
                            </div>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>

                  {/* Checkout / Slot Picker */}
                  <div className="rounded-[28px] border border-black/[0.06] bg-white p-6 shadow-sm dark:border-white/[0.08] dark:bg-[#141720] lg:col-span-2">
                    <h2 className="text-lg font-semibold">Complete Booking</h2>
                    {selectedService && (
                      <div className="mt-3 rounded-2xl bg-[#f5f5f7] p-3.5 text-xs dark:bg-[#1c202c]">
                        <span className="block font-semibold">
                          {selectedService.title}
                        </span>
                        <span className="text-[#6e6e73] dark:text-[#a1a1a6]">
                          ${selectedService.price_usd} ·{" "}
                          {selectedService.duration_min} min
                        </span>
                      </div>
                    )}

                    <form onSubmit={handleBook} className="mt-5 space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#424245] dark:text-[#d1d1d6]">
                          Select Date
                        </label>
                        <input
                          type="date"
                          required
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className="mt-1.5 w-full rounded-2xl border border-black/[0.1] bg-[#f5f5f7] px-3.5 py-2.5 text-sm dark:border-white/[0.12] dark:bg-[#1c202c] dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#424245] dark:text-[#d1d1d6]">
                          Available Time Slots
                        </label>
                        <div className="mt-2 grid grid-cols-3 gap-2">
                          {slots.map((slot) => {
                            const active = selectedSlot === slot.time;
                            return (
                              <motion.button
                                key={slot.time}
                                type="button"
                                disabled={!slot.available}
                                whileTap={slot.available ? { scale: 0.94 } : undefined}
                                onClick={() => setSelectedSlot(slot.time)}
                                className={`rounded-xl px-2.5 py-2 font-mono text-xs font-semibold transition-colors ${
                                  !slot.available
                                    ? "cursor-not-allowed bg-black/[0.04] text-[#86868b] line-through dark:bg-white/[0.04]"
                                    : active
                                    ? "bg-[#0071e3] text-white shadow-sm"
                                    : "bg-[#f5f5f7] text-[#1d1d1f] hover:bg-[#e8e8ed] dark:bg-[#1c202c] dark:text-white dark:hover:bg-[#272d3d]"
                                }`}
                              >
                                {slot.time}
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>

                      <input
                        required
                        placeholder="Your full name"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full rounded-2xl border border-black/[0.12] bg-[#f5f5f7] px-3.5 py-2.5 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] dark:border-white/[0.12] dark:bg-[#1c202c] dark:text-white dark:placeholder:text-[#86868b]"
                      />
                      <input
                        required
                        type="email"
                        placeholder="Your email"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        className="w-full rounded-2xl border border-black/[0.12] bg-[#f5f5f7] px-3.5 py-2.5 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] dark:border-white/[0.12] dark:bg-[#1c202c] dark:text-white dark:placeholder:text-[#86868b]"
                      />
                      <textarea
                        rows={2}
                        placeholder="Project notes (optional)"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full rounded-2xl border border-black/[0.12] bg-[#f5f5f7] px-3.5 py-2.5 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] dark:border-white/[0.12] dark:bg-[#1c202c] dark:text-white dark:placeholder:text-[#86868b]"
                      />

                      {errorMsg && (
                        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                          <AlertTriangle className="h-4 w-4 shrink-0" />
                          {errorMsg}
                        </div>
                      )}

                      <motion.button
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.97 }}
                        type="submit"
                        disabled={submitting}
                        className="w-full rounded-full bg-[#0071e3] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#0077ed] disabled:opacity-60"
                      >
                        {submitting
                          ? "Confirming..."
                          : `Confirm Booking · $${selectedService?.price_usd ?? 0}`}
                      </motion.button>
                    </form>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="mode-admin"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3, ease: APPLE_EASE }}
              >
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-3xl border border-black/[0.06] bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#141720]">
                    <span className="flex items-center gap-1.5 text-xs text-[#6e6e73] dark:text-[#a1a1a6]">
                      <DollarSign className="h-3.5 w-3.5 text-emerald-500" />
                      Confirmed Revenue
                    </span>
                    <p className="mt-2 text-3xl font-semibold">
                      ${confirmedRevenue.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-3xl border border-black/[0.06] bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#141720]">
                    <span className="text-xs text-[#6e6e73] dark:text-[#a1a1a6]">
                      Upcoming Confirmed
                    </span>
                    <p className="mt-2 text-3xl font-semibold text-[#0071e3]">
                      {upcomingCount}
                    </p>
                  </div>
                  <div className="rounded-3xl border border-black/[0.06] bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#141720]">
                    <span className="text-xs text-[#6e6e73] dark:text-[#a1a1a6]">
                      Completed Sessions
                    </span>
                    <p className="mt-2 text-3xl font-semibold text-emerald-600 dark:text-emerald-400">
                      {completedCount}
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-6 lg:grid-cols-3">
                  <div className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-sm dark:border-white/[0.08] dark:bg-[#141720] lg:col-span-2">
                    <h2 className="text-base font-semibold">
                      Live Bookings Queue
                    </h2>
                    <div className="mt-4 space-y-3">
                      {bookings.map((b) => (
                        <motion.div
                          key={b.id}
                          layout
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/[0.06] bg-[#fafafb] p-4 dark:border-white/[0.07] dark:bg-[#1b1f2b]"
                        >
                          <div>
                            <p className="text-sm font-semibold">
                              {b.service_title} · ${b.amount_usd}
                            </p>
                            <p className="font-mono text-xs text-[#6e6e73] dark:text-[#a1a1a6]">
                              {b.confirmation_code} · {b.customer_name} (
                              {b.booking_date} @ {b.time_slot})
                            </p>
                          </div>
                          <select
                            aria-label={`Status for ${b.confirmation_code}`}
                            value={b.status}
                            onChange={(e) =>
                              handleBookingStatus(
                                b.id,
                                e.target.value as Booking["status"]
                              )
                            }
                            className="rounded-full border border-black/[0.1] bg-white px-3 py-1.5 text-xs font-semibold dark:border-white/[0.12] dark:bg-[#141720] dark:text-white"
                          >
                            <option value="CONFIRMED">CONFIRMED</option>
                            <option value="COMPLETED">COMPLETED</option>
                            <option value="CANCELLED">CANCELLED</option>
                          </select>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-3xl border border-black/[0.06] bg-white p-6 shadow-sm dark:border-white/[0.08] dark:bg-[#141720]">
                    <div className="flex items-center gap-2">
                      <Plus className="h-4 w-4 text-[#0071e3]" />
                      <h2 className="text-base font-semibold">Add Service</h2>
                    </div>
                    <form onSubmit={handleAddService} className="mt-4 space-y-3">
                      <input
                        required
                        placeholder="Service title"
                        value={srvTitle}
                        onChange={(e) => setSrvTitle(e.target.value)}
                        className="w-full rounded-2xl border border-black/[0.1] bg-[#f5f5f7] px-3.5 py-2.5 text-sm dark:border-white/[0.12] dark:bg-[#1c202c] dark:text-white"
                      />
                      <input
                        required
                        placeholder="Category"
                        value={srvCat}
                        onChange={(e) => setSrvCat(e.target.value)}
                        className="w-full rounded-2xl border border-black/[0.1] bg-[#f5f5f7] px-3.5 py-2.5 text-sm dark:border-white/[0.12] dark:bg-[#1c202c] dark:text-white"
                      />
                      <textarea
                        required
                        rows={2}
                        placeholder="Short description"
                        value={srvDesc}
                        onChange={(e) => setSrvDesc(e.target.value)}
                        className="w-full rounded-2xl border border-black/[0.1] bg-[#f5f5f7] px-3.5 py-2.5 text-sm dark:border-white/[0.12] dark:bg-[#1c202c] dark:text-white"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          required
                          type="number"
                          min={15}
                          placeholder="Minutes"
                          value={srvDuration}
                          onChange={(e) => setSrvDuration(e.target.value)}
                          className="w-full rounded-2xl border border-black/[0.1] bg-[#f5f5f7] px-3.5 py-2.5 text-sm dark:border-white/[0.12] dark:bg-[#1c202c] dark:text-white"
                        />
                        <input
                          required
                          type="number"
                          min={10}
                          placeholder="Price USD"
                          value={srvPrice}
                          onChange={(e) => setSrvPrice(e.target.value)}
                          className="w-full rounded-2xl border border-black/[0.1] bg-[#f5f5f7] px-3.5 py-2.5 text-sm dark:border-white/[0.12] dark:bg-[#1c202c] dark:text-white"
                        />
                      </div>
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        type="submit"
                        className="w-full rounded-full bg-[#1d1d1f] px-4 py-2.5 text-sm font-semibold text-white dark:bg-[#0071e3]"
                      >
                        Publish Service
                      </motion.button>
                    </form>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </MotionConfig>
  );
}
