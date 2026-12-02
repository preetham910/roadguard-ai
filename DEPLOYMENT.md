# RoadGuard AI – Free Cloud Deployment Guide

This guide deploys **RoadGuard AI** at **$0/month** using:
- **Database:** Neon Free PostgreSQL
- **Persistent Image Storage:** Cloudinary Free Tier (prevents image loss on Render Free ephemeral disks)
- **Backend API:** Render Free Web Service (FastAPI + Uvicorn)
- **Frontend SPA:** Cloudflare Pages (React + Vite)

---

## Step 1: Create a Neon Free PostgreSQL Database

1. Sign in to [Neon](https://neon.tech) and create a new project (e.g. `roadguard-ai`).
2. Copy the **Connection String** (Pooled or Direct). It looks like:
   ```text
   postgresql://neondb_owner:PASSWORD@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
   ```
3. Save this value — you will paste it into Render as `DATABASE_URL`.
   *(The backend automatically normalizes `postgres://` and `postgresql://` to `postgresql+psycopg://` and enables serverless connection recycling.)*

---

## Step 2: Create a Cloudinary Free Account (Persistent Image Storage)

Render's free filesystem is ephemeral (uploaded files disappear when the service sleeps or redeploys).
1. Sign up for a free account at [Cloudinary](https://cloudinary.com).
2. From the Cloudinary Dashboard, copy:
   - `Cloud Name` → `CLOUDINARY_CLOUD_NAME`
   - `API Key` → `CLOUDINARY_API_KEY`
   - `API Secret` → `CLOUDINARY_API_SECRET`

*(When these variables are set, uploaded road photos, YOLO bounding-box images, and segmentation overlays are stored permanently in Cloudinary and served over HTTPS.)*

---

## Step 3: Push Code Safely to GitHub

Before running `git push`, verify no secrets or local caches are staged:

```powershell
cd "c:\Users\Admin\Downloads\mini project\roadguard-ai"
git init
git status
```

Confirm `.gitignore` excludes:
- `.env` / `.env.*` (only `.env.example` should appear)
- `backend/.venv/`, `backend/roadguard.db`, `backend/uploads/`
- `frontend/node_modules/`, `frontend/dist/`
- `*.pt` weights and `training/dataset/` images

---

## Step 4: Deploy Backend on Render Free Web Service

1. In [Render](https://render.com), click **New → Web Service** and connect your GitHub repository.
2. Configure the service:
   - **Root Directory:** `backend`
   - **Runtime:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/api/health`
3. Add **Environment Variables** in Render:

| Key | Value |
| :--- | :--- |
| `PYTHON_VERSION` | `3.12.13` |
| `ENVIRONMENT` | `production` |
| `DATABASE_URL` | Your Neon PostgreSQL connection string |
| `JWT_SECRET` | A strong random 32+ character secret |
| `FRONTEND_URL` | Your Cloudflare Pages URL (set after Step 5, e.g. `https://roadguard-ai.pages.dev`) |
| `CORS_ORIGINS` | `https://roadguard-ai.pages.dev` (comma-separated if you also use a custom domain) |
| `CLOUDINARY_CLOUD_NAME` | Your Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Your Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Your Cloudinary API secret |

4. Deploy and verify `https://<your-render-service>.onrender.com/api/health` returns:
   - `"status": "ok"`
   - `"database": "connected"`
   - `"storage_mode": "cloudinary"`

> **Note on AI Mode:** If `backend/weights/best.pt` is not included, the backend runs in clearly labelled **Demo Mode** (`"inference_mode": "demo"`), keeping memory usage well within Render Free's 512 MB limit.

---

## Step 5: Deploy Frontend on Cloudflare Pages

1. In [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages → Create → Pages → Connect to Git**.
2. Select your GitHub repository and configure:
   - **Root Directory (Path):** `frontend`
   - **Build Command:** `npm run build`
   - **Build Output Directory:** `dist`
3. Add **Environment Variable** (for both Production and Preview):

| Key | Value |
| :--- | :--- |
| `VITE_API_URL` | `https://<your-render-service>.onrender.com` (no trailing slash) |

4. Deploy. Cloudflare Pages uses `frontend/public/_redirects` (`/* /index.html 200`) so all React Router pages (`/dashboard`, `/upload`, `/results`, `/map`, `/admin`) work on direct refresh.
5. Copy your final Cloudflare Pages URL (`https://....pages.dev`) back into Render's `FRONTEND_URL` and `CORS_ORIGINS` environment variables and redeploy Render if needed.

---

## Step 6: Post-Deployment Verification

1. Open `https://<your-site>.pages.dev/register` and create a new citizen account (`HTTP 201`).
2. Sign in on `/login`, upload a road image on `/upload`, and confirm the detection result renders from Cloudinary/Render and persists in Neon PostgreSQL across page reloads.
3. Sign in with the seeded Admin account (`admin@roadguard.ai` / `Admin@123`) on `/admin` and verify analytics, map markers, status updates, and CSV/PDF exports.
