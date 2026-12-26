/* חתונה: השוואת ספקים זה מול זה. עמודה לכל ספק, שורה לכל נושא.
   המחיר הסופי מצויר כפס, כך שרואים בעין מי יקר ממי ובכמה. בכל שורה מסומן הכי טוב,
   ואפשר להשאיר רק את מה ששונה ביניהם. נטען לפני app.js. */
"use strict";
function compareVendors(list, title) {
  const V = list.filter(v => v.status !== "dropped").sort((a, b) => (a.status === "closed" ? -1 : 0) - (b.status === "closed" ? -1 : 0) || (finalPrice(a) ?? 1e12) - (finalPrice(b) ?? 1e12)).slice(0, 8);
  if (V.length < 2) return toast("צריך לפחות שני ספקים כדי להשוות");
  sheet(title ? "השוואה: " + title : "השוואת ספקים", sb => {
    sb.classList.add("cmpsheet");
    let onlyDiff = !!S.cmpDiff;
    const paint = () => {
      const fp = V.map(finalPrice), priced = fp.filter(x => x != null), hi = priced.length ? Math.max(...priced) : null;
      // the cheapest that can still come: a booked vendor is out of the game
      const inGame = fp.filter((x, k) => x != null && V[k].avail !== "booked"), lo = inGame.length ? Math.min(...inGame) : priced.length ? Math.min(...priced) : null;
      const perH = V.map((v, k) => fp[k] != null && num(v.hours) ? fp[k] / num(v.hours) : null), ph = perH.filter(x => x != null), loH = ph.length > 1 ? Math.min(...ph) : null;
      const yesno = b => b === true ? `<span class="cy">${IC.check}כן</span>` : b === false ? `<span class="cn">לא</span>` : "";
      const rows = [
        ["מחיר סופי", v => { const k = V.indexOf(v), p = fp[k]; if (p == null) return ""; const w = hi ? Math.max(8, Math.round(p / hi * 100)) : 0;
          return `<b class="num cmpbig">${money(p)}</b><span class="cbar"><i style="width:${w}%"></i></span>${v.avail === "booked" ? `<small class="cdiff">תפוסים</small>` : lo != null && p > lo ? `<small class="num cdiff">יותר ב-${money(p - lo)}</small>` : priced.length > 1 ? `<small class="cbest">הכי זול</small>` : ""}`; }, v => { const p = finalPrice(v); return p != null && p === lo && v.avail !== "booked" && priced.length > 1; }],
        ["מחיר ההצעה", v => num(v.price) != null && num(v.distFee) ? `<span class="num">${money(v.price)}</span>` : ""],
        ["תוספת מרחק", v => num(v.distFee) ? `<span class="num">${money(v.distFee)}</span>` : ""],
        ["מע\"מ", v => typeof v.vat === "boolean" ? (v.vat ? "כלול" : `<span class="cn">לא כלול</span>`) : ""],
        ["פנויים בתאריך", v => v.avail && v.avail !== "unknown" ? `<span class="tag av-${esc(v.avail)}">${esc(AV[v.avail])}</span>${v.availNote ? `<small>${esc(v.availNote)}</small>` : ""}` : "", v => v.avail === "available"],
        ["תוקף ההצעה", v => validTag(v)],
        ["איפה זה עומד", v => `<span class="tag vs-${esc(v.status || "quote")}">${esc(VS[v.status] || VS.quote)}</span>`],
        ["הרכב", v => esc(v.lineup || "")],
        ["שעות", v => num(v.hours) != null ? `<span class="num">${num(v.hours)}</span>` : "", v => num(v.hours) != null && num(v.hours) === Math.max(...V.map(x => num(x.hours) ?? -1)) && V.filter(x => num(x.hours) != null).length > 1],
        ["מחיר לשעה", v => { const x = perH[V.indexOf(v)]; return x != null ? `<span class="num">${money(Math.round(x))}</span>` : ""; }, v => { const x = perH[V.indexOf(v)]; return x != null && x === loH; }],
        ["הגברה משלהם", v => yesno(v.sound), v => v.sound === true && V.some(x => x.sound === false)],
        ["מה כלול", v => esc(v.incl || "")],
        ["הערות", v => v.note ? linkify(v.note) : ""],
        ["איש קשר", v => esc(v.contact || "")],
        ["טלפון", v => [v.phone, v.phone2].filter(Boolean).map((ph, k) => `<span class="cph"><a class="num" href="tel:${esc(String(ph).replace(/[^\d+]/g, ""))}">${esc(ph)}</a>${waNum(ph) ? `<a class="ibtn sm" href="https://wa.me/${waNum(ph)}" target="_blank" rel="noopener" aria-label="וואטסאפ ל${esc(v.name)}">${IC.chat}</a>` : ""}${k === 0 && v.phone2 ? `<small>ראשי</small>` : ""}</span>`).join("")],
        ["קישורים", v => (v.links || []).filter(l => safeUrl(l.url)).map(l => `<a class="clink" href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${IC.link}${esc(l.label || "קישור")}</a>`).join("")],
      ];
      const plain = h => String(h || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
      // a row with nothing in it for any vendor is not shown at all
      const cells = rows.map(([label, f, best]) => [label, V.map(v => f(v)), best ? V.map(best) : V.map(() => false)]).filter(([, c]) => c.some(x => plain(x)));
      const shown = onlyDiff ? cells.filter(([label, c]) => label === "מחיר סופי" || new Set(c.map(plain)).size > 1) : cells;
      const same = cells.length - shown.length;
      sb.innerHTML = `<div class="cmptools"><button class="chip${onlyDiff ? " on" : ""}" id="cmp_d" aria-pressed="${onlyDiff}">רק מה ששונה</button><span class="hint num">${V.length} ספקים${same ? `, ${same} שורות זהות הוסתרו` : ""}</span></div>
        <div class="cmpwrap" role="region" aria-label="טבלת השוואה" tabindex="0"><table class="cmpt" style="--n:${V.length}"><thead><tr><th scope="col"><span class="sr">נושא</span></th>${V.map(v => `<th scope="col" class="${v.avail === "booked" ? "out" : ""}"><button class="cname" data-cv="${esc(v.id)}">${esc(v.name || "בלי שם")}</button>${v.status === "closed" ? `<small class="cbest">בחרנו</small>` : ""}</th>`).join("")}</tr></thead>
        <tbody>${shown.map(([label, c, b]) => `<tr><th scope="row">${esc(label)}</th>${c.map((x, k) => `<td class="${b[k] ? "best" : ""}${label === "מחיר סופי" && b[k] ? " lowest" : ""}${label === "פנויים בתאריך" ? " avl avl-" + (V[k].avail || "unknown") : ""}">${x || `<span class="cna">—</span>`}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
        <p class="hint" style="margin:0">ירוק: הכי זול ופנויים בתאריך. אדום: תפוסים. זהב: הכי טוב בשורה. לחיצה על שם הספק פותחת אותו.</p>
        <button class="btn sec wide" id="cmp_wa">${IC.chat}שליחת ההשוואה בוואטסאפ</button>`;
      $("#cmp_d", sb).onclick = () => { onlyDiff = S.cmpDiff = !onlyDiff; paint(); };
      $$(".cname", sb).forEach(b => b.onclick = () => { const v = V.find(x => x.id === b.dataset.cv); if (v) editVendor(v); });
      $("#cmp_wa", sb).onclick = () => openWa(`השוואה${title ? ": " + title : ""}\n` + V.map((v, k) => `\n*${v.name}*\n` + shown.filter(([label]) => label !== "קישורים" && label !== "טלפון").map(([label, c]) => plain(c[k]) ? `${label}: ${plain(c[k]).replace(/\s+/g, " ")}` : "").filter(Boolean).join("\n")).join("\n"));
    };
    paint();
  });
}
