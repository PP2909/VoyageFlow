# VoyageFlow — Travel Planning & Booking Platform

A full-stack Travel Planning & Booking Platform (Capstone Project) built with React, Vite, Tailwind CSS, Node.js, Express and MongoDB. It features JWT authentication, role-based access control (`admin`, `traveller`, `provider`), trip itinerary planning, package booking with availability validation, sandbox payment simulation and verified reviews. The seeded catalogue covers popular Indian destinations, with prices in Indian Rupees (₹).

**Live demo:** https://voyage-flow-eu7rs32xj-pp2909.vercel.app/
**API:** https://voyageflow-api.onrender.com/api/health

> The backend runs on Render's free tier, so the first request after a quiet period can take up to a minute while the server wakes up.

## Tech Stack

- **Frontend (`client/`)**: React 18, React Router v6, Tailwind CSS, Lucide Icons, Vite
- **Backend (`server/`)**: Node.js, Express.js, JWT (`jsonwebtoken`), password hashing (`bcryptjs`), CORS, Morgan
- **Database**: MongoDB with Mongoose (MongoDB Atlas in production)
- **Hosting**: Vercel (frontend), Render (backend), MongoDB Atlas (database)

## Folder Structure

```
├── client/
│   └── src/
│       ├── components/     # Navbar, Footer, ProtectedRoute, cards, modals
│       ├── context/        # AuthContext, ToastContext
│       ├── hooks/          # useDebounce
│       ├── pages/          # 19 functional screens + 404
│       ├── services/       # Centralized REST API client
│       └── utils/          # Currency formatter (₹)
├── server/
│   ├── config/             # env.js, db.js (MongoDB connection)
│   ├── controllers/        # auth, destination, package, trip, booking, review, admin
│   ├── middleware/         # JWT auth, role authorization, errorHandler
│   ├── models/             # Mongoose models
│   ├── routes/             # Express REST routers
│   └── utils/              # AppError, validators, seed.js
├── server.js               # Server entry point
├── package.json
└── README.md
```

## Setup & Local Run Guide

### Prerequisites
- Node.js 18+
- MongoDB running locally, or a free MongoDB Atlas cluster

### 1. Install dependencies
```bash
npm run install:all
```

### 2. Environment variables (`server/.env`)
Copy `server/.env.example` to `server/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/voyageflow
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```
For MongoDB Atlas, use your connection string as `MONGODB_URI`:
```
mongodb+srv://<username>:<password>@<cluster>.mongodb.net/voyageflow?retryWrites=true&w=majority
```

### 3. Seed demo data
The database seeds automatically on the first server start. To reset it manually:
```bash
node server/utils/seed.js --force
```

### 4. Run the app
Open two terminals:
```bash
npm run dev:server    # API on http://localhost:5000
npm run dev:client    # App on http://localhost:5173
```

## Deployment

| Part | Platform | Key settings |
| :--- | :--- | :--- |
| Database | MongoDB Atlas | Database user and network access `0.0.0.0/0` |
| Backend | Render | Build: `npm install --prefix server`, Start: `node server.js`, env vars: `MONGODB_URI`, `JWT_SECRET`, `NODE_ENV=production` |
| Frontend | Vercel | Root directory `client`, framework Vite |

`client/vercel.json` forwards `/api` requests to the Render backend and serves `index.html` for all other routes (single-page app routing).

## Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@voyageflow.demo` | `Admin@123` |
| **Traveller** | `traveller@voyageflow.demo` | `Travel@123` |
| **Travel Partner (Provider)** | `partner@voyageflow.demo` | `Partner@123` |
| **Travel Partner 2** | `alpine@voyageflow.demo` | `Partner@123` |

## Database Schema Overview (MongoDB Collections)

Every document has an auto-generated ObjectId `_id`, exposed as `id` in API responses.

- `users`: `name`, `email`, `passwordHash`, `role` (`admin` | `traveller` | `provider`), `phone`, `city`, `bio`, `companyName`, `preferences`, `savedTravellers`, `isActive`
- `destinations`: `name`, `country`, `region`, `description`, `images`, `category`, `bestSeason`, `highlights`, `averageBudget`, `isFeatured`, `createdBy`
- `packages`: `providerId`, `destinationId`, `title`, `type` (`Tour Package` | `Hotel` | `Activity`), `description`, `inclusions`, `price`, `durationDays`, `capacity`, `images`, `status`
- `trips`: `userId`, `destinationId`, `destinationName`, `title`, `startDate`, `endDate`, `travellers`, `travellerNames`, `budget`, `notes`, `status`
- `itineraryitems`: `tripId`, `dayNumber`, `title`, `location`, `time`, `category`, `notes`, `sortOrder`
- `bookings`: `bookingRef`, `userId`, `packageId`, `tripId`, `startDate`, `endDate`, `travellers`, `travellerDetails`, `specialRequests`, `unitPrice`, `total`, `status`, `paymentStatus`, `paymentMethod`, `paymentRef`, `providerNote`
- `reviews`: `userId`, `packageId`, `bookingId`, `rating`, `title`, `comment`
- `saveddestinations`: `userId`, `destinationId`

## REST API Endpoints

- **Health**: `GET /api/health`
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/password`
- **Destinations**: `GET /api/destinations`, `GET /api/destinations/:id`, `POST /api/destinations`, `PUT /api/destinations/:id`, `DELETE /api/destinations/:id`, `GET /api/destinations/saved`, `POST /api/destinations/:id/save`
- **Packages**: `GET /api/packages`, `GET /api/packages/:id`, `GET /api/packages/:id/availability`, `POST /api/packages`, `PUT /api/packages/:id`, `DELETE /api/packages/:id`
- **Trips & Itinerary**: `GET /api/trips`, `POST /api/trips`, `GET /api/trips/:id`, `PUT /api/trips/:id`, `DELETE /api/trips/:id`, `POST /api/trips/:id/items`, `PUT /api/trips/:id/items/:itemId`, `PUT /api/trips/:id/items/reorder`, `DELETE /api/trips/:id/items/:itemId`
- **Bookings & Sandbox Pay**: `GET /api/bookings`, `POST /api/bookings`, `GET /api/bookings/:id`, `POST /api/bookings/:id/pay`, `PATCH /api/bookings/:id/status`
- **Reviews**: `GET /api/reviews`, `POST /api/reviews`, `DELETE /api/reviews/:id`
- **Admin**: `GET /api/admin/reports`, `GET /api/admin/users`, `PATCH /api/admin/users/:id`

## Notes

- Payments are a **sandbox simulation** only. No real money is processed.
- Never commit `server/.env`. Use `server/.env.example` as the template.