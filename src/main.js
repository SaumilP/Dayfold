import { seal, derive, openVault } from "./vault.js";
import { landscape, animateTab, feedback } from "./motion.js";
import { LockKeyhole } from "lucide";
import "./style.css";
import { invoke, isTauri } from "@tauri-apps/api/core";
import {
  Timer,
  Droplets,
  Star,
  ChartColumn,
  RotateCcw,
  Play,
  Pause,
  createElement,
  Search,
  Settings2,
  Plus,
  ChevronLeft,
  ChevronRight,
  Check,
  CalendarDays,
  Sun,
  Clock3,
  ListChecks,
  Sprout,
  NotebookPen,
  Wallet,
  Repeat2,
  Trash2,
  X,
  ArrowUpRight,
  Sunset,
  CalendarCheck,
} from "lucide";
import {
  modes,
  pad,
  daily,
  freshClock,
  resetClock,
  finish,
  remaining,
  date,
  key,
  shift,
  week,
  month,
  kinds,
  currencies,
  moneyKinds,
  repeats,
  create,
  active,
  done,
  toggle,
  validate,
  totals,
  blank,
  sample,
} from "./model.js";
const $ = (q) => document.querySelector(q),
  main = $("main"),
  dialog = $("dialog"),
  native = isTauri(),
  store = "dayfold.v1";
const icon = (i) =>
  createElement(i, { width: 18, height: 18, "stroke-width": 1.8 }).outerHTML;
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;")
    .replaceAll(">", "&gt;");
const today = () => key(new Date());
const fmt = (s, opts) => date(s).toLocaleDateString("en-GB", opts);
const short = (s) => fmt(s, { day: "numeric", month: "short" });
const monthTitle = () => fmt(day, { month: "long", year: "numeric" });
const cash = (n) =>
  new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: db.currency,
  }).format(n / 100);
const tabs = [
  "Today",
  "Tasks",
  "Routines",
  "Calendar",
  "Lists",
  "Money",
  "Notes",
];
const defaults = [
  "Task",
  "Task",
  "Routine",
  "Event",
  "List item",
  "Expense",
  "Note",
];
let day = today(),
  view = 0,
  db,
  raw,
  filter = "Open",
  timer,
  busy = false;
const btn = (action, html, label, cl = "") =>
  `<button type="button" data-action="${esc(action)}" class="${cl}" title="${esc(label)}" aria-label="${esc(label)}">${html}</button>`;
const add = (kind, group = "") =>
  btn("add:" + kind + ":" + group, icon(Plus), "Add " + kind, "tiny");
const select = (name, list, value) =>
  `<select name="${name}">${list.map((k) => `<option ${k === value ? "selected" : ""}>${esc(k)}</option>`).join("")}</select>`;
function toast(t) {
  clearTimeout(timer);
  $("output").textContent = t;
  timer = setTimeout(() => ($("output").textContent = ""), 3500);
}
function modal(title, content, action) {
  dialog.innerHTML = `<form><div class="line"><h2>${esc(title)}</h2>${btn("close", icon(X), "Close")}</div>${content}</form>`;
  $("form").onsubmit = (e) => {
    e.preventDefault();
    action?.(new FormData(e.target));
  };
  if (!dialog.open) dialog.showModal();
  dialog.querySelector("input:not([type=hidden]),textarea")?.focus();
}
async function commit(next) {
  if (busy) return;
  busy = true;
  try {
    const previous = db;
    await persist(await seal(validate(next), session));
    db = next;
    dialog.close();
    render();
    feedback(previous, next);
  } catch (e) {
    reportError("Could not save. " + e);
  } finally {
    busy = false;
    if (pendingLock) lock();
  }
}
const byKind = (k) => db.items.filter((x) => x.kind === k);
const onDay = (k, s = day) =>
  byKind(k)
    .filter((x) => active(x, s))
    .sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
const empty = (t) => `<p class="empty">${t}</p>`;
function row(x, dated = false) {
  let checked = done(x, day),
    financial = moneyKinds.includes(x.kind);
  let info = [dated ? short(x.day) : "", x.time].filter(Boolean).join(" · ");
  let tag =
    x.group && x.kind !== "List item"
      ? `<small class="tag">${esc(x.group)}</small>`
      : "";
  let mark = ["Task", "Routine", "Bill", "List item"].includes(x.kind)
    ? btn(
        "check:" + x.id,
        checked ? icon(Check) : "",
        (checked ? "Undo " : "Complete ") + x.title,
        "tick " + (checked ? "yes" : ""),
      )
    : "";
  const star =
    x.kind === "Task" && view !== 3
      ? btn(
          "pin:" + x.id,
          icon(Star),
          (x.priority ? "Unpin " : "Pin ") + x.title,
          x.priority ? "pin starred" : "pin",
        )
      : "";
  return `<div class="row">${mark}<button data-action="edit:${x.id}" class="entry"><span class="${checked ? "strike" : ""}">${esc(x.title)}</span>${tag}<small>${info}</small>${financial ? "<b>" + cash(x.amount) + "</b>" : ""}</button>${star}</div>`;
}
const rows = (arr, dated = false) =>
  arr.map((x) => row(x, dated)).join("") || empty("Nothing here yet.");
function card(t, i, action, body, cl = "") {
  return `<section class="${cl}"><div class="line"><h2><i>${icon(i)}</i>${esc(t)}</h2>${action}</div>${body}</section>`;
}
function dots() {
  const days = week(day);
  return (
    `<div class="habit labels"><span>This week</span>${days.map((d) => "<small>" + fmt(d, { weekday: "narrow" }) + "</small>").join("")}</div>` +
    (byKind("Habit")
      .map(
        (x) =>
          `<div class="habit"><button data-action="edit:${x.id}">${esc(x.title)}</button>${days.map((d) => (active(x, d) ? btn("check:" + x.id + ":" + d, done(x, d) ? icon(Check) : "", x.title + " " + short(d), "dot " + (done(x, d) ? "yes" : "")) : "<small>–</small>")).join("")}</div>`,
      )
      .join("") || empty("Add a habit to track it here."))
  );
}
function hero() {
  let items = ["Task", "Routine", "Habit"].flatMap((k) => onDay(k)),
    count = items.filter((x) => done(x, day)).length;
  return `<article><div class="scene">${landscape(0)}<div class="line"><strong>${day === today() ? "TODAY" : "DAY PLAN"} &nbsp; / &nbsp; ${fmt(day, { day: "numeric", month: "long", year: "numeric" })}</strong></div><h1>${fmt(day, { weekday: "long" })}</h1><div class="progress"><meter min="0" max="${items.length || 1}" value="${count}"></meter>${count} of ${items.length} complete</div></div>
 <div class="week">${btn("prev", icon(ChevronLeft), "Previous week")}${week(day)
   .map((d) => {
     const tasks = onDay("Task", d),
       p = tasks.length
         ? tasks.filter((x) => x.checked).length / tasks.length
         : 0;
     return btn(
       "day:" + d,
       `<small>${fmt(d, { weekday: "short" })}</small><b>${date(d).getDate()}</b><em style="--p:${p * 360}deg"></em>`,
       d,
       "weekday " + (d === day ? "selected" : d === today() ? "now" : ""),
     );
   })
   .join("")}${btn("next", icon(ChevronRight), "Next week")}</div></article>`;
}
function routines(all = false) {
  const list = all
    ? byKind("Routine").sort((a, b) => a.time.localeCompare(b.time))
    : onDay("Routine");
  return card(
    "Routines",
    Repeat2,
    add("Routine"),
    ["Morning", "Afternoon", "Evening"]
      .map((t, i) => {
        const group = list.filter(
          (x) => (x.time < "12" ? 0 : x.time < "17" ? 1 : 2) === i,
        );
        return group.length
          ? `<h3>${icon(i === 0 ? Sun : i === 1 ? Clock3 : Sunset)}${t}</h3>` +
              group
                .map((x) =>
                  active(x, day)
                    ? row(x)
                    : btn(
                        "edit:" + x.id,
                        esc(x.title) + " · Off today",
                        x.title,
                        "off",
                      ),
                )
                .join("")
          : "";
      })
      .join("") || empty("No routines scheduled."),
    "peach",
  );
}
const habits = () => card("Habits", Sprout, add("Habit"), dots(), "purple");
const clock = () => db.clock || freshClock();
const water = (d) => (db.days?.[d]?.water || []).reduce((a, b) => a + b, 0);
const readTime = (t) => {
  const seconds = Math.ceil(remaining(t) / 1000);
  return pad(Math.floor(seconds / 60)) + ":" + pad(seconds % 60);
};
function toolsPanel() {
  const t = clock(),
    log = db.days?.[today()],
    amount = water(day),
    goal = db.goal || 2000;
  const focus = card(
    "Pomodoro",
    Timer,
    btn("duration", icon(Settings2), "Timer settings", "tiny"),
    `<div class="line"><b class="digits" data-clock role="timer">${readTime(t)}</b><div class="phase">${modes[t.mode]}<br><small>${t.cycle} / 4 focus blocks</small></div></div>
 <div class="actions">${timerButton(t)}${btn("reset", icon(RotateCcw), "Reset timer", "outline")}${t.mode ? btn("skip", "Skip", "Skip break") : ""}</div>
 <small>Today · ${log?.sessions || 0} completed · ${log?.minutes || 0} min</small>`,
    "pom",
  );
  const drinks = card(
    "Water",
    Droplets,
    btn("drink", icon(Settings2), "Water settings", "tiny"),
    `<div class="line"><b class="digits">${amount} <small>/ ${goal} ml</small></b>${amount >= goal ? icon(Check) : ""}</div>
 <meter aria-label="Water progress" max="${goal}" value="${Math.min(amount, goal)}"></meter>
 <div class="actions">${[250, 500].map((n) => btn("water:" + n, "+" + n + " ml", "Add " + n + " ml", "outline")).join("")}${btn("drink", "Custom", "Custom amount")}</div>
 <div class="line"><small>${short(day)} · ${db.days?.[day]?.water.length || 0} drinks</small>${amount ? btn("undoWater", "Undo last", "Undo last drink") : ""}</div>`,
    "blue drinks",
  );
  const dates = week(day),
    stats = dates.map((d) => db.days?.[d]?.minutes || 0);
  const tasks = byKind("Task").filter((x) => dates.includes(x.day));
  const review = card(
    "Weekly review",
    ChartColumn,
    btn("review", icon(ArrowUpRight), "Open weekly review", "tiny"),
    `<div class="line"><b>${stats.reduce((a, b) => a + b, 0)} min focused</b><small>${tasks.filter((x) => x.checked).length}/${tasks.length} tasks</small></div>
 <div class="bars">${dates.map((d, i) => btn("day:" + d, `<span style="height:${Math.max(4, (stats[i] * 49) / Math.max(1, ...stats))}px"></span><small>${fmt(d, { weekday: "narrow" })}</small>`, short(d) + " · " + stats[i] + " min", d === day ? "chosen" : "")).join("")}</div>
 <small>${short(dates[0])} – ${short(dates[6])}</small>`,
    "purple",
  );
  return '<div class="grid tools">' + focus + drinks + review + "</div>";
}
function timerButton(t) {
  const label = t.end
    ? "Pause"
    : t.left < t.minutes[t.mode] * 60000
      ? "Resume"
      : t.mode
        ? "Start break"
        : "Start focus";
  return btn("run", icon(t.end ? Pause : Play) + label, label, "primary");
}
function miniTimer() {
  const t = clock();
  return view && (t.end || t.left < t.minutes[t.mode] * 60000 || t.mode)
    ? `<div class="mini">${btn("view:0", modes[t.mode] + " <b data-clock>" + readTime(t) + "</b>", "Open Pomodoro")}${timerButton(t)}</div>`
    : "";
}
function review() {
  const dates = week(day);
  modal(
    "Weekly review",
    `<small>${short(dates[0])} – ${short(dates[6])} · Completed tasks by planned date</small><table><thead><tr><th>Day</th><th>Tasks</th><th>Focus</th><th>Water</th></tr></thead><tbody>${dates
      .map((d) => {
        const list = onDay("Task", d);
        return `<tr><td>${fmt(d, { weekday: "short" })}</td><td>${list.filter((x) => x.checked).length}/${list.length}</td><td>${db.days?.[d]?.minutes || 0} min</td><td>${water(d)} ml</td></tr>`;
      })
      .join("")}</tbody></table>`,
  );
}
let audio;
function enableAudio() {
  try {
    audio ??= new AudioContext();
    audio.resume().catch(() => {});
  } catch {}
}
function ring() {
  if (!audio) return;
  for (const [i, hz] of [660, 880].entries()) {
    const o = audio.createOscillator(),
      g = audio.createGain(),
      at = audio.currentTime + i * 0.18;
    o.frequency.value = hz;
    g.gain.setValueAtTime(0.07, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.45);
    o.connect(g).connect(audio.destination);
    o.start(at);
    o.stop(at + 0.5);
  }
}
let notified = 0,
  lastDate = today();
async function tick() {
  if (!db || busy) return;
  if (lastDate !== today() && !document.querySelector("dialog[open]")) {
    if (day === lastDate) day = today();
    lastDate = today();
    render();
  }
  const t = clock(),
    text = readTime(t);
  document.querySelectorAll("[data-clock]").forEach((el) => {
    if (el.textContent !== text) el.textContent = text;
  });
  document.title = t.end
    ? text + " · " + modes[t.mode] + " · Dayfold"
    : "Dayfold • Personal planner";
  if (!t.end || remaining(t) > 0) return;
  if (notified !== t.end) {
    notified = t.end;
    if (t.sound) ring();
  }
  // Do not discard an open edit or race a snapshot being restored.
  if (document.querySelector("dialog[open]")) return;
  const next = JSON.parse(JSON.stringify(db));
  if (finish(next)) {
    await commit(next);
    if (db === next)
      toast(modes[t.mode] + " complete · " + modes[next.clock.mode] + " ready");
  }
}
setInterval(tick, 1000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) tick();
});

function dashboard() {
  const tasks = onDay("Task").sort(
      (a, b) => Number(!!b.priority) - Number(!!a.priority),
    ),
    later = byKind("Task").filter((x) => !x.checked && x.day < today());
  return (
    hero() +
    toolsPanel() +
    `<div class="grid"><div>` +
    card(
      "Tasks",
      ListChecks,
      add("Task"),
      rows(tasks) +
        btn("add:Task", icon(Plus) + " Add task", "New task", "inline") +
        (later.length
          ? btn(
              "overdue",
              later.length + " overdue · Review",
              "Review overdue",
              "inline",
            )
          : ""),
    ) +
    card("Schedule", CalendarDays, add("Event"), rows(onDay("Event")), "blue") +
    "</div><div>" +
    routines() +
    card(
      "Lists",
      NotebookPen,
      add("List item"),
      groups()
        .map(([t, a]) =>
          btn(
            "view:4",
            esc(t) +
              "<small>" +
              a.filter((x) => x.checked).length +
              " / " +
              a.length +
              "</small>",
            t,
            "listlink",
          ),
        )
        .join("") || empty("Create your first list."),
      "gold",
    ) +
    "</div><div>" +
    habits() +
    card(
      "Money",
      Wallet,
      btn("view:5", icon(ArrowUpRight), "Open money", "tiny"),
      `<p>${monthTitle()} · After bills</p><h2 class="amount">${cash(balance().available)}</h2>` +
        rows(monthly().filter((x) => x.kind === "Bill" && !x.checked)),
      "mint",
    ) +
    "</div></div>"
  );
}
function groups() {
  let map = new Map();
  for (const x of byKind("List item")) {
    let k = x.group || "General";
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(x);
  }
  return [...map];
}
function tasks() {
  const list = byKind("Task")
    .filter(
      (x) =>
        filter === "All" ||
        (filter === "Done"
          ? x.checked
          : !x.checked && (filter !== "Overdue" || x.day < today())),
    )
    .sort((a, b) => a.day.localeCompare(b.day));
  return card(
    "Tasks",
    ListChecks,
    add("Task"),
    '<div class="filters">' +
      ["Open", "Overdue", "Done", "All"]
        .map((f) => btn("filter:" + f, f, f, filter === f ? "selected" : ""))
        .join("") +
      "</div>" +
      rows(list, true),
  );
}
function calendar() {
  const start = week(month(day, 0))[0];
  const schedule = new Map();
  for (const x of db.items) {
    if (!["Event", "Task", "Bill"].includes(x.kind)) continue;
    if (!schedule.has(x.day)) schedule.set(x.day, []);
    schedule.get(x.day).push(x);
  }
  for (const entries of schedule.values())
    entries.sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
  const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    .map((t) => "<small>" + t + "</small>")
    .join("");
  const cells = Array.from({ length: 42 }, (_, i) => {
    const d = shift(start, i),
      list = schedule.get(d) || [];
    const count = list.length;
    const chips = list
      .slice(0, 2)
      .map(
        (x) =>
          `<span class="chip ${x.kind} ${x.checked ? "strike" : ""}">${esc(x.title)}</span>`,
      )
      .join("");
    const more =
      count > 2 ? `<span class="more">+${count - 2} more</span>` : "";
    const badge = count ? `<span class="count">${count}</span>` : "";
    const label =
      fmt(d, { dateStyle: "full" }) +
      ", " +
      count +
      (count === 1 ? " item" : " items");
    return `<button type="button" aria-pressed="${day === d}" aria-label="${label}" data-action="calendar:${d}" class="${d === day ? "selected" : d.slice(0, 7) !== day.slice(0, 7) ? "muted" : ""}"><span class="number">${date(d).getDate()}</span>${badge}${chips}${more}</button>`;
  }).join("");
  const list = schedule.get(day) || [];
  const agenda =
    list
      .map(
        (x) =>
          `<div class="slot"><span class="kind ${x.kind}">${x.kind}</span>${row(x)}</div>`,
      )
      .join("") || empty("No events, tasks or bills on this day.");
  return `<div class="plan"><section class="calendar"><div class="month">${weekdays}${cells}</div></section>${card(fmt(day, { weekday: "short", day: "numeric", month: "short" }), CalendarCheck, add("Event"), `<p aria-live="polite">${list.length} ${list.length === 1 ? "item" : "items"}</p>${agenda}`, "agenda")}</div>`;
}
const monthly = () =>
  db.items
    .filter(
      (x) =>
        moneyKinds.includes(x.kind) && x.day.slice(0, 7) === day.slice(0, 7),
    )
    .sort((a, b) => a.day.localeCompare(b.day));
const balance = () => totals(monthly());
function money() {
  const b = balance(),
    a = monthly();
  return (
    '<section class="summary">' +
    [
      ["After bills", b.available],
      ["Income", b.income],
      ["Spent", b.spent],
      ["Unpaid", b.due],
    ]
      .map(([t, n]) => "<div>" + t + "<h2>" + cash(n) + "</h2></div>")
      .join("") +
    '</section><div class="grid">' +
    card(
      "Bills",
      CalendarCheck,
      add("Bill"),
      rows(
        a.filter((x) => x.kind === "Bill"),
        true,
      ),
      "gold",
    ) +
    card(
      "Spending",
      Wallet,
      add("Expense"),
      rows(
        a.filter((x) => x.kind === "Expense"),
        true,
      ),
      "peach",
    ) +
    "<div>" +
    card(
      "Income",
      Wallet,
      add("Income"),
      rows(
        a.filter((x) => x.kind === "Income"),
        true,
      ),
    ) +
    card(
      "By category",
      ListChecks,
      "",
      [...b.categories]
        .sort((a, b) => b[1] - a[1])
        .map(
          ([k, n]) =>
            `<p class="line">${esc(k)} <b>${cash(n)}</b></p><meter max="${b.spent}" value="${n}"></meter>`,
        )
        .join("") || empty("No spending recorded."),
      "purple",
    ) +
    "</div></div>"
  );
}
function page() {
  const heading = `<div class="title panorama">${landscape(view)}<h1>${tabs[view]}</h1>${[2, 3, 5].includes(view) ? '<div class="line">' + btn("prev", icon(ChevronLeft), "Previous") + (view === 2 ? short(day) : monthTitle()) + btn("next", icon(ChevronRight), "Next") + "</div>" : ""}</div>`;
  switch (view) {
    case 0:
      return dashboard();
    case 1:
      return heading + tasks();
    case 2:
      return (
        heading + '<div class="pair">' + routines(true) + habits() + "</div>"
      );
    case 3:
      return heading + calendar();
    case 4:
      return (
        heading +
        '<div class="grid">' +
        (groups()
          .map(([g, a]) => card(g, ListChecks, add("List item", g), rows(a)))
          .join("") ||
          card(
            "New list",
            ListChecks,
            add("List item"),
            empty("Name a list as you add the first item."),
          )) +
        "</div>"
      );
    case 5:
      return heading + money();
    case 6:
      return (
        heading +
        '<div class="grid">' +
        (byKind("Note")
          .map((x) =>
            card(
              x.title,
              NotebookPen,
              btn("edit:" + x.id, icon(ArrowUpRight), "Edit note"),
              '<p class="note">' +
                esc(x.body) +
                "</p><small>" +
                short(x.day) +
                "</small>",
              "gold",
            ),
          )
          .join("") ||
          card(
            "New note",
            NotebookPen,
            add("Note"),
            empty("Capture an idea."),
          )) +
        "</div>"
      );
  }
}
let previousView = -1;
function render() {
  const origin = $("nav .current")?.getBoundingClientRect();
  document.body.classList.toggle("quiet", db.motion === "Reduced");
  document.body.dataset.tab = view;

  $("header").innerHTML =
    `<div class="bar">${btn("view:0", '<img src="' + new URL("../mark.svg", import.meta.url).href + '" alt="">Dayfold', "Go to today", "brand")}<nav>${tabs.map((t, i) => btn("view:" + i, (view === i ? '<i aria-hidden="true"></i>' : "") + t, t, view === i ? "current" : "")).join("")}</nav><div class="line">${btn("lock", icon(LockKeyhole), "Lock planner")}${btn("search", icon(Search), "Search")}${btn("settings", icon(Settings2), "Settings")}${btn("new", icon(Plus) + " New", "New", "primary")}</div></div>`;
  main.innerHTML =
    (db.demo
      ? "<aside>Sample planner · Changes are saved locally " +
        btn("empty", "Start empty", "Start empty") +
        "</aside>"
      : "") +
    miniTimer() +
    page() +
    `<footer>${native ? "Desktop" : "Browser"} · Saved locally ${btn("settings", "Backups & settings", "Backups & settings")}</footer>`;
  $("nav .current").setAttribute("aria-current", "page");
  if (previousView !== view) animateTab(view, origin);
  previousView = view;
}
const input = (label, name, value = "", type = "text", attrs = "") =>
  `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`;
function editor(x, existing = false) {
  const k = x.kind,
    repeat = repeats.includes(k),
    financial = moneyKinds.includes(k);
  let fields = input(
    "Title",
    "title",
    x.title,
    "text",
    'required maxlength="120"',
  );
  if (k !== "List item")
    fields += input(
      repeat ? "Start date" : k === "Bill" ? "Due date" : "Date",
      "day",
      x.day,
      "date",
      'required min="1000-01-01" max="9999-12-31"',
    );
  if (["Task", "Routine", "Event"].includes(k))
    fields += input(
      "Time",
      "time",
      x.time,
      "time",
      k === "Task" ? "" : "required",
    );
  if (repeat)
    fields +=
      "<fieldset><legend>Repeat on</legend>" +
      [1, 2, 3, 4, 5, 6, 0]
        .map(
          (n) =>
            `<label><input type="checkbox" name="days" value="${n}" ${x.days.includes(n) ? "checked" : ""}>${"SMTWTFS"[n]}</label>`,
        )
        .join("") +
      "</fieldset>";
  if (financial)
    fields += input(
      "Amount (" + db.currency + ")",
      "amount",
      x.amount ? x.amount / 100 : "",
      "number",
      'required step="0.01" min="0.01" max="999999999.99"',
    );
  if (financial || k === "List item" || k === "Task")
    fields +=
      input(
        k === "List item" ? "List name" : "Category",
        "group",
        x.group,
        "text",
        'maxlength="50" list="groups"',
      ) +
      '<datalist id="groups">' +
      [...new Set(byKind(k).map((i) => i.group))]
        .map((g) => "<option>" + esc(g) + "</option>")
        .join("") +
      "</datalist>";
  fields +=
    '<label>Notes<textarea name="body" maxlength="10000" rows="' +
    (k === "Note" ? 8 : 2) +
    '">' +
    esc(x.body) +
    "</textarea></label>";
  modal(
    existing ? "Edit " + k.toLowerCase() : "New " + k.toLowerCase(),
    (existing ? "" : "<label>Type" + select("kind", kinds, k) + "</label>") +
      fields +
      '<div class="line">' +
      (existing
        ? btn("delete:" + x.id, icon(Trash2) + " Delete", "Delete", "danger")
        : "<span></span>") +
      '<button class="primary">Save</button></div>',
    (f) => {
      const item = { ...x, ...Object.fromEntries(f) };
      item.title = item.title.trim();
      item.group = item.group.trim();
      if (financial) item.amount = Math.round(Number(item.amount) * 100);
      if (repeat) item.days = f.getAll("days").map(Number);
      if (!item.days.length) return reportError("Choose at least one day.");
      if (!item.title) return reportError("Enter a title.");
      const next = JSON.parse(JSON.stringify(db));
      if (existing)
        next.items[next.items.findIndex((a) => a.id === x.id)] = item;
      else next.items.push(item);
      commit(next);
    },
  );
  if (!existing)
    $("[name=kind]").onchange = (e) => {
      const f = new FormData($("form"));
      editor(
        create(e.target.value, f.get("title"), f.get("day") || day, {
          body: f.get("body"),
          time: f.get("time") || "",
          group: f.get("group") || "",
        }),
      );
    };
}
function reportError(message) {
  const warning = document.createElement("dialog");
  warning.innerHTML =
    "<p>" +
    esc(message) +
    '</p><form method="dialog"><button class="primary">OK</button></form>';
  warning.onclose = () => warning.remove();
  document.body.append(warning);
  warning.showModal();
}
function ask(text) {
  return new Promise((resolve) => {
    const prompt = document.createElement("dialog");
    prompt.innerHTML =
      "<h2>Confirm change</h2><p>" +
      esc(text) +
      '</p><form method="dialog" class="line"><button value="cancel" autofocus>Cancel</button><button value="ok" class="primary">Confirm</button></form>';
    prompt.onclose = () => {
      resolve(prompt.returnValue === "ok");
      prompt.remove();
    };
    document.body.append(prompt);
    prompt.showModal();
  });
}
function settings() {
  modal(
    "Settings",
    "<label>Motion" +
      select("motion", ["System", "Reduced"], db.motion || "System") +
      "</label>" +
      "<label>Currency" +
      select("currency", currencies, db.currency) +
      '</label><small>Changes the symbol on all entries without converting amounts.</small><button class="primary">Save settings</button><hr><h2>Local data</h2><p>Encrypted backups use your password at export time. Keep it safe.</p>' +
      btn("changePass", "Change password", "Change password", "outline") +
      btn("export", "Export JSON", "Export JSON", "outline") +
      '<label>Restore from JSON<input type="file" accept=".json,application/json"></label>' +
      btn("empty", "Start empty", "Start empty", "danger") +
      btn("demo", "Load sample planner", "Load sample planner", "outline"),
    (f) =>
      commit({ ...db, currency: f.get("currency"), motion: f.get("motion") }),
  );
  $("input[type=file]").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 5400000) throw Error("File too large.");
      const fileData = JSON.parse(await file.text());
      async function restore(value) {
        const next = validate(value);
        if (
          await ask(
            "Replace everything with " +
              next.items.length +
              " entries from this backup?",
          )
        )
          await commit(next);
      }
      if (fileData?.vault === 1) {
        if (fileData.salt === session.salt)
          await restore(await openVault(fileData, session));
        else
          modal(
            "Unlock backup",
            passInput("Backup password", "pass") +
              '<button class="primary">Read backup</button>',
            async (f) => {
              try {
                await restore(
                  await openVault(
                    fileData,
                    await derive(f.get("pass"), fileData.salt),
                  ),
                );
              } catch {
                reportError(
                  "Unable to open this backup. Check the password and file.",
                );
              }
            },
          );
      } else await restore(fileData);
    } catch (err) {
      reportError("Could not restore. " + err);
    }
    e.target.value = "";
  };
}
async function exportData() {
  try {
    let data = await seal(db, session);
    if (native) {
      if (!(await invoke("backup", { data }))) return;
    } else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([data], { type: "application/json" }),
      );
      a.download = "Dayfold-" + today() + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }
    dialog.close();
    toast("Backup exported");
  } catch (e) {
    reportError("Export failed. " + e);
  }
}
function search() {
  modal(
    "Search",
    input("Across all entries", "query") + '<div id="results"></div>',
  );
  const q = $("[name=query]");
  q.oninput = () => {
    $("#results").innerHTML =
      db.items
        .filter((x) =>
          [x.kind, x.title, x.group, x.body, x.day]
            .join(" ")
            .toLowerCase()
            .includes(q.value.toLowerCase()),
        )
        .map((x) =>
          btn(
            "edit:" + x.id,
            esc(x.title) +
              "<small>" +
              x.kind +
              " · " +
              short(x.day) +
              "</small>",
            x.title,
            "listlink",
          ),
        )
        .join("") || empty("No matches.");
  };
  q.oninput();
}
document.addEventListener("click", async (e) => {
  const action = e.target.closest("[data-action]")?.dataset.action;
  if (!action || !db || busy) return;
  const [a, id, ...rest] = action.split(":"),
    next = JSON.parse(JSON.stringify(db)),
    x = next.items.find((t) => t.id === id);
  switch (a) {
    case "lock":
      return lock();
    case "changePass":
      return changePassword();
    case "pin":
      if (
        !x.priority &&
        next.items.filter(
          (i) => i.kind === "Task" && i.day === x.day && i.priority,
        ).length >= 3
      )
        return toast("Three priorities already pinned. Unpin one first.");
      x.priority = !x.priority;
      return commit(next);
    case "review":
      return review();
    case "water":
      daily(next, day).water.push(Number(id));
      return commit(next);
    case "undoWater":
      daily(next, day).water.pop();
      return commit(next);
    case "drink":
      return modal(
        "Water · " + short(day),
        input(
          "Daily goal (ml)",
          "goal",
          db.goal || 2000,
          "number",
          'required min="1" max="99999"',
        ) +
          input(
            "Add a drink (ml), optional",
            "drink",
            "",
            "number",
            'min="1" max="9999"',
          ) +
          '<button class="primary">Save water</button>',
        (f) => {
          next.goal = Number(f.get("goal"));
          if (f.get("drink"))
            daily(next, day).water.push(Number(f.get("drink")));
          commit(next);
        },
      );
    case "duration": {
      const t = (next.clock ??= freshClock());
      return modal(
        "Pomodoro settings",
        modes
          .map((m, i) =>
            input(
              m + " (minutes)",
              "n" + i,
              t.minutes[i],
              "number",
              'required min="1" max="120"',
            ),
          )
          .join("") +
          '<label class="sound"><input type="checkbox" name="sound" ' +
          (t.sound ? "checked" : "") +
          '>Play a chime when a block ends</label><small>Changing the current duration resets this block. A long break follows every fourth focus block.</small><button class="primary">Save timer</button>',
        (f) => {
          const old = t.minutes[t.mode];
          t.minutes = modes.map((_, i) => Number(f.get("n" + i)));
          if (t.minutes[t.mode] !== old) resetClock(t);
          t.sound = f.has("sound");
          if (t.sound) enableAudio();
          commit(next);
        },
      );
    }
    case "run":
    case "skip":
    case "reset": {
      const t = (next.clock ??= freshClock());
      if (finish(next)) return commit(next);
      if (a === "skip") resetClock(t, 0);
      else if (a === "reset") resetClock(t);
      else if (t.end) {
        t.left = Math.max(1, remaining(t));
        t.end = 0;
      } else {
        if (t.sound) enableAudio();
        t.end = Date.now() + t.left;
      }
      return commit(next);
    }

    case "close":
      return dialog.close();
    case "view":
      view = Number(id);
      if (!view) day = today();
      window.scrollTo(0, 0);
      break;
    case "day":
    case "calendar":
      day = id;
      break;
    case "prev":
    case "next": {
      let n = a === "prev" ? -1 : 1;
      day =
        view === 0
          ? shift(day, 7 * n)
          : view === 2
            ? shift(day, n)
            : month(day, n);
      break;
    }
    case "filter":
      filter = id;
      break;
    case "overdue":
      filter = "Overdue";
      view = 1;
      break;
    case "check":
      toggle(x, rest[0] || day);
      return commit(next);
    case "edit":
      return editor(x, true);
    case "add":
    case "new":
      return editor(
        create(id || defaults[view], "", day, { group: rest.join(":") }),
      );
    case "delete":
      if (await ask("Delete this entry and any completion history?")) {
        next.items = next.items.filter((i) => i.id !== id);
        return commit(next);
      }
      return;
    case "settings":
      return settings();
    case "search":
      return search();
    case "export":
      return exportData();
    case "empty":
    case "demo":
      if (
        await ask(
          "Replace ALL current entries? Export a backup first if you want to keep them.",
        )
      ) {
        day = today();
        view = 0;
        return commit(
          a === "empty" ? { ...blank(), currency: db.currency } : demo(),
        );
      }
      return;
  }
  render();
  if (a === "calendar") {
    $(".month .selected").focus({ preventScroll: true });
    if (matchMedia("(max-width:1020px)").matches)
      $(".agenda").scrollIntoView({ block: "start" });
  }
});
function demo() {
  return { ...sample(today()), demo: true };
}
document.addEventListener("keydown", (e) => {
  if (
    !db ||
    dialog.open ||
    e.altKey ||
    e.target.matches("input, textarea, select")
  )
    return;
  if ((e.ctrlKey || e.metaKey) && e.key === "k") {
    e.preventDefault();
    search();
  } else if (!e.ctrlKey && !e.metaKey && e.key === "n")
    editor(create(defaults[view], "", day));
});
let session,
  lastUse = Date.now(),
  pendingLock = false;
async function readRaw() {
  return native ? invoke("load") : localStorage.getItem(store);
}
async function persist(data) {
  if (native) await invoke("save", { data, previous: raw });
  else {
    if (localStorage.getItem(store) !== raw)
      throw Error("Another window saved changes. Reload before editing.");
    localStorage.setItem(store, data);
  }
  raw = data;
}
function lock() {
  if (busy) {
    pendingLock = true;
    return;
  }
  session = null;
  db = null;
  raw = null;
  document.title = "Dayfold • Locked";
  document.querySelectorAll("dialog").forEach((d) => {
    d.close();
    d.replaceChildren();
  });
  $("output").textContent = "";
  $("header").replaceChildren();
  main.replaceChildren();
  location.reload();
}
const idle = 15 * 60 * 1000;
function activity() {
  if (!db) return;
  if (Date.now() - lastUse >= idle) lock();
  else lastUse = Date.now();
}
for (const type of ["pointerdown", "keydown", "wheel", "touchstart"])
  document.addEventListener(type, activity, true);
function checkIdle() {
  if (db && Date.now() - lastUse >= idle) lock();
}
setInterval(checkIdle, 5000);
document.addEventListener("visibilitychange", checkIdle, true);
window.addEventListener("pageshow", (e) => {
  if (e.persisted) lock();
});
function passInput(title, name, create = false) {
  return (
    "<label>" +
    title +
    '<input type="password" required name="' +
    name +
    '" autocomplete="' +
    (create ? "new-password" : "current-password") +
    '" maxlength="256" ' +
    (create ? 'minlength="12"' : "") +
    "></label>"
  );
}
const newPair = () =>
  passInput("New password", "pass", true) +
  passInput("Confirm password", "again", true);
function verify(f) {
  const pw = f.get("pass");
  if (pw.trim().length < 12 || pw !== f.get("again"))
    throw Error(
      "Use at least 12 characters and enter the same password twice.",
    );
  return pw;
}
async function rekey(next, pw) {
  const candidate = await derive(pw);
  const data = await seal(validate(next), candidate);
  validate(await openVault(JSON.parse(data), candidate));
  await persist(data);
  session = candidate;
}
function changePassword() {
  modal(
    "Change password",
    passInput("Current password", "current") +
      newPair() +
      '<small>Earlier exports still use their original password.</small><button class="primary">Change password</button>',
    async (f) => {
      if (busy) return;
      busy = true;
      try {
        const pw = verify(f);
        await openVault(
          JSON.parse(raw),
          await derive(f.get("current"), session.salt),
        );
        await rekey(db, pw);
        dialog.close();
        dialog.replaceChildren();
        toast("Password changed");
      } catch (e) {
        reportError(
          e.name === "OperationError"
            ? "Check your current password."
            : e.message,
        );
      } finally {
        busy = false;
        if (pendingLock) lock();
      }
    },
  );
}
async function init() {
  try {
    raw = await readRaw();
    const file = raw === null ? null : JSON.parse(raw);
    const existing = file?.vault === 1;
    if (raw !== null && !existing) validate(file);
    const heading = existing
      ? "Welcome back"
      : file
        ? "Protect your planner"
        : "Your private planner";
    main.innerHTML = `<section class="gate"><div class="cover">${landscape(0)}<div class="brand"><img alt="" src="${new URL("../mark.svg", import.meta.url).href}">Dayfold</div></div><form><h1>${heading}</h1><p>${existing ? "Unlock the planner saved on this device." : (file ? "Your previous planner will be encrypted in place. " : "Create a local password to encrypt this planner. ") + "Keep it in a password manager. There is no password recovery."}</p>${existing ? passInput("Password", "pass") : newPair()}<div role="alert"></div><button class="primary">${existing ? "Unlock" : "Create password"}</button><small>Stored locally · Auto-lock after 15 minutes</small></form></section>`;
    const form = $(".gate form");
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (busy) return;
      busy = true;
      const f = new FormData(form),
        submit = form.querySelector("button");
      submit.disabled = true;
      try {
        if (!crypto.subtle)
          throw Error(
            "Web Crypto is unavailable. Use localhost, HTTPS or an updated desktop webview.",
          );
        let data;
        if (existing) {
          const candidate = await derive(f.get("pass"), file.salt);
          data = validate(await openVault(file, candidate));
          session = candidate;
        } else {
          data = file || demo();
          await rekey(data, verify(f));
        }
        form.reset();
        db = data;
        lastUse = Date.now();
        render();
      } catch (error) {
        form.querySelector("[role=alert]").textContent =
          existing && crypto.subtle
            ? "Unable to unlock. Check the password and file integrity."
            : error.message;
        submit.disabled = false;
      } finally {
        busy = false;
      }
    };
  } catch {
    main.textContent =
      "Unable to read the local planner. Your stored file has been left untouched.";
  }
}
init();
