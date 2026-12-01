// دفتر الزبائن والديون: مين عليه دين وقديش، مع حركات الدين والدفع
// كل شي محفوظ عالتلفون (localStorage). ليرة ودولار كل واحد لحالو.
(function () {
  "use strict";

  var $ = SG.$;
  var KEY = "sg_customers";
  var current = null;     // id الزبون المفتوح
  var filter = "debt";    // debt = عليهن دين، all = الكل
  var entryType = "debt"; // debt = دين جديد، pay = دفعة
  var editing = null;     // id الزبون يلي عم نعدّلو (null = زبون جديد)

  // ---------- التخزين ----------
  function load() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); }
    catch (e) { SG.toast("ما زبط الحفظ: الذاكرة مليانة"); }
  }
  function find(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ---------- الحساب ----------
  // الرصيد: الدين ناقص الدفعات، لكل عملة لحالها. موجب = عليه، سالب = إلو
  function balance(c) {
    var b = { LBP: 0, USD: 0 };
    (c.entries || []).forEach(function (x) {
      var cur = x.currency === "USD" ? "USD" : "LBP";
      b[cur] += x.type === "pay" ? -x.amount : x.amount;
    });
    // تصحيح كسور الدولار
    b.USD = Math.round(b.USD * 100) / 100;
    return b;
  }
  function owes(c) {
    var b = balance(c);
    return b.LBP > 0 || b.USD > 0;
  }

  function money(n, cur) {
    return SG.formatPrice({ price: Math.abs(n), currency: cur });
  }

  // "500,000 ل.ل. + 10$" أو "" إذا ما في شي
  function balanceText(b) {
    var parts = [];
    if (b.LBP) parts.push(money(b.LBP, "LBP"));
    if (b.USD) parts.push(money(b.USD, "USD"));
    return parts.join(" + ");
  }

  function lastActivity(c) {
    var t = c.created || 0;
    (c.entries || []).forEach(function (x) { if (x.t > t) t = x.t; });
    return t;
  }

  function dateText(t) {
    var d = new Date(t);
    var time = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
    return d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear() + " " + time;
  }

  // ---------- اللائحة ----------
  function norm(s) {
    return SG.toLatinDigits(String(s || "")).toLowerCase()
      .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();
  }

  function renderStats(list) {
    var total = { LBP: 0, USD: 0 }, n = 0;
    list.forEach(function (c) {
      var b = balance(c);
      if (b.LBP > 0) total.LBP += b.LBP;
      if (b.USD > 0) total.USD += b.USD;
      if (b.LBP > 0 || b.USD > 0) n++;
    });
    var stats = $("cust-stats");
    stats.textContent = "";
    [["ديون بالليرة", total.LBP ? money(total.LBP, "LBP") : "0"],
     ["ديون بالدولار", total.USD ? money(total.USD, "USD") : "0"],
     ["عليهن دين", n + " من " + list.length]].forEach(function (s) {
      var box = el("div");
      box.appendChild(el("b", null, s[1]));
      box.appendChild(el("span", null, s[0]));
      stats.appendChild(box);
    });
    $("count-customers").textContent = n ? n + " مديون" : "";
  }

  function renderList() {
    var list = load();
    renderStats(list);

    var q = norm($("cust-search").value);
    var shown = list.filter(function (c) {
      if (filter === "debt" && !owes(c)) return false;
      if (!q) return true;
      return norm(c.name + " " + (c.phone || "") + " " + (c.note || "")).indexOf(q) >= 0;
    });
    // المديونين أول، وبعدين آخر حركة
    shown.sort(function (a, b) {
      return (owes(b) - owes(a)) || (lastActivity(b) - lastActivity(a));
    });

    var ul = $("cust-list");
    ul.textContent = "";
    shown.forEach(function (c) {
      var li = el("li");
      var btn = el("button", "cust-item");
      btn.type = "button";
      var info = el("span", "cust-info");
      info.appendChild(el("b", null, c.name));
      if (c.phone || c.note) info.appendChild(el("span", "muted", [c.phone, c.note].filter(Boolean).join(" · ")));
      btn.appendChild(info);
      var b = balance(c);
      var txt = balanceText({ LBP: Math.max(b.LBP, 0), USD: Math.max(b.USD, 0) });
      btn.appendChild(el("span", txt ? "cust-bal owes" : "cust-bal clear", txt || "خالص ✓"));
      btn.addEventListener("click", function () { openCustomer(c.id); });
      li.appendChild(btn);
      ul.appendChild(li);
    });

    $("cust-empty").textContent = shown.length ? "" :
      !list.length ? "لسا ما زدت ولا زبون. اكبس \"زبون جديد\"." :
      q ? "ما لقينا حدا بهالاسم أو الرقم." :
      filter === "debt" ? "ما حدا عليه دين 👌" : "";
  }

  $("cust-search").addEventListener("input", renderList);
  document.querySelectorAll("[data-cfilter]").forEach(function (b) {
    b.addEventListener("click", function () {
      filter = b.getAttribute("data-cfilter");
      document.querySelectorAll("[data-cfilter]").forEach(function (x) {
        x.setAttribute("aria-pressed", x === b ? "true" : "false");
      });
      renderList();
    });
  });

  // ---------- زبون جديد / تعديل ----------
  function showErr(input, msg) {
    var err = $("cust-err");
    err.textContent = msg || "";
    err.hidden = !msg;
    if (input) input.classList.toggle("bad", !!msg);
  }

  function openForm(c) {
    editing = c ? c.id : null;
    $("cust-form-title").textContent = c ? "عدّل الزبون" : "زبون جديد";
    $("cust-name").value = c ? c.name : "";
    $("cust-phone").value = c ? (c.phone || "") : "";
    $("cust-note").value = c ? (c.note || "") : "";
    showErr(null, "");
    $("cust-home").hidden = false;
    $("cust-view").hidden = true;
    $("cust-form").hidden = false;
    $("cust-name").focus();
  }

  function closeForm() {
    $("cust-form").hidden = true;
    editing = null;
  }

  $("cust-new-btn").addEventListener("click", function () { openForm(null); });
  $("cust-cancel").addEventListener("click", function () {
    var back = editing;
    closeForm();
    if (back) openCustomer(back);
  });

  $("cust-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("cust-name").value.trim();
    if (!name) { showErr($("cust-name"), "اكتب اسم الزبون."); $("cust-name").focus(); return; }
    $("cust-name").classList.remove("bad");

    var rawPhone = $("cust-phone").value.trim();
    var phone = "";
    if (rawPhone) {
      phone = SG.normalizeNumber(rawPhone);
      if (!phone) { showErr($("cust-phone"), SG.numberError(rawPhone)); $("cust-phone").focus(); return; }
    }
    $("cust-phone").classList.remove("bad");

    var list = load();
    var same = list.filter(function (c) { return phone && c.phone === phone && c.id !== editing; })[0];
    if (same) { showErr($("cust-phone"), "هالرقم محفوظ للزبون \"" + same.name + "\"."); return; }
    showErr(null, "");

    var id;
    if (editing) {
      var c = find(list, editing);
      c.name = name; c.phone = phone; c.note = $("cust-note").value.trim();
      id = c.id;
    } else {
      id = uid();
      list.push({ id: id, name: name, phone: phone, note: $("cust-note").value.trim(), created: Date.now(), entries: [] });
    }
    save(list);
    closeForm();
    SG.toast("انحفظ ✓");
    openCustomer(id);
  });

  // ---------- صفحة الزبون ----------
  function openCustomer(id) {
    var c = find(load(), id);
    if (!c) { showHome(); return; }
    current = id;
    $("cust-home").hidden = true;
    $("cust-view").hidden = false;
    renderCustomer();
    window.scrollTo({ top: $("desk-customers").offsetTop - 10, behavior: "smooth" });
  }

  function showHome() {
    current = null;
    $("cust-view").hidden = true;
    $("cust-home").hidden = false;
    renderList();
  }
  $("cust-back").addEventListener("click", showHome);

  function remindText(c, b) {
    var t = balanceText({ LBP: Math.max(b.LBP, 0), USD: Math.max(b.USD, 0) });
    return "مرحبا " + c.name + " 👋\n" +
      "تذكير صغير من " + SG.SHOP.name + ": الحساب يلي عليك " + t + ".\n" +
      "وقت ما بيناسبك 🙏";
  }

  function renderCustomer() {
    var c = find(load(), current);
    if (!c) { showHome(); return; }
    $("cv-name").textContent = c.name;
    $("cv-sub").textContent = [c.phone, c.note].filter(Boolean).join(" · ");
    $("cv-sub").hidden = !(c.phone || c.note);

    var b = balance(c);
    var box = $("cv-balance");
    box.textContent = "";
    var on = { LBP: Math.max(b.LBP, 0), USD: Math.max(b.USD, 0) };
    var credit = { LBP: Math.max(-b.LBP, 0), USD: Math.max(-b.USD, 0) };
    if (balanceText(on)) {
      box.className = "balance owes";
      box.appendChild(el("span", null, "عليه"));
      box.appendChild(el("b", null, balanceText(on)));
    } else {
      box.className = "balance clear";
      box.appendChild(el("b", null, "خالص ✓"));
    }
    if (balanceText(credit)) box.appendChild(el("span", "credit", "وإلو عندك " + balanceText(credit)));

    var hasDebt = !!balanceText(on);
    $("cv-remind").hidden = !(c.phone && hasDebt);
    if (c.phone) {
      $("cv-remind").href = "https://wa.me/961" + c.phone.replace(/^0/, "") + "?text=" + encodeURIComponent(remindText(c, b));
      $("cv-call").href = "tel:+961" + c.phone.replace(/^0/, "");
    }
    $("cv-call").hidden = !c.phone;

    // الحركات (الأحدث أول)
    var ul = $("entry-list");
    ul.textContent = "";
    var entries = (c.entries || []).slice().sort(function (x, y) { return y.t - x.t; });
    entries.forEach(function (x) {
      var li = el("li", "entry " + (x.type === "pay" ? "pay" : "debt"));
      var info = el("div", "entry-info");
      info.appendChild(el("b", null, (x.type === "pay" ? "دفع " : "دين ") + money(x.amount, x.currency)));
      info.appendChild(el("span", "muted", (x.note ? x.note + " · " : "") + dateText(x.t)));
      li.appendChild(info);
      var del = el("button", "task-del", "×");
      del.type = "button";
      del.setAttribute("aria-label", "امحي الحركة");
      del.addEventListener("click", function () {
        if (!confirm("بدك تمحي هالحركة؟ (" + (x.type === "pay" ? "دفع " : "دين ") + money(x.amount, x.currency) + ")")) return;
        var list = load();
        var cc = find(list, current);
        cc.entries = cc.entries.filter(function (y) { return y.id !== x.id; });
        save(list);
        renderCustomer();
      });
      li.appendChild(del);
      ul.appendChild(li);
    });
    $("entry-empty").hidden = entries.length > 0;

    // يوشيرات هالزبون من سجل المكتب
    var log = [];
    try { log = JSON.parse(localStorage.getItem("ushare_log") || "[]"); } catch (e) {}
    var mine = c.phone ? log.filter(function (x) { return x.client === c.phone; }) : [];
    var us = $("cv-ushare");
    us.textContent = "";
    mine.slice(0, 20).forEach(function (x) {
      var li = el("li", "entry");
      var info = el("div", "entry-info");
      info.appendChild(el("b", null, x.type === "act" ? "تفعيل " + x.gb + " جيجا" : "إلغاء يوشير قديم"));
      info.appendChild(el("span", "muted", dateText(x.t)));
      li.appendChild(info);
      if (x.type === "act") {
        var add = el("button", "btn btn-outline btn-sm", "سجّلو دين");
        add.type = "button";
        add.addEventListener("click", function () {
          setType("debt");
          $("entry-note").value = "يوشير " + x.gb + " جيجا";
          $("entry-amount").focus();
          $("entry-form").scrollIntoView({ behavior: "smooth", block: "center" });
        });
        li.appendChild(add);
      }
      us.appendChild(li);
    });
    $("cv-ushare-box").hidden = !mine.length;
  }

  // ---------- دين / دفعة ----------
  function setType(t) {
    entryType = t;
    $("entry-debt").setAttribute("aria-pressed", t === "debt" ? "true" : "false");
    $("entry-pay").setAttribute("aria-pressed", t === "pay" ? "true" : "false");
    $("entry-submit").textContent = t === "pay" ? "سجّل الدفعة" : "سجّل الدين";
    $("entry-form").classList.toggle("pay-mode", t === "pay");
    $("entry-note").placeholder = t === "pay" ? "مثلاً: دفع كاش" : "مثلاً: يوشير 22 جيجا";
  }
  $("entry-debt").addEventListener("click", function () { setType("debt"); });
  $("entry-pay").addEventListener("click", function () { setType("pay"); });

  $("entry-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var input = $("entry-amount");
    var err = $("entry-err");
    var amount = SG.parsePrice(SG.toLatinDigits(input.value).replace(/[٫]/g, "."));
    var cur = $("entry-cur").value === "USD" ? "USD" : "LBP";
    var msg = "";
    if (!amount) msg = "اكتب المبلغ، مثلاً 500000 أو 10.";
    else if (cur === "LBP" && amount < 1000) msg = "المبلغ صغير كتير بالليرة. إذا قصدك دولار، غيّر العملة لـ $.";
    else if (cur === "USD" && amount > 100000) msg = "المبلغ كبير كتير بالدولار. إذا قصدك ليرة، غيّر العملة لـ ل.ل.";
    err.textContent = msg;
    err.hidden = !msg;
    input.classList.toggle("bad", !!msg);
    if (msg) { input.focus(); return; }

    var list = load();
    var c = find(list, current);
    if (!c) return;
    c.entries = c.entries || [];
    c.entries.push({
      id: uid(), t: Date.now(), type: entryType, amount: amount, currency: cur,
      note: $("entry-note").value.trim()
    });
    save(list);
    input.value = "";
    $("entry-note").value = "";
    SG.toast(entryType === "pay" ? "انسجلت الدفعة ✓" : "انسجل الدين ✓");
    renderCustomer();
  });

  // ---------- تعديل ومحي ----------
  $("cv-edit").addEventListener("click", function () {
    var c = find(load(), current);
    if (c) openForm(c);
  });

  $("cv-delete").addEventListener("click", function () {
    var list = load();
    var c = find(list, current);
    if (!c) return;
    var b = balanceText(balance(c));
    if (!confirm("بدك تمحي \"" + c.name + "\" وكل حركاتو؟" + (b ? "\nانتبه: الحساب فيه " + b + "." : "") + "\nما فيك ترجّعو.")) return;
    save(list.filter(function (x) { return x.id !== c.id; }));
    SG.toast("انمحى");
    showHome();
  });

  // ---------- البداية ----------
  document.querySelectorAll('[data-desk="customers"]').forEach(function (d) {
    d.addEventListener("click", function () { if (!current) renderList(); });
  });
  // تغيّر الدفتر من صفحة تانية مفتوحة
  window.addEventListener("storage", function (e) {
    if (e.key !== KEY) return;
    if (current) renderCustomer(); else renderList();
  });

  setType("debt");
  renderList();

  // للمدير: بيرجع يرسم الدفتر بعد ما يغيّر شي
  window.SGCustomers = {
    refresh: function () { if (current) renderCustomer(); else renderList(); },
    balance: balance,
    balanceText: balanceText
  };
})();
