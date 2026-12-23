/* «Ты с нами?» redesign v4 (Nunito, all screens from Claude Design).
   Loaded after app.js: redefines the render functions, state and logic stay in app.js. */
const __push = window.push, __pop = window.pop;
const dayOrder = { today: 0, tomorrow: 1, weekend: 2, past: 3 };
const byTime = (a, b) => (dayOrder[a.day] - dayOrder[b.day]) || a.date.localeCompare(b.date, "ru", { numeric: true }) || a.s.localeCompare(b.s);
const CATI = { board: "dice", dog: "paw", walk: "route", bar: "glass", brunch: "cup", mount: "mount", sport: "ball", karaoke: "mic", coffee: "users", events: "megaphone", hobby: "bolt" };
const MPH = { m1: ["dogi.jpg", "50% 26%"], m2: ["board2.jpg", "40% 50%"], m3: ["sport.jpg", "50% 30%"], m7: ["cable.jpg", "50% 40%"], m9: ["board2.jpg", "20% 50%"], m4: ["shym.jpg", "45% 50%"], m10: ["breakfast.jpg", "50% 50%"], m8: ["coffee-old.jpg", "34% 50%"], a1: ["coffee-old.jpg", "34% 50%"], a2: ["sport.jpg", "50% 30%"] };
Object.assign(PH, { dog: "dogi.jpg", sport: "sport.jpg", brunch: "breakfast.jpg", coffee: "coffee-old.jpg", walk: "walk2.jpg", bar: "bar.jpg", karaoke: "karaoke.jpg", events: "event.jpg", hobby: "hobby.jpg" });
const mphoto = (m) => MPH[m.id] || (PH[m.cat] ? [PH[m.cat], "50% 50%"] : null);
const imgOf = (m) => { const p = mphoto(m); return m.photoUrl ? `<img src="${esc(m.photoUrl)}" alt="" style="object-position:50% 50%">` : p ? `<img src="photos/${p[0]}" alt="" style="object-position:${p[1]}">` : `<span class="n-fb">${pic(m, "")}</span>`; };
const avStack = (ids, sz = 26, ring = "#FFFCF8", fs = 12, max = 3) => `<span class="v-avs">${ids.slice(0, max).map((id, i) => `<b style="width:${sz}px;height:${sz}px;background:${who(id).tone};font-size:${fs}px;border:2px solid ${ring};${i ? `margin-left:-${Math.round(sz / 3)}px` : ""}">${esc(who(id).name[0])}</b>`).join("")}</span>`;
const moreN = (m, max = 3) => { const n = goingList(m).length + (m.extra || 0) - max; return n > 0 ? `<span class="v-more">+${n}</span>` : ""; };
const SVG44 = (inner) => `<svg width="44" height="44" viewBox="0 0 38 38" aria-hidden="true" style="display:block">${inner}</svg>`;
/* [bg, photo, w, h, left, top, svg] */
const CAT_TILES = {
  board: ["#FFE9B8", "board2.jpg", 325.6, 211.3, -174.6, -127.3],
  dog: ["#FFE9B8", "dog2.jpg", 246.7, 160.3, -99.8, -20.2],
  walk: ["#D4F0E3", null, 0, 0, 0, 0, SVG44('<circle cx="19" cy="14" r="9" fill="#FF7456"/><path d="M19 22v12M12 34h14" stroke="#511A4E" stroke-width="2.6" stroke-linecap="round"/><path d="M19 28l-5-5M19 25l5-4" stroke="#511A4E" stroke-width="2.4" stroke-linecap="round"/>')],
  bar: ["#FFD8CD", null, 0, 0, 0, 0, SVG44('<path d="M11 6h16l-1 10a7 7 0 0 1-14 0z" fill="#FF7456" stroke="#511A4E" stroke-width="2.4" stroke-linejoin="round"/><path d="M12.5 13h13" stroke="#511A4E" stroke-width="2.2" stroke-linecap="round"/><path d="M19 23v10M12 34h14" fill="none" stroke="#511A4E" stroke-width="2.4" stroke-linecap="round"/>')],
  brunch: ["#FFE9B8", "bauyrsaki2.jpg", 160.6, 74, -29.2, 0],
  mount: ["#FFE9B8", "cable.jpg", 238, 82.6, -130.2, -3],
  sport: ["#FFE9B8", "padel.jpg", 225.4, 74, -84.1, 0],
  karaoke: ["#E6DCF8", null, 0, 0, 0, 0, SVG44('<rect x="14" y="4" width="10" height="17" rx="5" fill="#FF7456" stroke="#511A4E" stroke-width="2.4"/><path d="M9 17a10 10 0 0 0 20 0M19 27v7M13 34h12" fill="none" stroke="#511A4E" stroke-width="2.4" stroke-linecap="round"/>')],
  coffee: ["#FFE9B8", "coffee.jpg", 238, 81.7, -29.6, -3],
  events: ["#FFE9B8", null, 0, 0, 0, 0, SVG44('<path d="M5 14a3 3 0 0 0 0 6v6h28v-6a3 3 0 0 0 0-6V9H5z" fill="#FF7456" stroke="#511A4E" stroke-width="2.3" stroke-linejoin="round" transform="translate(0 2)"/><path d="M14 11v18" stroke="#511A4E" stroke-width="2.2" stroke-dasharray="2.5 3"/>')],
  hobby: ["#FFE3DA", null, 0, 0, 0, 0, SVG44('<path d="M19 5C10 5 4 11 4 18c0 6 4 10 9 10 2 0 3-1 3-3 0-2 1-3 3-3h4c5 0 9-3 9-7 0-6-6-10-13-10z" fill="#FF7456" stroke="#511A4E" stroke-width="2.3" stroke-linejoin="round"/><circle cx="12" cy="16" r="2" fill="#511A4E"/><circle cx="18" cy="11" r="2" fill="#FFE9B8"/><circle cx="25" cy="13" r="2" fill="#511A4E"/>')],
};
const catTile = (c) => {
  const T = CAT_TILES[c.id];
  const COVER = ["dog", "sport", "brunch", "coffee", "walk", "bar", "karaoke", "events", "hobby"];
  const inner = COVER.includes(c.id) && PH[c.id] ? `<img class="cv" src="photos/${PH[c.id]}" alt="" style="object-position:${c.id === "dog" ? "50% 28%" : c.id === "sport" ? "50% 30%" : "50% 50%"}">` : T[1] ? `<img src="photos/${T[1]}" alt="" style="width:${T[2]}px;height:${T[3]}px;left:${T[4]}px;top:${T[5]}px">` : T[6];
  return `<button class="v-cat" data-cat="${c.id}" aria-pressed="${S.f.cats.has(c.id)}"><span class="v-ct" style="background:${T[0]}">${inner}</span><span class="v-cn">${c.name}</span></button>`;
};

/* ---------- nav ---------- */
function setTab(t) {
  S.tab = t;
  $$(".tab").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === t));
  $$("main .screen").forEach((s) => (s.hidden = s.id !== t));
  $(".statusbar") && $(".statusbar").classList.remove("light");
}
window.push = function (key) { __push(key); if (key === "meetings") $("#dock").classList.remove("away"); };
window.pop = function () { __pop(); if (S.stack[S.stack.length - 1] === "meetings") $("#dock").classList.remove("away"); };
/* real versions live in v5.js, which loads after this file; v4 boots first */
function renderManage() {}
function renderNotifs() {}
function renderAll() {
  const keep = ["city", "plans", "friends", "profile", "notifs", "detail", "meetings", "manage"].map((id) => { const el = $("#" + id), y = el.scrollTop; return () => (el.scrollTop = y); });
  renderCity(); renderMap(); renderPlans(); renderFriends(); renderProfile(); renderNotifs(); renderMeetings(); renderManage();
  const top = [...S.stack].reverse().find((k) => k.startsWith("m:")); if (top) renderDetail(top.slice(2));
  keep.forEach((k) => k());
}

/* ---------- city ---------- */
function nCard(m) {
  const st = status(m), n = freeSeats(m);
  return `<article class="v-card" data-open="${m.id}" role="button" tabindex="0" aria-label="${esc(m.title)}">
    <div class="vc-img">${imgOf(m)}<i class="vc-top"></i>
      <div class="n-chips"><span>${esc(CAT[m.cat].name)}</span><span>${st === "in" ? "Ты идёшь" : m.s}</span></div>
      <button class="n-heart" data-save="${m.id}" aria-label="В избранное">${di("heart", 24)}</button></div>
    <div class="vc-b"><h3>${esc(m.title)}</h3><div class="vc-r">${avStack(goingList(m), 26)}<span>${seatsWord(n)}</span></div></div></article>`;
}
function nRow(m) {
  return `<button class="n-lrow" data-open="${m.id}"><span class="n-th">${imgOf(m)}</span><span class="n-lt"><b>${esc(m.title)}</b><small>${dayLabel(m)} ${m.s} · ${m.district}</small></span>${di("chevr", 22, 2, "color:#B79FB4")}</button>`;
}
function renderCity() {
  const list = filtered(), near = list.filter((m) => m.day === "today").sort(byTime), later = list.filter((m) => m.day !== "today").sort(byTime);
  const unread = S.notifs.filter((n) => n.unread).length;
  $("#city").innerHTML = `<div class="n-page">
    <header class="n-head"><span class="n-logo"><img src="photos/logo-mark.png" alt="Ты с нами?"></span>
      <button class="n-city" data-act="city-pick">Алматы ${di("chevd", 18, 2.4)}</button><span class="grow"></span>
      <button class="n-ib" data-act="notifs" aria-label="Уведомления">${di("bell", 24)}${unread ? '<i class="n-dot"></i>' : ""}</button>
      <button class="n-me" data-act="profile" aria-label="Профиль"><img src="photos/girl.jpg" alt="Дана"></button></header>
    <section class="n-hero">${HERO_SVG}<h1>Начни жить уже<br>сегодня</h1><button class="n-cta" data-act="create">${di("plus", 22)}Создать встречу</button></section>
    <h2 class="n-h2">Чем займёмся?</h2>
    <div class="v-cats">${CATS.map(catTile).join("")}<span style="flex:0 0 8px"></span></div>
    ${near.length ? `<div class="v-sech"><h2 class="n-h2">Ближайшие встречи</h2><button class="v-all" data-act="meetings">все${di("chevr", 18, 2)}</button></div><div class="v-hs">${near.map(nCard).join("")}</div>` : ""}
    ${later.length ? `<h2 class="n-h2 mt">Дальше</h2><div class="n-list">${later.map(nRow).join("")}</div>` : ""}
    ${!list.length ? `<div class="empty"><b>Ничего не нашли</b>Смягчите фильтры или позовите компанию сами.<br><br><button class="btn btn-tinted" data-act="reset">Сбросить фильтры</button></div>` : ""}
    <div class="spacer"></div></div>`;
}

/* ---------- meetings: смотреть все ---------- */
S.mq = "all";
const MQ = [["all", "Все"], ["mount", "Горы"], ["brunch", "Завтраки"], ["bar", "Бары"], ["sport", "Спорт"]];
function bigCard(m) {
  const n = freeSeats(m);
  return `<article class="v-big" data-open="${m.id}" role="button" tabindex="0"><div class="vb-img">${imgOf(m)}<i class="vc-top"></i><button class="vb-heart" data-save="${m.id}" aria-label="В избранное">${di("heart", 26)}</button></div>
    <div class="vb-b"><div class="vb-t"><h3>${esc(m.title)}</h3><div>${di("n-plans", 18)}<span>${dayLabel(m)} · ${m.s}</span></div><div>${di("users", 18)}<span>${n ? seatsWord(n) + " свободно" : "Мест нет"}</span></div></div>${avStack(goingList(m), 30, "#fff", 12)}</div></article>`;
}
function renderMeetings() {
  const list = (S.mfr ? friendMeets() : filtered().sort(byTime)).filter((m) => S.mq === "all" || m.cat === S.mq);
  $("#meetings").innerHTML = `<div class="v-page">
    <header class="vm-head"><h1>${S.mfr ? "Встречи друзей" : "Встречи"}</h1><button class="n-ib" data-act="msearch" aria-label="Поиск">${di("search", 24)}</button></header>
    <div class="vm-chips"><div>${MQ.map(([v, l]) => `<button data-mq="${v}" aria-pressed="${S.mq === v}">${l}</button>`).join("")}</div><button class="n-ib sm" data-act="filters" aria-label="Фильтры">${di("sliders", 20)}</button></div>
    <div class="vm-list">${list.map(bigCard).join("") || `<div class="empty"><b>Ничего не нашли</b>Выбери другую категорию.</div>`}</div>
    <div class="spacer"></div></div>`;
}

/* ---------- map ---------- */
function pinHtml(g, sel) {
  const m = g[0], p = mphoto(m), s = sel ? " sel" : "";
  if (g.length > 1) return `<button class="pin wide${s}" data-pin="${m.id}" style="left:${m.pin[0]}px;top:${m.pin[1]}px" aria-label="${esc(m.title)}">${di(CATI[m.cat], 24)}<span class="cnt">${g.length}</span></button>`;
  if (p) return `<button class="pin ph${s}" data-pin="${m.id}" style="left:${m.pin[0]}px;top:${m.pin[1]}px" aria-label="${esc(m.title)}"><span class="pi"><img src="photos/${p[0]}" alt="" style="object-position:${p[1]}"></span></button>`;
  return `<button class="pin${s}" data-pin="${m.id}" style="left:${m.pin[0]}px;top:${m.pin[1]}px" aria-label="${esc(m.title)}">${di(CATI[m.cat], 22)}</button>`;
}
function renderMap() {
  const list = filtered(), groups = pinGroups(list);
  const selGroup = groups.find((g) => g.some((m) => m.id === S.map.sel)) || groups[0] || [];
  const district = selGroup[0] ? selGroup[0].district : "Алматы";
  const cnt = list.filter((m) => m.district === district).length;
  const showing = S.map.open ? list : selGroup;
  const f = S.f;
  const chips = [["all", "Все", f.when === "any" && f.who === "all", `data-mall="1"`], ["today", "Сегодня", f.when === "today", `data-when="today"`], ["weekend", "Выходные", f.when === "weekend", `data-when="weekend"`], ["m", "Мужчины", f.who === "m", `data-who="${f.who === "m" ? "all" : "m"}"`], ["f", "Женщины", f.who === "f", `data-who="${f.who === "f" ? "all" : "f"}"`]];
  $("#map").innerHTML = `
    <div class="mapwrap" id="mapwrap" style="transform:translate(${S.map.x}px,${S.map.y}px)">${mapSvg()}
      ${groups.map((g) => pinHtml(g, g.some((x) => x.id === S.map.sel))).join("")}
      <i class="me-dot" style="left:400px;top:590px"></i></div>
    <div class="mapui"><div class="searchrow"><label class="search">${di("search", 24)}<input id="q" type="search" placeholder="Район, место или занятие" value="${esc(S.f.q)}" aria-label="Поиск"></label>
      <button class="mapib" data-act="filters" aria-label="Фильтры">${di("sliders", 24)}${filterCount() ? '<i class="badge"></i>' : ""}</button></div>
      <div class="chips mapchips">${chips.map(([, l, on, attr]) => `<button class="chip" ${attr} aria-pressed="${on}">${l}</button>`).join("")}</div></div>
    <div class="mbottom">${S.map.open ? "" : `<button class="locate" data-act="locate" aria-label="Моё местоположение">${di("locate", 24)}</button>`}
    <section class="msheet" style="height:${S.map.open ? "min(600px, 72dvh)" : "auto"}"><div class="gr"></div>
      <div class="hd"><div><h2>${district === "Алматы" ? "Алматы" : district + " район"}</h2><span>${cnt} ${plural(cnt, "встреча", "встречи", "встреч")}${S.f.when === "today" ? " сегодня" : ""}</span></div><button class="textbtn" data-act="maplist">${S.map.open ? "Картой" : "Списком"}</button></div>
      <div class="scroll">${S.map.open
        ? `<div class="n-list" style="padding:0 20px">${showing.map(nRow).join("")}</div>`
        : `<div class="minicards">${showing.map((m) => `<button class="mini ${m.id === S.map.sel ? "sel" : ""}" data-open="${m.id}"><span class="mi-img">${imgOf(m)}</span><span class="mi-tx"><span class="mi-pill">${seatsText(freeSeats(m))}</span><span class="t">${esc(m.title)}</span><span class="s">${esc(who(m.host).name)} · ${m.s}</span></span></button>`).join("")}${!showing.length ? '<p class="footnote">Нет встреч по этим фильтрам.</p>' : ""}</div>`}
      </div></section></div>`;
  bindMapDrag();
}

/* ---------- plans ---------- */
const reqCount = (m) => SVC.counts(m.id).requests;
const shortDate = (m) => { const [d, mo] = m.date.split(" "); return `${d} ${mo.slice(0, 3)}`; };
const dateGroup = (m) => (m.day === "today" ? "Сегодня" : m.day === "tomorrow" ? "Завтра" : m.day === "past" ? m.date : `${m.date.startsWith("19") ? "Суббота" : "Воскресенье"}, ${m.date}`);
function pcCompact(m, tab) {
  const st = status(m), g = goingList(m), recap = tab !== "arch" && m.day === "past" && isMine(m);
  return `<article class="v-pc" data-open="${m.id}" role="button" tabindex="0"><span class="pc-th">${imgOf(m)}</span><div class="pc-tx"><b>${esc(m.title)}</b><span class="pc-s"><em>${m.s}</em> · ${m.district}${m.day === "weekend" || tab === "arch" ? "" : ""}</span>
    ${recap ? `<button class="pc-rc" data-recap="${m.id}">Создать Recap ›</button>` : `<span class="pc-a">${avStack(g, 20, "#fff", 11, 3)}${moreN(m)}${st === "wait" ? '<span class="pc-wait">Ждём ответа</span>' : st === "queue" ? `<span class="pc-wait">В очереди · ${ordinal(SVC.queuePosition(m.id, "me"))}</span>` : ""}</span>`}</div></article>`;
}
function pcFeature(m, tab) {
  const g = goingList(m), reqs = reqCount(m), left = freeSeats(m);
  const when = tab === "arch" ? `${shortDate(m)} · ${m.s}` : `${dayLabel(m)} · ${m.s}`;
  const sub = tab === "host" ? m.district : tab === "arch" ? m.district : m.point;
  const btn = tab === "going" ? `<button class="pf-btn" data-act="chat">Чат встречи</button>` : tab === "host" ? `<button class="pf-btn" data-manage="${m.id}:${reqs ? "requests" : "going"}">${reqs ? "Открыть заявки" : "Участники"}</button>` : `<button class="pf-btn" data-recap="${m.id}">Создать Recap</button>`;
  return `<article class="v-pf"><div class="pf-img" data-open="${m.id}">${imgOf(m)}${tab === "host" && reqs ? `<span class="pf-badge">${reqs} ${plural(reqs, "заявка", "заявки", "заявок")}</span>` : ""}</div>
    <div class="pf-b"><span class="pf-d">${when}</span><h2 data-open="${m.id}">${esc(m.title)}</h2><span class="pf-s">${esc(sub)}</span>${tab === "host" ? `<span class="pf-seats">${di("users", 18, 1.8)}${left ? "Свободно " + seatsWord(left) : "Мест нет"}</span>` : ""}<div class="pf-av">${avStack(g, 24, "#fff", 11, 3)}${moreN(m)}</div>${btn}
      ${tab === "host" ? `<div class="pf-links"><button data-act="chat">${di("chat", 20)}Чат в WhatsApp</button><button data-share="${m.id}">${di("link", 20)}Позвать друга</button></div>` : ""}</div></article>`;
}
function renderPlans() {
  const going = all().filter((m) => m.day !== "past" && !isMine(m) && ["in", "wait", "queue"].includes(status(m))).sort(byTime);
  const host = all().filter((m) => m.day !== "past" && isMine(m)).sort(byTime);
  const pastMine = all().filter((m) => m.day === "past" && isMine(m));
  const arch = all().filter((m) => m.day === "past").sort((a, b) => (isMine(b) - isMine(a)));
  const tab = S.seg;
  let feat = null, rest = [];
  if (tab === "going") { feat = going.find((m) => status(m) === "in") || going[0]; rest = going.filter((m) => m !== feat); }
  else if (tab === "host") { feat = host[0]; rest = host.slice(1).concat(pastMine); }
  else { feat = arch[0]; rest = arch.slice(1); }
  const groups = []; rest.forEach((m) => { const k = dateGroup(m); let g = groups.find((x) => x[0] === k); if (!g) groups.push((g = [k, []])); g[1].push(m); });
  $("#plans").innerHTML = `<div class="v-page">
    <h1 class="v-h1">Планы</h1>
    <div class="seg3" role="group" aria-label="Мои планы">${[["going", "Я иду"], ["host", "Я собираю"], ["arch", "Архив"]].map(([v, l]) => `<button data-pseg="${v}" aria-pressed="${tab === v}">${l}</button>`).join("")}</div>
    ${feat ? pcFeature(feat, tab) : ""}
    ${groups.map(([k, ms]) => `<div class="v-grp"><span>${tab === "host" && ms[0].day === "past" ? "Вчера" : k}</span>${ms.map((m) => pcCompact(m, tab)).join("")}</div>`).join("")}
    ${!feat ? `<div class="empty"><b>${tab === "host" ? "Ты пока никого не звал" : "Пока пусто"}</b>${tab === "host" ? "Позови компанию на то, что любишь." : "Выбери встречу в городе и нажми «Я с вами»."}<br><br><button class="btn btn-primary" data-act="${tab === "host" ? "create" : "tocity"}">${tab === "host" ? "Позвать компанию" : "Смотреть встречи"}</button></div>` : ""}
    <div class="spacer"></div></div>`;
}

/* ---------- friends (Claude Design: Friends / FriendsEmpty) ---------- */
S.mfr = false; /* «Все встречи друзей» mode of the meetings screen */
const isFriend = (id) => S.follow.has(id);
const friendsIn = (m) => SVC.goingIds(m.id).filter(isFriend);
const friendMeets = () => all().filter((m) => m.day !== "past" && !isMine(m) && SVC.canView("me", m.id) && friendsIn(m).length).sort(byTime);
const peopleIn = (m) => SVC.goingIds(m.id).filter((id) => id !== "me" && id !== "drop" && who(id));
const recMeets = () => all().filter((m) => m.day !== "past" && !isMine(m) && status(m) === "none" && SVC.canView("me", m.id) && freeSeats(m) > 0 && peopleIn(m).length)
  .sort((x, y) => goingList(y).length - goingList(x).length || byTime(x, y)).slice(0, 2);
/* «Данияр и 2 друга идут» / «Тимур идёт»; word = [1, 2-4, 5+] */
const goesText = (ids, w) => { const n = ids.length - 1, nm = who(ids[0]).name; return n < 1 ? `${nm} идёт` : `${nm} и ${n} ${plural(n, w[0], w[1], w[2])} идут`; };
const FRIEND_W = ["друг", "друга", "друзей"], PEOPLE_W = ["человек", "человека", "человек"];
const miniAvs = (ids) => `<span class="fr-avs" aria-hidden="true">${ids.slice(0, 3).map((id) => `<b style="background:${who(id).tone}">${esc(who(id).name[0])}</b>`).join("")}</span>`;
function frCard(m, ids, w) {
  const st = status(m);
  const act = st === "in" ? `<span class="fr-in">${di("check", 16, 2.2, "color:#BF3F1B")}Ты идёшь</span>`
    : st === "wait" ? `<span class="fr-in">Ждём ответа</span>`
    : st === "queue" ? `<span class="fr-in">В очереди</span>`
    : st === "out" ? `<span class="fr-in">Недоступно</span>`
    : freeSeats(m) || m.approvalRequired ? `<button class="fr-go" data-going="${m.id}" aria-label="Иду: ${esc(m.title)}">Иду</button>` : `<button class="fr-go wide" data-going="${m.id}" aria-label="Встать в очередь: ${esc(m.title)}">В очередь</button>`;
  return `<article class="fr-card" data-open="${m.id}" role="button" tabindex="0" aria-label="${esc(m.title)}">
    <div class="fr-top"><span class="fr-th">${imgOf(m)}</span><div class="fr-tx"><b>${esc(m.title)}</b><span><em>${dayLabel(m)} · ${m.s}</em> · ${esc(m.district)}</span></div>${act}</div>
    <div class="fr-who">${miniAvs(ids)}<span>${esc(goesText(ids, w))}</span></div></article>`;
}
const FR_ART = `<svg width="132" height="88" viewBox="0 0 132 88" aria-hidden="true"><circle cx="66" cy="44" r="40" fill="#FFF0DF"/><circle cx="50" cy="46" r="22" fill="#FFC4B5"/><circle cx="82" cy="46" r="22" fill="#D4C3F4" stroke="#FFFCF8" stroke-width="3"/><g fill="#511A4E"><circle cx="43" cy="42" r="2.2"/><circle cx="57" cy="42" r="2.2"/><circle cx="75" cy="42" r="2.2"/><circle cx="89" cy="42" r="2.2"/></g><g fill="none" stroke="#511A4E" stroke-width="2" stroke-linecap="round"><path d="M44 52q6 5 12 0"/><path d="M76 52q6 5 12 0"/></g><circle cx="108" cy="22" r="6" fill="#FF7456"/><circle cx="20" cy="64" r="4" fill="#FFD36B"/></svg>`;
function renderFriends() {
  const ids = Object.keys(PEOPLE).filter((id) => id !== "me" && id !== "drop");
  const fm = friendMeets(), empty = !S.follow.size || !fm.length;
  let top;
  if (!empty) {
    top = `<section class="fr-sec"><h2>Куда идут друзья</h2><div class="fr-list">${fm.slice(0, 3).map((m) => frCard(m, friendsIn(m), FRIEND_W)).join("")}</div>
      <button class="fr-all" data-act="friendmeets">Все встречи друзей${di("chevr", 18, 2.2)}</button></section>`;
  } else {
    const rec = recMeets();
    top = `<section class="fr-empty">${FR_ART}<h2>Пока здесь тихо</h2><p>Подпишись на людей, чтобы видеть, куда они идут</p><button class="fr-find" data-act="findpeople">Найти людей</button></section>
      ${rec.length ? `<section class="fr-sec"><h2>Рекомендуем встречи</h2><div class="fr-list">${rec.map((m) => frCard(m, peopleIn(m), PEOPLE_W)).join("")}</div></section>` : ""}`;
  }
  const q = S.pq.trim().toLowerCase();
  let list = S.pf === "subs" ? ids.filter((id) => S.follow.has(id)) : S.pf === "fol" ? [...S.followers] : ids.filter((id) => !S.follow.has(id));
  if (q) list = list.filter((id) => (who(id).full + " " + who(id).bio).toLowerCase().includes(q));
  const none = { rec: ["Вы подписаны на всех", "Новые люди появятся здесь."], subs: ["Вы пока ни на кого не подписаны", "Найдите людей во вкладке «Рекомендуем»."], fol: ["Пока нет подписчиков", "Позовите друзей на встречу, и они подпишутся."] }[S.pf];
  let inner;
  if (S.pf === "rec" && !q) {
    const a = list.filter((id) => S.followers.has(id)), b = list.filter((id) => !S.followers.has(id));
    inner = (a.length ? `<div class="v-grp"><span>Подписаны на тебя</span>${a.map(personRow).join("")}</div>` : "") + (b.length ? `<div class="v-grp"><span>Могут быть интересны</span>${b.map(personRow).join("")}</div>` : "");
  } else inner = list.length ? `<div class="v-grp">${list.map(personRow).join("")}</div>` : "";
  $("#friends").innerHTML = `<div class="fr-page">
    <header class="fr-head"><h1>Друзья</h1><button class="fr-sb" data-act="friendsearch" aria-label="Поиск"><span>${di("search", 22)}</span></button></header>
    ${top}
    <section class="fr-sec" id="fr-people"><h2>Люди</h2>
      <label class="fr-search">${di("search", 22)}<input id="pq" type="search" placeholder="Найти человека" value="${esc(S.pq)}" aria-label="Поиск людей"></label>
      <div class="seg3" role="group" aria-label="Список">${[["rec", "Рекомендуем"], ["subs", "Подписки"], ["fol", "Подписчики"]].map(([v, l]) => `<button data-pf="${v}" aria-pressed="${S.pf === v}">${l}</button>`).join("")}</div>
      ${inner || `<div class="empty"><b>${q ? "Никого не нашли" : none[0]}</b>${q ? "Попробуйте другое имя." : none[1]}</div>`}</section>
    <div class="spacer"></div></div>`;
}
function personRow(id) {
  const p = who(id), me = S.follow.has(id);
  return `<article class="v-pr"><span class="pr-av" style="background:${p.tone}">${esc(p.name[0])}</span><div class="pr-tx"><b>${esc(p.name)}</b><span>${esc(p.bio)}</span><small>${S.followers.has(id) ? (p.g === "f" ? "Подписана на вас" : "Подписан на вас") : mutualText(p.mutual)}</small></div>
    <button class="pr-btn ${me ? "on" : ""}" data-follow="${id}" aria-pressed="${me}">${me ? "Вы подписаны" : "Подписаться"}</button></article>`;
}
const imGoing = (id) => join(id); /* the server decides: going / requested / waitlisted */
function focusPeople(reset) {
  if (reset) { S.pf = "rec"; S.pq = ""; renderFriends(); }
  const sc = $("#friends"), sec = $("#fr-people"); if (!sc || !sec) return;
  sc.scrollTo({ top: sec.offsetTop - 16, behavior: "smooth" });
  const q = $("#pq"); q && q.focus({ preventScroll: true });
}

/* ---------- notifications ---------- */
/* renderNotifs: see v5.js (participation notifications) */

/* ---------- detail ---------- */
/* renderDetail: see v5.js (guest button states, organiser block) */

/* ---------- filters / create ---------- */
function buildFilters() {
  const f = S.f; const sc = $("#fbody").scrollTop;
  $("#fbody").innerHTML = `<div class="flabel">Когда</div><div class="chips wrap">${[["today", "Сегодня"], ["tomorrow", "Завтра"], ["weekend", "Выходные"]].map(([v, l]) => `<button class="chip" data-fwhen="${v}" aria-pressed="${f.when === v}">${l}</button>`).join("")}</div>
    <div class="flabel">Район</div><div class="chips wrap">${DISTRICTS.map((d) => `<button class="chip" data-fdist="${d}" aria-pressed="${d === "Весь город" ? !f.districts.size : f.districts.has(d)}">${d}</button>`).join("")}</div>
    <div class="flabel">Занятие</div><div class="chips wrap">${CATS.map((c) => `<button class="chip" data-fcat="${c.id}" aria-pressed="${f.cats.has(c.id)}">${c.name}</button>`).join("")}</div>
    <div class="flabel">Кто зовёт</div><div class="seg" role="group">${[["all", "Все"], ["m", "Мужчины"], ["f", "Женщины"]].map(([v, l]) => `<button data-fwho="${v}" aria-pressed="${f.who === v}">${l}</button>`).join("")}</div>`;
  updShow(); $("#fbody").scrollTop = sc;
}
function refreshFilters() { buildFilters(); renderCity(); renderMap(); renderMeetings(); }
/* openCreate: see v5.js (seats, approval, photo, visibility) */

/* ---------- extra actions ---------- */
document.addEventListener("click", (e) => {
  const t = e.target.closest("button, [data-open]"); if (!t) return;
  const d = t.dataset;
  if (d.mall !== undefined) { S.f.when = "any"; S.f.who = "all"; renderAll(); return; }
  if (d.mq) { S.mq = d.mq; renderMeetings(); return; }
  if (d.act === "meetings") { S.mfr = false; renderMeetings(); push("meetings"); return; }
  if (d.act === "friendmeets") { S.mfr = true; renderMeetings(); push("meetings"); return; }
  if (d.act === "friendsearch") { focusPeople(false); return; }
  if (d.act === "findpeople") { focusPeople(true); return; }
  if (d.going) { imGoing(d.going); return; }
  if (d.act === "msearch") { toast("Поиск пока не нарисован", "info"); return; }
});
renderAll(); setTab(S.tab);
(function route2() {
  const [, a, b] = location.hash.split("/");
  if (a === "meetings") push("meetings");
  if (a === "create") { closeSheets(); openCreate(); }
  if (a === "filters") { buildFilters(); }
  if (a === "host" || a === "archive" || a === "going") { S.seg = a === "host" ? "host" : a === "archive" ? "arch" : "going"; renderPlans(); setTab("plans"); }
  if (a === "people" || a === "friends") setTab("friends");
})();

/* fit the phone frame into any desktop window */
(function fit() {
  const ph = $("#phone");
  const run = () => {
    if (innerWidth <= 520) { ph.style.transform = ""; ph.style.marginBottom = ""; return; }
    const s = Math.min(1, (innerHeight - 64) / 844);
    ph.style.transformOrigin = "top center"; ph.style.transform = `scale(${s})`; ph.style.marginBottom = `${-844 * (1 - s)}px`;
  };
  addEventListener("resize", run); run();
})();

/* ---------- profile v4.1 (Claude Design: Profile / ProfileMeetings / ProfileAchievements) ---------- */
S.ptab = S.ptab || "recaps";
const P_ACH = [["route", "Первый шаг", 1], ["users", "В компании", 1], ["megaphone", "Зовущий", 1], ["bolt", "Активист"], ["mount", "Горный дух"], ["dice", "Настольный гуру"], ["paw", "С питомцем"], ["cup", "Ранняя пташка"], ["glass", "Душа компании"]];
function profMeet(m) {
  const g = goingList(m), extra = Math.max(0, g.length + (m.extra || 0) - 3);
  return `<article class="p-m" data-open="${m.id}" role="button" tabindex="0"><span class="p-mth">${imgOf(m)}</span><div class="p-mt"><b>${esc(m.title)}</b><span><em>${m.s}</em> · ${m.district}</span><span class="p-ma">${avStack(g, 20, "#fff", 11, 3)}${extra ? `<small>+${extra}</small>` : ""}</span></div></article>`;
}
function renderProfile() {
  S.ptab = S.ptab || "recaps";
  const stats = [[7 + S.created.length, "встреч"], [48, "подписчиков"], [S.follow.size + 29, "подписок"]];
  const tabs = [["recaps", "Рекапы"], ["meets", "Встречи"], ["ach", "Достижения"]];
  let body;
  if (S.ptab === "meets") {
    const list = all().filter((m) => isMine(m) || m.id === "a1").sort((a, b) => (dayOrder[a.day] - dayOrder[b.day]) || 0);
    const groups = []; list.forEach((m) => { const k = m.day === "past" && m.id !== "m10" ? m.date : dayLabel(m); let g = groups.find((x) => x[0] === k); if (!g) groups.push((g = [k, []])); g[1].push(m); });
    body = `<div class="p-groups">${groups.map(([k, ms]) => `<div class="p-grp"><span class="p-gh">${k}</span>${ms.map(profMeet).join("")}</div>`).join("")}</div>`;
  } else if (S.ptab === "ach") {
    const got = P_ACH.filter((a) => a[2]).length;
    body = `<div class="p-prog"><div><b>Получено</b><span>${got} из 15</span></div><i><u style="width:${(got / 15) * 100}%"></u></i></div>
      <div class="p-agrid">${P_ACH.map(([ic, name, ok]) => `<div class="p-ag${ok ? "" : " lk"}"><span class="p-ab">${di(ic, 30, 1.8, "color:#511A4E")}${ok ? "" : `<span class="p-lk">${di("lock", 14, 2, "color:#6B4A68")}</span>`}</span><span class="p-an">${name}</span></div>`).join("")}</div>`;
  } else {
    body = `<div class="n-recaps"><button class="n-rnew2" data-recap="m10" aria-label="Новый рекап"><span>${di("plus", 22, 2)}</span>Новый рекап</button>
      <button class="n-rthumb" data-recap="m10" aria-label="Открыть рекап Weekend 01"><span class="n-rin">${recapInner(true)}</span></button></div>`;
  }
  const stats4 = [[12, "друзей"], [48, "подписчиков"], [S.follow.size + 29, "подписок"], [7 + S.created.length, "встреч"]];
  $("#profile").innerHTML = `<div class="n-prof p2">
    <div class="n-cover"><img src="photos/mountains.jpg" alt="" style="object-position:50% 50%"><i></i></div>
    <div class="n-pnav"><button class="n-ib glass" data-act="back" aria-label="Назад">${di("back", 24)}</button><span class="grow"></span><button class="n-ib glass" data-share="" aria-label="Поделиться профилем">${di("share", 24)}</button><button class="n-ib glass" data-act="settings" aria-label="Настройки">${di("settings", 24)}</button></div>
    <div class="n-ava"><img src="photos/girl.jpg" alt="Дана"></div>
    <div class="n-pbody">
      <div class="n-id"><div><h1>Дана</h1><span class="n-sub">Живу в Алматы, люблю завтраки, горы и настолки</span></div>
        <div class="n-tags ico">${di("cup", 20)}${di("mount", 20)}${di("dice", 20)}</div></div>
      <div class="n-stats">${stats4.map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join("")}</div>
      <div class="n-acts"><button class="n-btn pri" data-act="create">Публикация</button><button class="n-btn out" data-act="edit">Редактировать</button></div>
    </div>
    <div class="p-tabs"><div role="tablist">${tabs.map(([v, l]) => `<button role="tab" data-ptab="${v}" aria-selected="${S.ptab === v}">${l}</button>`).join("")}</div></div>
    <div class="p-body">${body}</div><div class="spacer"></div></div>`;
}
document.addEventListener("click", (e) => { const t = e.target.closest("[data-ptab]"); if (!t) return; S.ptab = t.dataset.ptab; const y = $("#profile").scrollTop; renderProfile(); $("#profile").scrollTop = y; });
