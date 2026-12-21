import test from "node:test";
import assert from "node:assert/strict";
import {
  sample,
  validate,
  week,
  shift,
  month,
  create,
  active,
  toggle,
  done,
  totals,
} from "../src/model.js";
test("local dates including leap years and boundaries", () => {
  assert.equal(week("2027-01-03")[0], "2026-12-28");
  assert.equal(shift("2024-03-01", -1), "2024-02-29");
  assert.equal(month("2026-01-31", 1), "2026-02-01");
});
test("completion scoped per scheduled date", () => {
  const x = create("Routine", "Walk", "2026-12-21", { days: [1] });
  assert(!active(x, "2026-12-14"));
  toggle(x, x.day);
  toggle(x, "2026-12-22");
  assert(done(x, x.day));
  assert(!done(x, "2026-12-28"));
  assert.equal(x.log.length, 1);
  toggle(x, x.day);
  assert.equal(x.log.length, 0);
});
test("bills reserved once, then paid once", () => {
  let db = sample("2026-12-21"),
    a = totals(db.items);
  assert.equal(a.available, 2404650);
  toggle(db.items.find((x) => x.kind === "Bill"));
  const b = totals(db.items);
  assert.equal(a.available, b.available);
  assert.equal(b.due, 0);
  assert.equal(b.spent, a.spent + a.due);
});
test("invalid dates, duplicate IDs and unsupported schemas rejected", () => {
  const db = validate(JSON.parse(JSON.stringify(sample("2026-12-21"))));
  assert.throws(() => validate({ ...db, version: 2 }));
  assert.throws(() => validate({ ...db, items: [db.items[0], db.items[0]] }));
  db.items[0].day = "2026-02-29";
  assert.throws(() => validate(db));
});
