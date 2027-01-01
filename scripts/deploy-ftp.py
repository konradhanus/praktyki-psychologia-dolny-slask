#!/usr/bin/env python3
"""
Deploy KlinikaPraktyk static PWA build (dist/) to reactblog.pl/praktyki via FTPS (TLS).

Configuration is read strictly from environment variables (GitHub Actions Secrets):
  - FTP_HOST        (required for upload)
  - FTP_PORT        (optional, default: 21)
  - FTP_USER        (required for upload)
  - FTP_PASS        (required for upload; fallback: FTP_PASSWORD)
  - FTP_REMOTE_DIR  (optional, default: praktyki)
  - APP_URL         (optional, default: https://reactblog.pl/praktyki)

Security:
  - Standard library only (Python 3.12+).
  - Never prints credentials, hostnames, usernames, or passwords.
  - Uploads all files in dist/ recursively, explicitly including dotfiles (.htaccess).
  - Performs stale-bundle cleanup ONLY inside remote assets/.

Usage:
  python scripts/deploy-ftp.py
  python scripts/deploy-ftp.py --verify
  python scripts/deploy-ftp.py --dry-run
  python scripts/deploy-ftp.py --verify-only
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass
import ftplib
import json
import os
from pathlib import Path
import posixpath
import ssl
import sys
import time
import urllib.error
import urllib.request

# Ensure UTF-8 output on Windows & CI runners
for _stream in (sys.stdout, sys.stderr):
    if hasattr(_stream, "reconfigure"):
        try:
            _stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass

REPO_ROOT = Path(__file__).resolve().parent.parent
DIST_DIR = REPO_ROOT / "dist"

DEFAULT_REMOTE_DIR = "praktyki"
DEFAULT_APP_URL = "https://reactblog.pl/praktyki"
REQUIRED_SUBDIRS = ("assets", "data", "icons")
REQUIRED_BUILD_FILES = (
    ".htaccess",
    "index.html",
    "manifest.webmanifest",
    "sw.js",
    "logo.svg",
    "data/placowki.json",
)
CUTOVER_ORDER = {
    "manifest.webmanifest": 0,
    "index.html": 1,
    "registerSW.js": 2,
    "sw.js": 3,
}
SKIP_FILENAMES = {
    ".DS_Store",
    "Thumbs.db",
    "Desktop.ini",
    "ehthumbs.db",
}

FTP_RETRY_ATTEMPTS = 3
FTP_TIMEOUT_SECONDS = 60
FTP_BLOCK_SIZE = 65536
HTTP_RETRY_ATTEMPTS = 3
HTTP_TIMEOUT_SECONDS = 25
MIN_FACILITIES_COUNT = 80


@dataclass(frozen=True)
class UploadItem:
    rel_path: str
    local_path: Path
    size: int


def normalize_remote_root(raw: str) -> str:
    cleaned = raw.strip()
    if not cleaned or cleaned == "/":
        return ""
    leading = "/" if cleaned.startswith("/") else ""
    parts = [p for p in cleaned.split("/") if p]
    return leading + "/".join(parts)


def join_remote(remote_root: str, rel_path: str) -> str:
    rel = rel_path.lstrip("/")
    if not remote_root:
        return rel
    return posixpath.join(remote_root, rel)


def format_size(num_bytes: int) -> str:
    if num_bytes >= 1024 * 1024:
        return f"{num_bytes / (1024 * 1024):.2f} MB"
    if num_bytes >= 1024:
        return f"{num_bytes / 1024:.1f} KB"
    return f"{num_bytes} B"


def upload_sort_key(item: UploadItem) -> tuple[int, int, str]:
    """Deterministic upload ordering for clean PWA cutover:
      Tier 0: .htaccess (security headers, cache control, MIME types, SPA fallback)
      Tier 1: assets/* (content-hashed JS/CSS bundles)
      Tier 2: data/*, icons/*, and remaining static files (workbox, logo, favicon)
      Tier 3: manifest.webmanifest -> index.html -> registerSW.js -> sw.js (last!)
    """
    rel = item.rel_path
    if rel == ".htaccess":
        return (0, 0, rel)
    if rel.startswith("assets/"):
        return (1, 0, rel)
    if rel in CUTOVER_ORDER:
        return (3, CUTOVER_ORDER[rel], rel)
    if rel.startswith("data/"):
        return (2, 0, rel)
    if rel.startswith("icons/"):
        return (2, 1, rel)
    return (2, 2, rel)


def collect_dist_items(dist_dir: Path) -> tuple[list[UploadItem], set[str]]:
    """Collects all files under dist/ recursively, explicitly preserving dotfiles (.htaccess)."""
    if not dist_dir.is_dir():
        raise FileNotFoundError(f"Build output directory not found: {dist_dir}. Run `npm run build` first.")

    missing = [rel for rel in REQUIRED_BUILD_FILES if not (dist_dir / rel).is_file()]
    if missing:
        raise FileNotFoundError(f"Missing required build artifacts in dist/: {', '.join(missing)}")

    items: list[UploadItem] = []
    local_assets: set[str] = set()

    for dirpath, dirnames, filenames in os.walk(dist_dir):
        dirnames.sort()
        for fname in sorted(filenames):
            if fname in SKIP_FILENAMES or fname.startswith(".env"):
                continue
            full_path = Path(dirpath) / fname
            rel_path = full_path.relative_to(dist_dir).as_posix()
            items.append(
                UploadItem(
                    rel_path=rel_path,
                    local_path=full_path,
                    size=full_path.stat().st_size,
                )
            )
            if rel_path.startswith("assets/") and "/" not in rel_path[len("assets/"):]:
                local_assets.add(fname)

    items.sort(key=upload_sort_key)
    return items, local_assets


class FTPSClient:
    """Standard-library FTPS (explicit TLS, passive mode) client with automatic retries."""

    def __init__(self, host: str, port: int, user: str, password: str, timeout: int = FTP_TIMEOUT_SECONDS) -> None:
        self._host = host
        self._port = port
        self._user = user
        self._password = password
        self._timeout = timeout
        self._ftp: ftplib.FTP_TLS | None = None
        self._dir_cache: set[str] = set()

    def connect(self) -> None:
        self.close()
        ftp = ftplib.FTP_TLS(timeout=self._timeout)
        ftp.encoding = "utf-8"
        ftp.connect(self._host, self._port)
        ftp.login(self._user, self._password)
        ftp.prot_p()
        ftp.set_pasv(True)
        self._ftp = ftp
        self._dir_cache.clear()

    def close(self) -> None:
        if self._ftp is not None:
            try:
                self._ftp.quit()
            except Exception:
                try:
                    self._ftp.close()
                except Exception:
                    pass
            self._ftp = None

    def _ensure_connected(self) -> ftplib.FTP_TLS:
        if self._ftp is None:
            self.connect()
        assert self._ftp is not None
        return self._ftp

    def ensure_dir(self, remote_dir: str) -> None:
        if not remote_dir or remote_dir == "/" or remote_dir in self._dir_cache:
            return
        ftp = self._ensure_connected()
        leading = "/" if remote_dir.startswith("/") else ""
        parts = [p for p in remote_dir.strip("/").split("/") if p]
        cur = leading
        for part in parts:
            if cur in ("", "/"):
                cur = f"{cur}{part}"
            else:
                cur = f"{cur}/{part}"
            if cur in self._dir_cache:
                continue
            try:
                ftp.mkd(cur)
            except ftplib.error_perm:
                pass
            self._dir_cache.add(cur)

    def upload_file(self, local_path: Path, remote_path: str) -> None:
        remote_dir = posixpath.dirname(remote_path)
        last_err: Exception | None = None
        for attempt in range(1, FTP_RETRY_ATTEMPTS + 1):
            try:
                ftp = self._ensure_connected()
                if remote_dir:
                    self.ensure_dir(remote_dir)
                with local_path.open("rb") as fh:
                    ftp.storbinary(f"STOR {remote_path}", fh, blocksize=FTP_BLOCK_SIZE)
                return
            except (ftplib.all_errors, OSError, ssl.SSLError, EOFError, TimeoutError) as exc:
                last_err = exc
                print(
                    f"  [RETRY {attempt}/{FTP_RETRY_ATTEMPTS}] {remote_path}: {type(exc).__name__}",
                    flush=True,
                )
                time.sleep(attempt * 2)
                try:
                    self.connect()
                except Exception as reconn_exc:
                    last_err = reconn_exc
        assert last_err is not None
        raise RuntimeError(f"Failed to upload {remote_path} after {FTP_RETRY_ATTEMPTS} attempts: {last_err}")

    def list_dir(self, remote_dir: str) -> list[str]:
        last_err: Exception | None = None
        for attempt in range(1, FTP_RETRY_ATTEMPTS + 1):
            try:
                ftp = self._ensure_connected()
                return ftp.nlst(remote_dir)
            except ftplib.error_perm as exc:
                msg = str(exc)
                if msg.startswith("550") or "No such file" in msg:
                    return []
                last_err = exc
                time.sleep(attempt * 2)
                self.connect()
            except (ftplib.all_errors, OSError, ssl.SSLError, EOFError, TimeoutError) as exc:
                last_err = exc
                time.sleep(attempt * 2)
                self.connect()
        assert last_err is not None
        raise RuntimeError(f"Failed to list remote directory {remote_dir}: {last_err}")

    def delete_file(self, remote_path: str) -> bool:
        last_err: Exception | None = None
        for attempt in range(1, FTP_RETRY_ATTEMPTS + 1):
            try:
                ftp = self._ensure_connected()
                ftp.delete(remote_path)
                return True
            except ftplib.error_perm as exc:
                msg = str(exc)
                if msg.startswith("550") or "No such file" in msg:
                    return False
                last_err = exc
                time.sleep(attempt * 2)
                self.connect()
            except (ftplib.all_errors, OSError, ssl.SSLError, EOFError, TimeoutError) as exc:
                last_err = exc
                time.sleep(attempt * 2)
                self.connect()
        assert last_err is not None
        raise RuntimeError(f"Failed to delete {remote_path}: {last_err}")


def cleanup_stale_assets(client: FTPSClient, remote_root: str, local_assets: set[str]) -> int:
    """Safely removes stale hashed bundles ONLY inside remote assets/."""
    remote_assets_dir = join_remote(remote_root, "assets")
    entries = client.list_dir(remote_assets_dir)
    removed = 0

    for entry in entries:
        cleaned = entry.rstrip("/")
        name = posixpath.basename(cleaned)
        if not name or name in (".", "..") or name.startswith("."):
            continue
        if name in local_assets:
            continue
        # Strict safety guard: operate ONLY on direct children of remote_assets_dir
        target = posixpath.join(remote_assets_dir, name)
        if posixpath.dirname(target) != remote_assets_dir:
            continue
        if client.delete_file(target):
            print(f"  [CLEANUP] Removed stale asset: assets/{name}", flush=True)
            removed += 1

    return removed


def deploy(dry_run: bool = False) -> None:
    items, local_assets = collect_dist_items(DIST_DIR)
    remote_root = normalize_remote_root(os.environ.get("FTP_REMOTE_DIR", DEFAULT_REMOTE_DIR))
    total_bytes = sum(item.size for item in items)

    print(
        f"Prepared {len(items)} files ({format_size(total_bytes)}) from dist/ "
        f"(including .htaccess; {len(local_assets)} hashed bundle(s) in assets/).",
        flush=True,
    )

    if dry_run:
        print("[DRY-RUN] Upload order:")
        for item in items:
            print(f"  - {item.rel_path} ({format_size(item.size)})")
        return

    host = os.environ.get("FTP_HOST", "").strip()
    port_raw = os.environ.get("FTP_PORT", "21").strip() or "21"
    user = os.environ.get("FTP_USER", "").strip()
    password = (os.environ.get("FTP_PASS") or os.environ.get("FTP_PASSWORD") or "").strip()

    missing = [
        name
        for name, val in (("FTP_HOST", host), ("FTP_USER", user), ("FTP_PASS", password))
        if not val
    ]
    if missing:
        raise RuntimeError(f"Missing required FTPS environment variable(s): {', '.join(missing)}")

    port = int(port_raw)
    print(f"Connecting via FTPS (TLS, passive mode, port {port})...", flush=True)
    client = FTPSClient(host=host, port=port, user=user, password=password)

    try:
        client.connect()
        print("FTPS connection established (TLS data protection active).", flush=True)

        # Auto-create target root and standard subdirectories
        if remote_root:
            client.ensure_dir(remote_root)
        for sub in REQUIRED_SUBDIRS:
            client.ensure_dir(join_remote(remote_root, sub))

        uploaded = 0
        for item in items:
            remote_path = join_remote(remote_root, item.rel_path)
            client.upload_file(item.local_path, remote_path)
            print(f"  [OK] {item.rel_path} ({format_size(item.size)})", flush=True)
            uploaded += 1

        removed = cleanup_stale_assets(client, remote_root, local_assets)
        print(
            f"FTPS deploy complete: {uploaded} file(s) uploaded, {removed} stale asset(s) removed.",
            flush=True,
        )
    finally:
        client.close()


def http_get_with_retry(url: str) -> tuple[int, dict[str, str], bytes]:
    last_exc: Exception | None = None
    for attempt in range(1, HTTP_RETRY_ATTEMPTS + 1):
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "KlinikaPraktyk-Deploy-Verify/1.0",
                "Cache-Control": "no-cache",
            },
            method="GET",
        )
        try:
            with urllib.request.urlopen(req, timeout=HTTP_TIMEOUT_SECONDS) as resp:
                status = getattr(resp, "status", 200)
                headers = {k.lower(): v for k, v in resp.headers.items()}
                body = resp.read()
                return status, headers, body
        except urllib.error.HTTPError as exc:
            headers = {k.lower(): v for k, v in exc.headers.items()} if exc.headers else {}
            body = exc.read() if exc.fp else b""
            if exc.code >= 500 and attempt < HTTP_RETRY_ATTEMPTS:
                time.sleep(attempt * 2)
                continue
            return exc.code, headers, body
        except Exception as exc:
            last_exc = exc
            if attempt < HTTP_RETRY_ATTEMPTS:
                time.sleep(attempt * 2)
                continue
    raise RuntimeError(f"HTTP request failed for {url}: {last_exc}")


def verify_live(app_url: str) -> bool:
    base_url = app_url.strip().rstrip("/") + "/"
    print(f"\n=== LIVE HTTPS VERIFICATION: {base_url} ===", flush=True)

    checks: list[tuple[str, bool, str]] = []

    def record(name: str, ok: bool, detail: str) -> None:
        tag = "PASS" if ok else "FAIL"
        print(f"  [{tag}] {name}: {detail}", flush=True)
        checks.append((name, ok, detail))

    # 1. Root index.html
    status, headers, body = http_get_with_retry(base_url)
    html = body.decode("utf-8", errors="replace")
    ok_root = status == 200 and "KlinikaPraktyk" in html and "manifest.webmanifest" in html
    record(
        "GET /praktyki/",
        ok_root,
        f"HTTP {status}, len={len(body)}, cache-control={headers.get('cache-control', '-')}, "
        f"x-content-type-options={headers.get('x-content-type-options', '-')}",
    )

    # 2. PWA manifest.webmanifest
    status, headers, body = http_get_with_retry(base_url + "manifest.webmanifest")
    manifest_ok = False
    short_name = "-"
    if status == 200:
        try:
            manifest = json.loads(body.decode("utf-8"))
            short_name = str(manifest.get("short_name", ""))
            manifest_ok = bool(short_name) and isinstance(manifest.get("icons"), list) and len(manifest["icons"]) >= 2
        except Exception:
            manifest_ok = False
    record(
        "GET /praktyki/manifest.webmanifest",
        manifest_ok,
        f"HTTP {status}, short_name={short_name!r}, content-type={headers.get('content-type', '-')}",
    )

    # 3. Facilities database data/placowki.json
    status, headers, body = http_get_with_retry(base_url + "data/placowki.json")
    db_ok = False
    fac_count = -1
    if status == 200:
        try:
            payload = json.loads(body.decode("utf-8"))
            facilities = payload.get("facilities")
            if isinstance(facilities, list):
                fac_count = len(facilities)
                db_ok = fac_count >= MIN_FACILITIES_COUNT
        except Exception:
            db_ok = False
    record(
        "GET /praktyki/data/placowki.json",
        db_ok,
        f"HTTP {status}, facilities={fac_count} (min={MIN_FACILITIES_COUNT}), "
        f"cache-control={headers.get('cache-control', '-')}",
    )

    # 4. Service Worker sw.js (HTTP 200 + non-empty + no-cache header from .htaccess)
    status, headers, body = http_get_with_retry(base_url + "sw.js")
    cc = headers.get("cache-control", "").lower()
    sw_ok = status == 200 and len(body) > 100 and ("no-cache" in cc or "no-store" in cc)
    record(
        "GET /praktyki/sw.js",
        sw_ok,
        f"HTTP {status}, len={len(body)}, cache-control={headers.get('cache-control', '-')}",
    )

    # 5. Brand mark logo.svg
    status, headers, body = http_get_with_retry(base_url + "logo.svg")
    svg_text = body.decode("utf-8", errors="replace")
    logo_ok = status == 200 and "<svg" in svg_text.lower()
    record(
        "GET /praktyki/logo.svg",
        logo_ok,
        f"HTTP {status}, len={len(body)}, content-type={headers.get('content-type', '-')}",
    )

    passed = sum(1 for _, ok, _ in checks if ok)
    print(f"Verification summary: {passed}/{len(checks)} checks passed.", flush=True)
    return all(ok for _, ok, _ in checks)


def parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Deploy KlinikaPraktyk dist/ over FTPS (TLS) and optionally verify live HTTPS."
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate dist/ and print planned upload order without connecting via FTPS.",
    )
    parser.add_argument(
        "--verify",
        action="store_true",
        help="Verify live HTTPS endpoints after uploading.",
    )
    parser.add_argument(
        "--verify-only",
        action="store_true",
        help="Skip FTPS upload and only run live HTTPS verification.",
    )
    parser.add_argument(
        "--app-url",
        default=os.environ.get("APP_URL", DEFAULT_APP_URL),
        help=f"Live application base URL for verification (default: {DEFAULT_APP_URL}).",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv if argv is not None else sys.argv[1:])

    if not args.verify_only:
        deploy(dry_run=args.dry_run)

    if args.verify or args.verify_only:
        if args.dry_run and not args.verify_only:
            print("[DRY-RUN] Skipping live HTTPS verification.")
            return 0
        if not verify_live(args.app_url):
            print("Live HTTPS verification FAILED.", file=sys.stderr)
            return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
