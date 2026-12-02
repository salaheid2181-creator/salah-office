// 💻 طابق البرمجة: المشاريع، عرض سعر، أعمالنا، إعلان.
// محفوظ عالتلفون: sg_d_projects، sg_d_portfolio.
(function () {
  var SG = window.SG, $ = SG.$;
  var PROJ = "sg_d_projects", PORT = "sg_d_portfolio";

  function store(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function storeSet(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function num(v) { var n = parseFloat(SG.toLatinDigits(String(v || "")).replace(/[,\s]/g, "")); return isFinite(n) ? n : NaN; }
  function money(n, cur) { return SG.formatPrice({ price: Math.round(n * (cur === "USD" ? 100 : 1)) / (cur === "USD" ? 100 : 1), currency: cur || "USD" }); }
  function iso(d) { d = d || new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function wa(phone, text) { return SG.waLink(text, phone ? "961" + phone.replace(/^0/, "") : ""); }

  var STATUS = { quote: "📝 عرض سعر", work: "⚙️ شغّال", review: "👀 عند الزبون للتجربة", done: "✅ تسلّم" };
  var NEXT = { quote: "work", work: "review", review: "done" };
  var NEXT_LABEL = { quote: "⚙️ بلّشنا", work: "👀 بعتناه للتجربة", review: "✅ تسلّم" };
  var projects = function () { return store(PROJ, []); };
  function setProject(id, fn) { var l = projects(); l.forEach(function (p) { if (p.id === id) fn(p); }); storeSet(PROJ, l); refresh(); }
  function left(p) { return Math.max(0, (p.price || 0) - (p.paid || 0)); }
  function dueText(p) {
    if (!p.due || p.status === "done") return "";
    var d = Math.round((new Date(p.due + "T12:00") - new Date(iso() + "T12:00")) / 864e5);
    if (d < 0) return "⚠️ متأخّر " + (-d) + " يوم";
    if (d === 0) return "التسليم اليوم";
    return "باقي " + d + " يوم للتسليم";
  }

  // ================= المشاريع =================
  var editing = null, pFilter = "open";
  function openForm(p) {
    editing = p ? p.id : null;
    $("dp-form-title").textContent = p ? "عدّل المشروع" : "مشروع جديد";
    $("dp-title").value = p ? p.title : "";
    $("dp-type").value = p ? p.type : "تطبيق موبايل";
    $("dp-client").value = p ? p.client : "";
    $("dp-phone").value = p ? p.phone || "" : "";
    $("dp-price").value = p ? p.price : "";
    $("dp-cur").value = p ? p.currency : "USD";
    $("dp-due").value = p ? p.due || "" : "";
    $("dp-status").value = p ? p.status : "quote";
    $("dp-notes").value = p ? p.notes || "" : "";
    $("dp-err").hidden = true;
    $("dp-form").hidden = false;
    $("dp-title").focus();
  }
  $("dp-new").addEventListener("click", function () { openForm(null); });
  $("dp-cancel").addEventListener("click", function () { $("dp-form").hidden = true; });
  $("dp-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var err = $("dp-err"), title = $("dp-title").value.trim(), client = $("dp-client").value.trim(), price = num($("dp-price").value), phone = "";
    if (!title || !client) { err.textContent = "اكتب اسم المشروع والزبون."; err.hidden = false; return; }
    if (!(price >= 0)) { err.textContent = "اكتب السعر بالأرقام."; err.hidden = false; return; }
    if ($("dp-phone").value.trim()) { phone = SG.normalizeNumber($("dp-phone").value); if (!phone) { err.textContent = "الرقم لازم يكون 8 أرقام."; err.hidden = false; return; } }
    var data = { title: title, type: $("dp-type").value, client: client, phone: phone, price: price, currency: $("dp-cur").value, due: $("dp-due").value, status: $("dp-status").value, notes: $("dp-notes").value.trim() };
    var l = projects();
    if (editing) l.forEach(function (p) { if (p.id === editing) Object.assign(p, data); });
    else l.unshift(Object.assign({ id: uid(), paid: 0, created: Date.now() }, data));
    storeSet(PROJ, l);
    $("dp-form").hidden = true;
    SG.toast("انحفظ ✓");
    refresh();
  });
  document.querySelectorAll("[data-dpfilter]").forEach(function (b) {
    b.addEventListener("click", function () {
      pFilter = b.getAttribute("data-dpfilter");
      document.querySelectorAll("[data-dpfilter]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      renderProjects();
    });
  });
  function sumBy(list, fn) {
    var t = { USD: 0, LBP: 0 };
    list.forEach(function (p) { t[p.currency] += fn(p); });
    return [t.USD ? money(t.USD, "USD") : "", t.LBP ? money(t.LBP, "LBP") : ""].filter(Boolean).join(" + ") || "0";
  }
  function renderProjects() {
    var all = projects(), ul = $("dp-list");
    var shown = all.filter(function (p) {
      if (pFilter === "open") return p.status !== "done";
      if (pFilter === "owed") return left(p) > 0 && p.status !== "quote";
      return true;
    });
    ul.textContent = "";
    shown.forEach(function (p) {
      var li = el("li", "k-item" + (p.status === "done" ? " k-order st-done" : ""));
      var info = el("div", "k-info");
      info.appendChild(el("b", null, p.title));
      info.appendChild(el("span", null, p.type + " · " + p.client));
      info.appendChild(el("span", "muted", "السعر " + money(p.price, p.currency) + " · دفع " + money(p.paid || 0, p.currency) + (left(p) ? " · باقي " + money(left(p), p.currency) : " · خالص ✓")));
      var pills = el("div", "k-pills");
      pills.appendChild(el("span", "k-pill", STATUS[p.status]));
      var dt = dueText(p);
      if (dt) pills.appendChild(el("span", "k-pill" + (/متأخّر/.test(dt) ? " unpaid" : ""), dt));
      info.appendChild(pills);
      if (p.notes) info.appendChild(el("span", "muted", p.notes));
      li.appendChild(info);
      var acts = el("div", "k-acts");
      function act(label, fn) { var b = el("button", "chip-btn", label); b.type = "button"; b.addEventListener("click", fn); acts.appendChild(b); }
      if (NEXT[p.status]) act(NEXT_LABEL[p.status], function () { setProject(p.id, function (x) { x.status = NEXT[x.status]; }); });
      if (p.status !== "quote" && left(p) > 0) act("💵 دفعة", function () {
        var v = num(prompt("قديش دفع؟ (" + (p.currency === "USD" ? "$" : "ل.ل.") + ") باقي " + money(left(p), p.currency), left(p)));
        if (!(v > 0)) return;
        setProject(p.id, function (x) { x.paid = Math.min(x.price, (x.paid || 0) + v); });
        SG.toast("انسجّلت الدفعة ✓");
      });
      act("عدّل", function () { openForm(p); $("dp-form").scrollIntoView({ behavior: "smooth", block: "center" }); });
      if (p.phone) {
        var msg = "مرحبا " + p.client + " 👋\nتحديث عن مشروع \"" + p.title + "\" من Salah Group برمجة:\n" + STATUS[p.status] +
          (dueText(p) ? "\n" + dueText(p) : "") + (left(p) && p.status !== "quote" ? "\nالباقي: " + money(left(p), p.currency) : "") + "\nشكراً إلك 🙏";
        var a = el("a", "chip-btn k-wa", "واتساب"); a.href = wa(p.phone, msg); a.target = "_blank"; a.rel = "noopener"; acts.appendChild(a);
      }
      var del = el("button", "task-del", "×"); del.type = "button"; del.setAttribute("aria-label", "امحي " + p.title);
      del.addEventListener("click", function () { if (confirm("بدك تمحي مشروع " + p.title + "؟")) { storeSet(PROJ, projects().filter(function (x) { return x.id !== p.id; })); refresh(); } });
      acts.appendChild(del);
      li.appendChild(acts);
      ul.appendChild(li);
    });
    $("dp-empty").textContent = shown.length ? "" : (all.length ? "ما في مشاريع هون." : "لسا ما في مشاريع.");
    var open = all.filter(function (p) { return p.status !== "done" && p.status !== "quote"; });
    var stats = $("dp-stats"); stats.textContent = "";
    [["شغّالين", String(open.length)], ["عروض أسعار", String(all.filter(function (p) { return p.status === "quote"; }).length)],
      ["باقي إلك", sumBy(all.filter(function (p) { return p.status !== "quote"; }), left)]].forEach(function (s) {
      var box = el("div"); box.appendChild(el("b", null, s[1])); box.appendChild(el("span", null, s[0])); stats.appendChild(box);
    });
    var c = $("count-dprojects");
    if (c) c.textContent = open.length ? open.length + " شغّال" : "";
  }

  // ================= عرض سعر =================
  function quoteRow(r) {
    var row = el("div", "k-row");
    var n = el("input", "office-input"); n.type = "text"; n.maxLength = 80; n.placeholder = "شو؟ (مثلاً تصميم الصفحات)"; n.value = r ? r.name : ""; n.setAttribute("aria-label", "البند");
    var a = el("input", "office-input"); a.type = "text"; a.inputMode = "decimal"; a.dir = "ltr"; a.placeholder = "السعر"; a.value = r ? r.price : ""; a.setAttribute("aria-label", "سعر البند");
    var del = el("button", "task-del", "×"); del.type = "button"; del.setAttribute("aria-label", "امحي البند");
    del.addEventListener("click", function () { row.remove(); buildQuote(); });
    [n, a].forEach(function (x) { x.addEventListener("input", buildQuote); });
    row.appendChild(n); row.appendChild(a); row.appendChild(del);
    $("dq-rows").appendChild(row);
  }
  function readQuote() {
    var items = Array.prototype.map.call($("dq-rows").children, function (row) {
      var f = row.querySelectorAll("input");
      return { name: f[0].value.trim(), price: num(f[1].value) };
    }).filter(function (r) { return r.name && r.price >= 0; });
    var cur = $("dq-cur").value;
    return { client: $("dq-client").value.trim(), phone: SG.normalizeNumber($("dq-phone").value || "") || "", title: $("dq-title").value.trim(), cur: cur, items: items,
      total: items.reduce(function (s, r) { return s + (r.price || 0); }, 0), time: $("dq-time").value.trim(), terms: $("dq-terms").value.trim() };
  }
  function buildQuote() {
    var q = readQuote();
    var t = "📄 عرض سعر من Salah Group برمجة\n\n";
    if (q.client) t += "لـ: " + q.client + "\n";
    if (q.title) t += "المشروع: " + q.title + "\n";
    t += "\n" + (q.items.length ? q.items.map(function (r, i) { return (i + 1) + ". " + r.name + ": " + money(r.price, q.cur); }).join("\n") : "(زيد البنود)") +
      "\n\n💰 المجموع: " + money(q.total, q.cur);
    if (q.time) t += "\n⏱️ مدة التسليم: " + q.time;
    if (q.terms) t += "\n💳 الدفع: " + q.terms;
    t += "\n\n📅 " + iso() + "\nSalah Group · برمجة تطبيقات ومواقع\n📲 " + SG.SHOP.phone;
    $("dq-out").value = t;
    $("dq-wa").href = wa(q.phone, t);
  }
  ["dq-client", "dq-phone", "dq-title", "dq-time", "dq-terms"].forEach(function (id) { $(id).addEventListener("input", buildQuote); });
  $("dq-cur").addEventListener("change", buildQuote);
  $("dq-add").addEventListener("click", function () { quoteRow(null); });
  $("dq-save").addEventListener("click", function () {
    var q = readQuote();
    if (!q.client || !q.title || !q.items.length) { SG.toast("عبّي الزبون والمشروع وبند واحد عالقليلة"); return; }
    var l = projects();
    l.unshift({ id: uid(), title: q.title, type: "غير شي", client: q.client, phone: q.phone, price: q.total, currency: q.cur, paid: 0, due: "", status: "quote",
      notes: q.items.map(function (r) { return r.name; }).join("، ") + (q.time ? " · " + q.time : ""), created: Date.now() });
    storeSet(PROJ, l);
    SG.toast("صار مشروع ✓");
    refresh();
    if (window.SGOffice) SGOffice.showDesk("dprojects");
  });
  quoteRow(null); quoteRow(null);
  buildQuote();

  // ================= أعمالنا =================
  if (localStorage.getItem(PORT) === null) {
    storeSet(PORT, [
      { id: uid(), name: "مكتب Salah Group", type: "نظام إدارة", link: "https://salaheid2181-creator.github.io/salah-office/", desc: "مكتب ذكي لإدارة الشغل: زباين وديون وطلبيات ومهام، ومدير بالذكاء الاصطناعي" },
      { id: uid(), name: "موقع Salah Group", type: "متجر أونلاين", link: "https://salaheid2181-creator.github.io/ushare/", desc: "متجر أونلاين بأسعار حيّة من التطبيق، وتفعيل يوشير بكبسة" },
      { id: uid(), name: "تطبيق متاجر غروب", type: "تطبيق موبايل", link: "", desc: "تطبيق لإدارة المتاجر والمنتجات والأسعار" }
    ]);
  }
  var portfolio = function () { return store(PORT, []); };
  $("df-new").addEventListener("click", function () { ["df-name", "df-link", "df-desc"].forEach(function (id) { $(id).value = ""; }); $("df-err").hidden = true; $("df-form").hidden = false; $("df-name").focus(); });
  $("df-cancel").addEventListener("click", function () { $("df-form").hidden = true; });
  $("df-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("df-name").value.trim(), link = $("df-link").value.trim(), err = $("df-err");
    if (!name) { err.textContent = "اكتب الاسم."; err.hidden = false; return; }
    if (link && !/^https?:\/\/\S+$/.test(link)) { err.textContent = "الرابط لازم يبلّش بـ https://"; err.hidden = false; return; }
    var l = portfolio(); l.push({ id: uid(), name: name, type: $("df-type").value, link: link, desc: $("df-desc").value.trim() });
    storeSet(PORT, l); $("df-form").hidden = true; SG.toast("انحفظ ✓"); renderPortfolio();
  });
  function renderPortfolio() {
    var l = portfolio(), ul = $("df-list");
    ul.textContent = "";
    l.forEach(function (w) {
      var li = el("li", "k-item"), info = el("div", "k-info");
      info.appendChild(el("b", null, w.name));
      info.appendChild(el("span", null, w.type + (w.desc ? " · " + w.desc : "")));
      if (w.link) { var a = el("a", "text-link", "افتح ↗"); a.href = w.link; a.target = "_blank"; a.rel = "noopener"; info.appendChild(a); }
      li.appendChild(info);
      var acts = el("div", "k-acts");
      var del = el("button", "task-del", "×"); del.type = "button"; del.setAttribute("aria-label", "امحي " + w.name);
      del.addEventListener("click", function () { if (confirm("بدك تمحي " + w.name + " من أعمالك؟")) { storeSet(PORT, portfolio().filter(function (x) { return x.id !== w.id; })); renderPortfolio(); } });
      acts.appendChild(del); li.appendChild(acts);
      ul.appendChild(li);
    });
    $("df-out").value = "💻 شغل Salah Group برمجة\nمنعمل تطبيقات موبايل ومواقع ومتاجر أونلاين 👇\n\n" +
      l.map(function (w) { return "▫️ " + w.name + " (" + w.type + ")" + (w.desc ? ": " + w.desc : "") + (w.link ? "\n" + w.link : ""); }).join("\n\n") +
      "\n\nبدك شي متلو؟ احكينا 📲 " + SG.SHOP.phone;
  }

  // ================= إعلان =================
  var cv = $("dd-canvas"), cx = cv.getContext("2d");
  var logo = new Image(); logo.src = "assets/img/logo.jpg"; logo.onload = drawAd;
  var ADS = {
    all: { title: "منبرمجلك شغلك", lines: ["📱 تطبيقات موبايل", "🌐 مواقع ويب", "🛒 متاجر أونلاين", "⚙️ أنظمة إدارة لمحلّك"] },
    app: { title: "تطبيق لمحلّك", lines: ["📱 أندرويد وآيفون", "🛍️ منتجاتك وأسعارك", "🔔 إشعارات لزباينك", "⚡ سريع وسهل"] },
    web: { title: "موقع لشغلك", lines: ["🌐 موقع سريع وحلو", "📱 بيشتغل عالتلفون", "🔎 بيطلع بغوغل", "💬 زر واتساب للطلبات"] },
    store: { title: "متجر أونلاين", lines: ["🛒 منتجاتك بالصور والأسعار", "📲 الطلب عالواتساب", "🔄 الأسعار بتتحدّث لحالها", "✅ جاهز بأيام"] }
  };
  function rr(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
  function drawAd() {
    var W = 1080, H = 1080, ad = ADS[$("dd-type").value] || ADS.all;
    var g = cx.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#1f3f7a"); g.addColorStop(1, "#0b1530");
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    // خطوط كود بالخلفية
    cx.globalAlpha = .12; cx.font = "600 30px Consolas, monospace"; cx.direction = "ltr"; cx.textAlign = "left"; cx.fillStyle = "#8ab4f8";
    ["<html>", "  const app = new App();", "  app.start();", "function order() {", "  return whatsapp();", "}", "</html>"].forEach(function (l, i) { cx.fillText(l, 60, 300 + i * 70); });
    cx.globalAlpha = 1;
    cx.direction = "rtl"; cx.textBaseline = "middle";
    if (logo.complete && logo.naturalWidth) { cx.save(); rr(W - 190, 50, 130, 130, 28); cx.clip(); cx.drawImage(logo, W - 190, 50, 130, 130); cx.restore(); }
    cx.textAlign = "right"; cx.fillStyle = "#fff"; cx.font = "800 54px Cairo, sans-serif"; cx.fillText("Salah Group", W - 220, 95);
    cx.fillStyle = "#8ab4f8"; cx.font = "700 38px Cairo, sans-serif"; cx.fillText("برمجة 💻", W - 220, 148);
    cx.textAlign = "center"; cx.fillStyle = "#fff"; cx.font = "900 96px Cairo, sans-serif"; cx.fillText(ad.title, W / 2, 300);
    cx.fillStyle = "#ffd34d"; rr(W / 2 - 90, 360, 180, 10, 5); cx.fill();
    ad.lines.forEach(function (l, i) {
      var y = 450 + i * 120;
      cx.fillStyle = "rgba(255,255,255,.1)"; rr(140, y - 48, W - 280, 96, 48); cx.fill();
      cx.fillStyle = "#fff"; cx.font = "800 50px Cairo, sans-serif"; cx.fillText(l, W / 2, y);
    });
    cx.fillStyle = "#25d366"; rr(W / 2 - 330, 935, 660, 100, 50); cx.fill();
    cx.fillStyle = "#fff"; cx.font = "900 46px Cairo, sans-serif";
    cx.fillText("💬 احكينا: ⁦" + SG.SHOP.phone.replace(/(\d{2})(\d{3})(\d{3})/, "$1 $2 $3") + "⁩", W / 2, 985);
    $("dd-caption").value = "💻 Salah Group برمجة\n" + ad.title + "!\n\n" + ad.lines.join("\n") +
      "\n\nبدك تطبيق أو موقع لشغلك؟ احكينا ومنعطيك عرض سعر ببلاش 👇\n📲 واتساب: " + SG.SHOP.phone + "\n\n#SalahGroup #برمجة #تطبيقات #مواقع #لبنان";
  }
  $("dd-type").addEventListener("change", drawAd);
  $("dd-download").addEventListener("click", function () {
    cv.toBlob(function (b) {
      if (!b) return;
      var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "salah-group-dev-" + $("dd-type").value + ".png";
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      SG.toast("نزلت الصورة ✓");
    }, "image/png");
  });
  try { if (navigator.canShare && navigator.canShare({ files: [new File([""], "x.png", { type: "image/png" })] })) $("dd-share").hidden = false; } catch (e) {}
  $("dd-share").addEventListener("click", function () {
    cv.toBlob(function (b) { navigator.share({ files: [new File([b], "salah-group-dev.png", { type: "image/png" })] }).catch(function () {}); }, "image/png");
  });

  function refresh() { renderProjects(); renderPortfolio(); }
  var fontsReady = document.fonts && document.fonts.load ? document.fonts.load("900 40px Cairo").catch(function () {}) : Promise.resolve();
  fontsReady.then(drawAd);
  refresh();
  drawAd();

  // للمدير
  window.SGDev = {
    projects: projects, money: money, left: left, status: STATUS, dueText: dueText, iso: iso,
    add: function (d) { var l = projects(); var p = Object.assign({ id: uid(), paid: 0, created: Date.now(), type: "غير شي", phone: "", due: "", status: "quote", notes: "", currency: "USD", price: 0 }, d); l.unshift(p); storeSet(PROJ, l); refresh(); return p; },
    set: function (id, fn) { setProject(id, fn); }
  };
})();
