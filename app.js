(() => {
  function start(D) {
  const $ = id => document.getElementById(id), sum = a => a.reduce((x, y) => x + y, 0), NS = "http://www.w3.org/2000/svg";
  const nis = x => (x < 0 ? "-" : "") + Math.abs(Math.round(x)).toLocaleString("en-US") + "\u00a0₪";
  const ag = x => (x < 0 ? "-" : "") + Math.abs(x).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "\u00a0₪";
  const day = d => d.slice(8) + "." + d.slice(5, 7) + "." + d.slice(0, 4), my = m => m.slice(5) + "/" + m.slice(2, 4);
  const MN = "ינואר פברואר מרץ אפריל מאי יוני יולי אוגוסט ספטמבר אוקטובר נובמבר דצמבר".split(" "), name = m => MN[+m.slice(5) - 1] + " " + m.slice(0, 4);
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k != null)); return e; };
  const sv = (t, a, txt) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (txt) e.textContent = txt; return e; };
  const P = { cart: "M3 4h2l2.4 11h10.2L20 7H6M9 19.5h.01M17 19.5h.01", meat: "M5 13a7 6 0 0 1 14-3c1 5-4 9-9 8a5 5 0 0 1-5-5zM10 12.5h.01", plane: "M21 4L3 11l6 3 3 6zM9 14l5-4", food: "M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 1-4 5-4 9h4",
    leaf: "M5 19C5 9 11 5 20 4c0 9-4 15-13 14M5 21c1-5 4-8 8-10", home: "M4 11l8-7 8 7M6 10v10h12V10", bag: "M5 8h14l1 12H4zM9 8a3 3 0 0 1 6 0", plus: "M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z", gym: "M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10",
    move: "M4 8h15l-4-4M20 16H5l4 4", car: "M4 16v-4l2-5h12l2 5v4zM7 16v2M17 16v2M7.5 12h.01M16.5 12h.01", bolt: "M13 3L5 14h6l-1 7 8-11h-6z", ask: "M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 18h.01", card: "M3 6h18v12H3zM3 10h18",
    chat: "M4 5h16v11H9l-5 4z", x: "M6 6l12 12M18 6L6 18", sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19" };
  const icon = k => { const s = sv("svg", { viewBox: "0 0 24 24", class: "i", "aria-hidden": "true" }); s.append(sv("path", { d: P[k] || P.ask })); return s; };
  const SI = { "סופרמרקט": "cart", "קצביות ודגים": "meat", "נסיעות לחו״ל": "plane", "מסעדות ובתי קפה": "food", "ירקות, מאפים ומעדנים": "leaf", "בית וכלי בית": "home", "קניות ואופנה": "bag", "פארם וטואלטיקה": "plus", "ספורט ובריאות": "gym", "העברות ומתנות": "move", "רכב וחניה": "car", "חשמל ואלקטרוניקה": "bolt" };
  const circle = k => el("span", "ic", icon(k));
  const bills = m => m.elec + m.water + m.net, total = m => m.rent + bills(m) + m.card;
  const full = D.months.filter(m => m.status === "full"), avg = f => sum(full.map(f)) / full.length;
  const S = [["שכר דירה", "--s1", m => m.rent, "home", "bills"], ["חשמל, מים ואינטרנט", "--s2", bills, "bolt", "bills"], ["אשראי", "--s3", m => m.card, "card", "tx"]];

  const range = day(D.range[0]) + " עד " + day(D.range[1]);
  document.title = "הוצאות " + range; $("range").textContent = range;
  $("foot").textContent = "עודכן ב-" + D.updated + ". הממוצע מחושב לפי " + full.length + " חודשים מלאים.";
  $("per").append(new Option("ממוצע חודשי", ""), ...D.months.slice().reverse().map(m => new Option(name(m.m) + (m.status === "partial" ? " (חלקי)" : ""), m.m)));
  const purchase = (t, sub) => el("div", "tx", circle(SI[t.s]), el("div", "", el("b", t.v ? "void" : "", t.n), el("small", "", sub)), el("span", "n" + (t.v ? " void" : t.a < 0 ? " in" : ""), t.a < 0 ? "זיכוי " + ag(-t.a) : ag(t.a)));
  const row = ([a, b, c], cls) => el("div", "row", el("span", "", a), el("span", "n " + (cls || ""), b || ""), c ? el("small", "", c) : null);

  // everything that depends on the chosen month
  function render() {
    const p = $("per").value, m = D.months.find(x => x.m === p), get = f => m ? f(m) : avg(f), d = m ? total(m) - avg(total) : 0;
    $("balLbl").textContent = m ? "סך ההוצאות ב" + name(p) : "הוצאה ממוצעת בחודש";
    $("bal").textContent = nis(get(total));
    $("delta").textContent = !m ? "" : m.status === "partial" ? "חודש חלקי" : nis(Math.abs(d)) + (d > 0 ? " מעל" : " מתחת ל") + (d > 0 ? " הממוצע" : "ממוצע");
    $("accts").replaceChildren(...S.map(([n, , f, ic, tab]) => { const b = el("button", "acct", circle(ic), el("div", "", el("span", "", n), el("b", "n", nis(get(f))))); b.onclick = () => { location.hash = tab; }; return b; }));
    const tx = D.tx.filter(t => t.d.startsWith(p)), g = {};
    tx.filter(t => !t.v).forEach(t => g[t.s] = (g[t.s] || 0) + t.a);
    const s = Object.entries(g).sort((a, b) => b[1] - a[1]);
    $("segSum").textContent = (m ? name(p) : "כל התקופה") + ": " + nis(sum(s.map(x => x[1])));
    $("segs").replaceChildren(...s.map(([n, a]) => { const i = el("i"), b = el("button", "seg", circle(SI[n]), el("span", "", n), el("span", "n", nis(a)), el("span", "track", i)); i.style.width = Math.max(0, a / s[0][1] * 100) + "%";
      b.onclick = () => { $("find").value = n; list(); location.hash = "tx"; }; return b; }));
    $("last").replaceChildren(...tx.slice(-8).reverse().map(t => purchase(t, day(t.d))));
    list(); chart();
  }
  function list() {
    const p = $("per").value, q = $("find").value.trim().toLowerCase(), t = D.tx.filter(t => t.d.startsWith(p) && (!q || (t.n + " " + t.s).toLowerCase().includes(q))).reverse(), out = []; let last;
    t.forEach(x => { if (x.d !== last) out.push(el("div", "day", day(last = x.d))); out.push(purchase(x, x.s + (x.g && x.s !== "לא מזוהה" ? " (משוער)" : "") + (x.v ? " · זוכה במלואו" : ""))); });
    $("found").textContent = t.length + " תנועות" + (p ? " ב" + name(p) : "") + ", " + nis(sum(t.filter(x => !x.v).map(x => x.a)));
    $("txs").replaceChildren(...out);
  }
  function chart() {
    const W = $("chart").clientWidth; if (!W) return;
    const H = 260, L = 50, B = 26, T = 8, st = 3000, top = Math.ceil(Math.max(...D.months.map(total)) / st) * st, y = v => T + (H - T - B) * (1 - v / top), slot = (W - L) / D.months.length, step = Math.ceil(42 / slot), bw = Math.min(24, slot * .6), sel = $("per").value;
    const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": "הוצאות לפי חודש" });
    for (let v = 0; v <= top; v += st) svg.append(sv("line", { x1: L, x2: W, y1: y(v), y2: y(v), stroke: "var(--line)" }), sv("text", { x: L - 8, y: y(v) + 4, "text-anchor": "end" }, v.toLocaleString("en-US")));
    D.months.forEach((m, i) => {
      const x = L + slot * i + (slot - bw) / 2; let base = 0;
      S.forEach(([, c, f], k) => { const v = f(m), y1 = y(base + v), y0 = y(base) - (k ? 2 : 0), h = Math.max(0, y0 - y1), r = k === 2 ? Math.min(4, h) : 0; base += v;
        svg.append(sv("path", { d: `M${x} ${y0}V${y0 - h + r}Q${x} ${y0 - h} ${x + r} ${y0 - h}H${x + bw - r}Q${x + bw} ${y0 - h} ${x + bw} ${y0 - h + r}V${y0}Z`, fill: `var(${c})`, "fill-opacity": m.status === "partial" ? .5 : 1 })); });
      if ((D.months.length - 1 - i) % step === 0) svg.append(sv("text", { x: x + bw / 2, y: H - 7, "text-anchor": "middle" }, my(m.m)));
      const tip = name(m.m) + ": " + nis(total(m)) + "\n" + S.map(s => s[0] + ": " + nis(s[2](m))).join("\n") + (m.status === "partial" ? "\nחודש חלקי" : "") + (m.est.length ? "\nהערכה: " + m.est.map(e => e === "בזק" ? "אינטרנט" : e).join(", ") : "");
      const hit = sv("rect", { class: "hit" + (sel === m.m ? " on" : ""), rx: 8, x: L + slot * i, y: 0, width: slot, height: H, tabindex: 0, role: "button", "aria-label": tip }), t = $("tip");
      const show = (cx, cy) => { t.textContent = tip; t.style.display = "block"; t.style.left = Math.max(8, Math.min(innerWidth - t.offsetWidth - 8, cx - t.offsetWidth / 2)) + "px"; t.style.top = Math.max(8, cy - t.offsetHeight - 14) + "px"; }, hide = () => t.style.display = "none";
      hit.onmousemove = e => show(e.clientX, e.clientY); hit.onfocus = () => { if (hit.matches(":focus-visible")) { const b = hit.getBoundingClientRect(); show(b.x + b.width / 2, b.y + 60); } };
      hit.onmouseleave = hit.onblur = hide; hit.onclick = () => { hide(); $("per").value = sel === m.m ? "" : m.m; render(); }; hit.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hit.onclick(); } }; svg.append(hit);
    });
    $("chart").replaceChildren(svg);
  }
  S.forEach(([n, c]) => { const i = el("i", "sw"); i.style.background = `var(${c})`; $("leg").append(el("span", "", i, n)); });
  $("per").onchange = render; $("find").oninput = list; let rs; addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(chart, 120); });

  // bills, savings, gaps
  const table = (id, head, rows) => $(id).replaceChildren(el("tr", "", ...head.map(h => el("th", "", h))), ...rows.map(r => el("tr", "", ...r.map(c => el("td", "n", c)))));
  table("mt", ["חודש", "חשמל", "מים", "אינטרנט", "סה״כ"], D.months.slice().reverse().map(m => [name(m.m) + (m.est.length ? " (הערכה)" : ""), nis(m.elec), m.water ? nis(m.water) : "אין נתון", nis(m.net), nis(bills(m))]));
  table("files", ["חיוב", "עסקאות", "סה״כ", "הרכישה הגדולה", "סכום", "מסתכם"], D.files.slice().reverse().map(f => [my(f.m), String(f.n), nis(f.total), f.max_name, nis(f.max), f.ok ? "כן" : "לא"]));
  D.payments.slice().reverse().forEach(p => $("pay").append(el("div", "tx", circle("bolt"), el("div", "", el("b", "", p.types.replace("בזק", "אינטרנט")), el("small", "", day(p.date))), el("span", "n", nis(p.total)))));
  D.recs.forEach(r => $("recs").append(row([r.title, "כ-" + nis(r.save), r.text], "save")));
  const LV = { bad: ["חשוב", "--bad"], warn: ["לבדוק", "--warn"], info: ["לידיעה", "--info"] }, info = D.gaps.filter(g => g.level === "info"), more = el("details", "", el("summary", "", "עוד " + info.length + " הערות לידיעה"));
  D.gaps.forEach(g => { const i = el("i"), r = el("div", "row", el("span", "", el("span", "lvl", i, LV[g.level][0]), g.title), el("span"), el("small", "", g.text)); i.style.background = `var(${LV[g.level][1]})`; (g.level === "info" ? more : $("gaps")).append(r); });
  if (info.length) $("gaps").append(more);

  // assistant
  const chips = l => el("div", "chips", ...l.map(t => { const b = el("button", "", t); b.type = "button"; b.onclick = () => send(t); return b; }));
  function send(q) {
    if (!q.trim()) return;
    const r = window.ask(D, q), qe = el("div", "q", q), a = el("div", "a", ...r.text.map(t => el("p", "", t)), ...(r.rows || []).map(x => row(x)));
    if (r.ask) a.append(chips(r.ask));
    $("log").append(qe, a); $("log").scrollTop = qe.offsetTop - $("log").offsetTop - 12;
  }
  const toggle = on => { $("chat").hidden = !on; $("open").hidden = on; (on ? $("q") : $("open")).focus(); };
  $("open").append(icon("chat"), "יש לך שאלה?"); $("close").append(icon("x")); $("theme").append(icon("sun"));
  $("open").onclick = () => toggle(true); $("close").onclick = () => toggle(false); $("chat").onkeydown = e => { if (e.key === "Escape") toggle(false); };
  $("log").append(el("div", "a", el("p", "", "אפשר לשאול על בית עסק, קטגוריה, חודש, חשבונות או חיסכון."), chips(["מה הכי יקר?", "מה הכי זול?", "אילו המלצות תציע לי בסופר?", "כמה עולה החשמל?", "מה המגמה?"])));
  $("f").onsubmit = e => { e.preventDefault(); send($("q").value); $("q").value = ""; };
  $("theme").onclick = () => { const r = document.documentElement, dark = r.dataset.theme !== "dark"; if (dark) r.dataset.theme = "dark"; else delete r.dataset.theme; try { localStorage.theme = dark ? "dark" : "light"; } catch (e) {} };

  function tab() {
    const h = location.hash.slice(1), t = ["tx", "bills", "tips"].includes(h) ? h : "home";
    document.querySelectorAll("[data-tab]").forEach(e => e.hidden = e.dataset.tab !== t);
    document.querySelectorAll("nav a").forEach(a => a.getAttribute("href") === "#" + t ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    if (t === "home") chart();
  }
  addEventListener("hashchange", tab); render(); tab();
  }

  // login: the data is encrypted, the password is the only way to read it
  const L = window.LOCKED, id = x => document.getElementById(x), bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function open(pw) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: bytes(L.salt), iterations: L.iter }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const data = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(L.iv) }, key, bytes(L.ct))));
    id("login").remove(); id("app").hidden = false; start(data);
  }
  const keep = v => { try { v == null ? sessionStorage.removeItem("pw") : sessionStorage.setItem("pw", v); } catch (e) {} };
  let saved = null; try { saved = sessionStorage.getItem("pw"); } catch (e) {}
  id("lf").onsubmit = async e => {
    e.preventDefault(); const pw = id("pw").value.trim(), b = id("enter"); if (!pw) return;
    b.disabled = true; b.textContent = "פותח..."; id("err").textContent = "";
    try { await open(pw); keep(pw); }
    catch (x) { if (id("login")) { b.disabled = false; b.textContent = "כניסה"; id("err").textContent = x.name === "OperationError" ? "הסיסמה שגויה. אפשר לנסות שוב." : "הדף לא נטען כראוי. כדאי לרענן."; id("pw").select(); } else throw x; }
  };
  if (saved) open(saved).catch(() => { keep(null); id("login").hidden = false; id("pw").focus(); }); else { id("login").hidden = false; id("pw").focus(); }
})();
