# backend/app.py
import sqlite3
from flask import Flask, g, request, jsonify, send_from_directory, make_response, session, redirect, url_for
import os
import uuid
import hashlib
import hmac
from datetime import datetime, timedelta
from werkzeug.utils import secure_filename
from ai_analyzer import ollama_analyze_image 
from PIL import Image, ImageOps 

# Get the absolute path to the directory where this script is located.
basedir = os.path.abspath(os.path.dirname(__file__))

# Database and Uploads Configuration.
# DATA_DIR lets a host mount one persistent volume for the database and images.
DATA_DIR = os.path.abspath(os.environ.get('DATA_DIR', '').strip() or basedir)
DATABASE = os.path.join(DATA_DIR, 'database.db')
UPLOAD_FOLDER = os.path.join(DATA_DIR, 'photos')
THUMBNAIL_FOLDER = os.path.join(DATA_DIR, '.thumbnails')
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'jfif', 'webp', 'tiff', 'bmp', 'heic'}
THUMBNAIL_SIZE = (640, 640)

# Ensure the uploads folder exists
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(THUMBNAIL_FOLDER, exist_ok=True)

FRONTEND_DIST = os.path.abspath(os.path.join(basedir, '..', 'frontend', 'dist'))

# Create a Flask web application instance. The production build lives in
# app/frontend/dist; Vite serves a live dev server on port 5173.
app = Flask(__name__,
            template_folder=FRONTEND_DIST,
            static_folder=os.path.join(FRONTEND_DIST, 'assets'),
            static_url_path='/assets')

# --- Authentication ---
# Set APP_PASSWORD in the environment to protect the whole sketchbook.
# When it is empty (local development) the app stays open.
APP_PASSWORD = os.environ.get('APP_PASSWORD', '').strip()
SECRET_KEY = os.environ.get('SECRET_KEY', '').strip()
if not SECRET_KEY:
    seed = f'pikasketchbook:{APP_PASSWORD or "local-development"}'
    SECRET_KEY = hashlib.sha256(seed.encode('utf-8')).hexdigest()

app.secret_key = SECRET_KEY
app.permanent_session_lifetime = timedelta(days=30)
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE='Lax',
    SESSION_COOKIE_SECURE=os.environ.get('SESSION_COOKIE_SECURE', '0') == '1',
    MAX_CONTENT_LENGTH=int(os.environ.get('MAX_UPLOAD_MB', '50')) * 1024 * 1024,
)

@app.after_request
def add_security_headers(response):
    response.headers.setdefault('X-Content-Type-Options', 'nosniff')
    response.headers.setdefault('X-Frame-Options', 'SAMEORIGIN')
    response.headers.setdefault('Referrer-Policy', 'strict-origin-when-cross-origin')
    response.headers.setdefault('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
    return response

PUBLIC_ENDPOINTS = {
    'home', 'login', 'logout', 'healthz', 'static', 'favicon',
    'api_session', 'api_login', 'api_logout', 'spa_fallback',
    'robots_txt', 'sitemap_xml',
}

# Public visitors may read the collection, but never change it.
PUBLIC_READ_ENDPOINTS = {
    'get_photos', 'get_photos_by_date', 'serve_photo', 'serve_thumbnail',
}

def render_spa():
    """Serve the React single-page app, with a useful message before a build."""
    index_path = os.path.join(FRONTEND_DIST, 'index.html')
    if not os.path.isfile(index_path):
        return (
            'PikaSketchbook frontend is not built yet. Run:\n\n'
            '  cd app/frontend\n'
            '  npm install\n'
            '  npm run build\n',
            503,
            {'Content-Type': 'text/plain; charset=utf-8'},
        )
    return send_from_directory(FRONTEND_DIST, 'index.html')

@app.before_request
def require_login():
    """Allow public reading; require a session for writes and admin data."""
    if not APP_PASSWORD:
        return None
    if session.get('authenticated'):
        return None
    if request.endpoint in PUBLIC_ENDPOINTS:
        return None
    if request.method == 'GET' and request.endpoint in PUBLIC_READ_ENDPOINTS:
        return None

    # The React client expects JSON for API calls, not an HTML redirect.
    if request.path.startswith('/api/'):
        return jsonify({'error': 'Authentication required'}), 401
    # Public page routes stay readable; React shows the owner sign-in screen
    # only when an admin route is requested.
    return None

@app.route('/')
@app.route('/login')
def home():
    """Serve the React app; it renders the login screen when needed."""
    return render_spa()

@app.route('/favicon.svg')
@app.route('/favicon.ico')
def favicon():
    """Serve the build's favicon without exposing the whole dist directory."""
    icon = os.path.join(FRONTEND_DIST, 'favicon.svg')
    if os.path.isfile(icon):
        return send_from_directory(FRONTEND_DIST, 'favicon.svg', mimetype='image/svg+xml')
    return '', 204

@app.route('/api/session', methods=['GET'])
def api_session():
    """Tell the React client whether auth is enabled and satisfied."""
    return jsonify({
        'authEnabled': bool(APP_PASSWORD),
        'authenticated': bool(not APP_PASSWORD or session.get('authenticated')),
    })

@app.route('/api/login', methods=['POST'])
def api_login():
    """Shared-password login for the private sketchbook."""
    if not APP_PASSWORD:
        return jsonify({'message': 'Authentication is disabled.'})

    data = request.get_json(silent=True) or {}
    supplied = str(data.get('password', ''))
    if hmac.compare_digest(supplied, APP_PASSWORD):
        session.permanent = True
        session['authenticated'] = True
        return jsonify({'message': 'Signed in.'})
    return jsonify({'error': 'Incorrect password. Try again.'}), 401

@app.route('/api/logout', methods=['POST'])
def api_logout():
    session.clear()
    return jsonify({'message': 'Signed out.'})

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('login'))

@app.route('/healthz')
def healthz():
    """Lightweight health check for hosting platforms."""
    return jsonify({'status': 'ok', 'app': 'PikaSketchbook'})

@app.route('/robots.txt')
def robots_txt():
    """Point crawlers at the public reading surfaces."""
    body = (
        "User-agent: *\n"
        "Allow: /\n"
        "Disallow: /api/\n"
        "Disallow: /upload\n"
        "Disallow: /bulk\n"
        "Disallow: /edit\n"
        "Disallow: /data\n"
        "Disallow: /login\n"
        f"Sitemap: {request.url_root.rstrip('/')}/sitemap.xml\n"
    )
    return make_response(body, 200, {'Content-Type': 'text/plain; charset=utf-8'})

@app.route('/sitemap.xml')
def sitemap_xml():
    """Public routes with the newest archive timestamp."""
    base = request.url_root.rstrip('/')
    db = get_db()
    newest = db.execute('SELECT MAX(lastModified) AS newest FROM photos').fetchone()['newest']
    lastmod = (newest or datetime.now().isoformat())[:10]
    urls = ('/gallery', '/blog', '/calendar')
    entries = ''.join(
        f'<url><loc>{base}{path}</loc><lastmod>{lastmod}</lastmod></url>'
        for path in urls
    )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        f'{entries}</urlset>'
    )
    return make_response(xml, 200, {'Content-Type': 'application/xml; charset=utf-8'})

# --- Helper Functions ---

def allowed_file(filename):
    """Checks if the file extension is allowed."""
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def get_db():
    """Opens a new database connection for the current application context."""
    db = getattr(g, '_database', None)
    if db is None:
        db = g._database = sqlite3.connect(DATABASE, timeout=10)
        db.row_factory = sqlite3.Row # Allows accessing columns by name
        db.execute('PRAGMA busy_timeout = 5000')
    return db

@app.teardown_appcontext
def close_connection(exception):
    """Closes the database connection at the end of a request."""
    db = getattr(g, '_database', None)
    if db is not None:
        db.close()

def init_db():
    """Initializes the database schema and applies light migrations."""
    with app.app_context():
        db = get_db()
        cursor = db.cursor()
        cursor.execute('PRAGMA journal_mode=WAL')
        
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS photos (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                fileName TEXT NOT NULL UNIQUE,
                photoDateTime TEXT NOT NULL,
                location TEXT,
                description TEXT,
                fileSize INTEGER,
                uploadTime TEXT,
                lastModified TEXT,
                originalName TEXT,
                tags TEXT DEFAULT '',
                altText TEXT DEFAULT '',
                album TEXT DEFAULT '',
                favorite INTEGER DEFAULT 0
            )
        ''')
        db.commit()

        # Add columns introduced after the first release.
        existing = {row[1] for row in cursor.execute('PRAGMA table_info(photos)').fetchall()}
        for column, ddl in (
            ('tags', "TEXT DEFAULT ''"),
            ('altText', "TEXT DEFAULT ''"),
            ('album', "TEXT DEFAULT ''"),
            ('favorite', "INTEGER DEFAULT 0"),
        ):
            if column not in existing:
                try:
                    cursor.execute(f'ALTER TABLE photos ADD COLUMN {column} {ddl}')
                except sqlite3.OperationalError as e:
                    # Two Gunicorn workers can race through the same migration.
                    if 'duplicate column name' not in str(e).lower():
                        raise
        db.commit()
        print(f"Database initialized and 'photos' table ready at: {DATABASE}")

def clean_tags(raw):
    """Normalize tags from a list or comma-separated string."""
    if isinstance(raw, str):
        raw = raw.split(',')
    if not isinstance(raw, list):
        return ''

    tags = []
    for value in raw:
        tag = str(value).strip().lower().lstrip('#').strip()
        if tag and tag not in tags:
            tags.append(tag)
    return ','.join(tags[:12])

def organize_photos_by_date(photos_list):
    """Organize photos by date for frontend display."""
    organized = {}
    for photo_data in photos_list:
        date_key = photo_data['photoDateTime'][:10]  # Extract YYYY-MM-DD
        if date_key not in organized:
            organized[date_key] = []
        organized[date_key].append(photo_data)
    return organized

def public_photo_view(photo):
    """Strip owner-only fields from a public photo response."""
    data = dict(photo)
    data['favorite'] = 0
    data['originalName'] = ''
    data['fileSize'] = 0
    data['uploadTime'] = ''
    return data

def viewer_is_owner():
    return bool(not APP_PASSWORD or session.get('authenticated'))

def thumbnail_name(filename):
    """Return the cached thumbnail filename for a stored photo."""
    return os.path.splitext(filename)[0] + '.webp'

def remove_thumbnail(filename):
    """Best-effort removal of a cached thumbnail."""
    path = os.path.join(THUMBNAIL_FOLDER, thumbnail_name(filename))
    try:
        os.remove(path)
    except FileNotFoundError:
        pass
    except OSError as e:
        print(f"WARNING: Could not remove thumbnail {path}: {e}")

def rotate_image_file(filepath, rotation_degrees):
    """Physically rotate an image file and save it."""
    print(f"INFO: Attempting to rotate image: {filepath} by {rotation_degrees} degrees.")
    try:
        with Image.open(filepath) as img:
            # Apply EXIF orientation if present before rotating
            img = ImageOps.exif_transpose(img)
            
            # Convert to RGB if necessary for consistency, especially before saving as JPEG
            if img.mode not in ('RGB', 'L', 'CMYK'):
                if img.mode == 'RGBA':
                    background = Image.new("RGB", img.size, (255, 255, 255))
                    background.paste(img, mask=img.split()[3])
                    img = background
                else:
                    img = img.convert('RGB')

            # Rotate the image (PIL rotates counter-clockwise, so use -rotation_degrees for clockwise)
            rotated_img = img.rotate(-rotation_degrees, expand=True)
            
            # Determine save format based on original extension
            file_ext = filepath.rsplit('.', 1)[1].lower()
            save_format = 'jpeg' if file_ext in ['jpg', 'jpeg', 'jfif'] else file_ext

            rotated_img.save(filepath, format=save_format, quality=95, optimize=True)
            print(f"SUCCESS: Successfully saved rotated image to {filepath}")
            return True
    except Exception as e:
        print(f"ERROR: Failed to rotate image {filepath}: {str(e)}")
        return False

# --- Application Routes ---

@app.route('/api/upload_single', methods=['POST'])
def upload_single_photo():
    """Handles single photo uploads with user-provided metadata."""
    if 'image' not in request.files:
        return jsonify({'error': 'No image file provided'}), 400

    file = request.files['image']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400

    if not allowed_file(file.filename):
        return jsonify({'error': 'Invalid file type'}), 400

    # Get form data
    title = request.form.get('name', 'Untitled Photo')
    date = request.form.get('date', '')
    time = request.form.get('time', '')
    location = request.form.get('location', '')
    description = request.form.get('description', '')
    tags = clean_tags(request.form.get('tags', ''))
    album = request.form.get('album', '').strip()

    if not date or not time:
        return jsonify({'error': 'Date and time are required'}), 400

    original_filename = secure_filename(file.filename)
    file_ext = original_filename.rsplit('.', 1)[1].lower()
    
    # Create unique filename
    unique_filename = f"{uuid.uuid4()}_{original_filename}"
    filepath = os.path.join(UPLOAD_FOLDER, unique_filename)
    
    try:
        file.save(filepath)
        print(f"INFO: Single file saved to {filepath}")
    except Exception as e:
        print(f"ERROR: Failed to save file {filepath}: {str(e)}")
        return jsonify({'error': f'Failed to save file: {str(e)}'}), 500

    # Create photo metadata
    photo_datetime = f"{date}T{time}:00"
    photo_id = str(uuid.uuid4())
    
    photo_metadata = {
        'id': photo_id,
        'title': title,
        'fileName': unique_filename,
        'originalName': original_filename,
        'photoDateTime': photo_datetime,
        'location': location,
        'description': description,
        'fileSize': os.path.getsize(filepath),
        'uploadTime': datetime.now().isoformat(),
        'lastModified': datetime.now().isoformat(),
        'tags': tags,
        'altText': '',
        'album': album,
        'favorite': 0
    }

    # Insert photo metadata into the database
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute('''
            INSERT INTO photos (id, title, fileName, photoDateTime, location, description, fileSize, uploadTime, lastModified, originalName, tags, altText, album, favorite)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            photo_metadata['id'],
            photo_metadata['title'],
            photo_metadata['fileName'],
            photo_metadata['photoDateTime'],
            photo_metadata['location'],
            photo_metadata['description'],
            photo_metadata['fileSize'],
            photo_metadata['uploadTime'],
            photo_metadata['lastModified'],
            photo_metadata['originalName'],
            photo_metadata['tags'],
            photo_metadata['altText'],
            photo_metadata['album'],
            photo_metadata['favorite']
        ))
        db.commit()
        
        return jsonify({
            'message': f'Successfully uploaded {original_filename}',
            'photoData': photo_metadata
        }), 200
    except sqlite3.Error as e:
        # DO NOT REMOVE FILE HERE: The file needs to persist for display.
        print(f"Database error for single upload: {e}")
        return jsonify({'error': 'Failed to save photo metadata for single upload.'}), 500

@app.route('/api/bulk_upload', methods=['POST'])
def bulk_upload_photos():
    """Handles bulk photo uploads with AI naming."""
    if 'images[]' not in request.files:
        return jsonify({'error': 'No image files provided'}), 400

    files = request.files.getlist('images[]')
    if not files:
        return jsonify({'error': 'No files selected'}), 400

    model = request.form.get('model', '').strip() or None
    album = request.form.get('album', '').strip()

    uploaded_photos_metadata = []
    
    for file in files:
        if file and allowed_file(file.filename):
            original_filename = secure_filename(file.filename)
            unique_filename = f"{uuid.uuid4()}_{original_filename}"
            filepath = os.path.join(UPLOAD_FOLDER, unique_filename)
            
            try:
                file.save(filepath)
                print(f"INFO: Bulk uploaded file saved to {filepath}")

                # Call the Ollama function for analysis
                ai_result = ollama_analyze_image(filepath, model=model)

                now = datetime.now()
                photo_id = str(uuid.uuid4())
                
                photo_metadata = {
                    'id': photo_id,
                    'title': ai_result['title'],
                    'fileName': unique_filename,
                    'originalName': original_filename,
                    'photoDateTime': now.isoformat(),
                    'location': '',
                    'description': ai_result.get('description', ''),
                    'fileSize': os.path.getsize(filepath),
                    'uploadTime': now.isoformat(),
                    'lastModified': now.isoformat(),
                    'tags': clean_tags(ai_result.get('tags', [])),
                    'altText': ai_result.get('alt_text', ''),
                    'album': album,
                    'favorite': 0,
                    'aiError': ai_result.get('ai_error', False)
                }

                # Insert photo metadata into the database
                db = get_db()
                cursor = db.cursor()
                cursor.execute('''
                    INSERT INTO photos (id, title, fileName, photoDateTime, location, description, fileSize, uploadTime, lastModified, originalName, tags, altText, album, favorite)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ''', (
                    photo_metadata['id'],
                    photo_metadata['title'],
                    photo_metadata['fileName'],
                    photo_metadata['photoDateTime'],
                    photo_metadata['location'],
                    photo_metadata['description'],
                    photo_metadata['fileSize'],
                    photo_metadata['uploadTime'],
                    photo_metadata['lastModified'],
                    photo_metadata['originalName'],
                    photo_metadata['tags'],
                    photo_metadata['altText'],
                    photo_metadata['album'],
                    photo_metadata['favorite']
                ))
                db.commit()
                
                uploaded_photos_metadata.append(photo_metadata)
                # DO NOT REMOVE FILE HERE: The file needs to persist for display.

            except sqlite3.Error as e:
                print(f"Database error for bulk upload of {original_filename}: {e}")
                # If DB save fails, the file still remains in photos folder.
            except Exception as e:
                print(f"ERROR: Processing bulk uploaded file {original_filename} failed: {str(e)}")
                # If any other error occurs, the file still remains in photos folder.

        else:
            print(f"WARNING: Bulk upload rejected invalid file: {file.filename}")

    if uploaded_photos_metadata:
        return jsonify({
            'message': f'Successfully uploaded and analyzed {len(uploaded_photos_metadata)} photos!',
            'photosData': uploaded_photos_metadata
        }), 200
    else:
        return jsonify({'error': 'No valid files were uploaded or processed successfully'}), 400

@app.route('/api/photos', methods=['GET'])
def get_photos():
    """Get all photos with metadata, organized by date."""
    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT * FROM photos ORDER BY photoDateTime DESC')
    photos_list = cursor.fetchall()
    
    # Convert Row objects to dictionaries for JSON serialization
    owner = viewer_is_owner()
    photos_dicts = [dict(row) if owner else public_photo_view(row) for row in photos_list]
    
    organized_photos = organize_photos_by_date(photos_dicts)
    
    response = make_response(jsonify({
        'photos': organized_photos,
        'totalPhotos': len(photos_dicts)
    }))
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    return response

@app.route('/api/update_metadata', methods=['POST'])
def update_photo_metadata():
    """Update photo metadata including rotation."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        photo_id = data.get('id')
        if not photo_id:
            return jsonify({'error': 'Photo ID is required'}), 400
        
        db = get_db()
        cursor = db.cursor()
        
        # Fetch existing photo data to get the filename
        cursor.execute('SELECT * FROM photos WHERE id = ?', (photo_id,))
        photo_data = cursor.fetchone()
        
        if not photo_data:
            return jsonify({'error': 'Photo not found'}), 404
        
        # Update fields
        update_fields = []
        update_values = []

        if 'title' in data:
            update_fields.append('title = ?')
            update_values.append(data['title'])
        if 'photoDateTime' in data:
            update_fields.append('photoDateTime = ?')
            update_values.append(data['photoDateTime'])
        if 'location' in data:
            update_fields.append('location = ?')
            update_values.append(data['location'])
        if 'description' in data:
            update_fields.append('description = ?')
            update_values.append(data['description'])
        if 'tags' in data:
            update_fields.append('tags = ?')
            update_values.append(clean_tags(data['tags']))
        if 'altText' in data:
            update_fields.append('altText = ?')
            update_values.append(data['altText'])
        if 'album' in data:
            update_fields.append('album = ?')
            update_values.append(str(data['album']).strip())
        if 'favorite' in data:
            update_fields.append('favorite = ?')
            update_values.append(1 if data['favorite'] else 0)
        
        # Handle rotation - if rotation changed, rotate the actual image file
        if 'rotation' in data and data['rotation'] != 0:
            filepath = os.path.join(UPLOAD_FOLDER, photo_data['fileName'])
            
            if os.path.exists(filepath):
                if rotate_image_file(filepath, data['rotation']):
                    # If physical rotation is done, no need to store rotation in DB
                    pass 
                else:
                    return jsonify({'error': 'Failed to rotate image file'}), 500
            else:
                return jsonify({'error': 'Image file not found'}), 404
        
        # Always update lastModified for cache busting
        update_fields.append('lastModified = ?')
        update_values.append(datetime.now().isoformat())

        if not update_fields: # No fields to update other than lastModified (which is always updated)
            return jsonify({'message': 'No changes detected for photo metadata.'}), 200

        update_query = f"UPDATE photos SET {', '.join(update_fields)} WHERE id = ?"
        update_values.append(photo_id)
        
        cursor.execute(update_query, tuple(update_values))
        db.commit()

        # Fetch updated photo data to return
        cursor.execute('SELECT * FROM photos WHERE id = ?', (photo_id,))
        updated_photo_data = cursor.fetchone()
        
        response = make_response(jsonify({
            'message': 'Photo metadata updated successfully',
            'photoData': dict(updated_photo_data)
        }))
        response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
        response.headers['Pragma'] = 'no-cache'
        response.headers['Expires'] = '0'
        return response
            
    except Exception as e:
        print(f"CRITICAL ERROR in update_photo_metadata: {str(e)}")
        return jsonify({'error': f'Server error: {str(e)}'}), 500

@app.route('/api/delete_photo', methods=['POST'])
def delete_photo():
    """Deletes a single photo from filesystem and database."""
    data = request.get_json()
    if not data or 'id' not in data: # Changed to use photo ID
        return jsonify({'error': 'Photo ID is required'}), 400

    photo_id = data['id']
    
    db = get_db()
    cursor = db.cursor()

    # Get filename from DB before deleting record
    cursor.execute('SELECT fileName FROM photos WHERE id = ?', (photo_id,))
    result = cursor.fetchone()
    
    if not result:
        return jsonify({'error': 'Photo not found in database'}), 404
    
    filename = result['fileName']
    filepath = os.path.join(UPLOAD_FOLDER, filename)

    # Remove file from filesystem
    if os.path.exists(filepath):
        try:
            os.remove(filepath)
            remove_thumbnail(filename)
            print(f"INFO: Physically deleted file: {filepath}")
        except Exception as e:
            print(f"ERROR: Failed to delete file {filepath}: {str(e)}")
            return jsonify({'error': f'Failed to delete file: {str(e)}'}), 500
    else:
        print(f"WARNING: Attempted to delete non-existent file: {filepath}")
        
    # Remove from database
    try:
        cursor.execute('DELETE FROM photos WHERE id = ?', (photo_id,))
        db.commit()
        print(f"INFO: Removed metadata for photo ID: {photo_id}")
        
        response = make_response(jsonify({'message': f'Successfully deleted photo with ID {photo_id}'}))
        response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
        response.headers['Pragma'] = 'no-cache'
        response.headers['Expires'] = '0'
        return response
    except sqlite3.Error as e:
        print(f"Database error during delete: {e}")
        return jsonify({'error': 'Failed to delete photo metadata from database'}), 500

@app.route('/api/delete_all_photos', methods=['POST'])
def delete_all_photos():
    """Deletes every photo file and every metadata row."""
    db = get_db()
    cursor = db.cursor()

    deleted_files = 0
    try:
        for entry in os.listdir(UPLOAD_FOLDER):
            path = os.path.join(UPLOAD_FOLDER, entry)
            if os.path.isfile(path):
                try:
                    os.remove(path)
                    deleted_files += 1
                except OSError as e:
                    print(f"ERROR: Failed to delete file {path}: {e}")
    except OSError as e:
        print(f"ERROR: Could not list upload folder: {e}")
        return jsonify({'error': 'Could not read the photos directory'}), 500

    try:
        for entry in os.listdir(THUMBNAIL_FOLDER):
            path = os.path.join(THUMBNAIL_FOLDER, entry)
            if os.path.isfile(path):
                try:
                    os.remove(path)
                except OSError as e:
                    print(f"ERROR: Failed to delete thumbnail {path}: {e}")
    except OSError as e:
        print(f"ERROR: Could not list thumbnail folder: {e}")

    try:
        cursor.execute('DELETE FROM photos')
        db.commit()
    except sqlite3.Error as e:
        print(f"Database error during delete-all: {e}")
        return jsonify({'error': 'Failed to clear photo metadata'}), 500

    response = make_response(jsonify({
        'message': f'Deleted {deleted_files} photo file(s) and all metadata.'
    }))
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    return response

@app.route('/thumbnails/<path:filename>')
def serve_thumbnail(filename):
    """Serve a cached, downsized thumbnail, generating it on first request."""
    safe_filename = secure_filename(filename)
    source = os.path.join(UPLOAD_FOLDER, safe_filename)

    if not os.path.isfile(source):
        return jsonify({'error': 'Photo not found'}), 404

    thumb_filename = thumbnail_name(safe_filename)
    thumb_path = os.path.join(THUMBNAIL_FOLDER, thumb_filename)

    try:
        stale = (not os.path.exists(thumb_path)
                 or os.path.getmtime(thumb_path) < os.path.getmtime(source))
        if stale:
            with Image.open(source) as img:
                img = ImageOps.exif_transpose(img)
                img.thumbnail(THUMBNAIL_SIZE)
                if img.mode not in ('RGB', 'RGBA'):
                    img = img.convert('RGB')
                img.save(thumb_path, format='WEBP', quality=82, method=4)
    except Exception as e:
        # HEIC and other formats may need extra Pillow plugins: fall back to the original.
        print(f"WARNING: Could not generate thumbnail for {safe_filename}: {e}")
        return send_from_directory(UPLOAD_FOLDER, safe_filename)

    response = send_from_directory(THUMBNAIL_FOLDER, thumb_filename, mimetype='image/webp')
    response.headers['Cache-Control'] = 'public, max-age=86400'
    return response

@app.route('/photos/<path:filename>')
def serve_photo(filename):
    """Serve photos from the photos directory."""
    # This route will automatically handle the cache-busting query parameter
    # and serve the correct file.
    print(f"INFO: Attempting to serve photo: {filename} from {UPLOAD_FOLDER}") # Debugging print
    safe_filename = secure_filename(filename) 
    return send_from_directory(UPLOAD_FOLDER, safe_filename)

@app.route('/api/metadata', methods=['GET'])
def get_all_metadata():
    """Get all photo metadata as a flat dictionary (for JSON export/viewer)."""
    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT * FROM photos')
    photos_list = cursor.fetchall()
    
    # Convert Row objects to dictionaries
    photos_dicts = [dict(row) for row in photos_list]
    
    # Convert list of dicts to a dict keyed by photo ID for compatibility with old structure
    metadata_dict = {photo['id']: photo for photo in photos_dicts}
    
    response = make_response(jsonify(metadata_dict))
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    return response

@app.route('/api/photos/by-date/<date>', methods=['GET'])
def get_photos_by_date(date):
    """Get photos for a specific date."""
    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT * FROM photos WHERE substr(photoDateTime, 1, 10) = ? ORDER BY photoDateTime DESC', (date,))
    photos_list = cursor.fetchall()
    
    owner = viewer_is_owner()
    photos_dicts = [dict(row) if owner else public_photo_view(row) for row in photos_list]
    
    response = make_response(jsonify({'photos': photos_dicts, 'date': date}))
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    return response

@app.route('/api/stats', methods=['GET'])
def get_stats():
    """Get photo statistics."""
    db = get_db()
    cursor = db.cursor()
    cursor.execute('SELECT photoDateTime FROM photos')
    all_dates = cursor.fetchall()
    
    total_photos = len(all_dates)
    
    # Extract just the date part (YYYY-MM-DD)
    date_only_list = [row['photoDateTime'][:10] for row in all_dates]
    
    total_unique_dates = len(set(date_only_list))
    
    photos_per_date = {}
    for date_key in date_only_list:
        photos_per_date[date_key] = photos_per_date.get(date_key, 0) + 1
    
    oldest_photo = None
    newest_photo = None
    if all_dates:
        # Assuming photoDateTime is sortable string (ISO format)
        datetime_strings = [row['photoDateTime'] for row in all_dates]
        oldest_photo = min(datetime_strings)
        newest_photo = max(datetime_strings)
    
    stats = {
        'totalPhotos': total_photos,
        'totalDates': total_unique_dates,
        'photosPerDate': photos_per_date,
        'oldestPhoto': oldest_photo,
        'newestPhoto': newest_photo
    }
    
    response = make_response(jsonify(stats))
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    return response

@app.route('/<path:path>')
def spa_fallback(path):
    """Let the React router own client-side routes."""
    if path.startswith('api/') or path.startswith('photos/') or path.startswith('thumbnails/'):
        return jsonify({'error': 'Endpoint not found'}), 404
    return render_spa()

# Error handler for 404
@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Endpoint not found'}), 404

@app.errorhandler(413)
def too_large(error):
    limit_mb = os.environ.get('MAX_UPLOAD_MB', '50')
    return jsonify({'error': f'That upload is too large. The limit is {limit_mb} MB.'}), 413

# Error handler for 500
@app.errorhandler(500)
def internal_error(error):
    print(f"Internal server error: {error}")
    return jsonify({'error': 'Internal server error'}), 500

init_db()

if __name__ == '__main__':
    print(f"Serving uploaded photos from: {UPLOAD_FOLDER}")
    app.run(debug=os.environ.get('FLASK_DEBUG') == '1')
