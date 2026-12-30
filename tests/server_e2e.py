#!/usr/bin/env python3
"""E2E: register -> save progress stage 5 -> restart server -> login -> progress back;
second account isolated; password not plaintext in DB."""
import json, os, sqlite3, subprocess, sys, time, urllib.request, http.cookiejar

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = "/tmp/aq-test.db"
PORT = "5199"
env = dict(os.environ, AQ_DB=DB, AQ_PORT=PORT)
if os.path.exists(DB): os.remove(DB)

def start():
    p = subprocess.Popen([sys.executable, os.path.join(ROOT, "server.py")], env=env,
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        try:
            urllib.request.urlopen(f"http://127.0.0.1:{PORT}/", timeout=1); return p
        except Exception: time.sleep(0.1)
    raise RuntimeError("server did not start")

def client():
    jar = http.cookiejar.CookieJar()
    return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))

def call(op, method, path, data=None):
    req = urllib.request.Request(f"http://127.0.0.1:{PORT}{path}", method=method,
        data=json.dumps(data).encode() if data is not None else None,
        headers={"Content-Type": "application/json"})
    try:
        with op.open(req, timeout=5) as r: return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b"{}")

proc = start()
try:
    a = client()
    code, d = call(a, "POST", "/api/register", {"username": "tes", "password": "rahasia123"})
    assert code == 201, (code, d)
    state = {"current": 5, "completed": {"1": "x", "2": "x", "3": "x", "4": "x"},
             "drafts": {"5": "const answer = 42;"}, "version": 17, "lang": "id",
             "attempts": {"5": [{"score": 60}]}, "hintsUsed": {"5": 1}}
    code, d = call(a, "PUT", "/api/state", state); assert code == 200, (code, d)
    code, d = call(a, "POST", "/api/logout"); assert code == 200
    code, d = call(a, "GET", "/api/me"); assert code == 401, ("after logout me", code, d)
finally:
    proc.terminate(); proc.wait(timeout=5)

proc = start()  # simulate closing and reopening next day
try:
    a = client()
    code, d = call(a, "POST", "/api/login", {"username": "tes", "password": "salah123"})
    assert code == 401
    code, d = call(a, "POST", "/api/login", {"username": "tes", "password": "rahasia123"})
    assert code == 200 and d["state"]["current"] == 5, (code, d)
    assert d["state"]["drafts"]["5"] == "const answer = 42;"
    assert len(d["state"]["completed"]) == 4
    b = client()
    code, d = call(b, "POST", "/api/register", {"username": "oranglain", "password": "rahasia456"})
    assert code == 201 and d["state"] == {}, (code, d)  # isolated account
    code, d = call(b, "GET", "/api/me"); assert d["state"] == {}
finally:
    proc.terminate(); proc.wait(timeout=5)

conn = sqlite3.connect(DB)
rows = conn.execute("SELECT username, password_hash FROM users").fetchall()
assert all("rahasia" not in h for _, h in rows), "plaintext password in DB!"
print("SERVER E2E PASS: register, progress stage 5, restart, login, draft restored, account isolation, hashed passwords")
