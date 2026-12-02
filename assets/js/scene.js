// 🏢 مشهد المكتب: غرفة بالعمق، المدير بالنص لورا قدام الشباك، و4 موظفين (2 عكل جهة).
// كل شي SVG مرسوم بالكود (بلا صور). الكبسات هي أزرار HTML فوق المشهد (index.html)، فالمكتب بيشتغل حتى لو ما انرسم.
(function () {
  var host = document.getElementById("scene-art");
  if (!host) return;

  // ================= أدوات رسم صغيرة =================
  function grad(id, x2, y2, stops) {
    return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + x2 + '" y2="' + y2 + '">' +
      stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : "") + '/>'; }).join("") +
      "</linearGradient>";
  }

  var DEFS = "<defs>" +
    grad("g-wall", 0, 1, [[0, "#f3e9da"], [1, "#e6d6bf"]]) +
    grad("g-wains", 0, 1, [[0, "#d8c3a3"], [1, "#c9b18c"]]) +
    grad("g-floor", 0, 1, [[0, "#b98455"], [1, "#8f5c32"]]) +
    grad("g-sky", 0, 1, [[0, "#8ccdf3"], [.7, "#d9f0ff"], [1, "#fff4dc"]]) +
    grad("g-sea", 0, 1, [[0, "#3f8fc4"], [1, "#2a6f9e"]]) +
    grad("g-desk-top", 0, 1, [[0, "#e2b07a"], [1, "#cf9a62"]]) +
    grad("g-desk-front", 0, 1, [[0, "#a86f3c"], [1, "#7f4e26"]]) +
    grad("g-boss-top", 0, 1, [[0, "#7a2236"], [1, "#5a1426"]]) +
    grad("g-boss-front", 0, 1, [[0, "#4a0a1c"], [1, "#2e0410"]]) +
    grad("g-chair", 0, 1, [[0, "#4a5060"], [1, "#272b34"]]) +
    grad("g-leather", 0, 1, [[0, "#4a0d20"], [1, "#1e0510"]]) +
    grad("g-suit", 1, 1, [[0, "#2a3858"], [1, "#151d33"]]) +
    grad("g-shine", 1, 1, [[0, "#fff", .35], [.6, "#fff", 0]]) +
    grad("g-lamp", 0, 1, [[0, "#ffe9a8", .55], [1, "#ffe9a8", 0]]) +
    grad("g-door", 0, 1, [[0, "#7a4a28"], [1, "#5f381c"]]) +
    '<radialGradient id="g-vignette" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient>' +
    '<radialGradient id="g-ring" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#fffbe8" stop-opacity=".9"/><stop offset="1" stop-color="#fffbe8" stop-opacity="0"/></radialGradient>' +
    '<filter id="f-soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>' +
    '<clipPath id="c-window"><rect x="128" y="30" width="144" height="96" rx="2"/></clipPath>' +
    "</defs>";

  // ================= الغرفة =================
  function room() {
    var s = "";
    // الحيط والسقف
    s += '<rect width="400" height="182" fill="url(#g-wall)"/><rect width="400" height="10" fill="#d9c8ae"/>';
    s += '<rect y="128" width="400" height="50" fill="url(#g-wains)"/><rect y="126" width="400" height="3" fill="#b89c74"/>';
    for (var x = 20; x < 400; x += 46) s += '<rect x="' + x + '" y="136" width="34" height="34" rx="2" fill="none" stroke="#b89c74" stroke-width="1" opacity=".6"/>';
    // الأرض باركيه بالعمق
    s += '<rect y="178" width="400" height="262" fill="url(#g-floor)"/>';
    var g = '<g stroke="#6e4422" stroke-width=".8" opacity=".45">';
    for (var i = -8; i <= 16; i++) g += '<line x1="' + (200 + i * 14) + '" y1="178" x2="' + (200 + i * 62) + '" y2="440"/>';
    [192, 208, 228, 252, 282, 318, 360, 410].forEach(function (y) { g += '<line x1="0" y1="' + y + '" x2="400" y2="' + y + '" stroke-dasharray="40 26"/>'; });
    s += g + "</g>";
    s += '<rect y="176" width="400" height="6" fill="#7a5230"/><rect y="176" width="400" height="1.5" fill="#a5774c"/>';

    // الشباك: المدينة والبحر
    s += '<rect x="122" y="24" width="156" height="108" rx="4" fill="#fff"/>';
    s += '<g clip-path="url(#c-window)"><rect x="128" y="30" width="144" height="96" fill="url(#g-sky)"/>' +
      '<circle class="sun" cx="246" cy="52" r="9" fill="#ffd34d"/><circle cx="246" cy="52" r="15" fill="#ffd34d" opacity=".25"/>' +
      '<path d="M128 100 q20-16 40-6 q18-14 38-2 q22-12 40 0 q14-6 26 2 v32 h-144z" fill="#a9c8a0"/>' +
      '<rect x="128" y="106" width="144" height="20" fill="url(#g-sea)"/><path d="M134 112 h14 M170 116 h18 M214 111 h12 M240 118 h16" stroke="#cfe9ff" stroke-width="1" opacity=".8"/>' +
      '<g fill="#9aa9b8"><rect x="134" y="74" width="12" height="34"/><rect x="148" y="66" width="10" height="42"/><rect x="160" y="80" width="14" height="28"/><rect x="198" y="70" width="11" height="38"/><rect x="226" y="78" width="13" height="30"/><rect x="254" y="72" width="10" height="36"/></g>' +
      '<g fill="#e9f2fb" opacity=".8"><rect x="137" y="78" width="2" height="2"/><rect x="141" y="84" width="2" height="2"/><rect x="151" y="72" width="2" height="2"/><rect x="201" y="76" width="2" height="2"/><rect x="205" y="86" width="2" height="2"/><rect x="229" y="84" width="2" height="2"/><rect x="257" y="80" width="2" height="2"/></g>' +
      '<g stroke="#fff" stroke-width="1.6" opacity=".55">' + [36, 42, 48, 54].map(function (y) { return '<line x1="128" y1="' + y + '" x2="272" y2="' + y + '"/>'; }).join("") + "</g>" +
      '<path d="M128 30 l40 0 -30 96 h-10z" fill="#fff" opacity=".12"/></g>';
    s += '<path d="M200 30 v96 M128 78 h144" stroke="#fff" stroke-width="4"/>';
    s += '<rect x="118" y="128" width="164" height="6" rx="2" fill="#f4ede2"/><rect x="118" y="133" width="164" height="2" fill="#c9b18c"/>';
    // البرادي
    s += '<path d="M108 18 h20 q-4 40 2 86 q-6 20-2 32 h-24 q6-60 4-118z" fill="#8a1030"/><path d="M114 22 q-2 50 0 108" stroke="#6b0a24" stroke-width="2" fill="none"/>';
    s += '<path d="M292 18 h-20 q4 40-2 86 q6 20 2 32 h24 q-6-60-4-118z" fill="#8a1030"/><path d="M286 22 q2 50 0 108" stroke="#6b0a24" stroke-width="2" fill="none"/>';
    s += '<rect x="100" y="16" width="200" height="4" rx="2" fill="#5a3a20"/>';

    // لوحة Salah Group مضوّاية
    s += '<rect x="22" y="22" width="78" height="30" rx="4" fill="#7a0c28"/><rect x="25" y="25" width="72" height="24" rx="3" fill="none" stroke="#c9a15a" stroke-width="1.2"/>' +
      '<text x="61" y="42" text-anchor="middle" font-size="12" font-weight="800" fill="#fff" font-family="Cairo, sans-serif">Salah Group</text>' +
      '<ellipse cx="61" cy="37" rx="52" ry="22" fill="#ffd9a0" opacity=".12"/>';
    // الباب (لصفحة الزبائن)
    s += '<rect x="28" y="66" width="56" height="112" rx="2" fill="#4a2c16"/><rect x="32" y="70" width="48" height="108" fill="url(#g-door)"/>' +
      '<rect x="37" y="76" width="38" height="40" rx="2" fill="none" stroke="#4e2e16" stroke-width="2"/><rect x="37" y="124" width="38" height="46" rx="2" fill="none" stroke="#4e2e16" stroke-width="2"/>' +
      '<circle cx="74" cy="124" r="2.8" fill="#e6c587"/><rect x="42" y="88" width="28" height="12" rx="2" fill="#fff8ec"/>' +
      '<text x="56" y="97" text-anchor="middle" font-size="7.5" font-weight="800" fill="#1f9d55" font-family="Cairo, sans-serif">مفتوح</text>';
    // الساعة
    s += '<circle cx="340" cy="38" r="15" fill="#fff" stroke="#3a2a1a" stroke-width="3"/><circle cx="340" cy="38" r="1.6" fill="#3a2a1a"/>' +
      '<path d="M340 38 v-9" stroke="#3a2a1a" stroke-width="2" stroke-linecap="round"/><path class="clock-hand" d="M340 38 h8" stroke="#e2001a" stroke-width="1.4" stroke-linecap="round"/>';
    // المكتبة
    s += '<rect x="300" y="66" width="80" height="112" fill="#6b4428"/><rect x="304" y="70" width="72" height="104" fill="#4e3019"/>';
    [70, 104, 138].forEach(function (y, row) {
      s += '<rect x="304" y="' + (y + 30) + '" width="72" height="4" fill="#6b4428"/>';
      var bx = 307, cols = ["#8a1030", "#2f6fb0", "#c9a15a", "#1f9d55", "#e8e1d4", "#7a4fb0", "#d9822b"];
      for (var k = 0; k < 9; k++) {
        var w = 5 + ((k * 7 + row * 3) % 4), h = 20 + ((k * 5 + row) % 8);
        if (bx + w > 372) break;
        s += '<rect x="' + bx + '" y="' + (y + 30 - h) + '" width="' + w + '" height="' + h + '" rx=".8" fill="' + cols[(k + row * 2) % cols.length] + '"/>';
        bx += w + 1.5;
      }
    });
    // زريعة بالزاوية
    s += '<ellipse cx="388" cy="182" rx="12" ry="3" fill="#000" opacity=".2"/><path d="M378 182 l-3-18 h26 l-3 18z" fill="#b85c38"/>' +
      '<g fill="#2e8b57"><ellipse cx="380" cy="148" rx="5" ry="15" transform="rotate(-28 380 148)"/><ellipse cx="388" cy="142" rx="5" ry="18"/><ellipse cx="396" cy="150" rx="5" ry="14" transform="rotate(28 396 150)"/><ellipse cx="384" cy="156" rx="4" ry="10" transform="rotate(-55 384 156)" fill="#3fa46a"/></g>';
    // لمبات معلّقة وضوّها
    [110, 290].forEach(function (x) {
      s += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="14" stroke="#3a2a1a" stroke-width="1.2"/>' +
        '<path d="M' + (x - 11) + ' 22 l5-9 h12 l5 9z" fill="#2b2b33"/><ellipse cx="' + x + '" cy="22" rx="6" ry="2" fill="#fff3c4"/>' +
        '<path d="M' + (x - 9) + ' 22 L' + (x - 60) + ' 200 L' + (x + 60) + ' 200 L' + (x + 9) + ' 22z" fill="url(#g-lamp)" opacity=".5"/>';
    });
    return s;
  }

  // ================= الموظفين =================
  // كل موظف مرسوم حوالين (0,0) = نص طرف الطاولة القدّامي، وبعدين منحطو بمحلو بالـ translate/scale
  var STAFF = {
    service:   { at: [308, 392, 1],   side: 1,  skin: "#e0ac69", hair: "#2b1d14", style: "short", shirt: "#d0021b", extra: "headset", props: "phone" },
    marketing: { at: [92, 392, 1],    side: -1, skin: "#f3cfa7", hair: "#8a4b1f", style: "bun",   shirt: "#d63384", props: "ringlight" },
    accounts:  { at: [322, 282, .82], side: 1,  skin: "#f1c27d", hair: "#3a2a1a", style: "short", shirt: "#2f6fb0", extra: "glasses", props: "calculator" },
    office:    { at: [78, 282, .82],  side: -1, skin: "#ffdbac", hair: "#6b4a8a", style: "hijab", shirt: "#7a4fb0", props: "papers" }
  };

  function hairBack(s) {
    if (s.style === "hijab") return '<path d="M-14 -58 q0-22 14-22 q14 0 14 22 q0 12-4 18 h-20 q-4-6-4-18z" fill="' + s.hair + '"/><path d="M-12 -44 q12 8 24 0 l2 6 q-14 8-28 0z" fill="' + s.hair + '"/>';
    if (s.style === "bun") return '<circle cx="0" cy="-79" r="6.5" fill="' + s.hair + '"/><circle cx="-1.5" cy="-81" r="2.4" fill="#fff" opacity=".18"/>' +
      '<path d="M-12 -66 q-2 14 2 22 h4 v-20z M12 -66 q2 14-2 22 h-4 v-20z" fill="' + s.hair + '"/>';
    return "";
  }
  function hairFront(s) {
    var h = s.hair;
    if (s.style === "hijab") return '<path d="M-11 -67 q2-9 11-9 q9 0 11 9 q-4-4-11-4 q-7 0-11 4z" fill="' + h + '"/>';
    if (s.style === "bun") return '<path d="M-11.8 -63 q0-14 11.8-14 q11.8 0 11.8 14 q-4-8-12-8.5 q-7 .5-11.6 8.5z" fill="' + h + '"/><path d="M-6 -73 q4-2 9 0" stroke="#fff" stroke-width="1" opacity=".25" fill="none"/>';
    return '<path d="M-12 -63 q0-15 12-15 q12 0 12 15 q-2-3-4-4 q-6-5-15-2 q-3 1-5 6z" fill="' + h + '"/><path d="M-5 -75 q5-2 10 0" stroke="#fff" stroke-width="1" opacity=".2" fill="none"/>';
  }
  function head(s) {
    var o = "";
    o += '<ellipse cx="-11.6" cy="-62" rx="2.2" ry="3" fill="' + s.skin + '"/><ellipse cx="11.6" cy="-62" rx="2.2" ry="3" fill="' + s.skin + '"/>';
    o += '<ellipse cx="0" cy="-63" rx="11.5" ry="12.8" fill="' + s.skin + '"/>';
    o += '<ellipse cx="3" cy="-58" rx="8" ry="8" fill="#000" opacity=".05"/>';
    o += hairFront(s);
    o += '<path d="M-7.5 -67 q2.5-1.3 5 0 M2.5 -67 q2.5-1.3 5 0" stroke="#3a2416" stroke-width="1.1" fill="none" stroke-linecap="round"/>';
    o += '<g class="eyes" fill="#2b1d14"><ellipse cx="-4.6" cy="-63" rx="1.2" ry="1.45"/><ellipse cx="4.6" cy="-63" rx="1.2" ry="1.45"/></g>';
    o += '<path d="M0 -62 q-1.4 4 .6 4.6" stroke="#000" stroke-width=".8" opacity=".25" fill="none"/>';
    o += '<path d="M-3 -55.5 q3 2 6 0" stroke="#8a3b2e" stroke-width="1.1" fill="none" stroke-linecap="round"/>';
    o += '<circle cx="-7.5" cy="-58" r="1.8" fill="#e8846b" opacity=".3"/><circle cx="7.5" cy="-58" r="1.8" fill="#e8846b" opacity=".3"/>';
    if (s.extra === "glasses") o += '<g fill="none" stroke="#222" stroke-width="1"><rect x="-8.4" y="-65.6" width="6.6" height="5" rx="1.6"/><rect x="1.8" y="-65.6" width="6.6" height="5" rx="1.6"/><path d="M-1.8 -63.5 h3.6"/></g>';
    if (s.extra === "headset") o += '<path d="M-12.5 -62 q0-19 12.5-19 q12.5 0 12.5 19" stroke="#222" stroke-width="2.2" fill="none"/>' +
      '<rect x="-15" y="-66" width="5" height="9" rx="2" fill="#222"/><rect x="10" y="-66" width="5" height="9" rx="2" fill="#222"/>' +
      '<path d="M-12.5 -58 q2 6 9 4.5" stroke="#222" stroke-width="1.3" fill="none"/><circle cx="-3.2" cy="-53.6" r="1.6" fill="#222"/>';
    return o;
  }
  function monitor() {
    return '<rect x="20" y="-46" width="32" height="27" rx="2.5" fill="#2b2e36"/><rect x="21.5" y="-44.5" width="29" height="24" rx="1.5" fill="#353945"/>' +
      '<path d="M22 -44 l10 0 -8 23 h-2z" fill="#fff" opacity=".06"/><circle cx="36" cy="-32.5" r="1.4" fill="#5d6270"/>' +
      '<rect x="34" y="-19.5" width="4" height="8" fill="#4a4f5c"/><ellipse cx="36" cy="-11" rx="8" ry="1.8" fill="#4a4f5c"/>';
  }
  function props(kind) {
    switch (kind) {
      case "phone": // تلفون أرضي
        return '<path d="M-50 -12 l3-9 h18 l3 9z" fill="#2b2e36"/><rect x="-47" y="-25" width="16" height="5" rx="2.5" fill="#1c1c22"/>' +
          '<g fill="#8f95a3"><rect x="-44" y="-18" width="2.5" height="1.6"/><rect x="-40" y="-18" width="2.5" height="1.6"/><rect x="-36" y="-18" width="2.5" height="1.6"/></g>' +
          '<circle class="ping" cx="-30" cy="-22" r="1.6" fill="#3ddc84"/>';
      case "ringlight":
        return '<line x1="-44" y1="-12" x2="-44" y2="-46" stroke="#3a3a44" stroke-width="1.8"/><ellipse cx="-44" cy="-11.5" rx="7" ry="1.8" fill="#3a3a44"/>' +
          '<circle class="ring" cx="-44" cy="-60" r="20" fill="url(#g-ring)"/><circle cx="-44" cy="-60" r="13" fill="none" stroke="#fffbe8" stroke-width="4"/>' +
          '<rect x="-34" y="-24" width="13" height="10" rx="2" fill="#2d2f36"/><circle cx="-27.5" cy="-19" r="3.2" fill="#555"/><circle cx="-27.5" cy="-19" r="1.8" fill="#8ab4f8"/><circle class="rec" cx="-23" cy="-22.5" r="1" fill="#e2001a"/>';
      case "calculator":
        return '<rect x="-50" y="-22" width="14" height="14" rx="2" fill="#3a3d46" transform="skewX(-8)"/><rect x="-47" y="-20.5" width="9" height="3.5" fill="#bfe6c0" transform="skewX(-8)"/>' +
          '<g fill="#d7d9de" transform="skewX(-8)"><rect x="-47.5" y="-15.5" width="2.2" height="1.6"/><rect x="-44" y="-15.5" width="2.2" height="1.6"/><rect x="-40.5" y="-15.5" width="2.2" height="1.6"/><rect x="-47.5" y="-12.5" width="2.2" height="1.6"/><rect x="-44" y="-12.5" width="2.2" height="1.6"/><rect x="-40.5" y="-12.5" width="2.2" height="1.6"/></g>' +
          '<g><rect x="-33" y="-26" width="16" height="4" rx="1" fill="#2f6fb0"/><rect x="-32" y="-30" width="15" height="4" rx="1" fill="#c9a15a"/><rect x="-33" y="-34" width="16" height="4" rx="1" fill="#8a1030"/></g>';
      case "papers":
        return '<path d="M-52 -12 l2-10 h22 l2 10z" fill="#8a5529"/><path d="M-49 -16 l1.5-8 h18 l1.5 8z" fill="#fff"/><path d="M-48 -19 l1.5-8 h18 l1.5 8z" fill="#f7f3ea"/>' +
          '<path d="M-44 -24 h11 M-44 -21.5 h9" stroke="#999" stroke-width=".7"/>' +
          '<rect x="-24" y="-22" width="8" height="10" rx="1.5" fill="#fff"/><path d="M-16 -19.5 q3.5 0 3.5 2.5 q0 2.5-3.5 2.5" stroke="#fff" stroke-width="1.3" fill="none"/>' +
          '<g class="steam" stroke="#bbb" stroke-width=".9" fill="none" stroke-linecap="round"><path d="M-22 -25 q-2-3 0-6"/><path d="M-18.5 -25 q-2-3 0-6"/></g>';
    }
    return "";
  }
  function employee(key) {
    var s = STAFF[key], m = s.side, o = "";
    var a = s.at;
    o += '<g class="fig fig-' + key + '" transform="translate(' + a[0] + " " + a[1] + ") scale(" + a[2] + ')">';
    o += '<ellipse cx="0" cy="40" rx="70" ry="10" fill="#000" opacity=".22" filter="url(#f-soft)"/>';
    // الكرسي
    o += '<rect x="-22" y="-84" width="44" height="60" rx="11" fill="url(#g-chair)"/><rect x="-18" y="-80" width="36" height="14" rx="7" fill="#fff" opacity=".07"/>';
    // الشخص
    o += '<g class="person">' + hairBack(s);
    o += '<rect x="-4.5" y="-53" width="9" height="9" fill="' + s.skin + '"/><rect x="-4.5" y="-50" width="9" height="3" fill="#000" opacity=".08"/>';
    o += '<path d="M-27 0 V-30 Q-27 -46 -11 -48 H11 Q27 -46 27 -30 V0 Z" fill="' + s.shirt + '"/>';
    o += '<path d="M-27 0 V-30 Q-27 -46 -11 -48 H11 Q27 -46 27 -30 V0 Z" fill="url(#g-shine)"/>';
    o += '<path d="M-6 -47 l6 7 l6 -7" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.4"/>';
    o += head(s) + "</g>";
    // الطاولة من فوق
    o += '<path d="M-58 -13 H58 L66 0 H-66 Z" fill="url(#g-desk-top)"/><path d="M-58 -13 H58 L59 -11.5 H-59 Z" fill="#f2c995"/>';
    o += '<path d="M-14 -7 h28 l2 4 h-32z" fill="#3a3d46"/><path d="M-12 -6 h24" stroke="#5d6270" stroke-width=".8" stroke-dasharray="2 1"/>';
    // الشاشة والأغراض (بيتقلبوا عالجهة التانية للموظفين عالشمال)
    o += '<g transform="scale(' + m + ' 1)">' + monitor() + "</g>";
    o += '<g transform="scale(' + m + ' 1)">' + props(s.props) + "</g>";
    // الإيدين عالكيبورد
    o += '<g class="arm-l"><path d="M-22 -36 q-4 20 7 32" stroke="' + s.shirt + '" stroke-width="8" stroke-linecap="round" fill="none"/><ellipse cx="-12" cy="-4" rx="4" ry="3" fill="' + s.skin + '"/></g>';
    o += '<g class="arm-r"><path d="M22 -36 q4 20 -7 32" stroke="' + s.shirt + '" stroke-width="8" stroke-linecap="round" fill="none"/><ellipse cx="12" cy="-4" rx="4" ry="3" fill="' + s.skin + '"/></g>';
    // وجّ الطاولة
    o += '<rect x="-66" y="0" width="132" height="34" rx="2" fill="url(#g-desk-front)"/><rect x="-66" y="0" width="132" height="2.5" fill="#c48a52"/>';
    o += '<rect x="-66" y="0" width="7" height="40" fill="#6e4220"/><rect x="59" y="0" width="7" height="40" fill="#6e4220"/>';
    o += '<rect x="' + (m > 0 ? 18 : -54) + '" y="7" width="36" height="21" rx="1.5" fill="#000" opacity=".1"/><rect x="' + (m > 0 ? 31 : -41) + '" y="16" width="10" height="2.4" rx="1.2" fill="#e6c587"/>';
    o += "</g>";
    return o;
  }

  // ================= المدير =================
  // السجادة عالأرض (بتنرسم قبل كل الطاولات)
  function rug() {
    return '<ellipse cx="200" cy="268" rx="128" ry="34" fill="#7a0c28"/><ellipse cx="200" cy="268" rx="120" ry="30" fill="none" stroke="#c9a15a" stroke-width="2"/>' +
      '<ellipse cx="200" cy="268" rx="104" ry="24" fill="none" stroke="#c9a15a" stroke-width="1" stroke-dasharray="4 4" opacity=".8"/>';
  }
  function boss() {
    var o = '<g class="fig fig-boss">';
    o += '<ellipse cx="200" cy="282" rx="92" ry="10" fill="#000" opacity=".3" filter="url(#f-soft)"/>';
    // كرسي جلد عالي
    o += '<rect x="170" y="112" width="60" height="104" rx="16" fill="url(#g-leather)"/><rect x="176" y="118" width="48" height="26" rx="12" fill="#fff" opacity=".06"/>' +
      '<g fill="#c9a15a" opacity=".7"><circle cx="182" cy="152" r="1.2"/><circle cx="200" cy="152" r="1.2"/><circle cx="218" cy="152" r="1.2"/><circle cx="191" cy="166" r="1.2"/><circle cx="209" cy="166" r="1.2"/></g>';
    o += '<g class="boss-person">';
    // الجسم بالبدلة
    o += '<rect x="194" y="158" width="12" height="11" fill="#e0ac69"/>';
    o += '<path d="M166 234 V196 Q166 172 186 168 H214 Q234 172 234 196 V234 Z" fill="url(#g-suit)"/>';
    o += '<path d="M190 168 l10 26 l10 -26z" fill="#fff"/><path d="M197.6 172 h4.8 l1.6 4 -4 20 -4 -20z" fill="#c8102e"/><path d="M197.6 172 h4.8 l-.8 3 h-3.2z" fill="#9a0c22"/>';
    o += '<path d="M188 168 l12 28 -8 -1.5 -10 -20z M212 168 l-12 28 8 -1.5 10 -20z" fill="#111a30"/>';
    o += '<path d="M218 184 h8 l-1 3 h-6z" fill="#fff" opacity=".9"/>';
    // الإيد يلي عم تأشّر
    o += '<g class="boss-arm"><path d="M172 182 q-14 -6 -20 -30" stroke="url(#g-suit)" stroke-width="12" stroke-linecap="round" fill="none"/>' +
      '<path d="M152 154 l-1 -3" stroke="#fff" stroke-width="12" stroke-linecap="butt" opacity=".9"/>' +
      '<ellipse cx="151" cy="146" rx="5.5" ry="6" fill="#e0ac69"/><rect x="148.6" y="131" width="4.2" height="12" rx="2.1" fill="#e0ac69"/></g>';
    // الإيد التانية عالطاولة
    o += '<path d="M228 188 q10 18 0 38" stroke="url(#g-suit)" stroke-width="12" stroke-linecap="round" fill="none"/><ellipse cx="226" cy="228" rx="6" ry="4.5" fill="#e0ac69"/>';
    // الراس
    o += '<ellipse cx="184" cy="146" rx="2.8" ry="4" fill="#d49a5c"/><ellipse cx="216" cy="146" rx="2.8" ry="4" fill="#d49a5c"/>';
    o += '<ellipse cx="200" cy="145" rx="16" ry="18" fill="#e0ac69"/><ellipse cx="204" cy="152" rx="11" ry="10" fill="#000" opacity=".05"/>';
    o += '<path d="M184 144 q-1-22 16-22 q17 0 16 22 q-2-9-6-11 q-8 3-19 1 q-5 3-7 10z" fill="#2b1d14"/>' +
      '<path d="M186 136 q2-2 4-1 M212 135 q1 2 2 5" stroke="#9a8a80" stroke-width="1.2" opacity=".7" fill="none"/>';
    o += '<path d="M191 139.5 q3.5-2 7 0 M202 139.5 q3.5-2 7 0" stroke="#2b1d14" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
    o += '<g class="eyes" fill="#2b1d14"><ellipse cx="194.5" cy="145" rx="1.6" ry="1.9"/><ellipse cx="205.5" cy="145" rx="1.6" ry="1.9"/></g>';
    o += '<path d="M200 146 q-2 5 1 6" stroke="#000" stroke-width="1" opacity=".22" fill="none"/>';
    o += '<path d="M190 153 q10 5 20 0 q-1 8 -10 10 q-9 -2 -10 -10z" fill="#2b1d14" opacity=".88"/>';
    o += '<ellipse class="mouth" cx="200" cy="155.5" rx="3.4" ry="1.5" fill="#7a2a22"/>';
    o += "</g>";
    // الطاولة التنفيذية
    o += '<path d="M128 218 H272 L284 232 H116 Z" fill="url(#g-boss-top)"/><path d="M128 218 H272 L273.5 220 H126.5 Z" fill="#a8455a"/>';
    // عالطاولة: شاشة، فنجان قهوة، لمبة مكتب، أوراق
    o += '<rect x="208" y="190" width="40" height="28" rx="3" fill="#1c1c22"/><rect x="209.5" y="191.5" width="37" height="25" rx="2" fill="#2a2d36"/><circle cx="228" cy="204" r="1.6" fill="#c9a15a"/>' +
      '<rect x="226" y="218" width="4" height="5" fill="#3a3d46"/><ellipse cx="228" cy="224" rx="9" ry="2" fill="#3a3d46"/>';
    o += '<rect x="140" y="214" width="10" height="11" rx="1.6" fill="#fff"/><path d="M150 217 q4 0 4 3 q0 3-4 3" stroke="#fff" stroke-width="1.5" fill="none"/>' +
      '<g class="steam" stroke="#ccc" stroke-width="1.1" fill="none" stroke-linecap="round"><path d="M143 211 q-2-3 0-6"/><path d="M147 211 q-2-3 0-6"/></g>';
    o += '<path d="M158 226 l3-6 h16 l3 6z" fill="#fff" opacity=".9"/><path d="M162 223.5 h12" stroke="#bbb" stroke-width=".7"/>';
    o += '<path d="M262 226 l-4-22 M258 204 l-12 4 l2 6 l10-4z" stroke="#c9a15a" stroke-width="1.8" fill="#c9a15a"/><ellipse cx="263" cy="226.5" rx="6" ry="1.6" fill="#c9a15a"/>';
    // وجّ الطاولة
    o += '<rect x="116" y="232" width="168" height="44" rx="3" fill="url(#g-boss-front)"/><rect x="116" y="232" width="168" height="2.5" fill="#c9a15a"/>' +
      '<rect x="122" y="240" width="156" height="30" rx="2" fill="none" stroke="#c9a15a" stroke-width="1" opacity=".7"/>' +
      '<rect x="174" y="244" width="52" height="14" rx="2" fill="#c9a15a"/><text x="200" y="254.5" text-anchor="middle" font-size="7" font-weight="800" fill="#2b0010" font-family="Cairo, sans-serif">SALAH GROUP</text>';
    o += "</g>";
    return o;
  }

  host.innerHTML = '<svg viewBox="0 0 400 440" preserveAspectRatio="xMidYMid slice" focusable="false">' + DEFS + room() +
    rug() + boss() + employee("office") + employee("accounts") + employee("marketing") + employee("service") +
    '<rect width="400" height="440" fill="url(#g-vignette)" pointer-events="none"/></svg>';

  // ================= المدير بيعطي أوامر =================
  // manager.js بيبعت "sg:order" لما يشغّل أداة: المدير بيحكي، والموظف المسؤول بيضوي وبيقول "تمام"
  var bossEl = document.querySelector('.desk[data-desk="manager"]');
  var say = null;
  if (bossEl) {
    say = document.createElement("span");
    say.className = "boss-say";
    say.setAttribute("aria-live", "polite");
    say.textContent = "شو بدك نعمل اليوم؟";
    bossEl.insertBefore(say, bossEl.firstChild);
  }
  var ORDERS = {
    office_overview: ["report", "عطيني ملخص اليوم"],
    list_customers: ["customers", "جيبلي لائحة الزباين"],
    customer_details: ["customers", "شو حساب هالزبون؟"],
    add_customer: ["customers", "زيد زبون عالدفتر"],
    record_debt_or_payment: ["customers", "سجّل بالدفتر"],
    tasks: ["tasks", "شوفي المهام"],
    get_prices: ["check", "شو الأسعار بالتطبيق؟"],
    make_ushare_link: ["ushare", "اعمل رابط اليوشير"],
    whatsapp_button: ["replies", "حضّر رسالة واتساب"],
    social_plan: ["social", "شوفي جدول النشر"],
    prepare_video: ["video", "جهّزي الفيديو"],
    ready_reply: ["replies", "جيبلي الرد الجاهز"],
    marketing_post: ["marketing", "جهّزي البوست"],
    make_image: ["social", "اعمليلي صورة"],
    app_issues: ["check", "شو الغلطات بالتطبيق؟"]
  };
  var sayTimer = null;
  function bossSays(text, ms) {
    if (!say) return;
    say.textContent = text;
    say.classList.remove("talking");
    void say.offsetWidth;
    say.classList.add("talking");
    document.body.classList.add("boss-ordering");
    clearTimeout(sayTimer);
    sayTimer = setTimeout(function () { document.body.classList.remove("boss-ordering"); }, ms || 3000);
  }
  function staffAnswers(job) {
    var d = document.querySelector('.desk[data-jobs~="' + job + '"]');
    if (!d || d === bossEl) return;
    var b = d.querySelector(".desk-say");
    if (!b) { b = document.createElement("span"); b.className = "desk-say"; b.setAttribute("aria-hidden", "true"); d.appendChild(b); }
    b.textContent = "تمام 👍";
    d.classList.remove("working");
    void d.offsetWidth; // حتى تعيد الحركة إذا انطلبت مرتين ورا بعض
    d.classList.add("working");
    var m = /emp-(\w+)/.exec(d.className);
    var emp = m && host.querySelector(".fig-" + m[1]);
    if (emp) emp.classList.add("busy");
    clearTimeout(d._t);
    d._t = setTimeout(function () { d.classList.remove("working"); if (emp) emp.classList.remove("busy"); }, 2600);
  }
  window.addEventListener("sg:order", function (e) {
    var det = e.detail || {};
    if (det.thinking) { bossSays("لحظة، عم فكّر...", 60000); return; }
    if (det.done) { bossSays(det.text || "خلصنا ✓", 3500); return; }
    var o = ORDERS[det.tool];
    var job = det.tool === "open_desk" && det.desk ? det.desk : o && o[0];
    if (!job) return;
    bossSays(o ? o[1] : "روح عالمكتب", 3500);
    setTimeout(function () { staffAnswers(job); }, 500);
  });
})();
