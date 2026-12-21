export const kinds = [
  "Task",
  "Event",
  "Routine",
  "Habit",
  "List item",
  "Income",
  "Expense",
  "Bill",
  "Note",
];
export const currencies = [
  "ZAR",
  "USD",
  "GBP",
  "EUR",
  "INR",
  "AUD",
  "CAD",
  "NZD",
  "KES",
  "AED",
];
export const moneyKinds = kinds.slice(5, 8);
export const repeats = kinds.slice(2, 4);
export const pad = (n) => String(n).padStart(2, "0");
export const key = (d) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
export const date = (s) => new Date(s + "T12:00:00");
export function shift(s, n) {
  let d = date(s);
  d.setDate(d.getDate() + n);
  return key(d);
}
export function week(s) {
  let start = shift(s, -((date(s).getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => shift(start, i));
}
export function month(s, n) {
  let d = date(s);
  d.setMonth(d.getMonth() + n, 1);
  return key(d);
}
export const validDay = (s) =>
  typeof s === "string" &&
  /^[1-9]\d{3}-\d\d-\d\d$/.test(s) &&
  key(date(s)) === s;
export const active = (x, s) =>
  repeats.includes(x.kind)
    ? x.day <= s && x.days.includes(date(s).getDay())
    : x.day === s;
export const done = (x, s) =>
  repeats.includes(x.kind) ? x.log.includes(s) : x.checked;
export function toggle(x, s) {
  if (!repeats.includes(x.kind)) x.checked = !x.checked;
  else if (active(x, s))
    x.log = done(x, s) ? x.log.filter((d) => d !== s) : [...x.log, s];
}
export const create = (kind, title, day, extra = {}) => ({
  id: Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join(""),
  kind,
  title,
  day,
  time: "",
  group: "",
  body: "",
  checked: false,
  log: [],
  days: [1, 2, 3, 4, 5, 6, 0],
  amount: 0,
  ...extra,
});
export const blank = () => ({ version: 1, currency: "ZAR", items: [] });
export function validate(db) {
  const ids = new Set();
  if (
    db?.version !== 1 ||
    !currencies.includes(db.currency) ||
    !Array.isArray(db.items) ||
    db.items.length > 10000
  )
    throw Error("Unsupported planner or more than 10,000 entries.");
  for (const x of db.items) {
    if (
      !x ||
      typeof x.id !== "string" ||
      !/^[a-z0-9-]{1,64}$/i.test(x.id) ||
      ids.has(x.id) ||
      !kinds.includes(x.kind) ||
      !validDay(x.day) ||
      typeof x.checked !== "boolean" ||
      !Array.isArray(x.log) ||
      !x.log.every(validDay) ||
      !Array.isArray(x.days) ||
      !x.days.length ||
      !x.days.every((n) => Number.isInteger(n) && n >= 0 && n < 7) ||
      !Number.isSafeInteger(x.amount) ||
      x.amount < 0 ||
      x.amount > 99999999999 ||
      (moneyKinds.includes(x.kind) && !x.amount) ||
      !["title", "body", "group", "time"].every(
        (k) => typeof x[k] === "string",
      ) ||
      !x.title.trim() ||
      x.title.length > 120 ||
      x.group.length > 50 ||
      x.body.length > 10000 ||
      !/^$|^([01]\d|2[0-3]):[0-5]\d$/.test(x.time)
    )
      throw Error("Invalid entry. Check the dates, amounts and text lengths.");
    ids.add(x.id);
  }
  validateExtras(db);
  if (new TextEncoder().encode(JSON.stringify(db)).length > 4000000)
    throw Error("Planner exceeds 4 MB.");
  return db;
}
export function totals(items) {
  const result = { income: 0, spent: 0, due: 0, categories: new Map() };
  for (let x of items) {
    if (x.kind === "Income") result.income += x.amount;
    else if (x.kind === "Bill" && !x.checked) result.due += x.amount;
    else if (["Expense", "Bill"].includes(x.kind)) {
      result.spent += x.amount;
      const c = x.group || "Other";
      result.categories.set(c, (result.categories.get(c) || 0) + x.amount);
    }
  }
  return { ...result, available: result.income - result.spent - result.due };
}
export function sample(day) {
  const db = blank();
  function add(
    k,
    t,
    time = "",
    group = "",
    n = 0,
    amount = 0,
    checked = false,
  ) {
    const x = create(k, t, shift(day, n), { time, group, amount, checked });
    db.items.push(x);
    return x;
  }
  add("Task", "Review the project brief", "09:00", "Work", 0, 0, true);
  add("Task", "Pick up fresh flowers", "12:30", "Personal");
  add("Task", "Send the design proposal", "14:00", "Work");
  add("Task", "Book a weekend getaway", "", "Personal");
  add("Task", "Plan next week’s meals", "", "Home");
  add("Event", "Coffee with Maya", "10:30");
  add("Event", "Pilates class", "17:30");
  add("Event", "Team check-in", "09:30", "", 1);
  add("Task", "Collect the parcel", "11:00", "", 2);
  add("Event", "Lunch with family", "13:00", "", 4);
  [
    "Open the curtains",
    "Morning stretch",
    "Write three priorities",
    "Tidy the kitchen",
    "Read before bed",
  ].forEach(
    (t, i) =>
      (add(
        "Routine",
        t,
        ["06:30", "06:40", "07:00", "19:30", "21:00"][i],
        "",
        -10,
      ).log = i < 2 ? [day] : []),
  );
  ["Drink water", "Move for 30 min", "Journal"].forEach((t, i) => {
    let x = add("Habit", t, "", "", -20);
    x.log = Array.from({ length: 14 }, (_, j) => shift(day, -j)).filter(
      (_, j) => (j + i) % 3 !== 1,
    );
  });
  for (let t of ["Sourdough", "Avocados", "Oat milk"])
    add("List item", t, "", "Groceries");
  add("List item", "The Creative Act", "", "Reading list");
  add("Income", "Salary", "", "Work", 0, 2600000);
  add("Bill", "Home internet", "", "Home", 0, 84900);
  add("Expense", "Weekly groceries", "", "Food", 0, 68450);
  add("Expense", "Train pass", "", "Travel", 0, 42000);
  add("Note", "A slower weekend").body =
    "Take the long route to the market. Bring a book and leave the afternoon free.";
  return db;
}

// Optional v1 fields keep existing snapshots readable.
export const modes = ["Focus", "Short break", "Long break"];
export const freshClock = () => ({
  minutes: [25, 5, 15],
  mode: 0,
  cycle: 0,
  end: 0,
  left: 1500000,
  sound: true,
});
export const remaining = (t, now = Date.now()) =>
  t.end ? Math.max(0, t.end - now) : t.left;
export const resetClock = (t, mode = t.mode) => {
  t.mode = mode;
  t.end = 0;
  t.left = t.minutes[mode] * 60000;
};
export function daily(db, d) {
  db.days ??= {};
  return (db.days[d] ??= { water: [], sessions: 0, minutes: 0 });
}
export function finish(db, now = Date.now()) {
  const t = db.clock;
  if (!t?.end || now < t.end) return false;
  if (t.mode === 0) {
    const log = daily(db, key(new Date(t.end)));
    log.sessions++;
    log.minutes += t.minutes[0];
    t.cycle = (t.cycle + 1) % 4;
    resetClock(t, t.cycle === 0 ? 2 : 1);
  } else resetClock(t, 0);
  return true;
}
export function validateExtras(db) {
  const int = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;
  const t = db.clock;
  if (
    t !== undefined &&
    (!t ||
      !Array.isArray(t.minutes) ||
      t.minutes.length !== 3 ||
      !t.minutes.every((n) => int(n, 1, 120)) ||
      !int(t.mode, 0, 2) ||
      !int(t.cycle, 0, 3) ||
      !int(t.end, 0, 253402214400000) ||
      !int(t.left, 1, t.minutes[t.mode] * 60000) ||
      typeof t.sound !== "boolean")
  )
    throw Error("Invalid timer settings.");
  if (db.goal !== undefined && !int(db.goal, 1, 99999))
    throw Error("Invalid water goal.");
  if (db.days !== undefined) {
    if (!db.days || typeof db.days !== "object" || Array.isArray(db.days))
      throw Error("Invalid daily records.");
    for (const [d, log] of Object.entries(db.days)) {
      if (
        !validDay(d) ||
        !log ||
        !int(log.sessions, 0, 100000) ||
        !int(log.minutes, 0, 12000000) ||
        !Array.isArray(log.water) ||
        !log.water.every((n) => int(n, 1, 9999))
      )
        throw Error("Invalid daily record.");
    }
  }
  const counts = new Map();
  for (const x of db.items) {
    if (x.priority !== undefined && typeof x.priority !== "boolean")
      throw Error("Invalid priority.");
    if (x.kind === "Task" && x.priority) {
      const count = (counts.get(x.day) || 0) + 1;
      if (count > 3)
        throw Error("Only three priorities fit on a day. Unpin one first.");
      counts.set(x.day, count);
    }
  }
}
