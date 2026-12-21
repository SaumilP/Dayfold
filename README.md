# Dayfold

Dayfold is a local-first planner for desktop and browser. Pick three priorities, start a focus timer, and see what’s coming up without switching between a task manager, calendar and habit tracker.

Your planner stays on your device. You can use it offline without creating a cloud account.

![Dayfold’s Today dashboard with a weekly date strip, focus timer, water intake, tasks, routines and habits][today]

## Try it locally

Open a terminal in the project directory containing `package.json` and `src-tauri/`. You’ll need [Node.js](https://nodejs.org/) with npm.

### Browser

From a source checkout, run

```sh
npm ci
npm run dev
```

Open [Dayfold on localhost](http://127.0.0.1:1420). Press `Ctrl+C` in the terminal to stop the server.

If your download already includes `dist/index.html`, you can skip installation and run `node start.mjs` instead. Both browser commands use the same port, so run one at a time.

### Desktop

Install [Rust](https://rustup.rs/) and the [Tauri prerequisites for your operating system](https://v2.tauri.app/start/prerequisites/). From the project directory, run

```sh
npm ci
npm run tauri dev
```

The desktop command starts its own development server and opens the app. For a standalone executable, run `npm run tauri build -- --no-bundle`. The build output goes into `src-tauri/target/release/`.

## Plan your first day

1. **Create a local password.** Use at least 12 characters and save it in a password manager. There is no password recovery service.
2. **Explore the sample planner.** Try the controls before entering personal data. Choose **Start empty** when you’re ready. This clears every entry, including any edits you made to the sample.
3. **Star up to three tasks.** They move to the top of the selected day’s task list. Use **New** to add an event, bill, note or another task.
4. **Start a focus block.** The Pomodoro timer follows you across tabs. Adjust focus and break lengths with the sliders on the timer card.
5. **Review the week.** Open **Weekly review** to compare completed tasks, focus minutes and water intake by day.

## Explore the planner

### Calendar

Select a date to see its tasks, appointments and bills in time order. A busy day shows two previews and a count of additional entries. On smaller screens, tap the count to open the agenda below the month.

![December calendar with eight entries on the selected Thursday and a separate agenda showing their full titles][calendar]

### Money

Record income, expenses and bills in one currency. **After bills** shows what remains after spending and unpaid bills. Marking a bill paid moves it into spending, so you only need to enter it once. Changing the currency updates the display without converting amounts.

![Money view showing monthly income, spending, unpaid bills and a breakdown by category][money]

*All screenshots use fictional sample data.*

### Routines, lists and notes

- Schedule routines for selected weekdays and track habits across the week.
- Log a drink against the selected date, set a personal water goal or undo the last entry.
- Group items into named checklists for groceries, trips or books to read.
- Search tasks, notes and other entries by title, category, text or date.

Each tab has its own animated landscape. Dayfold follows your device’s motion preference. Choose **Settings → Motion → Reduced** to turn off the animations.

| Shortcut | Action |
| --- | --- |
| `N` | Create an entry in the current view |
| `Ctrl+K` or `⌘K` | Search the planner |
| `Esc` | Close the current dialog |

## Privacy and backups

Dayfold encrypts saved entries and JSON exports locally using the Web Crypto API and AES-GCM. Use the padlock to lock the planner when you step away. After 15 minutes of inactivity, Dayfold locks automatically and discards unsaved edits.

**The desktop app and browser keep separate copies.** The desktop app writes to its application data directory. The browser stores its copy in the current browser profile for the exact address and port you opened. Changing browsers or clearing site data can leave you without access to that copy.

To move your planner or make a backup, choose **Settings → Export JSON**. On the destination, create a local password and choose **Settings → Restore from JSON**. Enter the original export password if prompted. Restoring replaces the destination planner, so back it up first.

Keep the password used for each export. Changing your current password leaves earlier backups protected by their original password. Encryption protects stored data. Anyone with access to an unlocked session can read the planner.

## Development

Dayfold uses Rust and Tauri for the desktop shell, JavaScript and Vite for the shared interface, and SVG, CSS and Web Animations for the illustrated scenes. Fonts and icons ship with the app.

| Area | Where to start |
| --- | --- |
| Views and interaction | `src/main.js`, `src/style.css` |
| Calendar rules, routines, timers and money | `src/model.js` |
| Local encryption | `src/vault.js` |
| Illustrated scenes and transitions | `src/motion.js` |
| Desktop storage and file dialogs | `src-tauri/src/main.rs` |
| Unit and browser tests | `tests/` |

### Run the checks

After installing dependencies, run the following from the project directory. The browser tests use the compiled web app. The Rust tests require the desktop prerequisites.

```sh
npm test
npm run build
npx playwright install chromium
npm run e2e
cargo test --locked --manifest-path src-tauri/Cargo.toml
```

### Contributing

For a bug report, include your operating system, browser or desktop environment, steps to reproduce, and what you expected to happen. Reproduce the issue with sample data before sharing a screenshot. Keep passwords, planner files, backups and personal details out of public issues.

For a pull request, describe the user-facing change and how you tested it. Include a regression test for a bug fix. For interface changes, check desktop and narrow screens, keyboard navigation and reduced motion. Use fictional data in screenshots.

### Credits

Dayfold uses [Lucide](https://lucide.dev/) icons and the [DM Sans](https://fonts.google.com/specimen/DM+Sans) and [Fraunces](https://fonts.google.com/specimen/Fraunces) typefaces. Third-party license notices are in `licenses/`.

[today]: docs/screenshots/today.png
[calendar]: docs/screenshots/calendar.png
[money]: docs/screenshots/money.png
