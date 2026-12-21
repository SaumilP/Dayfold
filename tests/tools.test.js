import test from "node:test";
import assert from "node:assert/strict";
import {
  blank,
  validate,
  finish,
  daily,
  key,
  remaining,
  freshClock,
  resetClock,
} from "../src/model.js";
test("read legacy snapshots and preserve extra fields through backup", () => {
  const original = blank();
  assert.deepEqual(validate(JSON.parse(JSON.stringify(original))), original);
  daily(original, "2026-12-21").water.push(250);
  original.clock = freshClock();
  assert.deepEqual(validate(JSON.parse(JSON.stringify(original))), original);
});
test("finish once, assign to completion day even if reopened later", () => {
  const db = blank(),
    t = (db.clock = freshClock());
  t.end = +new Date(2026, 11, 31, 23, 59);
  assert.equal(remaining(t, t.end - 1000), 1000);
  const later = t.end + 3600000;
  assert.equal(finish(db, later), true);
  assert.equal(finish(db, later), false);
  assert.equal(db.days["2026-12-31"].minutes, 25);
  assert.equal(t.mode, 1);
});
test("long break after four sessions and exclude breaks from totals", () => {
  const db = blank(),
    t = (db.clock = freshClock());
  const now = Date.now();
  for (let i = 1; i <= 4; i++) {
    t.end = now;
    finish(db, now);
    assert.equal(t.mode, i === 4 ? 2 : 1);
    assert.equal(t.left, (i === 4 ? 15 : 5) * 60000);
    t.end = now;
    finish(db, now);
    assert.equal(t.mode, 0);
  }
  assert.equal(db.days[key(new Date(now))].minutes, 100);
  assert.equal(t.cycle, 0);
});
test("reject malformed tracking data", () => {
  for (const fields of [
    { days: { bad: {} } },
    { goal: 0 },
    { clock: { ...freshClock(), left: 0 } },
    { days: { "2026-01-01": { water: [-30], minutes: 0, sessions: 0 } } },
  ])
    assert.throws(() => validate({ ...blank(), ...fields }));
});
