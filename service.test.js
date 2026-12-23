/* Run: node --test prototype/service.test.js */
const test = require("node:test");
const assert = require("node:assert/strict");
const { createService } = require("./service.js");

let t = 1000;
function setup({ capacity = 3, approvalRequired = false, visibility = "public" } = {}) {
  const s = createService({ now: () => (t += 1) });
  s.seedMeeting({ id: "m", host: "org", capacity, approvalRequired, visibility });
  return s;
}
const st = (s, u) => s.statusOf("m", u);

test("host takes a seat", () => {
  const s = setup({ capacity: 3 });
  assert.deepEqual(s.counts("m"), { going: 1, capacity: 3, free: 2, requests: 0, waitlist: 0 });
});

test("free entry: going while there are seats, then waitlisted", () => {
  const s = setup({ capacity: 3 });
  assert.equal(s.join("a", "m").status, "going");
  assert.equal(s.join("b", "m").status, "going");
  const r = s.join("c", "m");
  assert.equal(r.status, "waitlisted"); assert.equal(r.position, 1);
  assert.equal(s.join("d", "m").position, 2);
  assert.equal(s.counts("m").going, 3);
});

test("approval mode: always requested, even with seats; organiser is notified", () => {
  const s = setup({ capacity: 5, approvalRequired: true });
  assert.equal(s.join("a", "m").status, "requested");
  assert.equal(s.counts("m").going, 1);
  assert.deepEqual(s.notifications().map((n) => [n.to, n.kind]), [["org", "request"]]);
});

test("cannot join twice, organiser cannot join", () => {
  const s = setup();
  s.join("a", "m");
  assert.equal(s.join("a", "m").code, "duplicate");
  assert.equal(s.join("org", "m").code, "invalid_state");
});

test("accept: seat -> going; no seat -> waitlisted", () => {
  const s = setup({ capacity: 2, approvalRequired: true });
  s.join("a", "m"); s.join("b", "m");
  assert.equal(s.accept("org", "m", "a").status, "going");
  const r = s.accept("org", "m", "b");
  assert.equal(r.status, "waitlisted");
  assert.equal(s.counts("m").going, 2);
  assert.deepEqual(s.notifications().filter((n) => n.to === "b").map((n) => n.kind), ["queued"]);
});

test("decline -> declined, and the person cannot re-apply", () => {
  const s = setup({ approvalRequired: true });
  s.join("a", "m"); s.decline("org", "m", "a");
  assert.equal(st(s, "a"), "declined");
  assert.equal(s.join("a", "m").code, "blocked");
  assert.equal(s.leave("a", "m").ok, false);
});

test("remove frees the seat; removed person cannot rejoin or queue", () => {
  const s = setup({ capacity: 2 });
  s.join("a", "m");
  const r = s.remove("org", "m", "a");
  assert.equal(r.ok, true); assert.equal(st(s, "a"), "removed");
  assert.equal(s.counts("m").free, 1);
  assert.equal(s.join("a", "m").code, "blocked");
  assert.equal(s.notifications().at(-1).kind, "removed");
});

test("organiser cannot be removed; only going can be removed", () => {
  const s = setup({ approvalRequired: true });
  s.join("a", "m");
  assert.equal(s.remove("org", "m", "org").code, "invalid_state");
  assert.equal(s.remove("org", "m", "a").code, "invalid_state");
});

test("addFromQueue picks anyone, not only the first; fails when full", () => {
  const s = setup({ capacity: 2 });
  s.join("a", "m"); s.join("b", "m"); s.join("c", "m"); /* a going, b+c queued */
  assert.equal(s.addFromQueue("org", "m", "c").code, "full");
  s.remove("org", "m", "a");
  assert.equal(s.addFromQueue("org", "m", "c").status, "going"); /* c, not first-in-line b */
  assert.equal(st(s, "b"), "waitlisted"); assert.equal(s.queuePosition("m", "b"), 1);
  assert.equal(s.notifications().at(-1).kind, "promoted");
});

test("guest leaves going: organiser notified, nobody added automatically", () => {
  const s = setup({ capacity: 2 });
  s.join("a", "m"); s.join("b", "m"); /* b waitlisted */
  assert.equal(s.leave("a", "m").ok, true);
  assert.equal(st(s, "a"), null);
  assert.equal(st(s, "b"), "waitlisted");
  assert.equal(s.counts("m").free, 1);
  assert.deepEqual(s.notifications().at(-1), Object.assign({}, s.notifications().at(-1), { to: "org", kind: "seat_freed", actorId: "a" }));
});

test("guest can leave the queue and withdraw a request; may apply again afterwards", () => {
  const s = setup({ capacity: 2 });
  s.join("x", "m"); s.join("a", "m"); /* x takes the last seat, a is waitlisted */
  assert.equal(s.leave("a", "m").was, "waitlisted");
  const s2 = setup({ approvalRequired: true });
  s2.join("a", "m"); assert.equal(s2.leave("a", "m").was, "requested");
  assert.equal(s2.join("a", "m").status, "requested");
});

test("queue position is by createdAt among waitlisted", () => {
  const s = setup({ capacity: 2 });
  s.join("a", "m");
  s.join("b", "m"); s.join("c", "m"); s.join("d", "m");
  assert.deepEqual([s.queuePosition("m", "b"), s.queuePosition("m", "c"), s.queuePosition("m", "d")], [1, 2, 3]);
  s.leave("c", "m");
  assert.equal(s.queuePosition("m", "d"), 2);
});

test("only the organiser can run organiser actions", () => {
  const s = setup({ capacity: 3, approvalRequired: true });
  s.join("a", "m");
  for (const [fn, args] of [["accept", ["a"]], ["decline", ["a"]], ["remove", ["a"]], ["addFromQueue", ["a"]]]) {
    assert.equal(s[fn]("stranger", "m", ...args).code, "forbidden", fn);
    assert.equal(s[fn]("a", "m", ...args).code, "forbidden", fn + " by the guest themself");
  }
  assert.equal(st(s, "a"), "requested");
});

test("never exceeds capacity: many joiners, accepts and queue promotions", () => {
  const s = setup({ capacity: 4, approvalRequired: true });
  const users = Array.from({ length: 12 }, (_, i) => "u" + i);
  users.forEach((u) => s.join(u, "m"));
  users.forEach((u) => { s.accept("org", "m", u); assert.ok(s.counts("m").going <= 4); });
  assert.equal(s.counts("m").going, 4);
  assert.equal(s.counts("m").waitlist, 9); /* 12 asked: 3 got in next to the host, 9 are queued */
  /* try to push people into a full meeting: every call must be refused */
  s.ids("m", "waitlisted").forEach((u) => assert.equal(s.addFromQueue("org", "m", u).code, "full"));
  assert.equal(s.counts("m").going, 4);
});

test("a failed action leaves no trace (rollback, no notification)", () => {
  const s = setup({ capacity: 2 });
  s.join("a", "m");
  const before = s.notifications().length;
  assert.equal(s.addFromQueue("org", "m", "nobody").ok, false);
  assert.equal(s.notifications().length, before);
  assert.equal(s.counts("m").going, 2);
});

test("a re-entrant call while a transaction is running is refused", () => {
  const s = setup({ capacity: 3 });
  const inner = [];
  const r = s.tx(() => { inner.push(s.join("a", "m")); return { ok: true }; });
  assert.equal(r.ok, true);
  assert.equal(inner[0].code, "busy");
  assert.equal(st(s, "a"), null);
});

test("visibility: friends-only is hidden from strangers, shown to organiser, participants and mutual friends", () => {
  const s = setup({ visibility: "friends" });
  s.follow("org", "f"); s.follow("f", "org");      /* mutual -> friends */
  s.follow("org", "one-way");                       /* only organiser follows */
  s.follow("fan", "org");                           /* only the fan follows */
  assert.equal(s.canView("org", "m"), true);
  assert.equal(s.canView("f", "m"), true);
  assert.equal(s.canView("one-way", "m"), false);
  assert.equal(s.canView("fan", "m"), false);
  assert.equal(s.canView("stranger", "m"), false);
  assert.equal(s.join("stranger", "m").code, "not_found");
  assert.equal(s.join("f", "m").status, "going");
  s.unfollow("f", "org");
  assert.equal(s.canView("f", "m"), true, "already a participant");
});

test("public meetings are visible to everyone", () => {
  const s = setup({ visibility: "public" });
  assert.equal(s.canView("anyone", "m"), true);
});

test("createMeeting validates capacity, visibility, photo and makes the organiser a participant", () => {
  const s = createService({ now: () => (t += 1) });
  assert.equal(s.createMeeting("me", { id: "x", capacity: 1 }).code, "bad_request");
  assert.equal(s.createMeeting("me", { id: "x", capacity: 8, visibility: "nope" }).code, "bad_request");
  assert.equal(s.createMeeting("me", { id: "x", capacity: 8, photoUrl: 5 }).code, "bad_request");
  assert.equal(s.createMeeting(null, { id: "x", capacity: 8 }).code, "forbidden");
  const r = s.createMeeting("me", { id: "x", capacity: 8, approvalRequired: true, visibility: "friends" });
  assert.equal(r.ok, true);
  assert.equal(r.meeting.photoUrl, null);
  assert.deepEqual(s.counts("x"), { going: 1, capacity: 8, free: 7, requests: 0, waitlist: 0 });
  assert.equal(s.createMeeting("me", { id: "x", capacity: 8 }).code, "duplicate");
});

test("one participation per (meeting, user)", () => {
  const s = setup({ approvalRequired: true });
  s.join("a", "m"); s.join("a", "m");
  assert.equal([...s.ids("m", "requested"), ...s.ids("m", "going")].filter((u) => u === "a").length, 1);
});

test("view / listFor: a friends-only meeting is «unavailable» for strangers, in lists and by direct link", () => {
  const s = setup({ visibility: "friends" });
  s.seedMeeting({ id: "pub", host: "org", capacity: 4, visibility: "public" });
  s.follow("org", "f"); s.follow("f", "org");
  assert.equal(s.view("stranger", "m").code, "unavailable");
  assert.equal(s.view("stranger", "nope").code, "unavailable");
  assert.equal(s.view("stranger", "m").message, "Встреча недоступна");
  assert.equal(s.view("f", "m").ok, true);
  assert.equal(s.view("org", "m").role, "host");
  assert.deepEqual(s.listFor("stranger").map((m) => m.id), ["pub"]);
  assert.deepEqual(s.listFor("f").map((m) => m.id).sort(), ["m", "pub"]);
});

test("updateMeeting: only the organiser; closing a meeting keeps current participants", () => {
  const s = setup({ capacity: 4 });
  s.join("a", "m");
  assert.equal(s.updateMeeting("a", "m", { visibility: "friends" }).code, "forbidden");
  assert.equal(s.updateMeeting("org", "m", { visibility: "secret" }).code, "bad_request");
  const r = s.updateMeeting("org", "m", { visibility: "friends", photoUrl: "u1" });
  assert.equal(r.ok, true);
  assert.equal(s.view("a", "m").ok, true, "participant still sees it");
  assert.equal(s.view("stranger", "m").code, "unavailable");
  assert.equal(st(s, "a"), "going");
  const r2 = s.updateMeeting("org", "m", { photoUrl: "u2" });
  assert.equal(r2.replacedPhoto, "u1");
  assert.equal(s.updateMeeting("org", "m", { photoUrl: null }).meeting.photoUrl, null);
});

test("photoUrl is nullable and visibility defaults to public", () => {
  const s = createService({ now: () => (t += 1) });
  const r = s.createMeeting("me", { id: "x", capacity: 4 });
  assert.equal(r.meeting.photoUrl, null);
  assert.equal(r.meeting.visibility, "public");
});
