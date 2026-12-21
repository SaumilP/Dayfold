# Architecture and maintenance

## Runtime boundary

The shared view layer lives in src/main.js. Vite compiles ECMAScript modules, local typefaces and SVG into dist. src/style.css defines the layout and palette. src/motion.js renders the landscapes and coordinates view changes. The logo is mark.svg. After changing the logo, run npm run tauri icon mark.svg to regenerate native icons.

src/model.js owns recurrence, local dates, the backup schema, validation and monthly accounting. Local noon anchors day arithmetic to reduce midnight and daylight-saving edge cases. Weeks start on Monday. Amounts are positive integer hundredths, with the entry type determining the direction. A daily entry has a checked flag. Routines and habits use weekday numbers (Sunday 0) and a log of completed ISO dates. Events, tasks, bills and notes have single dates. Groups are strings, so list names are case-sensitive. There are no background jobs or push reminders.

## Saving

Each edit builds a draft snapshot. The UI validates it, encrypts it in src/vault.js, persists it and only then updates the displayed data. Browser mode uses localStorage key dayfold.v1 and checks the previous value to detect stale tabs before writing. This check is not a cross-tab lock. Use one window at a time.

Desktop mode uses the Tauri invoke bridge. src-tauri/src/main.rs exposes load, save and backup. The first two use a fixed app data path. Export uses the native save picker. Rust checks the envelope and byte limit, writes a temporary file in the destination directory, syncs it and replaces the destination. The full entry validation runs in the shared frontend. There is no shell or general-purpose filesystem plugin.

Default planner locations under the application identifier dev.saumilp.dayfold are

- Linux — $XDG_DATA_HOME/dev.saumilp.dayfold/planner.json, usually ~/.local/share/dev.saumilp.dayfold/planner.json
- macOS — ~/Library/Application Support/dev.saumilp.dayfold/planner.json
- Windows — %APPDATA%/dev.saumilp.dayfold/planner.json

Close the app before manually copying a desktop file. A malformed file blocks startup to prevent overwriting it. Preserve the original, move it aside and restore a known good export. On web, preserve the dayfold.v1 value in browser developer tools before removing a corrupt key. Browser quota can be lower than the app limit.

## Format and limits

Version 1 stores version, currency, items and an optional demo flag. See create and validate for the complete field definitions. Before encryption, snapshots are limited to 4,000,000 UTF-8 bytes and 10,000 entries. This design rewrites the entire snapshot on changes. For larger workloads, benchmark calendar rendering and storage first. Consider indexed date queries and incremental writes before lifting limits.

The desktop identity controls the storage path. Export before changing it. To evolve the schema, preserve a v1 fixture, introduce a pure migration function before validation, test malformed and mixed input, and keep old backups until a restore has been verified. A hosted sync service would require explicit authentication, access controls, conflict handling and an independent privacy review.

## Version 1.2 additions

All extra fields are optional on load. A task may carry a priority flag. Each local date under days stores an array of individual water amounts in ml, a session count and completed focus minutes. The goal is shared across dates. The clock stores three durations in minutes, the current mode, cycle count, sound preference, remaining milliseconds and the absolute end time in epoch milliseconds (zero while idle or paused). Only actions and interval completion write to storage. The one-second display refresh uses the absolute deadline. A backup of a running timer includes its original deadline. Restoring it may immediately credit an elapsed block.
