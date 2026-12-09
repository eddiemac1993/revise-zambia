"""Revise Zambia's private aggregate-only chat dashboard (WSGI adapter + owner setup)."""
import base64
import binascii
import contextlib
import getpass
import hashlib
import hmac
import json
import os
from pathlib import Path
import secrets
import sqlite3
import sys
import tempfile
import time

ORIGIN = "https://revisezambia.pythonanywhere.com"
OWNER = "owner"
ROUNDS = 600_000
LABELS = {
    "percentages": "Percentages",
    "fractions": "Fractions",
    "algebra": "Algebra",
    "exam_guidance": "ECZ guidance",
    "practice_papers": "Practice papers",
    "unanswered": "Unanswered questions",
    "helpful": "Helpful votes",
    "needs_improvement": "Needs improvement votes",
}
ROOT = Path.home() / ".revise-chat-counts"


def store_password(root, password):
    root.mkdir(mode=0o700, parents=True, exist_ok=True)
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, ROUNDS)
    fd, name = tempfile.mkstemp(dir=root)
    with os.fdopen(fd, "w") as handle:
        json.dump([salt.hex(), digest.hex()], handle)
    os.replace(name, root / "owner.json")


def password_record(root):
    try:
        path = root / "owner.json"
        if path.stat().st_mode & 0o077:
            return None
        salt, digest = (bytes.fromhex(x) for x in json.loads(path.read_text()))
        return (salt, digest) if len(salt) == 16 and len(digest) == 32 else None
    except (OSError, ValueError, TypeError):
        return None


def authorized(value, record):
    if not value.startswith("Basic ") or len(value) > 2048:
        return False
    try:
        who, password = base64.b64decode(value[6:], validate=True).split(b":", 1)
    except (ValueError, binascii.Error):
        return False
    if who != OWNER.encode() or not 1 <= len(password) <= 512:
        return False
    salt, expected = record
    return hmac.compare_digest(hashlib.pbkdf2_hmac("sha256", password, salt, ROUNDS), expected)


@contextlib.contextmanager
def database(root):
    path = root / "counts.sqlite3"
    fd = os.open(path, os.O_CREAT | os.O_RDWR, 0o600)
    os.close(fd)
    with contextlib.closing(sqlite3.connect(path, timeout=1.0)) as db:
        with db:
            db.execute("CREATE TABLE IF NOT EXISTS totals(code TEXT PRIMARY KEY, n INTEGER NOT NULL)")
            db.execute("CREATE TABLE IF NOT EXISTS pace(id INTEGER PRIMARY KEY CHECK(id=1), minute INTEGER, n INTEGER)")
            yield db


def increment(root, code):
    with database(root) as db:
        minute = int(time.time() // 60)
        change = db.execute("INSERT INTO pace VALUES (1,?,1) ON CONFLICT(id) DO UPDATE SET minute=excluded.minute, n=CASE WHEN pace.minute=excluded.minute THEN pace.n+1 ELSE 1 END WHERE pace.minute!=excluded.minute OR pace.n<120", (minute,))
        if change.rowcount != 1:
            return False
        db.execute("INSERT INTO totals VALUES (?,1) ON CONFLICT(code) DO UPDATE SET n=n+1", (code,))
    return True


def dashboard(counts):
    questions = sum(counts.get(key, 0) for key in LABELS if key not in ("helpful", "needs_improvement"))
    unanswered = counts.get("unanswered", 0)
    rows = "".join(f"<tr><th scope='row'>{label}</th><td>{counts.get(key, 0):,}</td></tr>" for key, label in LABELS.items())
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Ai Chat dashboard | Revise Zambia</title>
<style>body{{margin:0;background:#f2f7f3;color:#173e34;font:1rem/1.55 system-ui}}main{{width:min(620px,calc(100% - 32px));margin:2rem auto}}header{{padding:1rem 1.4rem;border-radius:18px;background:#173e34;color:white}}h1{{margin:.25rem 0}}section{{background:white;border:1px solid #ceded2;border-radius:14px;padding:1rem;margin-top:1rem}}table{{width:100%;border-collapse:collapse}}th,td{{padding:.52rem;border-bottom:1px solid #e4ece6;text-align:left}}td{{text-align:right;font-weight:750}}a{{color:#145542}}</style></head>
<body><main><header><small>REVISE ZAMBIA · PRIVATE OWNER VIEW</small><h1>Ai Chat dashboard</h1><p>Questions counted: <strong>{questions:,}</strong> · Unanswered: <strong>{unanswered:,}</strong></p></header>
<section><h2>Topic and feedback totals</h2><table><thead><tr><th scope='col'>Category</th><th scope='col'>Count</th></tr></thead><tbody>{rows}</tbody></table>
<p>Totals are activity counts, not unique learners. No chat text, replies or learner IDs are stored by this feature.</p><p><a href="/admin/chat-counts/">Refresh totals</a></p></section></main></body></html>"""


def response(start, status, data, content_type="text/plain; charset=utf-8", extra=()):
    body = data.encode("utf-8")
    start(status, [
        ("Content-Type", content_type), ("Content-Length", str(len(body))),
        ("Cache-Control", "no-store"), ("X-Content-Type-Options", "nosniff"),
        ("X-Robots-Tag", "noindex, nofollow"), ("Referrer-Policy", "no-referrer"),
        ("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"),
        *extra])
    return [body] if body else []


def wrap(app, root=ROOT, *, ready=password_record):
    def application(env, start):
        path = env.get("PATH_INFO")
        method = env.get("REQUEST_METHOD")
        if path not in ("/api/chat-count", "/admin/chat-counts", "/admin/chat-counts/"):
            return app(env, start)
        if path == "/api/chat-count":
            if method != "POST":
                return response(start, "405 Method Not Allowed", "", extra=(("Allow", "POST"),))
            if env.get("HTTP_ORIGIN") != ORIGIN:
                return response(start, "403 Forbidden", "")
            if not ready(root):
                return response(start, "503 Service Unavailable", "")
            if env.get("CONTENT_TYPE", "").split(";")[0].strip() != "text/plain":
                return response(start, "415 Unsupported Media Type", "")
            length = env.get("CONTENT_LENGTH", "")
            if not (length.isascii() and length.isdigit() and len(length) < 3 and 1 <= int(length) <= 24):
                return response(start, "400 Bad Request", "")
            raw = env["wsgi.input"].read(int(length))
            code = raw.decode("ascii", errors="replace")
            if code not in LABELS:
                return response(start, "400 Bad Request", "")
            try:
                if not increment(root, code):
                    return response(start, "429 Too Many Requests", "")
            except (OSError, sqlite3.Error):
                return response(start, "503 Service Unavailable", "")
            return response(start, "204 No Content", "")
        if method != "GET":
            return response(start, "405 Method Not Allowed", "", extra=(("Allow", "GET"),))
        record = password_record(root)
        if not record:
            return response(start, "403 Forbidden", "The private dashboard has not been activated. Set its password from the Revise Zambia hosting console.")
        if not authorized(env.get("HTTP_AUTHORIZATION", ""), record):
            return response(start, "401 Unauthorized", "Owner sign-in required.", extra=(("WWW-Authenticate", 'Basic realm="Revise Zambia Owner", charset="UTF-8"'),))
        try:
            with database(root) as db:
                counts = dict(db.execute("SELECT code,n FROM totals"))
        except (OSError, sqlite3.Error):
            return response(start, "503 Service Unavailable", "Counts are temporarily unavailable.")
        return response(start, "200 OK", dashboard(counts), "text/html; charset=utf-8")
    return application


def self_test():
    from io import BytesIO
    from wsgiref.util import setup_testing_defaults
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        app = wrap(lambda env, start: response(start, "404 Not Found", ""), root)
        def req(path, method="GET", data=b"", auth="", origin=ORIGIN):
            e = {}
            setup_testing_defaults(e)
            e.update(PATH_INFO=path, REQUEST_METHOD=method, CONTENT_LENGTH=str(len(data)), CONTENT_TYPE="text/plain", HTTP_ORIGIN=origin, HTTP_AUTHORIZATION=auth)
            e["wsgi.input"] = BytesIO(data)
            out = []
            body = b"".join(app(e, lambda status, headers: out.append(status)))
            return int(out[0].split()[0]), body
        assert req("/api/chat-count", "POST", b"percentages")[0] == 503
        assert req("/admin/chat-counts/")[0] == 403
        assert not (root / "counts.sqlite3").exists()
        password = secrets.token_urlsafe()
        store_password(root, password)
        auth = "Basic " + base64.b64encode(("owner:" + password).encode()).decode()
        assert req("/admin/chat-counts/")[0] == 401
        assert req("/admin/chat-counts/", auth="Basic !!!")[0] == 401
        assert req("/api/chat-count", "POST", b"private text")[0] == 400
        assert req("/api/chat-count", "POST", b"fractions", origin="https://example.invalid")[0] == 403
        for code in ("percentages", "unanswered", "helpful", "needs_improvement"):
            assert req("/api/chat-count", "POST", code.encode())[0] == 204
        status, body = req("/admin/chat-counts/", auth=auth)
        assert status == 200 and b"Questions counted: <strong>2" in body
        with database(root) as db:
            assert dict(db.execute("SELECT code,n FROM totals")) == {"percentages": 1, "unanswered": 1, "helpful": 1, "needs_improvement": 1}
    print("CHAT_COUNTS_SELF_TEST_PASSED")


if __name__ == "__main__":
    if sys.argv[1:] == ["--self-test"]:
        self_test()
    else:
        if not sys.stdin.isatty() or not sys.stderr.isatty():
            sys.exit("Use an interactive PythonAnywhere Bash console to set the owner password.")
        first = getpass.getpass("New dashboard password (at least 16 characters): ")
        if len(first) < 16 or len(first.encode()) > 512:
            sys.exit("Password length is invalid. Run this again with a long, unique password.")
        if first != getpass.getpass("Confirm dashboard password: "):
            sys.exit("Passwords did not match. Nothing was changed.")
        store_password(ROOT, first)
        print("Chat counts activated. Dashboard username: owner")
        print(ORIGIN + "/admin/chat-counts/")
