/* «Ты с нами?» v2 prototype. Plain JS. Data: data.js, icons: icons.js (Phosphor). */
const S = {
  tab: "city", stack: [], seg: "going", fseg: "subs", theme: "coral",
  f: { who: "all", when: "any", districts: new Set(), cats: new Set(), q: "" },
  inn: new Set(MY_START.in), pend: new Set(MY_START.pending), created: [],
  follow: new Set(["artur", "zhenya", "alina"]), followers: new Set(["timur", "madina"]), pf: "rec", pq: "", liked: new Set(), notifs: JSON.parse(JSON.stringify(NOTIFS)),
  map: { x: -195, y: -110, sel: "m1", open: false }, draft: null, sheetFor: null, recapOf: "m10",
};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const emo = (e) => `<span class="emo" aria-hidden="true">${e}</span>`;
const plural = (n, a, b, c) => { const m = n % 100, d = n % 10; return m > 10 && m < 20 ? c : d === 1 ? a : d > 1 && d < 5 ? b : c; };
const all = () => S.created.concat(MEETINGS);
const M = (id) => all().find((m) => m.id === id);
const who = (id) => PEOPLE[id];
const isMine = (m) => m.host === "me";
const status = (m) => (isMine(m) ? "host" : S.inn.has(m.id) ? "in" : S.pend.has(m.id) ? "wait" : "none");
const goingList = (m) => m.going.concat(S.inn.has(m.id) ? ["me"] : []);
const freeSeats = (m) => Math.max(0, m.seats - goingList(m).length);
const seatsText = (n) => (n <= 0 ? "Мест нет" : `${n} своб.`);
const dayLabel = (m) => ({ today: "Сегодня", tomorrow: "Завтра", weekend: m.date.startsWith("19") ? "Сб" : "Вс", past: "Вчера" }[m.day]);
const when = (m) => `${dayLabel(m)}, ${m.s}`;
const avs = (ids, max = 3, cls = "") => `<span class="avs" aria-hidden="true">${ids.slice(0, max).map((id) => `<span class="av ${cls}" style="background:${who(id).tone}">${esc(who(id).name[0])}</span>`).join("")}</span>`;

/* ---------- visuals ---------- */
function pic(m, cls = "", over = "") {
  const c = CAT[m.cat];
  if (c.photo) return `<div class="pic ${cls}"><img src="photos/${c.photo}" alt="">${over}</div>`;
  if (c.scene) return `<div class="pic ${cls}">${sceneSvg(c.scene)}${over}</div>`;
  return `<div class="pic tile ${cls}" style="background:${c.tint}">${emo(c.emo)}${over}</div>`;
}
function catPic(c, cls = "") {
  if (c.photo) return `<div class="pic ${cls}"><img src="photos/${c.photo}" alt=""></div>`;
  if (c.scene) return `<div class="pic ${cls}">${sceneSvg(c.scene)}</div>`;
  return `<div class="pic tile ${cls}" style="background:${c.tint}">${emo(c.emo)}</div>`;
}

/* ---------- filters ---------- */
function passes(m) {
  const f = S.f;
  if (m.day === "past") return false;
  if (f.who !== "all" && who(m.host).g !== f.who && m.who !== "all") return false;
  if (f.who !== "all" && m.who === "all" && who(m.host).g !== f.who && who(m.host).g !== "x") return false;
  if (f.when !== "any" && m.day !== f.when) return false;
  if (f.districts.size && !f.districts.has(m.district)) return false;
  if (f.cats.size && !f.cats.has(m.cat)) return false;
  if (f.q) { const q = f.q.toLowerCase(); if (!(m.title + " " + m.district + " " + CAT[m.cat].name).toLowerCase().includes(q)) return false; }
  return true;
}
const filtered = () => all().filter(passes);
const filterCount = () => (S.f.when !== "any") + S.f.districts.size + S.f.cats.size;

/* ---------- city ---------- */
const TILE_H = [214, 268, 238, 286, 226, 258];
function tile(m, i) {
  const n = freeSeats(m), st = status(m), h = who(m.host);
  const jn = st === "in" ? '<span class="btn jn in">Ты идёшь</span>' : st === "wait" ? '<span class="btn jn in">Ждём ответа</span>' : n ? `<button class="btn btn-primary jn" data-join="${m.id}">Я с вами</button>` : "";
  return `<article class="pin2" data-open="${m.id}" role="button" tabindex="0" aria-label="${esc(m.title)}" style="--h:${TILE_H[i % TILE_H.length]}px">${pic(m, "", jn)}<h3>${esc(m.title)}</h3>
    <div class="by2"><span class="av" style="background:${h.tone}">${esc(h.name[0])}</span><span>${esc(h.name)} · ${m.s}</span></div></article>`;
}
function lrow(m) {
  const st = status(m);
  return `<button class="lrow" data-open="${m.id}">${pic(m, "")}<span class="tx"><div class="t">${esc(m.title)}</div>
    <div class="s">${dayLabel(m)} ${m.s} · ${m.district}</div></span>${ic("caret-right", "chev")}</button>`;
}
/* ---------- map ---------- */
function pinGroups(list) {
  const g = {};
  list.forEach((m) => { const k = m.pin.join(","); (g[k] = g[k] || []).push(m); });
  return Object.values(g);
}
function renderMap() {
  const list = filtered(), groups = pinGroups(list);
  const selM = M(S.map.sel);
  const selGroup = groups.find((g) => g.some((m) => m.id === S.map.sel)) || groups[0] || [];
  const district = selGroup[0] ? selGroup[0].district : "Алматы";
  const cnt = list.filter((m) => m.district === district).length;
  const showing = S.map.open ? list : selGroup;
  $("#map").innerHTML = `
    <div class="mapwrap" id="mapwrap" style="transform:translate(${S.map.x}px,${S.map.y}px)">${mapSvg()}
      ${groups.map((g) => { const m = g[0], sel = g.some((x) => x.id === S.map.sel); return `<button class="pin ${g.length > 1 ? "wide" : ""} ${sel ? "sel" : ""}" data-pin="${m.id}" style="left:${m.pin[0]}px;top:${m.pin[1]}px" aria-label="${esc(m.title)}">${emo(CAT[m.cat].emo)}${g.length > 1 ? `<span class="cnt">${g.length}</span>` : ""}</button>`; }).join("")}
      <i class="me-dot" style="left:400px;top:590px"></i></div>
    <div class="mapui"><div class="searchrow"><label class="search">${ic("magnifying-glass")}<input id="q" type="search" placeholder="Район, место или занятие" value="${esc(S.f.q)}" aria-label="Поиск"></label>
      <button class="iconbtn" data-act="filters" aria-label="Фильтры">${ic("sliders-horizontal")}${filterCount() ? '<i class="badge"></i>' : ""}</button></div>
      <div class="chips mapchips">${[["all", "Все"], ["m", "Мужчины"], ["f", "Женщины"]].map(([v, l]) => `<button class="chip" data-who="${v}" aria-pressed="${S.f.who === v}">${l}</button>`).join("")}${["today", "weekend"].map((w) => `<button class="chip" data-when="${w}" aria-pressed="${S.f.when === w}">${w === "today" ? "Сегодня" : "Выходные"}</button>`).join("")}</div></div>
    <div class="mbottom">${S.map.open ? "" : `<button class="locate" data-act="locate" aria-label="Моё местоположение">${ic("navigation-arrow")}</button>`}
    <section class="msheet" style="height:${S.map.open ? "min(600px, 72dvh)" : "auto"}"><div class="gr"></div>
      <div class="hd"><div><h2>${district === "Алматы" ? "Алматы" : district + " район"}</h2><span>${cnt} ${plural(cnt, "встреча", "встречи", "встреч")}${S.f.when === "today" ? " сегодня" : ""}</span></div><button class="textbtn" data-act="maplist">${S.map.open ? "Картой" : "Списком"}</button></div>
      <div class="scroll">${S.map.open
        ? `<div class="list">${showing.map(lrow).join("")}</div>`
        : `<div class="minicards">${showing.map((m) => `<button class="mini ${m.id === S.map.sel ? "sel" : ""}" data-open="${m.id}">${pic(m, "")}<span><span class="pill ${freeSeats(m) ? "free" : ""}">${seatsText(freeSeats(m))}</span><div class="t">${esc(m.title)}</div><div class="s">${esc(who(m.host).name)} · ${m.s}</div></span></button>`).join("")}${!showing.length ? '<p class="footnote">Нет встреч по этим фильтрам.</p>' : ""}</div>`}
        <div class="privacy">${ic("lock-simple")}<span>Точка сбора откроется после отклика</span></div></div></section></div>`;
  bindMapDrag();
}
function bindMapDrag() {
  const wrap = $("#mapwrap"); if (!wrap) return;
  let sx, sy, ox, oy, moved = false, active = false;
  const lim = () => { const r = $("#map").getBoundingClientRect(); return [Math.min(0, r.width - 780), Math.min(0, r.height - 1250)]; };
  wrap.addEventListener("pointerdown", (e) => { if (e.target.closest(".pin")) return; active = true; moved = false; sx = e.clientX; sy = e.clientY; ox = S.map.x; oy = S.map.y; wrap.setPointerCapture(e.pointerId); wrap.classList.add("dragging"); });
  wrap.addEventListener("pointermove", (e) => { if (!active) return; const [minx, miny] = lim(); S.map.x = Math.max(minx, Math.min(0, ox + e.clientX - sx)); S.map.y = Math.max(miny, Math.min(0, oy + e.clientY - sy)); wrap.style.transform = `translate(${S.map.x}px,${S.map.y}px)`; });
  const up = () => { active = false; wrap.classList.remove("dragging"); };
  wrap.addEventListener("pointerup", up); wrap.addEventListener("pointercancel", up);
}

/* ---------- plans ---------- */
function planCard(m) {
  const st = status(m), d = m.date.split(" ")[0], mo = m.date.split(" ")[1].slice(0, 3);
  const reqs = S.notifs.filter((n) => n.kind === "request" && n.m === m.id && n.state !== "done").length;
  const mark = st === "in" ? `<span class="pmark ok" role="img" aria-label="Ты в компании" title="Ты в компании">${ic("check")}</span>` : st === "wait" ? `<span class="pwait">Ждём ответа</span>` : reqs ? `<span class="preq">${reqs} ${plural(reqs, "заявка", "заявки", "заявок")}</span>` : "";
  const showAddr = (st === "in" || st === "host") && m.day !== "past";
  const h = who(m.host);
  const host = st === "host" ? "" : `<span class="ln"><span class="av" style="background:${h.tone}" aria-hidden="true">${esc(h.name[0])}</span><span>${m.host === "drop" ? "Событие от «Ты с нами?»" : "Зовёт " + esc(h.name)}</span></span>`;
  return `<article class="pcard"><div class="date" data-open="${m.id}"><b>${d}</b><span>${mo}</span><time>${m.s}</time></div>
    <div class="main"><button class="top" data-open="${m.id}"><span class="head"><h3>${esc(m.title)}</h3>${mark}</span>${host}<span class="ln">${ic("map-pin")}<span>${esc(showAddr ? m.point : m.district + " район")}</span></span></button>
    ${showAddr ? `<div class="acts"><button class="act" data-act="chat">${ic("chat-circle")}Чат в WhatsApp</button><button class="act" data-share="${m.id}">${ic("link")}Позвать друга</button></div>` : ""}</div></article>`;
}
function renderPlans() {
  const going = all().filter((m) => m.day !== "past" && !isMine(m) && (S.inn.has(m.id) || S.pend.has(m.id)));
  const host = all().filter((m) => m.day !== "past" && isMine(m));
  const arch = all().filter((m) => m.day === "past");
  const cur = S.seg === "going" ? going : S.seg === "host" ? host : arch;
  const groups = [["today", "Сегодня"], ["tomorrow", "Завтра"], ["weekend", "На выходных"], ["past", "Прошедшие"]];
  const rec = M(S.recapOf);
  $("#plans").innerHTML = `
    <div class="appbar flat"><div class="tabrow" role="group" aria-label="Мои планы">${[["going", "Я иду"], ["host", "Я собираю"], ["arch", "Архив"]].map(([v, l]) => `<button data-pseg="${v}" aria-pressed="${S.seg === v}">${l}</button>`).join("")}</div>
</div>
    ${rec && S.seg !== "arch" ? `<section class="promo">${pic(rec, "")}<div class="tx"><b>Вчера: ${esc(rec.title)}</b></div><button class="btn btn-primary btn-sm" data-recap="${rec.id}">Создать Recap</button></section>` : ""}
    ${groups.map(([k, l]) => { const g = cur.filter((m) => m.day === k); return g.length ? `<h2 class="psec">${l}</h2>${g.map(planCard).join("")}` : ""; }).join("")}
    ${S.seg === "host" && cur.length ? `<div style="padding:18px 20px 0"><button class="textbtn" data-act="create" style="padding:0">Позвать компанию</button></div>` : ""}
    ${!cur.length ? `<div class="empty">${emo(S.seg === "host" ? "📣" : "🗓️")}<b>${S.seg === "host" ? "Ты пока никого не звал" : "Пока пусто"}</b>${S.seg === "host" ? "Позови компанию на то, что любишь." : "Выбери встречу в городе и нажми «Я с вами»."}<br><br><button class="btn btn-primary" data-act="${S.seg === "host" ? "create" : "tocity"}">${S.seg === "host" ? "Позвать компанию" : "Смотреть встречи"}</button></div>` : ""}
    <div class="spacer"></div>`;
}

/* ---------- feed ---------- */
function attach(p) {
  const m = p.m && M(p.m);
  if (m) {
    const st = status(m), n = freeSeats(m);
    const btn = st === "in" ? `<button class="btn btn-gray btn-sm" data-open="${m.id}">Ты идёшь</button>` : st === "wait" ? `<button class="btn btn-gray btn-sm" data-open="${m.id}">Ждём ответа</button>` : n ? `<button class="btn btn-primary btn-sm" data-join="${m.id}">Я с вами</button>` : `<button class="btn btn-gray btn-sm" data-open="${m.id}">Мест нет</button>`;
    return `<div class="att"><button class="tx" data-open="${m.id}"><b>${emo(CAT[m.cat].emo)} ${esc(m.title)}</b><small>${dayLabel(m)} ${m.s} · ${m.district}</small></button>${btn}</div>`;
  }
  return `<div class="att"><div class="tx"><b>${emo(CAT[p.cat].emo)} ${esc(p.label.split(" · ")[0])}</b><small>${esc(p.label.split(" · ")[1] || "Прошла")}</small></div><button class="btn btn-tinted btn-sm" data-want="${p.id}">Хочу тоже</button></div>`;
}
function postHtml(p) {
  const a = who(p.by), liked = S.liked.has(p.id), likes = p.likes + (liked ? 1 : 0);
  return `<article class="post"><div class="by"><span class="av md" style="background:${a.tone}">${esc(a.name[0])}</span><div style="flex:1;min-width:0"><b>${esc(a.full)}</b><span>${p.t} · ${p.district}</span></div><button class="iconbtn" style="box-shadow:none;background:none" aria-label="Ещё">${ic("dots-three")}</button></div>
    <div class="pic"><img src="photos/${p.photo}" alt=""></div>${attach(p)}
    <div class="bar"><button class="${liked ? "liked" : ""}" data-like="${p.id}" aria-pressed="${liked}" aria-label="Нравится">${ic(liked ? "heart-fill" : "heart")}${likes}</button><button data-act="comments" aria-label="Комментарии">${ic("chat-circle")}${p.comments}</button><button data-share="${p.m || ""}" aria-label="Поделиться" style="margin-left:auto">${ic("export")}</button></div>
    <p class="tx"><b>${esc(a.name)}</b> ${esc(p.text)}</p></article>`;
}
const mutualText = (n) => (n ? `${n} ${plural(n, "общий друг", "общих друга", "общих друзей")}` : "Новый в вашем городе");
function personRow(id) {
  const p = who(id), me = S.follow.has(id);
  const label = me ? "Вы подписаны" : "Подписаться";
  return `<div class="lrow person"><span class="av md" style="background:${p.tone}">${esc(p.name[0])}</span><span class="tx"><div class="t">${esc(p.full)}</div><div class="s">${esc(p.bio)}</div><div class="s2">${p.tags.map((t) => emo(t)).join(" ")} · ${S.followers.has(id) ? "Подписан на вас" : mutualText(p.mutual)}</div></span><button class="btn btn-sm ${me ? "btn-gray" : "btn-primary"}" data-follow="${id}" aria-pressed="${me}">${label}</button></div>`;
}
function renderFeed() {
  const ids = Object.keys(PEOPLE).filter((id) => id !== "me" && id !== "drop");
  const posts = POSTS.filter((p) => S.follow.has(p.by));
  const nf = ids.filter((id) => S.follow.has(id)).length, nr = S.followers.size;
  const tabs = `<div class="appbar flat"><div class="tabrow" role="group" aria-label="Лента">${[["subs", "Лента"], ["people", "Люди"]].map(([v, l]) => `<button data-fseg="${v}" aria-pressed="${S.fseg === v}">${l}</button>`).join("")}</div></div>`;
  let body;
  if (S.fseg === "subs") {
    body = (posts.length ? posts.map(postHtml).join("") : `<div class="empty">${emo("👀")}<b>${nf ? "Пока нет постов" : "Лента пуста"}</b>${nf ? "Люди, на которых вы подписаны, ещё ничего не публиковали." : "Подпишитесь на людей, и их встречи появятся здесь."}<br><br><button class="btn btn-primary" data-pfgo="rec">Найти людей</button></div>`);
  } else {
    const q = S.pq.trim().toLowerCase();
    let list = S.pf === "subs" ? ids.filter((id) => S.follow.has(id)) : S.pf === "fol" ? [...S.followers] : ids.filter((id) => !S.follow.has(id));
    if (q) list = list.filter((id) => (who(id).full + " " + who(id).bio).toLowerCase().includes(q));
    const empty = { rec: ["🎉", "Вы подписаны на всех", "Новые люди появятся здесь."], subs: ["🤷", "Вы пока ни на кого не подписаны", "Найдите людей во вкладке «Рекомендуем»."], fol: ["👋", "Пока нет подписчиков", "Позовите друзей на встречу, и они подпишутся."] }[S.pf];
    body = `<div class="pad2"><label class="search flat2">${ic("magnifying-glass")}<input id="pq" type="search" placeholder="Найти человека" value="${esc(S.pq)}" aria-label="Поиск людей"></label></div>
      <div class="seg" style="margin:10px 16px 4px" role="group" aria-label="Список">${[["rec", "Рекомендуем"], ["subs", "Подписки"], ["fol", "Подписчики"]].map(([v, l]) => `<button data-pf="${v}" aria-pressed="${S.pf === v}">${l}</button>`).join("")}</div>
      ${list.length ? `<div class="list" style="margin-top:6px">${list.map(personRow).join("")}</div>` : `<div class="empty">${emo(q ? "🔍" : empty[0])}<b>${q ? "Никого не нашли" : empty[1]}</b>${q ? "Попробуйте другое имя." : empty[2]}</div>`}`;
  }
  $("#feed").innerHTML = `${tabs}${body}<div class="spacer"></div>`;
}
const followBtn = (id) => `<button class="btn btn-sm ${S.follow.has(id) ? "btn-gray" : "btn-tinted"}" data-follow="${id}" aria-pressed="${S.follow.has(id)}">${S.follow.has(id) ? "Вы подписаны" : "Подписаться"}</button>`;

/* ---------- profile ---------- */
/* ---------- notifications ---------- */
function renderNotifs() {
  const text = (n) => {
    const m = n.m && M(n.m), p = n.who && who(n.who);
    if (n.kind === "request") return n.state === "done" ? `Ты ${n.state2 === "no" ? "отклонил" : "принял"} <b>${esc(p.name)}</b> на «${esc(m.title)}»` : `<b>${esc(p.name)}</b> хочет пойти на «${esc(m.title)}»`;
    if (n.kind === "accepted") return `<b>${esc(p.name)}</b> принял тебя во встречу «${esc(m.title)}». Точка сбора открыта ${emo("📍")}`;
    if (n.kind === "reminder") return `Через 2 часа: <b>«${esc(m.title)}»</b> в ${m.s}`;
    if (n.kind === "achievement") return `Новое достижение: <b>«Первый шаг»</b> ${emo("🎉")}`;
    if (n.kind === "drop") return `<b>Weekend Drop:</b> 7 планов на выходные в Алматы уже здесь`;
    if (n.kind === "follow") return `<b>${esc(p.name)}</b> подписалась на тебя`;
    return n.text || "";
  };
  const icon = (n) => n.who ? `<span class="ico" style="background:${who(n.who).tone}">${esc(who(n.who).name[0])}</span>`
    : n.kind === "reminder" ? `<span class="ico" style="background:${C.peach}">${ic("bell")}</span>`
    : n.kind === "achievement" ? `<span class="ico medal">${badgeSvg(n.ach)}</span>` : `<span class="ico"><img src="assets/avatar.svg" alt=""></span>`;
  const acts = (n) => n.kind === "request" && n.state !== "done" ? `<div class="acts"><button class="btn btn-primary" data-nreq="${n.id}:yes">Принять</button><button class="btn btn-gray" data-nreq="${n.id}:no">Отклонить</button></div>`
    : n.kind === "follow" ? `<div class="acts"><button class="btn ${S.follow.has(n.who) ? "btn-gray" : "btn-tinted"}" data-follow="${n.who}">${S.follow.has(n.who) ? "Вы подписаны" : "Подписаться в ответ"}</button></div>` : "";
  const grp = (g) => S.notifs.filter((n) => n.group === g).map((n) => `<div class="n">${icon(n)}<div style="flex:1;min-width:0"><p>${text(n)}</p><time>${n.t}</time>${acts(n)}</div>${n.unread ? '<i class="dot"></i>' : ""}</div>`).join("");
  $("#notifs").innerHTML = `<div class="navbar"><button class="iconbtn" data-act="back" aria-label="Назад">${ic("caret-left")}</button><span class="t">Уведомления</span><span class="grow"></span><button class="textbtn" data-act="readall">Прочитать все</button></div>
    <div class="eyebrow" style="margin-top:8px">Сегодня</div><div class="ngroup">${grp("today")}</div><div class="eyebrow">Ранее</div><div class="ngroup">${grp("earlier")}</div><div class="spacer"></div>`;
}

/* ---------- detail ---------- */
function renderDetail(id) {
  const m = M(id), st = status(m), n = freeSeats(m), g = goingList(m), host = who(m.host);
  const reveal = st === "in" || st === "host";
  $("#detail").innerHTML = `<div class="d-top"><button class="iconbtn glass" data-act="back" aria-label="Назад">${ic("caret-left")}</button><span class="sp"></span><button class="iconbtn glass" data-share="${m.id}" aria-label="Поделиться">${ic("export")}</button><button class="iconbtn glass" data-save="${m.id}" aria-label="В избранное">${ic("heart")}</button></div>
    <div class="d-pic">${pic(m, "")}</div>
    <div class="d-sheet">
      <h1>${esc(m.title)}</h1>
      <div class="host"><span class="av lg" style="background:${host.tone}">${esc(host.name[0])}</span><div class="tx"><b>${esc(host.full)}</b><span>${m.type === "event" ? "Подборка выходных" : "Организатор · 12 встреч"}</span></div>${m.host !== "me" && m.host !== "drop" ? followBtn(m.host) : ""}</div>
      <div class="info">
        <div class="r"><span class="ico">${ic("clock")}</span><div><div class="v">${dayLabel(m) === "Сегодня" || dayLabel(m) === "Завтра" ? dayLabel(m) + ", " : ""}${m.date}</div><div class="k">${m.s} — ${m.e}</div></div></div>
        <div class="r"><span class="ico">${ic(reveal ? "map-pin" : "lock-simple")}</span><div><div class="v">${reveal ? esc(m.point) : m.district + " район"}</div><div class="k">${reveal ? m.district + " район" : "Точка сбора откроется после отклика"}</div></div></div>
        <div class="r"><span class="ico">${ic("users")}</span><div><div class="v">Идут ${g.length} из ${m.seats}</div></div><span class="end">${avs(g, 3, "")}</span></div>
      </div>
      <h2 class="h4">О встрече</h2><p class="desc">${esc(m.desc)}</p>
      <div style="display:flex;gap:22px;margin-top:18px">${st === "in" ? `<button class="textbtn" data-act="chat" style="padding:0">Чат встречи</button>` : ""}<button class="textbtn" data-act="report" style="padding:0;color:var(--label-2)">Пожаловаться</button></div>
      <div style="height:150px"></div></div>`;
  let cta;
  if (st === "host") cta = `<button class="btn btn-gray btn-block" data-share="${m.id}">Позвать друзей</button>`;
  else if (st === "in") cta = `<button class="btn btn-dark btn-block" data-leave="${m.id}">${ic("check")}Ты с нами</button>`;
  else if (st === "wait") cta = `<button class="btn btn-gray btn-block" data-leave="${m.id}">Ждём ответа</button>`;
  else cta = n ? `<button class="btn btn-primary btn-block" data-join="${m.id}">Я с вами</button>` : `<button class="btn btn-gray btn-block" disabled>Мест нет</button>`;
  $("#cta").innerHTML = cta;
}

/* ---------- navigation ---------- */
function renderAll() {
  const keep = ["city", "plans", "feed", "profile", "notifs", "detail"].map((id) => { const el = $("#" + id), y = el.scrollTop; return () => (el.scrollTop = y); });
  renderCity(); renderMap(); renderPlans(); renderFeed(); renderProfile(); renderNotifs();
  const top = S.stack[S.stack.length - 1]; if (top && top.startsWith("m:")) renderDetail(top.slice(2));
  keep.forEach((k) => k());
}
function setTab(t) {
  S.tab = t;
  $$(".tab").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === t));
  $$("main .screen").forEach((s) => (s.hidden = s.id !== t));
  $(".statusbar") && $(".statusbar").classList.remove("light");
}
function push(key) {
  S.stack.push(key);
  const el = key.startsWith("m:") ? $("#detail") : $("#" + key);
  if (key.startsWith("m:")) { renderDetail(key.slice(2)); el.scrollTop = 0; $("#cta").classList.add("open"); }
  el.classList.add("open");
  $$("main .screen").forEach((s) => s.classList.add("under"));
  $("#dock").classList.add("away");
  $(".statusbar") && $(".statusbar").classList.toggle("light", key.startsWith("m:") && !!CAT[M(key.slice(2)).cat].dark);
}
function pop() {
  const key = S.stack.pop(); if (!key) return;
  const el = key.startsWith("m:") ? $("#detail") : $("#" + key);
  el.classList.remove("open"); el.style.transform = ""; $("#cta").style.transform = "";
  if (key.startsWith("m:")) $("#cta").classList.remove("open");
  if (!S.stack.length) { $$("main .screen").forEach((s) => s.classList.remove("under")); $("#dock").classList.remove("away"); }
  $(".statusbar") && $(".statusbar").classList.remove("light");
}
let toastT;
function toast(text, icon = "check") { const t = $("#toast"); t.innerHTML = `${ic(icon)}<span>${esc(text)}</span>`; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2800); }
function openSheet(id) { $("#scrim").classList.add("on"); $(id).classList.add("open"); }
function closeSheets() { $$(".sheet").forEach((s) => { s.classList.remove("open"); s.style.transform = ""; }); $("#scrim").classList.remove("on"); }

/* ---------- actions ---------- */
function join(id) {
  const m = M(id);
  if (m.confirm) {
    S.pend.add(id); toast("Заявка отправлена. Организатор ответит скоро", "paper-plane-tilt");
    setTimeout(() => {
      if (!S.pend.has(id)) return;
      S.pend.delete(id); S.inn.add(id);
      S.notifs.unshift({ id: "n" + Date.now(), kind: "accepted", who: m.host, m: id, t: "сейчас", unread: true, group: "today" });
      renderAll(); toast(`${who(m.host).name} принял тебя. Точка сбора открыта`);
    }, 4000);
  } else { S.inn.add(id); toast("Ты в списке. Напомним за 2 часа"); }
  renderAll(); const b = $("#cta .btn"); b && b.classList.add("pop");
}
function openFilters() { buildFilters(); openSheet("#filters"); }
function buildFilters() {
  const f = S.f; const sc = $("#fbody").scrollTop;
  $("#fbody").innerHTML = `<div class="flabel">Когда</div><div class="chips wrap">${[["today", "Сегодня"], ["tomorrow", "Завтра"], ["weekend", "Выходные"]].map(([v, l]) => `<button class="chip" data-fwhen="${v}" aria-pressed="${f.when === v}">${l}</button>`).join("")}</div>
    <div class="flabel">Район</div><div class="chips wrap">${DISTRICTS.map((d) => `<button class="chip" data-fdist="${d}" aria-pressed="${d === "Весь город" ? !f.districts.size : f.districts.has(d)}">${d}</button>`).join("")}</div>
    <div class="flabel">Занятие</div><div class="chips wrap">${CATS.map((c) => `<button class="chip" data-fcat="${c.id}" aria-pressed="${f.cats.has(c.id)}">${c.name}</button>`).join("")}</div>
    <div class="flabel">Кто зовёт</div><div class="chips wrap">${[["all", "Все"], ["m", "Мужчины"], ["f", "Женщины"]].map(([v, l]) => `<button class="chip" data-fwho="${v}" aria-pressed="${f.who === v}">${l}</button>`).join("")}</div>`;
  updShow(); $("#fbody").scrollTop = sc;
}
function updShow() { const n = filtered().length; $("#fshow").textContent = n ? `Показать ${n} ${plural(n, "встречу", "встречи", "встреч")}` : "Ничего не найдено"; }
function refreshFilters() { buildFilters(); renderCity(); renderMap(); }

function openCreate(pre = {}) {
  S.draft = { cat: "dog", title: "", day: "today", time: "18:00", district: "Бостандыкский", point: "", seats: 3, who: "all", invite: false, open: "", ...pre };
  const d = S.draft;
  $("#cbody").innerHTML = `<h1 class="h1" style="margin:2px 0 16px">Куда зовёшь?</h1>
    <div class="chips" style="margin:0 -20px 16px">${CATS.map((c) => `<button class="chip accent" data-ccat="${c.id}" aria-pressed="${d.cat === c.id}">${emo(c.emo)}${c.name}</button>`).join("")}</div>
    <div class="fgroup"><label class="field input"><small>Название</small><span class="row"><input id="c-title" data-f="title" type="text" maxlength="60" value="${esc(d.title)}" placeholder="Например, на прогулку со шпицем" autocomplete="off"><span class="cnt" id="c-cnt">${d.title.length}/60</span></span></label></div>
    <div class="fgroup">
      <button class="field" data-cexp="when"><span class="tx"><span class="a">Когда</span></span><span class="val" id="v-when"></span>${ic("caret-right", "chev")}</button>
      <div class="panel" id="p-when" hidden><div class="seg">${[["today", "Сегодня"], ["tomorrow", "Завтра"], ["weekend", "Выходные"]].map(([v, l]) => `<button data-cday="${v}" aria-pressed="${d.day === v}">${l}</button>`).join("")}</div><input class="timein" id="c-time" data-f="time" type="time" value="${d.time}" aria-label="Время"></div>
      <button class="field" data-cexp="dist"><span class="tx"><span class="a">Район</span></span><span class="val" id="v-dist"></span>${ic("caret-right", "chev")}</button>
      <div class="panel" id="p-dist" hidden><div class="chips wrap">${DISTRICTS.slice(1).map((x) => `<button class="chip" data-cdist="${x}" aria-pressed="${d.district === x}">${x}</button>`).join("")}</div></div>
      <button class="field" data-cexp="point"><span class="tx"><span class="a">Точка сбора</span><span class="b">Видна только принятым</span></span><span class="val" id="v-point"></span>${ic("caret-right", "chev")}</button>
      <div class="panel" id="p-point" hidden><label class="field input" style="padding:0"><input id="c-point" data-f="point" type="text" value="${esc(d.point)}" placeholder="Адрес или название места" autocomplete="off"></label></div></div>
    <div class="fgroup"><div class="field"><span class="tx"><span class="a">Сколько мест</span><span class="b">Не считая тебя</span></span><span class="stepper"><button data-cstep="-1" aria-label="Меньше">${ic("minus")}</button><output id="c-seats">${d.seats}</output><button data-cstep="1" aria-label="Больше">${ic("plus")}</button></span></div></div>
    <div class="flabel">Кого зовёшь</div><div class="seg" style="margin-bottom:12px">${[["all", "Всех"], ["m", "Мужчин"], ["f", "Женщин"]].map(([v, l]) => `<button data-cwho="${v}" aria-pressed="${d.who === v}">${l}</button>`).join("")}</div>
    <div class="fgroup"><div class="field"><span class="tx"><span class="a">Только по приглашению</span><span class="b">Не покажем в ленте и на карте</span></span><button class="switch" role="switch" aria-checked="${d.invite}" aria-label="Только по приглашению" data-cinv></button></div></div>
    <button class="btn btn-primary btn-block" id="c-go" data-act="publish">Позвать компанию</button>`;
  fillCreateVals(); setGo(); openSheet("#create");
}
const DAYNAME = { today: "Сегодня", tomorrow: "Завтра", weekend: "Выходные" };
function fillCreateVals() { const d = S.draft; $("#v-when").textContent = `${DAYNAME[d.day]}, ${d.time}`; $("#v-dist").textContent = d.district; $("#v-point").textContent = d.point ? "Указана" : "Не указана"; }
function setGo() { const ok = S.draft.title.trim().length > 1; const b = $("#c-go"); b.style.opacity = ok ? 1 : 0.45; b.dataset.ok = ok ? "1" : ""; }
function publish() {
  const d = S.draft; if (d.title.trim().length < 2) { toast("Напиши название встречи", "info"); return; }
  const dates = { today: "15 декабря", tomorrow: "16 декабря", weekend: "19 декабря" };
  const [h, mi] = d.time.split(":"); const end = `${String((+h + 2) % 24).padStart(2, "0")}:${mi}`;
  S.created.unshift({ id: "c" + Date.now(), type: "meetup", host: "me", cat: d.cat, title: d.title.trim(), day: d.day, date: dates[d.day], s: d.time, e: end, district: d.district, point: d.point.trim() || "Точка сбора уточняется", seats: d.seats, going: [], confirm: true, who: d.who, price: "Бесплатно", pin: [380 + Math.round(Math.random() * 120), 420 + Math.round(Math.random() * 160)], desc: "Ты собираешь эту встречу. Отправь ссылку друзьям в Instagram или WhatsApp, и они смогут откликнуться." });
  closeSheets(); S.seg = "host"; while (S.stack.length) pop(); renderAll(); setTab("plans"); toast("Встреча опубликована. Позови друзей", "sparkle");
}
function openShare(title, sub) { $("#shTitle").textContent = title; $("#shSub").textContent = sub; openSheet("#share"); }

/* ---------- redesign v3: city / profile / recap ---------- */
const di = (n, s = 22, sw = 1.8, st = "") => `<svg width="${s}" height="${s}" aria-hidden="true" style="flex-shrink:0;display:block;stroke-width:${sw};${st}"><use href="#d-${n}"></use></svg>`;
const PH = { dog: "dog2.jpg", board: "board2.jpg", sport: "padel.jpg", mount: "cable.jpg", brunch: "bauyrsaki2.jpg", coffee: "coffee.jpg", walk: "walk.jpg" };
const phFill = (m, pos = "40% 50%") => PH[m.cat] ? `<img src="photos/${PH[m.cat]}" alt="" style="object-position:${pos}">` : `<span class="n-fb">${pic(m, "")}</span>`;
const seatsWord = (n) => (n <= 0 ? "Мест нет" : `${n} ${plural(n, "место", "места", "мест")}`);
const N_CATS = [
  ["mount", "Горы", "#E6DCF8", "cable.jpg", 199.4, 69.2, -109.1, -2.5],
  ["brunch", "Завтраки", "#FFE9B8", "coffee.jpg", 195.5, 67.1, -60.8, -3.6],
  ["board", "Настольки", "#FFD8CD", "board2.jpg", 272.8, 177.1, -146.3, -106.6],
  ["dog", "С собакой", "#FFE3DA", "dog2.jpg", 206.7, 134.3, -83.6, -16.9],
  ["sport", "Спорт", "#D4F0E3", "padel.jpg", 188.8, 62, -70.5, 0],
];
const HERO_SVG = `<svg width="390" height="176" viewBox="0 0 390 176" aria-hidden="true" class="n-hero-art"><defs><radialGradient id="nglow" cx="78%" cy="40%" r="34%"><stop offset="0" stop-color="#E4D6FA"/><stop offset="1" stop-color="#E4D6FA" stop-opacity="0"/></radialGradient></defs><rect width="390" height="176" fill="url(#nglow)"/><circle cx="318" cy="64" r="30" fill="#FF7456"/><path d="M150 176 L214 84 L246 122 L292 52 L390 160 V176Z" fill="#D4C3F4"/><path d="M276 76 L292 52 L309 80 L297 72 L289 82Z M205 98 L214 84 L224 100 L216 95Z" fill="#FFFCF8"/><path d="M190 176 L262 104 L306 150 L346 106 L390 142 V176Z" fill="#8A5A87"/><path d="M330 117 L346 106 L359 118 L349 114 L342 120Z" fill="#E8DDF3"/><path d="M236 176 L316 128 L390 166 V176Z" fill="#511A4E"/><path d="M262 176 l7 -34 l7 34 z M276 176 l6 -26 l6 26 z M338 176 l8 -38 l8 38 z M356 176 l7 -30 l7 30 z M372 176 l8 -40 l8 40 z" fill="#2F0B2E"/></svg>`;

function nCard(m) {
  const st = status(m), n = freeSeats(m);
  return `<article class="n-card" data-open="${m.id}" role="button" tabindex="0" aria-label="${esc(m.title)}">${phFill(m, "34% 50%")}<i class="n-shade"></i>
    <div class="n-chips"><span>${esc(CAT[m.cat].name)}</span><span>${st === "in" ? "Ты идёшь" : m.s}</span></div>
    <button class="n-heart" data-save="${m.id}" aria-label="В избранное">${di("heart", 24)}</button>
    <div class="n-cb"><h3>${esc(m.title)}</h3><div class="n-row"><span class="n-avs" aria-hidden="true">${goingList(m).slice(0, 3).map((id) => `<b style="background:${who(id).tone}">${esc(who(id).name[0])}</b>`).join("")}</span><span>${seatsWord(n)}</span></div></div></article>`;
}
function nRow(m) {
  return `<button class="n-lrow" data-open="${m.id}"><span class="n-th">${phFill(m)}</span><span class="n-lt"><b>${esc(m.title)}</b><small>${dayLabel(m)} ${m.s} · ${m.district}</small></span>${di("chevr", 22, 2, "color:#B79FB4")}</button>`;
}
function renderCity() {
  const list = filtered(), today = list.filter((m) => m.day === "today"), later = list.filter((m) => m.day !== "today");
  const fc = filterCount(), unread = S.notifs.filter((n) => n.unread).length;
  $("#city").innerHTML = `<div class="n-page">
    <header class="n-head"><span class="n-logo"><img src="photos/logo-mark.png" alt="Ты с нами?"></span>
      <button class="n-city" data-act="city-pick">Алматы ${di("chevd", 18, 2.4)}</button><span class="grow"></span>
      <button class="n-ib" data-act="notifs" aria-label="Уведомления">${di("bell", 24)}${unread ? '<i class="n-dot"></i>' : ""}</button>
      <button class="n-me" data-act="profile" aria-label="Профиль"><img src="photos/girl.jpg" alt="Дана"></button></header>
    <section class="n-hero">${HERO_SVG}<h1>Начни жить уже<br>сегодня</h1><button class="n-cta" data-act="create">${di("plus", 22)}Создать встречу</button></section>
    <h2 class="n-h2">Чем займёмся?</h2>
    <div class="n-cats">${N_CATS.map(([id, name, bg, img, w, h, l, t]) => `<button class="n-cat" data-cat="${id}" aria-pressed="${S.f.cats.has(id)}"><span class="n-ct" style="background:${bg}"><img src="photos/${img}" alt="" style="width:${w}px;height:${h}px;left:${l}px;top:${t}px"></span><span class="n-cn">${name}</span></button>`).join("")}</div>
    <div class="n-filter" role="group" aria-label="Кто зовёт">${[["all", "Все"], ["m", "Мужчины"], ["f", "Женщины"]].map(([v, l]) => `<button class="n-pill" data-who="${v}" aria-pressed="${S.f.who === v}">${l}</button>`).join("")}<span class="grow"></span>
      <button class="n-ib sm" data-act="filters" aria-label="Фильтры">${di("sliders", 20)}${fc ? `<i class="n-dot sm"></i>` : ""}</button></div>
    ${today.length ? `<div class="n-sect"><h2>Зовут сегодня</h2></div><div class="n-hscroll">${today.map(nCard).join("")}</div>` : ""}
    ${later.length ? `<h2 class="n-h2 mt">Дальше</h2><div class="n-list">${later.map(nRow).join("")}</div>` : ""}
    ${!list.length ? `<div class="empty"><b>Ничего не нашли</b>Смягчите фильтры или позовите компанию сами.<br><br><button class="btn btn-tinted" data-act="reset">Сбросить фильтры</button></div>` : ""}
    <div class="spacer"></div></div>`;
}

/* ---------- profile ---------- */
const ACH_ICON = { first: "route", join: "users", host1: "megaphone", act: "bolt", link: "link", early: "clock", peak: "mount", host: "mic" };
function renderProfile() {
  const done = ACHS.filter((a) => a.cur >= a.max).length;
  const stats = [[12, "друзей"], [48, "подписчиков"], [S.follow.size + 29, "подписок"], [7 + S.created.length, "встреч"]];
  $("#profile").innerHTML = `<div class="n-prof">
    <div class="n-cover"><img src="photos/mountains.jpg" alt="" style="object-position:50% 50%"><i></i></div>
    <div class="n-pnav"><button class="n-ib glass" data-act="back" aria-label="Назад">${di("back", 24)}</button><span class="grow"></span><button class="n-ib glass" data-share="" aria-label="Поделиться профилем">${di("share", 24)}</button><button class="n-ib glass" data-act="settings" aria-label="Настройки">${di("settings", 24)}</button></div>
    <div class="n-ava"><img src="photos/girl.jpg" alt="Дана"></div>
    <div class="n-pbody">
      <div class="n-id"><div><h1>Дана</h1><span class="n-sub">Живу в Алматы, люблю завтраки, горы и настолки</span></div>
        <div class="n-tags ico">${di("cup", 20)}${di("mount", 20)}${di("dice", 20)}</div></div>
      <div class="n-stats">${stats.map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join("")}</div>
      <div class="n-acts"><button class="n-btn pri" data-act="create">Публикация</button><button class="n-btn out" data-act="edit">Редактировать</button></div>
      <div class="n-sect2"><h2>Мои рекапы</h2><span>1</span></div>
      <div class="n-recaps"><button class="n-rthumb" data-recap="m10" aria-label="Открыть рекап Weekend 01"><span class="n-rin">${recapInner(true)}</span></button>
        <button class="n-rnew" data-recap="m10"><span>${di("plus", 24, 2)}</span>Новый рекап</button></div>
      <div class="n-sect2"><h2>Достижения</h2><span>${done} из 15</span></div>
      <div class="n-ach">${ACHS.map((a) => {
        const ok = a.cur >= a.max;
        return `<div class="n-a ${a.locked ? "lk" : ""}"><span class="n-ai ${ok ? "ok" : ""}">${di(a.locked ? "lock" : ACH_ICON[a.id] || "bolt", 26, 1.8, "color:#511A4E")}</span><div class="n-at"><b>${a.locked ? "Скрыто" : a.name}</b><small>${a.hint}</small>${!ok && !a.locked ? `<div class="n-bar"><i style="width:${(a.cur / a.max) * 100}%"></i></div>` : ""}</div>${ok ? `<span class="n-ck">${di("check", 16, 3)}</span>` : a.locked ? "" : `<span class="n-cnt">${a.cur}/${a.max}</span>`}</div>`;
      }).join("")}</div>
    </div><div class="spacer"></div></div>`;
}

/* ---------- recap for stories ---------- */
function recapInner(thumb) {
  const chips = [["mount", "1 встреча"], ["users", "6 новых знакомых"], ["camera", "34 фото"], ["pin", "Шымбулак"]];
  return `<div class="n-story${thumb ? " thumb" : ""}"><i class="n-sglow"></i><img class="n-simg" src="photos/sunset.jpg" alt="Друзья обнявшись смотрят на закат в горах"><i class="n-sfade"></i>
    ${thumb ? "" : `<div class="n-prog"><span style="background:#fff"></span><span></span><span></span><span></span></div>`}
    <div class="n-slogo"><img src="photos/logo-mark.png" alt=""><span>Ты с нами?</span></div>
    ${thumb ? "" : `<button class="n-sclose" data-act="closerecap" aria-label="Закрыть">${di("close", 26)}</button>`}
    <h1>Мой<br>Weekend #01</h1><div class="n-schips">${chips.map(([i, t]) => `<div>${di(i, 22, 1.9, "color:#FF7456")}${t}</div>`).join("")}</div>
    ${thumb ? "" : `<div class="n-sbtns"><button class="n-sb pri" data-act="sharerecap">${di("camera", 22)}Поделиться в Instagram</button><button class="n-sb" data-act="savepic">Сохранить в телефон</button></div>`}</div>`;
}
function renderStory() { $("#recap").innerHTML = recapInner(false); }

/* ---------- events ---------- */
document.addEventListener("click", (e) => {
  if (e.target.id === "scrim") { closeSheets(); return; }
  const t = e.target.closest("button, [data-open]"); if (!t) return;
  const d = t.dataset;
  if (d.join) { e.stopPropagation(); join(d.join); return; }
  if (d.open) { push("m:" + d.open); return; }
  if (d.tab) { while (S.stack.length) pop(); setTab(d.tab); return; }
  if (d.cat) { S.f.cats.has(d.cat) ? S.f.cats.delete(d.cat) : S.f.cats.add(d.cat); renderAll(); return; }
  if (d.who) { S.f.who = d.who; renderAll(); return; }
  if (d.when) { S.f.when = S.f.when === d.when ? "any" : d.when; renderAll(); return; }
  if (d.pin) { S.map.sel = d.pin; S.map.open = false; renderMap(); const c = $(".mini.sel"); c && c.scrollIntoView({ inline: "center", block: "nearest" }); return; }
  if (d.pseg) { S.seg = d.pseg; renderPlans(); return; }
  if (d.fseg) { S.fseg = d.fseg; renderFeed(); return; }
  if (d.follow) { S.follow.has(d.follow) ? S.follow.delete(d.follow) : S.follow.add(d.follow); renderAll(); return; }
  if (d.pf) { S.pf = d.pf; renderFeed(); return; }
  if (d.pfgo) { S.fseg = "people"; S.pf = d.pfgo; S.pq = ""; renderFeed(); return; }
  if (d.like) { S.liked.has(d.like) ? S.liked.delete(d.like) : S.liked.add(d.like); renderFeed(); return; }
  if (d.want) { const p = POSTS.find((x) => x.id === d.want); if (p.m) push("m:" + p.m); else openCreate({ cat: p.cat, title: "Идём: " + p.label.split(" · ")[0] }); return; }
  if (d.share !== undefined) { const m = d.share && M(d.share); openShare(m ? "Позвать друзей" : "Поделиться", m ? m.title : "Профиль в «Ты с нами?»"); return; }
  if (d.save) { t.classList.toggle("on"); toast("Сохранено в избранное", "heart"); return; }
  if (d.leave) { S.sheetFor = d.leave; openSheet("#confirm"); return; }
  if (d.recap) { S.recapOf = d.recap; renderStory(); $("#recap").classList.add("open"); $("#dock").classList.add("away"); $(".statusbar").classList.add("light"); return; }
  if (d.theme) { S.theme = d.theme; renderStory(); return; }
  if (d.nreq) { const [id, a] = d.nreq.split(":"); const n = S.notifs.find((x) => x.id === id), m = M(n.m); n.state = "done"; n.state2 = a; n.unread = false; if (a === "yes") { m.going.push(n.who); toast(`${who(n.who).name} в твоей компании`); } else toast("Заявка отклонена", "x"); renderAll(); return; }
  /* filters */
  if (d.fwhen) { S.f.when = S.f.when === d.fwhen ? "any" : d.fwhen; refreshFilters(); return; }
  if (d.fdist) { if (d.fdist === "Весь город") S.f.districts.clear(); else S.f.districts.has(d.fdist) ? S.f.districts.delete(d.fdist) : S.f.districts.add(d.fdist); refreshFilters(); return; }
  if (d.fcat) { S.f.cats.has(d.fcat) ? S.f.cats.delete(d.fcat) : S.f.cats.add(d.fcat); refreshFilters(); return; }
  if (d.fwho) { S.f.who = d.fwho; refreshFilters(); return; }
  /* create */
  if (d.ccat) { S.draft.cat = d.ccat; $$("[data-ccat]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.ccat === d.ccat)); return; }
  if (d.cday) { S.draft.day = d.cday; $$("[data-cday]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.cday === d.cday)); fillCreateVals(); return; }
  if (d.cdist) { S.draft.district = d.cdist; $$("[data-cdist]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.cdist === d.cdist)); fillCreateVals(); return; }
  if (d.cwho) { S.draft.who = d.cwho; $$("[data-cwho]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.cwho === d.cwho)); return; }
  if (d.cstep) { S.draft.seats = Math.min(20, Math.max(1, S.draft.seats + Number(d.cstep))); $("#c-seats").textContent = S.draft.seats; return; }
  if (d.cexp) { const p = $("#p-" + d.cexp); p.hidden = !p.hidden; return; }
  if (t.hasAttribute("data-cinv")) { S.draft.invite = !S.draft.invite; t.setAttribute("aria-checked", S.draft.invite); return; }
  if (d.target) { closeSheets(); toast(d.target); return; }
  if (t.hasAttribute("data-doleave")) { const id = S.sheetFor; S.inn.delete(id); S.pend.delete(id); closeSheets(); renderAll(); toast("Участие отменено", "x"); return; }
  if (t.hasAttribute("data-sheetclose")) { closeSheets(); return; }
  switch (d.act) {
    case "enter": $("#welcome").classList.add("gone"); return;
    case "back": pop(); return;
    case "notifs": push("notifs"); return;
    case "profile": push("profile"); return;
    case "create": closeSheets(); openCreate(); return;
    case "filters": openFilters(); return;
    case "reset": S.f = { who: "all", when: "any", districts: new Set(), cats: new Set(), q: "" }; renderAll(); return;
    case "fshow": closeSheets(); return;
    case "freset": S.f = { who: "all", when: "any", districts: new Set(), cats: new Set(), q: "" }; refreshFilters(); renderAll(); return;
    case "maplist": S.map.open = !S.map.open; renderMap(); return;
    case "locate": S.map.x = -195; S.map.y = -110; renderMap(); toast("Ты здесь", "navigation-arrow"); return;
    case "tocity": setTab("city"); return;
    case "chat": toast("Откроется чат WhatsApp (демо)", "chat-circle"); return;
    case "report": toast("Жалоба отправлена модераторам (демо)", "flag"); return;
    case "readall": S.notifs.forEach((n) => (n.unread = false)); renderAll(); return;
    case "publish": publish(); return;
    case "draft": closeSheets(); toast("Сохранено в черновики", "bookmark-simple"); return;
    case "closerecap": $("#recap").classList.remove("open"); $(".statusbar").classList.remove("light"); if (!S.stack.length) $("#dock").classList.remove("away"); return;
    case "sharerecap": openShare("Поделиться Recap", "Weekend #01 · Завтрак с компанией"); return;
    case "savepic": toast("Сохранено в Фото (демо)", "download-simple"); return;
    case "city-pick": toast("Сейчас доступен только Алматы", "map-pin"); return;
    case "settings": case "edit": case "comments": toast("Этот экран пока не нарисован", "info"); return;
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "pq") { S.pq = e.target.value; const pos = e.target.selectionStart; renderFeed(); const q = $("#pq"); q.focus(); q.setSelectionRange(pos, pos); return; }
  if (e.target.id === "q") { S.f.q = e.target.value; const pos = e.target.selectionStart; renderMap(); const q = $("#q"); q.focus(); q.setSelectionRange(pos, pos); return; }
  const f = e.target.dataset.f; if (!f) return;
  S.draft[f] = e.target.value;
  if (f === "title") { $("#c-cnt").textContent = e.target.value.length + "/60"; setGo(); } else fillCreateVals();
});
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-open][role=button]")) { e.preventDefault(); push("m:" + e.target.dataset.open); return; }
  if (e.key === "Escape") { if ($(".sheet.open")) closeSheets(); else if ($("#recap").classList.contains("open")) $("#recap").classList.remove("open"); else pop(); }
});
["city", "plans", "feed"].forEach((id) => { const el = $("#" + id); el.addEventListener("scroll", () => { const b = $(".appbar", el); b && b.classList.toggle("scrolled", el.scrollTop > 20); }, { passive: true }); });
["profile", "notifs", "detail"].forEach((id) => { const el = $("#" + id); el.addEventListener("scroll", () => { const b = $(".navbar", el); b && b.classList.toggle("scrolled", el.scrollTop > 20); }, { passive: true }); });

/* edge-swipe back and sheet drag */
(function gestures() {
  $$(".push").forEach((el) => {
    let sx = null;
    el.addEventListener("pointerdown", (e) => { const r = el.getBoundingClientRect(); if (e.clientX - r.left < 26 && el.classList.contains("open")) { sx = e.clientX; el.setPointerCapture(e.pointerId); el.classList.add("dragging"); } });
    el.addEventListener("pointermove", (e) => { if (sx === null) return; const dx = Math.max(0, e.clientX - sx); el.style.transform = `translateX(${dx}px)`; if (el.id === "detail") $("#cta").style.transform = `translateX(${dx}px)`; });
    const end = (e) => { if (sx === null) return; const dx = e.clientX - sx; sx = null; el.classList.remove("dragging"); if (dx > 110) pop(); else { el.style.transform = ""; $("#cta").style.transform = ""; } };
    el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
  });
  $$(".sheet").forEach((sh) => {
    const g = $(".grab", sh); let sy = null;
    g.addEventListener("pointerdown", (e) => { sy = e.clientY; g.setPointerCapture(e.pointerId); sh.classList.add("dragging"); });
    g.addEventListener("pointermove", (e) => { if (sy === null) return; sh.style.transform = `translateY(${Math.max(0, e.clientY - sy)}px)`; });
    const up = (e) => { if (sy === null) return; const dy = e.clientY - sy; sy = null; sh.classList.remove("dragging"); if (dy > 110) closeSheets(); else sh.style.transform = ""; };
    g.addEventListener("pointerup", up); g.addEventListener("pointercancel", up);
  });
})();

/* ---------- boot ---------- */
const _sc = new URLSearchParams(location.search).get("scheme"); if (_sc) document.documentElement.dataset.scheme = _sc; /* review aid */
if (new URLSearchParams(location.search).has("still")) { const st = document.createElement("style"); st.textContent = "*,*::before,*::after{transition:none!important;animation:none!important}"; document.head.appendChild(st); }
renderAll(); setTab("city");
/* deep links: #/city #/map #/plans #/feed #/profile #/notifs #/m/m1 #/create #/filters #/recap #/share #/welcome */
(function route() {
  const [, a, b] = location.hash.split("/");
  if (a !== "welcome") $("#welcome").classList.add("gone");
  if (!a) return;
  if (["city", "map", "plans", "feed"].includes(a)) setTab(a);
  if (a === "profile" || a === "notifs") push(a);
  if (a === "m" && M(b)) push("m:" + b);
  if (a === "create") openCreate();
  if (a === "filters") openFilters();
  if (a === "recap") { S.recapOf = "m10"; if (b) S.theme = b; renderStory(); $("#recap").classList.add("open"); $("#dock").classList.add("away"); $(".statusbar").classList.add("light"); }
  if (a === "share") openShare("Позвать друзей", "На прогулку со шпицем");
  if (a === "people") { S.fseg = "people"; renderFeed(); setTab("feed"); }
  if (a === "people") { S.fseg = "people"; renderFeed(); setTab("feed"); }
  if (a === "archive") { S.seg = "arch"; renderPlans(); setTab("plans"); }
})();
