// 🏢 مشهد المكتب: موظفين مرسومين قاعدين عطاولاتن، والمدير بالنص عم يعطي أوامر.
// كل شي SVG مرسوم بالكود (بلا صور)، وبيتحط جوّا أزرار المكاتب نفسها، فالكبسات بتضل متل ما هي.
(function () {
  var NS = "http://www.w3.org/2000/svg";

  // ================= الموظفين =================
  // skin: لون البشرة، hair: لون الشعر، style: شكل الشعر، shirt: لون القميص، prop: الغرض عالطاولة
  var STAFF = {
    ushare:    { skin: "#e0ac69", hair: "#2b1d14", style: "short",  shirt: "#e2001a", prop: "router" },
    customers: { skin: "#f1c27d", hair: "#4a2c17", style: "long",   shirt: "#2f6fb0", prop: "book" },
    tasks:     { skin: "#c68642", hair: "#1a1a1a", style: "curly",  shirt: "#1f9d55", prop: "clipboard" },
    replies:   { skin: "#ffdbac", hair: "#6b4a8a", style: "hijab",  shirt: "#7a4fb0", prop: "chat" },
    marketing: { skin: "#e8b27d", hair: "#5a3a1a", style: "beard",  shirt: "#f08a00", prop: "megaphone" },
    social:    { skin: "#f3cfa7", hair: "#8a4b1f", style: "bun",    shirt: "#d63384", prop: "phone" },
    video:     { skin: "#a86b3c", hair: "#111111", style: "cap",    shirt: "#333a48", prop: "camera" },
    check:     { skin: "#f1c27d", hair: "#3a2a1a", style: "glasses",shirt: "#0f8b8d", prop: "magnifier" },
    report:    { skin: "#d9a066", hair: "#2a2a2a", style: "long",   shirt: "#8a1030", prop: "chart" }
  };

  function hairBack(s) {
    if (s.style === "long") return '<path d="M47.5 37 q0-14 12.5-14 q12.5 0 12.5 14 v17 h-25z" fill="' + s.hair + '"/>';
    if (s.style === "hijab") return '<path d="M46 41 q0-18 14-18 q14 0 14 18 q0 10-3 14 h-22 q-3-4-3-14z" fill="' + s.hair + '"/>';
    if (s.style === "bun") return '<circle cx="60" cy="24" r="5.5" fill="' + s.hair + '"/>';
    return "";
  }
  function hairFront(s) {
    var h = s.hair;
    switch (s.style) {
      case "hijab":
        return '<path d="M49 36 q2-9 11-9 q9 0 11 9 q-4-4-11-4 q-7 0-11 4z" fill="' + h + '"/>';
      case "curly":
        return '<g fill="' + h + '"><circle cx="52" cy="31" r="4.5"/><circle cx="57" cy="27.5" r="4.8"/><circle cx="63" cy="27.5" r="4.8"/><circle cx="68" cy="31" r="4.5"/><circle cx="50.5" cy="35.5" r="3"/><circle cx="69.5" cy="35.5" r="3"/></g>';
      case "cap":
        return '<path d="M49 35 q0-11 11-11 q11 0 11 11z" fill="' + s.shirt + '"/><rect x="47" y="33" width="20" height="3.2" rx="1.6" fill="' + s.shirt + '"/>';
      case "beard":
        return '<path d="M49.5 36 q0-12 10.5-12 q10.5 0 10.5 12 q-3-6-10.5-6.5 q-7.5 .5-10.5 6.5z" fill="' + h + '"/>' +
          '<path d="M50 40 q1 9 10 9.5 q9-.5 10-9.5 q-2 4-4 4.5 q-3-1.5-6-1.5 q-3 0-6 1.5 q-2-.5-4-4.5z" fill="' + h + '"/>';
      default:
        return '<path d="M49.5 37 q0-13 10.5-13 q10.5 0 10.5 13 q-3-6.5-10.5-7 q-7.5 .5-10.5 7z" fill="' + h + '"/>';
    }
  }
  function face(s) {
    var glasses = s.style === "glasses"
      ? '<g fill="none" stroke="#222" stroke-width="1.1"><circle cx="56.3" cy="38.6" r="2.9"/><circle cx="63.7" cy="38.6" r="2.9"/><path d="M59.2 38.6h1.6"/></g>' : "";
    var mouth = s.style === "beard" ? "" : '<path d="M57.2 43 q2.8 2.2 5.6 0" stroke="#7a3b2e" stroke-width="1.1" fill="none" stroke-linecap="round"/>';
    return '<g class="eyes" fill="#2b1d14"><circle cx="56.3" cy="38.6" r="1.25"/><circle cx="63.7" cy="38.6" r="1.25"/></g>' +
      '<circle cx="53" cy="42" r="1.6" fill="#e8846b" opacity=".35"/><circle cx="67" cy="42" r="1.6" fill="#e8846b" opacity=".35"/>' +
      mouth + glasses;
  }

  function prop(p) {
    switch (p) {
      case "router":
        return '<g transform="translate(88 0)"><rect x="0" y="60" width="20" height="8" rx="2" fill="#2d2f36"/>' +
          '<rect x="3" y="49" width="1.6" height="12" rx=".8" fill="#2d2f36"/><rect x="15.4" y="49" width="1.6" height="12" rx=".8" fill="#2d2f36"/>' +
          '<circle cx="5" cy="64" r="1" fill="#3ddc84"/><circle cx="9" cy="64" r="1" fill="#3ddc84"/>' +
          '<g class="waves" fill="none" stroke="#e2001a" stroke-width="1.4" stroke-linecap="round"><path d="M6 46 q4-4 8 0"/><path d="M3 42.5 q7-6.5 14 0"/></g></g>';
      case "book":
        return '<g transform="translate(10 0)"><path d="M0 67 l2-9 h10 l2 9z" fill="#fff8ec" stroke="#b08a5a" stroke-width=".6"/>' +
          '<path d="M12 67 l2-9 h10 l2 9z" fill="#fff8ec" stroke="#b08a5a" stroke-width=".6"/>' +
          '<path d="M3 61h7M3 63.5h6M15 61h7M15 63.5h5" stroke="#8a1030" stroke-width=".7"/><rect x="12.4" y="57" width="1.3" height="10.5" fill="#8a1030"/></g>';
      case "clipboard":
        return '<g transform="translate(90 0)"><rect x="0" y="50" width="15" height="18" rx="1.5" fill="#a86f3c"/><rect x="2" y="52.5" width="11" height="14" fill="#fff"/>' +
          '<rect x="4.5" y="48.5" width="6" height="3.2" rx="1" fill="#555"/><path d="M3.8 56l1.2 1.2 2-2M3.8 60l1.2 1.2 2-2" stroke="#1f9d55" stroke-width=".9" fill="none"/>' +
          '<path d="M8 56.5h3.5M8 60.5h3.5M4 64h7" stroke="#999" stroke-width=".8"/></g>';
      case "chat":
        return '<g class="float"><path d="M88 44 h18 a3 3 0 0 1 3 3 v8 a3 3 0 0 1 -3 3 h-11 l-4 4 v-4 h-3 a3 3 0 0 1 -3 -3 v-8 a3 3 0 0 1 3 -3z" fill="#1f9d55"/>' +
          '<circle cx="92" cy="51" r="1.2" fill="#fff"/><circle cx="97" cy="51" r="1.2" fill="#fff"/><circle cx="102" cy="51" r="1.2" fill="#fff"/></g>';
      case "megaphone":
        return '<g transform="translate(86 0)"><path d="M2 58 l14-7 v16 l-14-6z" fill="#f08a00"/><rect x="0" y="57.5" width="4" height="5" rx="1" fill="#c26a00"/>' +
          '<rect x="4" y="62" width="2.4" height="6" rx="1" fill="#555"/><g class="waves" stroke="#f08a00" stroke-width="1.2" fill="none" stroke-linecap="round"><path d="M19 55 q3 4 0 8"/><path d="M22 52.5 q5 6.5 0 13"/></g></g>';
      case "phone":
        return '<g transform="translate(92 0)"><rect x="0" y="50" width="11" height="18" rx="2" fill="#1c1c22"/><rect x="1.2" y="52" width="8.6" height="13" rx="1" fill="#3b5998"/>' +
          '<path d="M3 56h5M3 58.5h4" stroke="#fff" stroke-width=".9"/><circle class="ping" cx="10" cy="51" r="2.3" fill="#e2001a"/></g>';
      case "camera":
        return '<g transform="translate(86 0)"><rect x="0" y="54" width="18" height="12" rx="2" fill="#2d2f36"/><rect x="4" y="51.5" width="7" height="3" rx="1" fill="#2d2f36"/>' +
          '<circle cx="9" cy="60" r="4.2" fill="#555"/><circle cx="9" cy="60" r="2.4" fill="#8ab4f8"/><circle class="rec" cx="15.5" cy="56.5" r="1.3" fill="#e2001a"/>' +
          '<path d="M9 66 v2" stroke="#2d2f36" stroke-width="2"/></g>';
      case "magnifier":
        return '<g transform="translate(90 0)" class="float"><circle cx="8" cy="54" r="6" fill="#cfe8ff" stroke="#3a3a44" stroke-width="2.2"/>' +
          '<path d="M12.3 58.3 l5 5" stroke="#8a5529" stroke-width="3.2" stroke-linecap="round"/></g>';
      case "chart":
        return '<g transform="translate(10 0)"><rect x="0" y="48" width="22" height="16" rx="1.5" fill="#1c1c22"/><rect x="1.5" y="49.5" width="19" height="13" fill="#fff"/>' +
          '<rect x="4" y="57" width="3" height="4" fill="#e2001a"/><rect x="9" y="54" width="3" height="7" fill="#c9a15a"/><rect x="14" y="51.5" width="3" height="9.5" fill="#1f9d55"/>' +
          '<rect x="9" y="64" width="4" height="4" fill="#1c1c22"/></g>';
    }
    return "";
  }

  function employee(name) {
    var s = STAFF[name];
    return '<svg class="art" viewBox="4 16 112 80" aria-hidden="true" focusable="false">' +
      // الكرسي ورا الموظف
      '<rect x="39" y="30" width="42" height="44" rx="10" fill="#3b3f4a"/><rect x="42" y="33" width="36" height="12" rx="6" fill="#4a4f5c"/>' +
      '<g class="person">' + hairBack(s) +
      '<rect x="56" y="45" width="8" height="7" fill="' + s.skin + '"/>' +
      '<path d="M41 72 v-11 q0-11 11-12 h16 q11 1 11 12 v11z" fill="' + s.shirt + '"/>' +
      '<path d="M56 49 l4 5 l4-5" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.2"/>' +
      '<circle cx="60" cy="37" r="10.5" fill="' + s.skin + '"/>' + hairFront(s) + face(s) +
      '</g>' +
      // الإيدين عالكيبورد
      '<g class="arm-l"><path d="M44 57 q-5 6 -3 11" stroke="' + s.shirt + '" stroke-width="6.5" stroke-linecap="round" fill="none"/><circle cx="42" cy="68" r="3.2" fill="' + s.skin + '"/></g>' +
      '<g class="arm-r"><path d="M76 57 q5 6 3 11" stroke="' + s.shirt + '" stroke-width="6.5" stroke-linecap="round" fill="none"/><circle cx="78" cy="68" r="3.2" fill="' + s.skin + '"/></g>' +
      // اللابتوب (منشوف ضهرو)
      '<path d="M47 68.5 l3.2-12.5 h19.6 l3.2 12.5z" fill="#c9ccd4"/><circle cx="60" cy="62" r="1.8" fill="#e6c587"/>' +
      prop(s.prop) +
      // الطاولة
      '<rect x="4" y="68" width="112" height="7" rx="2.5" fill="#deaa72"/><rect x="4" y="68" width="112" height="2" rx="1" fill="#f0c58f"/>' +
      '<rect x="9" y="75" width="102" height="19" rx="2" fill="#a86f3c"/><rect x="70" y="79" width="36" height="11" rx="1.5" fill="#94602f"/>' +
      '<rect x="85" y="83.5" width="6" height="1.8" rx=".9" fill="#e6c587"/>' +
      '</svg>';
  }

  // ================= المدير =================
  function boss() {
    return '<svg class="art" viewBox="0 0 120 200" aria-hidden="true" focusable="false">' +
      '<ellipse cx="60" cy="178" rx="58" ry="20" fill="#c9a15a" opacity=".35"/><ellipse cx="60" cy="178" rx="50" ry="15" fill="none" stroke="#c9a15a" stroke-width="1.5" opacity=".7"/>' +
      // كرسي جلد كبير
      '<rect x="32" y="66" width="56" height="80" rx="14" fill="#2b0010"/><rect x="38" y="72" width="44" height="22" rx="10" fill="#4a0a1e"/>' +
      '<g class="boss-person">' +
      // جسم بالبدلة
      '<rect x="55" y="93" width="10" height="9" fill="#e0ac69"/>' +
      '<path d="M34 150 v-30 q0-18 17-20 h18 q17 2 17 20 v30z" fill="#1f2a44"/>' +
      '<path d="M52 100 l8 18 l8-18z" fill="#fff"/><path d="M58.3 103 h3.4 l1.2 3 -2.9 14 -2.9-14z" fill="#c8102e"/>' +
      '<path d="M51 100 l9 20 -6 -1 -7 -14z M69 100 l-9 20 6 -1 7 -14z" fill="#18213a"/>' +
      '<rect x="71" y="112" width="7" height="2.5" rx="1" fill="#fff" opacity=".85"/>' +
      // الإيد اليمين عالطاولة
      '<path d="M80 110 q8 14 2 32" stroke="#1f2a44" stroke-width="10" stroke-linecap="round" fill="none"/><circle cx="81" cy="143" r="4.6" fill="#e0ac69"/>' +
      // الإيد يلي عم تأشّر (بتتحرّك)
      '<g class="boss-arm"><path d="M40 110 q-12 -6 -16 -24" stroke="#1f2a44" stroke-width="10" stroke-linecap="round" fill="none"/>' +
      '<circle cx="23.5" cy="83" r="4.8" fill="#e0ac69"/><rect x="21.6" y="72" width="3.4" height="10" rx="1.7" fill="#e0ac69"/></g>' +
      // الراس
      '<circle cx="60" cy="78" r="15" fill="#e0ac69"/>' +
      '<path d="M45 77 q0-18 15-18 q15 0 15 18 q-2-9-8-10.5 q-7 3-16 1 q-5 3-6 9.5z" fill="#2b1d14"/>' +
      '<path d="M45.6 79 q-1.5 0-1.5 3 q0 3 2 3.2z M74.4 79 q1.5 0 1.5 3 q0 3-2 3.2z" fill="#d49a5c"/>' +
      '<path d="M52 73.5 q3-1.6 5.5 0 M62.5 73.5 q2.5-1.6 5.5 0" stroke="#2b1d14" stroke-width="1.3" fill="none" stroke-linecap="round"/>' +
      '<g class="eyes" fill="#2b1d14"><circle cx="54.5" cy="78" r="1.6"/><circle cx="65.5" cy="78" r="1.6"/></g>' +
      '<path d="M52 85 q8 4.5 16 0 q-1 5 -8 7 q-7-2 -8-7z" fill="#2b1d14" opacity=".85"/>' +
      '<ellipse class="mouth" cx="60" cy="86.5" rx="3" ry="1.6" fill="#7a2a22"/>' +
      '</g>' +
      // الطاولة الكبيرة
      '<rect x="2" y="140" width="116" height="10" rx="3" fill="#6b1a2a"/><rect x="2" y="140" width="116" height="2.5" rx="1.2" fill="#9a2a40"/>' +
      '<rect x="7" y="150" width="106" height="40" rx="3" fill="#4a0014"/><rect x="7" y="150" width="106" height="40" rx="3" fill="none" stroke="#c9a15a" stroke-width="1.2"/>' +
      '<rect x="36" y="158" width="48" height="14" rx="2" fill="#c9a15a"/>' +
      '<text x="60" y="168.5" text-anchor="middle" font-size="9" font-weight="800" fill="#2b0010" font-family="Cairo, sans-serif">المدير</text>' +
      // عالطاولة: لابتوب وفنجان قهوة
      '<path d="M50 140.5 l3-11 h14 l3 11z" fill="#c9ccd4"/><circle cx="60" cy="135" r="1.5" fill="#e6c587"/>' +
      '<rect x="12" y="131" width="9" height="9.5" rx="1.5" fill="#fff"/><path d="M21 133.5 q4 0 4 3 q0 3-4 3" stroke="#fff" stroke-width="1.4" fill="none"/>' +
      '<g class="steam" stroke="#bbb" stroke-width="1" fill="none" stroke-linecap="round"><path d="M14.5 128 q-2-3 0-6"/><path d="M18.5 128 q-2-3 0-6"/></g>' +
      '<rect x="96" y="133" width="12" height="7.5" rx="1" fill="#1c1c22"/><rect x="97.2" y="134.2" width="9.6" height="5" rx=".5" fill="#3ddc84"/>' +
      '</svg>';
  }

  function door() {
    return '<svg class="art" viewBox="0 0 120 96" aria-hidden="true" focusable="false">' +
      '<rect x="30" y="4" width="60" height="90" rx="3" fill="#3a2414"/><rect x="34" y="8" width="52" height="86" rx="2" fill="#7a4a28"/>' +
      '<rect x="40" y="14" width="40" height="30" rx="2" fill="none" stroke="#5f381c" stroke-width="2"/><rect x="40" y="52" width="40" height="34" rx="2" fill="none" stroke="#5f381c" stroke-width="2"/>' +
      '<circle cx="44" cy="52" r="3" fill="#e6c587"/>' +
      '<rect x="44" y="20" width="32" height="12" rx="2" fill="#fff8ec"/><text x="60" y="29" text-anchor="middle" font-size="7.5" font-weight="800" fill="#7a0c28" font-family="Cairo, sans-serif">مفتوح</text>' +
      '</svg>';
  }

  // ================= الحيط فوق =================
  function wall() {
    return '<svg viewBox="0 0 360 56" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
      '<rect width="360" height="56" fill="#f6efe4"/><rect y="50" width="360" height="6" fill="#c9a15a"/>' +
      // الشباك
      '<rect x="26" y="8" width="70" height="36" rx="3" fill="#fff"/><rect x="29" y="11" width="64" height="30" fill="#bfe3ff"/>' +
      '<circle class="sun" cx="80" cy="19" r="5" fill="#ffd34d"/><path d="M29 35 q14-9 26-2 q12-8 22 0 q8-4 16 2 v6 h-64z" fill="#9ccf8a"/>' +
      '<path d="M61 11 v30 M29 26 h64" stroke="#fff" stroke-width="2.5"/>' +
      // لوحة Salah Group
      '<rect x="140" y="9" width="80" height="32" rx="4" fill="#7a0c28"/><rect x="143" y="12" width="74" height="26" rx="3" fill="none" stroke="#c9a15a" stroke-width="1.2"/>' +
      '<text x="180" y="30" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" font-family="Cairo, sans-serif">Salah Group</text>' +
      // الساعة
      '<circle cx="262" cy="25" r="13" fill="#fff" stroke="#3a2a1a" stroke-width="2.5"/><path d="M262 25 v-8" stroke="#3a2a1a" stroke-width="2" stroke-linecap="round"/>' +
      '<path class="clock-hand" d="M262 25 h7" stroke="#e2001a" stroke-width="1.5" stroke-linecap="round"/>' +
      // الزريعة
      '<path d="M318 50 l-3-13 h18 l-3 13z" fill="#b85c38"/>' +
      '<g fill="#2e8b57"><ellipse cx="318" cy="30" rx="4" ry="9" transform="rotate(-25 318 30)"/><ellipse cx="324" cy="26" rx="4" ry="10"/><ellipse cx="330" cy="30" rx="4" ry="9" transform="rotate(25 330 30)"/></g>' +
      '</svg>';
  }

  // ================= الرسم =================
  var grid = document.querySelector(".desk-grid");
  if (!grid) return;
  grid.classList.add("scene");

  var w = document.createElement("div");
  w.className = "room-wall";
  w.innerHTML = wall();
  grid.insertBefore(w, grid.firstChild);

  function addArt(el, svg) {
    var span = document.createElement("span");
    span.className = "art-wrap";
    span.innerHTML = svg;
    el.insertBefore(span, el.firstChild);
  }
  Object.keys(STAFF).forEach(function (name) {
    var d = grid.querySelector('[data-desk="' + name + '"]');
    if (d) addArt(d, employee(name));
  });
  var bossEl = grid.querySelector('[data-desk="manager"]');
  var say = null;
  if (bossEl) {
    addArt(bossEl, boss());
    say = document.createElement("span");
    say.className = "boss-say";
    say.setAttribute("aria-live", "polite");
    say.textContent = "شو بدك نعمل اليوم؟";
    bossEl.insertBefore(say, bossEl.firstChild);
  }
  var doorEl = grid.querySelector(".door");
  if (doorEl) addArt(doorEl, door());

  // ================= المدير بيعطي أوامر =================
  // manager.js بيبعت "sg:order" لما يشغّل أداة: المدير بيحكي، والموظف المسؤول بيضوي وبيقول "تمام"
  var ORDERS = {
    office_overview: ["report", "عطوني ملخص اليوم"],
    list_customers: ["customers", "جيبيلي لائحة الزباين"],
    customer_details: ["customers", "شو حساب هالزبون؟"],
    add_customer: ["customers", "زيدي زبون عالدفتر"],
    record_debt_or_payment: ["customers", "سجّلي بالدفتر"],
    tasks: ["tasks", "شوف المهام"],
    get_prices: ["check", "شو الأسعار بالتطبيق؟"],
    make_ushare_link: ["ushare", "اعمل رابط اليوشير"],
    whatsapp_button: ["replies", "حضّري رسالة واتساب"],
    social_plan: ["social", "شوفي جدول النشر"],
    prepare_video: ["video", "جهّز الفيديو"],
    ready_reply: ["replies", "جيبيلي الرد الجاهز"],
    marketing_post: ["marketing", "جهّز البوست"],
    make_image: ["social", "اعمليلي صورة"],
    app_issues: ["check", "شو الغلطات بالتطبيق؟"]
  };
  var sayTimer = null;
  function bossSays(text, ms) {
    if (!say) return;
    say.textContent = text;
    say.classList.add("talking");
    bossEl.classList.add("ordering");
    clearTimeout(sayTimer);
    sayTimer = setTimeout(function () {
      say.classList.remove("talking");
      bossEl.classList.remove("ordering");
    }, ms || 3000);
  }
  function staffAnswers(name) {
    var d = grid.querySelector('[data-desk="' + name + '"]');
    if (!d) return;
    var b = d.querySelector(".desk-say");
    if (!b) { b = document.createElement("span"); b.className = "desk-say"; b.setAttribute("aria-hidden", "true"); d.appendChild(b); }
    b.textContent = "تمام 👍";
    d.classList.remove("working");
    void d.offsetWidth; // حتى تعيد الحركة إذا انطلبت مرتين ورا بعض
    d.classList.add("working");
    clearTimeout(d._t);
    d._t = setTimeout(function () { d.classList.remove("working"); }, 2600);
  }
  window.addEventListener("sg:order", function (e) {
    var det = e.detail || {};
    if (det.thinking) { bossSays("لحظة، عم فكّر...", 60000); return; }
    if (det.done) { bossSays(det.text || "خلصنا ✓", 3500); return; }
    var o = ORDERS[det.tool];
    var desk = det.tool === "open_desk" && det.desk ? det.desk : o && o[0];
    if (!desk) return;
    bossSays(o ? o[1] : "روح عالمكتب", 3500);
    setTimeout(function () { staffAnswers(desk); }, 500);
  });
})();
