#!/usr/bin/env python3
"""Angular Quest Pro local server.

Stdlib only. Serves the static app and a local account API backed by SQLite
(angular-quest.db next to this file). Passwords are PBKDF2-HMAC-SHA256 hashed
with per-user salt; session tokens are stored hashed. This is a LOCAL account
system: data lives on this computer only, it is not a cloud account.
"""
import hashlib
import hmac
import json
import os
import re
import secrets
import socket
import sqlite3
import threading
import time
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from http.cookies import SimpleCookie
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse, unquote, urlsplit
from urllib.request import Request, urlopen

ROOT = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.environ.get("AQ_DB", os.path.join(ROOT, "angular-quest.db"))
PORT = int(os.environ.get("AQ_PORT", "5173"))
SESSION_DAYS = 30

# Proxy 9Router yang sengaja sempit: browser memanggil endpoint lokal
# same-origin (bebas CORS), lalu server meneruskan hanya tiga endpoint tetap
# ini. Tidak ada URL upstream bebas dari client, key tidak disimpan/dilog.
MAX_PROXY_REQUEST_BYTES = 1_000_000
MAX_PROXY_RESPONSE_BYTES = 4_000_000
_BEARER_RE = re.compile(r"^Bearer [^\s\x00-\x1f\x7f]{1,4096}$")


def _proxy_error(status, code, message):
    body = json.dumps({"error": {"code": code, "message": message}}).encode()
    return status, body, "application/json"


def validate_9router_base(value):
    raw = str(value or "").strip().rstrip("/")
    try:
        url = urlsplit(raw)
    except Exception:
        return ""
    if url.scheme not in ("http", "https") or not url.hostname:
        return ""
    if url.username or url.password or url.query or url.fragment:
        return ""
    if url.path not in ("", "/", "/v1"):
        return ""
    if url.hostname.lower() in ("169.254.169.254",
                                 "metadata.google.internal"):
        return ""
    return f"{url.scheme}://{url.netloc}/v1"


def proxy_9router(method, path, authorization, base_url, body=None,
                  opener=None):
    routes = {("GET", "/api/9router/models"): "/models",
              ("POST", "/api/9router/chat/completions"): "/chat/completions"}
    suffix = routes.get((method, path))
    if suffix is None:
        return _proxy_error(404, "9router_route_not_found",
                            "Endpoint proxy 9Router tidak dikenal.")
    base = validate_9router_base(base_url)
    if not base:
        return _proxy_error(400, "9router_bad_base_url",
                            "Base URL 9Router tidak valid.")
    if not authorization or not _BEARER_RE.match(authorization.strip()):
        return _proxy_error(401, "9router_missing_key",
                            "API key 9Router belum diisi.")
    if body is not None and len(body) > MAX_PROXY_REQUEST_BYTES:
        return _proxy_error(413, "9router_request_too_large",
                            "Request AI terlalu besar untuk proxy lokal.")
    if method == "POST":
        try:
            payload = json.loads(body or b"{}")
        except Exception:
            payload = None
        if not isinstance(payload, dict):
            return _proxy_error(400, "9router_bad_json",
                                "Body request AI harus berupa JSON object.")
    headers = {"Authorization": authorization.strip(),
               "Accept": "application/json",
               "User-Agent": "AngularQuestPro-Local/1.0"}
    if method == "POST":
        headers["Content-Type"] = "application/json"
    request = Request(base + suffix,
                      data=body if method == "POST" else None,
                      headers=headers, method=method)
    open_upstream = opener or urlopen
    try:
        with open_upstream(request, timeout=90) as response:
            data = response.read(MAX_PROXY_RESPONSE_BYTES + 1)
            status = int(getattr(response, "status", 200) or 200)
    except HTTPError as exc:
        try:
            data = exc.read(MAX_PROXY_RESPONSE_BYTES + 1)
        except Exception:
            data = b""
        status = int(exc.code)
    except (TimeoutError, socket.timeout):
        return _proxy_error(504, "9router_timeout",
                            "9Router tidak menjawab. Pastikan 9Router jalan, lalu coba lagi.")
    except URLError as exc:
        if isinstance(getattr(exc, "reason", None),
                      (TimeoutError, socket.timeout)):
            return _proxy_error(504, "9router_timeout",
                                "9Router tidak menjawab. Pastikan 9Router jalan, lalu coba lagi.")
        return _proxy_error(502, "9router_unreachable",
                            "9Router tidak terjangkau. Jalankan 9Router dan cek Base URL, lalu coba lagi.")
    except Exception:
        return _proxy_error(502, "9router_unreachable",
                            "9Router tidak terjangkau. Jalankan 9Router dan cek Base URL, lalu coba lagi.")
    if len(data) > MAX_PROXY_RESPONSE_BYTES:
        return _proxy_error(502, "9router_response_too_large",
                            "Respons 9Router terlalu besar untuk proxy lokal.")
    return status, data, "application/json"


def db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("""CREATE TABLE IF NOT EXISTS users(
        id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL,
        salt TEXT NOT NULL, password_hash TEXT NOT NULL, created_at INTEGER NOT NULL)""")
    conn.execute("""CREATE TABLE IF NOT EXISTS sessions(
        token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires_at INTEGER NOT NULL)""")
    conn.execute("""CREATE TABLE IF NOT EXISTS progress(
        user_id INTEGER PRIMARY KEY, state_json TEXT NOT NULL, updated_at INTEGER NOT NULL)""")
    return conn


def hash_password(password, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 200_000)
    return salt, digest.hex()


_SECRET_KEY_RE = re.compile(
    r"(api[_-]?key|secret|password|authorization|access[_-]?token|refresh[_-]?token)",
    re.IGNORECASE)


def scrub_secrets(value):
    """Buang kunci rahasia di kedalaman berapa pun sebelum state disimpan."""
    if isinstance(value, dict):
        return {k: scrub_secrets(v) for k, v in value.items()
                if k != "ai" and not _SECRET_KEY_RE.search(str(k))}
    if isinstance(value, list):
        return [scrub_secrets(v) for v in value]
    return value


def load_state(row):
    if not row:
        return {}
    try:
        state = json.loads(row["state_json"])
    except Exception:
        return {}
    return state if isinstance(state, dict) else {}


# Hanya file runtime aplikasi yang boleh disajikan. Database, source server,
# test, catatan internal, dan listing direktori tidak pernah keluar.
_STATIC_FILES = {"/", "/index.html", "/data/curriculum.bundle.js",
                 "/vendor/typescript.js"}
_STATIC_PREFIXES = ("/css/", "/js/", "/docs/assets/")


def static_allowed(path):
    if path in _STATIC_FILES:
        return True
    if ".." in path or "\\" in path or path.endswith("/"):
        return False
    return any(path.startswith(p) and len(path) > len(p)
               for p in _STATIC_PREFIXES)


def token_hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        # App scripts/styles are local; the AI tutor calls 9Router https; preview is a sandboxed srcdoc iframe (no scripts).
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data: https:; connect-src 'self' https: http://localhost:* "
            "http://127.0.0.1:*; frame-src 'self' data:; object-src 'none'; "
            "base-uri 'self'; form-action 'self'")
        super().end_headers()

    def send_json(self, code, obj, extra_headers=None):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        for k, v in (extra_headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            return None
        if length < 0 or length > 2_000_000:
            return None
        try:
            return json.loads(self.rfile.read(length) or b"{}")
        except Exception:
            return None

    def send_9router_proxy(self, method, path):
        body = None
        if method == "POST":
            try:
                length = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                length = MAX_PROXY_REQUEST_BYTES + 1
            body = self.rfile.read(min(max(length, 0),
                                       MAX_PROXY_REQUEST_BYTES + 1))
            if length > MAX_PROXY_REQUEST_BYTES:
                body = body + b"x"
        status, data, content_type = proxy_9router(
            method, path, self.headers.get("Authorization"),
            self.headers.get("X-AQ-Base-Url"), body)
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def current_user(self, conn):
        cookie = SimpleCookie(self.headers.get("Cookie") or "")
        morsel = cookie.get("aq_session")
        if not morsel:
            return None
        row = conn.execute(
            "SELECT u.id, u.username FROM sessions s JOIN users u ON u.id=s.user_id "
            "WHERE s.token_hash=? AND s.expires_at>?",
            (token_hash(morsel.value), int(time.time()))).fetchone()
        return row

    def start_session(self, conn, user_id):
        token = secrets.token_urlsafe(32)
        conn.execute("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
                     (token_hash(token), user_id, int(time.time()) + SESSION_DAYS * 86400))
        conn.commit()
        return {"Set-Cookie": f"aq_session={token}; HttpOnly; Path=/; SameSite=Lax; Max-Age={SESSION_DAYS*86400}"}

    def do_GET(self):
        path = unquote(urlparse(self.path).path)
        if path == "/api/9router/models":
            return self.send_9router_proxy("GET", path)
        if path == "/api/me":
            conn = db(); user = self.current_user(conn)
            if not user:
                return self.send_json(401, {"error": "not logged in"})
            row = conn.execute("SELECT state_json FROM progress WHERE user_id=?", (user["id"],)).fetchone()
            state = load_state(row)
            return self.send_json(200, {"username": user["username"], "state": state})
        if path.startswith("/api/"):
            return self.send_json(404, {"error": "not found"})
        if not static_allowed(path):
            return self.send_json(403, {"error": "forbidden"})
        return super().do_GET()

    def do_HEAD(self):
        path = unquote(urlparse(self.path).path)
        if path.startswith("/api/") or not static_allowed(path):
            return self.send_json(403, {"error": "forbidden"})
        return super().do_HEAD()

    def do_POST(self):
        path = unquote(urlparse(self.path).path)
        if path == "/api/9router/chat/completions":
            return self.send_9router_proxy("POST", path)
        if path not in ("/api/register", "/api/login", "/api/logout"):
            return self.send_json(404, {"error": "not found"})
        conn = db()
        if path == "/api/logout":
            cookie = SimpleCookie(self.headers.get("Cookie") or "")
            morsel = cookie.get("aq_session")
            if morsel:
                conn.execute("DELETE FROM sessions WHERE token_hash=?", (token_hash(morsel.value),))
                conn.commit()
            return self.send_json(200, {"ok": True},
                                  {"Set-Cookie": "aq_session=; HttpOnly; Path=/; Max-Age=0"})
        data = self.read_json() or {}
        username = str(data.get("username") or "").strip().lower()
        password = str(data.get("password") or "")
        if len(username) < 3 or len(username) > 64 or \
                len(password) < 6 or len(password) > 256:
            return self.send_json(400, {"error": "username min 3 chars, password min 6 chars"})
        if path == "/api/register":
            salt, digest = hash_password(password)
            try:
                cur = conn.execute(
                    "INSERT INTO users(username,salt,password_hash,created_at) VALUES(?,?,?,?)",
                    (username, salt, digest, int(time.time())))
                conn.commit()
            except sqlite3.IntegrityError:
                return self.send_json(409, {"error": "username already exists"})
            headers = self.start_session(conn, cur.lastrowid)
            return self.send_json(201, {"username": username, "state": {}}, headers)
        row = conn.execute("SELECT * FROM users WHERE username=?", (username,)).fetchone()
        if not row:
            hash_password(password, "00" * 16)  # samakan waktu respons
            return self.send_json(401, {"error": "wrong username or password"})
        _, digest = hash_password(password, row["salt"])
        if not hmac.compare_digest(digest, row["password_hash"]):
            return self.send_json(401, {"error": "wrong username or password"})
        headers = self.start_session(conn, row["id"])
        prog = conn.execute("SELECT state_json FROM progress WHERE user_id=?", (row["id"],)).fetchone()
        state = load_state(prog)
        return self.send_json(200, {"username": username, "state": state}, headers)

    def do_PUT(self):
        if unquote(urlparse(self.path).path) != "/api/state":
            return self.send_json(404, {"error": "not found"})
        conn = db(); user = self.current_user(conn)
        if not user:
            return self.send_json(401, {"error": "not logged in"})
        data = self.read_json()
        if not isinstance(data, dict):
            return self.send_json(400, {"error": "state must be an object"})
        data = scrub_secrets(data)  # API key never leaves the browser
        conn.execute(
            "INSERT INTO progress(user_id,state_json,updated_at) VALUES(?,?,?) "
            "ON CONFLICT(user_id) DO UPDATE SET state_json=excluded.state_json, updated_at=excluded.updated_at",
            (user["id"], json.dumps(data), int(time.time())))
        conn.commit()
        return self.send_json(200, {"ok": True})


if __name__ == "__main__":
    db().close()
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"Angular Quest Pro jalan di http://localhost:{PORT}")
    print("Biarkan jendela ini terbuka selama belajar. Tutup jendela ini untuk berhenti.")
    print(f"Database akun/progress lokal: {DB_PATH}")
    if os.environ.get("AQ_OPEN") == "1":
        threading.Timer(0.6, webbrowser.open, args=(f"http://localhost:{PORT}",)).start()
    server.serve_forever()
