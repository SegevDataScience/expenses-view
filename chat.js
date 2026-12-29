/* Question engine for the site. Runs in the browser, nothing is sent anywhere.
   ask(DATA, question) -> {text: [lines], rows: [[label, value, note?]]} */
(function (root) {
  const MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
  const nis = x => (x < 0 ? "-" : "") + Math.abs(Math.round(x)).toLocaleString("en-US") + " ₪";
  const nis2 = x => (Math.abs(x) < 100 && x % 1 ? x.toFixed(2) + " ₪" : nis(x));
  const day = d => d.slice(8) + "." + d.slice(5, 7) + "." + d.slice(2, 4);
  const mName = m => MONTHS[+m.slice(5) - 1] + " " + m.slice(0, 4);
  const sum = a => a.reduce((x, y) => x + y, 0);
  const norm = s => " " + String(s).toLowerCase().replace(/["'״׳`.,?!:;()\-–]/g, " ").replace(/\s+/g, " ").trim() + " ";
  // Hebrew glues one- or two-letter prefixes to words ("בסופר", "ובמסעדות")
  const has = (q, w) => new RegExp("(^| )(ו|ש|כש)?(ב|ל|מ|ה|כ|של)?ה?" + norm(w).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "( |$)").test(q);
  const any = (q, ws) => ws.some(w => has(q, w));

  const SEG = {
    "סופרמרקט": ["סופר", "סופרים", "סופרמרקט", "סופרמרקטים", "מכולת", "קניות אוכל", "מצרכים"],
    "קצביות ודגים": ["בשר", "קצב", "קצבים", "קצביה", "קצבייה", "קצביות", "אטליז", "דגים"],
    "מסעדות ובתי קפה": ["מסעדה", "מסעדות", "קפה", "בתי קפה", "אוכל בחוץ", "לאכול בחוץ", "בילויים"],
    "נסיעות לחו״ל": ["חול", "חו ל", "נסיעות", "נסיעה", "טיסה", "טיסות", "טיול", "טיולים", "חופשה", "מלון", "מלונות"],
    "ירקות, מאפים ומעדנים": ["ירקות", "פירות", "מאפים", "מאפיה", "מאפייה", "לחם"],
    "בית וכלי בית": ["לבית", "כלי בית", "ריהוט"],
    "קניות ואופנה": ["בגדים", "אופנה", "משקפיים"],
    "פארם וטואלטיקה": ["פארם", "טואלטיקה", "תרופות"],
    "ספורט ובריאות": ["ספורט", "כושר"],
    "העברות ומתנות": ["ביט", "bit", "מתנה", "מתנות", "העברה", "העברות"],
    "רכב וחניה": ["רכב", "חניה", "חנייה", "אוטו"],
    "לא מזוהה": ["לא מזוהה", "לא מזוהים", "לא זוהו"],
  };
  const BILL = {
    elec: ["חשמל"], water: ["מים"], net: ["אינטרנט", "בזק"], rent: ["שכירות", "שכר דירה", "שכד", "דירה"],
  };
  const BNAME = { elec: "חשמל", water: "מים", net: "אינטרנט", rent: "שכר דירה" };

  function period(D, q) {
    const ms = D.months.map(m => m.m), last = ms[ms.length - 1];
    const yr = (q.match(/20\d\d/) || [])[0];
    const i = MONTHS.findIndex(n => has(q, n));
    if (i >= 0) {
      const mm = String(i + 1).padStart(2, "0");
      const hit = ms.filter(m => m.slice(5) === mm && (!yr || m.slice(0, 4) === yr)).pop();
      return hit ? { ms: [hit], label: "ב" + mName(hit) } : { ms: [], label: "ב" + MONTHS[i] + (yr ? " " + yr : "") };
    }
    const num = q.match(/ (?:ב)?(\d{1,2})[/ ](20\d\d) /);
    if (num) { const k = num[2] + "-" + num[1].padStart(2, "0"); return { ms: ms.filter(m => m === k), label: "ב-" + num[1] + "/" + num[2] }; }
    if (/חודש (שעבר|קודם)/.test(q)) return { ms: [ms[ms.length - 2]], label: "ב" + mName(ms[ms.length - 2]) };
    if (/(החודש|חודש (הזה|אחרון|נוכחי))/.test(q) && !/(כל|איזה|באיזה|מה) (ה)?חודש/.test(q)) return { ms: [last], label: "ב" + mName(last) };
    const y = yr || (/(^| )ה?שנה (שעברה|קודמת)/.test(q) ? String(last.slice(0, 4) - 1) : /( השנה )(?!ה)/.test(q) ? last.slice(0, 4) : null);
    if (y) return { ms: ms.filter(m => m.startsWith(y)), label: "ב-" + y };
    return { ms, label: "", all: true };
  }

  const STOP = new Set(["של", "חנות", "בר", "קפה", "סופר", "מתנה", "העברה", "יין", "כל", "מסעדת", "מסעדה", "בשר", "אונליין", "הכי", "city", "shop", "בית", "פירות", "וירקות", "פיצה", "ספורט", "זול", "חניון", "hotels", "airport", "wokbar"]);
  function merchant(D, q) {
    const names = [...new Set(D.tx.map(t => t.n))];
    const full = names.filter(n => has(q, n.replace(/\(.*?\)/g, ""))).sort((a, b) => b.length - a.length);
    if (full.length) return [full[0]];
    let best = [], score = 0;
    for (const n of names) {
      const words = norm(n.replace(/\(.*?\)/g, "")).trim().split(" ").filter(w => w.length > 2 && !STOP.has(w));
      const s = words.filter(w => has(q, w)).length;
      if (s > score) { best = [n]; score = s; } else if (s && s === score) best.push(n);
    }
    return best;
  }

  const group = (tx, k) => { const g = {}; tx.forEach(t => { (g[t[k]] = g[t[k]] || []).push(t); }); return Object.entries(g).map(([n, t]) => ({ n, t, a: sum(t.map(x => x.a)), c: t.filter(x => x.a > 0).length })).sort((a, b) => b.a - a.a); };
  const times = n => (n === 1 ? "פעם אחת" : n === 2 ? "פעמיים" : n + " פעמים");
  const recRows = r => r.map(x => [x.title, x.save ? "כ-" + nis(x.save) + " בשנה" : "", x.text]);
  const total = m => m.rent + m.elec + m.water + m.net + m.card;

  function supers(D, tx) {
    const g = group(tx.filter(t => t.s === "סופרמרקט"), "n");
    return g.map(x => [x.n, nis(x.a), times(x.c) + " · " + nis(x.a / Math.max(x.c, 1)) + " לקנייה"]);
  }

  function ask(D, question) {
    const q = norm(question), P = period(D, q), inP = new Set(P.ms);
    const live = D.tx.filter(t => !t.v), tx = live.filter(t => inP.has(t.d.slice(0, 7)));
    const months = D.months.filter(m => inP.has(m.m)), full = D.months.filter(m => m.status === "full");
    const when = P.label ? " " + P.label : "";
    if (!P.ms.length) return { text: ["אין נתונים " + P.label + ". הנתונים הם מ-" + day(D.range[0]) + " עד " + day(D.range[1]) + "."] };

    const seg = Object.keys(SEG).find(s => has(q, s) || any(q, SEG[s]));
    const bill = Object.keys(BILL).find(b => any(q, BILL[b]));
    const mer = merchant(D, q);
    const isMax = any(q, ["הכי יקר", "הכי יקרה", "יקר", "יקרה", "יקרים", "הכי גדול", "הכי גדולה", "גדולה", "גדולות", "הכי הרבה", "מקסימום", "מקסימלי", "הכי גבוה", "הגבוה", "שיא"]);
    const isMin = any(q, ["הכי זול", "הכי זולה", "זול", "זולה", "זולים", "הכי קטן", "הכי קטנה", "קטנה", "הכי מעט", "מינימום", "הכי נמוך", "הנמוך"]);
    const isRec = any([...new Set(D.tx.map(t => t.n))].reduce((s, n) => s.replace(norm(n).trim(), ""), q), ["המלצה", "המלצות", "תמליץ", "ממליץ", "תמליצי", "ממליצה", "לחסוך", "חיסכון", "חסכון", "להוזיל", "לצמצם", "טיפ", "טיפים", "להוריד", "כדאי", "לשפר", "תציע"]);

    // ---- recommendations
    if (isRec) {
      const topic = (bill && bill !== "rent") || any(q, ["חשבונות", "חשבון"]) ? "bills" : seg === "סופרמרקט" || seg === "קצביות ודגים" || any(q, ["אוכל"]) ? "super" : seg === "מסעדות ובתי קפה" ? "food" : null;
      let r = D.recs.filter(x => !topic || x.topic === topic);
      if (!r.length) r = D.recs;
      const out = { text: ["אפשר לחסוך כ-" + nis(sum(r.map(x => x.save))) + " בשנה" + (topic === "super" ? " בקניות אוכל" : topic === "bills" ? " בחשבונות" : topic === "food" ? " בארוחות בחוץ" : "") + ". זו הערכה, וההנחות כתובות בכל סעיף."], rows: recRows(r) };
      if (topic === "super") { const s = supers(D, live)[0]; out.text.push("הסופר שבו הוצאת הכי הרבה: " + s[0] + ", " + s[1] + " (" + s[2] + ")."); }
      return out;
    }
    // ---- gaps
    if (any(q, ["פער", "פערים", "חריג", "חריגה", "חריגים", "חריגות", "אנומליה", "אנומליות", "לא הגיוני", "בעיה", "בעיות", "כפילות", "כפילויות", "כפולות", "שגיאות", "מוזר"]) && !isMax)
      return { text: ["מצאתי " + D.gaps.filter(g => g.level !== "info").length + " דברים שכדאי לבדוק, ועוד " + D.gaps.filter(g => g.level === "info").length + " הערות."], rows: D.gaps.map(g => [g.title, "", g.text]) };
    // ---- which month
    if (/(איזה|באיזה|מה) (ה)?חודש/.test(q) || (any(q, ["חודש"]) && (isMax || isMin) && P.all)) {
      const val = m => bill ? m[bill] : seg ? sum(live.filter(t => t.s === seg && t.d.startsWith(m.m)).map(t => t.a)) : total(m);
      const s = full.map(m => [m.m, val(m)]).sort((a, b) => isMin ? a[1] - b[1] : b[1] - a[1]);
      return { text: ["החודש ה" + (isMin ? "זול" : "יקר") + " ביותר" + (bill ? " ב" + BNAME[bill] : seg ? " ב" + seg : "") + ": " + mName(s[0][0]) + ", " + nis(s[0][1]) + "."], rows: s.slice(0, 5).map(x => [mName(x[0]), nis(x[1])]) };
    }
    // ---- household bills
    if (bill) {
      const ms = P.all ? full : months, v = ms.map(m => m[bill]);
      if (ms.length === 1) return { text: [BNAME[bill] + when + ": " + nis(v[0]) + (ms[0].est.length && bill !== "rent" && bill !== "water" ? " (הערכה, עוד אין חשבון)." : ".")] };
      const t = [BNAME[bill] + when + ": בממוצע " + nis(sum(v) / v.length) + " בחודש, " + nis(sum(v)) + " ב-" + v.length + " חודשים" + (P.all ? " מלאים." : ".")];
      if (bill !== "rent") t.push("התשלום מתבצע פעם בכמה חודשים, ולכן הוא מחולק כאן לפי התקופה שהוא מכסה.");
      return { text: t, rows: bill === "rent" ? [] : ms.slice(-6).map(m => [mName(m.m), m[bill] ? nis(m[bill]) : "אין נתון"]) };
    }
    // ---- supermarkets compared
    if (seg === "סופרמרקט" && !mer.length && (any(q, ["איפה", "איזה", "השווה", "השוואה", "להשוות", "סופרים", "סופרמרקטים"]) || isMin || isMax)) {
      const rows = supers(D, tx), g = group(tx.filter(t => t.s === seg), "n").filter(x => x.c >= 3);
      if (!g.length) return { text: ["אין מספיק קניות סופר" + when + " כדי להשוות."], rows };
      const avg = g.map(x => [x.n, x.a / x.c]).sort((a, b) => b[1] - a[1]), lo = avg[avg.length - 1];
      return { text: ["סל ממוצע" + when + ": הגבוה ביותר ב" + avg[0][0] + " (" + nis(avg[0][1]) + ")" + (avg.length > 1 ? ", הנמוך ביותר ב" + lo[0] + " (" + nis(lo[1]) + ")" : "") + ".", "אלה סכומי קנייה ולא מחירי מוצרים, ולכן סל קטן לא בהכרח אומר חנות זולה."], rows };
    }
    // ---- scope of a purchases question
    let scope = tx, name = "";
    if (mer.length) { scope = tx.filter(t => mer.includes(t.n)); name = mer.length === 1 ? mer[0] : mer.slice(0, 3).join(" / "); }
    else if (seg) { scope = tx.filter(t => t.s === seg); name = seg; }
    if ((mer.length || seg) && !scope.length) return { text: ["אין רכישות של " + name + when + "."] };
    if (isMax || isMin) {
      const biz = !mer.length && any(q, ["איפה", "עסק", "עסקים", "בית עסק", "בתי עסק", "חנות", "חנויות", "הכי הרבה"]);
      if (biz) {
        const g = group(scope, "n"); if (isMin && !isMax) g.reverse();
        return { text: ["ה" + (isMin && !isMax ? "נמוך" : "גבוה") + " ביותר" + (name ? " ב" + name : "") + when + ": " + g[0].n + ", " + nis2(g[0].a) + " (" + times(g[0].c) + ")."], rows: g.slice(0, 5).map(x => [x.n, nis2(x.a), times(x.c)]) };
      }
      const s = scope.filter(t => t.a > 0).sort((a, b) => a.a - b.a);
      if (!s.length) return { text: ["אין רכישות" + when + "."] };
      const line = t => [t.n, nis2(t.a), day(t.d) + " · " + t.s], pre = "הרכישה ה", suf = " ביותר" + (name ? " ב" + name : "") + when + ": ";
      const out = { text: [], rows: [] };
      if (isMax) { const t = s[s.length - 1]; out.text.push(pre + "יקרה" + suf + t.n + ", " + nis2(t.a) + " ב-" + day(t.d) + "."); out.rows.push(...s.slice(isMin ? -3 : -5).reverse().map(line)); }
      if (isMin) { const t = s[0]; out.text.push(pre + "זולה" + suf + t.n + ", " + nis2(t.a) + " ב-" + day(t.d) + "."); out.rows.push(...s.slice(0, isMax ? 3 : 5).map(line)); }
      if (P.all && !name && isMax) out.text.push("ההוצאה הקבועה הגדולה ביותר היא שכר הדירה: " + nis(D.rent) + " בחודש.");
      return out;
    }
    if (mer.length || seg) {
      const a = sum(scope.map(t => t.a)), c = scope.filter(t => t.a > 0).length, last = scope[scope.length - 1];
      const t = [name + when + ": " + nis2(a) + ", " + times(c) + (c > 1 ? ", בממוצע " + nis(a / c) + " לקנייה." : ".")];
      if (P.all && c > 2) t.push("בחודש ממוצע: " + nis(sum(scope.filter(x => full.some(m => x.d.startsWith(m.m))).map(x => x.a)) / full.length) + ".");
      if (any(q, ["מתי", "אחרונה", "אחרון", "לאחרונה"])) t.unshift("הפעם האחרונה: " + day(last.d) + ", " + nis2(last.a) + " ב" + last.n + ".");
      return { text: t, rows: mer.length ? scope.slice(-5).reverse().map(x => [day(x.d), nis2(x.a), x.n]) : group(scope, "n").slice(0, 6).map(x => [x.n, nis2(x.a), times(x.c)]) };
    }
    // ---- segments, trend, totals
    if (any(q, ["קטגוריה", "קטגוריות", "סגמנט", "סגמנטים", "תחום", "תחומים", "חלוקה", "התפלגות", "על מה", "לאן"]))
      return { text: ["באשראי" + when + " הוצאת הכי הרבה על " + group(tx, "s")[0].n + "."], rows: group(tx, "s").map(x => [x.n, nis(x.a), times(x.c)]) };
    if (any(q, ["מגמה", "מגמות", "עלה", "עולה", "ירד", "יורד", "השתנה", "לעומת", "השוואה"]) && full.length > 5) {
      const a = full.slice(-3), b = full.slice(-6, -3), av = x => sum(x.map(total)) / x.length, d = av(a) / av(b) - 1;
      const inS = (x, s) => sum(live.filter(t => t.s === s && x.some(m => t.d.startsWith(m.m))).map(t => t.a)) / x.length;
      return { text: ["ב-3 החודשים המלאים האחרונים הוצאת בממוצע " + nis(av(a)) + " בחודש, " + (d < 0 ? "ירידה" : "עלייה") + " של " + Math.abs(d * 100).toFixed(0) + "% לעומת 3 החודשים שלפניהם (" + nis(av(b)) + ")."],
        rows: Object.keys(SEG).map(s => [s, inS(a, s), inS(b, s)]).filter(x => Math.abs(x[1] - x[2]) > 50).sort((x, y) => Math.abs(y[1] - y[2]) - Math.abs(x[1] - x[2])).slice(0, 5).map(x => [x[0], (x[1] > x[2] ? "+" : "") + nis(x[1] - x[2]), "בחודש, מ-" + nis(x[2]) + " ל-" + nis(x[1])]) };
    }
    if (any(q, ["כמה", "סהכ", "סה כ", "סך", "ממוצע", "בממוצע", "הוצאתי", "הוצאות", "הוצאה", "סיכום", "תסכם", "סכם"]) || !P.all) {
      const ms = P.all ? full : months, n = ms.length, s = k => sum(ms.map(m => m[k])) / n;
      const out = { text: [n === 1 ? "ההוצאה" + when + ": " + nis(total(ms[0])) + (ms[0].status === "partial" ? " (חודש חלקי)." : ".") : "בממוצע" + when + ": " + nis(sum(ms.map(total)) / n) + " בחודש (" + n + " חודשים" + (P.all ? " מלאים" : "") + "), " + nis(sum(ms.map(total))) + " בסך הכול."],
        rows: [["שכר דירה", nis(s("rent"))], ["אשראי", nis(s("card"))], ["חשמל", nis(s("elec"))], ["אינטרנט", nis(s("net"))], ["מים", s("water") ? nis(s("water")) : "אין נתון"]] };
      if (!P.all) { const t = tx.filter(t => t.a > 0).sort((a, b) => b.a - a.a)[0]; if (t) out.text.push("הרכישה הגדולה: " + t.n + ", " + nis2(t.a) + "."); }
      return out;
    }
    return { text: ["לא הבנתי את השאלה. אפשר לשאול על בית עסק, קטגוריה, חודש, חשבונות או המלצות. למשל:"], ask: ["מה הכי יקר?", "כמה הוצאתי ביוני 2026?", "אילו המלצות יש לך בסופר?"] };
  }
  root.ask = ask;
  if (typeof module !== "undefined") module.exports = { ask };
})(typeof window !== "undefined" ? window : globalThis);
