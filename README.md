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
