/* Run: node --test prototype/photos.test.js  (pure parts only: canvas / camera need a browser) */
const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("./photos.js");

test("fitSize: long side is capped at 1600, aspect kept, small images untouched", () => {
  assert.deepEqual(P.fitSize(4000, 3000), { w: 1600, h: 1200 });
  assert.deepEqual(P.fitSize(3000, 4000), { w: 1200, h: 1600 });
  assert.deepEqual(P.fitSize(800, 600), { w: 800, h: 600 });
  assert.deepEqual(P.fitSize(1600, 1600), { w: 1600, h: 1600 });
});
test("checkFormat: jpeg / png / heic pass, others are refused with a clear message", () => {
  for (const f of [{ type: "image/jpeg" }, { type: "image/png" }, { type: "image/heic" }, { type: "image/heif" }, { type: "", name: "IMG_1.HEIC" }, { type: "application/octet-stream", name: "a.jpg" }]) assert.doesNotThrow(() => P.checkFormat(f));
  for (const f of [{ type: "image/gif", name: "a.gif" }, { type: "image/webp", name: "a.webp" }, { type: "application/pdf", name: "a.pdf" }, { type: "", name: "a.txt" }]) {
    assert.throws(() => P.checkFormat(f), (e) => e instanceof P.PhotoError && e.code === "format" && /JPEG, PNG или HEIC/.test(e.message));
  }
});
test("limits", () => { assert.equal(P.MAX_BYTES, 5 * 1024 * 1024); assert.equal(P.MAX_SIDE, 1600); });
test("store: upload / remove bookkeeping", async () => {
  global.URL.createObjectURL = () => "blob:x"; global.URL.revokeObjectURL = () => {};
  const a = await P.store.upload({}); assert.equal(P.store.count(), 1);
  await P.store.remove(a.id); assert.equal(P.store.count(), 0);
});
