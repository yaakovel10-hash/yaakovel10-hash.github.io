/* חתונה: מסך הבית. חמישה חלקים, בכל אחד תמונה שלכם וכרטיס שצף עליה:
   הפרופיל והספירה לאחור, תקציב, יומן, אורחים, סידור שולחנות.
   נטען לפני app.js ומשתמש בעזרים שלו (S, DB, P, esc, IC...) רק בזמן ריצה. */
"use strict";
const PLACES = ["profile", "budget", "cal", "guests", "seat"];
const HIC = {
  home: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 10.5 12 4l8.5 6.5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19z"/></svg>',
  tasks: '<svg class="i line" viewBox="0 0 24 24" aria-hidden="true"><path d="m4 7 2 2 4-4M4 16l2 2 4-4M13 7h7M13 16h7"/></svg>',
  book: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/></svg>',
  money: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M16 14.5h2"/></svg>',
  event: '<svg class="i line" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="14" r="5.5"/><circle cx="15" cy="14" r="5.5"/><path d="m12 4 1.5 2-1.5 1.5L10.5 6z"/></svg>',
  cam: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  arrow: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  prev: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
  next: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
};
const HTABS = [["home", "בית", "home"], ["book", "משימות", "tasks"], ["info", "ספקים", "money"], ["event", "האירוע", "event"]];
const fmtLong = d => new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long", year: "numeric" }).format(parse(d));

/* ---------- photos: one per part, small enough to keep with the list ---------- */
// until the shared list answers, the phone remembers which photo goes where (and its tiny copy), so photos show at once on opening
const PIDX = "erusin-pidx";
const pidx = () => { try { return JSON.parse(localStorage.getItem(PIDX) || "{}"); } catch (_) { return {}; } };
const photoOf = place => { const d = (S.docs || []).filter(d => d.kind === "photo" && d.place === place).sort((a, b) => (b.at || 0) - (a.at || 0))[0]; if (d || S.docsReady) return d; const x = pidx()[place]; return x ? Object.assign({ kind: "photo", place }, x) : undefined; };
// a photo shows at once: from memory, then from the phone's own photo store, and only the first time from the shared list.
// Until the full photo is ready, a tiny blurred copy that came with the list stands in for it.
const PCACHE = "photos-erusin";
function photoUrl(d) {
  S.purl = S.purl || {};
  if (!d) return null;
  const u = S.purl[d.id];
  if (u && u !== "…" && u !== "x") return u;
  if (!u) {
    S.purl[d.id] = "…";
    const key = new Request(location.origin + "/__photo/" + d.id);
    const done = b => { if (!b || !b.size) throw new Error("empty"); S.purl[d.id] = URL.createObjectURL(b); backfillThumb(d, b); if (S.view === "home") draw(); };
    (async () => {
      let hit = null; try { const c = await caches.open(PCACHE); const r = await c.match(key); if (r) hit = await r.blob(); } catch (_) {}
      if (hit && hit.size) return done(hit);
      const b = await docBlob(d); done(b);
      try { const c = await caches.open(PCACHE); await c.put(key, new Response(b, { headers: { "Content-Type": "image/jpeg" } })); } catch (_) {}
    })().catch(e => { console.warn("photo", e); S.purl[d.id] = "x"; if (S.view === "home") draw(); });
  }
  return null;
}
const photoSrc = d => photoUrl(d) || (d && d.thumb) || null;
// start every photo as soon as the list arrives, not when its part of the screen is drawn
function warmPhotos() {
  S.docsReady = true;
  const ix = {}; PLACES.concat(["day"]).forEach(p => { const d = photoOf(p); if (d) ix[p] = { id: d.id, thumb: d.thumb || (S.thumbs || {})[d.id] || null, chunks: d.chunks || 1, type: d.type, at: d.at }; });
  try { localStorage.setItem(PIDX, JSON.stringify(ix)); } catch (_) {}
  (S.docs || []).filter(d => d.kind === "photo").forEach(d => photoUrl(d));
}
// start the photos this phone already knows, before the shared list arrives
setTimeout(() => { try { Object.values(pidx()).forEach(x => photoUrl(Object.assign({ kind: "photo" }, x))); } catch (_) {} }, 0);
// a photo uploaded before tiny copies existed gets one, once, so the next opening (on both phones) shows it at once
function backfillThumb(d, blob) {
  if (d.thumb || !S.bid || (S.thumbDone || {})[d.id]) return; (S.thumbDone = S.thumbDone || {})[d.id] = 1;
  const img = new Image(), u = URL.createObjectURL(blob);
  img.onload = () => { try { const k = 32 / Math.max(img.width, img.height), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k)); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); const t = c.toDataURL("image/jpeg", 0.5); (S.thumbs = S.thumbs || {})[d.id] = t; if (S.docsReady && (S.docs || []).some(x => x.id === d.id)) DB.updDoc(S.bid, d.id, { thumb: t }); } catch (_) {} URL.revokeObjectURL(u); };
  img.src = u;
}
async function uploadPhoto(file, place) {
  if (!/^image\//.test(file.type)) return toast("אפשר להעלות רק תמונה");
  toast("מעלה את התמונה...");
  try {
    const data = await shrinkImage(file, 1400, 0.72), thumb = await shrinkImage(file, 32, 0.5), b64 = data.slice(data.indexOf(",") + 1), parts = [];
    for (let k = 0; k < b64.length; k += PART) parts.push(b64.slice(k, k + PART));
    const old = (S.docs || []).filter(d => d.kind === "photo" && d.place === place);
    const blob = await (await fetch(data)).blob();
    const id = await DB.addDoc(S.bid, { kind: "photo", place, thumb, name: "תמונה", type: "image/jpeg", size: Math.round(b64.length * 0.75), at: Date.now(), by: S.user.uid }, parts);
    S.purl = S.purl || {}; S.purl[id] = URL.createObjectURL(blob);
    try { const c = await caches.open(PCACHE); await c.put(new Request(location.origin + "/__photo/" + id), new Response(blob, { headers: { "Content-Type": "image/jpeg" } })); } catch (_) {}
    old.forEach(d => DB.delDoc(S.bid, d.id, d.chunks || 1));
    toast("התמונה נשמרה");
  } catch (e) { console.warn(e); toast("העלאת התמונה לא הצליחה. נסו שוב"); }
}

/* ---------- the home screen ---------- */
// every card opens on a tap to show more, and closes on another tap
const hx = place => !!(S.hx || {})[place];
function stage(place, card, open = true) {
  const d = photoOf(place), full = photoUrl(d), u = full || (d && d.thumb);
  return `<div class="stage"><div class="photo${u ? " has" : ""}">${u ? `<img src="${u}" alt=""${full ? "" : ' class="blur"'}><button class="ph-edit" data-ph="${place}" aria-label="החלפת התמונה">${HIC.cam}</button>`
    : `${RINGS("ph-art")}${d && (S.purl || {})[d.id] === "x" ? `<button class="ph-add" data-phr="${esc(d.id)}">${HIC.cam}התמונה לא נטענה. לנסות שוב</button>` : `<button class="ph-add" data-ph="${place}">${HIC.cam}${d ? "טוען את התמונה..." : "הוספת תמונה"}</button>`}`}</div><div class="float${open ? " pfx" : ""}${hx(place) ? " open" : ""}"${open ? ` data-pfx="${place}" role="button" tabindex="0" aria-expanded="${hx(place)}"` : ""}>${card}</div></div>`;
}
const head = (n, title, sub, go, goTo, small) => `<div class="hh${small ? " sm" : ""}"><h2 class="sec" style="margin:0">${esc(title)}</h2><span class="hn num">${n}</span>${sub ? `<p>${esc(sub)}</p>` : ""}</div>
  ${go ? `<button class="hgo" data-go="${goTo}">${esc(go)}${HIC.arrow}</button>` : ""}`;

function homeHtml() {
  const B = S.board, W = B.wedding, L = S.items.filter(okEv), done = L.filter(i => i.done).length, pct = L.length ? Math.round(done / L.length * 100) : 0;
  const dd = W ? diffDays(W) : null;
  let h = `<input type="file" id="ph_f" accept="image/*" class="hidden">`;

  // 01 profile
  const av = photoSrc(photoOf("profile"));
  const ring = `<svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="24" fill="none" stroke="var(--soft)" stroke-width="3"/><circle cx="28" cy="28" r="24" fill="none" stroke="var(--gold)" stroke-width="3" stroke-linecap="round" stroke-dasharray="${(pct / 100 * 150.8).toFixed(1)} 151" transform="rotate(-90 28 28)"/><text x="28" y="32" text-anchor="middle" font-size="12" fill="var(--ink2)" font-family="Heebo">${pct}%</text></svg>`;
  h += `<section class="hsec first">${head("01", "הפרופיל שלכם", "", "", "", true)}${stage("profile", `
    <div class="pf"><span class="av">${av ? `<img src="${av}" alt="">` : `<span>${esc(P.me[0] || "")}${esc(P.wife[0] || "")}</span>`}</span><div><b>${esc(P.me)} ו${esc(P.wife)}</b><small>${W ? (hx("profile") ? `${esc(longD(W))}<br>${esc(hebD(W, true))}` : esc(fmtLong(W))) : "עוד לא נקבע תאריך"}</small></div></div>
    <div class="fdiv"></div>
    <div class="cdn">${W ? `<div class="big num">${dd >= 0 ? dd : 0}<small>${dd === 0 ? "היום החתונה" : "ימים"}</small></div>` : `<button class="btn sec" data-go="settings">קביעת תאריך</button>`}<div class="ring">${ring}<span>${isW() ? "מהמחברת בוצע" : "מהמשימות בוצעו"}</span></div></div>
    ${hx("profile") ? nextTwo() + secProgress() : ""}`)}</section>`;

  // 02 guests
  const st = guestStats();
  h += `<section class="hsec">${head("02", "אורחים", "מי מגיע, ומי עוד לא ענה.", "לרשימת האורחים", "guests")}${stage("guests", st.invited ? `
    <div class="yn"><div><small>הזמנו</small><span class="big num">${st.invited}</span></div><span class="sep"></span><div><small>אישרו הגעה</small><span class="big num">${st.yes}</span></div></div>
    <div class="fdiv"></div><div class="blabel num">${st.pending + st.maybe} עוד לא ענו, ${st.no} לא מגיעים${st.commit ? `, התחייבות לאולם ${st.commit}` : ""}</div>${hx("guests") ? guestsMore() : ""}`
    : `<div class="big" style="font-size:30px">עוד אין מוזמנים</div><div class="fdiv"></div><div class="blabel">מוסיפים מהטלפון או מדביקים רשימה, ואישורי ההגעה נספרים כאן.</div>`)}</section>`;

  // 03 budget
  const m = moneyStats(), V = (S.vendors || []).filter(v => v.status === "closed" && num(v.price));
  const bySec = {}; V.forEach(v => { const k = SN[v.section] || v.name || "אחר"; bySec[k] = (bySec[k] || 0) + num(v.price); });
  const rows = Object.entries(bySec).sort((a, b) => b[1] - a[1]), tot = rows.reduce((s, [, n]) => s + n, 0);
  const top = rows.slice(0, 4); if (rows.length > 4) top.push(["אחר", rows.slice(4).reduce((s, [, n]) => s + n, 0)]);
  const COL = ["var(--gold)", "var(--ink)", "var(--sand)", "var(--stone)", "#C9BFAF"];
  const total = m.budget != null ? m.budget : m.committed;
  h += `<section class="hsec">${head("03", "תקציב", "כל ספק, כל מקדמה, עד השקל.", "לספקים וכסף", "info")}${stage("budget", `
    <div class="blabel">${m.budget != null ? "תקציב כולל" : "סגרתם עד עכשיו"}</div><div class="big num" style="margin-top:4px">${money(total || 0)}</div>
    ${top.length ? `<div class="stack" aria-hidden="true">${top.map(([, n], k) => `<i style="flex:${n};background:${COL[k]}"></i>`).join("")}</div>
      <div>${top.map(([name, n], k) => `<div class="brow"><span class="d" style="background:${COL[k]}"></span><span>${esc(name)}</span><span class="p num">${Math.round(n / tot * 100)}%</span></div>`).join("")}</div>`
    : `<div class="fdiv"></div><p class="blabel" style="margin:0">כשסוגרים ספק עם מחיר, הוא מופיע כאן עם החלק שלו מהתקציב.</p>`}
    ${hx("budget") ? budgetMore(m) : ""}
    ${m.budget != null && m.committed ? `<div class="fdiv" style="margin-bottom:10px"></div><div class="brow" style="border:0"><span>סגרתם</span><span class="p num" style="margin-inline-start:auto">${money(m.committed)} מתוך ${money(m.budget)}</span></div>` : ""}`)}</section>`;

  // 04 calendar
  h += `<section class="hsec">${head("04", "יומן", "כל המשימות והתאריכים, במקום אחד.", "למשימות שלי", "today")}${stage("cal", calCard(L))}</section>`;

  // 05 the wedding day, one for each of us
  const hk = S.homeFor || (isW() ? "wife" : "me"), DD = dayFor(hk), tl = x => `<div class="hday"><span class="num">${esc(x.time || "")}</span><span class="hdot${forOf(x) !== "both" ? " d-" + forOf(x) : ""}" aria-hidden="true"></span><span>${esc(x.what || "")}${hx("day") && (x.place || x.who) ? `<small class="hsub">${esc([x.place, x.who, x.phone].filter(Boolean).join(" · "))}</small>` : ""}</span></div>`;
  h += `<section class="hsec">${head("05", "יום החתונה", "הלו\"ז של כל אחד מכם, מהבוקר ועד החופה.", "ללו\"ז המלא", "day")}${stage("day", `
    <div class="seg hseg" role="group" aria-label="של מי">${[["me", P.me], ["wife", P.wife]].map(([key, n]) => `<button class="chip${hk === key ? " on" : ""}" data-hdf="${key}" aria-pressed="${hk === key}">היום של ${esc(n)}</button>`).join("")}</div>
    <div class="fdiv" style="margin-top:12px"></div>
    ${DD.length ? `<div class="hdays">${(hx("day") ? DD : DD.slice(0, 6)).map(tl).join("")}</div>${!hx("day") && DD.length > 6 ? `<div class="blabel" style="margin-top:8px">ועוד ${DD.length - 6} שלבים. לחיצה מראה הכל</div>` : ""}` : `<div class="blabel">עוד אין לו"ז ליום החתונה. ב"ללו"ז המלא" אפשר להתחיל מלו"ז לדוגמה עם היום של כל אחד.</div>`}`)}</section>`;

  // 06 seating
  h += `<section class="hsec">${head("06", "סידור שולחנות", "מי יושב ליד מי.", "להושבה", "seat")}${stage("seat", seatCard() + (hx("seat") ? seatMore() : ""))}</section>`;
  return h;
}

// the next thing to decide and the next payment: one line each
function nextTwo() {
  const T = today(), open = S.items.filter(i => !i.done && okEv(i));
  const dec = open.filter(i => stOf(i) === "decide" || (cmpOf(i) && !vendorsFor(i).some(v => v.status === "closed"))).sort((a, b) => (a.due || "9") < (b.due || "9") ? -1 : 1)[0];
  const pay = moneyStats().upcoming[0];
  const line = (lbl, main, sub, go) => `<button class="nxt" data-go="${go}"><span class="nl">${lbl}</span><span class="nm">${main}</span>${sub ? `<span class="ns num">${sub}</span>` : ""}</button>`;
  return `<div class="fdiv"></div><div class="nxts">${line("ההחלטה הבאה", dec ? esc(dec.title) : "אין החלטות פתוחות", dec && dec.due ? esc(fmtD(dec.due)) + (dec.due < T ? " · באיחור" : "") : "", "today")}
    ${line("התשלום הבא", pay ? `${money(pay.p.amount)} ל${esc(pay.v.name)}` : "אין תשלומים פתוחים", pay ? [pay.p.due ? esc(fmtD(pay.p.due)) : "", pay.p.note ? esc(pay.p.note) : ""].filter(Boolean).join(" · ") : "", "info")}</div>`;
}
// where each big subject stands: closed, comparing, a quote, asked, or not started
const KEY_SECS = ["venue", "music", "photo", "dress", "chuppah", "invite"];
function secProgress() {
  const V = S.vendors || [];
  const rows = KEY_SECS.map(k => {
    const vs = V.filter(v => v.section === k && v.status !== "dropped"), cl = vs.find(v => v.status === "closed"), q = vs.filter(v => num(v.price) != null || v.status === "quote" || v.status === "met");
    const its = S.items.filter(i => i.section === k), dn = its.filter(i => i.done).length;
    const [st, cls, pct] = cl ? ["סגור: " + cl.name, "ok", 100] : q.length > 1 ? ["בהשוואה, " + q.length + " הצעות", "cmp", 60] : q.length ? ["הצעה אחת", "cmp", 40] : vs.length ? ["פנינו", "go", 20] : dn ? ["בתהליך", "go", Math.round(dn / its.length * 100)] : ["עוד לא התחלנו", "no", 0];
    return `<div class="sp sp-${cls}"><span class="sn">${esc(SN[k] || k)}</span><span class="ss">${esc(st)}</span><span class="cbar"><i style="width:${pct}%"></i></span></div>`;
  }).join("");
  return `<div class="fdiv"></div><div class="sps">${rows}</div>`;
}
function calCard(L) {
  const T = today(), base = parse(T); base.setDate(1); base.setMonth(base.getMonth() + (S.calM || 0));
  const y = base.getFullYear(), mo = base.getMonth(), first = new Date(y, mo, 1).getDay(), dim = new Date(y, mo + 1, 0).getDate(), prevDim = new Date(y, mo, 0).getDate();
  const key = d => `${y}-${String(mo + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const dues = new Set(L.filter(i => !i.done && i.due).map(i => i.due));
  let cells = ["א", "ב", "ג", "ד", "ה", "ו", "ש"].map(d => `<span class="dw">${d}</span>`).join("");
  for (let k = 0; k < first; k++) cells += `<span class="dd out num">${prevDim - first + k + 1}</span>`;
  for (let d = 1; d <= dim; d++) { const k = key(d), tap = dues.has(k) || k === S.board.wedding, tag = tap ? "button" : "span";
    cells += `<${tag} class="dd num${k === T ? " td" : ""}${dues.has(k) ? " has" : ""}${k === S.board.wedding ? " wd" : ""}${k === S.calDay ? " sel" : ""}"${tap ? ` data-cd="${k}" aria-pressed="${k === S.calDay}"` : ""}${k === S.board.wedding ? ' aria-label="יום החתונה"' : ""}><b>${d}</b></${tag}>`; }
  const tail = (7 - (first + dim) % 7) % 7; for (let k = 1; k <= tail; k++) cells += `<span class="dd out num">${k}</span>`;
  const up = L.filter(i => !i.done && i.due && i.due >= T).sort((a, b) => (a.due + (a.time || "99")) < (b.due + (b.time || "99")) ? -1 : 1).slice(0, hx("cal") ? 8 : 2);
  const when = i => i.due === T ? (i.time || "היום") : i.due === addDays(T, 1) ? (i.time ? "מחר " + i.time : "מחר") : new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "numeric" }).format(parse(i.due));
  return `<div class="cdn" style="align-items:center"><div class="calh">${esc(new Intl.DateTimeFormat("he-IL", { month: "long", year: "numeric" }).format(base))}</div>
      <span style="display:flex"><button class="ibtn" data-cm="-1" aria-label="החודש הקודם">${HIC.prev}</button><button class="ibtn" data-cm="1" aria-label="החודש הבא">${HIC.next}</button></span></div>
    <div class="cal">${cells}</div><div class="fdiv"></div>
    ${S.calDay ? dayList(L) : `<div class="nexts">${up.length ? up.map(i => `<button class="next" data-ci="${esc(i.id)}"><span class="num">${esc(when(i))}</span><span>${esc(i.title)}</span></button>`).join("") : `<div class="blabel">אין משימות עם תאריך קדימה</div>`}</div>`}`;
}

// what opens under each card
function budgetMore(m) {
  const V = (S.vendors || []).filter(v => v.status === "closed");
  const rows = V.map(v => { const fp = finalPrice(v) || 0, pd = paysOf(v).filter(p => p.paid).reduce((s, p) => s + (num(p.amount) || 0), 0);
    return `<div class="mrow"><span>${esc(v.name || "")}<small>${esc(SN[v.section] || "")}</small></span><span class="num">${money(fp)}<small>${fp - pd > 0 ? "נשאר " + money(fp - pd) : "שולם הכל"}</small></span></div>`; }).join("");
  const up = m.upcoming.slice(0, 3).map(({ v, p }) => `<div class="mrow"><span>${esc(p.label || "תשלום")} ל${esc(v.name || "")}<small>${esc([p.due ? fmtD(p.due) : "", p.note || ""].filter(Boolean).join(" · "))}</small></span><span class="num">${money(p.amount)}</span></div>`).join("");
  return `<div class="fdiv"></div><div class="more">${rows ? `<b class="mh">הספקים שסגרנו</b>${rows}` : `<div class="blabel">עוד לא נסגר אף ספק.</div>`}${up ? `<b class="mh">התשלומים הבאים</b>${up}` : ""}<div class="mrow tot"><span>שולם עד עכשיו</span><span class="num">${money(m.paid)}</span></div></div>`;
}
function guestsMore() {
  const G = guestsAll(), groups = {};
  G.forEach(g => { const k = (g.group || "").trim() || "בלי קבוצה"; const o = groups[k] = groups[k] || { n: 0, yes: 0 }; o.n += gN(g); if (g.rsvp === "yes") o.yes += gN(g); });
  const rows = Object.entries(groups).sort((a, b) => b[1].n - a[1].n).map(([k, o]) => `<div class="mrow"><span>${esc(k)}</span><span class="num">${o.yes ? `${o.yes} מגיעים מתוך ${o.n}` : o.n}</span></div>`).join("");
  const pend = G.filter(g => !g.rsvp || g.rsvp === "pending" || g.rsvp === "maybe").map(g => g.name).filter(Boolean);
  return `<div class="fdiv"></div><div class="more"><b class="mh">לפי קבוצה</b>${rows}${pend.length ? `<b class="mh">עוד לא ענו</b><p class="names">${esc(pend.slice(0, 14).join(", "))}${pend.length > 14 ? ` ועוד ${pend.length - 14}` : ""}</p>` : ""}</div>`;
}
function seatMore() {
  const T = tablesAll(); if (!T.length) return "";
  return `<div class="fdiv"></div><div class="more">${T.map(t => { const here = guestsAll().filter(g => g.table === t.id && g.rsvp !== "no"), load = here.reduce((s, g) => s + gN(g), 0);
    return `<div class="mrow${num(t.size) && load > num(t.size) ? " over" : ""}"><span>${esc(t.name || "שולחן")}<small>${esc(here.slice(0, 4).map(g => g.name).join(", "))}${here.length > 4 ? " ועוד " + (here.length - 4) : ""}</small></span><span class="num">${load}/${num(t.size) || "?"}</span></div>`; }).join("")}</div>`;
}
// a tapped day in the calendar: what is on it, each one opens
function dayList(L) {
  const k = S.calDay, its = L.filter(i => i.due === k).sort((a, b) => (a.done - b.done) || ((a.time || "99") < (b.time || "99") ? -1 : 1));
  const dd = diffDays(k), left = dd === 0 ? "היום" : dd === 1 ? "מחר" : dd === -1 ? "אתמול" : dd > 0 ? `עוד ${dd} ימים` : `לפני ${-dd} ימים`;
  const head = `${longD(k)} · ${hebD(k)}${k === S.board.wedding ? " · יום החתונה" : ""}`;
  return `<div class="daysel"><div class="dsh"><span><b>${esc(head)}</b><span class="dleft num${dd < 0 ? " past" : ""}">${esc(left)}</span></span><button class="ibtn sm" data-cd="${k}" aria-label="סגירה">${IC.close}</button></div>
    ${its.length ? its.map(i => `<button class="next${i.done ? " dn" : ""}" data-ci="${esc(i.id)}"><span class="num">${esc(i.time || "")}</span><span>${esc(i.title)}${i.done ? " · בוצע" : ""}</span></button>`).join("") : `<div class="blabel">${k === S.board.wedding ? "החתונה!" : "אין משימות ביום הזה"}</div>`}</div>`;
}
// up to three tables drawn as a floor plan: a seat for each place, filled by who sits there
function seatCard() {
  const T = tablesAll(), G = guestsAll().filter(g => g.rsvp !== "no"), total = G.reduce((s, g) => s + gN(g), 0);
  const seated = G.filter(g => g.table && T.some(t => t.id === g.table)).reduce((s, g) => s + gN(g), 0);
  const show = (T.length ? T : [{ id: "a", name: "שולחן 1", size: 8 }, { id: "b", name: "שולחן 2", size: 8 }, { id: "c", name: "שולחן 3", size: 8 }]).slice(0, 3);
  const SC = { me: "var(--gold)", wife: "var(--sand)", both: "var(--stone)" };
  const W = 340, Hh = 190, cx = [W * 0.82, W * 0.5, W * 0.18], cy = [Hh * 0.58, Hh * 0.4, Hh * 0.58];
  let svg = "";
  show.forEach((t, k) => {
    const size = Math.max(1, Math.min(14, num(t.size) || 8)), who = [];
    G.filter(g => g.table === t.id).forEach(g => { for (let n = 0; n < gN(g) && who.length < size; n++) who.push(g); });
    const x = cx[k], y = cy[k], R = 42;
    for (let s = 0; s < size; s++) {
      const a = -Math.PI / 2 + s * 2 * Math.PI / size, sx = x + R * Math.cos(a), sy = y + R * Math.sin(a), g = who[s];
      svg += g ? `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="8.5" fill="${SC[g.side] || SC.both}"/>${s % 3 === 0 ? `<text x="${sx.toFixed(1)}" y="${(sy + 3.5).toFixed(1)}" text-anchor="middle" font-size="9" fill="#fff" font-family="Heebo">${esc((g.name || "").trim()[0] || "")}</text>` : ""}`
        : `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="8" fill="none" stroke="var(--sand)" stroke-width="1.1" stroke-dasharray="2.5 2.5"/>`;
    }
    svg += `<circle cx="${x}" cy="${y}" r="27" fill="#fff" stroke="rgba(64,50,36,.07)"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" fill="var(--ink2)" font-family="Heebo">${esc(String(t.name || "").slice(0, 10))}</text>`;
  });
  return `<div class="seatmap"><svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${T.length ? `${seated} אורחים הושבו ב-${T.length} שולחנות` : "עוד אין שולחנות"}">${svg}</svg></div><div class="fdiv"></div>
    <div class="blabel num">${T.length ? `<b style="font-size:20px;color:var(--ink);font-weight:500">${seated}</b>/${total} אורחים הושבו${T.length > 3 ? `, ${T.length} שולחנות` : ""}` : "עוד אין שולחנות. מוסיפים שולחנות ומושיבים קבוצות שלמות בלחיצה."}</div>`;
}

/* ---------- taps ---------- */
function homeClick(e) {
  const t = e.target, hit = s => t.closest(s);
  const g = hit("[data-go]"); if (g) {
    const to = g.dataset.go;
    if (to === "settings") { if (!wait()) settings(); return true; }
    if (to === "guests" || to === "seat" || to === "day") { S.esub = to; S.view = "event"; if (to === "day") S.dayFor = S.homeFor || (isW() ? "wife" : "me"); } else if (to === "today") { S.view = "book"; S.range = "today"; } else S.view = to;
    LS.set("view", S.view); draw(); window.scrollTo(0, 0); return true;
  }
  const pr = hit("[data-phr]"); if (pr) { delete S.purl[pr.dataset.phr]; draw(); return true; }
  const ph = hit("[data-ph]"); if (ph) { if (wait()) return true; S.phPlace = ph.dataset.ph; const f = $("#ph_f"); f && f.click(); return true; }
  const hd = hit("[data-hdf]"); if (hd) { S.homeFor = hd.dataset.hdf; draw(); return true; }
  const px = !hit("button,a,input") && hit("[data-pfx]"); if (px) { S.hx = S.hx || {}; S.hx[px.dataset.pfx] = !S.hx[px.dataset.pfx]; draw(); return true; }
  const cd = hit("[data-cd]"); if (cd) { S.calDay = S.calDay === cd.dataset.cd ? null : cd.dataset.cd; draw(); return true; }
  const ci = hit("[data-ci]"); if (ci) { const it = S.items.find(x => x.id === ci.dataset.ci); if (it) editItem(it); return true; }
  const cm = hit("[data-cm]"); if (cm) { S.calM = (S.calM || 0) + Number(cm.dataset.cm); S.calDay = null; draw(); return true; }
  return false;
}
function homeChange(e) { if (e.target.id === "ph_f" && e.target.files && e.target.files[0]) { const f = e.target.files[0]; e.target.value = ""; uploadPhoto(f, S.phPlace || "profile"); } }
