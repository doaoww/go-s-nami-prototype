/* «Ты с нами?» v5: seats, approval, queue, organiser tools (Claude Design boards 18-24).
   All rules live in service.js (SVC); this file is UI only: it calls SVC and draws what comes back. Loaded after v4.js. */

/* ---------- helpers ---------- */
const MONTHS = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const ago = (ts) => { const min = Math.max(0, Math.round((Date.now() - ts) / 60000)); return min < 1 ? "сейчас" : min < 60 ? `${min} мин` : min < 1440 ? `${Math.round(min / 60)} ч` : min < 2880 ? "вчера" : `${new Date(ts).getDate()} ${MONTHS[new Date(ts).getMonth()]}`; };
const sinceDate = (ts) => `${new Date(ts).getDate()} ${MONTHS[new Date(ts).getMonth()]}`;
/* «Убрать Данияра», «Добавить Алину» */
const accName = (id) => { const n = who(id).name; return /а$/.test(n) ? n.slice(0, -1) + "у" : /я$/.test(n) ? n.slice(0, -1) + "ю" : /[йь]$/.test(n) ? n.slice(0, -1) + "я" : /[аеёиоуыэюя]$/i.test(n) ? n : n + "а"; };
const people = (n) => `${n} ${plural(n, "человек", "человека", "человек")}`;
const placesWord = (n) => `${n} ${plural(n, "место", "места", "мест")}`;
const partOf = (m, uid) => SVC.get(m.id, uid);

/* ---------- guest / organiser blocks on the meeting screen (boards 19, 20) ---------- */
function guestCard(m, st) {
  const c = SVC.counts(m.id), free = c.free;
  const card = (ico, t, s, btn) => `<div class="g-card"><div class="g-st"><span class="g-ic">${di(ico, 16, 2.2, "color:#BF3F1B")}</span><div><b>${t}</b><small>${s}</small></div></div>${btn}</div>`;
  const left = free ? `Свободно ${placesWord(free)}` : "Мест нет";
  if (st === "in") return card("bell2", "Ты идёшь", "Напомним за 2 часа до начала", `<button class="g-btn soft" data-leave="${m.id}">${di("check", 20, 2.2)}Ты идёшь</button>`);
  if (st === "queue") return card("clock", `Ты в очереди · ${ordinal(SVC.queuePosition(m.id, "me"))}`, "Если место освободится, организатор выберет из очереди", `<button class="g-btn out" data-leave="${m.id}">Выйти из очереди</button>`);
  if (st === "wait") return card("clock", "Организатор ответит скоро", "Напишем, как только он решит", `<button class="g-btn off" data-leave="${m.id}">Заявка отправлена</button>`);
  if (st === "out") {
    const removed = partOf(m, "me").status === "removed";
    return card("lock", removed ? "Организатор убрал тебя из встречи" : "Заявка не принята", "Присоединиться к этой встрече больше нельзя", `<button class="g-btn off" disabled>Недоступно</button>`);
  }
  if (m.day === "past") return card("clock", "Встреча прошла", "Посмотри, что будет дальше в городе", `<button class="g-btn off" disabled>Завершена</button>`);
  if (m.approvalRequired) return card("send", "Организатор подтверждает участников", free ? left : "Мест нет · после подтверждения встанешь в очередь", `<button class="g-btn pri" data-join="${m.id}">Отправить заявку</button>`);
  if (free) return card("users", left, `Идут ${c.going} из ${c.capacity}`, `<button class="g-btn pri" data-join="${m.id}">Присоединиться</button>`);
  return card("lock", `Встреча заполнена${c.waitlist ? " · в очереди " + people(c.waitlist) : ""}`, "Напишем, если место освободится", `<button class="g-btn pri" data-join="${m.id}">Встать в очередь</button>`);
}
function hostBlock(m) {
  const c = SVC.counts(m.id), g = SVC.goingIds(m.id);
  const row = (label, n, tab) => `<button class="h-row" data-manage="${m.id}:${tab}"><span>${label}</span><i class="h-badge${n ? "" : " zero"}">${n}</i>${di("chevr", 22, 1.8, "color:#6B4A68")}</button>`;
  return `<div class="h-blk"><h2>Участники</h2>
    <div class="h-cnt">${avStack(g.slice(-5), 32, "#FFFCF8", 13, 5)}<div><b>Идут ${c.going} из ${c.capacity}</b><small>${c.free ? "Осталось " + placesWord(c.free) : "Мест нет"}</small></div></div>
    ${row("Заявки", c.requests, "requests")}${row("Лист ожидания", c.waitlist, "queue")}</div>`;
}
function renderDetail(id) {
  const m = M(id), st = status(m), c = SVC.counts(m.id), g = goingList(m), host = who(m.host);
  const reveal = st === "in" || st === "host", dl = dayLabel(m);
  $("#detail").innerHTML = `<div class="dv-hero">${imgOf(m)}<i class="vc-top"></i>
      <div class="dv-top"><button class="dv-ib" data-act="back" aria-label="Назад">${di("back", 24)}</button><span class="grow"></span><button class="dv-ib" data-share="${m.id}" aria-label="Поделиться">${di("share", 24)}</button><button class="dv-ib" data-save="${m.id}" aria-label="В избранное">${di("heart", 24)}</button></div>
      <span class="dv-cat">${di(CATI[m.cat], 20)}${esc(CAT[m.cat].name)}</span></div>
    <main class="dv-main">
      <h1>${esc(m.title)}</h1>
      <div class="dv-host"><span class="dv-hav" style="background:${host.tone}">${esc(host.name[0])}</span><div><b>${esc(host.name)}</b><span>${m.type === "event" ? "Подборка выходных" : "Организатор · 12 встреч"}${m.visibility === "friends" ? " · для друзей" : ""}</span></div>${m.host !== "me" && m.host !== "drop" ? `<button class="dv-fol ${S.follow.has(m.host) ? "" : "pri"}" data-follow="${m.host}">${S.follow.has(m.host) ? "Вы подписаны" : "Подписаться"}</button>` : ""}</div>
      <div class="dv-info">
        <div><span class="dv-i">${di("clock", 22)}</span><div><b>${dl === "Сегодня" || dl === "Завтра" ? dl + ", " : ""}${m.date}</b><small>${m.s} — ${m.e}</small></div></div>
        <div><span class="dv-i">${di(reveal ? "pin" : "lock", 22)}</span><div><b>${reveal ? esc(m.point) : m.district + " район"}</b><small>${reveal ? m.district + " район" : "Точка сбора откроется после отклика"}</small></div></div>
        ${st === "host" ? "" : `<div><span class="dv-i">${di("users", 22)}</span><div><b>Идут ${c.going} из ${c.capacity}</b><small>${c.free ? `Свободно ${c.free} из ${c.capacity}` : "Мест нет"}</small></div>${avStack(g.slice(-3), 32, "#FFFCF8", 13)}</div>`}
      </div>
      ${st === "host" ? hostBlock(m) : ""}
      <div class="dv-about"><h2>О встрече</h2><p>${esc(m.desc)}</p></div>
      <div class="dv-links">${st === "in" ? `<button data-act="chat">Чат встречи</button>` : ""}<button data-act="report" style="color:#6B4A68">Пожаловаться</button></div>
      <div style="height:${st === "host" ? 110 : 190}px"></div></main>`;
  $("#cta").innerHTML = st === "host"
    ? `<button class="btn btn-primary btn-block" data-manage="${m.id}:${c.requests ? "requests" : "going"}">Управлять участниками</button>`
    : guestCard(m, st);
}
/* leave / withdraw: the sheet text depends on where the person is */
function openLeave(id) {
  const p = SVC.statusOf(id, "me");
  const T = { going: ["Отменить участие?", "Место освободится для других.", "Не пойду", "Остаться"], waitlisted: ["Выйти из очереди?", "Ты потеряешь своё место в очереди.", "Выйти", "Остаться"], requested: ["Отозвать заявку?", "Организатор её больше не увидит.", "Отозвать", "Оставить"] }[p];
  if (!T) return;
  S.sheetFor = id; $("#cfT").textContent = T[0]; $("#cfP").textContent = T[1]; $("#cfGo").textContent = T[2]; $("#cfNo").textContent = T[3]; openSheet("#confirm");
}

/* ---------- create a meeting (board 18) ---------- */
function photoBlock(d) {
  const pick = (label, cap) => `<label class="ph-b">${label}<input type="file" accept="image/*" ${cap ? 'capture="environment"' : ""} hidden data-cfile></label>`;
  return d.photo
    ? `<div class="ph-prev"><img src="${esc(d.photo)}" alt="Фото места"><div class="ph-act">${pick("Заменить")}<button data-cphoto="remove">Убрать</button></div></div>`
    : `<div class="ph-empty"><span class="ph-ic">${di("camera", 24)}</span><b>Добавить фото</b><small>Без фото покажем иллюстрацию занятия</small><div class="ph-btns">${pick("Камера", true)}${pick("Галерея")}</div></div>`;
}
const VIS_NOTE = { friends: "Увидят только твои друзья: те, на кого ты подписан и кто подписан на тебя. В «Городе», на «Карте» и в поиске встречи не будет.", public: "Встречу увидят все: в «Городе», на «Карте» и в поиске." };
function openCreate(pre = {}) {
  S.draft = { cat: "dog", title: "", day: "today", time: "18:00", district: "Бостандыкский", point: "", capacity: 8, approval: false, visibility: "public", photo: null, who: "all", invite: false, open: "", ...pre };
  const d = S.draft;
  $("#cbody").innerHTML = `<h1 class="c-h1">Куда зовёшь?</h1>
    <div class="chips c-cats">${CATS.map((c) => `<button class="chip accent" data-ccat="${c.id}" aria-pressed="${d.cat === c.id}">${di(CATI[c.id], 20)}${c.name}</button>`).join("")}</div>
    <label class="field input c-name"><small>Название</small><span class="row"><input id="c-title" data-f="title" type="text" maxlength="60" value="${esc(d.title)}" placeholder="Например, на прогулку со шпицем" autocomplete="off"><span class="cnt" id="c-cnt">${d.title.length}/60</span></span></label>
    <div class="fgroup">
      <button class="field" data-cexp="when"><span class="tx"><span class="a">Когда</span></span><span class="val" id="v-when"></span>${di("chevr", 20, 2)}</button>
      <div class="panel" id="p-when" hidden><div class="seg">${[["today", "Сегодня"], ["tomorrow", "Завтра"], ["weekend", "Выходные"]].map(([v, l]) => `<button data-cday="${v}" aria-pressed="${d.day === v}">${l}</button>`).join("")}</div><input class="timein" id="c-time" data-f="time" type="time" value="${d.time}" aria-label="Время"></div>
      <button class="field" data-cexp="dist"><span class="tx"><span class="a">Район</span></span><span class="val" id="v-dist"></span>${di("chevr", 20, 2)}</button>
      <div class="panel" id="p-dist" hidden><div class="chips wrap">${DISTRICTS.slice(1).map((x) => `<button class="chip" data-cdist="${x}" aria-pressed="${d.district === x}">${x}</button>`).join("")}</div></div>
      <button class="field" data-cexp="point"><span class="tx"><span class="a">Точка сбора</span><span class="b">Видна только принятым</span></span><span class="val" id="v-point"></span>${di("chevr", 20, 2)}</button>
      <div class="panel" id="p-point" hidden><label class="field input" style="padding:0;border:0"><input id="c-point" data-f="point" type="text" value="${esc(d.point)}" placeholder="Адрес или название места" autocomplete="off"></label></div>
      <div class="field"><span class="tx"><span class="a">Количество мест</span><span class="b">Всего, включая тебя</span></span><span class="stepper"><button data-cstep="-1" aria-label="Меньше мест">${di("minus", 24)}</button><output id="c-seats">${d.capacity}</output><button data-cstep="1" aria-label="Больше мест">${di("plus", 24)}</button></span></div>
      <div class="field"><span class="tx"><span class="a">Подтверждать участников</span><span class="b">Люди отправят заявку, а ты выберешь, кто идёт</span></span><button class="switch" role="switch" aria-checked="${d.approval}" aria-label="Подтверждать участников" data-capprov></button></div></div>
    <div class="flabel">Фото места · необязательно</div><div id="c-photo">${photoBlock(d)}</div>
    <div class="flabel">Кто увидит встречу</div><div class="seg" role="group" style="margin-bottom:8px">${[["friends", "Для друзей"], ["public", "Для всех"]].map(([v, l]) => `<button data-cvis="${v}" aria-pressed="${d.visibility === v}">${l}</button>`).join("")}</div>
    <p class="c-note" id="c-vnote">${VIS_NOTE[d.visibility]}</p>
    <div class="flabel">Кого зовёшь</div><div class="seg" style="margin-bottom:8px">${[["all", "Всех"], ["m", "Мужчин"], ["f", "Женщин"]].map(([v, l]) => `<button data-cwho="${v}" aria-pressed="${d.who === v}">${l}</button>`).join("")}</div>
    <div class="fgroup"><div class="field" style="min-height:64px;border:0"><span class="tx"><span class="a">Только по приглашению</span><span class="b">Не покажем в городе и на карте</span></span><button class="switch" role="switch" aria-checked="${d.invite}" aria-label="Только по приглашению" data-cinv></button></div></div>
    <button class="btn btn-primary btn-block" id="c-go" data-act="publish">Позвать компанию</button>`;
  fillCreateVals(); setGo(); openSheet("#create");
}
/* 16:9 centre crop, max 1280 px wide, JPEG: small enough to store and upload */
function compressImage(file, w = 1280, q = 0.8) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const h = Math.round((w * 9) / 16), k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k;
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      c.getContext("2d").drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, w, h);
      URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", q));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("bad image")); };
    img.src = url;
  });
}

/* ---------- «Участники» (boards 21, 21б-д, 22, 22б) ---------- */
S.manage = { id: null, tab: "going" };
const mgPerson = (id, cls = "") => `<div class="mg-av" style="background:${who(id).tone}">${esc(who(id).name[0])}</div>`;
function renderManage() {
  const m = S.manage.id && M(S.manage.id); if (!m) { $("#manage").innerHTML = ""; return; }
  const c = SVC.counts(m.id), tab = S.manage.tab, full = c.free <= 0;
  const tabs = [["going", `Идут ${c.going}`], ["requests", `Заявки ${c.requests}`], ["queue", `Очередь ${c.waitlist}`]];
  const info = (id, line) => `<div class="mg-tx"><b>${esc(who(id).name)}</b><span>${esc(who(id).bio)}</span><small>${line}</small></div>`;
  let body = "";
  if (tab === "going") {
    body = SVC.goingIds(m.id).map((id) => {
      const p = partOf(m, id), isHost = id === m.host;
      return `<article class="mg-row">${mgPerson(id)}${info(id, isHost ? "Организатор" : `Идёт с ${sinceDate(p.createdAt)}`)}${isHost ? "" : `<button class="mg-x" data-rm="${id}" aria-label="Убрать: ${esc(who(id).name)}"><span>${di("close", 20, 1.8)}</span></button>`}</article>`;
    }).join("") || `<div class="empty"><b>Пока никого</b></div>`;
  } else if (tab === "requests") {
    const ids = SVC.ids(m.id, "requested").reverse();
    body = ids.map((id) => `<article class="mg-row col"><div class="mg-r1">${mgPerson(id)}${info(id, `Хочет пойти · ${ago(partOf(m, id).createdAt)}`)}</div>
      ${full ? `<span class="mg-warn">${di("clock", 16, 1.8)}Мест нет — будет в очереди</span>` : ""}
      <div class="mg-acts"><button class="mg-yes" data-macc="${id}">Принять</button><button class="mg-no" data-mdec="${id}">Отклонить</button></div></article>`).join("") || `<div class="empty"><b>Заявок нет</b>${m.approvalRequired ? "Новые заявки появятся здесь." : "Включи «Подтверждать участников», чтобы выбирать, кто идёт."}</div>`;
  } else {
    const ids = SVC.ids(m.id, "waitlisted");
    body = (ids.length && full ? `<div class="mg-banner">${di("lock", 18, 1.8)}Освободи место, чтобы добавить человека из очереди</div>` : "") +
      (ids.map((id, i) => `<article class="mg-row q"><span class="mg-n">${i + 1}</span>${mgPerson(id)}${info(id, `В очереди · ${ago(partOf(m, id).createdAt)}`)}<button class="mg-add${full ? " off" : ""}" data-madd="${id}" ${full ? "disabled" : ""} aria-label="Добавить: ${esc(who(id).name)}">Добавить</button></article>`).join("") || `<div class="empty"><b>Очередь пуста</b>Если места закончатся, люди встанут сюда.</div>`);
  }
  $("#manage").innerHTML = `<div class="mg-page"><div class="nt-top"><button class="nt-back" data-act="back" aria-label="Назад">${di("back", 24)}</button></div>
    <h1>Участники</h1>
    <div class="mg-sub"><span class="mg-chip">${di("users", 18, 1.8)}Свободно ${c.free} из ${c.capacity}</span><span>${esc(m.title)}</span></div>
    <div class="seg3 mg-tabs" role="tablist">${tabs.map(([v, l]) => `<button role="tab" data-mtab="${v}" aria-pressed="${tab === v}">${l}</button>`).join("")}</div>
    <div class="mg-list">${body}</div><div class="spacer"></div></div>`;
}
function openManage(id, tab) { S.manage = { id, tab: tab || "going" }; renderManage(); if (S.stack[S.stack.length - 1] !== "manage") push("manage"); }
function openRemove(uid) {
  S.rmUid = uid;
  $("#rmbody").innerHTML = `<h2>Убрать ${esc(accName(uid))} из встречи?</h2><p>Человек получит уведомление. Вернуть его сможешь только ты</p>
    <div class="mg-btns"><button class="mg-danger" data-rmgo>Убрать</button><button class="mg-ghost" data-sheetclose>Отмена</button></div>`;
  openSheet("#rm");
}
function openFree(mid) {
  const m = M(mid), ids = SVC.ids(mid, "waitlisted");
  $("#freebody").innerHTML = `<div class="mg-fh"><span>${di("users", 22, 1.8)}</span><h2>Освободилось место</h2></div><p>Добавь человека из очереди</p>
    <div class="mg-fl">${ids.map((id, i) => `<div class="mg-fr"><span class="mg-n">${i + 1}</span>${mgPerson(id)}<div class="mg-tx"><b>${esc(who(id).name)}</b><small>В очереди · ${ago(partOf(m, id).createdAt)}</small></div><button class="mg-add" data-madd="${id}" data-fromsheet="1" aria-label="Добавить: ${esc(who(id).name)}">Добавить</button></div>`).join("")}</div>
    <button class="mg-ghost" data-sheetclose>Оставить место свободным</button>`;
  openSheet("#free");
}
function mgDo(r, okText, icon) { if (!r.ok) { toast(r.message, "info"); } else toast(okText, icon || "check"); renderAll(); return r; }

/* ---------- notifications (board 23) ---------- */
S.notifs.forEach((n) => { n.t0 = n.t0 || Date.now(); });
SVC.onNotify((n) => {
  if (n.to !== "me") return;
  S.notifs.unshift({ id: n.id, kind: n.kind, who: n.actorId, m: n.meetingId, t: "сейчас", unread: true, group: "today" });
  renderAll();
});
function renderNotifs() {
  const unread = S.notifs.filter((n) => n.unread).length;
  const q = (n) => `«${esc(M(n.m).title)}»`;
  const title = (n) => {
    const p = n.who && who(n.who);
    switch (n.kind) {
      case "request": return n.done ? `Ты ${n.done === "declined" ? "отклонил" : "принял"} ${esc(accName(n.who))} на ${q(n)}` : `${esc(p.name)} хочет пойти на ${q(n)}`;
      case "accepted": return `Тебя приняли на встречу ${q(n)}`;
      case "queued": return `Мест нет: ты в очереди на ${q(n)}`;
      case "declined": return `Заявка на ${q(n)} не принята`;
      case "promoted": return `Освободилось место. Ты идёшь на ${q(n)}`;
      case "removed": return `Организатор убрал тебя из встречи ${q(n)}`;
      case "seat_freed": return `Освободилось место на ${q(n)}`;
      case "reminder": return "Через 2 часа начало";
      case "achievement": return "Новое достижение";
      case "drop": return "Weekend Drop";
      case "follow": return `${esc(p.name)} подписал${p.g === "f" ? "ась" : "ся"} на тебя`;
      default: return n.text || "";
    }
  };
  const sub = (n) => {
    const m = n.m && M(n.m);
    if (n.kind === "reminder") return `«${esc(m.title)}» в ${m.s} · ${n.t}`;
    if (n.kind === "achievement") return `«Первый шаг» · ${n.t}`;
    if (n.kind === "drop") return `7 планов на выходные в Алматы · ${n.t}`;
    if (n.kind === "seat_freed" && SVC.counts(n.m).waitlist) return `В очереди ${people(SVC.counts(n.m).waitlist)} · ${n.t}`;
    return n.t;
  };
  const IC = { accepted: ["check", "#FFE3DA"], queued: ["clock", "#FFF0DF"], declined: ["bell2", "#D4C3F4"], promoted: ["users", "#FFD36B"], removed: ["bell2", "#D4C3F4"], seat_freed: ["users", "#FFD36B"] };
  const icon = (n) => IC[n.kind] ? `<span class="nt-ic" style="background:${IC[n.kind][1]}">${di(IC[n.kind][0], 22)}</span>`
    : n.who ? `<span class="nt-ic" style="background:${who(n.who).tone};font-weight:600;font-size:17px">${esc(who(n.who).name[0])}</span>`
    : n.kind === "reminder" ? `<span class="nt-ic" style="background:#FFC4B5">${di("bell2", 22)}</span>`
    : n.kind === "achievement" ? `<span class="nt-ic" style="background:#FFE3DA">${di("route", 22)}</span>` : `<span class="nt-ic sq"><img src="photos/logo-mark.png" alt=""></span>`;
  const acts = (n) => n.kind === "request" && !n.done ? `<div class="nt-acts"><button class="nt-yes" data-nreq="${n.id}:yes">Принять</button><button class="nt-no" data-nreq="${n.id}:no">Отклонить</button></div>`
    : n.kind === "seat_freed" ? `<div class="nt-acts"><button class="nt-yes" data-manage="${n.m}:queue">Открыть очередь</button></div>`
    : n.kind === "follow" ? `<div class="nt-acts"><button class="nt-no" data-follow="${n.who}" style="color:#BF3F1B">${S.follow.has(n.who) ? "Вы подписаны" : "Подписаться в ответ"}</button></div>` : "";
  /* a request is "done" as soon as the participation is no longer "requested" (it may have been handled elsewhere) */
  S.notifs.forEach((n) => { if (n.kind === "request") { const p = SVC.statusOf(n.m, n.who); n.done = p === "requested" ? null : p === "declined" ? "declined" : "accepted"; } });
  const grp = (g, label) => { const l = S.notifs.filter((n) => n.group === g); return l.length ? `<div class="nt-g"><span>${label}</span>${l.map((n) => `<div class="nt ${n.unread ? "un" : ""}">${icon(n)}<div class="nt-b"><b>${title(n)}</b><small>${sub(n)}</small>${acts(n)}</div>${n.unread ? '<i class="nt-dot" aria-label="Непрочитано"></i>' : ""}</div>`).join("")}</div>` : ""; };
  $("#notifs").innerHTML = `<div class="nt-page"><div class="nt-top"><button class="nt-back" data-act="back" aria-label="Назад">${di("back", 24)}</button><button class="nt-all" data-act="readall">Прочитать все</button></div>
    <h1>Уведомления</h1><span class="nt-cnt">${unread ? `${unread} ${plural(unread, "новое", "новых", "новых")}` : "Всё прочитано"}</span>
    <div class="nt-groups">${grp("today", "Сегодня")}${grp("yday", "Вчера")}${grp("earlier", "Раньше")}</div><div class="spacer"></div></div>`;
}

/* demo only: some time after publishing, a real person (through the same service) asks to join, so the request flow can be seen end to end */
function simulateRequest(mid) {
  setTimeout(() => {
    const m = M(mid); if (!m) return;
    const pool = m.visibility === "friends" ? ["zhenya", "artur"] : ["damir", "zarina", "ruslan", "aiya"];
    for (const u of pool) if (SVC.join(u, mid).ok) break;
  }, 6000);
}

/* ---------- events ---------- */
document.addEventListener("click", (e) => {
  const t = e.target.closest("button"); if (!t) return;
  const d = t.dataset, host = S.manage.id;
  if (d.manage) { const [id, tab] = d.manage.split(":"); openManage(id, tab); return; }
  if (d.mtab) { S.manage.tab = d.mtab; const y = $("#manage").scrollTop; renderManage(); $("#manage").scrollTop = y; return; }
  if (d.rm) { openRemove(d.rm); return; }
  if (t.hasAttribute("data-rmgo")) {
    const uid = S.rmUid, r = SVC.remove("me", host, uid); closeSheets(); renderAll();
    if (!r.ok) { toast(r.message, "info"); return; }
    if (r.queue.length) setTimeout(() => openFree(host), 250); else toast(`${who(uid).name} убран из встречи`, "check");
    return;
  }
  if (d.macc) { const r = SVC.accept("me", host, d.macc); mgDo(r, r.status === "going" ? `${who(d.macc).name} в твоей компании` : "Мест нет. Человек в очереди", r.status === "going" ? "check" : "clock"); return; }
  if (d.mdec) { mgDo(SVC.decline("me", host, d.mdec), "Заявка отклонена", "x"); return; }
  if (d.madd) { const r = SVC.addFromQueue("me", host, d.madd); if (d.fromsheet) closeSheets(); mgDo(r, `${who(d.madd).name} добавлен${who(d.madd).g === "f" ? "а" : ""} во встречу`); return; }
  /* create sheet */
  if (t.hasAttribute("data-capprov")) { S.draft.approval = !S.draft.approval; t.setAttribute("aria-checked", S.draft.approval); return; }
  if (d.cvis) { S.draft.visibility = d.cvis; $$("[data-cvis]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.cvis === d.cvis)); $("#c-vnote").textContent = VIS_NOTE[d.cvis]; return; }
  if (d.cphoto === "remove") { S.draft.photo = null; $("#c-photo").innerHTML = photoBlock(S.draft); return; }
});
document.addEventListener("change", async (e) => {
  if (!e.target.matches("[data-cfile]")) return;
  const f = e.target.files && e.target.files[0]; if (!f) return;
  try { S.draft.photo = await compressImage(f); $("#c-photo").innerHTML = photoBlock(S.draft); }
  catch { toast("Не удалось открыть фото", "info"); }
});
(function route3() {
  const [, a, b] = location.hash.split("/");
  if (a === "manage" && M(b)) openManage(b, location.hash.split("/")[3] || "going");
})();
renderAll();
