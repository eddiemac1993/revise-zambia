#!/usr/bin/env bash
# Run from a trusted Revise Zambia checkout on its PythonAnywhere Bash console.
set -euo pipefail
umask 077
cd "$(dirname "$0")"
[[ "$(id -un)" == "revisezambia" ]] || { echo "This installer is only for the revisezambia hosting account."; exit 1; }
WSGI=/var/www/revisezambia_pythonanywhere_com_wsgi.py
[[ -f "$WSGI" && -w "$WSGI" ]] || { echo "Revise Zambia WSGI file is unavailable."; exit 1; }
PYTHON="${1:-python3}"
RELEASE="$(mktemp -d "$HOME/.revise-django-release.XXXXXXXX")"
cp manage.py chat_counts.py test_django_admin.py requirements-admin.txt "$RELEASE/"
"$PYTHON" -m pip install --disable-pip-version-check --target "$RELEASE/deps" -r "$RELEASE/requirements-admin.txt"
cd "$RELEASE"
export PYTHONPATH="$RELEASE/deps:$RELEASE"
"$PYTHON" test_django_admin.py
"$PYTHON" manage.py init_admin
"$PYTHON" manage.py collectstatic --noinput
"$PYTHON" manage.py check --deploy
"$PYTHON" - "$WSGI" "$RELEASE" <<'PY'
import os, pathlib, runpy, stat, sys, tempfile
from wsgiref.util import setup_testing_defaults
wsgi, release = (pathlib.Path(p) for p in sys.argv[1:])
original = wsgi.read_text(encoding="utf-8")
marker = "# REVISE_DJANGO_ADMIN_MOUNT"
if marker in original:
    raise SystemExit("Django Admin is already mounted. Leaving the existing WSGI untouched.")
patch = original + f"""
{marker}
import sys as _rz_admin_sys
_rz_admin_sys.path[:0] = [{str(release)!r}, {str(release / 'deps')!r}]
from manage import mount as _rz_mount_admin
application = _rz_mount_admin(application)
"""
scope = {"__file__": str(wsgi), "__name__": "revise_wsgi_staged"}
exec(compile(patch, str(wsgi), "exec"), scope)
def check(path):
    e = {}
    setup_testing_defaults(e)
    e.update(PATH_INFO=path, HTTP_HOST="revisezambia.pythonanywhere.com")
    e["wsgi.url_scheme"] = "https"
    status=[]
    rv=scope["application"](e,lambda s,h,exc_info=None: status.append(s))
    try:
        b"".join(rv)
    finally:
        if hasattr(rv,"close"):
            rv.close()
    return int(status[0].split()[0])
assert check("/") == 200 and check("/admin/login/") == 200 and check("/admin/") == 302
assert check("/revise-admin-static/admin/css/base.css") == 200
backup = release / "wsgi.before-admin.py"
backup.write_text(original, encoding="utf-8")
fd, tmp = tempfile.mkstemp(dir=wsgi.parent)
try:
    with os.fdopen(fd,"w",encoding="utf-8") as stream:
        os.fchmod(stream.fileno(), stat.S_IMODE(wsgi.stat().st_mode))
        stream.write(patch)
    os.replace(tmp, wsgi)
finally:
    if os.path.exists(tmp):
        os.unlink(tmp)
print(f"WSGI updated. Rollback copy: {backup}")
PY
printf '\nNext: create your Django superuser. Type its password only in this console.\n'
printf 'cd %q && PYTHONPATH=%q %q manage.py createsuperuser\n' "$RELEASE" "$PYTHONPATH" "$PYTHON"
printf 'Then reload Revise Zambia on the PythonAnywhere Web tab and open https://revisezambia.pythonanywhere.com/admin/\n'
