// 🎬 طابق المونتاج الديني: طلبات المونتاج، المناسبات الجاية (تقويم هجري)، بطاقات وتهاني، إعلان درس أو نشاط.
// محفوظ عالتلفون: sg_m_requests. النصوص الدينية بيكتبها صاحب الشغل بإيدو (ما منألّف آيات أو أحاديث).
(function () {
  var SG = window.SG, $ = SG.$;
  var REQ = "sg_m_requests";

  function store(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function storeSet(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function iso(d) { d = d || new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function daysTo(s) { return Math.round((new Date(s + "T12:00") - new Date(iso() + "T12:00")) / 864e5); }

  // ================= الطلبات =================
  var STATUS = { "new": "🆕 جديد", editing: "✂️ عم ينعمل", ready: "✅ جاهز", delivered: "📤 تسلّم" };
  var NEXT = { "new": "editing", editing: "ready", ready: "delivered" };
  var NEXT_LABEL = { "new": "✂️ بلّشت", editing: "✅ جاهز", ready: "📤 تسلّم" };
  var requests = function () { return store(REQ, []); };
  function setReq(id, fn) { var l = requests(); l.forEach(function (r) { if (r.id === id) fn(r); }); storeSet(REQ, l); render(); }
  function dueText(r) {
    if (!r.due || r.status === "delivered") return "";
    var d = daysTo(r.due);
    return d < 0 ? "⚠️ متأخّر " + (-d) + " يوم" : d === 0 ? "لازم يخلص اليوم" : "باقي " + d + " يوم";
  }
  var rFilter = "open";
  $("mr-new").addEventListener("click", function () {
    ["mr-title", "mr-for", "mr-sheikh", "mr-phone", "mr-note"].forEach(function (id) { $(id).value = ""; });
    $("mr-due").value = ""; $("mr-err").hidden = true; $("mr-form").hidden = false; $("mr-title").focus();
  });
  $("mr-cancel").addEventListener("click", function () { $("mr-form").hidden = true; });
  $("mr-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var err = $("mr-err"), title = $("mr-title").value.trim(), who = $("mr-for").value.trim(), phone = "";
    if (!title || !who) { err.textContent = "اكتب شو الفيديو ولمين."; err.hidden = false; return; }
    if ($("mr-phone").value.trim()) { phone = SG.normalizeNumber($("mr-phone").value); if (!phone) { err.textContent = "الرقم لازم يكون 8 أرقام."; err.hidden = false; return; } }
    var l = requests();
    l.unshift({ id: uid(), title: title, type: $("mr-type").value, for: who, sheikh: $("mr-sheikh").value.trim(), phone: phone, due: $("mr-due").value, note: $("mr-note").value.trim(), status: "new", created: Date.now() });
    storeSet(REQ, l); $("mr-form").hidden = true; SG.toast("انحفظ ✓"); render();
  });
  document.querySelectorAll("[data-mrfilter]").forEach(function (b) {
    b.addEventListener("click", function () {
      rFilter = b.getAttribute("data-mrfilter");
      document.querySelectorAll("[data-mrfilter]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      render();
    });
  });
  function render() {
    var all = requests(), ul = $("mr-list");
    var shown = all.filter(function (r) { return rFilter === "all" || r.status !== "delivered"; })
      .sort(function (a, b) { return (a.due || "9999") < (b.due || "9999") ? -1 : 1; });
    ul.textContent = "";
    shown.forEach(function (r) {
      var li = el("li", "k-item" + (r.status === "delivered" ? " k-order st-done" : ""));
      var info = el("div", "k-info");
      info.appendChild(el("b", null, r.title));
      info.appendChild(el("span", null, r.type + " · " + r.for + (r.sheikh ? " · " + r.sheikh : "")));
      if (r.note) info.appendChild(el("span", "muted", r.note));
      var pills = el("div", "k-pills");
      pills.appendChild(el("span", "k-pill", STATUS[r.status]));
      var dt = dueText(r);
      if (dt) pills.appendChild(el("span", "k-pill" + (/متأخّر/.test(dt) ? " unpaid" : ""), dt));
      info.appendChild(pills);
      li.appendChild(info);
      var acts = el("div", "k-acts");
      if (NEXT[r.status]) { var b = el("button", "chip-btn", NEXT_LABEL[r.status]); b.type = "button"; b.addEventListener("click", function () { setReq(r.id, function (x) { x.status = NEXT[x.status]; }); }); acts.appendChild(b); }
      if (r.phone) {
        var msg = "السلام عليكم 🌙\nبخصوص فيديو \"" + r.title + "\":\n" + STATUS[r.status] + (r.status === "ready" ? "\nالفيديو جاهز، ومنبعتلكن ياه هلّق إن شاء الله." : "") + "\nSalah Group · ميديا";
        var a = el("a", "chip-btn k-wa", "واتساب"); a.href = SG.waLink(msg, "961" + r.phone.replace(/^0/, "")); a.target = "_blank"; a.rel = "noopener"; acts.appendChild(a);
      }
      var del = el("button", "task-del", "×"); del.type = "button"; del.setAttribute("aria-label", "امحي " + r.title);
      del.addEventListener("click", function () { if (confirm("بدك تمحي طلب " + r.title + "؟")) { storeSet(REQ, requests().filter(function (x) { return x.id !== r.id; })); render(); } });
      acts.appendChild(del);
      li.appendChild(acts);
      ul.appendChild(li);
    });
    $("mr-empty").textContent = shown.length ? "" : (all.length ? "ما في طلبات هون." : "لسا ما في طلبات.");
    var open = all.filter(function (r) { return r.status !== "delivered"; });
    var late = open.filter(function (r) { return r.due && daysTo(r.due) < 0; });
    var stats = $("mr-stats"); stats.textContent = "";
    [["لسا", open.length], ["جاهزين", all.filter(function (r) { return r.status === "ready"; }).length], ["متأخّرين", late.length]].forEach(function (s) {
      var box = el("div"); box.appendChild(el("b", null, String(s[1]))); box.appendChild(el("span", null, s[0])); stats.appendChild(box);
    });
    var c = $("count-mrequests");
    if (c) c.textContent = open.length ? open.length + " طلب" : "";
  }

  // ================= المناسبات (تقويم هجري) =================
  var OCC = [
    [1, 1, "رأس السنة الهجرية", "🌙", "hijri"], [1, 10, "عاشوراء", "🤲", null], [3, 12, "المولد النبوي الشريف", "✨", "mawlid"],
    [7, 27, "الإسراء والمعراج", "🌌", null], [8, 15, "ليلة النصف من شعبان", "🌕", null], [9, 1, "أول رمضان", "🌙", "ramadan"],
    [9, 27, "ليلة القدر (ليلة 27)", "⭐", null], [10, 1, "عيد الفطر", "🎉", "fitr"], [12, 9, "يوم عرفة", "🕋", null], [12, 10, "عيد الأضحى", "🐑", "adha"]
  ];
  var hijriFmt = null;
  try { hijriFmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric" }); } catch (e) {}
  function hijriParts(d) {
    var o = {};
    hijriFmt.formatToParts(d).forEach(function (p) { if (p.type === "day" || p.type === "month" || p.type === "year") o[p.type] = parseInt(p.value, 10); });
    return o;
  }
  function occasions() {
    if (!hijriFmt) return [];
    var out = [], seen = {}, d = new Date();
    d.setHours(12, 0, 0, 0);
    for (var i = 0; i < 400; i++) {
      var h = hijriParts(d);
      OCC.forEach(function (o) {
        var k = h.year + "-" + o[0] + "-" + o[1];
        if (h.month === o[0] && h.day === o[1] && !seen[k]) { seen[k] = 1; out.push({ name: o[2], icon: o[3], card: o[4], date: iso(d), hijri: o[1] + "/" + o[0] + "/" + h.year, days: i }); }
      });
      d.setDate(d.getDate() + 1);
    }
    return out;
  }
  function renderCalendar() {
    var t = "";
    try { t = new Intl.DateTimeFormat("ar-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "long", year: "numeric" }).format(new Date()); } catch (e) {}
    $("mc-today").textContent = t ? "اليوم: " + t : "";
    var ul = $("mc-list");
    ul.textContent = "";
    var list = occasions();
    if (!list.length) { ul.appendChild(el("li", "muted", "هالمتصفح ما بيدعم التقويم الهجري.")); return; }
    list.forEach(function (o) {
      var li = el("li", "k-item"), info = el("div", "k-info");
      info.appendChild(el("b", null, o.icon + " " + o.name));
      var p = o.date.split("-");
      info.appendChild(el("span", "muted", p[2] + "/" + p[1] + "/" + p[0] + " · " + o.hijri + " هـ"));
      var pills = el("div", "k-pills");
      pills.appendChild(el("span", "k-pill" + (o.days <= 14 ? " unpaid" : ""), o.days === 0 ? "اليوم" : o.days === 1 ? "بكرا" : "بعد " + o.days + " يوم"));
      info.appendChild(pills);
      li.appendChild(info);
      if (o.card) {
        var acts = el("div", "k-acts"), b = el("button", "chip-btn", "🕌 بطاقة");
        b.type = "button";
        b.addEventListener("click", function () { $("mk-type").value = o.card; $("mk-type").dispatchEvent(new Event("change")); if (window.SGOffice) SGOffice.showDesk("mcards"); });
        acts.appendChild(b); li.appendChild(acts);
      }
      ul.appendChild(li);
    });
    var soon = list.filter(function (o) { return o.days <= 14; })[0];
    var c = $("count-mcalendar");
    if (c) c.textContent = soon ? soon.name + " بعد " + soon.days + " يوم" : "";
  }

  // ================= رسم بطاقات إسلامية =================
  var GREET = {
    ramadan: ["رمضان كريم", "أعاده الله علينا وعليكم بالخير واليُمن والبركات"],
    fitr: ["عيد فطر مبارك", "تقبّل الله منّا ومنكم صالح الأعمال"],
    adha: ["عيد أضحى مبارك", "تقبّل الله منّا ومنكم، وكل عام وأنتم بخير"],
    jumuah: ["جمعة مباركة", "اللهم صلِّ وسلّم على سيدنا محمد"],
    mawlid: ["المولد النبوي الشريف", "كل عام وأنتم بخير"],
    hijri: ["عام هجري سعيد", "كل عام وأنتم بخير"]
  };
  var logo = new Image(); logo.src = "assets/img/logo.jpg";
  var GOLD = "#d9b46a";
  function rr(x, px, py, w, h, r) { x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); }
  function star8(x, cx, cy, r, stroke, width) {
    x.save(); x.translate(cx, cy); x.strokeStyle = stroke; x.lineWidth = width;
    for (var k = 0; k < 2; k++) { x.save(); x.rotate(k * Math.PI / 4); x.strokeRect(-r, -r, r * 2, r * 2); x.restore(); }
    x.restore();
  }
  function wrap(x, text, maxW) {
    var words = text.split(/\s+/), lines = [""];
    words.forEach(function (w) { var t = (lines[lines.length - 1] + " " + w).trim(); if (x.measureText(t).width > maxW && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = t; });
    return lines;
  }
  // الخلفية: أخضر غامق، نقشة نجوم، إطار دهبي، وجامع تحت
  function frame(x, W, H) {
    var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0f3d30"); g.addColorStop(1, "#05201a");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (var yy = 60; yy < H; yy += 150) for (var xx = 60; xx < W; xx += 150) star8(x, xx + (yy / 150 % 2) * 75, yy, 26, "rgba(217,180,106,.08)", 2);
    x.strokeStyle = GOLD; x.lineWidth = 6; rr(x, 34, 34, W - 68, H - 68, 26); x.stroke();
    x.lineWidth = 2; rr(x, 52, 52, W - 104, H - 104, 18); x.stroke();
    [[52, 52], [W - 52, 52], [52, H - 52], [W - 52, H - 52]].forEach(function (p) { star8(x, p[0], p[1], 16, GOLD, 3); });
    // هلال وفانوس فوق
    x.fillStyle = GOLD; x.beginPath(); x.arc(W / 2, 170, 52, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#0f3d30"; x.beginPath(); x.arc(W / 2 + 22, 158, 46, 0, Math.PI * 2); x.fill();
    x.fillStyle = GOLD; x.beginPath(); x.moveTo(W / 2 + 40, 140); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 14; x.lineTo(W / 2 + 40 + Math.cos(a) * r, 152 + Math.sin(a) * r); } x.closePath(); x.fill();
    // جامع تحت
    var by = H - 52, mx = W / 2;
    x.fillStyle = "rgba(217,180,106,.9)";
    x.beginPath(); x.ellipse(mx, by - 150, 120, 110, 0, Math.PI, 0); x.fill();
    x.fillRect(mx - 160, by - 150, 320, 150);
    x.fillRect(mx - 300, by - 300, 34, 300); x.fillRect(mx + 266, by - 300, 34, 300);
    [mx - 283, mx + 283].forEach(function (px) { x.beginPath(); x.moveTo(px - 24, by - 300); x.lineTo(px, by - 350); x.lineTo(px + 24, by - 300); x.fill(); });
    x.beginPath(); x.ellipse(mx - 215, by - 90, 45, 40, 0, Math.PI, 0); x.fill(); x.fillRect(mx - 260, by - 90, 90, 90);
    x.beginPath(); x.ellipse(mx + 215, by - 90, 45, 40, 0, Math.PI, 0); x.fill(); x.fillRect(mx + 170, by - 90, 90, 90);
    x.fillStyle = "#05201a";
    [mx - 60, mx, mx + 60].forEach(function (px) { x.beginPath(); x.ellipse(px, by - 60, 16, 16, 0, Math.PI, 0); x.fill(); x.fillRect(px - 16, by - 60, 32, 60); });
    x.fillRect(mx - 2, by - 280, 4, 22);
  }
  function footer(x, W, H, from) {
    x.textAlign = "center"; x.direction = "rtl";
    if (from) { x.fillStyle = "#fff"; x.font = "700 40px Cairo, sans-serif"; x.fillText(from, W / 2, H - 420); }
    x.fillStyle = "rgba(255,255,255,.5)"; x.font = "600 24px Cairo, sans-serif"; x.fillText("Salah Group · ميديا", W / 2, 88);
  }
  function fitFont(x, text, family, weight, size, maxW) {
    x.font = weight + " " + size + "px " + family;
    while (x.measureText(text).width > maxW && size > 40) { size -= 4; x.font = weight + " " + size + "px " + family; }
    return size;
  }

  // ---------- بطاقات وتهاني ----------
  var mk = $("mk-canvas"), mx = mk.getContext("2d"), mkFormat = "square";
  function drawCard() {
    var W = 1080, H = mkFormat === "story" ? 1920 : 1080;
    mk.width = W; mk.height = H;
    frame(mx, W, H);
    var type = $("mk-type").value, from = $("mk-from").value.trim();
    $("mk-custom").hidden = type !== "custom";
    mx.textAlign = "center"; mx.direction = "rtl"; mx.textBaseline = "middle";
    var top = mkFormat === "story" ? 520 : 330;
    if (type === "custom") {
      var text = $("mk-text").value.trim() || "اكتب النص بالخانة فوق";
      var size = text.length > 120 ? 54 : text.length > 60 ? 66 : 80;
      mx.font = "700 " + size + "px Amiri, serif";
      var lines = wrap(mx, text, W - 240), lh = size * 1.6;
      var maxLines = mkFormat === "story" ? 9 : 5;
      lines = lines.slice(0, maxLines);
      mx.fillStyle = "#fff";
      lines.forEach(function (l, i) { mx.fillText(l, W / 2, top + i * lh); });
      var src = $("mk-src").value.trim();
      if (src) { mx.fillStyle = GOLD; mx.font = "700 40px Amiri, serif"; mx.fillText("— " + src + " —", W / 2, top + lines.length * lh + 20); }
    } else {
      var g = GREET[type] || GREET.jumuah;
      var s1 = fitFont(mx, g[0], "Amiri, serif", "700", mkFormat === "story" ? 150 : 130, W - 200);
      mx.fillStyle = GOLD; mx.fillText(g[0], W / 2, top + 40);
      mx.fillStyle = "#fff";
      mx.font = "700 46px Amiri, serif";
      wrap(mx, g[1], W - 260).forEach(function (l, i) { mx.fillText(l, W / 2, top + 40 + s1 * .9 + i * 70); });
    }
    footer(mx, W, mkFormat === "story" ? H - 200 : H, from);
  }
  ["mk-type", "mk-text", "mk-src", "mk-from"].forEach(function (id) { $(id).addEventListener("input", drawCard); $(id).addEventListener("change", drawCard); });
  document.querySelectorAll("[data-mkformat]").forEach(function (b) {
    b.addEventListener("click", function () {
      mkFormat = b.getAttribute("data-mkformat");
      document.querySelectorAll("[data-mkformat]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      drawCard();
    });
  });

  // ---------- إعلان درس أو نشاط ----------
  var ma = $("ma-canvas"), ax = ma.getContext("2d"), maFormat = "square";
  function drawAnnounce() {
    var W = 1080, H = maFormat === "story" ? 1920 : 1080;
    ma.width = W; ma.height = H;
    frame(ax, W, H);
    var kind = $("ma-kind").value, title = $("ma-title").value.trim() || "عنوان " + kind, sheikh = $("ma-sheikh").value.trim(),
      when = $("ma-when").value.trim(), where = $("ma-where").value.trim();
    ax.textAlign = "center"; ax.direction = "rtl"; ax.textBaseline = "middle";
    var top = maFormat === "story" ? 420 : 270;
    ax.fillStyle = GOLD; rr(ax, W / 2 - 150, top - 45, 300, 90, 45); ax.fill();
    ax.fillStyle = "#05201a"; ax.font = "800 50px Cairo, sans-serif"; ax.fillText(kind, W / 2, top);
    var s = fitFont(ax, title, "Amiri, serif", "700", 100, W - 200);
    ax.fillStyle = "#fff"; ax.fillText(title, W / 2, top + 50 + s * .8);
    var y = top + 70 + s * 1.5;
    ax.font = "700 44px Cairo, sans-serif";
    [[sheikh, "🎙️ "], [when, "🕒 "], [where, "📍 "]].forEach(function (r) {
      if (!r[0]) return;
      ax.fillStyle = "#fff"; ax.fillText(r[1] + r[0], W / 2, y); y += 78;
    });
    ax.fillStyle = GOLD; ax.font = "700 40px Amiri, serif"; ax.fillText("الدعوة عامة", W / 2, y + 10);
    footer(ax, W, maFormat === "story" ? H - 200 : H, "");
    $("ma-out").value = "🌙 " + kind + ": " + title + (sheikh ? "\n🎙️ " + sheikh : "") + (when ? "\n🕒 " + when : "") + (where ? "\n📍 " + where : "") + "\n\nالدعوة عامة، وأهلاً وسهلاً بالجميع 🤍";
  }
  ["ma-kind", "ma-title", "ma-sheikh", "ma-when", "ma-where"].forEach(function (id) { $(id).addEventListener("input", drawAnnounce); $(id).addEventListener("change", drawAnnounce); });
  document.querySelectorAll("[data-maformat]").forEach(function (b) {
    b.addEventListener("click", function () {
      maFormat = b.getAttribute("data-maformat");
      document.querySelectorAll("[data-maformat]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      drawAnnounce();
    });
  });

  // تنزيل ومشاركة
  function saver(canvas, btnDown, btnShare, name) {
    $(btnDown).addEventListener("click", function () {
      canvas.toBlob(function (b) {
        if (!b) return;
        var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name() + ".png";
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        SG.toast("نزلت ✓");
      }, "image/png");
    });
    try { if (navigator.canShare && navigator.canShare({ files: [new File([""], "x.png", { type: "image/png" })] })) $(btnShare).hidden = false; } catch (e) {}
    $(btnShare).addEventListener("click", function () {
      canvas.toBlob(function (b) { navigator.share({ files: [new File([b], name() + ".png", { type: "image/png" })] }).catch(function () {}); }, "image/png");
    });
  }
  saver(mk, "mk-download", "mk-share", function () { return "salah-group-card-" + $("mk-type").value + "-" + mkFormat; });
  saver(ma, "ma-download", "ma-share", function () { return "salah-group-announce-" + maFormat; });

  var fontsReady = document.fonts && document.fonts.load
    ? Promise.all([document.fonts.load("700 60px Amiri"), document.fonts.load("800 40px Cairo")]).catch(function () {}) : Promise.resolve();
  fontsReady.then(function () { drawCard(); drawAnnounce(); });
  render(); renderCalendar(); drawCard(); drawAnnounce();

  // للمدير
  window.SGMedia = {
    requests: requests, status: STATUS, dueText: dueText, occasions: occasions,
    add: function (d) { var l = requests(); var r = Object.assign({ id: uid(), status: "new", created: Date.now(), sheikh: "", phone: "", due: "", note: "", type: "غير شي" }, d); l.unshift(r); storeSet(REQ, l); render(); return r; },
    set: function (id, fn) { setReq(id, fn); }
  };
})();
