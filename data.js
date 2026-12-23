/* DEMO CONTENT. Everything here is synthetic (people, meetings, counts). Replace with real data. */

const C = { coral: "#FF7456", plum: "#511A4E", cream: "#FFF6EB", butter: "#FFD36B", lilac: "#D3C2F6", mint: "#A8E6CF", sky: "#A6D8F7", peach: "#FFC4B3", mid: "#7E3F76" };

/* iOS emoji are drawn by the system on iPhone/Mac. Elsewhere the fallback font is used. */
const CATS = [
  { id: "board", name: "Настолки", emo: "🎲", tint: C.butter, scene: "board" },
  { id: "dog", name: "С собакой", emo: "🐶", tint: C.peach, scene: "dog" },
  { id: "walk", name: "Прогулка", emo: "🚶", tint: C.mint, scene: "walk" },
  { id: "bar", name: "В бар", emo: "🍻", tint: C.butter, scene: "bar", dark: true },
  { id: "brunch", name: "Завтраки", emo: "🥐", tint: C.peach, scene: "brunch" },
  { id: "mount", name: "Горы", emo: "🏔️", tint: C.lilac, scene: "mountains" },
  { id: "sport", name: "Спорт", emo: "🎾", tint: C.mint, scene: "sport" },
  { id: "karaoke", name: "Караоке", emo: "🎤", tint: C.lilac, scene: "karaoke", dark: true },
  { id: "coffee", name: "Встречи", emo: "☕", tint: C.butter, scene: "coffee" },
  { id: "events", name: "События", emo: "🎸", tint: C.peach, scene: "events", dark: true },
  { id: "hobby", name: "Хобби", emo: "🎨", tint: C.sky, scene: "hobby" },
];
const CAT = Object.fromEntries(CATS.map((c) => [c.id, c]));
const DISTRICTS = ["Весь город", "Алмалинский", "Бостандыкский", "Медеуский", "Ауэзовский"];

const PEOPLE = {
  me: { name: "Дана", full: "Дана", g: "f", tone: C.coral, bio: "Завтраки, горы, настолки", tags: ["🥐","🏔️","🎲"], mutual: 0 },
  alina: { name: "Алина", full: "Алина", g: "f", tone: C.peach, bio: "Собаки и парки", tags: ["🐶","🚶"], mutual: 3 },
  artur: { name: "Артур", full: "Артур Абрамович", g: "m", tone: C.butter, bio: "Афиша, бары, настолки", tags: ["🎲","🍻","🎸"], mutual: 5 },
  timur: { name: "Тимур", full: "Тимур", g: "m", tone: C.lilac, bio: "Падел и бары", tags: ["🎾","🍻"], mutual: 2 },
  zhenya: { name: "Женя", full: "Женя", g: "f", tone: C.sky, bio: "Завтраки и прогулки", tags: ["🥐","🚶","☕"], mutual: 4 },
  daniyar: { name: "Данияр", full: "Данияр", g: "m", tone: C.mint, bio: "Горы и спорт", tags: ["🏔️","🎾"], mutual: 1 },
  madina: { name: "Мадина", full: "Мадина", g: "f", tone: C.peach, bio: "Настолки и кино", tags: ["🎲","🎤"], mutual: 2 },
  sabina: { name: "Сабина", full: "Сабина", g: "f", tone: C.butter, bio: "Кофе и разговоры", tags: ["☕","🥐"], mutual: 0 },
  aiya: { name: "Айя", full: "Айя", g: "f", tone: C.sky, bio: "Горы и фото", tags: ["🏔️"], mutual: 1 },
  ruslan: { name: "Руслан", full: "Руслан", g: "m", tone: C.mint, bio: "Спорт и бары", tags: ["🎾","🍻"], mutual: 0 },
  damir: { name: "Дамир", full: "Дамир", g: "m", tone: C.lilac, bio: "Настолки и падел", tags: ["🎲","🎾"], mutual: 2 },
  zarina: { name: "Зарина", full: "Зарина", g: "f", tone: C.peach, bio: "Кофе и прогулки", tags: ["☕","🚶"], mutual: 1 },
  arman: { name: "Арман", full: "Арман", g: "m", tone: C.sky, bio: "Кофе и кино", tags: ["☕"], mutual: 0 },
  kamila: { name: "Камила", full: "Камила", g: "f", tone: C.butter, bio: "Завтраки и кофе", tags: ["🥐","☕"], mutual: 1 },
  drop: { name: "Ты с нами?", full: "Ты с нами?", g: "x", tone: C.coral, bio: "Weekend Drop" },
};

/* seats = places not counting the organiser (capacity = seats + 1, see boot-svc.js); going/requests/waitlist = seeds, entries are "id" or ["id", minutesAgo];
   visibility: "friends" | "public" (default public); systemHost = hosted by the app itself, takes no seat. */
const MEETINGS = [
  { id: "m1", type: "meetup", host: "alina", cat: "dog", title: "На прогулку со шпицем", day: "today", date: "15 декабря", s: "18:00", e: "19:30", district: "Бостандыкский", point: "Парк Первого Президента", seats: 5, going: ["timur", "zhenya"], confirm: true, who: "all", price: "Бесплатно", pin: [300, 640],
    desc: "Гуляем по парку, никуда не торопимся. Приходите со своей собакой или просто знакомиться с чужими. С собой воду и пакеты." },
  { id: "m2", type: "meetup", host: "artur", cat: "board", title: "Обкатаем настолку?", day: "today", date: "15 декабря", s: "19:30", e: "22:00", district: "Алмалинский", point: "Антикафе «Ход конём», Панфилова 98", visibility: "friends", seats: 5, going: ["alina", "daniyar"], confirm: true, who: "all", price: "Бесплатно", pin: [430, 430],
    desc: "Новая настолка, правила объясним на месте. Подойдёт и новичкам. Чай в антикафе включён в вход." },
  { id: "m3", type: "meetup", host: "timur", cat: "sport", title: "Кто на падел?", day: "today", date: "15 декабря", s: "20:00", e: "21:30", district: "Медеуский", point: "Корт на Медеу", seats: 3, going: ["daniyar"], confirm: true, who: "all", price: "2 500 ₸", pin: [520, 330],
    desc: "Играем парами, уровень любой. Ракетки можно взять на месте. Деньги за корт делим на всех." },
  { id: "m8", type: "meetup", host: "sabina", cat: "coffee", title: "Кофе и разговоры", day: "today", date: "15 декабря", s: "17:30", e: "19:00", district: "Алмалинский", point: "Кофейня на Жибек Жолы", seats: 1, going: [["arman", 600]], waitlist: [["ruslan", 120], ["kamila", 30]], confirm: false, who: "all", price: "Бесплатно", pin: [520, 560],
    desc: "Без темы и без программы. Просто кофе с новыми людьми после работы." },
  { id: "m5", type: "meetup", host: "daniyar", cat: "bar", title: "Бар на Арбате", day: "tomorrow", date: "16 декабря", s: "20:30", e: "23:00", district: "Алмалинский", point: "Бар на Арбате", visibility: "friends", seats: 5, going: ["artur"], confirm: true, who: "all", price: "Бесплатно", pin: [240, 520],
    desc: "Тихий бар, вкусный сидр и место на всех. Идём компанией, садимся вместе." },
  { id: "m7", type: "meetup", host: "me", cat: "walk", title: "Прогулка по Кок-Тобе", day: "tomorrow", date: "16 декабря", s: "17:00", e: "18:30", district: "Медеуский", point: "Нижняя станция канатной дороги", seats: 7, going: [["zhenya", 5760], ["alina", 4320], ["artur", 4260], ["daniyar", 2880], ["sabina", 1440]], requests: [["aiya", 120], ["madina", 40], ["timur", 5]], waitlist: [["zarina", 1500], ["damir", 120]], confirm: true, who: "all", price: "Бесплатно", pin: [450, 700],
    desc: "Поднимаемся на смотровую к закату и спускаемся пешком. Одевайтесь тепло." },
  { id: "m9", type: "meetup", host: "madina", cat: "board", title: "Настолки для новичков", day: "weekend", date: "19 декабря", s: "15:00", e: "18:00", district: "Ауэзовский", point: "Антикафе в Ауэзовском", seats: 6, going: ["sabina"], confirm: false, who: "f", price: "Бесплатно", pin: [430, 430],
    desc: "Девичья компания и спокойные игры. Объясняем с нуля, никто не остаётся в стороне." },
  { id: "m6", type: "meetup", host: "zhenya", cat: "karaoke", title: "Караоке на Абая", day: "weekend", date: "19 декабря", s: "21:00", e: "00:00", district: "Ауэзовский", point: "Караоке-бар на Абая", seats: 7, going: ["madina", "sabina", "timur"], confirm: true, who: "all", price: "Бесплатно", pin: [610, 470],
    desc: "Поём всё подряд, от классики до хитов. Не нужно уметь, нужно хотеть." },
  { id: "m4", type: "event", host: "drop", systemHost: true, cat: "mount", title: "Шымбулак: день над облаками", day: "weekend", date: "20 декабря", s: "09:00", e: "16:00", district: "Медеуский", point: "Нижняя станция гондолы", seats: 12, going: ["alina", "artur", "zhenya", "daniyar", "timur", "madina"], confirm: false, who: "all", price: "5 000 ₸", pin: [540, 790], drop: true,
    desc: "Первая гондола, кофе над облаками и спуск вместе. Это Weekend Drop #01: выходной, который мы собрали для вас." },
  { id: "e2", type: "event", host: "drop", systemHost: true, cat: "events", title: "Джаз-вечер и пластинки", day: "weekend", date: "19 декабря", s: "20:00", e: "23:30", district: "Алмалинский", point: "Бар в центре города", seats: 20, going: ["artur", "sabina", "daniyar"], confirm: false, who: "all", price: "3 000 ₸", pin: [330, 360],
    desc: "Живой квартет, потом пластинки до закрытия. Столы бронируем на компанию." },
  { id: "e3", type: "event", host: "drop", systemHost: true, cat: "hobby", title: "Керамика для начинающих", day: "weekend", date: "20 декабря", s: "15:00", e: "17:00", district: "Алмалинский", point: "Студия на Жибек Жолы", seats: 10, going: ["madina", "alina"], confirm: false, who: "all", price: "8 000 ₸", pin: [200, 400],
    desc: "Два часа лепим первую чашку. Глину и инструменты даём. Готовое заберёте после обжига." },
  { id: "m10", type: "meetup", host: "me", cat: "brunch", title: "Завтрак с компанией", day: "past", date: "14 декабря", s: "10:00", e: "12:00", district: "Медеуский", point: "Кафе в Медеуском районе", seats: 5, going: ["zhenya", "alina", "timur", "daniyar", "sabina"], confirm: false, who: "all", price: "Бесплатно", pin: [0, 0],
    desc: "Лучшие баурсаки в городе и новые друзья." },
  { id: "a1", type: "meetup", host: "alina", cat: "coffee", title: "Кофе и разговоры", day: "past", date: "7 декабря", s: "12:00", e: "14:00", district: "Бостандыкский", point: "Кофейня в Бостандыкском", seats: 4, going: ["alina", "timur", "zhenya"], confirm: false, who: "all", price: "Бесплатно", pin: [0, 0], extra: 2,
    desc: "Кофе и разговоры без повестки." },
  { id: "a2", type: "meetup", host: "timur", cat: "sport", title: "Падел в Almaty Arena", day: "past", date: "30 ноября", s: "18:00", e: "19:30", district: "Медеуский", point: "Almaty Arena", seats: 4, going: ["alina", "timur", "zhenya"], confirm: false, who: "all", price: "Бесплатно", pin: [0, 0], extra: 1,
    desc: "Играли парами, уровень любой." },
];
/* my relation to a meeting: in / pending. Hosting is derived from host === "me". */
const MY_START = { in: ["m2", "m4"], pending: ["m3"] };

const NOTIFS = [
  { id: "n1", kind: "request", who: "timur", m: "m7", t: "5 мин", unread: true, group: "today" },
  { id: "n2", kind: "accepted", who: "artur", m: "m2", t: "20 мин", unread: true, group: "today" },
  { id: "n3", kind: "reminder", m: "m2", t: "1 ч", group: "today" },
  { id: "n4", kind: "achievement", ach: "first", t: "3 ч", group: "today" },
  { id: "n5", kind: "drop", t: "Чт, 12:00", group: "yday" },
  { id: "n6", kind: "follow", who: "zhenya", t: "Ср", group: "earlier" },
];

const ACHS = [
  { id: "first", emo: "👟", name: "Первый шаг", hint: "Создать встречу или откликнуться", cur: 1, max: 1, tone: C.butter },
  { id: "join", emo: "🤝", name: "В компании", hint: "Откликнуться на встречу", cur: 1, max: 1, tone: C.sky },
  { id: "host1", emo: "📣", name: "Зовущий", hint: "Создать первую встречу", cur: 1, max: 1, tone: C.lilac },
  { id: "act", emo: "⚡", name: "Активист", hint: "Создать 5 приглашений", cur: 3, max: 5, tone: C.peach },
  { id: "link", emo: "🔗", name: "Связной", hint: "Позвать 5 друзей", cur: 2, max: 5, tone: C.mint },
  { id: "early", emo: "🌅", name: "Жаворонок", hint: "Прийти на 3 утренние встречи", cur: 0, max: 3, tone: C.lilac, locked: true },
  { id: "peak", emo: "🏔️", name: "Покоритель гор", hint: "Сходить в горы 3 раза", cur: 0, max: 3, tone: C.sky, locked: true },
  { id: "host", emo: "🎙️", name: "Душа компании", hint: "Собрать 10 человек", cur: 0, max: 10, tone: C.peach, locked: true },
];

/* ---- authored illustrations (brand palette) ---- */
const SCENES = {
  mountains: `<rect width="400" height="260" fill="${C.lilac}"/><circle cx="312" cy="68" r="34" fill="${C.coral}"/>
    <path d="M-10 270L66 118l52 66 78-112 96 128 52-48 66 70v48z" fill="${C.mid}"/>
    <path d="M196 72l-26 38 26-12 26 12zM66 118l-18 26 18-9 18 9z" fill="${C.cream}"/>
    <path d="M-10 270v-72l92-50 86 70 80-52 160 82v22z" fill="${C.plum}"/>
    <path d="M30 40L262 132" stroke="${C.cream}" stroke-width="2.5" stroke-linecap="round"/>
    <g transform="translate(140 85)"><rect width="30" height="22" rx="7" fill="${C.coral}"/><rect x="6" y="6" width="18" height="8" rx="3" fill="${C.cream}"/></g>
    <g fill="${C.cream}"><ellipse cx="60" cy="250" rx="90" ry="26"/><ellipse cx="210" cy="262" rx="110" ry="30"/><ellipse cx="350" cy="248" rx="80" ry="24"/></g>`,
  board: `<rect width="400" height="260" fill="${C.butter}"/><circle cx="272" cy="62" r="30" fill="${C.coral}"/>
    <path d="M-10 196L200 132l210 64v74H-10z" fill="${C.mid}"/>
    <path d="M86 204l114-48 114 48-114 50z" fill="${C.cream}"/>
    <path d="M124 204l76-32 76 32-76 33z" fill="none" stroke="${C.lilac}" stroke-width="9" stroke-dasharray="14 8"/>
    <g transform="rotate(-12 178 112)"><rect x="142" y="76" width="72" height="72" rx="16" fill="${C.plum}"/><g fill="${C.cream}"><circle cx="160" cy="94" r="7"/><circle cx="178" cy="112" r="7"/><circle cx="196" cy="130" r="7"/></g></g>
    <g fill="${C.coral}"><circle cx="250" cy="156" r="13"/><path d="M236 204l8-36h12l8 36z"/></g>
    <g fill="${C.sky}"><circle cx="146" cy="178" r="10"/><path d="M135 215l6-28h10l6 28z"/></g>`,
  dog: `<rect width="400" height="260" fill="${C.peach}"/><circle cx="132" cy="68" r="32" fill="${C.butter}"/>
    <path d="M-10 190C70 140 150 170 220 182s130-42 200-14v102H-10z" fill="${C.mint}"/>
    <path d="M-10 226C90 196 190 250 410 208v62H-10z" fill="${C.mid}"/>
    <path d="M226 128Q290 120 330 -10" fill="none" stroke="${C.plum}" stroke-width="3" stroke-linecap="round"/>
    <path d="M160 160q-34-10-22-46q22 6 36 34z" fill="${C.cream}"/>
    <g fill="${C.cream}"><ellipse cx="192" cy="174" rx="44" ry="33"/><rect x="156" y="184" width="15" height="40" rx="7"/><rect x="180" y="190" width="15" height="34" rx="7"/><rect x="214" y="184" width="15" height="40" rx="7"/><circle cx="230" cy="130" r="31"/></g>
    <path d="M206 118l-2-34 27 18zM240 103l24-18-2 34z" fill="${C.cream}"/>
    <path d="M208 154q20 12 42 0" fill="none" stroke="${C.coral}" stroke-width="9" stroke-linecap="round"/>
    <g fill="${C.plum}"><circle cx="223" cy="127" r="4"/><circle cx="246" cy="127" r="4"/><ellipse cx="236" cy="139" rx="6" ry="4.5"/></g>`,
  walk: `<rect width="400" height="260" fill="${C.sky}"/><circle cx="140" cy="62" r="28" fill="${C.butter}"/>
    <path d="M-10 170L70 96l60 52 74-70 96 90 60-44 60 50v96H-10z" fill="${C.lilac}"/>
    <path d="M-10 270V184q110-52 210-10t210-6v102z" fill="${C.mid}"/>
    <path d="M150 270q10-44 60-56t34-44h14q42 30-10 56t-18 44z" fill="${C.cream}"/>
    <path d="M262 176V74" stroke="${C.plum}" stroke-width="6"/><path d="M252 74h20l-10-46z" fill="${C.plum}"/><ellipse cx="262" cy="84" rx="20" ry="9" fill="${C.coral}"/>
    <path d="M112 190v40M330 214v40" stroke="${C.plum}" stroke-width="7"/>
    <g fill="${C.plum}"><circle cx="112" cy="168" r="30"/><circle cx="330" cy="186" r="36"/></g>
    <g><circle cx="176" cy="178" r="10" fill="${C.cream}"/><path d="M165 222q-2-32 11-32t11 32z" fill="${C.coral}"/><circle cx="204" cy="186" r="9" fill="${C.cream}"/><path d="M194 224q-2-28 10-28t10 28z" fill="${C.butter}"/></g>`,
  bar: `<rect width="400" height="260" fill="${C.plum}"/><circle cx="200" cy="112" r="88" fill="${C.mid}"/>
    <g transform="rotate(14 164 140)"><rect x="132" y="94" width="62" height="100" rx="10" fill="${C.butter}"/><path d="M132 118h-18q-12 0-12 14v22q0 14 12 14h18" fill="none" stroke="${C.butter}" stroke-width="10"/><g fill="${C.cream}"><rect x="128" y="86" width="70" height="24" rx="12"/><circle cx="146" cy="84" r="14"/><circle cx="174" cy="82" r="17"/></g></g>
    <g transform="rotate(-14 236 140)"><rect x="206" y="94" width="62" height="100" rx="10" fill="${C.coral}"/><path d="M268 118h18q12 0 12 14v22q0 14-12 14h-18" fill="none" stroke="${C.coral}" stroke-width="10"/><g fill="${C.cream}"><rect x="202" y="86" width="70" height="24" rx="12"/><circle cx="224" cy="82" r="17"/><circle cx="252" cy="84" r="14"/></g></g>
    <path d="M200 62V36M178 66l-14-20M222 66l14-20" stroke="${C.cream}" stroke-width="4" stroke-linecap="round"/>
    <path d="M-10 222h420v48H-10z" fill="${C.coral}"/><path d="M-10 222h420v9H-10z" fill="${C.cream}"/>`,
  brunch: `<rect width="400" height="260" fill="${C.peach}"/><circle cx="268" cy="70" r="34" fill="${C.coral}"/>
    <path d="M-10 172h420v98H-10z" fill="${C.mid}"/>
    <ellipse cx="180" cy="196" rx="86" ry="26" fill="${C.cream}"/>
    <g fill="${C.butter}" stroke="${C.coral}" stroke-width="3"><ellipse cx="146" cy="184" rx="28" ry="19"/><ellipse cx="212" cy="184" rx="28" ry="19"/><ellipse cx="180" cy="190" rx="30" ry="20"/><ellipse cx="178" cy="166" rx="28" ry="19"/></g>
    <path d="M242 140h48v30q0 20-24 20t-24-20z" fill="${C.plum}"/><path d="M290 147q20 0 16 14t-18 14" fill="none" stroke="${C.plum}" stroke-width="7"/>
    <path d="M254 128q-9-12 0-24M276 128q-9-12 0-24" fill="none" stroke="${C.cream}" stroke-width="5" stroke-linecap="round"/>
    <g fill="${C.plum}"><path d="M84 132q0-34 36-34t36 34v36q0 12-12 12H96q-12 0-12-12z"/><circle cx="120" cy="94" r="8"/></g><path d="M152 142q18-2 26-22M86 122q-24 2-20 24t20 20" fill="none" stroke="${C.plum}" stroke-width="10" stroke-linecap="round"/>`,
  sport: `<rect width="400" height="260" fill="${C.mint}"/><circle cx="130" cy="64" r="30" fill="${C.butter}"/>
    <path d="M-10 158h420v112H-10z" fill="${C.mid}"/>
    <path d="M70 270l60-112h140l60 112M98 218h204M200 158v60" fill="none" stroke="${C.cream}" stroke-width="4"/>
    <g transform="rotate(32 196 122)"><rect x="188" y="158" width="18" height="60" rx="8" fill="${C.plum}"/><ellipse cx="197" cy="112" rx="46" ry="56" fill="${C.coral}"/><g fill="${C.cream}"><circle cx="180" cy="90" r="5"/><circle cx="197" cy="90" r="5"/><circle cx="214" cy="90" r="5"/><circle cx="180" cy="110" r="5"/><circle cx="197" cy="110" r="5"/><circle cx="214" cy="110" r="5"/><circle cx="197" cy="130" r="5"/></g></g>
    <circle cx="262" cy="72" r="19" fill="${C.butter}"/><path d="M248 60q18 8 12 30" fill="none" stroke="${C.cream}" stroke-width="3"/>
    <path d="M288 76q20 0 34-8M286 92q18 4 30 0" fill="none" stroke="${C.cream}" stroke-width="4" stroke-linecap="round"/>`,
  karaoke: `<rect width="400" height="260" fill="${C.mid}"/><path d="M40 -10h60l150 280H90zM360 -10h-60L150 270h160z" fill="${C.lilac}" opacity=".28"/>
    <g transform="rotate(24 200 130)"><path d="M184 122h32l-7 108h-18z" fill="${C.plum}"/><circle cx="200" cy="92" r="42" fill="${C.cream}"/><path d="M162 80h76M160 98h80M180 56v72M200 50v84M220 56v72" stroke="${C.lilac}" stroke-width="3"/><rect x="170" y="120" width="60" height="14" rx="7" fill="${C.coral}"/></g>
    <g fill="${C.butter}" stroke="${C.butter}" stroke-width="5"><ellipse cx="122" cy="126" rx="11" ry="8"/><path d="M132 126V80q14 4 18 18" fill="none"/><ellipse cx="270" cy="182" rx="10" ry="7"/><path d="M279 182v-40q12 4 16 16" fill="none"/></g>
    <g fill="${C.plum}"><circle cx="40" cy="256" r="34"/><circle cx="110" cy="272" r="38"/><circle cx="300" cy="270" r="38"/><circle cx="366" cy="254" r="34"/></g>`,
  coffee: `<rect width="400" height="260" fill="${C.butter}"/><circle cx="200" cy="120" r="92" fill="${C.cream}"/>
    <path d="M-10 196h420v74H-10z" fill="${C.mid}"/>
    <ellipse cx="200" cy="206" rx="82" ry="14" fill="${C.cream}"/>
    <path d="M146 124h108v38q0 42-54 42t-54-42z" fill="${C.coral}"/><path d="M252 136q32-2 27 23t-33 25" fill="none" stroke="${C.coral}" stroke-width="11"/>
    <ellipse cx="200" cy="124" rx="54" ry="10" fill="${C.plum}"/>
    <path d="M118 46h56q14 0 14 14v20q0 14-14 14h-28l-18 14 4-14h-14q-14 0-14-14V60q0-14 14-14z" fill="${C.plum}"/>
    <path d="M226 62h46q12 0 12 12v16q0 12-12 12h-4l4 12-16-12h-30q-12 0-12-12V74q0-12 12-12z" fill="${C.lilac}"/>
    <g fill="${C.cream}"><circle cx="128" cy="70" r="4"/><circle cx="145" cy="70" r="4"/><circle cx="162" cy="70" r="4"/></g>`,
  events: `<rect width="400" height="260" fill="${C.plum}"/><circle cx="184" cy="134" r="88" fill="#1E0A1C"/>
    <g fill="none" stroke="${C.mid}" stroke-width="2"><circle cx="184" cy="134" r="72"/><circle cx="184" cy="134" r="58"/><circle cx="184" cy="134" r="46"/></g>
    <circle cx="184" cy="134" r="32" fill="${C.coral}"/><circle cx="184" cy="134" r="5" fill="${C.cream}"/>
    <path d="M286 52l-12 78-40 36" fill="none" stroke="${C.cream}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="286" cy="52" r="14" fill="${C.lilac}"/><rect x="220" y="158" width="24" height="15" rx="4" fill="${C.butter}" transform="rotate(-42 232 166)"/>
    <g fill="${C.butter}" stroke="${C.butter}" stroke-width="5"><ellipse cx="92" cy="80" rx="10" ry="7"/><path d="M101 80V38q13 4 17 17" fill="none"/></g>
    <path d="M-10 236q105-26 210 0t210-4v38H-10z" fill="${C.coral}"/>`,
  hobby: `<rect width="400" height="260" fill="${C.sky}"/><circle cx="270" cy="66" r="30" fill="${C.butter}"/>
    <path d="M-10 206h420v64H-10z" fill="${C.mid}"/>
    <ellipse cx="190" cy="212" rx="88" ry="20" fill="${C.plum}"/><ellipse cx="190" cy="202" rx="88" ry="18" fill="${C.cream}"/>
    <path d="M164 82h52q-8 22 8 40q30 30 14 58q-12 24-48 24t-48-24q-16-28 14-58q16-18 8-40z" fill="${C.coral}"/>
    <ellipse cx="190" cy="82" rx="30" ry="8" fill="${C.plum}"/>
    <path d="M146 146q44 14 88 0M142 164q48 16 96 0" fill="none" stroke="${C.cream}" stroke-width="5" stroke-linecap="round"/>
    <path d="M92 196l22-86" stroke="${C.plum}" stroke-width="8" stroke-linecap="round"/><path d="M108 112q-2-30 18-40q10 26-6 44z" fill="${C.lilac}"/>`,
  city: `<rect width="400" height="260" fill="${C.plum}"/>
    <circle cx="330" cy="150" r="74" fill="${C.coral}"/>
    <path d="M-10 190l60-52 46 34 70-80 74 70 52-44 78 74 40 20v60H-10z" fill="#6E3569"/>
    <path d="M-10 230l80-30 70 18 80-24 90 30 90-14v60H-10z" fill="#3A1238"/>
    <g fill="#1E0A1C" transform="translate(48 0)"><path d="M300 36h6l3 70 10 90h-32l10-90z"/><rect x="291" y="94" width="24" height="12" rx="6"/><path d="M303 12v26" stroke="#1E0A1C" stroke-width="3"/></g>
    <g fill="#1E0A1C"><rect x="18" y="206" width="22" height="40"/><rect x="48" y="196" width="18" height="50"/><rect x="74" y="210" width="26" height="36"/><rect x="340" y="200" width="22" height="46"/><rect x="368" y="212" width="30" height="34"/></g>
    <g fill="${C.butter}" opacity=".9"><rect x="22" y="212" width="4" height="4"/><rect x="30" y="224" width="4" height="4"/><rect x="52" y="204" width="4" height="4"/><rect x="80" y="218" width="4" height="4"/><rect x="346" y="208" width="4" height="4"/><rect x="376" y="220" width="4" height="4"/></g>`,
};
const sceneSvg = (k) => `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${SCENES[k]}</svg>`;

/* ---- achievement medals: ribbon + scalloped rim + flat scene, same palette as SCENES ---- */
const BADGE_ART = {
  first: [C.butter, `<path d="M26 50V34q9 8 17 1l14 13q17 2 17 11v4H26z" fill="${C.coral}"/><path d="M26 61h48v4q0 3-4 3H30q-4 0-4-3z" fill="${C.plum}"/><path d="M44 45l6-5M50 50l6-5" stroke="${C.cream}" stroke-width="3" stroke-linecap="round"/>`],
  join: [C.sky, `<g fill="${C.plum}"><circle cx="38" cy="36" r="9"/><path d="M24 68q0-20 14-20t14 20z"/></g><g fill="${C.coral}"><circle cx="62" cy="36" r="9"/><path d="M48 68q0-20 14-20t14 20z"/></g><path d="M50 16l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="${C.cream}"/>`],
  host1: [C.lilac, `<path d="M28 40h10l26-15v40L38 50H28z" fill="${C.coral}"/><path d="M34 50h9l4 17h-9z" fill="${C.plum}"/><rect x="62" y="22" width="7" height="46" rx="3.5" fill="${C.plum}"/><path d="M74 34l7-5M75 45h8M74 56l7 5" stroke="${C.cream}" stroke-width="3.5" stroke-linecap="round"/>`],
  act: [C.plum, `<circle cx="50" cy="45" r="22" fill="${C.mid}"/><path d="M56 17L32 49h15l-5 24 26-35H52z" fill="${C.butter}"/>`],
  link: [C.mint, `<g fill="none" stroke-width="7"><rect x="22" y="37" width="34" height="19" rx="9.5" stroke="${C.plum}" transform="rotate(-35 39 46)"/><rect x="44" y="37" width="34" height="19" rx="9.5" stroke="${C.coral}" transform="rotate(-35 61 46)"/></g>`],
  early: [C.peach, `<circle cx="50" cy="52" r="17" fill="${C.coral}"/><path d="M50 26v-8M29 34l-6-6M71 34l6-6" stroke="${C.coral}" stroke-width="4" stroke-linecap="round"/><path d="M10 56q20-9 40 0t40 0v30H10z" fill="${C.mid}"/><path d="M10 66q20-8 40 0t40 0v20H10z" fill="${C.plum}"/>`],
  peak: [C.sky, `<circle cx="68" cy="28" r="8" fill="${C.butter}"/><path d="M12 76l30-46 16 24 8-10 24 32z" fill="${C.mid}"/><path d="M42 30l-9 14 9-4 8 5z" fill="${C.cream}"/><path d="M42 30V16" stroke="${C.plum}" stroke-width="2.5"/><path d="M43 16h13l-4 4 4 4H43z" fill="${C.coral}"/>`],
  host: [C.coral, `<path d="M28 58l-5-28 16 12 11-20 11 20 16-12-5 28z" fill="${C.butter}"/><rect x="28" y="61" width="44" height="8" rx="3" fill="${C.cream}"/><g fill="${C.plum}"><circle cx="39" cy="51" r="3.5"/><circle cx="50" cy="51" r="3.5"/><circle cx="61" cy="51" r="3.5"/></g>`],
};
const ROSETTE = Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; return `<circle cx="${(50 + 37 * Math.cos(a)).toFixed(1)}" cy="${(45 + 37 * Math.sin(a)).toFixed(1)}" r="8"/>`; }).join("") + '<circle cx="50" cy="45" r="38"/>';
function badgeSvg(id, locked) {
  const [bg, art] = locked ? ["#E9E1E8", `<rect x="34" y="42" width="32" height="26" rx="6" fill="#A8929F"/><path d="M40 42v-7a10 10 0 0120 0v7" fill="none" stroke="#A8929F" stroke-width="6"/><circle cx="50" cy="55" r="4" fill="#E9E1E8"/>`] : BADGE_ART[id];
  const rim = locked ? "#CBBDC8" : C.coral, tail = locked ? "#B5A3B2" : C.plum, ring = locked ? "#F5F0F4" : C.butter;
  return `<svg class="badge-art" viewBox="0 0 100 108" aria-hidden="true"><path d="M27 66L14 100l15-3 9 11 12-32zM73 66l13 34-15-3-9 11-12-32z" fill="${tail}"/>
    <g fill="${rim}">${ROSETTE}</g><circle cx="50" cy="45" r="36" fill="${ring}"/>
    <clipPath id="clip-${id}"><circle cx="50" cy="45" r="31"/></clipPath><g clip-path="url(#clip-${id})"><rect x="10" y="5" width="80" height="80" fill="${bg}"/>${art}</g></svg>`;
}

/* Stylised map of Almaty (authored, not geographic): water, parks, ridge, streets, arterials, labels. */
function mapSvg() {
  let streets = "";
  for (let i = -2; i < 22; i++) streets += `<path d="M${i * 60} -100V1500" />`;
  for (let j = 0; j < 26; j++) streets += `<path d="M-200 ${j * 56}H1100" />`;
  return `<svg viewBox="0 0 780 1250" width="780" height="1250" aria-hidden="true">
  <rect width="780" height="1250" fill="#F6E9D8"/>
  <path d="M0 1000C120 940 220 990 330 960S560 900 780 960V1250H0z" fill="#E6DCF4"/>
  <path d="M0 1080C140 1030 260 1060 380 1030S600 990 780 1040" fill="none" stroke="#D3C2F6" stroke-width="3"/>
  <path d="M0 1150C160 1110 300 1130 420 1100S640 1080 780 1120" fill="none" stroke="#D3C2F6" stroke-width="3"/>
  <g transform="rotate(-14 390 600)" stroke="#FFFBF4" stroke-width="7" fill="none" stroke-linecap="round">${streets}</g>
  <path d="M-20 300C120 280 220 360 330 330S560 200 800 260" fill="none" stroke="#D3C2F6" stroke-width="16" stroke-linecap="round"/>
  <path d="M120 -20C150 120 210 200 250 330S330 560 360 700" fill="none" stroke="#D3C2F6" stroke-width="12" stroke-linecap="round" opacity=".9"/>
  <g fill="#DCE6C8"><ellipse cx="300" cy="400" rx="70" ry="44"/><ellipse cx="610" cy="880" rx="90" ry="50"/><ellipse cx="130" cy="880" rx="80" ry="40"/><ellipse cx="640" cy="260" rx="60" ry="40"/></g>
  <g fill="none" stroke="#FFFFFF" stroke-width="16" stroke-linecap="round"><path d="M-40 760C140 680 300 760 460 640S700 520 840 540"/><path d="M200 -40C260 200 420 360 470 560S560 880 620 1300"/></g>
  <g fill="none" stroke="#FFCF70" stroke-width="9" stroke-linecap="round"><path d="M-40 760C140 680 300 760 460 640S700 520 840 540"/><path d="M200 -40C260 200 420 360 470 560S560 880 620 1300"/></g>
  <g font-family="-apple-system, Inter, system-ui, sans-serif" font-weight="500" fill="#6B4A69" font-size="17" opacity=".9">
    <text x="82" y="716">Коксай</text><text x="462" y="662">Almaty Arena</text><text x="560" y="1010" fill="#7E3F76">Горы</text><text x="290" y="390" font-size="14">Парк</text>
  </g></svg>`;
}
