# DineFlow AI: Enterprise Restaurant Table Management & POS System

DineFlow AI is a modern, production-ready, full-stack Restaurant Orchestrator and Point-of-Sale (POS) system designed with rich glassmorphism aesthetics, real-time Socket.io state synchronization, role-based access guard rails, and granular dining intelligence.

---

## 🌟 Premium Features

- **Dynamic Interactive Table Layout**: Graphical representation of the restaurant floor layout showing real-time occupied, available, and reserved tables. Waiters and admins can drag/reposition tables and sync updates instantly.
- **Real-Time KDS Queue**: A live Kitchen Display System that aggregates incoming orders, organizes dishes by elapsed preparation times, and implements click-to-cook status transitions that broadcast real-time state changes to wait staff.
- **Point of Sale (POS) Billing**: Robust invoice checkout cart supporting automated tax/discount calculations, multi-payment options (cash, card, UPI), and instant premium PDF bill generation/downloads via `jsPDF`.
- **Customer Booking Engine**: Direct table reservations interface with validation algorithms to prevent double-booking and automatic admin notification events.
- **Widescreen Admin Analytics**: Live intelligence dashboards mapping revenue trends, average check size, table occupancy rates, and sales distributions using premium `Recharts` visualizations.
- **High-Fidelity Memory DB Fallback**: The backend features a zero-install local simulation mode. If an external PostgreSQL server connection fails, it dynamically activates a high-fidelity SQL simulator in memory, seeding realistic data so all operations are immediately testable.

---

## 🏗️ Clean System Architecture

DineFlow AI splits the client-side single-page UI layer from backend business services and persistent database pools.

```text
       ┌────────────────────────────────────────────────────────┐
       │                     Frontend (React)                   │
       │  (Framer Motion, Tailwind, Recharts, Context, Axios)   │
       └──────────────┬──────────────────────────┬──────────────┘
                      │                          │
           REST API Requests (JWT)        Socket.io Event Loop
                      │                          │
                      ▼                          ▼
       ┌────────────────────────────────────────────────────────┐
       │                    Backend API Layer                   │
       │    (Node.js, Express.js, JWT Auth, Cors, Helmet)       │
       └──────────────────────────┬─────────────────────────────┘
                                  │
                        Modular SQL Transactions
                                  │
                                  ▼
       ┌────────────────────────────────────────────────────────┐
       │                  PostgreSQL Database                   │
       │      (Normalized Schema, Optimized Query Indexing)     │
       └────────────────────────────────────────────────────────┘
```

### Clean Folder Structure
```bash
/RESTAURANT
├── backend/
│   ├── src/
│   │   ├── config/             # DB connection pool, Socket.io, high-fidelity mock DB
│   │   ├── controllers/        # REST logic handlers (auth, pos, tables, reservations, KDS)
│   │   ├── database/           # Relational schema.sql and seed datasets
│   │   ├── middleware/         # JWT Auth guard, Role validation, global error handler
│   │   ├── routes/             # REST route routing specifications
│   │   ├── server.js           # Server port listen & WebSockets event relays
│   │   └── app.js              # Express app setup with security, CORS, & limits
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/         # Glassmorphic cards, Sidebar layout, Navbars
│   │   ├── context/            # AuthState, SocketConnection, Dark/Light Theme engines
│   │   ├── pages/              # Landing, POS checkout, KDS, Table grid, Reservations
│   │   ├── routes/             # App routing maps & ProtectedRoute guards
│   │   └── index.css           # Global glass styling base and animations
│   └── package.json
│
├── README.md                   # System Architecture & Feature overview
├── SETUP.md                    # Installation & startup instructions
└── API_DOCUMENTATION.md        # REST API endpoint specifications
```

---

## 🛠️ Technology Stack

### Frontend Client
- **React (Vite)**: Clean single-page application structure.
- **Tailwind CSS**: Modern utility styling for responsive widescreen/tablet grids.
- **Framer Motion**: Smooth `<AnimatePresence>` route shifts and spring-based interactions.
- **Recharts**: Beautiful data visualizations for restaurant revenue.
- **Socket.io-client**: Synchronized state listener.
- **jsPDF**: Clean invoice generator compiled on the client.

### Backend Server
- **Node.js & Express.js**: REST API controllers.
- **Socket.io**: Persistent bidirectional channels mapping user rooms by roles.
- **pg**: PostgreSQL client pool with optimized query mappings.
- **bcryptjs**: Lightweight password hashing.
- **jsonwebtoken**: Bearer token session authentication.
- **helmet**: HTTP response security headers protection.
- **express-rate-limit**: Defense against brute-force calls.

---

## 🔐 Database Schema Spec

The data architecture comprises normalized tables with cascade constraints, unique indexes, and foreign key relations:
1. `users` (id, name, email, password, role, created_at)
2. `restaurant_tables` (id, table_number, capacity, status, coordinate_x, coordinate_y)
3. `menu_items` (id, name, description, price, category, image_url, is_available)
4. `reservations` (id, customer_id, table_id, reservation_date, reservation_time, party_size, status, notes)
5. `orders` (id, customer_id, table_id, waiter_id, total_amount, status, created_at)
6. `order_items` (id, order_id, menu_item_id, quantity, price, special_instructions, status)
7. `invoices` (id, order_id, customer_id, subtotal, tax_amount, discount_amount, total_amount, payment_method, status)
8. `notifications` (id, user_id, message, is_read, type, created_at)

---

## 🚀 Getting Started

Please see the [SETUP.md](file:///c:/Users/MEGHAVI%20COMPUTERS/Downloads/RESTAURANT/SETUP.md) file for step-by-step environment configuration and script commands to launch the frontend and backend servers.
