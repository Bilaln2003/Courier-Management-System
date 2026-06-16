# &#128230; Courier Management System

A full-stack **Courier Management System** built with **Node.js**, **Express**, and **MySQL**. Features a responsive web dashboard for managing parcels, couriers, assignments, branches, pricing, payments, and real-time parcel tracking.

## Features

- **User Authentication** - JWT-based login/register with role-based access (Admin, Customer, Courier)
- **Parcel Management** - Create, track, and manage parcels with auto-generated tracking numbers
- **Courier Management** - Register couriers, manage availability, track performance
- **Assignment System** - Assign parcels to couriers, track pickup and delivery
- **Real-time Tracking** - Public tracking page with full status timeline
- **Branch Management** - CRUD operations for branch offices
- **Dynamic Pricing** - Weight-based pricing tiers with priority multipliers
- **Payment Processing** - Record and manage payments with multiple methods
- **Reports & Analytics** - Dashboard stats, delivery reports, revenue breakdowns
- **Responsive UI** - Modern dashboard that works on desktop and mobile

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | Node.js, Express.js |
| Database | MySQL 8.0+ |
| Auth | JWT (jsonwebtoken), bcryptjs |
| Validation | express-validator |
| Frontend | HTML5, CSS3, Vanilla JavaScript |

## Prerequisites

- **Node.js** 14+ and npm
- **MySQL** 8.0+

## Installation & Setup

### 1. Clone the repository

```bash
git clone https://gitlab.com/bilal.irfan-group/courier-management-system.git
cd courier-management-system
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your MySQL credentials:

```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=courier_management
DB_PORT=3306
JWT_SECRET=your_secret_key_here
PORT=3000
```

### 4. Set up the database

```bash
mysql -u root -p < database/schema.sql
```

This creates the database, all 8 tables, and inserts seed data.

### 5. Start the server

```bash
# Production
npm start

# Development (with auto-reload)
npm run dev
```

Open **http://localhost:3000** in your browser.

## Default Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@courier.com | password123 |
| Customer | john@example.com | password123 |
| Courier | ali@courier.com | password123 |

## Database Schema

```
+------------------+     +------------------+     +------------------+
|     users        |     |    parcels       |     | tracking_history |
+------------------+     +------------------+     +------------------+
| id (PK)          |<-+  | id (PK)          |<-+  | id (PK)          |
| username         |  |  | tracking_number  |  |  | parcel_id (FK)   |
| email            |  +--| sender_id (FK)   |  +--| status           |
| password_hash    |     | receiver_name    |     | location         |
| role             |     | status           |     | description      |
| phone            |     | priority         |     | timestamp        |
| address          |     | weight           |     +------------------+
+------------------+     +------------------+
        |                        |                 +------------------+
        |                        |                 |   assignments    |
        v                        |                 +------------------+
+------------------+             +---------------->| id (PK)          |
|    couriers      |             |                 | parcel_id (FK)   |
+------------------+             |                 | courier_id (FK)  |
| id (PK)          |<------------+                 | status           |
| user_id (FK)     |                               | assigned_at      |
| vehicle_type     |                               | delivered_at     |
| is_available     |                               +------------------+
| rating           |
| total_deliveries |             +------------------+
+------------------+             |    payments      |
                                 +------------------+
+------------------+             | id (PK)          |
|    branches      |             | parcel_id (FK)   |
+------------------+             | amount           |
| id (PK)          |             | payment_method   |
| name             |             | payment_status   |
| city             |             | transaction_id   |
| manager_id (FK)  |             +------------------+
| is_active        |
+------------------+             +------------------+
                                 |    pricing       |
                                 +------------------+
                                 | id (PK)          |
                                 | weight_min       |
                                 | weight_max       |
                                 | base_price       |
                                 | per_km_rate      |
                                 +------------------+
```

## API Documentation

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | No | Register new user |
| POST | `/api/auth/login` | No | Login and get JWT token |
| GET | `/api/auth/profile` | Yes | Get current user profile |

### Parcels

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/parcels` | Yes | List parcels (filtered by role) |
| POST | `/api/parcels` | Yes | Create new parcel |
| GET | `/api/parcels/:id` | Yes | Get parcel details with tracking |
| PUT | `/api/parcels/:id` | Admin | Update parcel info |
| PUT | `/api/parcels/:id/status` | Admin/Courier | Update parcel status |
| GET | `/api/parcels/track/:trackingNumber` | **No** | Public parcel tracking |

### Couriers

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/couriers` | Admin | List all couriers |
| POST | `/api/couriers` | Admin | Create courier from user |
| PUT | `/api/couriers/:id/availability` | Admin/Courier | Toggle availability |
| GET | `/api/couriers/:id/assignments` | Admin/Courier | Get courier's assignments |

### Assignments

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/assignments` | Admin | List all assignments |
| POST | `/api/assignments` | Admin | Assign parcel to courier |
| PUT | `/api/assignments/:id/status` | Admin/Courier | Update assignment status |

### Branches

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/branches` | Yes | List all branches |
| POST | `/api/branches` | Admin | Create branch |
| PUT | `/api/branches/:id` | Admin | Update branch |
| DELETE | `/api/branches/:id` | Admin | Deactivate branch |

### Pricing

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/pricing` | No | List pricing tiers |
| POST | `/api/pricing` | Admin | Create pricing tier |
| POST | `/api/pricing/calculate` | No | Calculate shipping cost |

### Payments

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/payments` | Yes | List payments (filtered by role) |
| POST | `/api/payments` | Yes | Record payment |
| GET | `/api/payments/:id` | Yes | Get payment details |
| PUT | `/api/payments/:id/status` | Admin | Update payment status |

### Reports

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/reports/dashboard` | Admin | Dashboard statistics |
| GET | `/api/reports/deliveries` | Admin | Delivery stats by status |
| GET | `/api/reports/revenue` | Admin | Revenue by method and month |

## Project Structure

```
courier-management-system/
|-- config/
|   |-- db.js                 # MySQL connection pool
|-- database/
|   |-- schema.sql            # Full schema + seed data
|-- middleware/
|   |-- auth.js               # JWT authentication
|   |-- roleCheck.js          # Role-based access control
|-- public/
|   |-- css/
|   |   |-- style.css         # All styles
|   |-- js/
|   |   |-- app.js            # Frontend application logic
|   |-- index.html            # Login/Register page
|   |-- dashboard.html        # Main dashboard
|   |-- track.html            # Public tracking page
|-- routes/
|   |-- auth.js               # Authentication routes
|   |-- parcels.js            # Parcel CRUD + tracking
|   |-- couriers.js           # Courier management
|   |-- assignments.js        # Assignment management
|   |-- branches.js           # Branch CRUD
|   |-- pricing.js            # Pricing + calculator
|   |-- payments.js           # Payment management
|   |-- reports.js            # Dashboard + reports
|-- utils/
|   |-- trackingGenerator.js  # Tracking number generator
|-- .env.example              # Environment template
|-- .gitignore
|-- package.json
|-- server.js                 # Express app entry point
|-- README.md
```

## Security Features

- **Parameterized SQL queries** - All database queries use `?` placeholders to prevent SQL injection
- **Password hashing** - bcryptjs with salt rounds for secure password storage
- **JWT tokens** - Stateless authentication with 24-hour expiry
- **Role-based access** - Admin, Customer, and Courier roles with middleware enforcement
- **Input validation** - express-validator on all POST/PUT endpoints

## License

MIT
