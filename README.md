# EventEase — College Event Management Platform

**EventEase** is a full-stack college event management web application where students explore and register for campus events, organizers create events and track attendees, and admins moderate event approvals, statuses, categories, and users.

## Tech Stack

- **Frontend:** React.js (Vite + React Router), HTML, CSS, JavaScript
- **Backend:** Node.js, Express.js
- **Database:** MongoDB (Mongoose ODM)
- **Authentication:** JWT & `bcryptjs`
- **API Testing:** Postman collection included in `postman/EventEase_API.postman_collection.json`

## User Roles & Features

1. **Student**
   - Register/login & edit profile
   - Browse, search, and filter approved campus events by category (`Technical`, `Workshops`, `Cultural`, `Sports`, `Educational`, `Entertainment`) and status
   - View detailed event info, capacity, and organizer details
   - Register for events (receives unique ticket code) and cancel registrations
   - Manage "My Registrations" and read real-time platform notifications

2. **Organizer**
   - Create and edit campus events (submitted for admin approval)
   - Track approval status (`pending`, `approved`, `rejected` with admin feedback)
   - Update event lifecycle status (`upcoming`, `ongoing`, `completed`, `cancelled`)
   - View student attendee lists and ticket codes per event

3. **Admin**
   - Platform KPIs dashboard
   - Approve or reject submitted events (with optional rejection feedback)
   - Manage all events and event statuses
   - Manage users (search, filter by role, change roles, activate/suspend, delete)
   - Manage event categories

## Project Structure

```text
Event Manager/
├── client/                     # React frontend (Vite)
│   ├── src/
│   │   ├── api/                # API fetch client
│   │   ├── components/         # Navbar, EventCard, EventFormModal
│   │   ├── context/            # AuthContext, ToastContext
│   │   └── pages/              # Home, EventDetails, Dashboards, Auth, Notifications, Profile
│   └── vite.config.js
├── server/                     # Node.js + Express backend
│   ├── config/                 # MongoDB connection
│   ├── middleware/             # JWT auth & role-based access control
│   ├── models/                 # User, Category, Event, Registration, Notification
│   ├── routes/                 # auth, categories, events, registrations, notifications, admin
│   ├── utils/                  # Default category seeding
│   ├── seed.js                 # Database seed script
│   └── server.js               # Express entry point
├── postman/                    # Postman API collection
└── package.json
```

## Setup & Running Locally

### 1. Prerequisites
- Node.js (v18+)
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or set `MONGO_URI` in `server/.env`)

### 2. Install Dependencies
```bash
cd server
npm install
cd ../client
npm install
```

### 3. Configure Environment
Update `server/.env` if needed (defaults work with local MongoDB):
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/eventease
JWT_SECRET=eventease_super_secret_jwt_key_2026
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### 4. Seed Sample Data
```bash
npm run seed
```

Seeded accounts created by the seed script:
- **Admin:** `admin@gmail.com` / `admin123`
- **Organizer:** `omkar@gmail.com` / `omkar123`
- **Student:** `ronit@gmail.com` / `ronit123`

### 5. Run Backend & Frontend
In two terminals from the project root:
```bash
npm run dev:server
```
```bash
npm run dev:client
```
- Frontend runs at `http://localhost:5173`
- Backend API runs at `http://localhost:5000/api`
