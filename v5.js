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
  const gate = SVC.view("me", id);
  if (!gate.ok) { /* direct link to a closed meeting (or one that does not exist) */
    $("#detail").innerHTML = `<div class="dv-gone"><button class="nt-back" data-act="back" aria-label="Назад">${di("back", 24)}</button>
      <div class="dv-gone-b"><span class="dv-gone-i">${di("lock", 28, 1.8)}</span><h1>${gate.message}</h1><p>Она закрыта для тебя или её больше нет.</p><button class="btn btn-primary" data-act="tocity">Смотреть встречи в городе</button></div></div>`;
    $("#cta").innerHTML = ""; return;
  }
  const m = M(id), st = status(m), c = SVC.counts(m.id), g = goingList(m), host = who(m.host);
  const reveal = st === "in" || st === "host", dl = dayLabel(m);
  $("#detail").innerHTML = `<div class="dv-hero">${imgOf(m)}<i class="vc-top"></i>
      <div class="dv-top"><button class="dv-ib" data-act="back" aria-label="Назад">${di("back", 24)}</button><span class="grow"></span><button class="dv-ib" data-share="${m.id}" aria-label="Поделиться">${di("share", 24)}</button><button class="dv-ib" data-save="${m.id}" aria-label="В избранное">${di("heart", 24)}</button></div>
      <span class="dv-cat">${di(CATI[m.cat], 20)}${esc(CAT[m.cat].name)}</span>${m.visibility === "friends" ? `<span class="dv-vis">${di("lock", 16, 2)}Для друзей</span>` : ""}</div>
    <main class="dv-main">
      <h1>${esc(m.title)}</h1>
      <div class="dv-host"><span class="dv-hav" style="background:${host.tone}">${esc(host.name[0])}</span><div><b>${esc(host.name)}</b><span>${m.type === "event" ? "Подборка выходных" : "Организатор · 12 встреч"}</span></div>${m.host !== "me" && m.host !== "drop" ? `<button class="dv-fol ${S.follow.has(m.host) ? "" : "pri"}" data-follow="${m.host}">${S.follow.has(m.host) ? "Вы подписаны" : "Подписаться"}</button>` : ""}</div>
      <div class="dv-info">
        <div><span class="dv-i">${di("clock", 22)}</span><div><b>${dl === "Сегодня" || dl === "Завтра" ? dl + ", " : ""}${m.date}</b><small>${m.s} — ${m.e}</small></div></div>
        <div><span class="dv-i">${di(reveal ? "pin" : "lock", 22)}</span><div><b>${reveal ? esc(m.point) : m.district + " район"}</b><small>${reveal ? m.district + " район" : "Точка сбора откроется после отклика"}</small></div></div>
        ${st === "host" ? "" : `<div><span class="dv-i">${di("users", 22)}</span><div><b>Идут ${c.going} из ${c.capacity}</b><small>${c.free ? `Свободно ${c.free} из ${c.capacity}` : "Мест нет"}</small></div>${avStack(g.slice(-3), 32, "#FFFCF8", 13)}</div>`}
      </div>
      ${st === "host" ? hostBlock(m) : ""}
      <div class="dv-about"><h2>О встрече</h2><p>${esc(m.desc)}</p></div>
      <div class="dv-links">${st === "in" ? `<button data-act="chat">Чат встречи</button>` : ""}${st === "host" && m.day !== "past" ? `<button data-edit="${m.id}">Редактировать</button>` : ""}<button data-act="report" style="color:#6B4A68">Пожаловаться</button></div>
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

/* ---------- meeting photo (boards 18, 18б) ---------- */
/* A "holder" is any object with a .photo: the new-meeting draft (S.draft) or the edit form (S.edit).
   photo = null | { status: "preparing" | "uploading" | "ready" | "error", preview, url, id, blob, error, old, token } */
const HOLDERS = { draft: { get: () => S.draft, box: "#c-photo", after: () => setGo() }, edit: { get: () => S.edit, box: "#e-photo", after: () => setEditGo() } };
let PH_SEQ = 0, PH_TARGET = "draft";
const phBusy = (h) => !!h && !!h.photo && (h.photo.status === "preparing" || h.photo.status === "uploading");
const photoUrlOf = (h) => (h && h.photo && h.photo.status === "ready" ? h.photo.url : null);
const photoIdOf = (h) => (h && h.photo && h.photo.status === "ready" ? h.photo.id || null : null);
function photoBlock(h, name) {
  const p = h.photo;
  if (!p) return `<button class="ph-empty" data-phopen="${name}"><span class="ph-ic">${di("camera", 24)}</span><b>Добавить фото</b><small>Необязательно. Без фото покажем иллюстрацию занятия</small></button>`;
  const img = p.preview || p.url, busy = p.status === "preparing" || p.status === "uploading";
  const cover = `<div class="ph-prev">${img ? `<img src="${esc(img)}" alt="Фото места">` : ""}`;
  if (busy) return `${cover}<div class="ph-ov"><i class="ph-spin" role="progressbar" aria-label="Загрузка"></i><span>${p.status === "preparing" ? "Готовим фото…" : "Загружаем фото…"}</span></div></div>`;
  if (p.status === "error") return `${cover}<div class="ph-ov err"><span>${esc(p.error)}</span><div class="ph-eb"><button data-phretry="${name}">Повторить</button><button data-phremove="${name}">Убрать</button></div></div></div>`;
  return `${cover}<i class="ph-grad"></i><button class="ph-rb" style="right:60px" data-phopen="${name}" aria-label="Заменить фото">${di("pencil", 22, 2)}</button><button class="ph-rb" data-phremove="${name}" aria-label="Убрать фото">${di("close", 22, 2)}</button></div>
    <div class="ph-cap"><span class="ph-th"><img src="${esc(img)}" alt=""></span><span>Так фото будет выглядеть в карточке</span></div>`;
}
function drawPhoto(name) { const c = HOLDERS[name], box = $(c.box); if (box) box.innerHTML = photoBlock(c.get(), name); c.after(); }
async function uploadBlob(name, blob, preview, token) {
  const h = HOLDERS[name].get();
  try {
    const up = await Photos.store.upload(blob);
    if (!h.photo || h.photo.token !== token) { Photos.store.remove(up.id); return; } /* removed or replaced while uploading */
    const old = h.photo.old; h.photo = { status: "ready", url: up.url, id: up.id, preview };
    if (old && old.id && name === "draft") Photos.store.remove(old.id); /* «Заменить»: the old file goes only after the new one is up (in the edit form: on «Сохранить») */
  } catch (e) {
    if (h.photo && h.photo.token === token) h.photo = Object.assign({}, h.photo, { status: "error", error: e.message || "Не получилось загрузить фото" });
  }
  drawPhoto(name);
}
async function pickPhoto(name, file) {
  const h = HOLDERS[name].get(), prev = h.photo && h.photo.status === "ready" ? h.photo : (h.photo && h.photo.old) || null, before = h.photo;
  const token = ++PH_SEQ;
  h.photo = { status: "preparing", token, old: prev }; drawPhoto(name);
  let r;
  try { r = await Photos.prepare(file); }
  catch (e) { h.photo = before; drawPhoto(name); toast(e.message || "Не удалось открыть фото", "info"); return; } /* bad file: nothing changes */
  const preview = URL.createObjectURL(r.blob);
  h.photo = { status: "uploading", token, old: prev, blob: r.blob, preview }; drawPhoto(name);
  uploadBlob(name, r.blob, preview, token);
}
function retryPhoto(name) { const h = HOLDERS[name].get(), p = h.photo; if (!p || !p.blob) return; const token = ++PH_SEQ; h.photo = Object.assign({}, p, { status: "uploading", token }); drawPhoto(name); uploadBlob(name, p.blob, p.preview, token); }
function removePhoto(name) {
  const h = HOLDERS[name].get(), p = h.photo; h.photo = null; ++PH_SEQ; /* a late upload result is dropped */
  if (p) { const keep = name === "edit" ? h.keepId : null; if (p.id && p.id !== keep) Photos.store.remove(p.id); if (name === "draft" && p.old && p.old.id) Photos.store.remove(p.old.id); }
  drawPhoto(name);
}
/* files uploaded for a form that was thrown away must not stay in the storage */
function discardPhoto(h, keepId) { const p = h && h.photo; if (!p) return; ++PH_SEQ; if (p.id && p.id !== keepId) Photos.store.remove(p.id); h.photo = null; }
const __closeSheets = closeSheets;
closeSheets = function () {
  if ($("#create").classList.contains("open") && S.draft && !S.draft.published) discardPhoto(S.draft);
  if ($("#edit").classList.contains("open") && S.edit) discardPhoto(S.edit, S.edit.keepId);
  closeSrc(); __closeSheets();
};
function openSrc(name) { PH_TARGET = name; $("#src").classList.add("open"); }
function closeSrc() { const s = $("#src"); s.classList.remove("open"); s.style.transform = ""; }
async function takePhoto() {
  if (!S.camOk) {
    try { await Photos.requestCamera(); } catch (e) { closeSrc(); toast(e.message, "info"); return; }
    if (navigator.userActivation && !navigator.userActivation.isActive) { S.camOk = true; toast("Доступ к камере разрешён. Нажми «Сделать фото» ещё раз", "camera"); return; }
  }
  $("#ph-cam").click();
}

/* ---------- create a meeting (board 18) ---------- */
const VIS_NOTE = { friends: "Увидят только твои друзья", public: "Встречу увидят все в Городе и на карте" };
const visSeg = (cur) => [["friends", "Для друзей", "lock"], ["public", "Для всех", "globe"]].map(([v, l, i]) => `<button data-cvis="${v}" aria-pressed="${cur === v}">${di(i, 18, 2)}${l}</button>`).join("");
function openCreate(pre = {}) {
  if (S.draft && !S.draft.published) discardPhoto(S.draft);
  S.draft = { cat: "dog", title: "", day: "today", time: "18:00", district: "Бостандыкский", point: "", capacity: 8, approval: false, visibility: "public", photo: null, who: "all", invite: false, open: "", ...pre };
  const d = S.draft;
  $("#cbody").innerHTML = `<h1 class="c-h1">Куда зовёшь?</h1>
    <div class="flabel" style="margin-top:0">Фото места</div><div id="c-photo">${photoBlock(d, "draft")}</div>
    <label class="field input c-name"><small>Название</small><span class="row"><input id="c-title" data-f="title" type="text" maxlength="60" value="${esc(d.title)}" placeholder="Например, на прогулку со шпицем" autocomplete="off"><span class="cnt" id="c-cnt">${d.title.length}/60</span></span></label>
    <div class="chips c-cats">${CATS.map((c) => `<button class="chip accent" data-ccat="${c.id}" aria-pressed="${d.cat === c.id}">${di(CATI[c.id], 20)}${c.name}</button>`).join("")}</div>
    <div class="fgroup">
      <button class="field" data-cexp="when"><span class="tx"><span class="a">Дата и время</span></span><span class="val" id="v-when"></span>${di("chevr", 20, 2)}</button>
      <div class="panel" id="p-when" hidden><div class="seg">${[["today", "Сегодня"], ["tomorrow", "Завтра"], ["weekend", "Выходные"]].map(([v, l]) => `<button data-cday="${v}" aria-pressed="${d.day === v}">${l}</button>`).join("")}</div><input class="timein" id="c-time" data-f="time" type="time" value="${d.time}" aria-label="Время"></div>
      <button class="field" data-cexp="dist"><span class="tx"><span class="a">Место</span><span class="b">Точку видят принятые</span></span><span class="val" id="v-dist"></span>${di("chevr", 20, 2)}</button>
      <div class="panel" id="p-dist" hidden><div class="chips wrap">${DISTRICTS.slice(1).map((x) => `<button class="chip" data-cdist="${x}" aria-pressed="${d.district === x}">${x}</button>`).join("")}</div>
        <label class="field input" style="padding:8px 0 0;border:0"><input id="c-point" data-f="point" type="text" value="${esc(d.point)}" placeholder="Адрес или название места" autocomplete="off"></label></div>
      <div class="field"><span class="tx"><span class="a">Количество мест</span><span class="b">Всего, включая тебя</span></span><span class="stepper"><button data-cstep="-1" aria-label="Меньше мест">${di("minus", 24)}</button><output id="c-seats">${d.capacity}</output><button data-cstep="1" aria-label="Больше мест">${di("plus", 24)}</button></span></div></div>
    <div class="flabel">Кто увидит встречу</div><div class="seg vis" role="group">${visSeg(d.visibility)}</div>
    <p class="c-note" id="c-vnote">${VIS_NOTE[d.visibility]}</p>
    <div class="field" style="border:0"><span class="tx"><span class="a">Подтверждать участников</span><span class="b">Люди отправят заявку, а ты выберешь, кто идёт</span></span><button class="switch" role="switch" aria-checked="${d.approval}" aria-label="Подтверждать участников" data-capprov></button></div>
    <button class="btn btn-primary btn-block" id="c-go" data-act="publish">Создать встречу</button>`;
  fillCreateVals(); setGo(); openSheet("#create");
}
function fillCreateVals() { const d = S.draft; $("#v-when").textContent = `${DAYNAME[d.day]}, ${d.time}`; $("#v-dist").textContent = d.point.trim() ? `${d.district}, ${d.point.trim()}` : d.district; }
/* the button waits for the photo upload */
function setGo() {
  const b = $("#c-go"); if (!b || !S.draft) return;
  const busy = phBusy(S.draft), ok = S.draft.title.trim().length > 1 && !busy;
  b.style.opacity = ok || S.draft.title.trim().length > 1 ? 1 : 0.45; b.dataset.ok = ok ? "1" : "";
  b.classList.toggle("wait", busy); b.setAttribute("aria-busy", busy);
  b.textContent = busy ? "Загружаем фото…" : "Создать встречу";
}

/* ---------- edit visibility / photo (organiser) ---------- */
function openEdit(mid) {
  const m = M(mid); if (!m || m.host !== "me") return;
  S.edit = { mid, visibility: m.visibility, keepId: m.photoId || null, photo: m.photoUrl ? { status: "ready", url: m.photoUrl, id: m.photoId || null } : null };
  const e = S.edit;
  $("#ebody").innerHTML = `<div class="flabel" style="margin-top:0">Фото места</div><div id="e-photo">${photoBlock(e, "edit")}</div>
    <div class="flabel">Кто увидит встречу</div><div class="seg vis" role="group">${visSeg(e.visibility).replace(/data-cvis/g, "data-evis")}</div>
    <p class="c-note" id="e-vnote">${VIS_NOTE[e.visibility]}${m.visibility === "public" ? ". Если сделать встречу закрытой, текущие участники останутся" : ""}</p>
    <button class="btn btn-primary btn-block" id="e-go" data-esave>Сохранить</button>`;
  openSheet("#edit"); setEditGo();
}
function setEditGo() { const b = $("#e-go"); if (!b || !S.edit) return; const busy = phBusy(S.edit); b.textContent = busy ? "Загружаем фото…" : "Сохранить"; b.classList.toggle("wait", busy); b.setAttribute("aria-busy", busy); }
function saveEdit() {
  const e = S.edit, m = M(e.mid);
  if (phBusy(e)) { toast("Подожди, фото ещё загружается", "info"); return; }
  if (e.photo && e.photo.status === "error") { toast("Фото не загрузилось: повтори или убери его", "info"); return; }
  const oldId = m.photoId, newUrl = photoUrlOf(e), r = SVC.updateMeeting("me", e.mid, { visibility: e.visibility, photoUrl: newUrl });
  if (!r.ok) { toast(r.message, "info"); return; }
  if (r.replacedPhoto && oldId && oldId !== photoIdOf(e)) Photos.store.remove(oldId); /* the old file is deleted with the change */
  m.photoId = photoIdOf(e); e.photo = null; e.saved = true;
  $("#edit").classList.remove("open"); closeSheetsKeep(); renderAll(); toast("Сохранено", "check");
}
function closeSheetsKeep() { S.edit = null; __closeSheets(); }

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
  if (d.phopen) { openSrc(d.phopen); return; }
  if (d.phretry) { retryPhoto(d.phretry); return; }
  if (d.phremove) { removePhoto(d.phremove); return; }
  if (t.hasAttribute("data-srcclose")) { closeSrc(); return; }
  if (t.hasAttribute("data-srccam")) { takePhoto(); return; }
  if (t.hasAttribute("data-srcgal")) { closeSrc(); $("#ph-gal").click(); return; }
  if (d.edit) { openEdit(d.edit); return; }
  if (t.hasAttribute("data-esave")) { saveEdit(); return; }
  if (d.evis) { S.edit.visibility = d.evis; $$("[data-evis]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.evis === d.evis)); $("#e-vnote").textContent = VIS_NOTE[d.evis]; return; }
  if (d.cvis) { S.draft.visibility = d.cvis; $$("[data-cvis]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.cvis === d.cvis)); $("#c-vnote").textContent = VIS_NOTE[d.cvis]; return; }
});
document.addEventListener("change", (e) => {
  if (!e.target.matches("[data-pfile]")) return;
  const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
  closeSrc(); pickPhoto(PH_TARGET, f);
});
(function route3() {
  const [, a, b] = location.hash.split("/");
  if (a === "manage" && M(b)) openManage(b, location.hash.split("/")[3] || "going");
})();
renderAll();
