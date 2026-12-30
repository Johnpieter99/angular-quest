#!/usr/bin/env python3
"""Proxy 9Router tests with a mock upstream.

No real API key and no 9Router network access are used. The mock records
only the fixed upstream URL/method/headers/body shape needed for assertions.
"""
import io
import json
import os
import sys
import unittest
from email.message import Message
from urllib.error import HTTPError, URLError

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import server  # noqa: E402


class FakeResponse:
    def __init__(self, status=200, body=b'{"ok":true}', content_type="application/json"):
        self.status = status
        self._body = body
        self.headers = Message()
        self.headers["Content-Type"] = content_type

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def read(self, limit=-1):
        return self._body if limit < 0 else self._body[:limit]


class Proxy9RouterTest(unittest.TestCase):
    def test_models_and_chat_use_user_base_only(self):
        calls = []

        def opener(request, timeout):
            calls.append((request.method, request.full_url, timeout,
                          request.headers.get("Authorization"), request.data))
            return FakeResponse(body=json.dumps({"data": [{"id": "api-model"}]}).encode())

        auth = "Bearer test-key-not-real"
        base = "http://localhost:20128/v1"
        status, body, content_type = server.proxy_9router(
            "GET", "/api/9router/models", auth, base, opener=opener)
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body)["data"][0]["id"], "api-model")
        self.assertEqual(content_type, "application/json")


        payload = json.dumps({"model": "api-model", "messages": []}).encode()
        status, _, _ = server.proxy_9router(
            "POST", "/api/9router/chat/completions", auth, base, payload,
            opener=opener)
        self.assertEqual(status, 200)

        self.assertEqual(
            [(method, url) for method, url, *_ in calls],
            [("GET", "http://localhost:20128/v1/models"),
             ("POST", "http://localhost:20128/v1/chat/completions")])
        self.assertTrue(all(call[3] == auth for call in calls))
        self.assertEqual(calls[1][4], payload)
        self.assertTrue(all(call[2] > 0 for call in calls))

    def test_unknown_route_and_missing_key_never_call_upstream(self):
        def opener(request, timeout):  # pragma: no cover - must not run
            raise AssertionError("upstream must not be called")

        status, body, _ = server.proxy_9router(
            "GET", "/api/9router/https://example.invalid", "Bearer x",
            "http://localhost:20128/v1",
            opener=opener)
        self.assertEqual(status, 404)
        self.assertEqual(json.loads(body)["error"]["code"],
                         "9router_route_not_found")

        status, body, _ = server.proxy_9router(
            "GET", "/api/9router/models", "", "http://localhost:20128/v1",
            opener=opener)
        self.assertEqual(status, 401)
        self.assertEqual(json.loads(body)["error"]["code"],
                         "9router_missing_key")

    def test_upstream_http_error_status_and_body_pass_through(self):
        def opener(request, timeout):
            headers = Message()
            headers["Content-Type"] = "application/json"
            raise HTTPError(request.full_url, 429, "limited", headers,
                            io.BytesIO(b'{"error":"rate limited"}'))

        status, body, _ = server.proxy_9router(
            "GET", "/api/9router/models", "Bearer test-key-not-real",
            "http://localhost:20128/v1",
            opener=opener)
        self.assertEqual(status, 429)
        self.assertEqual(body, b'{"error":"rate limited"}')

    def test_timeout_and_unreachable_become_clear_json_errors(self):
        def timeout_opener(request, timeout):
            raise TimeoutError("slow")

        status, body, _ = server.proxy_9router(
            "GET", "/api/9router/models", "Bearer test-key-not-real",
            "http://localhost:20128/v1",
            opener=timeout_opener)
        self.assertEqual(status, 504)
        self.assertEqual(json.loads(body)["error"]["code"],
                         "9router_timeout")

        def unreachable_opener(request, timeout):
            raise URLError("offline")

        status, body, _ = server.proxy_9router(
            "POST", "/api/9router/chat/completions",
            "Bearer <redacted>", "http://localhost:20128/v1",
            b'{"model":"api-model"}',
            opener=unreachable_opener)
        self.assertEqual(status, 502)
        self.assertEqual(json.loads(body)["error"]["code"],
                         "9router_unreachable")

    def test_chat_rejects_non_object_json_before_upstream(self):
        def opener(request, timeout):  # pragma: no cover - must not run
            raise AssertionError("upstream must not be called")

        status, body, _ = server.proxy_9router(
            "POST", "/api/9router/chat/completions",
            "Bearer <redacted>", "http://localhost:20128/v1", b'[]',
            opener=opener)
        self.assertEqual(status, 400)
        self.assertEqual(json.loads(body)["error"]["code"],
                         "9router_bad_json")


if __name__ == "__main__":
    unittest.main()
