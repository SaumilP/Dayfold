# Verification guide

From a fresh source checkout use Node 24, current Rust and the platform prerequisites in README.

    npm ci
    npm test
    npm run build
    npx playwright install chromium
    npm run e2e
    cargo test --locked --manifest-path src-tauri/Cargo.toml
    npm run tauri build -- --debug --no-bundle

The browser tests use the production preview on port 4173 with isolated profiles. Set CHROMIUM_PATH to use an existing Chromium executable. The preview on port 4173 has its own data.

## Checks run for this ZIP

- Nine Node tests passed for dates, scheduling, money, validation and authenticated encryption.
- Twenty-six Chromium checks passed across 1280 × 900 and 360 × 800. These exercise navigation, entry types, completion, persistence, search, deletion, export, restoration, invalid input, nine entries on one date, hydration, priorities, timer persistence, migration, lock, password changes, separate vaults, animations and reduced motion.
- The Rust test for preserving the previous file on an invalid write passed.
- The Linux x86-64 Tauri executable with embedded assets compiled and linked against installed shared libraries with temporary pkg-config metadata. The build environment had no usable graphical display. Native window behavior, system file dialogs, installers, macOS and Windows remain unverified.

## Desktop acceptance checklist

1. Launch the desktop build, create a password and create a task with a time. Close, reopen and unlock. Confirm it appears and can be checked off.
2. Add a weekday routine. Move to the following day. Confirm completion stays tied to the original date.
3. Record income of 1000, an expense of 100 and a bill of 200. After bills should show 700 both before and after paying it. Spending should change from 100 to 300.
4. Export using the native picker. Cancel a second export and verify the original file still exists. Import the first export into a disposable browser profile.
5. Resize the window, try keyboard navigation, and launch the compiled release without a network connection.

## Troubleshooting

- If 1420 is busy, stop the browser preview before running npm run dev. Desktop development uses port 1421.
- For missing WebKitGTK packages, verify pkg-config --modversion webkit2gtk-4.1 and the Ubuntu dependencies. A desktop session with an XDG portal is useful for native file selection.
- On a low-memory machine, try CARGO_BUILD_JOBS=2 npm run tauri dev in a POSIX shell.
- If the planner looks empty after switching modes, return to the original browser origin or desktop app and export there.

6. Enable audio, set focus to one minute, start and switch to Calendar. Check the countdown, chime and single completed session. Sound and native window behavior require manual verification.
7. Log two drinks, undo the second, and review the weekly report. Check that a different day has its own water log.
