# Ashish Kumar Yadav — Portfolio

Full-stack portfolio website with an Admin Dashboard, separated into `backend/` and `frontend/`.

## Folder Structure

```text
├── backend/          # Express 5 API, SQLite database, uploads, SSR theme/favicon injection
│   ├── server.js
│   ├── package.json
│   ├── db/           # database.js, themes.js, seedData.json, portfolio.sqlite
│   └── uploads/      # Uploaded images (portrait, project screenshots)
├── frontend/         # React 19 + Vite + Three.js + GSAP (public portfolio + /admin UI)
│   ├── index.html
│   ├── admin.html
│   ├── vite.config.js
│   ├── package.json
│   ├── public/assets/
│   ├── src/
│   └── dist/         # Production build served by backend
└── package.json      # Convenience scripts for both folders
```

## Setup & Run

### Configure MongoDB Atlas
Create `backend/.env` (see `backend/.env.example`):
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/?retryWrites=true&w=majority
MONGODB_DB_NAME=ashish_portfolio
```
> **Security:** Never commit `backend/.env` to GitHub. When deploying on Render / Railway / etc., set `MONGODB_URI` (and optionally `JWT_SECRET`, `ADMIN_PASSWORD`) in the hosting dashboard's Environment Variables.

### Live Deployment (Split Hosting)
- **Backend (Render):** `https://portfolio-do9x.onrender.com`
  - Root Directory: `backend`, Build Command: `npm install`, Start Command: `node server.js`
  - Env vars: `MONGODB_URI`, `MONGODB_DB_NAME=ashish_portfolio`, `JWT_SECRET`
- **Frontend (Netlify):**
  - Base directory: `frontend`, Build command: `npm run build`, Publish directory: `dist`
  - `frontend/netlify.toml` proxies `/api/*` and `/uploads/*` directly to the Render backend (no CORS issues).

### Install dependencies
```bash
npm run install:all
```

### Production (single server)
```bash
npm run build
npm start
```
- Portfolio: `http://localhost:5000`
- Admin Dashboard: `http://localhost:5000/admin`

### Development (separate terminals)
```bash
# Terminal 1 — Backend API (port 5000)
npm run dev:backend

# Terminal 2 — Frontend Vite dev server (port 5173, proxies /api & /uploads to 5000)
npm run dev:frontend
```

> **Note:** Change the default admin password from Admin Dashboard → **Security & Backup** before deploying publicly.
