# 🎨 PikaSketchbook

A personal sketchbook and photo journal — a small full-stack app built with **Flask**, **SQLite**, and a plain HTML/CSS/JS frontend. Upload drawings, let a local vision model title them, and browse everything as a blog, a gallery, or a calendar.

Everything runs on your own machine. Your artwork and metadata are **not** uploaded to GitHub or any cloud service.

## ✨ Features

| Area | What it does |
| --- | --- |
| **Single upload** | Add a drawing with a title, date, time, location, and description. Drag-and-drop or pick a file. |
| **Bulk upload + AI** | Drop several images at once. Each one is sent to a local [Ollama](https://ollama.com) vision model (`llava` by default) which writes a title and a short description. |
| **SQLite storage** | Metadata lives in `database.db`; image files live in `photos/`. Both are ignored by git so your collection stays private. |
| **Three views** | Chronological **blog**, responsive **gallery grid**, and a **calendar** that filters by upload date. |
| **Search & lightbox** | Live search across titles, descriptions, places, dates, and original filenames. The gallery opens a full-screen lightbox with previous/next, keyboard arrows, swipe, and a position counter. |
| **Fast thumbnails** | The gallery loads cached WebP thumbnails generated on first request; the lightbox loads the full image only when opened. |
| **Editing** | Update metadata and physically rotate the stored image (EXIF orientation is respected). |
| **Data tools** | Inspect the raw metadata as JSON, download a backup, delete one photo, or wipe everything. |
| **UI** | Single-page layout, dark mode, responsive design, Inter font. |

## 🤖 How the AI naming works

`app/backend/ai_analyzer.py` takes an uploaded image, base64-encodes it, and POSTs it to your local Ollama server:

- Default endpoint: `http://localhost:11434/api/generate`
- Default model: `llava`
- Both can be overridden with the `OLLAMA_URL` and `OLLAMA_MODEL` environment variables.
- The model is asked to reply with JSON containing `title` and `description`; the parser falls back gracefully if the reply is not valid JSON.

AI naming is only used by **bulk upload**. Single upload uses the metadata you type in. If Ollama is not running, bulk upload still saves the photos, but the titles/descriptions fall back to an error placeholder.

## 🖼️ Screenshots

### Main menu
![Main menu](Screenshots/mainmenu.png)

### Bulk upload
![Bulk upload](Screenshots/bulk%20upload.png)

### Gallery
![Gallery](Screenshots/gallery.png)

### Calendar
![Calendar](Screenshots/calender.png)

### Editing
![Edit photo](Screenshots/edit1.png)
![Edit photo advanced](Screenshots/edit2.png)

### Data management
![Export](Screenshots/export.png)
![Delete all](Screenshots/delte%20all.png)

## 🚀 Getting started

### Requirements

- **Python 3.9+**
- pip
- Optional: **Ollama** with a vision model, only if you want AI naming for bulk uploads:
  ```bash
  ollama pull llava
  ```

### Install

```bash
git clone https://github.com/Avdh512/PikaSketchbook.git
cd PikaSketchbook
python -m venv venv
```

Activate the virtual environment:

- **Windows:** `venv\Scripts\activate`
- **macOS/Linux:** `source venv/bin/activate`

Install dependencies:

```bash
pip install -r app/requirements.txt
```

### Run

```bash
cd app/backend
python app.py
```

Open <http://127.0.0.1:5000>. On first start the app creates `backend/photos/` and `backend/database.db` automatically.

By default Flask runs without the debugger. Set `FLASK_DEBUG=1` before starting if you want auto-reload and tracebacks:

```bash
# Windows PowerShell
$env:FLASK_DEBUG = "1"; python app.py
```

## 📁 Project structure

```text
PikaSketchbook/
├── app/
│   ├── backend/
│   │   ├── app.py            # Flask app, routes, SQLite access
│   │   ├── ai_analyzer.py    # Ollama client
│   │   ├── database.db       # created at runtime, git-ignored
│   │   ├── photos/           # uploaded images, git-ignored
│   │   └── .thumbnails/      # generated WebP cache, git-ignored
│   ├── frontend/
│   │   └── public/
│   │       ├── index.html
│   │       └── static/
│   │           ├── script.js
│   │           └── styles.css
│   └── requirements.txt
├── Screenshots/
├── .gitignore
├── LICENSE
└── README.md
```

## 🛠️ API

| Endpoint | Method | Description |
| --- | --- | --- |
| `/` | GET | Serves the single-page frontend. |
| `/api/upload_single` | POST | Upload one image with form fields: `image`, `name`, `date`, `time`, `location`, `description`. |
| `/api/bulk_upload` | POST | Upload `images[]`; each image gets an AI-generated title and description. |
| `/api/photos` | GET | All photo metadata, grouped by date. |
| `/api/photos/by-date/<date>` | GET | Photos for a specific `YYYY-MM-DD` date. |
| `/api/update_metadata` | POST | Update fields for a photo ID, including physical `rotation`. |
| `/api/delete_photo` | POST | Delete one photo by `id` from disk and database. |
| `/api/delete_all_photos` | POST | Delete every photo and every metadata row. Irreversible. |
| `/api/metadata` | GET | Raw metadata keyed by photo ID (JSON viewer/export). |
| `/api/stats` | GET | Totals, unique dates, and photos per date. |
| `/photos/<filename>` | GET | Serve an uploaded image. |
| `/thumbnails/<filename>` | GET | Serve (and lazily generate) a cached WebP thumbnail. |

## 🔒 Notes on data

- Uploaded files and `database.db` are deliberately **git-ignored**. They stay on the machine running Flask.
- GitHub only receives changes you explicitly commit and push.
- There is no authentication. Don't expose this app to the internet as-is — anyone who can reach it can delete your data. Add auth first if you want to host it.

## 📄 License

MIT — see [LICENSE](LICENSE).
