# VoyageFlow — Travel Planning & Booking Platform

A full-stack Travel Planning & Booking Platform (Capstone Project 7) built with React, Vite, Tailwind CSS, Node.js, Express, and SQLite (`node:sqlite`), featuring JWT authentication, role-based access control (`admin`, `traveller`, `provider`), trip itinerary planning, package booking with availability validation, sandbox payment simulation, and verified reviews.

## Tech Stack

- **Frontend (`client/`)**: React 18, React Router v6, Tailwind CSS, Lucide Icons, Vite
- **Backend (`server/`)**: Node.js (v24+), Express.js, JWT (`jsonwebtoken`), password hashing (`bcryptjs`), CORS, Morgan
- **Database**: Persistent relational SQLite (`node:sqlite` `DatabaseSync`) stored in `server/data/travel_platform.db` with foreign keys and constraints

## Folder Structure

```
├── client/
│   └── src/
│       ├── components/     # Navbar, Footer, ProtectedRoute, cards, modals
│       ├── context/        # AuthContext, ToastContext
│       ├── hooks/          # useDebounce
│       ├── pages/          # 19 functional screens + 404
│       └── services/       # Centralized REST API client
├── server/
│   ├── config/             # env.js, db.js (schema & indexes)
│   ├── controllers/        # auth, destination, package, trip, booking, review, admin
│   ├── middleware/         # JWT auth, role authorization, errorHandler
│   ├── models/             # Relational data models
│   ├── routes/             # Express REST routers
│   └── utils/              # AppError, validators, seed.js
├── package.json
└── README.md
```

## Setup & Local Run Guide

1. **Install dependencies**
   ```bash
   npm run install:all
   ```

2. **Environment variables (`server/.env`)**
   Copy `server/.env.example` to `server/.env`:
   ```env
   PORT=5000
   JWT_SECRET=your_jwt_secret_key
   JWT_EXPIRES_IN=7d
   DB_PATH=./data/travel_platform.db
   CLIENT_URL=http://localhost:5173
   NODE_ENV=development
   ```

3. **Seed demo data** (auto-seeds on first server start, or run manually to reset):
   ```bash
   node server/utils/seed.js --force
   ```

4. **Build frontend & run single-port server** (or run dev servers separately):
   ```bash
   npm run build:client
   npm start
   ```
   Or run backend + Vite dev server concurrently in two terminals:
   ```bash
   npm run dev:server
   npm run dev:client
   ```

## Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@voyageflow.demo` | `Admin@123` |
| **Traveller** | `traveller@voyageflow.demo` | `Travel@123` |
| **Travel Partner (Provider)** | `partner@voyageflow.demo` | `Partner@123` |
| **Travel Partner 2** | `alpine@voyageflow.demo` | `Partner@123` |

## Database Schema Overview

- `users`: `id`, `name`, `email`, `password_hash`, `role` (`admin` | `traveller` | `provider`), `phone`, `city`, `bio`, `company_name`, `preferences` (JSON), `saved_travellers` (JSON), `is_active`
- `destinations`: `id`, `name`, `country`, `region`, `description`, `images` (JSON), `category`, `best_season`, `highlights` (JSON), `average_budget`, `is_featured`, `created_by`
- `packages`: `id`, `provider_id`, `destination_id`, `title`, `type` (`Tour Package` | `Hotel` | `Activity`), `description`, `inclusions` (JSON), `price`, `duration_days`, `capacity`, `images` (JSON), `status`
- `trips`: `id`, `user_id`, `destination_id`, `destination_name`, `title`, `start_date`, `end_date`, `travellers`, `traveller_names` (JSON), `budget`, `notes`, `status`
- `itinerary_items`: `id`, `trip_id`, `day_number`, `title`, `location`, `time`, `category`, `notes`, `sort_order`
- `bookings`: `id`, `booking_ref`, `user_id`, `package_id`, `trip_id`, `start_date`, `end_date`, `travellers`, `traveller_details` (JSON), `special_requests`, `unit_price`, `total`, `status`, `payment_status`, `payment_method`, `payment_ref`, `provider_note`
- `reviews`: `id`, `user_id`, `package_id`, `booking_id`, `rating`, `title`, `comment`
- `saved_destinations`: `id`, `user_id`, `destination_id`

## REST API Endpoints

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/password`
- **Destinations**: `GET /api/destinations`, `GET /api/destinations/:id`, `POST /api/destinations`, `PUT /api/destinations/:id`, `DELETE /api/destinations/:id`, `GET /api/destinations/saved`, `POST /api/destinations/:id/save`
- **Packages**: `GET /api/packages`, `GET /api/packages/:id`, `GET /api/packages/:id/availability`, `POST /api/packages`, `PUT /api/packages/:id`, `DELETE /api/packages/:id`
- **Trips & Itinerary**: `GET /api/trips`, `POST /api/trips`, `GET /api/trips/:id`, `PUT /api/trips/:id`, `DELETE /api/trips/:id`, `POST /api/trips/:id/items`, `PUT /api/trips/:id/items/:itemId`, `PUT /api/trips/:id/items/reorder`, `DELETE /api/trips/:id/items/:itemId`
- **Bookings & Sandbox Pay**: `GET /api/bookings`, `POST /api/bookings`, `GET /api/bookings/:id`, `POST /api/bookings/:id/pay`, `PATCH /api/bookings/:id/status`
- **Reviews**: `GET /api/reviews`, `POST /api/reviews`, `DELETE /api/reviews/:id`
- **Admin**: `GET /api/admin/reports`, `GET /api/admin/users`, `PATCH /api/admin/users/:id`
