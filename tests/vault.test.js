import test from "node:test";
import assert from "node:assert/strict";
import { seal, derive, openVault } from "../src/vault.js";
test("vault uses a fresh nonce and rejects corrupt ciphertext", async () => {
  const session = await derive("test fixture only");
  const data = { items: [{ title: "Private meeting" }], version: 1 };
  const a = JSON.parse(await seal(data, session)),
    b = JSON.parse(await seal(data, session));
  assert.notEqual(a.iv, b.iv);
  assert.equal(session.key.extractable, false);
  assert.deepEqual(await openVault(a, session), data);
  assert(!JSON.stringify(a).includes("Private meeting"));
  a.payload = (a.payload[0] === "A" ? "B" : "A") + a.payload.slice(1);
  await assert.rejects(openVault(a, session));
});
