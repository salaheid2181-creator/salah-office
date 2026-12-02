// 🍽️ طابق المطبخ: المنيو، الكلفة والربح، الطلبيات، وصنف اليوم.
// كل شي محفوظ عالتلفون (localStorage): sg_k_menu، sg_k_orders، sg_usd_rate.
(function () {
  var SG = window.SG, $ = SG.$;
  var MENU = "sg_k_menu", ORDERS = "sg_k_orders", RATE = "sg_usd_rate";

  function store(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function storeSet(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function num(v) { var n = parseFloat(SG.toLatinDigits(String(v || "")).replace(/[,\s]/g, "")); return isFinite(n) ? n : NaN; }
  function money(n, cur) { return SG.formatPrice({ price: Math.round(n * (cur === "USD" ? 100 : 1)) / (cur === "USD" ? 100 : 1), currency: cur || "LBP" }); }
  function iso(d) { d = d || new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function niceDate(s) {
    var t = iso(), tm = iso(new Date(Date.now() + 864e5));
    if (s === t) return "اليوم";
    if (s === tm) return "بكرا";
    var p = s.split("-");
    return p[2] + "/" + p[1];
  }
  function rate() { var r = num(store(RATE, 89500)); return r > 1000 ? r : 89500; }
  function toLBP(n, cur) { return cur === "USD" ? n * rate() : n; }

  var menu = function () { return store(MENU, []); };
  var orders = function () { return store(ORDERS, []); };
  function itemById(id) { return menu().filter(function (m) { return m.id === id; })[0]; }

  // ================= المنيو =================
  var editing = null;
  function openForm(item) {
    editing = item ? item.id : null;
    $("km-form-title").textContent = item ? "عدّل الصنف" : "صنف جديد";
    $("km-name").value = item ? item.name : "";
    $("km-price").value = item ? item.price : "";
    $("km-cur").value = item ? item.currency : "LBP";
    $("km-unit").value = item ? item.unit : "صحن";
    $("km-note").value = item ? item.note || "" : "";
    $("km-err").hidden = true;
    $("km-form").hidden = false;
    $("km-name").focus();
  }
  $("km-new").addEventListener("click", function () { openForm(null); });
  $("km-cancel").addEventListener("click", function () { $("km-form").hidden = true; });
  $("km-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("km-name").value.trim(), price = num($("km-price").value), err = $("km-err");
    if (!name) { err.textContent = "اكتب اسم الصنف."; err.hidden = false; return; }
    if (!(price > 0)) { err.textContent = "اكتب السعر بالأرقام."; err.hidden = false; return; }
    var list = menu(), cur = $("km-cur").value;
    if (cur === "LBP" && price < 1000) { err.textContent = "السعر صغير كتير بالليرة. إذا قصدك دولار، اختار $."; err.hidden = false; return; }
    var data = { name: name, price: price, currency: cur, unit: $("km-unit").value, note: $("km-note").value.trim() };
    if (editing) list.forEach(function (m) { if (m.id === editing) Object.assign(m, data); });
    else list.push(Object.assign({ id: uid(), available: true, created: Date.now() }, data));
    storeSet(MENU, list);
    $("km-form").hidden = true;
    SG.toast("انحفظ ✓");
    refresh();
  });

  function renderMenu() {
    var list = menu(), ul = $("km-list");
    ul.textContent = "";
    $("km-empty").hidden = list.length > 0;
    list.forEach(function (m) {
      var li = el("li", "k-item" + (m.available ? "" : " off"));
      var info = el("div", "k-info");
      info.appendChild(el("b", null, m.name));
      var sub = money(m.price, m.currency) + " / " + m.unit;
      if (m.cost && m.cost.perUnit) {
        var profit = toLBP(m.price, m.currency) - m.cost.perUnit;
        sub += " · ربح " + money(profit, "LBP");
      }
      info.appendChild(el("span", "muted", sub + (m.note ? " · " + m.note : "")));
      li.appendChild(info);
      var acts = el("div", "k-acts");
      var av = el("button", "chip-btn", m.available ? "✓ متوفّر" : "خلص");
      av.type = "button";
      av.setAttribute("aria-pressed", m.available ? "true" : "false");
      av.addEventListener("click", function () {
        var all = menu(); all.forEach(function (x) { if (x.id === m.id) x.available = !x.available; });
        storeSet(MENU, all); refresh();
      });
      var ed = el("button", "chip-btn", "عدّل"); ed.type = "button";
      ed.addEventListener("click", function () { openForm(m); $("km-form").scrollIntoView({ behavior: "smooth", block: "center" }); });
      var del = el("button", "task-del", "×"); del.type = "button"; del.setAttribute("aria-label", "امحي " + m.name);
      del.addEventListener("click", function () {
        if (!confirm("بدك تمحي " + m.name + " من المنيو؟")) return;
        storeSet(MENU, menu().filter(function (x) { return x.id !== m.id; })); refresh();
      });
      acts.appendChild(av); acts.appendChild(ed); acts.appendChild(del);
      li.appendChild(acts);
      ul.appendChild(li);
    });
    var avail = list.filter(function (m) { return m.available; });
    var stats = $("km-stats");
    stats.textContent = "";
    var withCost = list.filter(function (m) { return m.cost && m.cost.perUnit; });
    [["أصناف", list.length], ["متوفّر", avail.length], ["محسوب الكلفة", withCost.length]].forEach(function (s) {
      var box = el("div"); box.appendChild(el("b", null, String(s[1]))); box.appendChild(el("span", null, s[0])); stats.appendChild(box);
    });
    $("km-out").value = avail.length
      ? "🍽️ منيو Salah Group مطبخ\n\n" + avail.map(function (m) { return "▫️ " + m.name + ": " + money(m.price, m.currency) + " / " + m.unit + (m.note ? " (" + m.note + ")" : ""); }).join("\n") +
        "\n\n📲 اطلب على واتساب: " + SG.SHOP.phone.replace(/(\d{2})(\d{3})(\d{3})/, "$1 $2 $3")
      : "";
    var c = $("count-kmenu");
    if (c) c.textContent = list.length ? avail.length + " متوفّر" : "";
  }

  // ================= الكلفة =================
  function fillItems(select, keep) {
    var v = select.value, list = menu();
    select.textContent = "";
    if (!list.length) { var o = el("option", null, "زيد أصناف بالمنيو أول"); o.value = ""; select.appendChild(o); return; }
    list.forEach(function (m) { var o = el("option", null, m.name + " (" + money(m.price, m.currency) + ")"); o.value = m.id; select.appendChild(o); });
    if (keep && v && itemById(v)) select.value = v;
  }
  function costRow(r) {
    var row = el("div", "k-row");
    var n = el("input", "office-input"); n.type = "text"; n.placeholder = "شو؟ (مثلاً رز)"; n.maxLength = 40; n.value = r ? r.name : ""; n.setAttribute("aria-label", "المكوّن");
    var a = el("input", "office-input"); a.type = "text"; a.inputMode = "decimal"; a.dir = "ltr"; a.placeholder = "الكلفة"; a.value = r ? r.amount : ""; a.setAttribute("aria-label", "كلفة المكوّن");
    var c = el("select", "office-select"); c.setAttribute("aria-label", "العملة");
    [["LBP", "ل.ل."], ["USD", "$"]].forEach(function (x) { var o = el("option", null, x[1]); o.value = x[0]; c.appendChild(o); });
    c.value = r ? r.currency : "LBP";
    var del = el("button", "task-del", "×"); del.type = "button"; del.setAttribute("aria-label", "امحي المكوّن");
    del.addEventListener("click", function () { row.remove(); calcCost(); });
    [n, a, c].forEach(function (x) { x.addEventListener("input", calcCost); x.addEventListener("change", calcCost); });
    row.appendChild(n); row.appendChild(a); row.appendChild(c); row.appendChild(del);
    $("kc-rows").appendChild(row);
  }
  function readCost() {
    var ings = Array.prototype.map.call($("kc-rows").children, function (row) {
      var f = row.querySelectorAll("input, select");
      return { name: f[0].value.trim(), amount: num(f[1].value), currency: f[2].value };
    }).filter(function (r) { return r.amount > 0; });
    var total = ings.reduce(function (s, r) { return s + toLBP(r.amount, r.currency); }, 0);
    var y = num($("kc-yield").value);
    return { ings: ings, total: total, yield: y, perUnit: y > 0 ? total / y : 0 };
  }
  function calcCost() {
    var m = itemById($("kc-item").value), box = $("kc-result");
    box.textContent = "";
    if (!m) return;
    var c = readCost();
    if (!c.total || !(c.yield > 0)) { box.appendChild(el("p", "muted", "عبّي المكوّنات وقديش بتطلع الطبخة.")); return; }
    var price = toLBP(m.price, m.currency), profit = price - c.perUnit, pct = price ? profit / price * 100 : 0;
    [["كلفة الطبخة كلها", money(c.total, "LBP")], ["كلفة ال" + m.unit, money(c.perUnit, "LBP")], ["سعر البيع", money(price, "LBP")],
      ["الربح بكل " + m.unit, money(profit, "LBP") + " (" + Math.round(pct) + "%)"]].forEach(function (r, i) {
      var p = el("p", i === 3 ? (profit >= 0 ? "k-profit" : "k-loss") : null);
      p.appendChild(el("span", null, r[0] + ": ")); p.appendChild(el("b", null, r[1]));
      box.appendChild(p);
    });
    if (profit < 0) box.appendChild(el("p", "k-loss", "⚠️ عم تخسر بهالصنف. علّي السعر أو خفّف الكلفة."));
  }
  function loadCost() {
    $("kc-rows").textContent = "";
    var m = itemById($("kc-item").value);
    var c = m && m.cost;
    $("kc-yield").value = c && c.yield ? c.yield : "";
    (c && c.ings && c.ings.length ? c.ings : [null, null]).forEach(costRow);
    calcCost();
  }
  $("kc-item").addEventListener("change", loadCost);
  $("kc-add").addEventListener("click", function () { costRow(null); });
  $("kc-yield").addEventListener("input", calcCost);
  $("kc-rate").value = store(RATE, 89500);
  $("kc-rate").addEventListener("change", function () {
    var r = num($("kc-rate").value);
    if (r > 1000) { storeSet(RATE, r); calcCost(); }
  });
  $("kc-save").addEventListener("click", function () {
    var id = $("kc-item").value, c = readCost(), err = $("kc-err");
    if (!id) return;
    if (!c.ings.length || !(c.yield > 0)) { err.textContent = "عبّي مكوّن واحد عالقليلة، وقديش بتطلع الطبخة."; err.hidden = false; return; }
    err.hidden = true;
    var list = menu();
    list.forEach(function (m) { if (m.id === id) m.cost = { ings: c.ings, yield: c.yield, perUnit: c.perUnit }; });
    storeSet(MENU, list);
    SG.toast("انحفظت الكلفة ✓");
    renderMenu();
  });

  // ================= الطلبيات =================
  var oFilter = "open";
  function orderRow(r) {
    var row = el("div", "k-row");
    var s = el("select", "office-select"); s.setAttribute("aria-label", "الصنف");
    menu().filter(function (m) { return m.available; }).forEach(function (m) { var o = el("option", null, m.name + " (" + money(m.price, m.currency) + ")"); o.value = m.id; s.appendChild(o); });
    if (r && r.id) s.value = r.id;
    var q = el("input", "office-input"); q.type = "text"; q.inputMode = "decimal"; q.dir = "ltr"; q.value = r ? r.qty : 1; q.setAttribute("aria-label", "الكمية");
    var del = el("button", "task-del", "×"); del.type = "button"; del.setAttribute("aria-label", "شيل الصنف");
    del.addEventListener("click", function () { row.remove(); orderTotal(); });
    s.addEventListener("change", orderTotal); q.addEventListener("input", orderTotal);
    row.appendChild(s); row.appendChild(q); row.appendChild(del);
    $("ko-rows").appendChild(row);
  }
  function readOrderItems() {
    return Array.prototype.map.call($("ko-rows").children, function (row) {
      var f = row.querySelectorAll("select, input"), m = itemById(f[0].value), q = num(f[1].value);
      return m && q > 0 ? { id: m.id, name: m.name, qty: q, price: m.price, currency: m.currency, unit: m.unit } : null;
    }).filter(Boolean);
  }
  function totalOf(items) {
    var t = { LBP: 0, USD: 0 };
    items.forEach(function (i) { t[i.currency] += i.price * i.qty; });
    return t;
  }
  function totalText(t) { return [t.LBP ? money(t.LBP, "LBP") : "", t.USD ? money(t.USD, "USD") : ""].filter(Boolean).join(" + ") || "0"; }
  function orderTotal() { $("ko-total").textContent = "المجموع: " + totalText(totalOf(readOrderItems())); }

  $("ko-new").addEventListener("click", function () {
    if (!menu().some(function (m) { return m.available; })) { SG.toast("زيد أصناف متوفّرة بالمنيو أول"); return; }
    $("ko-name").value = ""; $("ko-phone").value = ""; $("ko-note").value = ""; $("ko-date").value = iso();
    $("ko-rows").textContent = ""; orderRow(null); orderTotal();
    $("ko-err").hidden = true; $("ko-form").hidden = false; $("ko-name").focus();
  });
  $("ko-add").addEventListener("click", function () { orderRow(null); orderTotal(); });
  $("ko-cancel").addEventListener("click", function () { $("ko-form").hidden = true; });
  $("ko-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var err = $("ko-err"), name = $("ko-name").value.trim(), items = readOrderItems(), phone = "";
    if (!name) { err.textContent = "اكتب اسم الزبون."; err.hidden = false; return; }
    if (!items.length) { err.textContent = "اختار صنف واحد عالقليلة."; err.hidden = false; return; }
    if ($("ko-phone").value.trim()) { phone = SG.normalizeNumber($("ko-phone").value); if (!phone) { err.textContent = "الرقم لازم يكون 8 أرقام."; err.hidden = false; return; } }
    var list = orders();
    list.unshift({ id: uid(), customer: name, phone: phone, date: $("ko-date").value || iso(), items: items, note: $("ko-note").value.trim(), status: "new", paid: false, created: Date.now() });
    storeSet(ORDERS, list);
    $("ko-form").hidden = true;
    SG.toast("انحفظت الطلبية ✓");
    refresh();
  });
  document.querySelectorAll("[data-kofilter]").forEach(function (b) {
    b.addEventListener("click", function () {
      oFilter = b.getAttribute("data-kofilter");
      document.querySelectorAll("[data-kofilter]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      renderOrders();
    });
  });
  var STATUS = { "new": "🕒 جديدة", ready: "✅ جاهزة", done: "🚚 تسلّمت" };
  function setOrder(id, fn) {
    var list = orders(); list.forEach(function (o) { if (o.id === id) fn(o); }); storeSet(ORDERS, list); refresh();
  }
  function renderOrders() {
    var list = orders(), today = iso(), ul = $("ko-list");
    var shown = list.filter(function (o) {
      if (oFilter === "open") return o.status !== "done";
      if (oFilter === "today") return o.date === today;
      if (oFilter === "unpaid") return !o.paid;
      return true;
    }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : b.created - a.created; });
    ul.textContent = "";
    shown.forEach(function (o) {
      var li = el("li", "k-item k-order st-" + o.status);
      var info = el("div", "k-info");
      info.appendChild(el("b", null, o.customer + " · " + niceDate(o.date)));
      info.appendChild(el("span", null, o.items.map(function (i) { return i.qty + " " + i.name; }).join("، ")));
      info.appendChild(el("span", "muted", totalText(totalOf(o.items)) + (o.note ? " · " + o.note : "")));
      var pills = el("div", "k-pills");
      pills.appendChild(el("span", "k-pill", STATUS[o.status]));
      pills.appendChild(el("span", "k-pill " + (o.paid ? "paid" : "unpaid"), o.paid ? "💵 دفع" : "ما دفع"));
      info.appendChild(pills);
      li.appendChild(info);
      var acts = el("div", "k-acts");
      function act(label, fn) { var b = el("button", "chip-btn", label); b.type = "button"; b.addEventListener("click", fn); acts.appendChild(b); }
      if (o.status === "new") act("✅ جاهزة", function () { setOrder(o.id, function (x) { x.status = "ready"; }); });
      if (o.status !== "done") act("🚚 تسلّمت", function () { setOrder(o.id, function (x) { x.status = "done"; }); });
      act(o.paid ? "رجّعها ما دفع" : "💵 دفع", function () { setOrder(o.id, function (x) { x.paid = !x.paid; }); });
      if (o.phone) {
        var msg = o.status === "ready"
          ? "مرحبا " + o.customer + " 👋\nطلبيتك من Salah Group مطبخ جاهزة ✅\n" + o.items.map(function (i) { return "▫️ " + i.qty + " " + i.name; }).join("\n") + "\nالمجموع: " + totalText(totalOf(o.items))
          : "مرحبا " + o.customer + " 👋\nوصلتنا طلبيتك لـ " + niceDate(o.date) + ":\n" + o.items.map(function (i) { return "▫️ " + i.qty + " " + i.name; }).join("\n") + "\nالمجموع: " + totalText(totalOf(o.items)) + "\nشكراً إلك 🙏";
        var wa = el("a", "chip-btn k-wa", "واتساب");
        wa.href = SG.waLink(msg, "961" + o.phone.replace(/^0/, "")); wa.target = "_blank"; wa.rel = "noopener";
        acts.appendChild(wa);
      }
      var del = el("button", "task-del", "×"); del.type = "button"; del.setAttribute("aria-label", "امحي طلبية " + o.customer);
      del.addEventListener("click", function () { if (confirm("بدك تمحي طلبية " + o.customer + "؟")) { storeSet(ORDERS, orders().filter(function (x) { return x.id !== o.id; })); refresh(); } });
      acts.appendChild(del);
      li.appendChild(acts);
      ul.appendChild(li);
    });
    $("ko-empty").textContent = shown.length ? "" : (list.length ? "ما في طلبيات هون." : "لسا ما في طلبيات.");
    var todayList = list.filter(function (o) { return o.date === today; });
    var open = list.filter(function (o) { return o.status !== "done"; });
    var unpaid = totalOf([].concat.apply([], list.filter(function (o) { return !o.paid; }).map(function (o) { return o.items; })));
    var stats = $("ko-stats"); stats.textContent = "";
    [["طلبيات اليوم", String(todayList.length)], ["لسا ما تسلّمت", String(open.length)], ["ما دفعوا", totalText(unpaid)]].forEach(function (s) {
      var box = el("div"); box.appendChild(el("b", null, s[1])); box.appendChild(el("span", null, s[0])); stats.appendChild(box);
    });
    var c = $("count-korders");
    if (c) c.textContent = open.length ? open.length + " طلبية" : "";
  }

  // ================= صنف اليوم =================
  var ks = $("ks-canvas"), kx = ks.getContext("2d"), photo = null;
  var logo = new Image(); logo.src = "assets/img/logo.jpg"; logo.onload = drawSpecial;
  function rr(x, y, w, h, r) { kx.beginPath(); kx.moveTo(x + r, y); kx.arcTo(x + w, y, x + w, y + h, r); kx.arcTo(x + w, y + h, x, y + h, r); kx.arcTo(x, y + h, x, y, r); kx.arcTo(x, y, x + w, y, r); kx.closePath(); }
  function drawSpecial() {
    var W = 1080, H = 1080, m = itemById($("ks-item").value);
    var g = kx.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#f39a3d"); g.addColorStop(1, "#b8460b");
    kx.fillStyle = g; kx.fillRect(0, 0, W, H);
    kx.fillStyle = "rgba(255,255,255,.08)";
    for (var i = 0; i < 9; i++) { kx.beginPath(); kx.arc((i * 211) % W, (i * 337) % H, 60 + (i * 29) % 90, 0, 7); kx.fill(); }
    kx.direction = "rtl"; kx.textAlign = "center"; kx.textBaseline = "middle";
    // فوق: لوغو واسم
    if (logo.complete && logo.naturalWidth) { kx.save(); rr(W - 190, 50, 130, 130, 28); kx.clip(); kx.drawImage(logo, W - 190, 50, 130, 130); kx.restore(); }
    kx.textAlign = "right"; kx.fillStyle = "#fff"; kx.font = "800 54px Cairo, sans-serif"; kx.fillText("Salah Group", W - 220, 95);
    kx.fillStyle = "#ffe2b8"; kx.font = "700 38px Cairo, sans-serif"; kx.fillText("مطبخ 🍽️", W - 220, 148);
    kx.textAlign = "center";
    // شارة صنف اليوم
    kx.fillStyle = "#fff"; rr(W / 2 - 220, 230, 440, 90, 45); kx.fill();
    kx.fillStyle = "#b8460b"; kx.font = "900 52px Cairo, sans-serif"; kx.fillText("⭐ صنف اليوم", W / 2, 277);
    // الصورة (إذا في)
    var top = 360;
    if (photo) {
      var pw = 760, ph = 400, px = (W - pw) / 2;
      kx.save(); rr(px, top, pw, ph, 40); kx.clip();
      var k = Math.max(pw / photo.width, ph / photo.height);
      kx.drawImage(photo, px + (pw - photo.width * k) / 2, top + (ph - photo.height * k) / 2, photo.width * k, photo.height * k);
      kx.restore();
      kx.strokeStyle = "#fff"; kx.lineWidth = 10; rr(px, top, pw, ph, 40); kx.stroke();
      top += ph + 40;
    } else {
      kx.font = "220px 'Segoe UI Emoji', sans-serif"; kx.fillText("🍲", W / 2, top + 150); top += 330;
    }
    var name = m ? m.name : "اختار صنف";
    var size = 110; kx.font = "900 " + size + "px Cairo, sans-serif";
    while (kx.measureText(name).width > W - 140 && size > 50) { size -= 6; kx.font = "900 " + size + "px Cairo, sans-serif"; }
    kx.fillStyle = "#fff"; kx.fillText(name, W / 2, top + 40);
    if (m) {
      kx.fillStyle = "#2b0d00"; rr(W / 2 - 260, top + 110, 520, 100, 50); kx.fill();
      kx.fillStyle = "#ffd34d"; kx.font = "900 56px Cairo, sans-serif";
      kx.fillText("⁦" + money(m.price, m.currency) + "⁩ / " + m.unit, W / 2, top + 162);
    }
    kx.fillStyle = "#fff"; kx.font = "800 40px Cairo, sans-serif";
    kx.fillText("📲 اطلب على واتساب: ⁦" + SG.SHOP.phone.replace(/(\d{2})(\d{3})(\d{3})/, "$1 $2 $3") + "⁩", W / 2, H - 60);
    $("ks-caption").value = m
      ? "⭐ صنف اليوم من Salah Group مطبخ ⭐\n\n🍽️ " + m.name + (m.note ? " (" + m.note + ")" : "") + "\n💰 " + money(m.price, m.currency) + " / " + m.unit +
        "\n\nاحجز صحنك قبل ما يخلص 😋\n📲 واتساب: " + SG.SHOP.phone + "\n\n#SalahGroup #مطبخ #أكل_بيتي #لبنان"
      : "";
  }
  $("ks-item").addEventListener("change", drawSpecial);
  $("ks-photo").addEventListener("change", function () {
    var f = $("ks-photo").files[0];
    if (!f) { photo = null; drawSpecial(); return; }
    var img = new Image();
    img.onload = function () { photo = img; drawSpecial(); };
    img.src = URL.createObjectURL(f);
  });
  function fileName() { var m = itemById($("ks-item").value); return "salah-group-kitchen-" + (m ? m.id : "today") + ".png"; }
  $("ks-download").addEventListener("click", function () {
    ks.toBlob(function (b) {
      if (!b) return;
      var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = fileName();
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      SG.toast("نزلت الصورة ✓");
    }, "image/png");
  });
  try { if (navigator.canShare && navigator.canShare({ files: [new File([""], "x.png", { type: "image/png" })] })) $("ks-share").hidden = false; } catch (e) {}
  $("ks-share").addEventListener("click", function () {
    ks.toBlob(function (b) { navigator.share({ files: [new File([b], fileName(), { type: "image/png" })] }).catch(function () {}); }, "image/png");
  });

  // ================= الكل =================
  function refresh() {
    renderMenu();
    fillItems($("kc-item"), true);
    fillItems($("ks-item"), true);
    if (!$("kc-rows").children.length) loadCost();
    renderOrders();
    drawSpecial();
  }
  var fontsReady = document.fonts && document.fonts.load ? document.fonts.load("900 40px Cairo").catch(function () {}) : Promise.resolve();
  fontsReady.then(drawSpecial);
  refresh();

  // للمدير
  window.SGKitchen = {
    menu: menu, orders: orders, refresh: refresh, money: money, toLBP: toLBP, totalText: totalText, totalOf: totalOf, iso: iso,
    addItem: function (d) { var l = menu(); var it = Object.assign({ id: uid(), available: true, created: Date.now(), unit: "صحن", note: "" }, d); l.push(it); storeSet(MENU, l); refresh(); return it; },
    setItem: function (id, fn) { var l = menu(); l.forEach(function (m) { if (m.id === id) fn(m); }); storeSet(MENU, l); refresh(); },
    addOrder: function (o) { var l = orders(); var it = Object.assign({ id: uid(), status: "new", paid: false, created: Date.now(), note: "", phone: "" }, o); l.unshift(it); storeSet(ORDERS, l); refresh(); return it; },
    setOrder: function (id, fn) { setOrder(id, fn); }
  };
})();
