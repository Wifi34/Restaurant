# DineFlow AI: API Documentation Specifications

This document outlines the REST API contract specifications for DineFlow AI, including request payloads, response bodies, and role access constraints.

## 📡 Base Endpoint
```http
http://localhost:5000/api
```

## 🔐 Authentication & Session Headers
For all endpoints except public authentication paths, a valid JSON Web Token (JWT) must be passed in the `Authorization` request header:

```http
Authorization: Bearer <your_jwt_token_here>
```

---

## 🚪 Auth Endpoints (`/auth`)

### 1. User Registration
Creates a new customer or staff member profile.
* **Method**: `POST`
* **Path**: `/auth/register`
* **Access**: Public
* **Request Body**:
  ```json
  {
    "name": "Sarah Waiter",
    "email": "waiter@dineflow.com",
    "password": "password123",
    "role": "waiter"
  }
  ```
* **Success Response (201 Created)**:
  ```json
  {
    "success": true,
    "message": "Registration successful!",
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "id": 2,
      "name": "Sarah Waiter",
      "email": "waiter@dineflow.com",
      "role": "waiter"
    }
  }
  ```

### 2. User Login
Validates credentials and generates a secure session token.
* **Method**: `POST`
* **Path**: `/auth/login`
* **Access**: Public
* **Request Body**:
  ```json
  {
    "email": "admin@dineflow.com",
    "password": "password123"
  }
  ```
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Login successful!",
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "id": 1,
      "name": "Alex Owner (Admin)",
      "email": "admin@dineflow.com",
      "role": "admin"
    }
  }
  ```

### 3. Fetch Session Profile
Gets profile details for the authenticated user based on the active JWT.
* **Method**: `GET`
* **Path**: `/auth/me`
* **Access**: Authenticated (All Roles)
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "user": {
      "id": 1,
      "name": "Alex Owner (Admin)",
      "email": "admin@dineflow.com",
      "role": "admin",
      "created_at": "2026-05-21T11:47:00.000Z"
    }
  }
  ```

---

## 🍽️ Table Layout Endpoints (`/tables`)

### 1. List All Tables
Returns all tables, capacities, statuses, and coordinates on the floor.
* **Method**: `GET`
* **Path**: `/tables`
* **Access**: Authenticated (Admin / Waiter / Customer)
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "tables": [
      {
        "id": 1,
        "table_number": 1,
        "capacity": 2,
        "status": "available",
        "coordinate_x": 15,
        "coordinate_y": 15
      }
    ]
  }
  ```

### 2. Create Table
* **Method**: `POST`
* **Path**: `/tables`
* **Access**: Restricted (`admin` only)
* **Request Body**:
  ```json
  {
    "table_number": 7,
    "capacity": 4,
    "coordinate_x": 30,
    "coordinate_y": 45
  }
  ```
* **Success Response (210 Created)**:
  ```json
  {
    "success": true,
    "message": "Table created successfully.",
    "table": { "id": 7, "table_number": 7, "capacity": 4, "status": "available", "coordinate_x": 30, "coordinate_y": 45 }
  }
  ```

### 3. Update Table Status or Layout
* **Method**: `PUT`
* **Path**: `/tables/:id`
* **Access**: Restricted (`admin` or `waiter`)
* **Request Body**:
  ```json
  {
    "status": "occupied",
    "coordinate_x": 20,
    "coordinate_y": 25
  }
  ```
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Table updated successfully."
  }
  ```

---

## 📅 Reservation Endpoints (`/reservations`)

### 1. List Active Reservations
Gets booking lists (Admins receive all requests, customers receive only their personal requests).
* **Method**: `GET`
* **Path**: `/reservations`
* **Access**: Authenticated (Admin / Waiter / Customer)
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "reservations": [
      {
        "id": 1,
        "customer_id": 4,
        "customer_name": "Jane Customer",
        "table_id": 5,
        "table_number": 5,
        "reservation_date": "2026-05-21",
        "reservation_time": "19:30:00",
        "party_size": 4,
        "status": "approved",
        "notes": "Anniversary dinner."
      }
    ]
  }
  ```

### 2. Request / Book a Table
Creates a reservation.
* **Method**: `POST`
* **Path**: `/reservations`
* **Access**: Authenticated (Admin / Waiter / Customer)
* **Request Body**:
  ```json
  {
    "reservation_date": "2026-05-22",
    "reservation_time": "20:00",
    "party_size": 2,
    "notes": "Prefer quiet corner table."
  }
  ```

### 3. Transition Reservation Status (Approve/Reject/Cancel)
* **Method**: `PUT`
* **Path**: `/reservations/:id`
* **Access**: Authenticated (Admin approves/rejects, Customer cancels)
* **Request Body**:
  ```json
  {
    "status": "approved",
    "table_id": 3
  }
  ```

---

## 🍔 Menu Endpoints (`/menu`)

### 1. Fetch Menu Catalog
* **Method**: `GET`
* **Path**: `/menu`
* **Access**: Authenticated (All Roles)

### 2. Create Menu Item
* **Method**: `POST`
* **Path**: `/menu`
* **Access**: Restricted (`admin` only)
* **Request Body**:
  ```json
  {
    "name": "Spaghetti Carbonara",
    "description": "Traditional Roman pasta with egg yolks, pecorino cheese, and crispy guanciale.",
    "price": 22.00,
    "category": "main",
    "image_url": "https://images.unsplash.com/...?"
  }
  ```

### 3. Update Menu Item details
* **Method**: `PUT`
* **Path**: `/menu/:id`
* **Access**: Restricted (`admin` only)

### 4. Remove / Disable Menu Item
* **Method**: `DELETE`
* **Path**: `/menu/:id`
* **Access**: Restricted (`admin` only)

---

## 📝 Order Ticketing Endpoints (`/orders`)

### 1. Place a New Order
Creates an order with items.
* **Method**: `POST`
* **Path**: `/orders`
* **Access**: Restricted (`admin` or `waiter`)
* **Request Body**:
  ```json
  {
    "table_id": 4,
    "customer_id": 4,
    "items": [
      {
        "menu_item_id": 3,
        "quantity": 1,
        "special_instructions": "Medium rare, no onions"
      },
      {
        "menu_item_id": 1,
        "quantity": 2,
        "special_instructions": ""
      }
    ]
  }
  ```

### 2. Transition Order Status
Updates overall order status.
* **Method**: `PUT`
* **Path**: `/orders/:id`
* **Access**: Restricted (`admin` or `waiter` or `kitchen`)
* **Request Body**:
  ```json
  {
    "status": "cooking"
  }
  ```

### 3. Transition Specific Order Item Status (KDS)
Updates a single dish's state.
* **Method**: `PUT`
* **Path**: `/orders/:id/items/:itemId`
* **Access**: Restricted (`kitchen` only)
* **Request Body**:
  ```json
  {
    "status": "ready"
  }
  ```

---

## 🧾 Billing Endpoints (`/billing`)

### 1. Compile Invoice Details
Generates invoice from active table order.
* **Method**: `POST`
* **Path**: `/billing/invoices`
* **Access**: Restricted (`admin` or `waiter`)
* **Request Body**:
  ```json
  {
    "order_id": 1,
    "discount_amount": 5.00
  }
  ```

### 2. Settle Bill (Pay Invoice)
Settles payment, completes order, sets table free.
* **Method**: `PUT`
* **Path**: `/billing/invoices/:id/pay`
* **Access**: Restricted (`admin` or `waiter`)
* **Request Body**:
  ```json
  {
    "payment_method": "card"
  }
  ```

---

## 📊 Analytics Reports (`/reports`)

### 1. Sales Report Metrics
* **Method**: `GET`
* **Path**: `/reports/sales`
* **Access**: Restricted (`admin` only)

### 2. Occupancy Metrics
* **Method**: `GET`
* **Path**: `/reports/occupancy`
* **Access**: Restricted (`admin` only)
