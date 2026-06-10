# SpotFlow — Smart Parking Reservation Platform

A premium, resume-grade full-stack smart parking booking platform featuring a dark glassmorphic design, real-time SVG parking lot layout, dynamic pricing engine, 3D card-flip checkout, inline SVG QR-code tickets, and an admin console with raw SVG analytics charts.

---

## 🚀 Quick Start

**Requirements:** Node.js v18+

```bash
# 1. Install all dependencies (root + backend + frontend)
npm run install:all

# 2. Run both servers concurrently
npm run dev
```

| Service          | URL                         |
|------------------|-----------------------------|
| Frontend (Vite)  | http://localhost:5173        |
| Backend (Express)| http://localhost:5000        |
| API Health       | http://localhost:5000/api/health |

---

## 👤 Demo Credentials

| Role   | Email                  | Password   |
|--------|------------------------|------------|
| Driver | demo@spotflow.com      | demo123    |
| Admin  | admin@spotflow.com     | admin123   |

Or click the **👤 Driver / 🔑 Admin** quick-fill buttons on the login screen.

---

## 🗄️ Database

The backend uses a **Dual-Database Adapter**:

1. **MySQL** — detected automatically on startup if running. Set env vars:
   ```
   DB_HOST=localhost  DB_PORT=3306
   DB_USER=root       DB_PASS=your_pass
   DB_NAME=spotflow
   ```
2. **SQLite** — auto-fallback with zero config. Creates `backend/spotflow.sqlite`.

The database seeds 40 slots across 2 floors and 2 demo accounts on first boot.

---

## ✨ Features

- **Interactive SVG Parking Lot** — Floor 1 & 2 with live status colors (emerald=available, rose=occupied, amber=reserved, slate=maintenance). EV slots have pulsing cyan glow animations.
- **Dynamic Pricing Engine** — Base rate × slot multiplier × occupancy surge (80%+ = 1.5×) × time premium (peak hours/weekends)
- **3D Card-Flip Checkout** — Live card preview that mirrors your input; CVV focus triggers a smooth Y-axis flip animation
- **Digital SVG Tickets** — QR-code-embedded vector tickets, downloadable as `.svg`
- **Active Booking Timers** — Live countdown on each active booking
- **Loyalty Points** — 1 point per dollar spent, shown in the sidebar
- **Admin Console** — Revenue trend chart, occupancy charts (raw SVG), and per-slot maintenance controls

---

## 🛠️ Tech Stack

| Layer     | Tech                                          |
|-----------|-----------------------------------------------|
| Frontend  | React 19, Vite 5, Lucide Icons, canvas-confetti |
| Backend   | Node.js, Express 4, JWT, bcryptjs             |
| Database  | MySQL (primary) / SQLite (auto-fallback)      |
| Fonts     | Space Mono (mono/headings) + DM Sans (body)   |

---

## 📁 Project Structure

```
spotflow/
├── package.json          ← root orchestrator (concurrently)
├── backend/
│   ├── server.js         ← Express API (auth, slots, bookings, admin)
│   ├── db.js             ← Dual-database adapter engine
│   └── package.json
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── src/
    │   ├── main.jsx
    │   ├── App.jsx
    │   ├── styles/global.css
    │   ├── hooks/useAuth.js
    │   ├── utils/api.js
    │   ├── utils/qrcode.js   ← pure SVG QR generator (no libs)
    │   ├── components/
    │   │   ├── Sidebar.jsx
    │   │   ├── ParkingLot.jsx
    │   │   ├── SlotModal.jsx
    │   │   ├── CheckoutModal.jsx
    │   │   └── BookingTicket.jsx
    │   └── pages/
    │       ├── AuthPage.jsx
    │       ├── LotsPage.jsx
    │       ├── BookingsPage.jsx
    │       └── AdminPage.jsx
    └── package.json
```
