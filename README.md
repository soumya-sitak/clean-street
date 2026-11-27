# Cleen Street

A civic cleanliness and waste-reporting platform connecting citizens, street cleaners, and city administrators: **Report it, Clean it, Verify it.**

---

## 🚀 Quick Start (One Command)

To run the entire app (both the backend API and the Vite frontend simultaneously):

```bash
cd /home/soumya/Downloads/cleen-street
./start.sh
```

- **Frontend Web App:** [http://localhost:5173](http://localhost:5173)
- **Backend API & File Server:** [http://localhost:4000](http://localhost:4000)

---

## 🔑 Demo Accounts

Use any of these pre-seeded accounts to explore the different roles:

| Role | Email | Password | What You Can Do |
|------|-------|----------|-----------------|
| **Citizen** | `user@cleenstreet.com` | `user123` | Report waste with GPS & photo, track status, rate & verify resolved work |
| **Cleaner** | `cleaner@cleenstreet.com` | `cleaner123` | View open neighborhood tasks, accept jobs, upload after-work cleanup photos |
| **Admin** | `admin@cleenstreet.com` | `admin123` | View city-wide statistics, assign tasks to cleaners, manage status, delete |

---

## 🛠️ Tech Stack & Architecture

### Backend (`/server`)
- **Node.js** with built-in `node:sqlite` database (`cleen.db`)
- **Express.js** REST API with CORS & file serving
- **JWT** (JSON Web Tokens) authentication with role-based authorization
- **Bcrypt** password hashing
- **Multer** for multipart image uploads (before-photos & cleaner after-photos saved to `/server/uploads`)
- **Notification system** triggering updates on complaint status, assignments, and ratings

### Frontend (`/src`)
- **React 18** with **Vite**
- **Redux Toolkit** + `createAsyncThunk` managing auth, complaints, and live notifications
- **Tailwind CSS v4** for modern styling
- **React Router v6** with protected route guards by user role
- **GSAP & ScrollTrigger** animations
- **OpenStreetMap & Geolocation API** for coordinates and map previews

---

## 📂 Project Structure

```
cleen-street/
├── server/
│   ├── index.js          # Express API endpoints & file upload handling
│   ├── db.js             # SQLite schema, tables & initial seeds
│   ├── middleware.js     # JWT verification & role-based route protection
│   ├── package.json      # Server dependencies
│   └── uploads/          # Uploaded before/after complaint photos
├── src/
│   ├── components/       # UI elements (Navbar, ComplaintCard, Timeline, etc.)
│   ├── pages/            # Page views (Home, Report, Track, Dashboard, Admin, Profile)
│   ├── store/            # Redux slices (authSlice, complaintsSlice, notificationsSlice)
│   └── lib/              # API client (api.js), utils & GSAP setup
├── start.sh              # Unified launcher for API + Frontend
└── README.md
```
