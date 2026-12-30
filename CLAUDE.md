# Rules for this repository

This repository is **public**. Files, commit messages, branch names, PR titles
and PR bodies can be read, cached and archived by anyone, and cannot be fully
taken back once pushed.

## Never publish
- Real names of the owner, family, colleagues, clients or partners
- Company / organization names, internal project names, domains, email addresses
- Schedules, itineraries, meetings, travel dates, hotels, home or work locations
- Phone numbers, addresses, account IDs, screenshots or photos with metadata
- Calendar / contact / mail / GPS files (`.ics`, `.vcf`, `.eml`, `.gpx`, `.kml` ...)

## How to work
- Personal outputs (itineraries, calendar files, notes about real people) are
  NOT committed. Write them to the session scratchpad and hand them to the user
  directly. If a task needs a repository for personal data, ask the user for a
  private repository first.
- Use placeholders (`example.com`, `com.example.app`, `Alice`) in code and docs.
- Commit only as `noreply` identities.
- PR titles and bodies are public too: describe the change, not the person.
- `scripts/privacy_guard.py` runs as a Claude Code hook before `git commit`,
  `git push`, `gh` and `curl`, and in CI. If it blocks, remove the data. Never
  bypass it (`--no-verify`, overriding `PRIVACY_DENYLIST`, changing hooks).
