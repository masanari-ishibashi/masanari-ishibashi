#!/usr/bin/env python3
"""Privacy guard: stop personal or company-identifying data from being published.

This repository is public. Everything committed, pushed, or written into a
PR title/body can be read, cached and archived by anyone.

The denylist of real names, company names, domains, etc. is deliberately NOT
stored in this repository. It is read from the PRIVACY_DENYLIST environment
variable (comma- or newline-separated, matched case-insensitively):
  - Claude Code cloud sessions: set it in the environment's variables.
  - GitHub Actions: set it as the repository secret PRIVACY_DENYLIST.

Matched values are never printed (CI logs of a public repo are public);
findings name only the rule, the file and the line.

Modes:
  hook      Claude Code PreToolUse hook. Reads the tool call JSON on stdin and
            blocks (exit 2) risky `git commit` / `git push` / `gh` / `curl` calls.
  ci        Scan the range $BASE..$HEAD plus $PR_TITLE / $PR_BODY.
  staged    Scan staged changes (usable as a git pre-commit hook).
  all       Scan every tracked file and the whole history (audit).
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys

# --- rules -------------------------------------------------------------------

ALLOWED_EMAIL = re.compile(
    r"(^noreply@anthropic\.com$|@users\.noreply\.github\.com$|^git@github\.com$"
    r"|@example\.(com|org|net)$|\.(invalid|test|local|example)$|@localhost$)",
    re.I,
)
EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
PHONE = re.compile(r"(\+81[\s-]?\d{1,4}[\s-]?\d{1,4}[\s-]?\d{3,4}|\b0[5789]0[\s-]?\d{4}[\s-]?\d{4}\b)")
POSTCODE = re.compile(r"〒\s?\d{3}-?\d{4}")

# File types that are personal by nature: calendars, contacts, mail, GPS tracks.
FORBIDDEN_EXT = (".ics", ".ical", ".vcf", ".vcard", ".eml", ".msg", ".mbox", ".kml", ".kmz", ".gpx")
# Photos can carry GPS / device data in EXIF.
PHOTO_EXT = (".jpg", ".jpeg", ".heic", ".heif", ".tif", ".tiff")
SKIP_CONTENT = ("package-lock.json", "yarn.lock", "pnpm-lock.yaml")


def denylist() -> list[str]:
    raw = os.environ.get("PRIVACY_DENYLIST", "")
    return [t.strip().lower() for t in re.split(r"[,\n]", raw) if t.strip()]


class Scan:
    def __init__(self) -> None:
        self.terms = denylist()
        self.findings: list[str] = []

    def add(self, rule: str, where: str) -> None:
        self.findings.append(f"[{rule}] {where}")

    def text(self, text: str, where: str) -> None:
        for n, line in enumerate(text.splitlines(), 1):
            low = line.lower()
            loc = f"{where}:{n}" if text.count("\n") else where
            for i, term in enumerate(self.terms, 1):
                if term in low:
                    self.add(f"denylist #{i}", loc)
            for m in EMAIL.finditer(line):
                if not ALLOWED_EMAIL.search(m.group(0)):
                    self.add("email address", loc)
            if PHONE.search(line):
                self.add("phone number", loc)
            if POSTCODE.search(line):
                self.add("postal code", loc)

    def path(self, path: str) -> None:
        low = path.lower()
        self.text(path, f"file name {path!r}")
        if low.endswith(FORBIDDEN_EXT):
            self.add("personal file type (calendar/contacts/mail/GPS)", path)

    def blob(self, path: str, data: bytes) -> None:
        self.path(path)
        low = path.lower()
        if low.endswith(PHOTO_EXT) and b"Exif" in data[:65536]:
            self.add("photo with EXIF metadata (may contain GPS) - strip it first", path)
        if os.path.basename(path) in SKIP_CONTENT or b"\0" in data[:8192]:
            return
        self.text(data.decode("utf-8", "replace"), path)

    def identity(self, email: str, where: str) -> None:
        if not ALLOWED_EMAIL.search(email.strip()):
            self.add("commit author/committer email is not a noreply address", where)
        self.text(email, where)


# --- git helpers -------------------------------------------------------------

def git(*args: str, binary: bool = False):
    out = subprocess.run(["git", *args], capture_output=True, check=False).stdout
    return out if binary else out.decode("utf-8", "replace")


def scan_diff(s: Scan, diff: str, label: str) -> None:
    """Scan only added lines of a unified diff."""
    path = "?"
    lineno = 0
    for line in diff.splitlines():
        if line.startswith("+++ "):
            path = line[6:] if line.startswith("+++ b/") else line[4:]
            if path != "/dev/null":
                s.path(path)
        elif line.startswith("@@"):
            m = re.search(r"\+(\d+)", line)
            lineno = int(m.group(1)) - 1 if m else 0
        elif line.startswith("+") and not line.startswith("+++"):
            lineno += 1
            if os.path.basename(path) not in SKIP_CONTENT:
                s.text(line[1:], f"{label} {path}:{lineno}")
        elif not line.startswith("-"):
            lineno += 1


def scan_commits(s: Scan, revs: list[str]) -> None:
    for rev in revs:
        meta = git("log", "-1", "--format=%ae%n%ce%n%B", rev)
        ae, ce, *msg = meta.split("\n")
        s.identity(ae, f"commit {rev[:7]} author")
        s.identity(ce, f"commit {rev[:7]} committer")
        s.text("\n".join(msg), f"commit {rev[:7]} message")
        scan_diff(s, git("show", "--format=", "--no-color", "-U0", rev), f"commit {rev[:7]}")
        for name in git("show", "--format=", "--name-only", "--diff-filter=AM", rev).split():
            if name.lower().endswith(PHOTO_EXT):
                s.blob(name, git("show", f"{rev}:{name}", binary=True))


def scan_worktree(s: Scan) -> None:
    """Everything a `git commit` (incl. `git add . && git commit -a`) could pick up."""
    scan_diff(s, git("diff", "HEAD", "--no-color", "-U0"), "change")
    for name in git("ls-files", "--others", "--exclude-standard", "-z").split("\0"):
        if name and os.path.isfile(name):
            with open(name, "rb") as f:
                s.blob(name, f.read(2_000_000))


# --- modes -------------------------------------------------------------------

def report(s: Scan, header: str) -> int:
    if not s.findings:
        return 0
    lines = sorted(set(s.findings))
    print(header, file=sys.stderr)
    for f in lines[:50]:
        print(f"  - {f}", file=sys.stderr)
    if len(lines) > 50:
        print(f"  ... and {len(lines) - 50} more", file=sys.stderr)
    print(
        "This repository is public. Remove the data (and rewrite unpushed commits) "
        "instead of bypassing this check. Personal outputs belong outside the repo.",
        file=sys.stderr,
    )
    return 1


def mode_hook() -> int:
    try:
        cmd = json.load(sys.stdin).get("tool_input", {}).get("command", "") or ""
    except Exception:
        return 0
    s = Scan()
    git_commit = re.search(r"\bgit\b[^|;&]*\bcommit\b", cmd)
    git_push = re.search(r"\bgit\b[^|;&]*\bpush\b", cmd)
    publishes = re.search(r"\b(gh|curl)\b", cmd)
    if not (git_commit or git_push or publishes):
        return 0
    if re.search(r"--no-verify|PRIVACY_DENYLIST\s*=|core\.hooksPath", cmd):
        s.add("attempt to bypass the privacy guard", "command")
    # API paths and remote URLs name the account itself; that is not content.
    content = re.sub(r"(repos/|github\.com[/:])[\w.-]+(/[\w.-]+)?", r"\1<repo>", cmd)
    s.text(content, "command text (commit message / PR title / body)")
    if git_commit:
        scan_worktree(s)
    if git_push:
        revs = git("rev-list", "HEAD", "--not", "--remotes").split()
        scan_commits(s, revs)
    if not s.terms:
        print("privacy-guard: PRIVACY_DENYLIST is not set; only generic checks ran.", file=sys.stderr)
    return 2 if report(s, "privacy-guard BLOCKED this command:") else 0


def mode_ci() -> int:
    s = Scan()
    if not s.terms and os.environ.get("PRIVACY_GUARD_REQUIRE_DENYLIST") == "1":
        print("privacy-guard: repository secret PRIVACY_DENYLIST is not set.", file=sys.stderr)
        return 1
    base, head = os.environ.get("BASE", ""), os.environ.get("HEAD", "HEAD") or "HEAD"
    if not base or set(base) == {"0"} or git("cat-file", "-t", base).strip() != "commit":
        revs = [git("rev-parse", head).strip()]
    else:
        revs = git("rev-list", f"{base}..{head}").split()
    scan_commits(s, revs)
    s.text(os.environ.get("PR_TITLE", ""), "PR title")
    s.text(os.environ.get("PR_BODY", ""), "PR body")
    return report(s, "privacy-guard found identifying data:")


def mode_staged() -> int:
    s = Scan()
    scan_diff(s, git("diff", "--cached", "--no-color", "-U0"), "staged")
    return report(s, "privacy-guard found identifying data in staged changes:")


def mode_all() -> int:
    s = Scan()
    for name in git("ls-files", "-z").split("\0"):
        if name and os.path.isfile(name):
            with open(name, "rb") as f:
                s.blob(name, f.read(2_000_000))
    scan_commits(s, git("rev-list", "--all").split())
    return report(s, "privacy-guard audit findings:")


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "staged"
    sys.exit({"hook": mode_hook, "ci": mode_ci, "staged": mode_staged, "all": mode_all}[mode]())
