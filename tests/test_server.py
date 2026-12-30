#!/usr/bin/env python3
"""Server hardening tests: static allowlist, secret scrub, corrupt state,
proxy content type. Uses a real local server on an ephemeral port."""
import json
import os
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from http.cookiejar import CookieJar
from http.server import ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import server  # noqa: E402


class StaticAllowlistTest(unittest.TestCase):
    def test_only_runtime_files_are_public(self):
        for path in ["/", "/index.html", "/css/app.css", "/js/app.js",
                     "/data/curriculum.bundle.js", "/vendor/typescript.js",
                     "/docs/assets/start.png"]:
            self.assertTrue(server.static_allowed(path), path)
        for path in ["/angular-quest.db", "/server.py", "/PROGRESS.md",
                     "/tests/test_proxy.py", "/tools/build.mjs",
                     "/data/foundation.json", "/package.json", "/.env",
                     "/css/", "/js/../server.py", "/node_modules/typescript/lib/typescript.js"]:
            self.assertFalse(server.static_allowed(path), path)

    def test_scrub_secrets_deep(self):
        state = {"current": 5, "ai": {"key": "k"},
                 "drafts": {"5": "code"},
                 "nested": [{"apiKey": "k", "keep": 1}],
                 "aiChats": {"5": []}}
        clean = server.scrub_secrets(state)
        self.assertNotIn("ai", clean)
        self.assertEqual(clean["nested"], [{"keep": 1}])
        self.assertIn("aiChats", clean)

    def test_corrupt_state_recovers_empty(self):
        self.assertEqual(server.load_state({"state_json": "{rusak"}), {})
        self.assertEqual(server.load_state({"state_json": "[1,2]"}), {})
        self.assertEqual(server.load_state(None), {})

    def test_proxy_forces_json_content_type(self):
        class FakeResponse:
            status = 200
            headers = {"Content-Type": "text/html"}

            def __enter__(self):
                return self

            def __exit__(self, *args):
                return False

            def read(self, limit=-1):
                return b"<script>alert(1)</script>"

        status, body, content_type = server.proxy_9router(
            "GET", "/api/9router/models", "Bearer test-key",
            "http://localhost:20128/v1",
            opener=lambda request, timeout: FakeResponse())
        self.assertEqual(status, 200)
        self.assertEqual(content_type, "application/json")


class LiveServerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        server.DB_PATH = os.path.join(cls.tmp.name, "test.db")
        cls.httpd = ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
        cls.port = cls.httpd.server_address[1]
        cls.thread = threading.Thread(target=cls.httpd.serve_forever,
                                      daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.tmp.cleanup()

    def opener(self):
        return urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(CookieJar()))

    def call(self, op, method, path, data=None, raw_headers=None):
        req = urllib.request.Request(
            f"http://127.0.0.1:{self.port}{path}", method=method,
            data=json.dumps(data).encode() if data is not None else None,
            headers={"Content-Type": "application/json", **(raw_headers or {})})
        try:
            with op.open(req, timeout=5) as resp:
                body = resp.read()
                try:
                    return resp.status, json.loads(body or b"{}")
                except Exception:
                    return resp.status, body
        except urllib.error.HTTPError as exc:
            body = exc.read()
            try:
                return exc.code, json.loads(body or b"{}")
            except Exception:
                return exc.code, body

    def test_head_and_traversal_cannot_read_private_files(self):
        op = self.opener()
        for method, path in [("HEAD", "/angular-quest.db"),
                             ("HEAD", "/server.py"),
                             ("GET", "/PROGRESS.md"),
                             ("GET", "/%2e%2e/server.py"),
                             ("GET", "/js/%2e%2e/server.py"),
                             ("GET", "/tests/test_proxy.py")]:
            code, _ = self.call(op, method, path)
            self.assertEqual(code, 403, (method, path))
        code, _ = self.call(op, "GET", "/index.html")
        self.assertEqual(code, 200)

    def test_state_put_scrubs_nested_secrets_and_isolates_accounts(self):
        a, b = self.opener(), self.opener()
        code, _ = self.call(a, "POST", "/api/register",
                            {"username": "alice", "password": "rahasia1"})
        self.assertEqual(code, 201)
        code, _ = self.call(a, "PUT", "/api/state", {
            "current": 5,
            "ai": {"key": "SECRET"},
            "capstones": {"x": {"apiKey": "SECRET", "note": "ok"}},
        })
        self.assertEqual(code, 200)
        code, me = self.call(a, "GET", "/api/me")
        self.assertEqual(code, 200)
        self.assertNotIn("SECRET", json.dumps(me))
        self.assertEqual(me["state"]["capstones"]["x"]["note"], "ok")
        code, _ = self.call(b, "POST", "/api/register",
                            {"username": "bob", "password": "rahasia2"})
        self.assertEqual(code, 201)
        code, me_b = self.call(b, "GET", "/api/me")
        self.assertEqual(me_b["state"], {})

    def test_credential_caps_and_wrong_login(self):
        op = self.opener()
        code, _ = self.call(op, "POST", "/api/register",
                            {"username": "x" * 200, "password": "rahasia1"})
        self.assertEqual(code, 400)
        code, _ = self.call(op, "POST", "/api/register",
                            {"username": "carol", "password": "y" * 500})
        self.assertEqual(code, 400)
        code, _ = self.call(op, "POST", "/api/login",
                            {"username": "tidakada", "password": "rahasia1"})
        self.assertEqual(code, 401)


if __name__ == "__main__":
    unittest.main()
