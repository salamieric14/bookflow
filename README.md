# BookFlow — Full-Stack Service Booking & Commerce Platform

Built by **Eric (Salami Muami)** — Security-First Full-Stack Web Developer.

## Features
- **Conflict-Free Scheduling:** Real-time slot availability API (`/api/slots`) with server-side conflict prevention to stop double-bookings.
- **Server-Side Price Verification:** Booking totals are always resolved from the database (`services.price_usd`), preventing client price tampering.
- **IP Rate Limiting & Zod Validation:** Protects `POST /api/bookings` against spam and malformed payloads.
- **Admin Operations Dashboard:** Live revenue metrics, booking status management (cancelling automatically frees the slot), and dynamic service creation.
- **Apple-Native UI & Dark/Light Mode:** Smooth Framer Motion transitions with persistent light/dark theme switching.

## Run Locally
```bash
npm install
npm run dev
```
