# Masha Catering & Events

React + Vite public website with an Express, MongoDB, and Mongoose API and a
separate administrator area.

## Requirements

- Node.js 20.19 or newer
- npm
- MongoDB running locally or a MongoDB connection URI

## Windows setup

From the project directory in PowerShell, install both frontend and backend
dependencies and create the private backend environment file:

```powershell
npm run install:all
Copy-Item server\.env.example server\.env
```

Edit `server\.env` and set `MONGODB_URI` and a random `SESSION_SECRET` of at
least 32 characters. Keep `.env` files and credentials out of source control.
For local development, the example config allows both `http://localhost:5173`
and `http://127.0.0.1:5173`; the API listens on port `4000`.

Seed the existing public copy and service/category defaults, then create the
first administrator:

```powershell
npm --prefix server run seed
npm run admin:create
```

The admin setup prompts for an email and a hidden password (12–200 characters).
It refuses to create another administrator if one already exists.
The seed does not invent menu dishes, gallery uploads, or client reviews; add
approved menu and gallery records through the admin area, and approve reviews
before they appear publicly.

## Running Frontend and Backend

You can run both servers simultaneously with a single command, or run them separately in individual terminals.

### 1. Run Both Frontend and Backend Together (Recommended)

From the project root directory:

```powershell
npm run dev:all
```

This starts both:
- **Frontend (Vite):** `http://localhost:5173`
- **Backend (Express API):** `http://localhost:4000`

---

### 2. Run Frontend and Backend Separately

#### Running the Frontend (Vite)
From the root directory:

```powershell
npm run dev
# or
npm run dev:frontend
```
- Local URL: `http://localhost:5173`
- Admin Login: `http://localhost:5173/admin/login`
- Vite automatically proxies `/api`, `/uploads`, and `/video-uploads` requests to `http://localhost:4000`.

#### Running the Backend (Express API)
You can run it from the root directory:

```powershell
npm run dev:backend
```

Or by navigating into the `server` directory:

```powershell
cd server
npm run dev
```
- API Base URL: `http://localhost:4000`
- API Health Check: `http://localhost:4000/api/health`

---

### 3. Production Run Commands

#### Frontend
```powershell
# Build static assets
npm run build

# Preview production build locally
npm run preview
```

#### Backend
```powershell
# From root directory:
npm run start:backend

# Or from server directory:
cd server
npm start
```

---

If MongoDB is not configured, the API can start for health checks but
data-dependent requests return `503 database_unavailable`. Booking and review
submissions are saved only after the database is available. SMTP notifications
are optional; set the `SMTP_*`, `MAIL_FROM`, and `ADMIN_NOTIFICATION_EMAIL`
values in `server\.env` to enable them. Uploaded JPEG, PNG, and WebP files are
stored locally under `server\uploads`. Video testimonials use the separate
`VIDEO_UPLOAD_DIR` directory (default `server\uploads\videos` in development).

## Validation and production

```powershell
npm test
npm run build
```

For production, configure `NODE_ENV=production`, use a strong private
`SESSION_SECRET`, set `COOKIE_SECURE=true`, and configure `TRUST_PROXY` when
behind a trusted TLS-terminating proxy. The frontend and API should be exposed
through the same site origin, with `/api`, `/uploads`, and `/video-uploads`
forwarded to the API; set `CORS_ORIGINS` to the actual website origin. Set
`VIDEO_UPLOAD_DIR` to the absolute path of a mounted persistent volume before
starting the production API. Video records are stored in MongoDB while video
files are stored in that volume; back up both together. The API refuses to
start in production if this directory is not explicitly configured.

See [server/API.md](./server/API.md) for API routes, response shapes, and
security behavior.
