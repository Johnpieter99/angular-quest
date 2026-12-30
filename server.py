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
from urllib.parse import urlparse, unquote
from urllib.request import Request, urlopen

ROOT = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.environ.get("AQ_DB", os.path.join(ROOT, "angular-quest.db"))
PORT = int(os.environ.get("AQ_PORT", "5173"))
SESSION_DAYS = 30

# Proxy TokenHarbor yang sengaja sempit: browser memanggil endpoint lokal
# same-origin (bebas CORS), lalu server meneruskan hanya tiga endpoint tetap
# ini. Tidak ada URL upstream bebas dari client, key tidak disimpan/dilog.
TOKENHARBOR_ROUTES = {
    ("GET", "/api/tokenharbor/models"): (
        "https://tokenharbor.ai/v1/models", 20),
    ("GET", "/api/tokenharbor/allowance"): (
        "https://tokenharbor.ai/api/cli/free-tier", 20),
    ("POST", "/api/tokenharbor/chat/completions"): (
        "https://tokenharbor.ai/v1/chat/completions", 90),
}
MAX_PROXY_REQUEST_BYTES = 1_000_000
MAX_PROXY_RESPONSE_BYTES = 4_000_000
_BEARER_RE = re.compile(r"^Bearer [^\s\x00-\x1f\x7f]{1,4096}$")


def _proxy_error(status, code, message):
    body = json.dumps({"error": {"code": code, "message": message}}).encode()
    return status, body, "application/json"


def proxy_tokenharbor(method, path, authorization, body=None, opener=None):
    """Teruskan satu request TokenHarbor tetap; return (status, body, type).

    `opener` dapat diinjeksi test dengan upstream mock. Authorization hanya
    diteruskan ke upstream tetap dan tidak pernah ditulis ke log/storage.
    """
    route = TOKENHARBOR_ROUTES.get((method, path))
    if route is None:
        return _proxy_error(404, "tokenharbor_proxy_route_not_found",
                            "Endpoint proxy TokenHarbor tidak dikenal.")
    if not authorization or not _BEARER_RE.match(authorization.strip()):
        return _proxy_error(401, "tokenharbor_proxy_missing_key",
                            "API key TokenHarbor belum diisi.")
    if body is not None and len(body) > MAX_PROXY_REQUEST_BYTES:
        return _proxy_error(413, "tokenharbor_proxy_request_too_large",
                            "Request AI terlalu besar untuk proxy lokal.")
    if method == "POST":
        try:
            payload = json.loads(body or b"{}")
        except Exception:
            payload = None
        if not isinstance(payload, dict):
            return _proxy_error(400, "tokenharbor_proxy_bad_json",
                                "Body request AI harus berupa JSON object.")
    url, timeout = route
    headers = {
        "Authorization": authorization.strip(),
        "Accept": "application/json",
        "User-Agent": "AngularQuestPro-Local/1.0",
    }
    if method == "POST":
        headers["Content-Type"] = "application/json"
    request = Request(url, data=body if method == "POST" else None,
                      headers=headers, method=method)
    open_upstream = opener or urlopen
    try:
        with open_upstream(request, timeout=timeout) as response:
            data = response.read(MAX_PROXY_RESPONSE_BYTES + 1)
            status = int(getattr(response, "status", 200) or 200)
            content_type = "application/json"
            response_headers = getattr(response, "headers", None)
            if response_headers is not None:
                content_type = response_headers.get(
                    "Content-Type", "application/json")
    except HTTPError as exc:
        # Status dan body upstream diteruskan apa adanya agar UI bisa
        # membedakan key ditolak, kuota habis, model salah, dan rate limit.
        try:
            data = exc.read(MAX_PROXY_RESPONSE_BYTES + 1)
        except Exception:
            data = b""
        status = int(exc.code)
        content_type = "application/json"
        if exc.headers is not None:
            content_type = exc.headers.get("Content-Type", "application/json")
    except (TimeoutError, socket.timeout):
        return _proxy_error(
            504, "tokenharbor_proxy_timeout",
            "Server lokal menunggu TokenHarbor terlalu lama. Cek internet, lalu coba lagi.")
    except URLError as exc:
        if isinstance(getattr(exc, "reason", None), (TimeoutError, socket.timeout)):
            return _proxy_error(
                504, "tokenharbor_proxy_timeout",
                "Server lokal menunggu TokenHarbor terlalu lama. Cek internet, lalu coba lagi.")
        return _proxy_error(
            502, "tokenharbor_proxy_unreachable",
            "Server lokal tidak berhasil menghubungi TokenHarbor. Cek internet, lalu coba lagi.")
    except Exception:
        return _proxy_error(
            502, "tokenharbor_proxy_unreachable",
            "Server lokal tidak berhasil menghubungi TokenHarbor. Cek internet, lalu coba lagi.")
    if len(data) > MAX_PROXY_RESPONSE_BYTES:
        return _proxy_error(502, "tokenharbor_proxy_response_too_large",
                            "Respons TokenHarbor terlalu besar untuk proxy lokal.")
    return status, data, content_type or "application/json"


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
        # App scripts/styles are local; the AI tutor calls TokenHarbor https; preview is a sandboxed srcdoc iframe (no scripts).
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
        length = int(self.headers.get("Content-Length") or 0)
        if length > 2_000_000:
            return None
        try:
            return json.loads(self.rfile.read(length) or b"{}")
        except Exception:
            return None

    def send_tokenharbor_proxy(self, method, path):
        body = None
        if method == "POST":
            try:
                length = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                length = MAX_PROXY_REQUEST_BYTES + 1
            body = self.rfile.read(min(max(length, 0),
                                       MAX_PROXY_REQUEST_BYTES + 1))
            if length > MAX_PROXY_REQUEST_BYTES:
                body = body + b"x"  # penanda oversize untuk proxy_tokenharbor
        status, data, content_type = proxy_tokenharbor(
            method, path, self.headers.get("Authorization"), body)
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
        if ("GET", path) in TOKENHARBOR_ROUTES:
            return self.send_tokenharbor_proxy("GET", path)
        if path == "/api/me":
            conn = db(); user = self.current_user(conn)
            if not user:
                return self.send_json(401, {"error": "not logged in"})
            row = conn.execute("SELECT state_json FROM progress WHERE user_id=?", (user["id"],)).fetchone()
            state = json.loads(row["state_json"]) if row else {}
            return self.send_json(200, {"username": user["username"], "state": state})
        if path.startswith("/api/"):
            return self.send_json(404, {"error": "not found"})
        if (path.endswith(".db") or path in ("/server.py",)
                or path.startswith(("/tests/", "/tools/"))):
            return self.send_json(403, {"error": "forbidden"})
        return super().do_GET()

    def do_POST(self):
        path = unquote(urlparse(self.path).path)
        if ("POST", path) in TOKENHARBOR_ROUTES:
            return self.send_tokenharbor_proxy("POST", path)
        if self.path not in ("/api/register", "/api/login", "/api/logout"):
            return self.send_json(404, {"error": "not found"})
        conn = db()
        if self.path == "/api/logout":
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
        if len(username) < 3 or len(password) < 6:
            return self.send_json(400, {"error": "username min 3 chars, password min 6 chars"})
        if self.path == "/api/register":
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
            return self.send_json(401, {"error": "wrong username or password"})
        _, digest = hash_password(password, row["salt"])
        if not hmac.compare_digest(digest, row["password_hash"]):
            return self.send_json(401, {"error": "wrong username or password"})
        headers = self.start_session(conn, row["id"])
        prog = conn.execute("SELECT state_json FROM progress WHERE user_id=?", (row["id"],)).fetchone()
        state = json.loads(prog["state_json"]) if prog else {}
        return self.send_json(200, {"username": username, "state": state}, headers)

    def do_PUT(self):
        if self.path != "/api/state":
            return self.send_json(404, {"error": "not found"})
        conn = db(); user = self.current_user(conn)
        if not user:
            return self.send_json(401, {"error": "not logged in"})
        data = self.read_json()
        if not isinstance(data, dict):
            return self.send_json(400, {"error": "state must be an object"})
        data.pop("ai", None)  # API key never leaves the browser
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
