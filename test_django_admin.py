"""Run with python test_django_admin.py; uses temporary data only."""
import os
import secrets
import subprocess
import sys
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from wsgiref.util import setup_testing_defaults


def run(state):
    os.environ.update(REVISE_ADMIN_STATE=str(state), DJANGO_SETTINGS_MODULE="manage")
    for args in (["init_admin"], ["collectstatic", "--noinput"]):
        subprocess.run([sys.executable, "manage.py", *args], check=True, capture_output=True)

    import django
    django.setup()
    import chat_counts
    import manage
    from django.contrib.auth import get_user_model
    from django.test import Client

    chat_counts.ROOT = state / "sample-counts"
    chat_counts.ROOT.mkdir()
    app = manage.mount(lambda env, start: chat_counts.response(start, "200 OK", "Public page"))

    def request(path, method="GET", body=b"", origin=chat_counts.ORIGIN):
        env = {}
        setup_testing_defaults(env)
        env.update(PATH_INFO=path, REQUEST_METHOD=method, HTTP_HOST=manage.HOST,
                   CONTENT_TYPE="text/plain", CONTENT_LENGTH=str(len(body)), HTTP_ORIGIN=origin)
        env["wsgi.input"] = BytesIO(body)
        env["wsgi.url_scheme"] = "https"
        status = []
        result = app(env, lambda code, headers, exc_info=None: status.append(code))
        try:
            return int(status[0].split()[0]), b"".join(result)
        finally:
            if hasattr(result, "close"):
                result.close()

    assert request("/") == (200, b"Public page")
    assert request("/admin/")[0] == 302
    assert request("/admin/chat-counts/")[0] == 302
    assert request("/revise-admin-static/admin/css/base.css")[0] == 200
    assert request("/api/chat-count", "POST", b"fractions")[0] == 503

    user_model = get_user_model()
    password = secrets.token_urlsafe(32)
    ordinary = user_model.objects.create_user("staff", password=password, is_staff=True)
    owner = user_model.objects.create_superuser("sample-owner", password=password)
    client = Client(enforce_csrf_checks=True, HTTP_HOST=manage.HOST)
    client.force_login(ordinary)
    assert client.get("/admin/", secure=True).status_code == 302

    client = Client(enforce_csrf_checks=True, HTTP_HOST=manage.HOST)
    login = client.get("/admin/login/", secure=True)
    assert login.status_code == 200
    fields = {"username": owner.username, "password": password, "next": "/admin/"}
    assert client.post("/admin/login/", fields, secure=True).status_code == 403
    fields["csrfmiddlewaretoken"] = client.cookies[manage.CSRF_COOKIE_NAME].value
    signed = client.post("/admin/login/", fields, secure=True, HTTP_ORIGIN=chat_counts.ORIGIN)
    assert signed.status_code == 302 and signed.cookies[manage.SESSION_COOKIE_NAME]["secure"]

    assert request("/api/chat-count", "POST", b"fractions", "https://example.invalid")[0] == 403
    assert request("/api/chat-count", "POST", b"learner private question")[0] == 400
    for code in (b"fractions", b"helpful"):
        assert request("/api/chat-count", "POST", code)[0] == 204
    result = client.get("/admin/", secure=True)
    assert result.status_code == 200
    assert b"Helpful votes" in result.content and b"Fractions" in result.content
    assert manage.totals(chat_counts.ROOT) == {"fractions": 1, "helpful": 1}
    assert "no-store" in result.headers["Cache-Control"]

    for _ in range(9):
        assert manage.allow_login()
    assert not manage.allow_login()


if __name__ == "__main__":
    os.chdir(Path(__file__).resolve().parent)
    with TemporaryDirectory() as folder:
        run(Path(folder) / "admin")
    print("Django Admin integration checks passed.")
