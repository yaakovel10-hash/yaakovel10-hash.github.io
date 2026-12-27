/* חתונה: לשונית "האירוע" - אורחים, הושבה, לו"ז יום החתונה ומסמכים.
   נטען לפני app.js, ומשתמש בעזרים שלו (S, DB, $, esc, sheet...) רק בזמן ריצה. */
"use strict";
const DAY_URL = "https://us-central1-soldier-management-76628.cloudfunctions.net/erusinDay";
const RSVP = { pending: "לא ענו", yes: "מגיעים", maybe: "אולי", no: "לא מגיעים" };
const SUBS = [["guests", "אורחים"], ["seat", "הושבה"], ["day", "לו\"ז היום"], ["docs", "מסמכים"]];
const DOCK = { contract: "חוזה", quote: "הצעת מחיר", receipt: "קבלה", rabbanut: "רבנות", other: "אחר" };
const FOODS = ["צמחוני", "טבעוני", "ללא גלוטן", "אלרגיה לאגוזים", "כשרות מהדרין", "ילד"];
const sideName = k => k === "me" ? "צד " + P.me : k === "wife" ? "צד " + P.wife : "משותף";
const gN = g => Math.max(1, Math.min(50, Math.round(num(g.count) || 1)));
const guestsAll = () => S.guests || [];
const tablesAll = () => (Array.isArray(S.board && S.board.tables) ? S.board.tables : []).filter(t => t && t.id);
// every step of the wedding day belongs to the groom, the bride, or both; each of them sees his own day with the shared parts
const FOR = () => ({ me: P.me, wife: P.wife, both: "שניהם" });
const forOf = x => x && (x.for === "me" || x.for === "wife") ? x.for : "both";
const dayFor = k => dayAll().filter(x => k === "all" || forOf(x) === k || forOf(x) === "both");
const forTag = x => forOf(x) === "both" ? "" : `<span class="tag for-${forOf(x)}">${esc(FOR()[forOf(x)])}</span>`;
const dayAll = () => (Array.isArray(S.board && S.board.day) ? S.board.day : []).filter(x => x && x.id).sort((a, b) => (a.time || "99") < (b.time || "99") ? -1 : 1);
const groupsAll = () => [...new Set(guestsAll().map(g => (g.group || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "he"));
const seatedLoad = id => guestsAll().filter(g => g.table === id && g.rsvp !== "no").reduce((s, g) => s + gN(g), 0);
const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";

function guestStats() {
  const G = guestsAll(), sum = f => G.filter(f).reduce((s, g) => s + gN(g), 0);
  return { invited: sum(() => true), yes: sum(g => g.rsvp === "yes"), no: sum(g => g.rsvp === "no"), maybe: sum(g => g.rsvp === "maybe"), pending: sum(g => !RSVP[g.rsvp] || g.rsvp === "pending"),
    shuttle: sum(g => g.shuttle && g.rsvp !== "no"), food: G.filter(g => g.food && g.rsvp !== "no").length, me: sum(g => g.side === "me"), wife: sum(g => g.side === "wife"), both: sum(g => !g.side || g.side === "both"),
    commit: num(S.board && S.board.guestCommit), families: G.length };
}

/* ---------- the tab ---------- */
function eventHtml() {
  const sub = SUBS.some(([k]) => k === S.esub) ? S.esub : "guests";
  const head = `<div class="who" role="group" aria-label="האירוע">${SUBS.map(([k, n]) => `<button class="chip${sub === k ? " on" : ""}" data-esub="${k}" aria-pressed="${sub === k}">${n}</button>`).join("")}</div>`;
  return head + (sub === "guests" ? guestsHtml() : sub === "seat" ? seatHtml() : sub === "day" ? dayHtml() : docsHtml());
}

// what was written earlier in the notebook's guest-list tasks (notes and answers), ready to move over
function srcLines(i) {
  const raw = [...notesOf(i).map(n => n.t), ...Object.values(i.ans || {}).filter(v => typeof v === "string")].join("\n");
  return raw.split(/\n+/).map(l => l.trim()).filter(Boolean).flatMap(l => { const parts = l.split(/[,،;]+/).map(x => x.trim()).filter(Boolean);
    return parts.length > 1 && parts.every(x => !/\d/.test(x)) ? parts : [l]; }).filter(l => l.replace(/[^\p{L}]/gu, "").length >= 2);
}
const guestSources = () => (S.items || []).filter(i => /מוזמנ|אורחים/.test(i.title || "") && !i.guestsMoved && srcLines(i).length);
const srcSide = i => i.id === "t-i2" || i.tpl === "i2" || i.person === "myParents" ? "me" : i.id === "t-i3" || i.tpl === "i3" || i.person === "herParents" ? "wife" : "both";
function guestsHtml() {
  const st = guestStats(), G = guestsAll(), f = S.gf || "all";
  const expect = st.yes + st.maybe + st.pending, pct = st.commit ? Math.min(100, Math.round(st.yes / st.commit * 100)) : 0;
  let h = `<div class="ibox money"><div class="mgrid"><div><span class="il">מוזמנים</span><b class="num">${st.invited}</b></div><div><span class="il">אישרו הגעה</span><b class="num">${st.yes}</b></div><div><span class="il">לא ענו או אולי</span><b class="num">${st.pending + st.maybe}</b></div><div><span class="il">לא מגיעים</span><b class="num">${st.no}</b></div></div>
    <div class="irow"><span class="il">התחייבות לאולם</span><button class="mbtn num" id="g_commit">${st.commit ? st.commit + " מוזמנים" : "קביעה"}${IC.edit}</button></div>
    ${st.commit ? `<div class="bar2" aria-hidden="true"><i style="width:${pct}%"></i></div><p class="hint num" style="margin:0 0 6px">${st.yes} אישרו מתוך ${st.commit}${expect > st.commit ? ` · אם כל מי שלא ענה יגיע: ${expect}, יותר מההתחייבות` : expect < st.commit ? ` · גם אם כולם יגיעו: ${expect}, פחות מההתחייבות` : ""}</p>` : ""}
    <p class="hint num" style="margin:0 0 8px">${sideName("me")} ${st.me} · ${sideName("wife")} ${st.wife} · משותף ${st.both}${st.shuttle ? ` · הסעה ${st.shuttle}` : ""}${st.food ? ` · רגישויות אוכל ${st.food}` : ""}</p></div>`;
  h += guestSources().map(i => { const n = srcLines(i).length; return `<div class="ibox" style="margin-top:12px;padding:12px 14px"><b>${n === 1 ? "שורה אחת" : n + " שורות"} שכתבת במשימה "${esc(i.title)}"</b><p class="hint" style="margin:4px 0 8px">אפשר להעביר אותן לרשימת האורחים. לפני השמירה רואים הכל ומתקנים.</p><button class="btn sec" data-gsrc="${esc(i.id)}">העברה לרשימת האורחים</button></div>`; }).join("");
  h += `<div class="acts" style="margin-top:12px"><button class="btn" id="g_add">${IC.plus}אורח</button>${"contacts" in navigator && "select" in (navigator.contacts || {}) ? `<button class="btn sec" id="g_ct">${IC.users}מאנשי הקשר</button>` : ""}<button class="btn sec" id="g_paste">הדבקת רשימה</button></div>`;
  h += `<details class="ibox" style="margin-top:12px;padding:10px 14px"${S.gfind ? " open" : ""}><summary style="min-height:32px;display:flex;align-items:center;font-weight:600">חיפוש שם בכל האפליקציה</summary>
    <input class="inp" id="g_find" placeholder="שם של מוזמן" aria-label="חיפוש שם בכל המשימות, ההערות והספקים" value="${esc(S.gfind || "")}" style="margin-top:8px" autocomplete="off"><div id="g_found">${findHtml(S.gfind)}</div></details>`;
  if (!G.length) return h + `<p class="empty" style="margin-top:14px">עוד אין אורחים. מוסיפים אחד אחד, מאנשי הקשר בטלפון, או מדביקים רשימה (שורה לכל אחד).</p>`;
  h += guestList(G);
  return h + `<button class="btn sec wide" id="g_wa" style="margin-top:14px">${IC.chat}שליחת סיכום האורחים בוואטסאפ</button>`;
}
/* the list of names, like the first version of the app: group chips, a summary, the guests by side,
   a tap on the round button changes the RSVP, a long press starts marking several to put them in a group */
const grpOf = g => String(g.group || "").trim();
const RSHORT = { pending: "?", yes: "מגיע", maybe: "אולי", no: "לא" };
const SIDES = [["me", "צד " + "יעקב"], ["wife", "צד חושן"], ["both", "משותף"]];
// a chip counts people, like the totals: a family of 5 is 5, not 1
const headN = L => L.reduce((n, g) => n + gN(g), 0);
function guestList(G) {
  const gn = groupsAll(); let gg = S.gg || "all"; if (!["all", "none", "side:me", "side:wife"].includes(gg) && !gn.includes(gg)) gg = S.gg = "all";
  const bySide = k => G.filter(g => g.side === k);
  S.gset = S.gset || new Set();
  let h = `<div class="who gchips" role="group" aria-label="קבוצות">${[["all", "כולם", headN(G)], ["side:me", "צד חתן", headN(bySide("me"))], ["side:wife", "צד כלה", headN(bySide("wife"))], ...gn.map(n => [n, n, headN(G.filter(g => grpOf(g) === n))]), ["none", "בלי קבוצה", headN(G.filter(g => !grpOf(g)))]].filter(([k, , c]) => k === "all" || k.startsWith("side:") || c).map(([k, n, c]) => `<button class="chip${gg === k ? " on" : ""}" data-gg="${esc(k)}" aria-pressed="${gg === k}">${esc(n)} <span class="num">${c}</span></button>`).join("")}</div>
    <p class="hint" style="margin:6px 4px 0">לחיצה ארוכה על מוזמן מתחילה סימון של כמה מוזמנים, כדי לשייך אותם לקבוצה או לצד חתן או כלה</p>`;
  if (gn.includes(gg)) { const mine = G.filter(g => grpOf(g) === gg), onSide = k => mine.length && mine.every(g => g.side === k);
    h += `<div class="gsel-row" style="margin:10px 0 0;align-items:center"><span class="hint" style="flex:1;margin:0">כל הקבוצה ${esc(gg)}</span>${[["me", "לצד חתן"], ["wife", "לצד כלה"]].map(([k, t]) => `<button class="btn ${onSide(k) ? "" : "sec"}" data-gside="${k}" aria-pressed="${onSide(k)}">${onSide(k) ? "ב" + t.slice(1) : t}</button>`).join("")}</div>`; }
  const L = G.filter(g => gg === "all" || (gg.startsWith("side:") ? g.side === gg.slice(5) : gg === "none" ? !grpOf(g) : grpOf(g) === gg)).sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "he"));
  const sum = k => L.filter(g => (RSVP[g.rsvp] ? g.rsvp : "pending") === k || (k === "pending" && g.rsvp === "maybe")).reduce((n, g) => n + gN(g), 0);
  h += `<div class="gsum"><div><b class="num">${sum("yes")}</b><small>מגיעים</small></div><div><b class="num">${sum("pending")}</b><small>ממתינים</small></div><div><b class="num">${sum("no")}</b><small>לא מגיעים</small></div></div>`;
  if (gg.startsWith("side:")) h += L.length ? `<div class="vgh" style="margin-top:18px">${gg === "side:me" ? "צד חתן" : "צד כלה"} <small class="num">${headN(L)}</small></div><div class="list glist">${L.map(gcard).join("")}</div>` : `<p class="empty" style="margin-top:14px">עוד אין כאן אורחים. מסמנים אורחים בלחיצה ארוכה ומשייכים ל${gg === "side:me" ? "צד חתן" : "צד כלה"}.</p>`;
  else SIDES.forEach(([k, name]) => { const part = L.filter(g => (k === "both" ? !["me", "wife"].includes(g.side) : g.side === k)); if (!part.length) return;
    h += `<div class="vgh" style="margin-top:18px">המוזמנים ${k === "both" ? "המשותפים" : "של " + (k === "me" ? P.me : P.wife)} <small class="num">${part.reduce((n, g) => n + gN(g), 0)}</small></div><div class="list glist">${part.map(gcard).join("")}</div>`; });
  if (S.gsel) h += selBar(L);
  return h;
}
function gcard(g) {
  const st = RSVP[g.rsvp] ? g.rsvp : "pending", on = S.gset.has(g.id);
  return `<div class="gc g-${st}${on ? " sel" : ""}" data-gid="${esc(g.id)}"${S.gsel ? ` role="checkbox" aria-checked="${on}" tabindex="0"` : ""}>
    <button class="gst" data-gst aria-label="אישור הגעה של ${esc(g.name)}: ${esc(RSVP[st])}. לחיצה משנה"><span>${RSHORT[st]}</span></button>
    <div class="gb"><b>${esc(g.name || "בלי שם")}</b><span class="meta">${grpOf(g) ? `<span class="tag grp">${esc(grpOf(g))}</span>` : ""}${gN(g) > 1 ? `<span class="tag num">${gN(g)} אנשים</span>` : ""}${g.phone ? `<span class="tag num" dir="ltr">${esc(g.phone)}</span>` : ""}</span></div>
    <button class="ibtn" data-gedit aria-label="עריכת ${esc(g.name)}">${IC.edit}</button></div>`;
}
function selBar(L) {
  const n = S.gset.size, typed = S.gsg || "";
  return `<div id="gsel" role="region" aria-label="סימון מוזמנים"><div class="gsel-top"><b class="num">נבחרו ${n}</b><span class="acts" style="margin:0"><button class="btn sec" id="gs_all">${L.length && L.every(g => S.gset.has(g.id)) ? "בטל הכל" : "סמן הכל"}</button><button class="btn sec" id="gs_x">ביטול</button></span></div>
    ${groupsAll().length ? `<div class="who" style="margin:0">${groupsAll().map(x => `<button class="chip${typed === x ? " on" : ""}" data-sg="${esc(x)}" aria-pressed="${typed === x}">${esc(x)}</button>`).join("")}</div>` : ""}
    <div class="gsel-row"><input class="inp" id="gs_g" list="gs_gl" placeholder="בחר קבוצה או כתוב חדשה" aria-label="שם הקבוצה" value="${esc(typed)}" autocomplete="off"><datalist id="gs_gl">${groupsAll().map(x => `<option value="${esc(x)}">`).join("")}</datalist><button class="btn" id="gs_go"${n ? "" : " disabled"}>שייך</button></div>
    <div class="gsel-row"><button class="btn sec" id="gs_me"${n ? "" : " disabled"} style="flex:1">לצד חתן</button><button class="btn sec" id="gs_wife"${n ? "" : " disabled"} style="flex:1">לצד כלה</button></div>
    <button class="btn quiet" id="gs_clr"${n ? "" : " disabled"}>הסר קבוצה מהמסומנים</button></div>`;
}
function exitSel() { S.gsel = false; S.gset = new Set(); S.gsg = ""; draw(); }
function assignGroup(name) {
  const ids = [...S.gset]; if (!ids.length) return;
  DB.updGuests(S.bid, ids.map(id => [id, { group: name }]));
  toast(name ? `${ids.length} מוזמנים שויכו לקבוצה ${name}` : `הוסרה הקבוצה מ-${ids.length} מוזמנים`); exitSel();
}
// long press on a guest: start marking
(() => {
  let t = null, x0 = 0, y0 = 0;
  const stop = () => clearTimeout(t);
  document.addEventListener("pointerdown", e => {
    S.lpF = false; const c = e.target.closest && e.target.closest(".gc[data-gid]"); if (!c || S.view !== "event") return;
    x0 = e.clientX; y0 = e.clientY; stop();
    t = setTimeout(() => { S.lpF = true; S.gsel = true; (S.gset = S.gset || new Set()).add(c.dataset.gid); try { navigator.vibrate && navigator.vibrate(25); } catch (_) {} draw(); }, 480);
  });
  ["pointerup", "pointercancel", "scroll"].forEach(k => document.addEventListener(k, stop, true));
  document.addEventListener("pointermove", e => { if (Math.abs(e.clientX - x0) > 10 || Math.abs(e.clientY - y0) > 10) stop(); });
  document.addEventListener("contextmenu", e => { if (e.target.closest && e.target.closest(".gc[data-gid]")) e.preventDefault(); });
  document.addEventListener("click", e => {
    if (S.lpF) { S.lpF = false; e.stopImmediatePropagation(); e.preventDefault(); return; }
    const c = S.gsel && e.target.closest && e.target.closest(".gc[data-gid]");
    if (c) { e.stopImmediatePropagation(); e.preventDefault(); const id = c.dataset.gid; S.gset.has(id) ? S.gset.delete(id) : S.gset.add(id); draw(); }
  }, true);
})();

// look for a name in every task (title, notes, answers) and every vendor, to find where something was written
function findHtml(q) {
  q = (q || "").trim(); if (q.length < 2) return "";
  const hits = [], low = q.toLowerCase(), has = t => typeof t === "string" && t.toLowerCase().includes(low), cut = t => { const k = t.toLowerCase().indexOf(low); return (k > 30 ? "..." : "") + t.slice(Math.max(0, k - 30), k + q.length + 40); };
  (S.items || []).forEach(i => { const where = []; if (has(i.title)) where.push(["בכותרת", i.title]); notesOf(i).forEach(n => has(n.t) && where.push(["בהערה", n.t])); Object.values(i.ans || {}).forEach(v => has(v) && where.push(["בתשובה", v]));
    if (where.length) hits.push({ id: i.id, kind: "item", title: i.title || "משימה", where: where[0][0], text: cut(where[0][1]), done: i.done }); });
  (S.vendors || []).forEach(v => { const f = [v.name, v.note, v.incl].find(has); if (f) hits.push({ id: v.id, kind: "vendor", title: v.name || "ספק", where: "בספקים", text: cut(f) }); });
  (S.guests || []).forEach(g => { if (has(g.name) || has(g.group)) hits.push({ id: g.id, kind: "guest", title: g.name, where: "ברשימת האורחים", text: g.group || "" }); });
  if (!hits.length) return `<p class="hint" style="margin:8px 0 0">"${esc(q)}" לא כתוב באף משימה, הערה, ספק או אורח ברשימה הזו.</p>`;
  return `<p class="hint num" style="margin:8px 0 6px">${hits.length === 1 ? "נמצא מקום אחד" : "נמצאו " + hits.length + " מקומות"}</p><div class="list">${hits.slice(0, 30).map(x => `<button class="drow" data-find="${x.kind}:${esc(x.id)}"><span class="dbody"><b>${esc(x.title)}</b><span>${esc(x.where)}${x.done ? " · בוצעה" : ""}${x.text ? ": " + esc(x.text) : ""}</span></span></button>`).join("")}</div>`;
}
function rsvpMsg(g) {
  const W = S.board.wedding, d = W ? new Intl.DateTimeFormat("he-IL", { weekday: "long", day: "numeric", month: "long" }).format(parse(W)) : "";
  return `היי ${(g.name || "").split(" ")[0]}, נשמח לראות אותך בחתונה של ${P.me} ו${P.wife}${d ? " ב" + d : ""}. מגיעים? וכמה תהיו?`;
}

function seatHtml() {
  const T = tablesAll(), G = guestsAll().filter(g => g.rsvp !== "no"), total = G.reduce((s, g) => s + gN(g), 0), seated = G.filter(g => g.table && T.some(t => t.id === g.table)).reduce((s, g) => s + gN(g), 0);
  const cap = T.reduce((s, t) => s + (num(t.size) || 0), 0);
  const un = {}; G.filter(g => !g.table || !T.some(t => t.id === g.table)).forEach(g => { const k = (g.group || "").trim() || "בלי קבוצה"; un[k] = (un[k] || 0) + gN(g); });
  let h = `<div class="ibox money"><div class="mgrid"><div><span class="il">שולחנות</span><b class="num">${T.length}</b></div><div><span class="il">מקומות</span><b class="num">${cap}</b></div><div><span class="il">הושבו</span><b class="num">${seated}</b></div><div><span class="il">עוד לא הושבו</span><b class="num">${total - seated}</b></div></div>
    ${cap && total > cap ? `<p class="hint" style="margin:0 0 8px;color:var(--late)">יש ${total} אורחים (בלי מי שלא מגיע) ורק ${cap} מקומות.</p>` : ""}</div>`;
  if (Object.keys(un).length) h += `<p class="hint" style="margin:12px 4px 0">עוד לא הושבו: ${Object.entries(un).map(([k, n]) => esc(k) + " " + n).join(" · ")}</p>`;
  h += `<div class="acts" style="margin-top:12px"><button class="btn" id="t_add">${IC.plus}שולחן</button><button class="btn sec" id="t_many">כמה שולחנות</button></div>`;
  if (!T.length) return h + `<p class="empty" style="margin-top:14px">עוד אין שולחנות. מוסיפים שולחנות, ואז מושיבים בכל שולחן קבוצות שלמות או אורחים בודדים.</p>`;
  return h + `<div class="tgrid">${T.map(t => { const load = seatedLoad(t.id), size = num(t.size) || 0, over = size && load > size, names = guestsAll().filter(g => g.table === t.id && g.rsvp !== "no");
    return `<button class="tcard${over ? " over" : ""}" data-tid="${esc(t.id)}"><b>${esc(t.name || "שולחן")}</b><span class="num">${load}/${size || "?"}${over ? " · חריגה" : ""}</span><span class="bar2"><i style="width:${size ? Math.min(100, Math.round(load / size * 100)) : 0}%"></i></span><span class="tnames">${esc(names.slice(0, 3).map(g => g.name).join(", "))}${names.length > 3 ? " ועוד " + (names.length - 3) : ""}</span></button>`; }).join("")}</div>`;
}

function dayHtml() {
  const all = dayAll(), tok = S.board.dayTok, k = S.dayFor || "all", D = dayFor(k);
  const chips = all.length ? `<div class="who" role="group" aria-label="של מי" style="margin-top:12px">${[["all", "כל היום"], ["me", "של " + P.me], ["wife", "של " + P.wife]].map(([key, n]) => `<button class="chip${k === key ? " on" : ""}" data-dfor="${key}" aria-pressed="${k === key}">${esc(n)} <span class="num">${dayFor(key).length}</span></button>`).join("")}</div>` : "";
  let h = chips + (D.length ? `<div class="tline">${D.map(x => `<button class="titem" data-did="${esc(x.id)}"><span class="ttime num">${esc(x.time || "")}</span><span class="tdot${forOf(x) !== "both" ? " d-" + forOf(x) : ""}" aria-hidden="true"></span><span class="tbody"><b>${esc(x.what || "")}${k === "all" ? " " + forTag(x) : ""}</b>${x.place ? `<span>${esc(x.place)}</span>` : ""}${x.who ? `<span>${esc(x.who)}${x.phone ? " · " + esc(x.phone) : ""}</span>` : ""}</span></button>`).join("")}</div>`
    : `<p class="empty" style="margin-top:14px">${all.length ? "אין עדיין שלבים כאן." : `עוד אין לו"ז. אפשר להתחיל מלו"ז לדוגמה, עם יום של ${esc(P.me)} ויום של ${esc(P.wife)}, ולשנות. או להוסיף שלב אחר שלב.`}</p>`);
  h += `<div class="acts" style="margin-top:12px"><button class="btn" id="d_add">${IC.plus}שלב</button>${all.length ? "" : `<button class="btn sec" id="d_tpl">לו"ז לדוגמה</button>`}${D.length ? `<button class="btn sec" id="d_wa">${IC.chat}שליחה בוואטסאפ</button>` : ""}</div>`;
  h += `<div class="ibox" style="margin-top:14px;padding:12px 14px"><b>שיתוף לספקים ולמשפחה, בלי חשבון</b>${tok ? `<p class="hint" style="margin:6px 0">כל מי שיש לו את הקישור רואה את הלו"ז (רק לקריאה, בלי המשימות והכסף).</p><code class="key" id="d_link">${esc(DAY_URL + "?t=" + tok)}</code><div class="acts" style="margin-top:8px"><button class="btn sec" id="d_cp">העתקת הקישור</button><button class="btn sec" id="d_sh">${IC.chat}שליחה</button><button class="btn quiet" id="d_off" style="color:var(--late)">ביטול הקישור</button></div>` : `<p class="hint" style="margin:6px 0">קישור שאפשר לשלוח לצלם, ללהקה ולמשפחה. הם יראו את הלו"ז המעודכן, בלי להתקין כלום.</p><button class="btn sec" id="d_on">יצירת קישור</button>`}</div>`;
  return h;
}
function dayText() {
  const W = S.board.wedding;
  const k = S.dayFor || "all";
  return `לו"ז יום החתונה${k !== "all" ? " של " + FOR()[k] : ""}${W ? " · " + new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long", year: "numeric" }).format(parse(W)) : ""}\n` + dayFor(k).map(x => `${x.time || ""}  ${x.what || ""}${k === "all" && forOf(x) !== "both" ? " (" + FOR()[forOf(x)] + ")" : ""}${x.place ? " · " + x.place : ""}${x.who ? " · " + x.who : ""}${x.phone ? " " + x.phone : ""}`).join("\n");
}

function docsHtml() {
  const D = (S.docs || []).filter(d => d.kind !== "photo").sort((a, b) => (b.at || 0) - (a.at || 0));
  let h = `<div class="acts" style="margin-top:12px"><label class="btn" for="doc_f">${IC.plus}העלאת מסמך או תמונה</label><input type="file" id="doc_f" accept="image/*,application/pdf" class="hidden"></div>
    <p class="hint" style="margin:6px 4px 0">חוזים, הצעות מחיר, אישורי רבנות וצילומי קבלות. תמונות מוקטנות לבד, וקובץ PDF עד 5 MB.</p>`;
  if (!D.length) return h + `<p class="empty" style="margin-top:14px">עוד אין מסמכים.</p>`;
  h += `<input class="inp" id="doc_q" placeholder="חיפוש לפי שם, ספק או סוג" aria-label="חיפוש מסמכים" style="margin-top:12px" autocomplete="off">`;
  return h + `<div class="list" style="margin-top:10px">${D.map(d => `<button class="drow" data-docid="${esc(d.id)}" data-q="${esc(((d.name || "") + " " + (d.vname || "") + " " + (DOCK[d.kind] || "")).toLowerCase())}"><span class="dic">${/^image\//.test(d.type || "") ? ic('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 18 5-5 3 3 3-3 5 5"/>') : IC.link}</span><span class="dbody"><b>${esc(d.name || "מסמך")}</b><span>${esc(DOCK[d.kind] || DOCK.other)}${d.vname ? " · " + esc(d.vname) : ""} · ${esc(new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "numeric", year: "2-digit" }).format(new Date(d.at || Date.now())))} · ${esc(kb(d.size || 0))}</span></span></button>`).join("")}</div>`;
}

/* ---------- clicks, typing ---------- */
function eventInput(e) {
  const id = e.target.id;
  if (id === "gs_g") { S.gsg = e.target.value; $$("[data-sg]").forEach(b => { const on = b.dataset.sg === S.gsg; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); return; }
  if (id === "g_find") { S.gfind = e.target.value; const box = $("#g_found"); if (box) box.innerHTML = findHtml(S.gfind); return; }
  if (id === "g_q" || id === "doc_q") {
    const q = e.target.value.trim().toLowerCase(); if (id === "g_q") S.gq = e.target.value;
    $$(id === "g_q" ? ".grow2" : ".drow").forEach(r => r.classList.toggle("hidden", !!q && !r.dataset.q.includes(q)));
    if (id === "g_q") $$(".ggroup").forEach(g => g.classList.toggle("hidden", !g.querySelector(".grow2:not(.hidden)")));
  }
}
function eventChange(e) { if (e.target.id === "doc_f" && e.target.files && e.target.files[0]) { const f = e.target.files[0]; e.target.value = ""; uploadDoc(f); } }
function eventClick(e) {
  const t = e.target, hit = s => t.closest(s);
  const es = hit("[data-esub]"); if (es) { S.esub = es.dataset.esub; S.gsel = false; S.gset = new Set(); draw(); return true; }
  if (hit("label[for=doc_f]") || hit("#doc_f")) return false;
  if ((hit("#g_add") || hit("#g_ct") || hit("#g_paste") || hit("#g_commit") || hit("#t_add") || hit("#t_many") || hit("[data-tid]") || hit("#d_add") || hit("#d_tpl") || hit("[data-did]") || hit("#d_on") || hit("#d_off") || hit("[data-gopen]") || hit("[data-docid]")) && wait()) return true;
  if (hit("#g_add")) { editGuest(null); return true; }
  if (hit("#g_paste")) { pasteGuests(); return true; }
  const gs = hit("[data-gsrc]"); if (gs) { const it = (S.items || []).find(i => i.id === gs.dataset.gsrc); if (it) pasteGuests(srcLines(it).join("\n"), srcSide(it), it.id); return true; }
  if (hit("#g_ct")) { pickContacts(); return true; }
  if (hit("#g_commit")) { numSheet("התחייבות לאולם", "כמה אורחים התחייבתם מול האולם", S.board.guestCommit, n => DB.updBoard(S.bid, { guestCommit: n })); return true; }
  if (hit("#g_wa")) { const s = guestStats(); openWa(`אורחים לחתונה\nמוזמנים: ${s.invited}\nאישרו: ${s.yes}\nלא ענו או אולי: ${s.pending + s.maybe}\nלא מגיעים: ${s.no}${s.commit ? "\nהתחייבות לאולם: " + s.commit : ""}${s.shuttle ? "\nהסעה: " + s.shuttle : ""}\n${sideName("me")}: ${s.me} · ${sideName("wife")}: ${s.wife} · משותף: ${s.both}`); return true; }
  const fd = hit("[data-find]"); if (fd) { const [k, id] = fd.dataset.find.split(/:(.*)/s);
    if (k === "item") { const it = (S.items || []).find(i => i.id === id); if (it) editItem(it); }
    else if (k === "vendor") { const v = (S.vendors || []).find(x => x.id === id); if (v && typeof editVendor === "function") editVendor(v); }
    else { const g = guestsAll().find(x => x.id === id); if (g) editGuest(g); } return true; }
  const gg = hit("[data-gg]"); if (gg) { S.gg = gg.dataset.gg; draw(); return true; }
  const gsb = hit("[data-gst]"); if (gsb) { const g = guestsAll().find(x => x.id === gsb.closest("[data-gid]").dataset.gid); if (g) { const o = ["pending", "yes", "no"], cur = g.rsvp === "maybe" ? "pending" : g.rsvp; const nx = o[(o.indexOf(cur) + 1) % 3]; DB.updGuest(S.bid, g.id, nx === "no" ? { rsvp: nx, table: null } : { rsvp: nx }); } return true; }
  const ge = hit("[data-gedit]"); if (ge) { const g = guestsAll().find(x => x.id === ge.closest("[data-gid]").dataset.gid); if (g) editGuest(g); return true; }
  const sg = hit("[data-sg]"); if (sg) { S.gsg = sg.dataset.sg; draw(); return true; }
  if (hit("#gs_x")) { exitSel(); return true; }
  if (hit("#gs_all")) { const L = $$(".gc[data-gid]").map(c => c.dataset.gid), all = L.every(id => S.gset.has(id)); L.forEach(id => all ? S.gset.delete(id) : S.gset.add(id)); draw(); return true; }
  if (hit("#gs_go")) { const n = (($("#gs_g") || {}).value || "").trim().slice(0, 40); if (!n) { toast("בחר קבוצה או כתוב שם"); $("#gs_g").focus(); return true; } assignGroup(n); return true; }
  if (hit("#gs_clr")) { assignGroup(""); return true; }
  const gsx = hit("[data-gside]"); if (gsx) { const side = gsx.dataset.gside, gg = S.gg, ids = guestsAll().filter(g => grpOf(g) === gg && g.side !== side).map(g => g.id); if (ids.length) DB.updGuests(S.bid, ids.map(id => [id, { side }])); toast(`הקבוצה ${gg} שויכה ל${side === "me" ? "צד חתן" : "צד כלה"}`); return true; }
  const gsd = hit("#gs_me") || hit("#gs_wife"); if (gsd) { const side = gsd.id === "gs_me" ? "me" : "wife", ids = [...S.gset]; if (ids.length) { DB.updGuests(S.bid, ids.map(id => [id, { side }])); toast(`${ids.length} מוזמנים שויכו ל${side === "me" ? "צד חתן" : "צד כלה"}`); exitSel(); } return true; }
  if (hit("#t_add")) { const T = tablesAll(); saveTables([...T, { id: rnd(6), name: "שולחן " + (T.length + 1), size: 12 }]); return true; }
  if (hit("#t_many")) { manyTables(); return true; }
  const tc = hit("[data-tid]"); if (tc) { const tb = tablesAll().find(x => x.id === tc.dataset.tid); if (tb) editTable(tb); return true; }
  if (hit("#d_add")) { editDay(null); return true; }
  if (hit("#d_tpl")) {
    const T = [["08:00", "איפור ושיער", "", "wife"], ["09:00", "תספורת וגילוח", "", "me"], ["11:00", "התלבשות והתארגנות", "", "me"], ["11:30", "שמלה והתארגנות", "", "wife"],
      ["13:00", "צילומי זוגיות", "הצלם", "both"], ["14:30", "צילומי משפחה", "הצלם", "both"], ["16:30", "קבלת פנים של הכלה", "", "wife"], ["16:30", "קבלת פנים של החתן וחתימת הכתובה", "הרב", "me"],
      ["17:45", "הינומה", "", "both"], ["18:30", "חופה וקידושין", "הרב", "both"], ["19:15", "כניסה לאולם וריקודים ראשונים", "הלהקה", "both"], ["19:45", "ארוחה", "האולם", "both"], ["21:00", "סבב ריקודים", "הלהקה", "both"], ["23:30", "סיום", "", "both"]];
    DB.updBoard(S.bid, { day: T.map(([time, what, who, f]) => ({ id: rnd(6), time, what, who, phone: "", place: "", for: f })) }); toast("נוסף לו\"ז לדוגמה. לוחצים על כל שלב כדי לשנות"); return true; }
  const df = hit("[data-dfor]"); if (df) { S.dayFor = df.dataset.dfor; draw(); return true; }
  const di = hit("[data-did]"); if (di) { const x = dayAll().find(y => y.id === di.dataset.did); if (x) editDay(x); return true; }
  if (hit("#d_wa")) { openWa(dayText()); return true; }
  if (hit("#d_on")) { DB.updBoard(S.bid, { dayTok: rnd(20) }); toast("נוצר קישור"); return true; }
  if (hit("#d_off")) { DB.updBoard(S.bid, { dayTok: null }); toast("הקישור בוטל. מי שקיבל אותו כבר לא יראה את הלו\"ז"); return true; }
  if (hit("#d_cp")) { try { navigator.clipboard.writeText(DAY_URL + "?t=" + S.board.dayTok).then(() => toast("הקישור הועתק")); } catch (_) {} return true; }
  if (hit("#d_sh")) { openWa(`הלו"ז של החתונה, מתעדכן כאן:\n${DAY_URL}?t=${S.board.dayTok}`); return true; }
  const dr = hit("[data-docid]"); if (dr) { const d = (S.docs || []).find(x => x.id === dr.dataset.docid); if (d) openDoc(d); return true; }
  return false;
}

/* ---------- sheets ---------- */
const seg = (id, obj, cur) => `<div class="seg" id="${id}">${Object.entries(obj).map(([k, n]) => `<button class="chip${cur === k ? " on" : ""}" data-k="${k}" aria-pressed="${cur === k}">${esc(n)}</button>`).join("")}</div>`;
const segVal = (box, init) => { let v = init; box.onclick = e => { const b = e.target.closest("[data-k]"); if (!b) return; v = b.dataset.k; $$("[data-k]", box).forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); }; return () => v; };
function numSheet(title, label, cur, save) {
  sheet(title, sb => {
    sb.innerHTML = `<div class="fld"><label for="n_v">${esc(label)}</label><input class="inp num" id="n_v" inputmode="numeric" value="${esc(num(cur) ?? "")}"></div><button class="btn wide" id="n_s">שמירה</button>`;
    $("#n_s", sb).onclick = () => { save(toNum($("#n_v", sb).value)); closeSheet(); toast("נשמר"); };
    setTimeout(() => $("#n_v", sb).focus(), 300);
  });
}
function editGuest(g) {
  const isNew = !g; g = Object.assign({ name: "", phone: "", side: "both", group: "", count: 1, rsvp: "pending", shuttle: false, food: "", table: null, note: "" }, g || {});
  sheet(isNew ? "אורח חדש" : (g.name || "אורח"), sb => {
    sb.innerHTML = `<div class="fld"><label for="gu_n">שם</label><input class="inp" id="gu_n" value="${esc(g.name)}" autocomplete="off"></div>
      <div class="fld"><span class="lb">הגעה</span>${seg("gu_r", RSVP, RSVP[g.rsvp] ? g.rsvp : "pending")}</div>
      <div class="two"><div class="fld"><label for="gu_c">כמה מוזמנים</label><input class="inp num" id="gu_c" inputmode="numeric" value="${gN(g)}"></div><div class="fld"><label for="gu_p">טלפון</label><input class="inp" id="gu_p" type="tel" inputmode="tel" value="${esc(g.phone || "")}" autocomplete="off"></div></div>
      <div class="fld"><span class="lb">צד</span>${seg("gu_side", { me: sideName("me"), wife: sideName("wife"), both: "משותף" }, g.side || "both")}</div>
      <div class="fld"><label for="gu_g">קבוצה</label><input class="inp" id="gu_g" list="gu_gl" value="${esc(g.group || "")}" placeholder="משפחה, חברים, עבודה, צבא..." autocomplete="off"><datalist id="gu_gl">${groupsAll().map(x => `<option value="${esc(x)}">`).join("")}</datalist></div>
      <div class="two"><div class="fld"><label for="gu_f">רגישות באוכל</label><input class="inp" id="gu_f" list="gu_fl" value="${esc(g.food || "")}" autocomplete="off"><datalist id="gu_fl">${FOODS.map(x => `<option value="${esc(x)}">`).join("")}</datalist></div>
        <div class="fld"><label for="gu_t">שולחן</label><select class="inp" id="gu_t"><option value="">בלי</option>${tablesAll().map(t => `<option value="${esc(t.id)}"${g.table === t.id ? " selected" : ""}>${esc(t.name)}</option>`).join("")}</select></div></div>
      <div class="row"><span class="grow">צריכים הסעה</span><button class="sw${g.shuttle ? " on" : ""}" id="gu_sh" role="switch" aria-checked="${!!g.shuttle}" aria-label="הסעה"></button></div>
      <div class="fld"><label for="gu_no">הערה</label><input class="inp" id="gu_no" value="${esc(g.note || "")}" autocomplete="off"></div>
      <button class="btn wide" id="gu_save">שמירה</button>
      <div class="acts">${waNum(g.phone) ? `<a class="btn sec" href="https://wa.me/${waNum(g.phone)}?text=${encodeURIComponent(rsvpMsg(g))}" target="_blank" rel="noopener">${IC.chat}בקשת אישור הגעה</a>` : ""}${isNew ? "" : `<button class="btn quiet" id="gu_x" style="color:var(--late)">${IC.trash}מחיקה</button>`}</div>`;
    const rsvpGet = segVal($("#gu_r", sb), RSVP[g.rsvp] ? g.rsvp : "pending"), sideGet = segVal($("#gu_side", sb), g.side || "both");
    $("#gu_sh", sb).onclick = e => { const on = !e.currentTarget.classList.contains("on"); e.currentTarget.classList.toggle("on", on); e.currentTarget.setAttribute("aria-checked", on); };
    $("#gu_save", sb).onclick = () => {
      const name = $("#gu_n", sb).value.trim(); if (!name) { toast("צריך שם"); $("#gu_n", sb).focus(); return; }
      const o = { name: name.slice(0, 80), rsvp: rsvpGet(), count: Math.max(1, Math.min(50, Math.round(toNum($("#gu_c", sb).value) || 1))), phone: $("#gu_p", sb).value.trim().slice(0, 30), side: sideGet(), group: $("#gu_g", sb).value.trim().slice(0, 40),
        food: $("#gu_f", sb).value.trim().slice(0, 60), table: $("#gu_t", sb).value || null, shuttle: $("#gu_sh", sb).classList.contains("on"), note: $("#gu_no", sb).value.trim().slice(0, 300) };
      if (o.rsvp === "no") o.table = null;
      if (isNew) DB.addGuests(S.bid, [Object.assign(o, { at: Date.now(), by: S.user.uid })]); else DB.updGuest(S.bid, g.id, o);
      if (o.table) { const t = tablesAll().find(x => x.id === o.table), load = seatedLoad(o.table) - (g.table === o.table && g.rsvp !== "no" ? gN(g) : 0) + o.count; if (t && num(t.size) && load > t.size) toast(`${t.name} עובר את הגודל: ${load} מתוך ${t.size}`); else toast("נשמר"); } else toast("נשמר");
      closeSheet();
    };
    const x = $("#gu_x", sb); if (x) x.onclick = () => { closeSheet(); const keep = Object.assign({}, g); delete keep.id; DB.delGuest(S.bid, g.id); toast("נמחק", "ביטול", () => DB.addGuests(S.bid, [keep])); };
    if (isNew) setTimeout(() => $("#gu_n", sb).focus(), 300);
  });
}
// a list typed or pasted: a line per guest, "name, how many, phone" in any order
function parseGuestLines(text) {
  let grp = ""; // a line like "משפחה:" is a heading: the names under it get that group
  // how many: "2", and also "2+" (maybe more) or "1?" (not sure)
  const cnt = p => { const m = String(p).trim().match(/^(\d{1,2})\s*([?+])?$/); return m ? { n: +m[1], note: m[2] === "+" ? "אולי יותר" : m[2] === "?" ? "לא בטוח כמה" : "" } : null; };
  return text.split(/\n+/).map(l => l.replace(/\s+$/, "")).filter(l => l.trim()).map(l => {
    const t = l.trim(), hd = t.match(/^([^\d:]{1,40}):$/); if (hd) { grp = hd[1].trim(); return null; }
    // a table pasted from a sheet: name, group, how many, in columns (tabs, or two spaces and more)
    const cols = t.split(/\t| {2,}/).map(x => x.trim()).filter(Boolean);
    if (cols.length >= 2 && !/[,;]/.test(t)) {
      let name = cols[0], group = grp, count = 1, phone = "", note = "";
      cols.slice(1).forEach(c => { const k = cnt(c), d = c.replace(/[^\d+]/g, ""); if (k) { count = k.n; note = k.note; } else if (d.length >= 9 && /^[\d+\-\s()]+$/.test(c)) phone = c; else if (group === grp) group = c; else name += " " + c; });
      return { name: name.slice(0, 80), count: Math.max(1, Math.min(50, count)), phone, group: group.slice(0, 40), note };
    }
    const parts = t.split(/[,\t;]+/).map(x => x.trim()).filter(Boolean); let name = [], count = 1, phone = "", note = "";
    parts.forEach(p => { const k = cnt(p), d = p.replace(/[^\d+]/g, ""); if (d.length >= 9 && /^[\d+\-\s()]+$/.test(p)) phone = p; else if (k) { count = k.n; note = k.note; } else name.push(p); });
    return { name: name.join(" ").slice(0, 80) || t.slice(0, 80), count: Math.max(1, Math.min(50, count)), phone, group: grp, note };
  }).filter(g => g && g.name).map(g => { const q = g.name.match(/^(.*?)\s*\?$/); if (q && q[1]) { g.name = q[1]; g.note = [g.note, "לא בטוח אם מזמינים"].filter(Boolean).join(", "); } return g; });
}
function sideGroupFields(sb, side0) {
  return `<div class="fld"><span class="lb">צד</span>${seg("pg_s", { me: sideName("me"), wife: sideName("wife"), both: "משותף" }, side0 || "both")}</div>
    <div class="fld"><label for="pg_g">קבוצה (לא חובה)</label><input class="inp" id="pg_g" list="pg_gl" placeholder="משפחה, חברים, עבודה..." autocomplete="off"><datalist id="pg_gl">${groupsAll().map(x => `<option value="${esc(x)}">`).join("")}</datalist></div>`;
}
function pasteGuests(pre, side0, srcId) {
  sheet(srcId ? "העברה לרשימת האורחים" : "הדבקת רשימה", sb => {
    sb.innerHTML = `<div class="fld"><label for="pg_t">שורה לכל אורח. אפשר להוסיף פסיק ואחריו כמה מוזמנים וטלפון, או להדביק טבלה (שם, קבוצה, כמה). שורה שנגמרת בנקודתיים היא שם של קבוצה</label><textarea class="inp" id="pg_t" rows="7" placeholder="משפחת כהן, 4&#10;דני לוי, 2, 050-1234567&#10;רותי"></textarea></div>
      ${sideGroupFields(sb, side0)}<p class="hint num" id="pg_n" style="margin:0"></p><button class="btn wide" id="pg_save">הוספה</button>`;
    const side = segVal($("#pg_s", sb), side0 || "both");
    if (pre) $("#pg_t", sb).value = pre;
    $("#pg_t", sb).oninput = () => { const L = parseGuestLines($("#pg_t", sb).value); $("#pg_n", sb).textContent = L.length ? `${L.length} שורות, ${L.reduce((s, g) => s + g.count, 0)} מוזמנים` : ""; };
    $("#pg_save", sb).onclick = () => {
      const L = parseGuestLines($("#pg_t", sb).value); if (!L.length) return toast("הרשימה ריקה");
      if (guestsAll().length + L.length > 1500) return toast("יותר מדי שורות");
      const grp = $("#pg_g", sb).value.trim().slice(0, 40), sd = side(), at = Date.now();
      DB.addGuests(S.bid, L.map(g => Object.assign(g, { side: sd, group: g.group || grp, rsvp: "pending", shuttle: false, food: "", table: null, note: g.note || "", at, by: S.user.uid })));
      if (srcId) DB.updItem(S.bid, srcId, { guestsMoved: true });
      closeSheet(); toast(`נוספו ${L.length} אורחים`);
    };
    if (pre) $("#pg_t", sb).dispatchEvent(new Event("input")); else setTimeout(() => $("#pg_t", sb).focus(), 300);
  });
}
async function pickContacts() {
  let got = [];
  try { got = await navigator.contacts.select(["name", "tel"], { multiple: true }); } catch (e) { return toast("לא הצלחתי לפתוח את אנשי הקשר"); }
  const L = (got || []).map(c => ({ name: ((c.name || [])[0] || "").slice(0, 80), phone: ((c.tel || [])[0] || "").slice(0, 30), count: 1 })).filter(g => g.name || g.phone);
  if (!L.length) return;
  sheet(`${L.length} אנשי קשר`, sb => {
    sb.innerHTML = `<p class="hint" style="margin:0">${esc(L.slice(0, 6).map(g => g.name || g.phone).join(", "))}${L.length > 6 ? " ועוד " + (L.length - 6) : ""}</p>${sideGroupFields(sb)}<button class="btn wide" id="pg_save">הוספה</button>`;
    const side = segVal($("#pg_s", sb), "both");
    $("#pg_save", sb).onclick = () => { const grp = $("#pg_g", sb).value.trim().slice(0, 40), sd = side(), at = Date.now(); DB.addGuests(S.bid, L.map(g => Object.assign(g, { name: g.name || g.phone, side: sd, group: grp, rsvp: "pending", shuttle: false, food: "", table: null, note: "", at, by: S.user.uid }))); closeSheet(); toast(`נוספו ${L.length} אורחים`); };
  });
}
function saveTables(T) { return DB.updBoard(S.bid, { tables: T.map(t => ({ id: t.id, name: String(t.name || "").slice(0, 40), size: Math.max(1, Math.min(60, Math.round(num(t.size) || 12))) })) }); }
function manyTables() {
  sheet("כמה שולחנות", sb => {
    sb.innerHTML = `<div class="two"><div class="fld"><label for="mt_n">כמה שולחנות</label><input class="inp num" id="mt_n" inputmode="numeric" value="10"></div><div class="fld"><label for="mt_s">מקומות בכל שולחן</label><input class="inp num" id="mt_s" inputmode="numeric" value="12"></div></div><button class="btn wide" id="mt_save">הוספה</button>`;
    $("#mt_save", sb).onclick = () => { const n = Math.max(1, Math.min(80, Math.round(toNum($("#mt_n", sb).value) || 0))), size = Math.round(toNum($("#mt_s", sb).value) || 12), T = tablesAll();
      saveTables([...T, ...Array.from({ length: n }, (_, k) => ({ id: rnd(6), name: "שולחן " + (T.length + k + 1), size }))]); closeSheet(); toast(`נוספו ${n} שולחנות`); };
  });
}
function editTable(t) {
  sheet(t.name || "שולחן", sb => {
    const draw2 = () => {
      const G = guestsAll().filter(g => g.rsvp !== "no"), here = G.filter(g => g.table === t.id), free = G.filter(g => !g.table || !tablesAll().some(x => x.id === g.table));
      const load = here.reduce((s, g) => s + gN(g), 0), size = num(t.size) || 0;
      const fg = {}; free.forEach(g => { const k = (g.group || "").trim() || "בלי קבוצה"; fg[k] = (fg[k] || 0) + gN(g); });
      sb.innerHTML = `<div class="two"><div class="fld"><label for="tb_n">שם</label><input class="inp" id="tb_n" value="${esc(t.name || "")}" autocomplete="off"></div><div class="fld"><label for="tb_s">מקומות</label><input class="inp num" id="tb_s" inputmode="numeric" value="${esc(size || "")}"></div></div>
        <p class="num" style="margin:0;font-weight:600${size && load > size ? ";color:var(--late)" : ""}">${load} מתוך ${size || "?"} מקומות${size && load > size ? " · חריגה של " + (load - size) : ""}</p>
        <div class="fld"><span class="lb">יושבים כאן</span>${here.length ? `<div class="seated">${here.map(g => `<span class="tag stg">${esc(g.name)}${gN(g) > 1 ? " ×" + gN(g) : ""}<button class="ibtn sm" data-unseat="${esc(g.id)}" aria-label="להוריד את ${esc(g.name)} מהשולחן">${IC.close}</button></span>`).join("")}</div>` : `<p class="hint" style="margin:0">עוד אף אחד.</p>`}</div>
        ${Object.keys(fg).length ? `<div class="fld"><span class="lb">להושיב קבוצה שלמה</span><div class="seg">${Object.entries(fg).map(([k, n]) => `<button class="chip" data-seatg="${esc(k)}">${esc(k)} <span class="num">${n}</span></button>`).join("")}</div></div>
        <div class="fld"><span class="lb">או אורחים בודדים</span><div class="pickg">${free.slice(0, 120).map(g => `<label class="pg"><input type="checkbox" value="${esc(g.id)}"> ${esc(g.name)}${gN(g) > 1 ? " ×" + gN(g) : ""}${g.group ? ` <small class="hint">${esc(g.group)}</small>` : ""}</label>`).join("")}</div><button class="btn sec wide" id="tb_seat" style="margin-top:8px">הושבת המסומנים</button></div>` : `<p class="hint" style="margin:0">כל האורחים כבר הושבו.</p>`}
        <button class="btn wide" id="tb_save">שמירה</button><div class="acts"><button class="btn quiet" id="tb_x" style="color:var(--late)">${IC.trash}מחיקת השולחן</button></div>`;
      const seatIds = ids => { if (!ids.length) return; const add = ids.reduce((s, id) => s + gN(guestsAll().find(g => g.id === id) || {}), 0); DB.updGuests(S.bid, ids.map(id => [id, { table: t.id }])); if (size && load + add > size) toast(`${t.name} עובר את הגודל: ${load + add} מתוך ${size}`); setTimeout(draw2, 60); };
      sb.onclick = e => {
        const u = e.target.closest("[data-unseat]"); if (u) { DB.updGuest(S.bid, u.dataset.unseat, { table: null }); setTimeout(draw2, 60); return; }
        const sg = e.target.closest("[data-seatg]"); if (sg) { const k = sg.dataset.seatg; seatIds(free.filter(g => ((g.group || "").trim() || "בלי קבוצה") === k).map(g => g.id)); return; }
        if (e.target.closest("#tb_seat")) { seatIds($$(".pickg input:checked", sb).map(x => x.value)); return; }
        if (e.target.closest("#tb_save")) { t.name = $("#tb_n", sb).value.trim() || t.name; t.size = toNum($("#tb_s", sb).value) || t.size; saveTables(tablesAll().map(x => x.id === t.id ? t : x)); closeSheet(); toast("נשמר"); return; }
        if (e.target.closest("#tb_x")) { DB.updGuests(S.bid, guestsAll().filter(g => g.table === t.id).map(g => [g.id, { table: null }])); saveTables(tablesAll().filter(x => x.id !== t.id)); closeSheet(); toast("השולחן נמחק, והאורחים שלו חזרו לרשימת הלא מושבים"); }
      };
    };
    draw2();
  });
}
function editDay(x) {
  const isNew = !x; x = Object.assign({ time: "", what: "", who: "", phone: "", place: "", for: S.dayFor && S.dayFor !== "all" ? S.dayFor : "both" }, x || {});
  sheet(isNew ? "שלב חדש בלו\"ז" : (x.what || "שלב"), sb => {
    sb.innerHTML = `<div class="two"><div class="fld"><label for="dy_t">שעה</label><input class="inp" id="dy_t" type="time" value="${esc(x.time || "")}"></div><div class="fld"><label for="dy_pl">איפה</label><input class="inp" id="dy_pl" value="${esc(x.place || "")}" autocomplete="off"></div></div>
      <div class="fld"><label for="dy_w">מה קורה</label><input class="inp" id="dy_w" value="${esc(x.what || "")}" autocomplete="off"></div>
      <div class="fld"><span class="lb">של מי</span>${seg("dy_f", FOR(), forOf(x))}</div>
      <div class="two"><div class="fld"><label for="dy_who">איש קשר</label><input class="inp" id="dy_who" value="${esc(x.who || "")}" placeholder="הצלם, הרב..." autocomplete="off"></div><div class="fld"><label for="dy_ph">טלפון</label><input class="inp" id="dy_ph" type="tel" inputmode="tel" value="${esc(x.phone || "")}" autocomplete="off"></div></div>
      <button class="btn wide" id="dy_save">שמירה</button>${isNew ? "" : `<div class="acts"><button class="btn quiet" id="dy_x" style="color:var(--late)">${IC.trash}מחיקה</button></div>`}`;
    const forGet = segVal($("#dy_f", sb), forOf(x));
    $("#dy_save", sb).onclick = () => {
      const what = $("#dy_w", sb).value.trim(); if (!what) { toast("מה קורה בשלב הזה?"); return; }
      const o = { id: x.id || rnd(6), time: $("#dy_t", sb).value || "", what: what.slice(0, 120), place: $("#dy_pl", sb).value.trim().slice(0, 80), who: $("#dy_who", sb).value.trim().slice(0, 60), phone: $("#dy_ph", sb).value.trim().slice(0, 30), for: forGet() };
      const D = dayAll(); DB.updBoard(S.bid, { day: isNew ? [...D, o] : D.map(y => y.id === o.id ? o : y) }); closeSheet(); toast("נשמר");
    };
    const del = $("#dy_x", sb); if (del) del.onclick = () => { DB.updBoard(S.bid, { day: dayAll().filter(y => y.id !== x.id) }); closeSheet(); toast("נמחק"); };
    if (isNew) setTimeout(() => $("#dy_t", sb).focus(), 300);
  });
}

/* ---------- documents: kept in the database itself, an image made smaller, a PDF split into parts ---------- */
const PART = 900000;
function shrinkImage(file, max = 1600, q = 0.75) {
  return new Promise((ok, no) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL("image/jpeg", q)); };
    img.onerror = () => { URL.revokeObjectURL(u); no(new Error("img")); }; img.src = u;
  });
}
const readData = file => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(file); });
function uploadDoc(file) {
  const isImg = /^image\//.test(file.type), isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (!isImg && !isPdf) return toast("אפשר להעלות תמונה או PDF");
  if (isPdf && file.size > 5 * 1048576) return toast("הקובץ גדול מ-5 MB");
  if ((S.docs || []).length >= 80) return toast("יש כבר 80 מסמכים. כדאי למחוק ישנים");
  sheet("מסמך חדש", sb => {
    sb.innerHTML = `<div class="fld"><label for="dc_n">שם</label><input class="inp" id="dc_n" value="${esc(file.name.replace(/\.[^.]+$/, "").slice(0, 80))}" autocomplete="off"></div>
      <div class="fld"><span class="lb">סוג</span>${seg("dc_k", DOCK, isImg ? "receipt" : "contract")}</div>
      <div class="fld"><label for="dc_v">ספק (לא חובה)</label><select class="inp" id="dc_v"><option value="">בלי</option>${(S.vendors || []).map(v => `<option value="${esc(v.id)}">${esc(v.name)}</option>`).join("")}</select></div>
      <button class="btn wide" id="dc_save">שמירה</button><p class="hint" id="dc_st" style="margin:0"></p>`;
    const kind = segVal($("#dc_k", sb), isImg ? "receipt" : "contract");
    $("#dc_save", sb).onclick = async () => {
      if (wait()) return; const b = $("#dc_save", sb); b.disabled = true; $("#dc_st", sb).textContent = "שומר...";
      try {
        const data = isImg ? await shrinkImage(file) : await readData(file), b64 = data.slice(data.indexOf(",") + 1), type = isImg ? "image/jpeg" : "application/pdf";
        const parts = []; for (let k = 0; k < b64.length; k += PART) parts.push(b64.slice(k, k + PART));
        const v = (S.vendors || []).find(x => x.id === $("#dc_v", sb).value);
        await DB.addDoc(S.bid, { name: $("#dc_n", sb).value.trim().slice(0, 80) || file.name.slice(0, 80), kind: kind(), vendor: v ? v.id : null, vname: v ? v.name : "", type, size: Math.round(b64.length * 0.75), at: Date.now(), by: S.user.uid }, parts);
        closeSheet(); toast("המסמך נשמר");
      } catch (e) { console.warn(e); b.disabled = false; $("#dc_st", sb).textContent = "השמירה לא הצליחה. נסו שוב"; }
    };
  });
}
async function docBlob(d) { const parts = await DB.docParts(S.bid, d.id, d.chunks || 1), bin = atob(parts.join("")), u8 = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k); return new Blob([u8], { type: d.type || "application/octet-stream" }); }
function openDoc(d) {
  sheet(d.name || "מסמך", sb => {
    sb.innerHTML = `<div id="dv_view" class="dview"><p class="hint" style="margin:0">טוען...</p></div>
      <div class="fld"><label for="dv_n">שם</label><input class="inp" id="dv_n" value="${esc(d.name || "")}" autocomplete="off"></div>
      <div class="fld"><span class="lb">סוג</span>${seg("dv_k", DOCK, DOCK[d.kind] ? d.kind : "other")}</div>
      <div class="acts"><button class="btn" id="dv_save">שמירה</button><button class="btn sec" id="dv_open">${IC.install}פתיחה או הורדה</button><button class="btn quiet" id="dv_x" style="color:var(--late)">${IC.trash}מחיקה</button></div>`;
    const kind = segVal($("#dv_k", sb), DOCK[d.kind] ? d.kind : "other");
    let url = null;
    docBlob(d).then(b => { url = URL.createObjectURL(b); const v = $("#dv_view", sb); if (!v) return; v.innerHTML = /^image\//.test(d.type) ? `<img src="${url}" alt="${esc(d.name || "")}">` : `<p style="margin:0">${IC.link} ${esc(d.name || "")}.pdf · ${esc(kb(d.size || 0))}</p>`; }).catch(() => { const v = $("#dv_view", sb); if (v) v.innerHTML = `<p class="hint" style="margin:0">לא הצלחתי לטעון את המסמך.</p>`; });
    $("#dv_open", sb).onclick = () => { if (!url) return toast("רגע, עוד טוען"); const a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; a.download = (d.name || "מסמך") + (/^image\//.test(d.type) ? ".jpg" : ".pdf"); document.body.append(a); a.click(); a.remove(); };
    $("#dv_save", sb).onclick = () => { if (wait()) return; DB.updDoc(S.bid, d.id, { name: $("#dv_n", sb).value.trim().slice(0, 80) || d.name, kind: kind() }); closeSheet(); toast("נשמר"); };
    $("#dv_x", sb).onclick = () => { if (wait()) return; const b = $("#dv_x", sb); if (!b.dataset.sure) { b.dataset.sure = "1"; b.innerHTML = IC.trash + "ללחוץ שוב כדי למחוק"; return; } DB.delDoc(S.bid, d.id, d.chunks || 1); closeSheet(); toast("המסמך נמחק"); };
  });
}
