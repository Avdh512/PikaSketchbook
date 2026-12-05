<div align="center">
  <img src="Screenshots/react-gallery.jpg" alt="PikaSketchbook gallery" width="900" />
  <h1>PikaSketchbook</h1>
  <p><strong>A private sketchbook with a public reading room.</strong></p>
  <p>React 19 · TypeScript · Vite · Flask · SQLite · optional local AI</p>

  <p>
    <img alt="React" src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" />
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
    <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
    <img alt="Flask" src="https://img.shields.io/badge/Flask-3-000000?style=for-the-badge&logo=flask&logoColor=white" />
    <img alt="SQLite" src="https://img.shields.io/badge/SQLite-3-003B57?style=for-the-badge&logo=sqlite&logoColor=white" />
    <img alt="MIT License" src="https://img.shields.io/badge/License-MIT-2EA44F?style=for-the-badge" />
  </p>
</div>

PikaSketchbook is a working archive for drawings and the stories around them. The owner uploads, edits, tags, albums, favorites, and backs up the collection behind a password. Visitors get a calm public gallery, journal, and calendar generated from the same metadata.

Everything stays on your own server: images, database, and story text. GitHub only receives code you explicitly commit.

> **Latest drop:** the archive now holds **33 drawings** across 2025-2026, including the December sketchbook batch, with duplicate files removed and the rotated/cropped pages cleaned up.

## Two ways to read it

| For the owner | For visitors |
| --- | --- |
| Upload one sketch or a whole stack<br>AI naming when Ollama is available<br>Edit titles, stories, tags, and albums<br>Favorites, calendar, JSON export, guarded delete | Browse the public gallery<br>Read the chronological journal<br>Explore by date, tag, album, or search<br>Open any piece in the lightbox |
| ![Upload](Screenshots/react-upload.jpg) | ![Gallery](Screenshots/react-gallery.jpg) |

## A look inside

| The archive | The journal |
| --- | --- |
| ![Gallery](Screenshots/react-gallery.jpg) | ![Journal](Screenshots/react-journal.jpg) |

| Lightbox | Calendar |
| --- | --- |
| ![Lightbox](Screenshots/react-lightbox.jpg) | ![Calendar](Screenshots/react-calendar.jpg) |

<div align="center">
  <img src="Screenshots/react-mobile.jpg" alt="PikaSketchbook on mobile" width="340" />
</div>

## ✨ What it does

| Area | Details |
| --- | --- |
| **Gallery** | Masonry archive with cached WebP thumbnails, favorites, album badges, tag chips, and a full-screen lightbox with keyboard and swipe navigation. |
| **Journal** | Chronological entries with titles, dates, places, descriptions, tags, and albums. |
| **Calendar** | Month view with per-day counts; open any day to revisit its drawings. |
| **Single upload** | Drag-and-drop one image with a title, date, time, location, album, tags, and story. |
| **AI import** | Drop a stack of images; each is analyzed one at a time by a local vision model and saved with an editable title, description, tags, and alt text. Falls back gracefully if Ollama is unavailable. |
| **Editing** | Refine metadata, rotate the stored image, favorite a piece, or delete it with a confirmation step. |
| **Search & filters** | Live search across titles, stories, places, tags, albums, and filenames; combine with favorites, album, and tag filters. |
| **Data tools** | Stats, raw JSON inspection, downloadable JSON backup, refresh, and a guarded “delete everything” action. |
| **Public reading, private editing** | Visitors can browse, search, and open the journal without an account. Upload, edit, favorite, and delete actions require the owner password. |
| **SEO basics** | Per-page titles, descriptions, canonical URLs, Open Graph/Twitter metadata, JSON-LD, `robots.txt`, and a dynamic `sitemap.xml`. |
| **UI** | Responsive app shell, dark mode, accessible focus states, toasts, skeletons, and reduced-motion support. |
| **Design system** | Warm paper-and-ink palette, Fraunces display type, Inter UI type, semantic tokens, and a hand-built component layer. |

## 🧱 Stack

- **Frontend:** React 19, TypeScript, Vite, React Router, Lucide icons, hand-written design system (no UI framework).
- **Backend:** Flask, SQLite, Pillow, Requests.
- **AI:** Ollama vision models (`llava` by default).
- **Production:** Gunicorn in Docker, with a persistent data volume.

## Design tooling

This project uses two optional design skills when working with an AI coding agent:

- **[Impeccable](https://impeccable.style/)** — design direction, critique, polish, and the design detector. Install it into the project:
  ```bash
  npx impeccable install --providers=opencode --scope=project --yes
  npx impeccable hooks on
  ```
  The durable product brief lives in [`PRODUCT.md`](PRODUCT.md). Generated screenshots and local consent live under `.impeccable/` and are git-ignored.

- **[UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)** — searchable UI/UX guidance. Install the skill directory under `~/.config/opencode/skills/ui-ux-pro-max` (or your agent's skills folder). The local search script requires Python 3.

These are development aids, not runtime dependencies. The production app only needs Python, Node for the build, and the packages in `app/requirements.txt` / `app/frontend/package.json`.

## 🚀 Quick start

### Requirements

- Python **3.10+**
- Node.js **20+** and npm
- Optional: Ollama with a vision model
  ```bash
  ollama pull llava
  ```

### 1. Backend

```bash
git clone https://github.com/your-username/PikaSketchbook.git
cd PikaSketchbook
python -m venv .venv
```

Activate it:

- **Windows:** `.venv\Scripts\activate`
- **macOS/Linux:** `source .venv/bin/activate`

Install and run:

```bash
pip install -r app/requirements.txt
cd app/backend
python app.py
```

The API runs at <http://127.0.0.1:5000>.

### 2. Frontend

In a second terminal:

```bash
cd app/frontend
npm install
npm run build
```

Now open <http://127.0.0.1:5000>. Flask serves the built React app from `app/frontend/dist`.

### Frontend development mode

Run Flask on port `5000` and Vite on port `5173`:

```bash
cd app/frontend
npm run dev
```

Open <http://127.0.0.1:5173>. Vite proxies `/api`, `/photos`, and `/thumbnails` to Flask, with hot reload for React.

> Flask shows a clear “frontend is not built yet” message if `dist/` is missing.

## 🤖 AI naming

`app/backend/ai_analyzer.py` sends the image to an Ollama `/api/generate` endpoint and asks for JSON:

```json
{ "title": "...", "description": "...", "tags": ["..."], "alt_text": "..." }
```

Environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `OLLAMA_URL` | `http://localhost:11434/api/generate` | Ollama endpoint |
| `OLLAMA_MODEL` | `llava` | Vision model |
| `OLLAMA_TIMEOUT` | `180` | Request timeout in seconds |

You can also choose a model per bulk import from the UI. If Ollama is down, import still succeeds and uses a filename-based title (`AI fallback` is shown in the import log).

## 🔒 Authentication

Set `APP_PASSWORD` to protect owner actions. Public visitors can still read the gallery, journal, calendar, photos, and thumbnails. Writes and admin data (`/api/upload_single`, `/api/update_metadata`, `/api/metadata`, etc.) require the owner session. If `APP_PASSWORD` is empty, the app is fully open — intended only for local use.

```bash
# PowerShell
$env:APP_PASSWORD = "a-long-password"
$env:SECRET_KEY = "a-long-random-string"
python app.py
```

| Variable | Required | Notes |
| --- | --- | --- |
| `APP_PASSWORD` | For hosting | Shared password for the sketchbook. |
| `SECRET_KEY` | Recommended | Signs session cookies. Set a long random value in production; otherwise a key is derived from `APP_PASSWORD`. |
| `DATA_DIR` | Optional | Folder for `database.db`, `photos/`, and `.thumbnails/`. Defaults to `app/backend`. |
| `SESSION_COOKIE_SECURE` | On HTTPS | Set to `1` so the session cookie is only sent over HTTPS. |
| `MAX_UPLOAD_MB` | Optional | Per-request upload limit. Defaults to `50`. |
| `FLASK_DEBUG` | Optional | `1` enables Flask debug mode locally. |

The React app calls `/api/session` on load, shows a login screen when needed, and exposes lock/logout actions. API calls return `401 JSON` when the session is missing.

## 🐳 Docker

Build and run with a persistent data volume:

```bash
docker build -t pikasketchbook .
docker run -d --name pikasketchbook \
  -p 8000:8000 \
  -e APP_PASSWORD="change-me" \
  -e SECRET_KEY="change-me-too" \
  -v pikasketchbook-data:/data \
  pikasketchbook
```

Open <http://127.0.0.1:8000>. The image builds the React app in a Node stage, then serves it with Gunicorn from a slim Python image. `/data` holds the database, photos, and thumbnails.

Or use Docker Compose:

```bash
cp .env.example .env   # edit the password and secret
docker compose up --build
```

## ☁️ Deploy online

### Render (blueprint included)

1. Push the repository to GitHub.
2. In Render, choose **New → Blueprint** and select the repo. `render.yaml` creates a Docker web service.
3. Set `APP_PASSWORD` when prompted. `SECRET_KEY` is generated automatically by Render.
4. Keep the `/data` disk (1 GB by default) so uploads survive redeploys.
5. Optional: set `OLLAMA_URL` to an Ollama server reachable from Render. Without it, AI import falls back to filename titles.

Health check: `GET /healthz`.

### Fly.io / Railway / VPS

Any host that can run the included `Dockerfile` works. Mount a persistent volume at `/data`, set `APP_PASSWORD` and `SECRET_KEY`, and route traffic to port `8000`.

For a plain VPS with Gunicorn:

```bash
cd app/backend
gunicorn --bind 0.0.0.0:8000 --workers 2 --threads 4 --timeout 300 wsgi:app
```

Put Nginx/Caddy in front for HTTPS. **Do not expose the app without `APP_PASSWORD`.**

## 📁 Project structure

```text
PikaSketchbook/
├── app/
│   ├── backend/
│   │   ├── app.py             # Flask app, routes, SQLite, auth
│   │   ├── ai_analyzer.py     # Ollama client + fallback
│   │   ├── wsgi.py            # Gunicorn entry point
│   │   ├── database.db        # runtime, git-ignored
│   │   ├── photos/            # runtime, git-ignored
│   │   └── .thumbnails/       # runtime cache, git-ignored
│   ├── frontend/
│   │   ├── src/
│   │   │   ├── api/           # typed fetch client
│   │   │   ├── components/    # shell, filters, lightbox, dropzone…
│   │   │   ├── context/       # photos, filters, auth, toasts
│   │   │   ├── pages/         # gallery, journal, upload, import…
│   │   │   ├── lib/           # formatting helpers
│   │   │   └── styles/        # design system
│   │   ├── index.html
│   │   ├── package.json
│   │   └── vite.config.ts
│   └── requirements.txt
├── Dockerfile
├── docker-compose.yml
├── render.yaml
├── PRODUCT.md                 # durable product/design context
├── .env.example
├── .gitignore
├── LICENSE
└── README.md
```

## 🛠️ API

| Endpoint | Method | Description |
| --- | --- | --- |
| `/` · `/login` | GET | React app (login screen is rendered when auth is required). |
| `/api/session` | GET | `{ authEnabled, authenticated }` |
| `/api/login` | POST | `{ password }` → signed session cookie. |
| `/api/logout` | POST | Clears the session. |
| `/healthz` | GET | Hosting health check. |
| `/api/upload_single` | POST | One image with `image`, `name`, `date`, `time`, `location`, `description`, `tags`, `album`. |
| `/api/bulk_upload` | POST | `images[]`, optional `model` and `album`; returns AI metadata. |
| `/api/photos` | GET | All metadata grouped by date. |
| `/api/photos/by-date/<date>` | GET | Photos for `YYYY-MM-DD`. |
| `/api/update_metadata` | POST | Update title, date, location, story, tags, album, favorite, or rotation. |
| `/api/delete_photo` | POST | Delete one photo by `id`. |
| `/api/delete_all_photos` | POST | Delete every file and metadata row. |
| `/api/metadata` | GET | Raw metadata keyed by photo ID. |
| `/api/stats` | GET | Totals and dates. |
| `/photos/<filename>` | GET | Full image. |
| `/thumbnails/<filename>` | GET | Cached WebP thumbnail. |

## 🗄️ Backups

- **JSON:** Data & backup → **Export JSON**.
- **Full archive:** copy `DATA_DIR` (default `app/backend/`), which contains `database.db` and `photos/`.
- Docker/Render: snapshot the `/data` volume.

## Credits

- Concept, artwork, and product direction: the PikaSketchbook owner
- Design system, React frontend, Flask backend, and documentation: PikaSketchbook contributors
- AI-assisted design and engineering: **OpenCode** (DeepSeek V4.1 Flash 1017), using the **Impeccable** and **UI UX Pro Max** design skills
- Fonts: Fraunces and Inter via Google Fonts
- Icons: Lucide

## 📄 License

MIT — see [LICENSE](LICENSE). The license notice also credits the AI-assisted development work.
