# Ashish Kumar Yadav — Portfolio

Full-stack portfolio website separated into 3 independent apps: `backend/`, `frontend/`, and `admin/`.

## Folder Structure

```text
├── backend/          # Express 5 API, MongoDB Atlas database, uploads, SSR theme/favicon injection
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   ├── db/           # database.js, themes.js, seedData.json
│   └── uploads/      # Uploaded images (portrait, project screenshots)
├── frontend/         # Public portfolio ONLY (React 19 + Vite + Three.js + GSAP — NO /admin route!)
│   ├── index.html
│   ├── vite.config.js
│   ├── netlify.toml  # Proxies /api & /uploads to Render; returns 404 on /admin & /admin/*
│   ├── public/       # assets/avatar.png, 404.html
│   ├── src/
│   └── dist/
├── admin/            # Standalone Admin Dashboard (React 19 + Vite)
│   ├── index.html
│   ├── vite.config.js
│   ├── netlify.toml  # Proxies /api & /uploads to Render
│   ├── public/assets/
│   ├── src/
│   └── dist/
└── package.json      # Convenience scripts for all 3 folders
```

## Live Deployment (Split Hosting)
- **Backend (Render):** `https://portfolio-do9x.onrender.com`
  - Root Directory: `backend`, Build Command: `npm install`, Start Command: `node server.js`
  - Env vars: `MONGODB_URI`, `MONGODB_DB_NAME=ashish_portfolio`, `JWT_SECRET`
  - `/admin` is blocked with HTTP `404` on the backend.
- **Public Frontend (Netlify):**
  - Base directory: `frontend`, Build command: `npm run build`, Publish directory: `dist`
  - `frontend/netlify.toml` proxies `/api/*` & `/uploads/*` to Render and returns `404` for `/admin` & `/admin/*`.
- **Admin Dashboard (Separate Netlify site OR local):**
  - Base directory: `admin`, Build command: `npm run build`, Publish directory: `dist`
  - Optional env var: `VITE_PORTFOLIO_URL=https://<your-portfolio-site>.netlify.app`

## Local Setup & Run

```bash
npm run install:all
npm run build:all

# Terminal 1 — Backend API (port 5000)
npm run dev:backend

# Terminal 2 — Public Portfolio (port 5173)
npm run dev:frontend

# Terminal 3 — Standalone Admin Dashboard (port 5174)
npm run dev:admin
```
