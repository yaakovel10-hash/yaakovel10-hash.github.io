"use strict";
/* ====== רשימת קניות משותפת ====== */
const FB_CFG = {
  apiKey: "AIzaSyC-g0AaFEYJQrqTbq11R5kl0-yEKPdSi8c",
  authDomain: "soldier-management-76628.firebaseapp.com",
  projectId: "soldier-management-76628",
  storageBucket: "soldier-management-76628.firebasestorage.app",
  messagingSenderId: "621410368808",
  appId: "1:621410368808:web:bd299df15b021a6367641d"
};
const RECAPTCHA_SITE_KEY = "6LefZSEuAAAAAKFkBHMfJSVMv6wFGJ013fgpVAbW";
const FCM_VAPID_KEY = "BBRDqq7BOcn5a_rGCkn9kY0NlAHctvbelHqzkPxNQafqIe7tw6WC2xunJOq2sXUfzHjNWQKlEsJtnw6Tg3Bkyzk";
const VERSION = "4";

const { DEPTS, CHAINS, ITEMS, KW } = KCAT;
const ART = KART, IC = KIC;
const DEPT = Object.fromEntries(DEPTS.map(d => [d.id, d]));
const CHAIN = Object.fromEntries(CHAINS.map(c => [c.id, c]));
const DEMO = /[?&]demo=k\b/.test(location.search);
const DAY = 864e5;

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const el = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const LS = {
  get(k, d) { try { const v = localStorage.getItem("k-" + k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
  set(k, v) { try { localStorage.setItem("k-" + k, JSON.stringify(v)); } catch (_) {} },
  del(k) { try { localStorage.removeItem("k-" + k); } catch (_) {} }
};
const buzz = () => { try { navigator.vibrate && navigator.vibrate(8); } catch (_) {} };
// one animation helper: the curve follows what moves
const wa = (n, k, o) => { try { if (!n || !n.animate) return; o = Object.assign({}, o || {}); const s = JSON.stringify(k);
  if (/scale|translate/.test(s)) o.easing = "cubic-bezier(.34,1.5,.55,1)";
  else if (/strokeDash/.test(s)) o.easing = "cubic-bezier(.45,0,.2,1)";
  else o.easing = "cubic-bezier(.22,.9,.3,1)";
  return n.animate(k, o); } catch (_) {} };
const norm = s => String(s || "").trim().replace(/\s+/g, " ").replace(/[״“”]/g, '"').replace(/[׳`’]/g, "'");
const key = s => norm(s).replace(/["']/g, "").toLowerCase();
const rnd = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map(b => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join(""); };
const money = n => "₪" + (Math.round(n * 100) / 100).toFixed(2);
const first = n => String(n || "").trim().split(/\s+/)[0] || "";
const initial = n => (String(n || "?").trim()[0] || "?").toUpperCase();
const MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
const WD = ["א'", "ב'", "ג'", "ד'", "ה'", "ו'", "ש'"];
const WDL = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
function ago(t) {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return "עכשיו"; if (m < 60) return "לפני " + m + " דק'";
  const h = Math.round(m / 60); if (h < 24) return h === 1 ? "לפני שעה" : "לפני " + h + " שעות";
  const d = Math.round(h / 24); return d === 1 ? "אתמול" : "לפני " + d + " ימים";
}
function whenTxt(t) {
  const d = new Date(t), now = new Date();
  const hm = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  const dd = Math.round((new Date(d.toDateString()) - new Date(now.toDateString())) / DAY);
  const day = dd === 0 ? "היום" : dd === 1 ? "מחר" : dd > 1 && dd < 7 ? "יום " + WDL[d.getDay()] : d.getDate() + "." + (d.getMonth() + 1);
  return day + " ב-" + hm;
}
const avatar = (info, cls = "") => { info = info || {}; return `<span class="av ${cls}">${info.p ? `<img src="${esc(info.p)}" alt="" referrerpolicy="no-referrer">` : esc(initial(info.n))}</span>`; };
const deptArt = id => (ART[id] || ART.other);

/* ---------- catalog & departments ---------- */
const CIDX = new Map();
for (const it of ITEMS) { it._m = new RegExp(it.m); it._x = it.x ? new RegExp(it.x) : null; }
for (const it of ITEMS) { if (!CIDX.has(key(it.name))) CIDX.set(key(it.name), it); }
for (const it of ITEMS) for (const a of it.al) if (!CIDX.has(key(a))) CIDX.set(key(a), it);
const BYLEN = ITEMS.slice().sort((a, b) => b.name.length - a.name.length);
function findCat(name) {
  const k = key(name); if (!k) return null;
  if (CIDX.has(k)) return CIDX.get(k);
  for (const v of [k.replace(/(ים|ות)$/, ""), k + "ים", k + "ות", k.replace(/ה$/, "ות"), k.replace(/ה$/, "ים"), k.replace(/ית$/, "יות")]) if (CIDX.has(v)) return CIDX.get(v);
  for (const it of BYLEN) { const n = key(it.name); if (n.length > 2 && (k.startsWith(n + " "))) return it; }
  const t = norm(name);
  for (const it of ITEMS) if (it._m.test(t) && !(it._x && it._x.test(t))) return it;
  return null;
}
const KWL = []; for (const d in KW) for (const w of KW[d].split(",")) KWL.push([w, d]);
KWL.sort((a, b) => b[0].length - a[0].length);
function deptOf(name, learn) {
  const k = key(name);
  if (learn && learn[k]) return learn[k];
  const c = findCat(name); if (c) return c.dept;
  for (const [w, d] of KWL) if (k.includes(w)) return d;
  return "other";
}
function parseIn(t) {
  t = norm(t); let q = 1, m;
  if ((m = /^(\d+(?:\.\d+)?)\s*[x×*]?\s+(.+)$/.exec(t))) { q = +m[1]; t = m[2]; }
  else if ((m = /^(.+?)\s+[x×*]\s*(\d+(?:\.\d+)?)$/.exec(t)) || (m = /^(.+?)\s+(\d{1,2})$/.exec(t))) { q = +m[2]; t = m[1]; }
  return { name: t.trim(), qty: q > 0 && q < 1000 ? q : 1 };
}
const defOrder = () => DEPTS.map(d => d.id);
function orderOf(list) { const o = (list && list.order || []).filter(id => DEPT[id]); for (const d of DEPTS) if (!o.includes(d.id)) o.push(d.id); return o; }

/* ---------- data: Firebase ---------- */
const onErr = e => { console.warn(e); if (e && e.code === "permission-denied") toast("אין הרשאה. ייתכן שההגדרה בשרת עוד לא הושלמה."); };
const FBDB = {
  init() {
    firebase.initializeApp(FB_CFG);
    try { if (firebase.appCheck && RECAPTCHA_SITE_KEY) firebase.appCheck().activate(new firebase.appCheck.ReCaptchaEnterpriseProvider(RECAPTCHA_SITE_KEY), true); } catch (e) { console.warn("appcheck", e); }
    this.fs = firebase.firestore();
    this.fs.enablePersistence({ synchronizeTabs: true }).catch(e => console.warn("offline", e && e.code));
    this.auth = firebase.auth();
    this.FV = firebase.firestore.FieldValue;
  },
  onUser(cb) { this.auth.onAuthStateChanged(u => cb(u ? { uid: u.uid, name: u.displayName || u.email || "", email: u.email || "", photo: u.photoURL || "" } : null)); this.auth.getRedirectResult().catch(e => loginErr(e)); },
  async login() {
    const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" });
    try { await this.auth.signInWithPopup(p); }
    catch (e) { if (e && /popup-blocked|operation-not-supported/.test(e.code || "")) await this.auth.signInWithRedirect(p); else throw e; }
  },
  logout() { return this.auth.signOut(); },
  lists(uid, cb) { return this.fs.collection("shopLists").where("members", "array-contains", uid).onSnapshot(s => cb(s.docs.map(d => Object.assign({ id: d.id }, d.data()))), onErr); },
  list(id, cb) { return this.fs.doc("shopLists/" + id).onSnapshot(d => cb(d.exists ? Object.assign({ id: d.id }, d.data()) : null), e => { onErr(e); cb(null); }); },
  items(id, cb) { return this.fs.collection("shopLists/" + id + "/items").where("arch", "==", false).onSnapshot(s => cb(s.docs.map(d => Object.assign({ id: d.id }, d.data()))), onErr); },
  allItems(id) { return this.fs.collection("shopLists/" + id + "/items").get().then(s => s.docs.map(d => Object.assign({ id: d.id }, d.data()))).catch(e => { console.warn(e); return []; }); },
  addItem(lid, o) { const r = this.fs.collection("shopLists/" + lid + "/items").doc(); r.set(o).catch(onErr); return r.id; },
  updItem(lid, iid, p) { return this.fs.doc("shopLists/" + lid + "/items/" + iid).update(p).catch(onErr); },
  delItem(lid, iid) { return this.fs.doc("shopLists/" + lid + "/items/" + iid).delete().catch(onErr); },
  setItem(lid, iid, o) { return this.fs.doc("shopLists/" + lid + "/items/" + iid).set(o).catch(onErr); },
  batch(lid, ids, p) { const b = this.fs.batch(); ids.forEach(i => b.update(this.fs.doc("shopLists/" + lid + "/items/" + i), p)); return b.commit().catch(onErr); },
  updList(lid, p) { return this.fs.doc("shopLists/" + lid).update(p).catch(onErr); },
  learn(lid, k, d) { return this.fs.doc("shopLists/" + lid).update(new firebase.firestore.FieldPath("learn", k), d).catch(onErr); },
  createList(o) {
    const ref = this.fs.collection("shopLists").doc();
    ref.set(o).then(() => this.fs.doc("shopJoin/" + o.tok).set({ list: ref.id, by: o.owner, at: Date.now() })).catch(onErr);
    return ref.id;
  },
  async join(tok, me) {
    const j = await this.fs.doc("shopJoin/" + tok).get();
    if (!j.exists) throw new Error("הקישור לא תקין או שהרשימה נמחקה");
    const lid = j.data().list;
    await this.fs.doc("shopLists/" + lid).update({ members: this.FV.arrayUnion(me.uid), ["memberInfo." + me.uid]: me.info, via: tok });
    return lid;
  },
  leave(lid, uid) { return this.fs.doc("shopLists/" + lid).update({ members: this.FV.arrayRemove(uid) }).catch(onErr); },
  delList(lid, tok) { if (tok) this.fs.doc("shopJoin/" + tok).delete().catch(() => {}); return this.fs.doc("shopLists/" + lid).delete().catch(onErr); },
  rems(lid, cb) { return this.fs.collection("shopLists/" + lid + "/reminders").onSnapshot(s => cb(s.docs.map(d => Object.assign({ id: d.id }, d.data()))), onErr); },
  addRem(lid, o) { return this.fs.collection("shopLists/" + lid + "/reminders").add(o).catch(onErr); },
  delRem(lid, rid) { return this.fs.doc("shopLists/" + lid + "/reminders/" + rid).delete().catch(onErr); },
  prices() { const r = this.fs.doc("shopPrices/current"); return r.get({ source: "server" }).catch(() => r.get()).then(d => d.exists ? d.data() : null).catch(() => null); },
  savePush(id, o) { return this.fs.doc("shopPush/" + id).set(o); }
};

/* ---------- data: demo (in memory, for previewing the design) ---------- */
const MEM = {
  init() {
    this.L = {}; this.I = {}; this.R = {}; this.subs = []; const now = Date.now(), me = "me", sis = "u2";
    this.L.a = { id: "a", title: "קניות לשבת", owner: me, members: [me, sis], memberInfo: { me: { n: "יעקב" }, u2: { n: "שירה" } }, order: defOrder(), learn: {}, tok: "demo", created: now - 40 * DAY };
    this.I.a = {}; let n = 0;
    const add = (name, by, at, done, arch, qty) => { const id = "i" + (n++); const c = findCat(name); this.I.a[id] = { name, ck: c ? c.name : "", dept: deptOf(name), qty: qty || 1, note: "", done: !!done, arch: !!arch, by, byName: by === me ? "יעקב" : "שירה", at, doneBy: done ? by : "", doneAt: done ? at + 3600e3 : 0 }; };
    const hist = ["חלב", "לחם", "ביצים", "עגבניות", "מלפפונים", "חלב", "במבה", "חזה עוף", "קוטג'", "בננות", "חלב", "לחם", "עגבניות", "סלמון", "נוזל כלים", "חלב", "פיתות", "שמן זית", "לחם", "גבינה צהובה", "יוגורט", "חלב", "קולה", "תפוחים", "חלב", "לחם", "ביצים"];
    hist.forEach((nm, i) => add(nm, i % 3 ? me : sis, now - (34 - i) * DAY - 5e6, true, true));
    [["עגבניות", me, 3], ["מלפפונים", sis, 4], ["פטרוזיליה", me], ["בננות", sis], ["חלב", me, 2], ["קוטג'", sis], ["גבינה צהובה", me], ["חזה עוף", sis], ["סלמון", me], ["לחם", me], ["חלה", sis, 2], ["פסטה", me], ["טונה", me], ["שמן זית", sis], ["במבה", me, 3], ["קולה", sis], ["נייר טואלט", me], ["נוזל כלים", sis]].forEach(([nm, by, q], i) => add(nm, by, now - (20 - i) * 6e5, i === 3 || i === 9, false, q));
    this.L.b = { id: "b", title: "על האש", owner: sis, members: [me, sis], memberInfo: { me: { n: "יעקב" }, u2: { n: "שירה" } }, order: defOrder(), learn: {}, tok: "demo2", created: now - 3 * DAY, sum: { l: 6, t: 7, mix: { meat: 3, veg: 2, bakery: 1 } }, upd: now - 8e5 };
    this.I.b = {}; this.R.a = {};
  },
  emit() { this.subs.forEach(f => f()); },
  sub(f) { this.subs.push(f); f(); return () => { this.subs = this.subs.filter(x => x !== f); }; },
  onUser(cb) { setTimeout(() => cb({ uid: "me", name: "יעקב כהן", email: "demo@example.com", photo: "" }), 60); },
  login() {}, logout() { location.search = ""; },
  lists(uid, cb) { return this.sub(() => cb(Object.values(this.L).filter(l => l.members.includes(uid)).map(l => Object.assign({}, l)))); },
  list(id, cb) { return this.sub(() => cb(this.L[id] ? Object.assign({}, this.L[id]) : null)); },
  items(id, cb) { return this.sub(() => cb(Object.entries(this.I[id] || {}).filter(([, v]) => !v.arch).map(([k, v]) => Object.assign({ id: k }, v)))); },
  allItems(id) { return Promise.resolve(Object.entries(this.I[id] || {}).map(([k, v]) => Object.assign({ id: k }, v))); },
  addItem(lid, o) { const id = "n" + rnd(6); this.I[lid][id] = o; this.emit(); return id; },
  updItem(lid, iid, p) { Object.assign(this.I[lid][iid], p); this.emit(); },
  delItem(lid, iid) { delete this.I[lid][iid]; this.emit(); },
  setItem(lid, iid, o) { this.I[lid][iid] = o; this.emit(); },
  batch(lid, ids, p) { ids.forEach(i => Object.assign(this.I[lid][i], p)); this.emit(); },
  updList(lid, p) { const L = this.L[lid]; if (!L) return; for (const k in p) { const ps = k.split("."); let o = L; while (ps.length > 1) { const x = ps.shift(); o = o[x] = o[x] || {}; } o[ps[0]] = p[k]; } this.emit(); },
  learn(lid, k, d) { (this.L[lid].learn = this.L[lid].learn || {})[k] = d; this.emit(); },
  createList(o) { const id = rnd(8); this.L[id] = Object.assign({ id }, o); this.I[id] = {}; this.R[id] = {}; this.emit(); return id; },
  join() { return Promise.reject(new Error("בתצוגה לדוגמה אי אפשר להצטרף")); },
  leave(lid, uid) { this.L[lid].members = this.L[lid].members.filter(x => x !== uid); this.emit(); },
  delList(lid) { delete this.L[lid]; this.emit(); },
  rems(lid, cb) { return this.sub(() => cb(Object.entries(this.R[lid] || {}).map(([k, v]) => Object.assign({ id: k }, v)))); },
  addRem(lid, o) { (this.R[lid] = this.R[lid] || {})["r" + rnd(5)] = o; this.emit(); },
  delRem(lid, rid) { delete this.R[lid][rid]; this.emit(); },
  prices() {
    const p = {}, e = {}, f = { rami: .86, osher: .88, yoh: .93, mahsanei: .92, victory: .95, deal: .99, sheli: 1.09, carrefour: 1.01, hazi: .96, tiv: 1.13, keshet: 1.04 };
    ITEMS.forEach((it, i) => { const base = 4 + ((i * 37) % 60) + (it.w ? 6 : 0); p[it.name] = {}; e[it.name] = { n: "" };
      CHAINS.forEach((c, j) => { if ((i + j) % 13 === 0) return; p[it.name][c.id] = Math.round(base * f[c.id] * (1 + (((i * 7 + j * 3) % 9) - 4) / 60) * 10) / 10 - .01; }); });
    const chains = {}; CHAINS.forEach(c => chains[c.id] = { ok: true, store: "1", at: Date.now() - 18e5 });
    return Promise.resolve({ at: Date.now() - 18e5, chains, p, e });
  },
  savePush() { return Promise.resolve(); }
};
const DB = DEMO ? MEM : FBDB;

/* ---------- state ---------- */
const S = { user: null, lists: [], listsReady: false, lid: null, list: null, items: [], hist: null, rems: [], prices: LS.get("prices", null), unsubList: [], unsubLists: null, hold: 0, first: true };
const meInfo = () => ({ n: S.user ? S.user.name : "", p: S.user ? S.user.photo : "" });
const isStandalone = () => DEMO || matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || matchMedia("(display-mode: minimal-ui)").matches || navigator.standalone === true;
const app = $("#app");
let installEvt = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; const b = $("#instBtn"); if (b) b.classList.remove("hidden"); });
addEventListener("appinstalled", () => { const t = $("#instDone"); if (t) { t.classList.remove("hidden"); wa(t, [{ transform: "scale(.9)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300 }); } });

// a join link: #j=<token>
(function grabShare() {
  const q = new URLSearchParams(location.search);
  if (q.has("text") || q.has("title")) {
    LS.set("share", { title: q.get("title") || "", text: [q.get("text") || "", q.get("url") || ""].filter(Boolean).join("\n"), at: Date.now() });
    q.delete("text"); q.delete("title"); q.delete("url"); q.delete("share");
    const rest = q.toString();
    history.replaceState(null, "", location.pathname + (rest ? "?" + rest : "") + "#/");
  }
})();
(function grabJoin() { const m = /[#&]j=([a-z0-9]{8,40})/i.exec(location.hash); if (m) { LS.set("join", m[1]); history.replaceState(null, "", location.pathname + location.search + "#/"); } })();

/* ---------- toast & sheets ---------- */
let toastT = null;
function toast(msg, act, fn) {
  const old = $(".toast"); if (old) old.remove();
  const t = el(`<div class="toast" role="status"><span>${esc(msg)}</span>${act ? `<button>${esc(act)}</button>` : ""}</div>`);
  if (act) t.querySelector("button").onclick = () => { fn && fn(); t.remove(); };
  document.body.append(t); clearTimeout(toastT);
  toastT = setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 220); }, act ? 5200 : 2800);
}
function syncSw(r) { $$(".sw", r).forEach(b => b.setAttribute("aria-checked", b.classList.contains("on"))); $$(".chip[data-c],.chip[data-t]", r).forEach(b => b.setAttribute("aria-pressed", b.classList.contains("on"))); }
function sheet(title, build, opt = {}) {
  const opener = document.activeElement;
  closeSheet(true);
  const shade = el('<div class="shade"></div>');
  const sh = el(`<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="grab"></div><div class="sh"><h2>${esc(title)}</h2>${opt.head || ""}<button class="ibtn x" aria-label="סגירה">${IC.close}</button></div><div class="sb"></div></div>`);
  shade.onclick = () => closeSheet();
  sh.querySelector(".x").onclick = () => closeSheet();
  document.body.append(shade, sh);
  const sb = sh.querySelector(".sb");
  build(sb, sh);
  syncSw(sh); new MutationObserver(() => syncSw(sh)).observe(sh, { subtree: true, attributes: true, attributeFilter: ["class"], childList: true });
  S.opener = opener;
  setTimeout(() => { if (!sh.contains(document.activeElement)) (sh.querySelector(".sb input:not([type=hidden]),.sb select") && opt.focusInput ? sh.querySelector(".sb input,.sb select") : sh.querySelector(".x")).focus({ preventScroll: true }); }, 60);
  sh.addEventListener("keydown", e => {
    if (e.key !== "Tab") return;
    const f = $$('button:not([disabled]),input,select,textarea,a[href],[tabindex]:not([tabindex="-1"])', sh).filter(x => x.offsetParent !== null);
    if (!f.length) return; const a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });
  // drag down to close
  let y0 = null, dy = 0;
  sh.querySelector(".grab").parentNode.addEventListener("touchstart", e => { if (e.target.closest(".sb") && sb.scrollTop > 0) return; if (e.target.closest("input,select,textarea,.smap")) return; y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
  sh.addEventListener("touchmove", e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); if (dy > 4) { sh.style.transition = "none"; sh.style.transform = `translateY(${dy}px)`; } }, { passive: true });
  sh.addEventListener("touchend", () => { if (y0 == null) return; y0 = null; if (dy > 110) closeSheet(); else { sh.style.transition = "transform var(--m-m) var(--m-spring)"; sh.style.transform = ""; } });
  S.sheetClose = opt.onClose || null;
  return sh;
}
function closeSheet(now) {
  const sh = $(".sheet"), sd = $(".shade"); if (!sh) return;
  const f = S.sheetClose; S.sheetClose = null; if (f) f();
  const back = S.opener; S.opener = null;
  const rowId = back && back.closest && back.closest("[data-id]") ? back.closest("[data-id]").dataset.id : null, backId = back && back.id;
  const restore = () => { let t = back; if (!t || !t.isConnected) t = (rowId && $(`.it[data-id="${CSS.escape(rowId)}"] .tx`)) || (backId && document.getElementById(backId)) || null; if (t) try { t.focus({ preventScroll: true }); } catch (_) {} };
  if (now) { sh.remove(); sd && sd.remove(); restore(); return; }
  sh.style.transform = ""; sh.classList.add("out"); sd && sd.classList.add("out");
  setTimeout(() => { sh.remove(); sd && sd.remove(); restore(); }, 300);
}
addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });

/* ---------- screens ---------- */
function screen(html) { app.innerHTML = ""; const s = el(`<div class="scr on">${html}</div>`); app.append(s); return s; }

function renderGate() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const pend = LS.get("join", null);
  const s = screen(`<div class="body gate">
    ${hero()}
    <h1>רשימת קניות</h1>
    <p>הרשימה משותפת לכל מי שתשלחו לו קישור, ומתעדכנת אצל כולם באותו רגע. כדי להיכנס צריך להוסיף אותה למסך הבית.</p>
    ${pend ? `<p class="box" style="color:var(--ink)"><b>קיבלתם הזמנה לרשימה.</b> אחרי ההוספה למסך הבית והכניסה, היא תיפתח לבד.${ios ? " באייפון: לפני ההוספה העתיקו את הקישור, ואחר כך הדביקו אותו ב'הצטרפות לרשימה'." : ""}</p>` : ""}
    <button class="btn wide hidden" id="instBtn" style="max-width:360px">${IC.install}הוספה למסך הבית</button>
    <div class="tabs"><button data-t="a" class="${ios ? "" : "on"}">אנדרואיד</button><button data-t="i" class="${ios ? "on" : ""}">אייפון</button></div>
    <ol class="steps" id="stp"></ol>
    <p id="instDone" class="hidden" style="color:var(--acc);font-weight:700">נוסף. עכשיו פותחים את "קניות" מהאייקון במסך הבית.</p>
    ${pend && ios ? `<button class="btn sec" id="cpy">${IC.link}העתקת הקישור</button>` : ""}
  </div>`);
  const steps = {
    a: [["פותחים את התפריט", "שלוש הנקודות ⋮ למעלה בכרום"], ["בוחרים", '"הוספה למסך הבית" או "התקנת אפליקציה"'], ["מאשרים", 'ופותחים את "קניות" מהאייקון']],
    i: [["פותחים ב-Safari", "את הקישור הזה"], ["לוחצים על שיתוף", "הריבוע עם החץ למעלה"], ["בוחרים", '"הוספה למסך הבית" ואז "הוסף"']]
  };
  const show = t => { $("#stp", s).innerHTML = steps[t].map((x, i) => `<li><span class="n">${i + 1}</span><span><b>${esc(x[0])}</b><br>${esc(x[1])}</span></li>`).join(""); $$(".tabs button", s).forEach(b => { b.classList.toggle("on", b.dataset.t === t); b.setAttribute("aria-pressed", b.dataset.t === t); }); $$("#stp li", s).forEach((li, i) => li.style.animation = `mLand var(--m-m) ${i * 40}ms both`); };
  show(ios ? "i" : "a");
  $$(".tabs button", s).forEach(b => b.onclick = () => show(b.dataset.t));
  if (installEvt) $("#instBtn", s).classList.remove("hidden");
  $("#instBtn", s).onclick = async () => { if (!installEvt) return; installEvt.prompt(); try { await installEvt.userChoice; } catch (_) {} installEvt = null; };
  const c = $("#cpy", s); if (c) c.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(location.origin + location.pathname + "#j=" + pend).then(() => toast("הקישור הועתק")); };
}
function hero() {
  const a = [["veg", 18, 50, -8], ["dairy", 68, 6, 4], ["bakery", 118, 46, 9], ["fruit", 44, 92, 6], ["fish", 104, 98, -5]];
  return `<div class="hero" aria-hidden="true">${a.map(([d, x, y, r], i) => `<div class="a" style="left:${x}px;top:${y}px;--r0:${r}deg;transform:rotate(${r}deg);animation:pop var(--m-l) ${i * 60}ms both, bob 4.8s var(--m-ease) ${600 + i * 300}ms infinite">${deptArt(d)}</div>`).join("")}</div>`;
}
let loginErrMsg = "";
function loginErr(e) {
  if (!e) return; const c = e.code || "";
  loginErrMsg = /popup-closed|cancelled/.test(c) ? "" : /network/.test(c) ? "אין חיבור לאינטרנט" : /unauthorized-domain/.test(c) ? "הכתובת לא מאושרת בהגדרות הכניסה" : "הכניסה לא הצליחה, נסו שוב";
  const t = $("#lErr"); if (t) t.textContent = loginErrMsg;
}
function renderLogin() {
  const s = screen(`<div class="body gate">${hero()}<h1>רשימת קניות</h1><p>נכנסים עם חשבון Google, ואז אפשר ליצור רשימות או להצטרף לרשימה שקיבלתם.</p>
    <button class="btn wide" id="gl" style="max-width:340px;background:var(--sf);color:var(--ink);border:1px solid var(--line);box-shadow:var(--sh-pop)">${IC.google}כניסה עם Google</button><div class="err" id="lErr" aria-live="polite">${esc(loginErrMsg)}</div></div>`);
  $("#gl", s).onclick = async () => { $("#lErr").textContent = ""; try { await DB.login(); } catch (e) { loginErr(e); } };
}

/* ----- home ----- */
function renderHome() {
  stopList();
  const u = S.user;
  const s = screen(`<div class="top"><button class="ibtn" id="me" aria-label="החשבון שלי">${avatar(meInfo())}</button><div class="ttl">הרשימות שלי</div><button class="ibtn" id="jn" aria-label="הצטרפות לרשימה">${IC.link}</button></div>
    <div class="body"><div class="hello">שלום<b>${esc(first(u.name))}</b></div><div class="cards" id="cards"></div></div>
    <button class="btn fab" id="nw">${IC.plus}רשימה חדשה</button>`);
  $("#nw", s).onclick = newListSheet;
  $("#jn", s).onclick = joinSheet;
  $("#me", s).onclick = profileSheet;
  drawCards(true);
}
function drawCards(anim) {
  const c = $("#cards"); if (!c) return;
  if (!S.listsReady) { c.innerHTML = `<div class="empty" role="status" aria-label="טוען"><div class="spin"></div></div>`; return; }
  const L = S.lists.slice().sort((a, b) => (b.upd || b.created || 0) - (a.upd || a.created || 0));
  if (!L.length) {
    c.innerHTML = `<div class="empty"><div class="art">${deptArt("other")}</div><h3>עוד אין רשימות</h3><p>רשימה חדשה נפתחת בכפתור למטה. קיבלתם קישור מחבר? לוחצים על סמל הקישור למעלה.</p></div>`;
    return;
  }
  c.innerHTML = L.map((l, i) => {
    const sm = l.sum || {}, mix = sm.mix || {}, tot = Object.values(mix).reduce((a, b) => a + b, 0);
    const bar = tot ? orderOf(l).filter(d => mix[d]).map(d => `<i style="flex:${mix[d]};background:${DEPT[d].c}"></i>`).join("") : "";
    const mem = (l.members || []).slice(0, 4).map(id => avatar((l.memberInfo || {})[id])).join("");
    return `<button class="card" data-id="${esc(l.id)}" style="${anim ? `animation:mLand var(--m-m) ${i * 40}ms both` : ""}"><h3>${esc(l.title || "רשימה")}</h3>
      <div class="mix">${bar}</div>
      <div class="meta"><span>${sm.t ? (sm.l ? `נשארו ${sm.l} מתוך ${sm.t}` : "הכול נקנה") : "רשימה ריקה"}</span>${l.upd ? `<span>· ${ago(l.upd)}</span>` : ""}<span class="sp"></span><span class="avs">${mem}</span></div></button>`;
  }).join("");
  $$(".card", c).forEach(b => b.onclick = () => go("l/" + b.dataset.id));
}
function newListSheet() {
  sheet("רשימה חדשה", sb => {
    sb.innerHTML = `<div class="fld"><label for="lt">שם הרשימה</label><input class="inp" id="lt" maxlength="40" placeholder="למשל: קניות שבועיות" autocomplete="off"></div>
      <div class="row" style="flex-wrap:wrap;gap:8px">${["קניות שבועיות", "קניות לשבת", "על האש", "מסיבה", "שוק"].map(t => `<button class="chip" style="flex:none">${t}</button>`).join("")}</div>
      <button class="btn wide" id="mk">${IC.plus}יצירת הרשימה</button>`;
    const inp = $("#lt", sb);
    $$(".chip", sb).forEach(c => c.onclick = () => { inp.value = c.textContent; inp.focus(); });
    const mk = () => {
      const title = norm(inp.value) || "קניות";
      const id = DB.createList({ title, owner: S.user.uid, members: [S.user.uid], memberInfo: { [S.user.uid]: meInfo() }, order: LS.get("order", defOrder()), learn: {}, tok: rnd(20), created: Date.now(), upd: Date.now(), remNext: null });
      closeSheet(true); go("l/" + id);
      setTimeout(() => shareList(true), 700);
    };
    $("#mk", sb).onclick = mk; inp.onkeydown = e => { if (e.key === "Enter") mk(); };
    setTimeout(() => inp.focus(), 350);
  });
}
function joinSheet() {
  sheet("הצטרפות לרשימה", sb => {
    sb.innerHTML = `<p class="txt" style="margin:0;color:var(--mut)">מדביקים כאן את הקישור שקיבלתם, ונכנסים לרשימה.</p>
      <input class="inp" id="jl" placeholder="הדבקת הקישור" aria-label="הקישור לרשימה" aria-describedby="jErr" dir="ltr" autocomplete="off"><div class="err" id="jErr" aria-live="polite"></div><button class="btn wide" id="jg">${IC.users}הצטרפות</button>`;
    $("#jg", sb).onclick = () => { const m = /j=([a-z0-9]{8,40})/i.exec($("#jl", sb).value) || /^([a-z0-9]{12,40})$/i.exec($("#jl", sb).value.trim()); if (!m) { $("#jErr", sb).textContent = "זה לא נראה כמו קישור לרשימה"; return; } closeSheet(true); doJoin(m[1]); };
  });
}
async function doJoin(tok) {
  LS.del("join");
  toast("מצטרפים לרשימה...");
  try { const lid = await DB.join(tok, { uid: S.user.uid, info: meInfo() }); toast("הצטרפתם לרשימה"); go("l/" + lid); }
  catch (e) { console.warn(e); toast(e && e.code === "permission-denied" ? "אין הרשאה להצטרף. בקשו קישור חדש." : (e && e.message) || "ההצטרפות לא הצליחה"); }
}
function profileSheet() {
  sheet("החשבון שלי", sb => {
    sb.innerHTML = `<div class="box"><div class="mem">${avatar(meInfo())}<div class="tx"><b>${esc(S.user.name)}</b><small dir="ltr" style="text-align:right">${esc(S.user.email)}</small></div></div></div>
      <div class="box"><h3>${IC.bell}התראות</h3><div class="tog"><div class="tx"><p>תזכורות קניות לטלפון הזה, גם כשהאפליקציה סגורה.</p></div><button class="sw ${LS.get("push", 0) ? "on" : ""}" role="switch" id="pp" aria-label="התראות"></button></div></div>
      <button class="btn danger" id="lo">${IC.out}יציאה מהחשבון</button><p style="text-align:center;color:var(--mut);font-size:12px;margin:0">גרסה ${VERSION}</p>`;
    $("#lo", sb).onclick = () => { closeSheet(true); DB.logout(); };
    $("#pp", sb).onclick = async e => { const b = e.currentTarget; if (b.classList.contains("on")) { LS.del("push"); b.classList.remove("on"); toast("ההתראות כובו בטלפון הזה"); return; } if (await enablePush()) b.classList.add("on"); };
  });
}

/* ----- list screen ----- */
function stopList() { S.unsubList.forEach(f => { try { f(); } catch (_) {} }); S.unsubList = []; S.lid = null; S.list = null; S.items = []; S.hist = null; S.rems = []; }
function renderList(id) {
  stopList(); S.lid = id; S.first = true; LS.set("last", id);
  const s = screen(`<div class="top"><button class="ibtn" id="bk" aria-label="חזרה">${IC.back}</button><button class="ttl" id="tt" style="text-align:start"> </button>
      <button class="ibtn" id="bp" aria-label="כמה זה יעלה">${IC.dollar}</button><button class="ibtn" id="bm" aria-label="עוד">${IC.more}</button></div>
    <div class="prog" role="progressbar" aria-label="כמה נקנה" aria-valuemin="0" aria-valuemax="100" id="pgw"><i id="pg"></i></div><div class="sub" id="sub"></div><div class="sugs hidden" id="sugs"></div>
    <div class="body" id="lb" style="padding-bottom:calc(120px + var(--safe-b))"></div>
    <div class="addbar"><div class="ac hidden" id="ac"></div><div class="addin"><input id="ai" placeholder="מה צריך לקנות?" autocomplete="off" enterkeyhint="done" aria-label="הוספת פריט"><button class="go" id="ag" aria-label="הוספה">${IC.plus}</button></div></div>`);
  $("#bk", s).onclick = () => go("");
  $("#tt", s).onclick = () => settingsSheet();
  $("#bp", s).onclick = pricesSheet;
  $("#bm", s).onclick = moreSheet;
  setupAdd(s);
  $("#lb", s).addEventListener("click", onListClick);
  S.unsubList.push(DB.list(id, l => {
    if (!l) { if (S.lid === id) { toast("הרשימה לא זמינה"); go(""); } return; }
    S.list = l;
    $("#tt").textContent = l.title || "רשימה";
    if (S.user && (!l.memberInfo || !l.memberInfo[S.user.uid] || l.memberInfo[S.user.uid].n !== S.user.name)) DB.updList(id, { ["memberInfo." + S.user.uid]: meInfo() });
    drawItems();
  }));
  S.unsubList.push(DB.items(id, its => { S.items = its; if (Date.now() < S.hold) { clearTimeout(S.holdT); S.holdT = setTimeout(drawItems, S.hold - Date.now()); } else drawItems(); saveSum(); }));
  S.unsubList.push(DB.rems(id, r => { S.rems = r; if (S.remDraw) S.remDraw(); }));
  DB.allItems(id).then(h => { if (S.lid === id) { S.hist = h; drawSugs(); } });
}
let sumT = null;
function saveSum() {
  clearTimeout(sumT);
  sumT = setTimeout(() => {
    if (!S.list || !S.lid) return;
    const mix = {}; let l = 0;
    S.items.forEach(i => { if (!i.done) { l++; mix[i.dept] = (mix[i.dept] || 0) + 1; } });
    const sum = { l, t: S.items.length, mix };
    if (JSON.stringify(sum) !== JSON.stringify(S.list.sum || {})) DB.updList(S.lid, { sum, upd: Date.now() });
  }, 1500);
}
function itemRow(i) {
  const d = DEPT[i.dept] || DEPT.other, who = (S.list && S.list.memberInfo || {})[i.by] || { n: i.byName };
  const multi = S.list && (S.list.members || []).length > 1;
  return `<div class="it ${i.done ? "done" : ""}" data-id="${esc(i.id)}" style="--dc:${d.c}">
    <button class="ck" aria-pressed="${i.done ? "true" : "false"}" aria-label="${esc(i.name)}: ${i.done ? "נקנה" : "לסמן כנקנה"}">${IC.check}</button>
    <button class="tx" aria-label="עריכת ${esc(i.name)}"><span class="nm">${esc(i.name)}</span>${i.note ? `<span class="nt">${esc(i.note)}</span>` : ""}</button>
    ${i.qty && i.qty !== 1 ? `<span class="q">×${esc(i.qty)}</span>` : ""}${multi ? avatar(who, "by") : ""}</div>`;
}
function drawItems() {
  const lb = $("#lb"); if (!lb || !S.list) return;
  const before = {}; $$(".it[data-id]", lb).forEach(n => before[n.dataset.id] = n.getBoundingClientRect().top);
  const its = S.items, todo = its.filter(i => !i.done), done = its.filter(i => i.done);
  const order = orderOf(S.list);
  const tot = its.length;
  $("#pg").style.transform = "scaleX(" + (tot ? done.length / tot : 0) + ")";
  const mem = (S.list.members || []).length;
  $("#sub").innerHTML = tot ? `<span>${todo.length ? `נשארו <b>${todo.length}</b> מתוך ${tot}` : "הכול נקנה"}</span><span class="sp"></span>${mem > 1 ? `<span class="avs">${(S.list.members || []).slice(0, 5).map(u => avatar((S.list.memberInfo || {})[u])).join("")}</span>` : `<button class="chip" id="shr" style="padding:5px 10px">${IC.share}שיתוף</button>`}` : "";
  const sh = $("#shr"); if (sh) sh.onclick = () => shareList();
  if (!tot) {
    lb.innerHTML = `<div class="empty land"><div class="art">${deptArt("veg")}</div><h3>הרשימה ריקה</h3><p>כותבים בשורה למטה מה צריך, והפריט נכנס לבד למחלקה הנכונה. אפשר גם "3 עגבניות".</p></div>`;
    S.first = false; return;
  }
  let html = "";
  for (const dId of order) {
    const g = todo.filter(i => i.dept === dId); if (!g.length) continue;
    g.sort((a, b) => (a.at || 0) - (b.at || 0));
    const d = DEPT[dId];
    html += `<section class="grp" style="--dc:${d.c}"><div class="gh"><span class="art">${deptArt(dId)}</span><h4>${esc(d.name)}</h4><span class="cnt">${g.length}</span><span class="ln"></span></div><div class="items">${g.map(itemRow).join("")}</div></section>`;
  }
  if (!todo.length) html += `<div class="empty land" style="padding:22px"><div class="art">${deptArt("fruit")}</div><h3>הכול נקנה</h3><p>אפשר לנקות את מה שנקנה, וההיסטוריה נשמרת לסיכום החודשי.</p></div>`;
  if (done.length) {
    done.sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
    html += `<section class="donebox"><div class="donehd">${IC.check}<span>נקנו (${done.length})</span><span class="sp"></span><button class="btn quiet" id="clr">ניקוי</button></div><div class="items">${done.map(itemRow).join("")}</div></section>`;
  }
  lb.innerHTML = html;
  const c = $("#clr"); if (c) c.onclick = clearDone;
  // FLIP: things that moved glide to their new place, new things land
  const nodes = $$(".it[data-id]", lb), tops = nodes.map(n => n.getBoundingClientRect().top);
  nodes.forEach((n, k) => {
    const id = n.dataset.id, top = tops[k];
    if (id in before) { const dy = before[id] - top; if (Math.abs(dy) > 2) wa(n, [{ transform: `translateY(${dy}px) rotate(${dy > 0 ? -.4 : .4}deg)` }, { transform: "none" }], { duration: 460 }); }
    else if (!S.first) wa(n, [{ opacity: 0, transform: "translateY(14px) scale(.96)" }, { opacity: 1, transform: "translateY(-2px)", offset: .7 }, { opacity: 1, transform: "none" }], { duration: 300 });
    else n.style.animation = `mLand var(--m-m) ${Math.min(k, 12) * 30}ms both`;
  });
  S.first = false;
  drawSugs();
}
function onListClick(e) {
  const it = e.target.closest(".it"); if (!it) return;
  const i = S.items.find(x => x.id === it.dataset.id); if (!i) return;
  if (e.target.closest(".ck")) {
    buzz();
    const nd = !i.done;
    it.classList.toggle("done", nd);
    if (nd) wa(it.querySelector(".ck"), [{ transform: "scale(.86)" }, { transform: "scale(1.12,.92)", offset: .45 }, { transform: "scale(.97,1.03)", offset: .7 }, { transform: "none" }], { duration: 300 });
    S.hold = Date.now() + 520;
    DB.updItem(S.lid, i.id, nd ? { done: true, doneBy: S.user.uid, doneAt: Date.now() } : { done: false, doneBy: "", doneAt: 0 });
    return;
  }
  itemSheet(i);
}
function clearDone() {
  const ids = S.items.filter(i => i.done).map(i => i.id); if (!ids.length) return;
  $$(".donebox .it").forEach((n, k) => wa(n, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-30px) rotate(-1deg)" }], { duration: 300, delay: k * 30, fill: "forwards" }));
  setTimeout(() => { DB.batch(S.lid, ids, { arch: true }); toast("נוקו " + ids.length + " פריטים", "ביטול", () => DB.batch(S.lid, ids, { arch: false })); }, 260 + Math.min(ids.length, 8) * 30);
}

/* add bar with suggestions */
function histNames() {
  const c = {}; (S.hist || []).forEach(i => { const k = key(i.name); if (!c[k]) c[k] = { name: i.name, n: 0, dept: i.dept }; c[k].n++; });
  return Object.values(c).sort((a, b) => b.n - a.n);
}
function setupAdd(s) {
  const inp = $("#ai", s), ac = $("#ac", s);
  let sel = -1, opts = [];
  const hide = () => { ac.classList.add("hidden"); opts = []; sel = -1; };
  const draw = () => {
    const q = key(inp.value); if (!q || q.length < 1) { hide(); return; }
    const { name } = parseIn(inp.value); const qk = key(name);
    const have = new Set(S.items.filter(i => !i.done).map(i => key(i.name)));
    const out = [], seen = new Set();
    const push = (n, d) => { const k = key(n); if (seen.has(k) || have.has(k) || k === qk) return; seen.add(k); out.push({ name: n, dept: d }); };
    histNames().forEach(h => { if (key(h.name).startsWith(qk)) push(h.name, h.dept); });
    ITEMS.forEach(it => { if (key(it.name).startsWith(qk)) push(it.name, it.dept); });
    ITEMS.forEach(it => { if (it.al.some(a => key(a).startsWith(qk))) push(it.name, it.dept); });
    ITEMS.forEach(it => { if (qk.length > 1 && key(it.name).includes(qk)) push(it.name, it.dept); });
    opts = out.slice(0, 6);
    if (!opts.length) { hide(); return; }
    ac.innerHTML = opts.map((o, k) => { const d = DEPT[o.dept] || DEPT.other; return `<button data-k="${k}" style="--dc:${d.c}"><span class="art">${deptArt(o.dept)}</span>${esc(o.name)}<small>${esc(d.name)}</small></button>`; }).join("");
    if (ac.classList.contains("hidden")) { ac.classList.remove("hidden"); wa(ac, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 300 }); }
    $$("button", ac).forEach(b => b.onpointerdown = e => { e.preventDefault(); const { qty } = parseIn(inp.value); addItem(opts[+b.dataset.k].name, qty); inp.value = ""; hide(); });
  };
  inp.oninput = draw;
  inp.onkeydown = e => {
    if (e.key === "Enter") { e.preventDefault(); if (sel >= 0 && opts[sel]) addItem(opts[sel].name, parseIn(inp.value).qty); else if (inp.value.trim()) { const { name, qty } = parseIn(inp.value); addItem(name, qty); } inp.value = ""; hide(); }
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (!opts.length) return; e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + opts.length) % opts.length; $$("button", ac).forEach((b, k) => b.classList.toggle("k", k === sel)); }
  };
  inp.onblur = () => setTimeout(hide, 150);
  $("#ag", s).onpointerdown = e => { e.preventDefault(); if (!inp.value.trim()) { inp.focus(); return; } const { name, qty } = parseIn(inp.value); addItem(name, qty); inp.value = ""; hide(); inp.focus(); };
}
function addItem(name, qty) {
  name = norm(name); if (!name || !S.lid) return;
  buzz();
  const ex = S.items.find(i => !i.done && key(i.name) === key(name));
  if (ex) {
    DB.updItem(S.lid, ex.id, { qty: (ex.qty || 1) + (qty || 1) });
    const n = $(`.it[data-id="${CSS.escape(ex.id)}"]`); if (n) { n.scrollIntoView({ block: "nearest", behavior: "smooth" }); wa(n, [{ transform: "scale(1)" }, { transform: "scale(1.04,.95)", offset: .4 }, { transform: "none" }], { duration: 300 }); }
    toast("הכמות עודכנה: " + name);
    return;
  }
  const c = findCat(name);
  const nm = c && key(c.name) === key(name) ? c.name : name;
  const dept = deptOf(nm, S.list && S.list.learn);
  const id = DB.addItem(S.lid, { name: nm, ck: c ? c.name : "", dept, qty: qty || 1, note: "", done: false, arch: false, by: S.user.uid, byName: first(S.user.name), at: Date.now(), doneBy: "", doneAt: 0 });
  setTimeout(() => { const n = $(`.it[data-id="${CSS.escape(id)}"]`); if (n) n.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 60);
}

/* smart suggestions: things you buy regularly that are due */
function dueItems() {
  if (!S.hist || !S.hist.length) return [];
  const have = new Set(S.items.filter(i => !i.done).map(i => key(i.name)));
  const g = {};
  S.hist.forEach(i => { if (!i.done || !i.doneAt) return; const k = key(i.name); (g[k] = g[k] || { name: i.name, dept: i.dept, t: [] }).t.push(i.doneAt); });
  S.items.forEach(i => { if (i.done && i.doneAt) { const k = key(i.name); (g[k] = g[k] || { name: i.name, dept: i.dept, t: [] }); if (!g[k].t.includes(i.doneAt)) g[k].t.push(i.doneAt); } });
  const now = Date.now(), out = [];
  for (const k in g) {
    if (have.has(k)) continue;
    const t = g[k].t.sort((a, b) => a - b); if (t.length < 3) continue;
    const gaps = []; for (let j = 1; j < t.length; j++) if (t[j] - t[j - 1] > DAY / 2) gaps.push(t[j] - t[j - 1]);
    if (gaps.length < 2) continue;
    const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length, since = now - t[t.length - 1];
    if (since > avg * 1.1) out.push({ name: g[k].name, dept: g[k].dept, score: since / avg });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 8);
}
function drawSugs() {
  const box = $("#sugs"); if (!box) return;
  const on = LS.get("smart", 1);
  const d = on ? dueItems() : [];
  if (!d.length) { box.classList.add("hidden"); return; }
  const was = box.classList.contains("hidden");
  box.classList.remove("hidden");
  box.innerHTML = `<span class="lb">${IC.spark}אולי חסר:</span>` + d.map((x, k) => `<button class="chip" data-k="${k}">${IC.plus}${esc(x.name)}</button>`).join("");
  $$(".chip", box).forEach(b => b.onclick = () => { const x = d[+b.dataset.k]; wa(b, [{ transform: "none", opacity: 1 }, { transform: "scale(.9)", opacity: 0 }], { duration: 190, fill: "forwards" }); setTimeout(() => addItem(x.name, 1), 150); });
  if (was) $$(".chip", box).forEach((b, k) => b.style.animation = `pop var(--m-m) ${k * 40}ms both`);
}

/* item edit */
function itemSheet(i) {
  let qty = i.qty || 1, dept = i.dept || "other";
  sheet("עריכת פריט", sb => {
    sb.innerHTML = `<div class="fld"><label for="en">שם</label><input class="inp" id="en" value="${esc(i.name)}" maxlength="60" autocomplete="off"></div>
      <div class="row"><div class="fld"><label>כמות</label><div class="step"><button id="qm" aria-label="פחות">−</button><span id="qv">${qty}</span><button id="qp" aria-label="יותר">+</button></div></div>
      <div class="fld" style="flex:2"><label for="eo">הערה</label><input class="inp" id="eo" value="${esc(i.note || "")}" maxlength="80" placeholder="מותג, גודל..." autocomplete="off"></div></div>
      <div class="fld"><label>מחלקה</label><div class="dgrid">${DEPTS.map(d => `<button class="dpick ${d.id === dept ? "on" : ""}" data-d="${d.id}" style="--dc:${d.c}">${deptArt(d.id)}<span>${esc(d.name)}</span></button>`).join("")}</div></div>
      <p class="txt" style="margin:0;color:var(--mut);font-size:13px">הוסיף/ה: ${esc(((S.list.memberInfo || {})[i.by] || {}).n || i.byName || "")} · ${ago(i.at || Date.now())}${i.done && i.doneBy ? " · נקנה על ידי " + esc(((S.list.memberInfo || {})[i.doneBy] || {}).n || "") : ""}</p>
      <div class="acts"><button class="btn danger" id="ed" style="flex:none">${IC.trash}מחיקה</button><button class="btn" id="es">שמירה</button></div>`;
    const qv = $("#qv", sb);
    $("#qm", sb).onclick = () => { qty = Math.max(1, qty - 1); qv.textContent = qty; wa(qv, [{ transform: "translateY(3px)" }, { transform: "none" }], { duration: 190 }); };
    $("#qp", sb).onclick = () => { qty = Math.min(999, qty + 1); qv.textContent = qty; wa(qv, [{ transform: "translateY(-3px)" }, { transform: "none" }], { duration: 190 }); };
    $$(".dpick", sb).forEach(b => b.onclick = () => { dept = b.dataset.d; $$(".dpick", sb).forEach(x => x.classList.toggle("on", x === b)); wa(b, [{ transform: "scale(.92)" }, { transform: "scale(1.06)", offset: .5 }, { transform: "none" }], { duration: 300 }); });
    $("#ed", sb).onclick = () => { const copy = Object.assign({}, i); delete copy.id; closeSheet(); DB.delItem(S.lid, i.id); toast("נמחק: " + i.name, "ביטול", () => DB.setItem(S.lid, i.id, copy)); };
    $("#es", sb).onclick = () => {
      const name = norm($("#en", sb).value) || i.name, note = norm($("#eo", sb).value);
      const p = { name, qty, note, dept };
      if (key(name) !== key(i.name)) { const c = findCat(name); p.ck = c ? c.name : ""; }
      DB.updItem(S.lid, i.id, p);
      if (dept !== i.dept) { DB.learn(S.lid, key(name), dept); toast(`מעכשיו "${name}" תמיד ב${DEPT[dept].name}`); }
      closeSheet();
    };
  });
}

/* share */
function joinUrl() { return location.origin + location.pathname.replace(/index\.html$/, "") + "#j=" + (S.list && S.list.tok || ""); }
async function shareList(fresh) {
  if (!S.list) return;
  const url = joinUrl(), text = `הצטרפות לרשימת הקניות "${S.list.title}"`;
  if (fresh) { toast("הרשימה נוצרה. אפשר לשלוח קישור למי שתרצו", "שיתוף", () => shareList()); return; }
  try { if (navigator.share) { await navigator.share({ title: S.list.title, text, url }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); toast("הקישור הועתק. אפשר להדביק בוואטסאפ"); } catch (_) { toast(url); }
}

/* "more" menu */
function moreSheet() {
  sheet(S.list ? S.list.title : "", sb => {
    const rows = [["share", IC.share, "שיתוף הרשימה", "שליחת קישור למי שתרצו"], ["keep", IC.out, "שליחה ל-Keep", "פתק עם מה שנשאר לקנות"], ["prices", IC.dollar, "כמה זה יעלה", "השוואה בין רשתות השיווק"], ["stats", IC.chart, "סיכום חודשי ונתונים", "מה קונים הכי הרבה, מי מוסיף מה"], ["rem", IC.bell, "תזכורות", "התראה לטלפון בזמן שבוחרים"], ["set", IC.gear, "הגדרות הרשימה", "מפת הסופר, רשתות, חברים"]];
    sb.innerHTML = `<div class="box" style="padding:6px">${rows.map(r => `<button class="mem" data-a="${r[0]}" style="width:100%;text-align:start;padding:10px 8px;border-radius:12px"><span class="av" style="border-radius:12px;background:var(--accT)">${r[1]}</span><span class="tx"><b>${r[2]}</b><small>${r[3]}</small></span></button>`).join("")}</div>`;
    $$("[data-a]", sb).forEach(b => b.onclick = () => { const a = b.dataset.a; closeSheet(true); ({ share: () => shareList(), keep: sendToKeep, prices: pricesSheet, stats: statsSheet, rem: remSheet, set: settingsSheet })[a](); });
  });
}

/* settings: store map, chains, members */
function settingsSheet() {
  const l = S.list; if (!l) return;
  let order = orderOf(l);
  sheet("הגדרות הרשימה", sb => {
    const chains = l.chains && l.chains.length ? l.chains : CHAINS.map(c => c.id);
    const isOwner = l.owner === S.user.uid;
    sb.innerHTML = `<div class="fld"><label for="sn">שם הרשימה</label><input class="inp" id="sn" value="${esc(l.title)}" maxlength="40" autocomplete="off"></div>
      <div class="box"><h3>${IC.store}מפת הסופר</h3><p style="margin-bottom:12px">הסדר כאן הוא הסדר ברשימה: מחלקות שקרובות זו לזו בסופר יופיעו אחת אחרי השנייה. גוררים מהידית, או קובעים מה ליד מה.</p>
        <div class="near" style="margin-bottom:12px"><select class="inp" id="na" aria-label="מחלקה">${DEPTS.map(d => `<option value="${d.id}">${esc(d.name)}</option>`).join("")}</select><span>ליד</span><select class="inp" id="nb" aria-label="נמצאת ליד המחלקה">${DEPTS.map((d, k) => `<option value="${d.id}" ${k === 4 ? "selected" : ""}>${esc(d.name)}</option>`).join("")}</select><button class="btn sec" id="ng" style="min-height:48px">קביעה</button></div>
        <ul class="smap" id="sm"></ul></div>
      <div class="box"><h3>${IC.dollar}רשתות להשוואת מחירים</h3><div class="row" style="flex-wrap:wrap;gap:8px" id="chs">${CHAINS.map(c => `<button class="chip ${chains.includes(c.id) ? "on" : ""}" data-c="${c.id}" style="flex:none">${esc(c.name)}</button>`).join("")}</div></div>
      <div class="box"><h3>${IC.users}חברים ברשימה</h3>${(l.members || []).map(u => { const m = (l.memberInfo || {})[u] || {}; return `<div class="mem">${avatar(m)}<div class="tx"><b>${esc(m.n || "")}</b><small>${u === l.owner ? "יצר/ה את הרשימה" : "חבר/ה"}${u === S.user.uid ? " · זה אני" : ""}</small></div></div>`; }).join("")}
        <button class="btn sec wide" id="sh2" style="margin-top:10px">${IC.share}שליחת קישור להצטרפות</button></div>
      <div class="acts">${isOwner ? `<button class="btn danger" id="dl">${IC.trash}מחיקת הרשימה</button>` : `<button class="btn danger" id="lv">${IC.out}יציאה מהרשימה</button>`}</div>`;
    const sm = $("#sm", sb);
    const draw = () => { sm.innerHTML = order.map((d, k) => `<li data-d="${d}" style="--dc:${DEPT[d].c}"><span class="art">${deptArt(d)}<span class="no">${k + 1}</span></span><span class="nm">${esc(DEPT[d].name)}</span><button class="ibtn" data-mv="-1" aria-label="למעלה">${IC.up}</button><button class="ibtn" data-mv="1" aria-label="למטה">${IC.down}</button><span class="hdl" aria-hidden="true">${IC.grip}</span></li>`).join(""); };
    const renumber = () => { order = $$("li", sm).map(li => li.dataset.d); $$("li .no", sm).forEach((n, k) => n.textContent = k + 1); };
    const save = () => { DB.updList(l.id, { order }); LS.set("order", order); };
    const flip = fn => { const b = {}; $$("li", sm).forEach(li => b[li.dataset.d] = li.offsetTop); fn(); $$("li", sm).forEach(li => { const dy = b[li.dataset.d] - li.offsetTop; if (dy && !li.classList.contains("drag")) wa(li, [{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 300 }); }); };
    draw();
    sm.addEventListener("click", e => { const b = e.target.closest("[data-mv]"); if (!b) return; const li = b.closest("li"), k = order.indexOf(li.dataset.d), j = k + +b.dataset.mv; if (j < 0 || j >= order.length) return; flip(() => { order.splice(j, 0, order.splice(k, 1)[0]); draw(); }); save(); });
    dragSort(sm, flip, () => { renumber(); save(); });
    $("#ng", sb).onclick = () => {
      const a = $("#na", sb).value, b = $("#nb", sb).value; if (a === b) return;
      flip(() => { order.splice(order.indexOf(a), 1); order.splice(order.indexOf(b) + 1, 0, a); draw(); });
      save(); const li = $(`li[data-d="${a}"]`, sm); if (li) { li.scrollIntoView({ block: "nearest", behavior: "smooth" }); wa(li, [{ transform: "scale(1)" }, { transform: "scale(1.04,.96)", offset: .45 }, { transform: "none" }], { duration: 300, delay: 300 }); }
      toast(`${DEPT[a].name} ליד ${DEPT[b].name}`);
    };
    $("#sn", sb).onchange = e => { const t = norm(e.target.value); if (t) DB.updList(l.id, { title: t }); };
    $$("#chs .chip", sb).forEach(c => c.onclick = () => { c.classList.toggle("on"); const on = $$("#chs .chip.on", sb).map(x => x.dataset.c); if (!on.length) { c.classList.add("on"); return; } DB.updList(l.id, { chains: on }); });
    $("#sh2", sb).onclick = () => shareList();
    const dl = $("#dl", sb); if (dl) dl.onclick = () => { if (dl.dataset.sure) { closeSheet(true); const tok = l.tok; go(""); DB.delList(l.id, tok); toast("הרשימה נמחקה"); } else { dl.dataset.sure = 1; dl.innerHTML = IC.trash + "לחיצה נוספת למחיקה לצמיתות"; wa(dl, [{ transform: "translateX(0)" }, { transform: "translateX(4px)", offset: .3 }, { transform: "translateX(-3px)", offset: .6 }, { transform: "none" }], { duration: 300 }); } };
    const lv = $("#lv", sb); if (lv) lv.onclick = () => { closeSheet(true); const id = l.id; go(""); DB.leave(id, S.user.uid); toast("יצאת מהרשימה"); };
  });
}
function dragSort(ul, flip, done) {
  ul.addEventListener("pointerdown", e => {
    const h = e.target.closest(".hdl"); if (!h) return;
    const li = h.closest("li"); e.preventDefault();
    try { h.setPointerCapture(e.pointerId); } catch (_) {}
    const y0 = e.clientY, top0 = li.offsetTop, H = li.offsetHeight;
    li.classList.add("drag"); buzz();
    const move = ev => {
      const want = top0 + (ev.clientY - y0);
      const sib = [...ul.children], k = sib.indexOf(li), prev = sib[k - 1], next = sib[k + 1];
      if (next && want + H / 2 > next.offsetTop + next.offsetHeight / 2) flip(() => ul.insertBefore(next, li));
      else if (prev && want + H / 2 < prev.offsetTop + prev.offsetHeight / 2) flip(() => ul.insertBefore(li, prev));
      li.style.transform = `translateY(${want - li.offsetTop}px) scale(1.02) rotate(${Math.max(-1, Math.min(1, (ev.clientY - y0) / 120))}deg)`;
    };
    const up = () => {
      h.removeEventListener("pointermove", move); h.removeEventListener("pointerup", up); h.removeEventListener("pointercancel", up);
      const cur = li.style.transform; li.style.transform = ""; li.classList.remove("drag");
      wa(li, [{ transform: cur }, { transform: "none" }], { duration: 300 });
      done();
    };
    h.addEventListener("pointermove", move); h.addEventListener("pointerup", up); h.addEventListener("pointercancel", up);
  });
}

/* prices */
function pricesSheet() {
  sheet("כמה זה יעלה", sb => {
    const draw = pd => {
      const its = S.items.slice();
      const shown = (S.list.chains && S.list.chains.length ? S.list.chains : CHAINS.map(c => c.id)).filter(c => CHAIN[c]);
      if (!its.length) { sb.innerHTML = `<div class="empty"><div class="art">${deptArt("other")}</div><h3>הרשימה ריקה</h3><p>כשיהיו פריטים ברשימה, כאן תראו כמה הם עולים בכל רשת.</p></div>`; return; }
      if (!pd || !pd.p) { sb.innerHTML = `<div class="empty" role="status"><div class="spin"></div><h3>המחירים עוד לא הגיעו</h3><p>השרת מעדכן מחירים מכל הרשתות פעם בשעה. אם זה נמשך, צריך להשלים את ההגדרה בשרת.</p></div>`; return; }
      const ck = i => i.ck || (findCat(i.name) || {}).name || "";
      const live = shown.filter(c => Object.values(pd.p).some(r => r && c in r));
      const priced = its.filter(i => { const r = pd.p[ck(i)]; return r && live.every(c => c in r); });
      const rows = live.map(c => {
        let tot = 0, common = 0, miss = 0;
        its.forEach(i => { const r = pd.p[ck(i)]; const q = +i.qty || 1; if (r && c in r) tot += r[c] * q; else miss++; });
        priced.forEach(i => { common += pd.p[ck(i)][c] * (+i.qty || 1); });
        return { c, tot, common, miss };
      }).sort((a, b) => a.common - b.common || a.tot - b.tot);
      const unknown = its.filter(i => !pd.p[ck(i)]);
      const max = Math.max(...rows.map(r => r.common), 1), min = rows.length ? rows[0].common : 0;
      const off = shown.filter(c => !live.includes(c));
      sb.innerHTML = `<div class="sub" style="padding:0 4px">${IC.clock}<span>עודכן ${ago(pd.at || Date.now())} · ${its.length} פריטים ברשימה</span></div>
        ${rows.length ? `<div class="pr">${rows.map((r, k) => { const ch = CHAIN[r.c], inf = (pd.chains || {})[r.c] || {}; return `<div class="prc ${k === 0 ? "best" : ""}" data-c="${r.c}" style="--cc:${ch.c}"><button aria-expanded="false"><span class="rk">${k + 1}</span><span class="cn"><b>${esc(ch.name)}${k === 0 ? '<span class="badge">הכי משתלם</span>' : ""}${inf.ok === false ? '<span class="badge w">מחירים מלפני ' + esc(ago(inf.at || 0).replace("לפני ", "")) + "</span>" : ""}</b><small>${k ? "+" + money(r.common - min) + " לעומת הזולה" : priced.length + " פריטים בהשוואה"}${r.miss ? " · חסר מחיר ל-" + r.miss : ""}</small><div class="bar"><i style="width:${Math.max(6, r.common / max * 100)}%"></i></div></span><span class="tot">${money(r.tot)}</span></button><div class="pd hidden"></div></div>`; }).join("")}</div>` : ""}
        ${unknown.length ? `<div class="box"><h3>${IC.spark}בלי מחיר</h3><p>${unknown.map(i => esc(i.name)).join(", ")}. אלה שמות שלא זוהו כמוצר מוכר, אז אין להם מחיר להשוואה.</p></div>` : ""}
        ${off.length ? `<div class="box"><p>עוד אין מחירים מ: ${off.map(c => esc(CHAIN[c].name)).join(", ")}.</p></div>` : ""}
        <p class="txt" style="margin:0;color:var(--mut);font-size:13px;line-height:1.5">מחירי מדף מקובצי המחירים שכל רשת מפרסמת לפי חוק (אותו מקור שבו משתמש פרייסז), מסניף אחד בכל רשת, בלי מבצעים. הדירוג לפי הפריטים שיש להם מחיר בכל הרשתות. מוצר בלי מותג מתומחר לפי המוצר הנפוץ בכל הרשתות.</p>
        <a class="btn sec" href="https://www.pricez.co.il/" target="_blank" rel="noopener">השוואה מפורטת בפרייסז</a>`;
      $$(".prc .bar i", sb).forEach((b, k) => wa(b, [{ transform: "scaleX(0.05)" }, { transform: "scaleX(1.04)", offset: .7 }, { transform: "none" }], { duration: 460, delay: 120 + k * 40 }));
      $$(".prc > button", sb).forEach(b => b.onclick = () => {
        const card = b.parentNode, c = card.dataset.c, pd2 = card.querySelector(".pd");
        if (!pd2.classList.contains("hidden")) { pd2.classList.add("hidden"); b.setAttribute("aria-expanded", "false"); return; }
        b.setAttribute("aria-expanded", "true");
        pd2.innerHTML = its.map(i => {
          const r = pd.p[ck(i)], q = +i.qty || 1; if (!r || !(c in r)) return `<div><span>${esc(i.name)}</span><span style="color:var(--mut)">אין מחיר</span></div>`;
          const best = Math.min(...live.filter(x => x in r).map(x => r[x])), diff = r[c] - best;
          const typ = pd.e && pd.e[ck(i)] && pd.e[ck(i)][c];
          return `<div><span>${esc(i.name)}${q !== 1 ? " ×" + q : ""}${typ ? ' <small style="color:var(--mut)">(טיפוסי)</small>' : ""}</span>${diff < .005 ? '<span class="eq">הכי זול</span>' : `<span class="up">+${money(diff * q)}</span>`}<b>${money(r[c] * q)}</b></div>`;
        }).join("") + (((pd.chains || {})[c] || {}).store ? `<div style="color:var(--mut);font-size:12.5px">סניף מספר ${esc(pd.chains[c].store)}</div>` : "");
        pd2.classList.remove("hidden"); wa(pd2, [{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 300 });
      });
    };
    draw(S.prices);
    DB.prices().then(pd => { if (pd) { S.prices = pd; LS.set("prices", pd); } if ($(".sheet") && sb.isConnected) draw(S.prices); });
  });
}

/* stats */
async function statsSheet() {
  let scope = "list", mOff = 0, all = null;
  const sh = sheet("סיכום חודשי", async sb => {
    sb.innerHTML = `<div class="empty" role="status" aria-label="טוען"><div class="spin"></div></div>`;
    const load = async () => {
      if (scope === "list") return S.hist = await DB.allItems(S.lid);
      if (!all) { const r = await Promise.all(S.lists.map(l => DB.allItems(l.id).then(a => a.map(x => Object.assign(x, { _l: l })) ))); all = r.flat(); }
      return all;
    };
    const draw = async () => {
      const data = await load();
      const now = new Date(), m0 = new Date(now.getFullYear(), now.getMonth() + mOff, 1), m1 = new Date(m0.getFullYear(), m0.getMonth() + 1, 1), p0 = new Date(m0.getFullYear(), m0.getMonth() - 1, 1);
      const inM = (t, a, b) => t >= +a && t < +b;
      const added = data.filter(i => inM(i.at || 0, m0, m1)), bought = data.filter(i => i.done && inM(i.doneAt || 0, m0, m1));
      const pAdded = data.filter(i => inM(i.at || 0, p0, m0)).length, pBought = data.filter(i => i.done && inM(i.doneAt || 0, p0, m0)).length;
      const info = uid => { for (const l of [S.list, ...S.lists]) { const m = l && (l.memberInfo || {})[uid]; if (m) return m; } return { n: "" }; };
      const dl = (a, b) => b ? Math.round((a - b) / b * 100) : null;
      const dtxt = d => d == null ? "" : `<span class="dl" style="color:${d >= 0 ? "var(--acc)" : "var(--bad)"}">${d >= 0 ? "+" : ""}${d}%</span>`;
      const head = `<div class="seg"><button data-s="list" class="${scope === "list" ? "on" : ""}">הרשימה הזו</button><button data-s="all" class="${scope === "all" ? "on" : ""}">כל הרשימות</button></div>
        <div class="mon"><button class="ibtn" id="mp" aria-label="חודש קודם">${IC.back}</button><b>${MONTHS[m0.getMonth()]} ${m0.getFullYear()}</b><button class="ibtn" id="mn" aria-label="חודש הבא" ${mOff >= 0 ? "disabled style='opacity:.3'" : ""}><span style="display:inline-flex;transform:scaleX(-1)">${IC.back}</span></button></div>`;
      if (!added.length && !bought.length) {
        sb.innerHTML = head + `<div class="empty"><div class="art">${deptArt("pantry")}</div><h3>אין נתונים לחודש הזה</h3><p>כל פריט שנוסף ונקנה נספר כאן. אחרי כמה קניות יופיעו כאן מה קונים הכי הרבה, מי מוסיף מה, ועוד.</p></div>`;
      } else {
        const base = bought.length ? bought : added;
        const cnt = {}; base.forEach(i => { const k = key(i.name); (cnt[k] = cnt[k] || { name: i.name, dept: i.dept, n: 0 }).n += (+i.qty || 1); });
        const arr = Object.values(cnt).sort((a, b) => b.n - a.n);
        const top = arr.slice(0, 5), least = arr.length > 5 ? arr.slice(-5).reverse() : [];
        const tmax = top.length ? top[0].n : 1;
        const by = {}; added.forEach(i => { (by[i.by] = by[i.by] || { n: 0, it: {}, b: 0 }).n++; by[i.by].it[i.name] = (by[i.by].it[i.name] || 0) + 1; });
        bought.forEach(i => { if (i.doneBy) (by[i.doneBy] = by[i.doneBy] || { n: 0, it: {}, b: 0 }).b++; });
        const who = Object.entries(by).sort((a, b) => b[1].n - a[1].n);
        const dc = {}; added.forEach(i => dc[i.dept] = (dc[i.dept] || 0) + 1);
        const dArr = Object.entries(dc).sort((a, b) => b[1] - a[1]), dTot = added.length || 1;
        const wd = [0, 0, 0, 0, 0, 0, 0]; (bought.length ? bought : added).forEach(i => wd[new Date(bought.length ? i.doneAt : i.at).getDay()]++);
        const wmax = Math.max(...wd, 1), busy = wd.indexOf(Math.max(...wd));
        let spend = null;
        if (S.prices && S.prices.p) { spend = 0; bought.forEach(i => { const r = S.prices.p[i.ck || (findCat(i.name) || {}).name || ""]; if (r) { const v = Object.values(r); if (v.length) spend += Math.min(...v) * (+i.qty || 1); } }); }
        let acc = 0; const R = 15.9, C = 2 * Math.PI * R;
        const ring = dArr.map(([d, n]) => { const len = n / dTot * C, s = `<circle r="${R}" cx="20" cy="20" fill="none" stroke="${(DEPT[d] || DEPT.other).c}" stroke-width="6" stroke-dasharray="${Math.max(0, len - .8)} ${C}" stroke-dashoffset="${-acc}"/>`; acc += len; return s; }).join("");
        const hl = [];
        if (top[0]) hl.push(`הכי הרבה ${bought.length ? "קונים" : "מוסיפים"}: <b>${esc(top[0].name)}</b> (${top[0].n} פעמים)`);
        if (who[0] && who.length > 1) hl.push(`הכי פעיל/ה: <b>${esc(info(who[0][0]).n || "")}</b> עם ${who[0][1].n} פריטים`);
        if (dArr[0]) hl.push(`המחלקה הגדולה: <b>${esc((DEPT[dArr[0][0]] || DEPT.other).name)}</b> (${Math.round(dArr[0][1] / dTot * 100)}%)`);
        if (wd[busy]) hl.push(`יום הקניות העמוס: <b>יום ${WDL[busy]}</b>`);
        if (pBought && bought.length) { const d = dl(bought.length, pBought); hl.push(`לעומת החודש שעבר: <b>${d >= 0 ? "עוד " + d : "פחות " + -d}%</b> פריטים נקנו`); }
        sb.innerHTML = head + `
          <div class="box"><h3>${IC.spark}בקצרה</h3><div class="hl">${hl.map(x => `<div>${IC.check}<span>${x}</span></div>`).join("")}</div></div>
          <div class="kpis"><div class="kpi"><b>${added.length}</b><span>פריטים נוספו${dtxt(dl(added.length, pAdded))}</span></div><div class="kpi"><b>${bought.length}</b><span>פריטים נקנו${dtxt(dl(bought.length, pBought))}</span></div>
            <div class="kpi"><b>${new Set(added.map(i => i.by)).size}</b><span>אנשים הוסיפו</span></div><div class="kpi"><b>${spend == null ? "—" : money(spend).replace(/\.\d\d$/, "")}</b><span>הערכת הוצאה (ברשת הזולה)</span></div></div>
          <div class="box"><h3>${IC.chart}מה ${bought.length ? "קונים" : "מוסיפים"} הכי הרבה</h3><div class="hbar">${top.map(t => `<div style="--dc:${(DEPT[t.dept] || DEPT.other).c}"><span class="art">${deptArt(t.dept)}</span><span class="tr"><span>${esc(t.name)}</span><i style="width:${t.n / tmax * 100}%"></i></span><em>${t.n}</em></div>`).join("")}</div></div>
          ${least.length ? `<div class="box"><h3>${IC.down}מה קונים הכי פחות</h3><div class="hbar">${least.map(t => `<div style="--dc:${(DEPT[t.dept] || DEPT.other).c}"><span class="art">${deptArt(t.dept)}</span><span class="tr"><span>${esc(t.name)}</span><i style="width:${t.n / tmax * 100}%;opacity:.55"></i></span><em>${t.n}</em></div>`).join("")}</div></div>` : ""}
          <div class="box"><h3>${IC.users}מי מוסיף מה</h3><div class="who">${who.map(([u, v]) => { const tops = Object.entries(v.it).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]); return `<div>${avatar(info(u))}<div class="tx"><b>${esc(info(u).n || "")}</b><small>${esc(tops.join(", "))}${v.b ? " · קנה/תה " + v.b : ""}</small></div><em>${v.n}</em></div>`; }).join("")}</div></div>
          <div class="box"><h3>${IC.list}לפי מחלקות</h3><div class="donut"><svg viewBox="0 0 40 40">${ring}</svg><div class="legend">${dArr.slice(0, 7).map(([d, n]) => `<div><i style="background:${(DEPT[d] || DEPT.other).c}"></i><span>${esc((DEPT[d] || DEPT.other).name)}</span><b>${Math.round(n / dTot * 100)}%</b></div>`).join("")}</div></div></div>
          <div class="box"><h3>${IC.clock}באילו ימים ${bought.length ? "קונים" : "מוסיפים"}</h3><div class="cols">${wd.map((n, k) => `<div><i style="height:${Math.max(3, n / wmax * 100)}%;${k === busy && n ? "" : "opacity:.45"}"></i><span>${WD[k]}</span></div>`).join("")}</div></div>`;
        $$(".hbar i", sb).forEach((b, k) => wa(b, [{ transform: "scaleX(.04)" }, { transform: "scaleX(1.05)", offset: .7 }, { transform: "none" }], { duration: 460, delay: 100 + k * 30 }));
        $$(".cols i", sb).forEach((b, k) => wa(b, [{ transform: "scaleY(.04)" }, { transform: "scaleY(1.06)", offset: .7 }, { transform: "none" }], { duration: 460, delay: 120 + k * 30 }));
        $$(".donut circle", sb).forEach((c, k) => { const a = c.getAttribute("stroke-dasharray"); wa(c, [{ strokeDasharray: `0 ${C}` }, { strokeDasharray: a }], { duration: 460, delay: 100 + k * 50, fill: "backwards" }); });
      }
      $$(".seg button", sb).forEach(b => b.onclick = () => { scope = b.dataset.s; sb.innerHTML = `<div class="empty" role="status" aria-label="טוען"><div class="spin"></div></div>`; draw(); });
      $("#mp", sb).onclick = () => { mOff--; draw(); };
      const mn = $("#mn", sb); if (mOff < 0) mn.onclick = () => { mOff++; draw(); };
    };
    draw();
  });
  return sh;
}

/* reminders */
function remSheet() {
  let rep = "w";
  const sh = sheet("תזכורות", sb => {
    const def = new Date(Date.now() + DAY); def.setHours(18, 0, 0, 0);
    const local = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
    const draw = () => {
      const rs = S.rems.slice().sort((a, b) => (a.next || 9e15) - (b.next || 9e15));
      $("#rl", sb).innerHTML = rs.length ? rs.map(r => `<div class="rem">${r.rep ? IC.repeat : IC.clock}<div class="tx"><b>${esc(r.text)}</b><small>${r.next ? whenTxt(r.next) : "נשלחה"}${r.rep === "d" ? " · כל יום" : r.rep === "w" ? " · כל שבוע" : ""}</small></div><button class="ibtn" data-r="${esc(r.id)}" aria-label="מחיקה">${IC.trash}</button></div>`).join("")
        : `<p>עוד אין תזכורות. למטה קובעים מתי להזכיר, וכל מי שברשימה ויפעיל התראות יקבל הודעה.</p>`;
      $$("[data-r]", sb).forEach(b => b.onclick = () => { DB.delRem(S.lid, b.dataset.r); setTimeout(syncRemNext, 300); });
    };
    const perm = "Notification" in window ? Notification.permission : "unsupported";
    sb.innerHTML = `<div class="box"><h3>${IC.bell}התראות בטלפון הזה</h3><div class="tog"><div class="tx"><p id="ps">${LS.get("push", 0) && perm === "granted" ? "פועלות. תזכורות יגיעו גם כשהאפליקציה סגורה." : perm === "denied" ? "ההתראות חסומות בהגדרות הטלפון. צריך לאפשר אותן לאפליקציה." : "כדי לקבל תזכורות, מפעילים כאן."}</p></div><button class="sw ${LS.get("push", 0) && perm === "granted" ? "on" : ""}" role="switch" id="pp" aria-label="התראות"></button></div></div>
      <div class="box"><h3>${IC.clock}התזכורות של הרשימה</h3><div id="rl"></div></div>
      <div class="box"><h3>${IC.plus}תזכורת חדשה</h3><div style="display:flex;flex-direction:column;gap:10px">
        <input class="inp" id="rt" value="לעשות קניות" maxlength="60" aria-label="נוסח התזכורת">
        <input class="inp" id="rw" type="datetime-local" value="${local(def)}" aria-label="מתי">
        <div class="seg" id="rr"><button data-r="">פעם אחת</button><button data-r="d">כל יום</button><button data-r="w" class="on">כל שבוע</button></div>
        <button class="btn wide" id="ra">${IC.bell}הוספת תזכורת</button></div></div>
      <div class="box"><h3>${IC.spark}הצעות חכמות</h3><div class="tog"><div class="tx"><p>מה שקונים באופן קבוע ועבר זמנו, יופיע למעלה ברשימה בתור "אולי חסר".</p></div><button class="sw ${LS.get("smart", 1) ? "on" : ""}" role="switch" id="sm2" aria-label="הצעות חכמות"></button></div></div>`;
    draw();
    S.remDraw = draw;
    $$("#rr button", sb).forEach(b => b.onclick = () => { rep = b.dataset.r; $$("#rr button", sb).forEach(x => x.classList.toggle("on", x === b)); });
    $("#ra", sb).onclick = () => {
      let t = new Date($("#rw", sb).value).getTime(); if (!t) { toast("צריך לבחור זמן"); return; }
      const step = rep === "d" ? DAY : rep === "w" ? 7 * DAY : 0;
      if (t < Date.now()) { if (!step) { toast("הזמן שנבחר כבר עבר"); return; } while (t < Date.now()) t += step; }
      DB.addRem(S.lid, { text: norm($("#rt", sb).value) || "לעשות קניות", next: t, rep, by: S.user.uid, at: Date.now() });
      setTimeout(syncRemNext, 400);
      toast("התזכורת נקבעה ל" + whenTxt(t));
      if (!LS.get("push", 0)) setTimeout(() => toast("כדי לקבל אותה בטלפון הזה, מפעילים התראות", "הפעלה", enablePush), 3000);
    };
    $("#pp", sb).onclick = async e => { const b = e.currentTarget; if (b.classList.contains("on")) { LS.del("push"); b.classList.remove("on"); $("#ps", sb).textContent = "כבויות בטלפון הזה."; return; } if (await enablePush()) { b.classList.add("on"); $("#ps", sb).textContent = "פועלות. תזכורות יגיעו גם כשהאפליקציה סגורה."; } };
    $("#sm2", sb).onclick = e => { const b = e.currentTarget, v = !b.classList.contains("on"); b.classList.toggle("on", v); LS.set("smart", v ? 1 : 0); drawSugs(); };
  }, { onClose: () => { S.remDraw = null; } });
  return sh;
}
function syncRemNext() {
  if (!S.lid) return;
  const n = S.rems.map(r => r.next).filter(Boolean);
  DB.updList(S.lid, { remNext: n.length ? Math.min(...n) : null });
}
function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); }); }
async function sha(t) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 40); }
async function enablePush() {
  try {
    if (DEMO) { LS.set("push", 1); toast("בתצוגה לדוגמה ההתראות לא נשלחות"); return true; }
    if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) { toast("הטלפון הזה לא תומך בהתראות"); return false; }
    const p = await Notification.requestPermission();
    if (p !== "granted") { toast("ההתראות לא אושרו. אפשר לאשר בהגדרות הטלפון"); return false; }
    if (!firebase.messaging) await loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");
    const reg = await navigator.serviceWorker.ready;
    const tok = await firebase.messaging().getToken({ vapidKey: FCM_VAPID_KEY, serviceWorkerRegistration: reg });
    if (!tok) throw new Error("no token");
    await DB.savePush(await sha(tok), { uid: S.user.uid, token: tok, at: Date.now(), dev: /iPhone|iPad/.test(navigator.userAgent) ? "ios" : "android" });
    LS.set("push", 1); toast("ההתראות הופעלו");
    return true;
  } catch (e) { console.warn("push", e); toast("לא הצלחתי להפעיל התראות"); return false; }
}

/* ---------- Google Keep: send a list, receive a note ---------- */
function keepText() {
  const order = orderOf(S.list), todo = S.items.filter(i => !i.done);
  return order.flatMap(d => todo.filter(i => i.dept === d).sort((a, b) => (a.at || 0) - (b.at || 0)))
    .map(i => i.name + (i.qty && i.qty !== 1 ? " ×" + i.qty : "") + (i.note ? " (" + i.note + ")" : "")).join("\n");
}
async function sendToKeep() {
  if (!S.list) return;
  const text = keepText();
  if (!text) { toast("אין מה לשלוח: כל הרשימה נקנתה"); return; }
  try {
    if (navigator.share) { await navigator.share({ title: S.list.title, text }); toast('ב-Keep: תפריט ⋮ ואז "הצגת תיבות סימון" הופך כל שורה לסימון'); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(S.list.title + "\n" + text); toast("הרשימה הועתקה. אפשר להדביק בפתק חדש ב-Keep"); } catch (_) { toast("השליחה לא הצליחה"); }
}
function parseShared(title, text) {
  const out = [], seen = new Set();
  String(text || "").split(/\r?\n/).forEach((l, k) => {
    const done = /^\s*(☑|✔|✓|☒|\[x\])/i.test(l);
    l = l.replace(/^\s*(☐|☑|✔|✓|☒|□|■|▪|•|·|\*|-|–|—|\[[ x]?\]|\d+[.)])\s*/i, "").replace(/\s+/g, " ").trim();
    if (!l || l.length > 80 || /^https?:\/\//i.test(l)) return;
    if (k === 0 && title && key(l) === key(title)) return;
    const { name, qty } = parseIn(l); const kk = key(name);
    if (!name || seen.has(kk)) return; seen.add(kk);
    out.push({ name, qty, on: !done, dept: deptOf(name) });
  });
  return out;
}
function importSheet() {
  const sh = LS.get("share", null); if (!sh || !S.user) return;
  const its = parseShared(sh.title, sh.text);
  S.shareOpen = true;
  if (!its.length) { LS.del("share"); S.shareOpen = false; toast("לא מצאתי פריטים בפתק ששלחת"); return; }
  const lists = S.lists.slice().sort((a, b) => (b.upd || 0) - (a.upd || 0));
  let target = lists.some(l => l.id === LS.get("last", "")) ? LS.get("last", "") : (lists[0] ? lists[0].id : "new");
  sheet("הוספה מ-Keep", sb => {
    const draw = () => {
      const n = its.filter(i => i.on).length;
      sb.innerHTML = `<div class="fld"><label>לאיזו רשימה?</label><div class="row" style="flex-wrap:wrap;gap:8px">${lists.map(l => `<button class="chip ${l.id === target ? "on" : ""}" data-t="${esc(l.id)}" style="flex:none">${esc(l.title)}</button>`).join("")}<button class="chip ${target === "new" ? "on" : ""}" data-t="new" style="flex:none">${IC.plus}רשימה חדשה${sh.title ? ": " + esc(sh.title) : ""}</button></div></div>
        <div class="box" style="padding:6px 8px"><div class="items">${its.map((i, k) => { const d = DEPT[i.dept] || DEPT.other; return `<div class="it ${i.on ? "done" : ""}" data-k="${k}" style="--dc:${d.c};box-shadow:none"><button class="ck" aria-label="לבחירה">${IC.check}</button><div class="tx"><span class="nm" style="text-decoration:none">${esc(i.name)}</span><span class="nt">${esc(d.name)}</span></div>${i.qty !== 1 ? `<span class="q">×${i.qty}</span>` : ""}</div>`; }).join("")}</div></div>
        <button class="btn wide" id="imp" ${n ? "" : "disabled style='opacity:.5'"}>${IC.plus}הוספת ${n} פריטים</button>`;
      $$("[data-t]", sb).forEach(b => b.onclick = () => { target = b.dataset.t; draw(); });
      $$(".it", sb).forEach(r => r.onclick = () => { const i = its[+r.dataset.k]; i.on = !i.on; draw(); });
      $$(".it .nm", sb).forEach(n => n.style.setProperty("--x", "0"));
      $("#imp", sb).onclick = () => {
        const pick = its.filter(i => i.on); if (!pick.length) return;
        let lid = target;
        if (lid === "new") lid = DB.createList({ title: norm(sh.title) || "קניות", owner: S.user.uid, members: [S.user.uid], memberInfo: { [S.user.uid]: meInfo() }, order: LS.get("order", defOrder()), learn: {}, tok: rnd(20), created: Date.now(), upd: Date.now(), remNext: null });
        const L = S.lists.find(l => l.id === lid) || {};
        const now = Date.now();
        pick.forEach((i, k) => { const c = findCat(i.name); const nm = c && key(c.name) === key(i.name) ? c.name : i.name;
          DB.addItem(lid, { name: nm, ck: c ? c.name : "", dept: deptOf(nm, L.learn), qty: i.qty || 1, note: "", done: false, arch: false, by: S.user.uid, byName: first(S.user.name), at: now + k, doneBy: "", doneAt: 0 }); });
        LS.del("share"); closeSheet(true); S.shareOpen = false;
        toast("נוספו " + pick.length + " פריטים מ-Keep");
        go("l/" + lid);
      };
    };
    draw();
  }, { onClose: () => { LS.del("share"); S.shareOpen = false; } });
}

/* ---------- routing ---------- */
function go(r) { if (location.hash !== "#/" + r) location.hash = "#/" + r; else route(); }
function route() {
  if (!isStandalone()) { renderGate(); return; }
  if (!S.user) { renderLogin(); return; }
  closeSheet(true);
  const h = location.hash.replace(/^#\/?/, "");
  const m = /^l\/([\w-]+)/.exec(h);
  if (m) { if (S.lid !== m[1]) renderList(m[1]); }
  else renderHome();
}
addEventListener("hashchange", () => { const m = /[#&]j=([a-z0-9]{8,40})/i.exec(location.hash); if (m) { LS.set("join", m[1]); history.replaceState(null, "", location.pathname + location.search + "#/"); if (S.user) doJoin(m[1]); return; } route(); });

/* ---------- start ---------- */
document.addEventListener("visibilitychange", () => document.documentElement.classList.toggle("hid", document.hidden));
function start() {
  if (!isStandalone()) { renderGate(); return; }
  DB.init();
  app.innerHTML = `<div class="scr gate"><div class="spin"></div></div>`;
  DB.onUser(u => {
    const was = S.user && S.user.uid;
    S.user = u;
    if (S.unsubLists) { S.unsubLists(); S.unsubLists = null; }
    if (!u) { stopList(); S.lists = []; S.listsReady = false; route(); return; }
    S.unsubLists = DB.lists(u.uid, ls => { S.lists = ls; S.listsReady = true; drawCards(false); if (LS.get("share", null) && !S.shareOpen) { S.shareOpen = true; setTimeout(importSheet, 450); } });
    if (was !== u.uid) route();
    const j = LS.get("join", null); if (j) doJoin(j);
  });
}
if ("serviceWorker" in navigator && !DEMO) {
  navigator.serviceWorker.register("sw.js").catch(e => console.warn("sw", e));
  navigator.serviceWorker.addEventListener("message", e => { const d = e.data || {}; if (d.type === "nav" && d.hash) location.hash = "#/" + d.hash; if (d.type === "new-version") toast("יש גרסה חדשה", "רענון", () => location.reload()); });
}
start();
