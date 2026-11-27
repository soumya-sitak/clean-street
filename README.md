# Cleen Street

A civic cleanliness and waste-reporting platform connecting citizens, street cleaners, and city administrators: **Report it, Clean it, Verify it.**

---

## 📋 Prerequisites

- **Node.js**: v20 or higher (v24 recommended with built-in `node:sqlite`)
- **npm**: v9 or higher
- **Git**

---

## 🚀 Getting Started

### 1. Clone the repository
```bash
git clone https://github.com/<YOUR-USERNAME>/cleen-street.git
cd cleen-street
```

### 2. Run the application

#### Option A — Single Command (Recommended)
Use the included startup script, which automatically installs any missing dependencies and boots both the backend API and frontend dev server:

```bash
chmod +x start.sh
./start.sh
```

#### Option B — Manual Setup (Separate Terminals)

**Terminal 1 (Backend API):**
```bash
cd server
npm install
npm start
```
*Backend runs on: `http://localhost:4000`*

**Terminal 2 (Frontend App):**
```bash
npm install
npm run dev
```
*Frontend runs on: `http://localhost:5173`*

---

## 🔑 Demo Accounts

The database comes pre-seeded with sample data and accounts for testing all user roles:

| Role | Email | Password | What You Can Do |
|------|-------|----------|-----------------|
| **Citizen** | `user@cleenstreet.com` | `user123` | Report waste with GPS & photo, track status, rate & verify resolved work |
| **Cleaner** | `cleaner@cleenstreet.com` | `cleaner123` | View open neighborhood tasks, accept jobs, upload after-work cleanup photos |
| **Admin** | `admin@cleenstreet.com` | `admin123` | View city-wide statistics, assign tasks to cleaners, manage status, delete |

*(You can also click "Register" on the login page to create your own account)*

---

## 🌐 Public Sharing / Tunnels

If you want to expose the application to the internet (e.g. for testing on mobile or sharing with teammates):

```bash
# Using Cloudflare Tunnels (free, no sign-up needed)
cloudflared tunnel --url http://localhost:5173
```

> **Note:** The Vite development server includes a built-in reverse proxy that routes `/api` and `/uploads` directly to the backend server. Anyone accessing your tunnel URL will have full access to authentication, image uploads, and live complaints through a single link.

---

## 🛠️ Tech Stack & Architecture

### Backend (`/server`)
- **Runtime**: Node.js
- **Database**: Embedded SQLite using `node:sqlite` (`cleen.db`) with WAL mode
- **Server Framework**: Express.js REST API
- **Auth**: JWT (JSON Web Tokens) with 7-day expiration + Bcrypt password hashing
- **Media Uploads**: Multer disk storage storing before/after photos in `server/uploads/`
- **Notifications**: Automated in-app notification triggers on complaint assignments and status changes

### Frontend (`/src`)
- **Framework**: React 18 + Vite
- **Styling**: Tailwind CSS v4
- **State Management**: Redux Toolkit (Async Thunks) for complaints, auth, and notifications
- **Routing**: React Router v6 with role-based `ProtectedRoute` guards
- **Animations & Carousels**: GSAP, ScrollTrigger, Swiper
- **Maps**: OpenStreetMap integration with browser Geolocation API

---

## 📂 Project Structure

```
cleen-street/
├── server/
│   ├── index.js          # Express API server & routes
│   ├── db.js             # SQLite schema, tables & initial seeds
│   ├── middleware.js     # JWT verification & role authorization
│   ├── package.json      # Backend dependencies
│   └── uploads/          # Uploaded complaint before/after photos
├── src/
│   ├── components/       # Reusable UI (Navbar, ComplaintCard, Timeline, etc.)
│   ├── pages/            # Views (Home, Report, Track, Dashboard, Admin, Profile)
│   ├── store/            # Redux slices (authSlice, complaintsSlice, notificationsSlice)
│   └── lib/              # API client (api.js), utils & GSAP setup
├── start.sh              # Unified dev runner
├── vite.config.js        # Vite config with reverse proxy & tunnel support
└── README.md
```

---

## 📜 License
MIT License. Open source and ready to customize for your community or municipality.
