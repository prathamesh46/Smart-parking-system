# SpotFlow - Smart Parking Reservation Platform (Resume Showcase)

SpotFlow is a premium, resume-grade, full-stack smart parking booking platform. It features a modern dark glassmorphic design, a fully interactive SVG-based real-time parking lot layout, a dynamic pricing engine, dynamic SVG QR code ticket generation, a mock credit card checkout (with CVV card-flip animations), and an advanced administrative console with interactive charts.

To ensure outstanding out-of-the-box runnability for portfolio reviewers, the backend implements a **Dual-Database Adapter Engine** that automatically detects and boots on MySQL, but seamlessly falls back to a self-configuring local SQLite database file with developer instructions if MySQL is not running.

---

## 🚀 Portability Features (Built for Resume Impact)
1. **Interactive SVG Parking Lot Layout**: Real-time slots representation (Floor 1 & Floor 2) featuring state color codings (Emerald for available, Rose for occupied, Amber for reserved, Slate for maintenance). EV Charging slots feature custom glowing cyan indicators.
2. **Dynamic Pricing Engine**: Computes billing dynamically based on slot types, occupancy rates (surge pricing), and temporal factors (weekend/peak-hour premiums).
3. **3D Card-Flip Checkout Modal**: Input fields automatically capture and format inputs onto a virtual card. CVV field focus executes a smooth 3D card Y-axis flip animation.
4. **Digital Thermal Tickets**: Produces vector check-in tickets containing transaction records and an inline SVG-based QR code matrix generator (no external libraries).
5. **Express Dual-Database Bridge**: Evaluates MySQL connectivity pool on startup. Resolves queries automatically on local SQLite database files if MySQL is offline.
6. **Administrative Console**: Features raw SVG analytical graphs (revenue trends and occupancy ratios) and direct override controls to put slots under maintenance.

---

## 🛠️ Technology Stack
- **Frontend Client**: React (Vite), Lucide Icons, Canvas Confetti, CSS custom properties.
- **Backend Service**: Node.js, Express, `jsonwebtoken` (Auth Sessions), `bcryptjs` (Hashing).
- **Database Engine**: MySQL / SQLite.

---

## ⚙️ Quick Start Installation

Ensure **Node.js** (v18+) is installed. Run the following command from the project root to install all dependencies (concurrently, backend, frontend):

```bash
npm run install:all
```

To run both the backend server and frontend client concurrently with a single command:

```bash
npm run dev
```

- **Frontend Client**: Runs at [http://localhost:5173](http://localhost:5173)
- **Backend API Server**: Runs at [http://localhost:5000](http://localhost:5000)

---

## 👤 Resume Demo Credentials

The platform auto-seeds active standard driver accounts and administrative profiles on startup:

### 👤 Standard Driver Account
- **Email**: `demo@spotflow.com`
- **Password**: `demo123`
- *Use to review slot booking, mock checkout, active timers, cancellations, and loyalty rewards.*

### 🔑 Administrative Control Account
- **Email**: `admin@spotflow.com`
- **Password**: `admin123`
- *Use to review global metric widgets, SVG trend graphs, occupancy charts, and direct slot status overrides.*

---

## 🗄️ Database Schemas

```mermaid
erDiagram
    users ||--o{ bookings : makes
    slots ||--o{ bookings : contains
    bookings ||--|| payments : "paid by"

    users {
        int id PK
        string name
        string email
        string password
        string role
        int loyalty_points
        datetime created_at
    }

    slots {
        int id PK
        string name
        string type
        string status
        decimal price_multiplier
        int floor
        int x_pos
        int y_pos
    }

    bookings {
        int id PK
        int user_id FK
        int slot_id FK
        datetime start_time
        datetime end_time
        decimal total_amount
        string status
        string qr_code_token
        datetime created_at
    }

    payments {
        int id PK
        int booking_id FK
        decimal amount
        string status
        string payment_method
        string card_last4
        datetime created_at
    }
```
