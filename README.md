# Dayfold

A personal day planner for one person on one device. The Rust and Tauri 2 desktop app embeds the same responsive web interface that runs in a browser. Everything works locally after installation. Fonts, illustrations and icons ship with the app.

## Version 1.3 • Local login and animated tabs

Run node start.mjs in this directory and open http://127.0.0.1:1420 for a local browser preview. To run the Tauri desktop app, see the desktop instructions below. Use the packaged app for personal data and use sample data during development.

### First unlock

1. Create a unique, strong passphrase of at least 12 characters. Save it in a trusted password manager. There is no recovery service. Losing this passphrase can make the data permanently inaccessible.
2. On a new installation, try the sample and use Start empty before adding personal data. If migrating a planner, check your existing entries before making changes.
3. Use the padlock in the header to lock immediately. After 15 minutes without keyboard, pointer-down, touch or wheel activity, the app locks automatically. This closes open editors and discards unsaved text. The deadline of a running timer is stored but a locked app cannot sound its chime. Unlock to reconcile the timer.
4. Settings → Change password rewrites the active vault. Previously exported backups still require the password used when they were made.
5. Use Settings → Export JSON periodically and verify restoration in a separate browser profile. To restore onto a new machine, first create a local password there. Import the backup, provide its original password when prompted, and confirm replacement. Restored entries are encrypted using the destination password.

### Motion

Each tab has its own animated landscape and a short entrance for its content. Settings → Motion → Reduced disables the motion. The System setting respects the device's reduced-motion preference. Illustrations are SVG with CSS and Web Animations. All assets are local. No WebGL, third-party image requests or remote identity provider are needed.

## Features from 1.2

- **Pomodoro** starts with a 25-minute focus block. Start the suggested five-minute break when ready, or skip it. Every fourth completed block offers a 15-minute break. The sliders on the card change durations and the optional chime. Pause preserves the remaining time. Reset restarts the current block without credit. Switching views keeps a small control bar visible during the session.
- **Water** logs a 250 ml, 500 ml or custom drink on the selected dashboard date. Undo last removes the latest entry for that date. Set your own daily goal in the card settings. The initial 2,000 ml is an editable display example. The same goal applies across dates.
- **Priorities** use the star beside a task to pin up to three per day. The dashboard places those tasks first. Select the star again to unpin.
- **Weekly review** shows completed focus minutes for each day. Select a bar to view the date. Open the arrow for daily tasks completed, focus minutes and water totals for Monday through Sunday.

The timer uses local system time. Focus is recorded on the date the block ends, even when viewing a different date. A running timer survives reloads and counts time while the app is closed. Reopening credits at most the current block. The next block always requires a click. An open editor delays the update until dismissed. Sound requires an open app and audio permission. Browser throttling, sleep and reloading may delay or suppress audio. No operating system alarms are scheduled.

## Upgrade from v1

Close older copies first. Keep a private copy of your previous data until migration has been verified. Older exports are plaintext. Protect them separately and retire them after verifying an encrypted backup. The same desktop app identifier and browser origin locate the old data. Setting the password encrypts the existing snapshot in place after validation. Do this separately for desktop and each browser origin you have used. Old versions cannot read the new vault. Migration does not erase old backups, filesystem history, browser remnants or copies in other profiles.

## Try the included build

Extract the entire ZIP. In the dayfold directory, use Node 24 and run

    node start.mjs

Open http://127.0.0.1:1420 in a modern browser. No package installation, account or cloud service is needed for this preview. Keep the terminal running. Press Ctrl+C to stop. Opening dist/index.html directly will fail because the assets use root paths.

The first launch generates sample data relative to your local day. Select **Start empty** before entering real information. This action clears everything after confirmation, including any changes you made to the sample. Settings can reload the sample later. Export a backup before replacing any planner.

## Build the desktop app

Use Node 24 with npm, current stable Rust and a graphical desktop. The Rust lockfile was tested with Rust 1.100.1. Check the [Tauri platform prerequisites](https://v2.tauri.app/start/prerequisites/) for your OS.

**Ubuntu 24.04 desktop** needs WebKitGTK and native build dependencies. These commands install the system packages, including the Wayland and D-Bus development files used by the file dialog.

    sudo apt update
    sudo apt install build-essential curl wget file pkg-config libwebkit2gtk-4.1-dev libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev libwayland-dev libdbus-1-dev

Install Rust through https://rustup.rs if needed. On an existing rustup installation run rustup update stable. The browser preview is the easiest option on a headless server. A Tauri window needs a desktop session.

**macOS** needs Xcode Command Line Tools (xcode-select --install) and Rust. On an older Intel Mac, first verify that the installed Node, Rust and WebKit versions support the required APIs. Monterey was not tested.

**Windows** needs the Visual Studio C++ build tools, Windows SDK, WebView2 and the MSVC Rust toolchain.

Run these commands from the dayfold folder containing package.json and src-tauri. If you are in its parent, run cd dayfold first. The desktop command starts its own Vite process on 1421, so the browser preview on 1420 can stay open.

    npm ci
    npm run tauri info
    npm run tauri dev

For a standalone release binary with embedded assets, stop development and run

    npm run tauri build -- --no-bundle

Find dayfold (dayfold.exe on Windows) under src-tauri/target/release. The packaged app needs the platform webview. No Node server runs at launch. Run npm run tauri build to create platform bundles under src-tauri/target/release/bundle. Build on the target OS. Code signing, notarization and distribution are outside this local test.

## Use the planner

- **Today** shows the selected date. Use the chevrons to move a week, then select a day. Click Today or the logo to return to the real date. The large meter counts tasks, scheduled routines and habits. Small rings count tasks only.
- **Tasks** includes open, overdue, done and all filters across dates. Select the title to change its date, time, category or notes. Select the circle to complete it.
- **Routines** and **habits** have a start date and repeat on selected weekdays. The routines page arrows change the selected day. Use the grid to mark individual habit dates. Editing a repeating entry changes its schedule across the whole series. Deleting it removes its history.
- **Calendar** shows tasks, events and bills. Desktop cells show up to two previews and an overflow count. Select any date for a time-ordered agenda alongside the calendar. On smaller screens the badge is the total, and tapping the date takes you to the agenda below. Select a title to edit it or use New to add an entry.
- **Lists** groups entries by list name. A new name starts a list. Edit the name on an item to move it. Empty lists disappear.
- **Money** groups by entry month. After bills equals income less spending and unpaid bills. A paid bill moves from unpaid into spending in its due month. Enter a bill once. Recording a separate expense for it counts it twice. Changing currency changes the display only. There is no exchange-rate conversion, bank connection or automatic recurring billing.
- **Notes** supports plain text. Use the magnifier or Ctrl/Cmd+K to find any entry by name, notes, category, type or ISO date. Press N to add an entry. Escape dismisses a dialog without saving.

## Backups and privacy

Use the sliders icon → Export JSON. On another installation, choose Restore from JSON and confirm replacement. Restore replaces all entries. It does not merge them. The web and desktop stores are separate. A new hostname, protocol, port or browser profile also has its own store. Clearing browser site data removes that copy. Local password login encrypts each saved snapshot and new JSON export. There is no cloud sync, Google sign-in, analytics or remote recovery. See docs/SECURITY.md for limits and storage locations. Use a private device profile and keep backups out of source control.

Read [Architecture and storage](docs/ARCHITECTURE.md) and [Local verification](docs/TESTING.md) before using live data.

## Develop the web version

    npm ci
    npm run dev

The development server listens only on 127.0.0.1:1420. Run npm run build to refresh dist, then node start.mjs to use the same browser origin. The ZIP includes dist for convenience. Git ignores generated output. After cloning from a new Git repository, rebuild dist first.

For optional static hosting later, build with npm ci && npm run build and publish only dist at the domain root over HTTPS. Keep source files, personal JSON and desktop binaries outside the public folder. A static deployment gives each browser its own local copy. Login stays local to each browser profile. Only deploy over a trusted HTTPS origin you control. Nothing in this project deploys automatically.

To track privately in Git, review .gitignore and git status before committing. The included GitHub workflow only runs tests and a Linux debug build on manual dispatch or a pull request. No remote repository is configured.
