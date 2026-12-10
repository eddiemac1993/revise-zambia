"""Optional, account-free Grade 6 mock feedback and practice board."""
import hashlib
import json
import re
import secrets
import sqlite3
import time
from contextlib import closing
from pathlib import Path

BASE = "/api/grade-6-mock/"
KEY = "BDCACBAD CABDABDCBCDADBACD".replace(" ", "")
EXAM_LABELS = ("helpful", "instructions", "questions", "timer", "phone")
SITE_LABELS = ("site_helpful", "site_find", "site_phone", "site_content", "site_broken")
LABELS = EXAM_LABELS + SITE_LABELS
WEEK = 7 * 86400
LIMIT = 2000
TOKEN_RE = re.compile(r"[0-9a-f]{48}")

def mount(app, db_path, origin):
    """Wrap an existing WSGI app; db_path must be outside the public directory."""
    path = Path(db_path)
    def respond(start, status, data):
        body = json.dumps(data, separators=(",", ":")).encode()
        start(status, [("Content-Type", "application/json"), ("Cache-Control", "no-store"),
                       ("X-Content-Type-Options", "nosniff"), ("Content-Length", str(len(body)))])
        return [body]

    def wrapped(env, start):
        route = env.get("PATH_INFO", "")
        if not route.startswith(BASE):
            return app(env, start)
        action = route[len(BASE):]
        method = env.get("REQUEST_METHOD", "")
        try:
            if action == "board" and method == "GET":
                with closing(connect(path)) as db, db:
                    now = int(time.time())
                    prune(db, now)
                    rows = db.execute("SELECT alias, score FROM board ORDER BY score DESC, created ASC LIMIT 10").fetchall()
                return respond(start, "200 OK", {"entries": [{"nickname": a, "score": s} for a, s in rows]})
            if method != "POST" or action not in ("feedback", "site-feedback", "join", "remove"):
                return respond(start, "404 Not Found", {"error": "Not found"})
            if env.get("HTTP_ORIGIN") != origin or env.get("CONTENT_TYPE", "").split(";")[0] != "application/json":
                return respond(start, "403 Forbidden", {"error": "Request not allowed"})
            size = int(env.get("CONTENT_LENGTH") or 0)
            if not 1 <= size <= 1024:
                raise ValueError
            data = json.loads(env["wsgi.input"].read(size))
            if not isinstance(data, dict):
                raise ValueError
            token = data.get("token")
            fields = {"feedback": {"token", "category"}, "site-feedback": {"token", "category"}, "join": {"token", "answers"}, "remove": {"token"}}
            if not isinstance(token, str) or TOKEN_RE.fullmatch(token) is None or set(data) != fields[action]:
                raise ValueError
            digest = hashlib.sha256(token.encode()).hexdigest()
            if action in ("feedback", "site-feedback") and data["category"] not in (EXAM_LABELS if action == "feedback" else SITE_LABELS):
                raise ValueError
            if action == "join":
                answers = data["answers"]
                if not isinstance(answers, list) or len(answers) != len(KEY) or any(
                    not isinstance(v, str) or v not in ("", "A", "B", "C", "D") for v in answers
                ) or not any(answers):
                    raise ValueError
                score = sum(a == b for a, b in zip(answers, KEY))
            now = int(time.time())
            with closing(connect(path)) as db, db:
                db.execute("BEGIN IMMEDIATE")
                prune(db, now)
                if action == "remove":
                    db.execute("DELETE FROM board WHERE attempt = ?", (digest,))
                    return respond(start, "200 OK", {"ok": True})
                if action in ("feedback", "site-feedback"):
                    if db.execute("SELECT 1 FROM receipts WHERE attempt = ?", (digest,)).fetchone():
                        return respond(start, "200 OK", {"ok": True})
                    if db.execute("SELECT count(*) FROM receipts").fetchone()[0] >= LIMIT:
                        return respond(start, "429 Too Many Requests", {"error": "Try again later"})
                    db.execute("INSERT INTO receipts VALUES (?, ?)", (digest, now))
                    db.execute("INSERT INTO feedback VALUES (?, 1) ON CONFLICT(category) DO UPDATE SET total=total+1", (data["category"],))
                    return respond(start, "200 OK", {"ok": True})
                row = db.execute("SELECT alias, score FROM board WHERE attempt = ?", (digest,)).fetchone()
                if row is None:
                    if db.execute("SELECT count(*) FROM board").fetchone()[0] >= LIMIT:
                        return respond(start, "429 Too Many Requests", {"error": "Board is full for now"})
                    alias = secrets.choice(("Maths Falcon", "Number Zebra", "Puzzle Lion", "Fraction Fox")) + " " + secrets.token_hex(4).upper()
                    db.execute("INSERT INTO board VALUES (?, ?, ?, ?)", (digest, alias, score, now))
                    row = (alias, score)
                return respond(start, "200 OK", {"nickname": row[0], "score": row[1]})
        except (ValueError, UnicodeError, TypeError):
            return respond(start, "400 Bad Request", {"error": "Invalid selection"})
        except (sqlite3.Error, OSError):
            return respond(start, "503 Service Unavailable", {"error": "Try again later"})
    return wrapped

def connect(path):
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    path.touch(mode=0o600, exist_ok=True)
    db = sqlite3.connect(path, timeout=3)
    try:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS board(attempt TEXT PRIMARY KEY, alias TEXT NOT NULL, score INTEGER NOT NULL, created INTEGER NOT NULL);
            CREATE TABLE IF NOT EXISTS receipts(attempt TEXT PRIMARY KEY, created INTEGER NOT NULL);
            CREATE TABLE IF NOT EXISTS feedback(category TEXT PRIMARY KEY, total INTEGER NOT NULL);
        """)
    except Exception:
        db.close()
        raise
    return db

def prune(db, now):
    db.execute("DELETE FROM board WHERE created <= ?", (now - WEEK,))
    db.execute("DELETE FROM receipts WHERE created <= ?", (now - WEEK,))

def feedback_totals(db_path):
    with closing(connect(Path(db_path))) as db:
        counts = dict(db.execute("SELECT category, total FROM feedback"))
    return {label: counts.get(label, 0) for label in LABELS}

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="Read private Grade 6 mock feedback totals")
    parser.add_argument("database", type=Path)
    print(json.dumps(feedback_totals(parser.parse_args().database), indent=2))
