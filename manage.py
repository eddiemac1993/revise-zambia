"""Private Django admin and WSGI mount for Revise Zambia's aggregate counts."""
import os
import sqlite3
import sys
from functools import lru_cache
from contextlib import closing
from pathlib import Path

import chat_counts

BASE = Path(os.environ.get("REVISE_ADMIN_STATE", Path.home() / ".revise-django-admin"))
HOST = "revisezambia.pythonanywhere.com"
SECRET_KEY = (BASE / "secret-key").read_text(encoding="utf-8").strip() if (BASE / "secret-key").is_file() else ""
DEBUG = False
ALLOWED_HOSTS = [HOST]
ROOT_URLCONF = "manage"
STATIC_URL = "/revise-admin-static/"
STATIC_ROOT = BASE / "static"
INSTALLED_APPS = [
    "django.contrib.admin", "django.contrib.auth", "django.contrib.contenttypes",
    "django.contrib.sessions", "django.contrib.messages", "django.contrib.staticfiles",
]
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]
TEMPLATES = [{
    "BACKEND": "django.template.backends.django.DjangoTemplates",
    "APP_DIRS": True,
    "OPTIONS": {"context_processors": [
        "django.template.context_processors.request",
        "django.contrib.auth.context_processors.auth",
        "django.contrib.messages.context_processors.messages",
    ]},
}]
DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": BASE / "admin.sqlite3"}}
SESSION_COOKIE_NAME = "rz_admin_session"
CSRF_COOKIE_NAME = "rz_admin_csrf"
SESSION_COOKIE_PATH = CSRF_COOKIE_PATH = "/admin/"
SESSION_COOKIE_SECURE = CSRF_COOKIE_SECURE = True
SESSION_COOKIE_HTTPONLY = CSRF_COOKIE_HTTPONLY = True
SESSION_COOKIE_AGE = 3600
SESSION_EXPIRE_AT_BROWSER_CLOSE = True
SECURE_SSL_REDIRECT = True
SECURE_HSTS_SECONDS = 3600
X_FRAME_OPTIONS = "DENY"
USE_TZ = True
TIME_ZONE = "Africa/Lusaka"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 16}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

def __getattr__(name):
    if name == "urlpatterns":
        return urls()
    raise AttributeError(name)

def totals(root):
    path = root / "counts.sqlite3"
    if not path.exists():
        return {}
    with closing(sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True, timeout=1)) as conn:
        return dict(conn.execute("SELECT code, n FROM totals"))

def allow_login():
    # A shared ceiling prevents password guessing across multiple app workers.
    with closing(sqlite3.connect(BASE / "login-throttle.sqlite3", timeout=2)) as conn, conn:
        import time
        conn.execute("CREATE TABLE IF NOT EXISTS throttle (id INTEGER PRIMARY KEY, minute INTEGER, n INTEGER)")
        result = conn.execute(
            "INSERT INTO throttle VALUES(1, ?, 1) ON CONFLICT(id) DO UPDATE "
            "SET minute=excluded.minute,n=CASE WHEN minute=excluded.minute THEN n+1 ELSE 1 END "
            "WHERE minute!=excluded.minute OR n<10", (int(time.time() // 60),)
        )
        return result.rowcount == 1

@lru_cache(maxsize=1)
def urls():
    from django.contrib.admin import AdminSite
    from django.http import HttpResponse
    from django.template import engines
    from django.template.response import TemplateResponse
    from django.urls import path
    from django.views.generic.base import RedirectView

    class CountsAdmin(AdminSite):
        site_header = "Revise Zambia administration"
        site_title = "Revise Zambia Admin"
        index_title = "Ai Chat: topic and feedback totals"
        site_url = "/"

        def has_permission(self, request):
            return super().has_permission(request) and request.user.is_superuser

        def login(self, request, extra_context=None):
            if request.method == "POST":
                try:
                    limited = not allow_login()
                except sqlite3.Error:
                    return HttpResponse("Sign-in is temporarily unavailable.", status=503)
                if limited:
                    return HttpResponse("Too many sign-in attempts. Try again in a minute.", status=429,
                                        headers={"Retry-After": "60"})
            return super().login(request, extra_context)

        def index(self, request, extra_context=None):
            request.current_app = self.name
            try:
                counts = totals(chat_counts.ROOT)
                unavailable = False
            except sqlite3.Error:
                counts, unavailable = {}, True
            context = {
                **self.each_context(request), **(extra_context or {}),
                "title": self.index_title,
                "rows": [(label, counts.get(code, 0)) for code, label in chat_counts.LABELS.items()],
                "unavailable": unavailable,
            }
            template = engines["django"].from_string("""
{% extends "admin/base_site.html" %}
{% block content %}
<p>Counts only. Learner questions, replies and IDs are not stored here.</p>
{% if unavailable %}<p>Counts are temporarily unavailable. Please refresh shortly.</p>
{% else %}
<table><caption>All-time topic and feedback totals</caption>
<thead><tr><th scope="col">Category</th><th scope="col">Count</th></tr></thead>
<tbody>{% for title, count in rows %}<tr><th scope="row">{{ title }}</th><td>{{ count }}</td></tr>{% endfor %}</tbody>
</table>
{% endif %}
{% endblock %}
""")
            return TemplateResponse(request, template, context, status=503 if unavailable else 200)

    panel = CountsAdmin()
    return [
        path("admin", RedirectView.as_view(url="/admin/", permanent=False)),
        path("admin/chat-counts", RedirectView.as_view(url="/admin/", permanent=False)),
        path("admin/chat-counts/", RedirectView.as_view(url="/admin/", permanent=False)),
        path("admin/", panel.urls),
    ]

def mount(public):
    """Wrap the deployed app only after testing Django on the hosting account."""
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "manage")
    if not SECRET_KEY:
        raise RuntimeError("Run manage.py init_admin before mounting admin.")
    from django.contrib.auth import get_user_model
    from django.core.wsgi import get_wsgi_application
    from django.db import DatabaseError

    from whitenoise import WhiteNoise
    django_admin = WhiteNoise(get_wsgi_application(), root=str(STATIC_ROOT), prefix=STATIC_URL)
    def active(_root):
        try:
            return get_user_model().objects.filter(is_superuser=True, is_active=True, is_staff=True).exists()
        except DatabaseError:
            return False
    counter = chat_counts.wrap(public, root=chat_counts.ROOT, ready=active)

    def application(environ, start_response):
        path = environ.get("PATH_INFO", "")
        if path == "/admin" or path.startswith(("/admin/", STATIC_URL)):
            def private_start(status, headers, exc_info=None):
                headers = [(key, val) for key, val in headers if key.lower() != "cache-control"]
                headers.extend([("Cache-Control", "no-store"), ("X-Robots-Tag", "noindex, nofollow")])
                return start_response(status, headers, exc_info)
            return django_admin(environ, private_start)
        return counter(environ, start_response)
    return application

def main():
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "manage")
    os.umask(0o077)
    if sys.argv[1:] == ["init_admin"]:
        from django.core.management.utils import get_random_secret_key
        BASE.mkdir(mode=0o700, parents=True, exist_ok=True)
        if BASE.stat().st_mode & 0o077:
            sys.exit("Admin state directory must be private (mode 0700).")
        try:
            with (BASE / "secret-key").open("x", encoding="utf-8") as handle:
                handle.write(get_random_secret_key())
        except FileExistsError:
            pass
        sys.argv[1:] = ["migrate", "--noinput"]
    from django.core.management import execute_from_command_line
    execute_from_command_line(sys.argv)

if __name__ == "__main__":
    main()
