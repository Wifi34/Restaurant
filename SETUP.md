# DineFlow AI: Setup & Operation Blueprint

This guide provides instructions to set up, configure, and launch the **DineFlow AI Restaurant POS & Table Management** system.

---

## 🔑 Demo Account Credentials

DineFlow AI is seeded with accounts for all roles. You can immediately log into the system with **any** of the following credentials (password is identical for all):

| Role | Username / Email | Password | Dashboard Features |
|---|---|---|---|
| **Admin** | `admin@dineflow.com` | `password123` | Analytics dashboard, Menu management (CRUD), Table visual layout editor, Reservations queue, POS Billing checkout. |
| **Waiter** | `waiter@dineflow.com` | `password123` | Live table status layout, Order taking / Cart system, Reservation manager. |
| **Kitchen Chef** | `kitchen@dineflow.com` | `password123` | Kitchen Display System (KDS) order tickets, status toggles. |
| **Customer** | `customer@dineflow.com` | `password123` | Reservation request panel, Real-time order progress tracking bar. |

---

## ⚡ Prerequisites

1. **Node.js**: Version 18.x or above installed.
2. **PostgreSQL** (Optional): A running local or cloud PostgreSQL instance.
   > [!NOTE]
   > **No Database? No Problem!**
   > DineFlow AI features a **High-Fidelity Dynamic Memory Fallback**. If the backend server fails to connect to PostgreSQL (e.g., if a connection string is missing or invalid), it will automatically activate in-memory state simulation. You can create tables, take orders, approve reservations, transition KDS tickets, and checkout invoices completely in memory without setting up a database!

---

## ⚙️ Backend Configuration

1. Open a terminal and navigate to the `/backend` folder.
2. Create a `.env` file by copying the template:
   ```bash
   cp .env.example .env
   ```
3. Set your environment parameters inside `.env`:
   ```env
   PORT=5000
   FRONTEND_URL=http://localhost:5173
   JWT_SECRET=dineflow_ai_enterprise_super_secure_jwt_secret_key_998877
   
   # Optional: PostgreSQL Database Connection String
   # Leave empty or comment out to run in zero-install Dynamic Demo Mode!
   DATABASE_URL=postgres://postgres:password@localhost:5432/dineflow
   ```

### Persistent PostgreSQL Database Setup (Optional)
If you decide to connect a persistent database:
1. Create a database named `dineflow` in your PostgreSQL server.
2. Import the schema script located at `backend/src/database/schema.sql`:
   ```bash
   psql -U postgres -d dineflow -f src/database/schema.sql
   ```
3. Seed the initial datasets using `backend/src/database/seed.sql`:
   ```bash
   psql -U postgres -d dineflow -f src/database/seed.sql
   ```

---

## 🖥️ Frontend Configuration

1. Navigate to the `/frontend` folder.
2. Ensure you have a `.env` file or Vite defaults will be used:
   ```env
   VITE_BACKEND_URL=http://localhost:5000
   ```

---

## 🚀 Running the Platform

To start the system, you must start both the backend server and the frontend client.

### Step 1: Start the Backend REST & Sockets Server
From the `/backend` folder:
```bash
# Install dependencies
npm install

# Start the server (runs on Port 5000)
npm start
```
*You will see a visual banner in your console indicating that the server is active, along with details on whether it successfully connected to PostgreSQL or booted in dynamic memory mode.*

### Step 2: Start the Frontend Client
From the `/frontend` folder:
```bash
# Install dependencies
npm install

# Start the development server (runs on Port 5173)
npm run dev
```
*Vite will compile and provide a local link. Open [http://localhost:5173](http://localhost:5173) in your browser to experience the platform!*

---

## 🧪 Real-time Concurrency Demonstration

To experience the power of the Socket.io real-time synchronization engine:
1. Open two browser windows side-by-side:
   - **Window 1**: Log in as the **Kitchen Chef** (`kitchen@dineflow.com`).
   - **Window 2**: Log in as the **Waiter** (`waiter@dineflow.com`) or **Admin** (`admin@dineflow.com`).
2. Go to the POS billing or Visual Table Management in Window 2 and place an order.
3. Observe as the order instantly pops up in the Kitchen Display System (Window 1) in under 100ms without manual refreshing!
4. In the Kitchen display, click on the status to update it to "Cooking" and then "Ready". Observe Window 2 receiving immediate notification alerts that the dish is ready for service!
