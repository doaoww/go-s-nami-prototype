/* «Ты с нами?» participation service.
   This is the authoritative layer: every rule (who may do what, seats, queue, visibility) lives here and the UI only
   calls it. The prototype has no backend, so it runs in the page, but it is written as a server module (no DOM, actor is
   always passed in) so it can be moved behind an API as is: each mutating call = one transaction.
   Runs in the browser (window.createService) and in Node (module.exports) for tests. */
(function (root) {
  "use strict";
  const STATUSES = ["requested", "going", "waitlisted", "declined", "removed"];
  const VISIBILITY = ["friends", "public"];
  const MIN_CAP = 2, MAX_CAP = 50;
  const ok = (extra) => Object.assign({ ok: true }, extra);
  const fail = (code, message) => ({ ok: false, code, message });

  function createService(opts) {
    opts = opts || {};
    const meetings = new Map();   /* id -> meeting */
    const parts = new Map();      /* "meetingId:userId" -> Participation (unique per pair) */
    const follows = new Set();    /* "a>b": a follows b */
    const notifications = [];
    const listeners = [];
    let last = 0;
    const stamp = () => (last = Math.max(last + 1, opts.now ? opts.now() : Date.now()));
    const key = (mid, uid) => mid + ":" + uid;
    let busy = false;

    /* ---- transaction: serialised, all-or-nothing. A real DB: one transaction + SELECT … FOR UPDATE on the meeting row. ---- */
    function tx(fn) {
      if (busy) return fail("busy", "Операция уже выполняется");
      busy = true;
      const snapParts = new Map([...parts].map(([k, v]) => [k, Object.assign({}, v)]));
      const snapN = notifications.length, snapLast = last;
      try {
        const r = fn();
        if (!r || !r.ok) throw Object.assign(new Error("rollback"), { result: r });
        for (const m of meetings.values()) if (counts(m.id).going > m.capacity) throw Object.assign(new Error("capacity"), { result: fail("full", "Превышено число мест") });
        const fresh = notifications.slice(snapN);
        busy = false;
        fresh.forEach((n) => listeners.forEach((l) => l(n)));
        return r;
      } catch (e) {
        parts.clear(); snapParts.forEach((v, k) => parts.set(k, v));
        notifications.length = snapN; last = snapLast;
        busy = false;
        return e.result || fail("error", String(e && e.message));
      }
    }

    /* ---- meetings ---- */
    function normalize(raw) {
      const m = Object.assign({}, raw);
      m.capacity = Math.round(Number(m.capacity));
      m.approvalRequired = !!m.approvalRequired;
      m.visibility = m.visibility || "public";
      m.photoUrl = m.photoUrl || null;
      m.systemHost = !!m.systemHost; /* hosted by the app itself (Weekend Drop): the host does not take a seat */
      return m;
    }
    function validate(m) {
      if (!m.id || !m.host) return fail("bad_request", "Нет id или организатора");
      if (!Number.isInteger(m.capacity) || m.capacity < MIN_CAP || m.capacity > MAX_CAP) return fail("bad_request", `Мест должно быть от ${MIN_CAP} до ${MAX_CAP}`);
      if (!VISIBILITY.includes(m.visibility)) return fail("bad_request", "Неизвестная видимость");
      if (m.photoUrl !== null && typeof m.photoUrl !== "string") return fail("bad_request", "Некорректное фото");
      return ok();
    }
    /* fixtures: no actor, no notifications */
    function seedMeeting(raw) {
      const m = normalize(raw), v = validate(m); if (!v.ok) throw new Error(v.message);
      meetings.set(m.id, m);
      if (!m.systemHost) setPart(m.id, m.host, "going", stamp() - 1e6, null);
      return m;
    }
    function seedParticipation(mid, uid, status, createdAt) {
      if (!STATUSES.includes(status)) throw new Error("bad status");
      setPart(mid, uid, status, createdAt == null ? stamp() : createdAt, null);
    }
    function createMeeting(actor, fields) {
      return tx(() => {
        if (!actor) return fail("forbidden", "Нужно войти");
        const m = normalize(Object.assign({}, fields, { host: actor }));
        const v = validate(m); if (!v.ok) return v;
        if (meetings.has(m.id)) return fail("duplicate", "Такая встреча уже есть");
        meetings.set(m.id, m);
        setPart(m.id, actor, "going", stamp(), actor);
        return ok({ meeting: m });
      });
    }
    function setPart(mid, uid, status, createdAt, by) {
      const k = key(mid, uid), prev = parts.get(k);
      parts.set(k, { meetingId: mid, userId: uid, status, createdAt: prev ? prev.createdAt : createdAt, decidedAt: by ? stamp() : prev ? prev.decidedAt : null, decidedBy: by || (prev ? prev.decidedBy : null) });
    }

    /* ---- reads ---- */
    const meeting = (id) => meetings.get(id) || null;
    const get = (mid, uid) => parts.get(key(mid, uid)) || null;
    const statusOf = (mid, uid) => (get(mid, uid) || {}).status || null;
    function ids(mid, status) {
      return [...parts.values()].filter((p) => p.meetingId === mid && p.status === status)
        .sort((a, b) => a.createdAt - b.createdAt).map((p) => p.userId);
    }
    function goingIds(mid) { /* organiser first, then in the order people got in */
      const m = meetings.get(mid); const l = ids(mid, "going");
      return m && l.includes(m.host) ? [m.host].concat(l.filter((x) => x !== m.host)) : l;
    }
    function counts(mid) {
      const m = meetings.get(mid); if (!m) return { going: 0, capacity: 0, free: 0, requests: 0, waitlist: 0 };
      const going = [...parts.values()].filter((p) => p.meetingId === mid && p.status === "going").length;
      return { going, capacity: m.capacity, free: Math.max(0, m.capacity - going), requests: ids(mid, "requested").length, waitlist: ids(mid, "waitlisted").length };
    }
    const queuePosition = (mid, uid) => { const i = ids(mid, "waitlisted").indexOf(uid); return i < 0 ? null : i + 1; };

    /* ---- social graph + visibility ---- */
    const follow = (a, b) => { follows.add(a + ">" + b); };
    const unfollow = (a, b) => { follows.delete(a + ">" + b); };
    const follows_ = (a, b) => follows.has(a + ">" + b);
    const areFriends = (a, b) => a !== b && follows.has(a + ">" + b) && follows.has(b + ">" + a);
    function canView(viewer, mid) {
      const m = meetings.get(mid); if (!m) return false;
      if (m.visibility === "public" || m.systemHost) return true;
      return viewer === m.host || !!get(mid, viewer) || areFriends(m.host, viewer);
    }

    /* ---- notifications (internal list; hooks = push delivery) ---- */
    function notify(to, kind, mid, actor) {
      if (!to || to === "drop" || (meetings.get(mid) || {}).systemHost && to === meetings.get(mid).host) return;
      notifications.push({ id: "sn" + (notifications.length + 1) + "_" + last, to, kind, meetingId: mid, actorId: actor || null, createdAt: stamp(), unread: true });
    }
    const onNotify = (fn) => { listeners.push(fn); };

    /* ---- access to a meeting: the single gate for screens opened by a direct link ---- */
    function view(actor, mid) {
      const m = meetings.get(mid);
      if (!m || !canView(actor, mid)) return fail("unavailable", "Встреча недоступна");
      return ok({ meeting: m, counts: counts(mid), role: actor === m.host ? "host" : get(mid, actor) ? "participant" : "guest" });
    }
    /* every list (Город, Карта, поиск) must go through this: a closed meeting never reaches a stranger */
    const listFor = (viewer, pred) => [...meetings.values()].filter((m) => canView(viewer, m.id) && (!pred || pred(m)));
    /* organiser edits visibility / photo. Participants keep their access when a meeting becomes friends-only. */
    function updateMeeting(actor, mid, patch) {
      return tx(() => {
        const h = asHost(actor, mid); if (!h.ok) return h;
        const next = Object.assign({}, h.m);
        if ("visibility" in patch) next.visibility = patch.visibility;
        if ("photoUrl" in patch) next.photoUrl = patch.photoUrl || null;
        const v = validate(next); if (!v.ok) return v;
        const old = h.m.photoUrl;
        h.m.visibility = next.visibility; h.m.photoUrl = next.photoUrl;
        return ok({ meeting: h.m, replacedPhoto: old && old !== next.photoUrl ? old : null });
      });
    }

    /* ---- guest actions ---- */
    function visibleMeeting(actor, mid) {
      const m = meetings.get(mid);
      if (!m || !canView(actor, mid)) return fail("not_found", "Встреча не найдена");
      return ok({ m });
    }
    function join(actor, mid) {
      return tx(() => {
        const v = visibleMeeting(actor, mid); if (!v.ok) return v; const m = v.m;
        if (m.ended) return fail("invalid_state", "Встреча уже прошла");
        if (actor === m.host) return fail("invalid_state", "Ты организатор этой встречи");
        const cur = get(mid, actor);
        if (cur && (cur.status === "removed" || cur.status === "declined")) return fail("blocked", "Организатор не принял тебя на эту встречу");
        if (cur) return fail("duplicate", "Ты уже в списке");
        const c = counts(mid);
        if (m.approvalRequired) { setPart(mid, actor, "requested", stamp(), null); notify(m.host, "request", mid, actor); return ok({ status: "requested" }); }
        if (c.free > 0) { setPart(mid, actor, "going", stamp(), null); return ok({ status: "going" }); }
        setPart(mid, actor, "waitlisted", stamp(), null);
        return ok({ status: "waitlisted", position: queuePosition(mid, actor) });
      });
    }
    /* leave going / queue, or withdraw a request. Nobody is promoted automatically. */
    function leave(actor, mid) {
      return tx(() => {
        const m = meetings.get(mid); if (!m) return fail("not_found", "Встреча не найдена");
        if (actor === m.host) return fail("invalid_state", "Организатор не может выйти из своей встречи");
        const cur = get(mid, actor);
        if (!cur || !["going", "waitlisted", "requested"].includes(cur.status)) return fail("invalid_state", "Ты не в списке");
        parts.delete(key(mid, actor));
        if (cur.status === "going") notify(m.host, "seat_freed", mid, actor);
        return ok({ was: cur.status });
      });
    }

    /* ---- organiser actions (role is checked here, not in the UI) ---- */
    function asHost(actor, mid) {
      const m = meetings.get(mid); if (!m) return fail("not_found", "Встреча не найдена");
      if (actor !== m.host) return fail("forbidden", "Это может делать только организатор");
      return ok({ m });
    }
    function accept(actor, mid, uid) {
      return tx(() => {
        const h = asHost(actor, mid); if (!h.ok) return h;
        const cur = get(mid, uid); if (!cur || cur.status !== "requested") return fail("invalid_state", "Заявки нет");
        const going = counts(mid).free > 0;
        setPart(mid, uid, going ? "going" : "waitlisted", cur.createdAt, actor);
        notify(uid, going ? "accepted" : "queued", mid, actor);
        return ok({ status: going ? "going" : "waitlisted" });
      });
    }
    function decline(actor, mid, uid) {
      return tx(() => {
        const h = asHost(actor, mid); if (!h.ok) return h;
        const cur = get(mid, uid); if (!cur || cur.status !== "requested") return fail("invalid_state", "Заявки нет");
        setPart(mid, uid, "declined", cur.createdAt, actor);
        notify(uid, "declined", mid, actor);
        return ok({ status: "declined" });
      });
    }
    function remove(actor, mid, uid) {
      return tx(() => {
        const h = asHost(actor, mid); if (!h.ok) return h;
        if (uid === h.m.host) return fail("invalid_state", "Организатора убрать нельзя");
        const cur = get(mid, uid); if (!cur || cur.status !== "going") return fail("invalid_state", "Человек не в списке «Идут»");
        setPart(mid, uid, "removed", cur.createdAt, actor);
        notify(uid, "removed", mid, actor);
        return ok({ status: "removed", queue: ids(mid, "waitlisted") });
      });
    }
    function addFromQueue(actor, mid, uid) {
      return tx(() => {
        const h = asHost(actor, mid); if (!h.ok) return h;
        const cur = get(mid, uid); if (!cur || cur.status !== "waitlisted") return fail("invalid_state", "Человека нет в очереди");
        if (counts(mid).free <= 0) return fail("full", "Мест нет");
        setPart(mid, uid, "going", cur.createdAt, actor);
        notify(uid, "promoted", mid, actor);
        return ok({ status: "going" });
      });
    }
    /* TODO «Вернуть»: removed/declined -> (requested|waitlisted|going). Not in the design yet, so no API for it. */

    return { STATUSES, tx, meeting, meetings: () => [...meetings.values()], seedMeeting, seedParticipation, createMeeting,
      get, statusOf, ids, goingIds, counts, queuePosition, follow, unfollow, follows: follows_, areFriends, canView, view, listFor, updateMeeting,
      join, leave, accept, decline, remove, addFromQueue, notifications: () => notifications, onNotify, notify };
  }
  const api = { createService, MIN_CAP, MAX_CAP };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Svc = api;
})(typeof window !== "undefined" ? window : globalThis);
