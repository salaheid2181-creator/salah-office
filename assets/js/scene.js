// 🏢 مبنى Salah Group: 5 طوابق، وكل طابق مكتب مفتوح مرسوم بالعمق (isometric) متل المكاتب الحقيقية.
// كل شي SVG مرسوم بالكود (بلا صور). الكبسات أزرار HTML فوق الرسمة، وهالملف بيحطّها بمحلها.
(function () {
  var host = document.getElementById("scene-art");
  var wrap = document.getElementById("office-scene");
  if (!host || !wrap) return;

  var VW = 400, VH = 310;
  // ================= الطوابق =================
  var FLOORS = [
    { key: "admin",   n: 5, icon: "👔", name: "الإدارة",  color: "#c9a15a" },
    { key: "phones",  n: 4, icon: "📱", name: "التلفونات", color: "#8a1030" },
    { key: "kitchen", n: 3, icon: "🍽️", name: "المطبخ",   color: "#e07a1f" },
    { key: "dev",     n: 2, icon: "💻", name: "البرمجة",  color: "#2f5fb0" },
    { key: "media",   n: 1, icon: "🎬", name: "المونتاج", color: "#1f7a5a" }
  ];
  function floorOf(k) { for (var i = 0; i < FLOORS.length; i++) if (FLOORS[i].key === k) return FLOORS[i]; return null; }

  // ================= الرسم بالعمق =================
  var S = 17, OX = 200, OY = 98, ROOM = 14, WALL = 5.5;
  function P(x, y, z) { return [OX + (x - y) * S * 0.866, OY + (x + y) * S * 0.5 - (z || 0) * S]; }
  function pts(a) { return a.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "); }
  function poly(a, fill, extra) { return '<polygon points="' + pts(a) + '" fill="' + fill + '"' + (extra || "") + "/>"; }
  // مكعّب: c = [فوق، الجهة اليمين، الجهة الشمال]
  function cube(x, y, z, w, d, h, c) {
    return poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], c[1]) +
      poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], c[2]) +
      poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], c[0]);
  }
  // دايرة عالأرض (أو عسطح أفقي)
  function disc(x, y, z, r, fill, extra) {
    var p = P(x, y, z);
    return '<ellipse cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" rx="' + (r * S * 1.2247).toFixed(1) + '" ry="' + (r * S * 0.7071).toFixed(1) + '" fill="' + fill + '"' + (extra || "") + "/>";
  }
  // كتابة عالحيط الشمال (x=0)، أو عوجّ قدّامي (y ثابتة)
  function wallTextL(y, z, s, size, color) {
    var p = P(0, y, z);
    return '<text transform="matrix(0.866 -0.5 0 1 ' + p[0].toFixed(1) + " " + p[1].toFixed(1) + ')" text-anchor="middle" font-size="' + size + '" font-weight="800" fill="' + color + '" font-family="Cairo, sans-serif">' + s + "</text>";
  }
  function faceTextY(x, y, z, s, size, color) {
    var p = P(x, y, z);
    return '<text transform="matrix(0.866 0.5 0 1 ' + p[0].toFixed(1) + " " + p[1].toFixed(1) + ')" text-anchor="middle" font-size="' + size + '" font-weight="800" fill="' + color + '" font-family="Cairo, sans-serif">' + s + "</text>";
  }
  function quadL(y1, y2, z1, z2, fill, extra) { return poly([P(0, y1, z1), P(0, y2, z1), P(0, y2, z2), P(0, y1, z2)], fill, extra); }
  function quadR(x1, x2, z1, z2, fill, extra) { return poly([P(x1, 0, z1), P(x2, 0, z1), P(x2, 0, z2), P(x1, 0, z2)], fill, extra); }
  function quadFloor(x1, y1, x2, y2, z, fill, extra) { return poly([P(x1, y1, z), P(x2, y1, z), P(x2, y2, z), P(x1, y2, z)], fill, extra); }

  var DEFS = "<defs>" +
    '<linearGradient id="g-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ccdf3"/><stop offset="1" stop-color="#e3f4ff"/></linearGradient>' +
    '<linearGradient id="g-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2a4a"/><stop offset="1" stop-color="#3b4f7a"/></linearGradient>' +
    '<linearGradient id="g-shine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="g-suit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a3858"/><stop offset="1" stop-color="#151d33"/></linearGradient>' +
    '<radialGradient id="g-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6d8" stop-opacity=".55"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="g-vig" cx=".5" cy=".45" r=".8"><stop offset=".65" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></radialGradient>' +
    "</defs>";

  // الغرفة: أرض وحيطين
  function room(o) {
    var s = "";
    s += poly([P(0, 0, 0), P(ROOM, 0, 0), P(ROOM, ROOM, 0), P(0, ROOM, 0)], o.floor);
    var g = "";
    for (var i = 1; i < ROOM; i++) {
      g += '<line x1="' + P(i, 0, 0)[0] + '" y1="' + P(i, 0, 0)[1] + '" x2="' + P(i, ROOM, 0)[0] + '" y2="' + P(i, ROOM, 0)[1] + '"/>';
      g += '<line x1="' + P(0, i, 0)[0] + '" y1="' + P(0, i, 0)[1] + '" x2="' + P(ROOM, i, 0)[0] + '" y2="' + P(ROOM, i, 0)[1] + '"/>';
    }
    s += '<g stroke="' + o.lines + '" stroke-width=".6" opacity=".5">' + g + "</g>";
    s += quadL(0, ROOM, 0, WALL, o.wallL) + quadR(0, ROOM, 0, WALL, o.wallR);
    s += quadL(0, ROOM, 0, .25, o.base) + quadR(0, ROOM, 0, .25, o.base);
    // سماكة الحيط من فوق
    s += poly([P(0, 0, WALL), P(0, ROOM, WALL), P(-.35, ROOM, WALL), P(-.35, -.35, WALL), P(ROOM, -.35, WALL), P(ROOM, 0, WALL)], o.top || "#cfc8bd");
    return s;
  }
  // شبابيك كبيرة عالحيط اليمين، ومن وراها المدينة
  function windows(x1, x2, z1, z2, night) {
    var s = quadR(x1, x2, z1, z2, night ? "url(#g-night)" : "url(#g-sky)");
    var bx = x1 + .3, k = 0;
    while (bx < x2 - .6) {
      var w = .5 + (k * 7 % 5) * .12, h = .8 + (k * 5 % 7) * .22;
      s += quadR(bx, Math.min(bx + w, x2 - .1), z1, Math.min(z1 + h, z2 - .2), night ? "#26375c" : "#a9b8c8", ' opacity=".9"');
      bx += w + .15; k++;
    }
    if (!night) s += quadR(x1, x2, z1, z1 + .35, "#3f8fc4", ' opacity=".7"');
    var n = Math.max(1, Math.round((x2 - x1) / 2.2));
    for (var m = 0; m <= n; m++) {
      var mx = x1 + (x2 - x1) * m / n;
      s += quadR(mx - .06, mx + .06, z1, z2, "#fff");
    }
    s += quadR(x1, x2, z1 - .12, z1, "#fff") + quadR(x1, x2, z2, z2 + .12, "#fff");
    return s;
  }
  function plant(x, y) {
    var p = P(x, y, 1.1);
    return cube(x - .35, y - .35, 0, .7, .7, .9, ["#8a5a3a", "#6b4428", "#7a4e30"]) +
      '<g fill="#2e8b57"><ellipse cx="' + p[0] + '" cy="' + (p[1] - 8) + '" rx="7" ry="13"/><ellipse cx="' + (p[0] - 7) + '" cy="' + (p[1] - 2) + '" rx="5" ry="10" transform="rotate(-30 ' + (p[0] - 7) + " " + (p[1] - 2) + ')"/><ellipse cx="' + (p[0] + 7) + '" cy="' + (p[1] - 2) + '" rx="5" ry="10" transform="rotate(30 ' + (p[0] + 7) + " " + (p[1] - 2) + ')" fill="#3fa46a"/></g>';
  }

  // ---------- الأثاث ----------
  var WHITE = ["#f6f7f9", "#c7cad1", "#dcdfe5"], LEG = ["#7a7f8a", "#4f535c", "#62666f"], RED = ["#e2283a", "#9e0f1e", "#c01a2c"], DARK = ["#3a3d46", "#1f2128", "#2b2e36"];
  function desk(x, y, w, d, top) {
    var t = top || WHITE;
    return cube(x + .1, y + .1, 0, .14, d - .2, 2.3, LEG) + cube(x + w - .24, y + .1, 0, .14, d - .2, 2.3, LEG) +
      cube(x, y, 2.3, w, d, .16, t);
  }
  // شاشة: screen=true يعني منشوف الشاشة
  function monitor(x, y, screen, content) {
    var s = cube(x - .07, y - .07, 2.46, .14, .14, .4, LEG);
    s += cube(x - .75, y - .05, 2.8, 1.5, .1, .95, ["#2b2e36", "#1c1e24", screen ? "#1c1e24" : "#3a3d46"]);
    if (screen) {
      s += poly([P(x - .68, y + .05, 2.86), P(x + .68, y + .05, 2.86), P(x + .68, y + .05, 3.69), P(x - .68, y + .05, 3.69)], content && content.bg || "#2a4a7a");
      (content && content.lines || []).forEach(function (l, i) {
        var z = 3.58 - i * .13;
        s += poly([P(x - .6 + l[0], y + .05, z), P(x - .6 + l[0] + l[1], y + .05, z), P(x - .6 + l[0] + l[1], y + .05, z - .06), P(x - .6 + l[0], y + .05, z - .06)], l[2]);
      });
    }
    return s;
  }
  function keyboard(x, y) { return cube(x - .45, y - .15, 2.46, .9, .3, .05, ["#4a4f5c", "#2b2e36", "#3a3d46"]); }
  // كرسي: face=+1 يعني القاعد وجّو لإلنا، -1 يعني منشوف ضهرو
  function chairBack(x, y, face, col, big) {
    var c = col || RED, w = big ? 1.3 : 1, h = big ? 2.3 : 1.5;
    return face > 0 ? cube(x - w / 2, y - .72, 1.55, w, .2, h, c) : cube(x - w / 2, y + .52, 1.55, w, .2, h, c);
  }
  function chairSeat(x, y, col, big) {
    var c = col || RED, w = big ? 1.2 : .95;
    return disc(x, y, 0, .5, "#000", ' opacity=".15"') + cube(x - .07, y - .07, .2, .14, .14, 1.15, LEG) +
      cube(x - .4, y - .06, .12, .8, .12, .08, LEG) + cube(x - .06, y - .4, .12, .12, .8, .08, LEG) +
      cube(x - w / 2, y - w / 2, 1.35, w, w, .22, c);
  }

  // ---------- الناس ----------
  var K = 0.68;
  function hairBack(s) {
    if (s.style === "hijab") return '<path d="M-14 -58 q0-22 14-22 q14 0 14 22 q0 12-4 18 h-20 q-4-6-4-18z" fill="' + s.hair + '"/><path d="M-12 -44 q12 8 24 0 l2 6 q-14 8-28 0z" fill="' + s.hair + '"/>';
    if (s.style === "bun") return '<circle cx="0" cy="-79" r="6.5" fill="' + s.hair + '"/><path d="M-12 -66 q-2 14 2 22 h4 v-20z M12 -66 q2 14-2 22 h-4 v-20z" fill="' + s.hair + '"/>';
    return "";
  }
  function hairFront(s) {
    if (s.style === "hijab") return '<path d="M-11 -67 q2-9 11-9 q9 0 11 9 q-4-4-11-4 q-7 0-11 4z" fill="' + s.hair + '"/>';
    if (s.style === "bun") return '<path d="M-11.8 -63 q0-14 11.8-14 q11.8 0 11.8 14 q-4-8-12-8.5 q-7 .5-11.6 8.5z" fill="' + s.hair + '"/>';
    return '<path d="M-12 -63 q0-15 12-15 q12 0 12 15 q-2-3-4-4 q-6-5-15-2 q-3 1-5 6z" fill="' + s.hair + '"/>';
  }
  function face(s) {
    var o = '<ellipse cx="-11.6" cy="-62" rx="2.2" ry="3" fill="' + s.skin + '"/><ellipse cx="11.6" cy="-62" rx="2.2" ry="3" fill="' + s.skin + '"/>' +
      '<ellipse cx="0" cy="-63" rx="11.5" ry="12.8" fill="' + s.skin + '"/>' + hairFront(s) +
      '<g class="eyes" fill="#2b1d14"><ellipse cx="-4.6" cy="-63" rx="1.4" ry="1.7"/><ellipse cx="4.6" cy="-63" rx="1.4" ry="1.7"/></g>';
    if (s.beard) o += '<path d="M-10 -60 q1 11 10 11.5 q9-.5 10-11.5 q-3 5-6 5 q-2-1.5-4-1.5 q-2 0-4 1.5 q-3 0-6-5z" fill="' + s.hair + '"/><ellipse class="mouth" cx="0" cy="-55" rx="2.6" ry="1.2" fill="#7a2a22"/>';
    else o += '<path d="M-3.4 -55.5 q3.4 2.4 6.8 0" stroke="#8a3b2e" stroke-width="1.4" fill="none" stroke-linecap="round"/>';
    if (s.extra === "glasses") o += '<g fill="none" stroke="#222" stroke-width="1.3"><rect x="-9" y="-66" width="7.2" height="5.6" rx="1.8"/><rect x="1.8" y="-66" width="7.2" height="5.6" rx="1.8"/><path d="M-1.8 -63.5 h3.6"/></g>';
    if (s.extra === "chefhat") o += '<g fill="#fff" stroke="#ddd" stroke-width="1"><rect x="-11" y="-80" width="22" height="9" rx="2"/><circle cx="-7" cy="-86" r="7"/><circle cx="7" cy="-86" r="7"/><circle cx="0" cy="-90" r="8"/></g>';
    if (s.extra === "headset") o += '<path d="M-12.5 -62 q0-19 12.5-19 q12.5 0 12.5 19" stroke="#222" stroke-width="2.6" fill="none"/><rect x="-15.5" y="-66" width="5.5" height="9" rx="2" fill="#222"/><rect x="10" y="-66" width="5.5" height="9" rx="2" fill="#222"/><path d="M-12.5 -58 q2 6 9 4.5" stroke="#222" stroke-width="1.5" fill="none"/>';
    return o;
  }
  function torso(s) {
    var o = '<rect x="-4.5" y="-53" width="9" height="9" fill="' + s.skin + '"/>';
    o += '<path d="M-27 0 V-30 Q-27 -46 -11 -48 H11 Q27 -46 27 -30 V0 Z" fill="' + s.shirt + '"/><path d="M-27 0 V-30 Q-27 -46 -11 -48 H11 Q27 -46 27 -30 V0 Z" fill="url(#g-shine)"/>';
    if (s.suit) o += '<path d="M-9 -48 l9 22 l9 -22z" fill="#fff"/><path d="M-2.2 -46 h4.4 l1.4 4 -3.6 18 -3.6 -18z" fill="#c8102e"/><path d="M-11 -48 l11 24 -7 -1 -9 -18z M11 -48 l-11 24 7 -1 9 -18z" fill="#111a30"/>';
    else o += '<path d="M-6 -47 l6 7 l6 -7" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/>';
    return o;
  }
  function arm(cls, side, s) {
    return '<g class="' + cls + '"><path d="M' + (22 * side) + " -36 q" + (4 * side) + " 14 " + (-7 * side) + ' 18" stroke="' + s.shirt + '" stroke-width="9" stroke-linecap="round" fill="none"/><ellipse cx="' + (13 * side) + '" cy="-18" rx="4.5" ry="3.4" fill="' + s.skin + '"/></g>';
  }
  // شخص قاعد: front=true منشوف وجّو
  function person(x, y, s, front, key, cls, z) {
    var p = P(x, y, z || 1.7), o = '<g class="fig fig-' + key + (cls ? " " + cls : "") + '" transform="translate(' + p[0].toFixed(1) + " " + p[1].toFixed(1) + ") scale(" + K + ')"><g class="person">';
    if (front) {
      o += hairBack(s) + torso(s) + face(s);
      if (s.point) o += '<g class="boss-arm"><path d="M-22 -38 q-14 -4 -18 -30" stroke="' + s.shirt + '" stroke-width="10" stroke-linecap="round" fill="none"/><ellipse cx="-40" cy="-72" rx="5.5" ry="6" fill="' + s.skin + '"/><rect x="-42.2" y="-88" width="4.4" height="13" rx="2.2" fill="' + s.skin + '"/></g>';
      else o += arm("arm-l", -1, s);
      o += arm("arm-r", 1, s);
    } else {
      o += torso(s);
      o += '<ellipse cx="-11.6" cy="-62" rx="2.2" ry="3" fill="' + s.skin + '"/><ellipse cx="11.6" cy="-62" rx="2.2" ry="3" fill="' + s.skin + '"/>';
      o += '<ellipse cx="0" cy="-63" rx="12" ry="13.2" fill="' + s.hair + '"/>' + (s.style === "bun" ? '<circle cx="0" cy="-79" r="6.5" fill="' + s.hair + '"/>' : "");
    }
    return o + "</g></g>";
  }

  // ---------- موظف عطاولتو ----------
  // front=true: الموظف وجّو لإلنا والشاشة ضهرها لإلنا. بيرجّع الرسمة ومحل الراس (للزر)
  function station(o) {
    var x = o.x, y = o.y, w = o.w || 3, d = o.d || 1.4, px = x + w / 2, s = "";
    if (o.front) {
      var py = y - .8;
      s += chairBack(px, py, 1, o.chair) + chairSeat(px, py, o.chair);
      if (o.staff) s += person(px, py, o.staff, true, o.key);
      s += desk(x, y, w, d, o.top) + keyboard(px, y + .35) + monitor(px + .75, y + .95, false);
      if (o.prop) s += o.prop(x, y, w, d);
      return { svg: s, head: P(px, py, 4.25) };
    }
    var qy = y + d + .8;
    s += desk(x, y, w, d, o.top);
    if (o.dual) s += monitor(px - .8, y + .4, true, o.screen) + monitor(px + .8, y + .4, true, o.screen2 || o.screen);
    else s += monitor(px, y + .4, true, o.screen);
    s += keyboard(px, y + 1.05);
    if (o.prop) s += o.prop(x, y, w, d);
    s += chairSeat(px, qy, o.chair);
    if (o.staff) s += person(px, qy, o.staff, false, o.key);
    s += chairBack(px, qy, -1, o.chair);
    return { svg: s, head: P(px, qy, 4.25) };
  }

  // أغراض صغيرة عالطاولة
  function deskPhone(x, y) { return cube(x + .25, y + .3, 2.46, .55, .45, .14, DARK) + cube(x + .3, y + .3, 2.6, .45, .14, .1, ["#1c1c22", "#111", "#222"]); }
  function papers(x, y) { return cube(x + .2, y + .25, 2.46, .6, .45, .12, ["#fff", "#ddd", "#eee"]) + cube(x + .22, y + .27, 2.58, .6, .45, .06, ["#f7f3ea", "#ddd", "#eee"]); }
  function mug(x, y, col) { return cube(x, y, 2.46, .2, .2, .25, [col || "#fff", "#ccc", "#e5e5e5"]); }
  function calculator(x, y) { return cube(x + .25, y + .3, 2.46, .4, .5, .06, DARK) + cube(x + .3, y + .35, 2.52, .3, .15, .01, ["#bfe6c0", "#bfe6c0", "#bfe6c0"]); }
  function ringLight(x, y) {
    var p = P(x + .4, y + .4, 3.6);
    return cube(x + .37, y + .37, 2.46, .06, .06, .9, LEG) + '<circle class="ring" cx="' + p[0] + '" cy="' + p[1] + '" r="9" fill="url(#g-glow)"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="6" fill="none" stroke="#fffbe8" stroke-width="2.4"/>';
  }

  var CODE = { bg: "#1e2433", lines: [[0, .5, "#c678dd"], [.15, .8, "#61afef"], [.15, .55, "#98c379"], [0, .35, "#e5c07b"], [.15, .9, "#61afef"], [.3, .5, "#98c379"]] };
  var EDIT = { bg: "#151515", lines: [[0, 1.3, "#3a3a3a"], [0, .5, "#1f9d55"], [.5, .7, "#2f6fb0"], [0, .9, "#c9a15a"], [.2, .6, "#e2283a"], [0, 1.3, "#3a3a3a"]] };
  var SHEET = { bg: "#fff", lines: [[0, 1.2, "#1f9d55"], [0, 1.2, "#ddd"], [0, 1.2, "#ddd"], [0, 1.2, "#ddd"], [0, .6, "#2f6fb0"]] };

  // ================= الطوابق من جوّا =================
  var STAFF = {
    service:   { skin: "#e0ac69", hair: "#2b1d14", style: "short", shirt: "#d0021b", extra: "headset" },
    marketing: { skin: "#f3cfa7", hair: "#8a4b1f", style: "bun",   shirt: "#d63384" },
    accounts:  { skin: "#f1c27d", hair: "#3a2a1a", style: "short", shirt: "#2f6fb0", extra: "glasses" },
    office:    { skin: "#ffdbac", hair: "#6b4a8a", style: "hijab", shirt: "#7a4fb0" },
    chef:      { skin: "#e8b27d", hair: "#3a2416", style: "short", shirt: "#f7f7f7", extra: "chefhat", beard: true },
    editor:    { skin: "#e0ac69", hair: "#2b1d14", style: "short", shirt: "#1f7a5a" },
    mdesigner: { skin: "#f1c27d", hair: "#1f3a30", style: "hijab", shirt: "#c9a15a" },
    pm:        { skin: "#c68642", hair: "#1a1a1a", style: "short", shirt: "#2f5fb0" },
    designer:  { skin: "#ffdbac", hair: "#3a2416", style: "hijab", shirt: "#1f7a8a" },
    clerk:     { skin: "#f3cfa7", hair: "#5a3a1a", style: "bun", shirt: "#e07a1f" },
    boss:      { skin: "#e0ac69", hair: "#2b1d14", style: "short", shirt: "url(#g-suit)", suit: true, beard: true, point: true }
  };

  // كل طابق بيرجّع {svg, spots: {اسم الزر: محل الراس}}
  var DRAW = {
    phones: function () {
      var s = room({ floor: "#9aa1ab", lines: "#7d848f", wallL: "#ece8e2", wallR: "#f4f1ec", base: "#5a0019" });
      s += windows(1.5, 12.5, 1.3, 4.9);
      s += quadL(1.4, 8.2, 2.8, 4.6, "#7a0c28") + quadL(1.6, 8, 2.95, 4.45, "none", ' stroke="#c9a15a" stroke-width="1"');
      s += wallTextL(4.8, 3.5, "Salah Group · موبايل", 13, "#fff");
      s += plant(12.9, 1.1) + cube(.2, 5.2, 0, .9, .9, 2.6, ["#d9e6f2", "#aab8c6", "#c3d1de"]) + cube(.35, 5.35, 2.6, .6, .6, .8, ["#bfe3ff", "#8fb8d8", "#a9cde8"]);
      var a = station({ x: 1.6, y: 3.2, front: true, staff: STAFF.office, key: "office", prop: function (x, y) { return papers(x, y) + mug(x + 2.5, y + .3, "#c9a15a"); } });
      var b = station({ x: 6.6, y: 3.2, front: true, staff: STAFF.accounts, key: "accounts", prop: function (x, y) { return calculator(x, y) + cube(x + 2.3, y + .2, 2.46, .5, .5, .3, ["#2f6fb0", "#1f4f8a", "#28609f"]); } });
      var c = station({ x: 1.6, y: 8.4, front: true, staff: STAFF.marketing, key: "marketing", prop: function (x, y) { return ringLight(x, y); } });
      var dd = station({ x: 6.6, y: 8.4, front: true, staff: STAFF.service, key: "service", prop: function (x, y) { return deskPhone(x, y); } });
      s += a.svg + b.svg + c.svg + dd.svg;
      // طاولة اجتماعات
      s += cube(11.6, 5.2, 0, 1.6, 1.2, 2.4, WHITE) + cube(11.8, 5.35, 2.4, 1.2, .9, .5, ["#4a4f5c", "#2b2e36", "#3a3d46"]);
      s += plant(12.6, 10.5);
      s += plant(1.1, 12.9);
      return { svg: s, spots: { office: a.head, accounts: b.head, marketing: c.head, service: dd.head } };
    },
    admin: function () {
      var s = room({ floor: "#8a5a3a", lines: "#6b4428", wallL: "#efe7dc", wallR: "#f6f0e7", base: "#3a2414" });
      s += windows(1.2, 12.8, 1.2, 5);
      // مكتبة ولوحة
      s += cube(0, 1.5, 0, .6, 4.5, 4.6, ["#6b4428", "#4e3019", "#5a3a20"]);
      [.6, 1.7, 2.8, 3.9].forEach(function (z, r) {
        for (var i = 0; i < 9; i++) s += poly([P(.6, 1.7 + i * .47, z), P(.6, 2.05 + i * .47, z), P(.6, 2.05 + i * .47, z + .8 - (i + r) % 3 * .12), P(.6, 1.7 + i * .47, z + .8 - (i + r) % 3 * .12)], ["#8a1030", "#2f6fb0", "#c9a15a", "#1f9d55", "#e8e1d4", "#7a4fb0"][(i + r * 2) % 6]);
      });
      s += quadL(6.6, 10.8, 2.3, 4.6, "#c9a15a") + quadL(6.8, 10.6, 2.45, 4.45, "#7a0c28");
      s += wallTextL(8.7, 3.55, "Salah Group", 15, "#fff");
      // سجادة
      s += quadFloor(2.5, 3.6, 11.8, 11.2, 0, "#7a0c28") + quadFloor(2.8, 3.9, 11.5, 10.9, 0, "none", ' stroke="#c9a15a" stroke-width="1.5"');
      // كنباية
      s += cube(.6, 8.6, 0, 1.2, 4, 1.1, ["#2b2e36", "#1c1e24", "#24262e"]) + cube(.6, 8.6, 1.1, .35, 4, 1, ["#2b2e36", "#1c1e24", "#24262e"]);
      s += plant(12.9, 1.1) + plant(1.1, 12.9);
      // كرسي المدير الكبير والمدير
      var px = 7.2, py = 5.1, LEATHER = ["#5a0f22", "#2e0410", "#3e0818"];
      s += chairBack(px, py, 1, LEATHER, true) + chairSeat(px, py, LEATHER, true);
      s += person(px, py, STAFF.boss, true, "boss", "boss-person");
      // الطاولة التنفيذية
      s += cube(4, 6, 0, 6.4, 2.2, 2.3, ["#6b2a1a", "#3e1408", "#52200f"]) + cube(3.9, 5.9, 2.3, 6.6, 2.4, .18, ["#7a3420", "#4a1a0c", "#5e2614"]);
      s += poly([P(5.8, 8.2, .9), P(8.6, 8.2, .9), P(8.6, 8.2, 1.6), P(5.8, 8.2, 1.6)], "#c9a15a") + faceTextY(7.2, 8.2, 1.08, "المدير", 9, "#2b0010");
      s += monitor(8.6, 7.1, false) + keyboard(7.2, 6.6) + mug(5, 6.6, "#fff") + cube(9.6, 6.3, 2.48, .1, .1, .9, ["#c9a15a", "#9a7a3a", "#b08c4a"]) + cube(9.3, 6.1, 3.3, .6, .4, .2, ["#c9a15a", "#9a7a3a", "#b08c4a"]);
      // كراسي الضيوف
      s += chairSeat(5.6, 10) + chairBack(5.6, 10, -1) + chairSeat(8.8, 10) + chairBack(8.8, 10, -1);
      return { svg: s, spots: { manager: P(px, py, 4.25) } };
    },
    kitchen: function () {
      var s = room({ floor: "#e9e9e9", lines: "#bdbdbd", wallL: "#fbfbfb", wallR: "#ffffff", base: "#c9ced6" });
      for (var i = 0; i < ROOM; i += 2) for (var j = 0; j < ROOM; j += 2) s += quadFloor(i, j, i + 1, j + 1, 0, "#d6d6d6");
      var STEEL = ["#e3e7ec", "#aab1ba", "#c6ccd4"];
      s += windows(9.5, 13, 2.8, 4.9);
      // كاونتر عالحيط، غاز، شفّاط، خزاين
      s += cube(1.4, 0, 0, 8, 1.4, 2.3, STEEL) + cube(4.2, 0, 2.3, 3.4, 1.4, .06, DARK);
      [[4.8, .4], [6.8, .4], [4.8, 1], [6.8, 1]].forEach(function (b) { s += disc(b[0], b[1], 2.37, .25, "none", ' stroke="#888" stroke-width="1.4"'); });
      s += cube(4.2, 0, 4, 3.4, 1.2, .9, STEEL) + cube(1.4, 0, 3.4, 2.6, .7, 1.4, ["#fff", "#d8d8d8", "#ececec"]) + cube(7.8, 0, 3.4, 1.6, .7, 1.4, ["#fff", "#d8d8d8", "#ececec"]);
      s += cube(5.2, .3, 2.36, .8, .8, .5, ["#555", "#333", "#444"]);
      // براد كبير ومجلى
      s += cube(0, 1.5, 0, 1.5, 1.7, 4.4, STEEL) + cube(0, 3.2, 0, 1.5, 1.7, 4.4, STEEL);
      s += cube(0, 7, 0, 1.4, 5, 2.3, STEEL) + quadFloor(.3, 8.5, 1.1, 10, 2.31, "#8a939e");
      // الشيف واقف ورا طاولة التحضير
      s += person(7.3, 5.6, STAFF.chef, true, "chef", null, 1.95);
      // طاولة التحضير بالنص
      s += cube(4.8, 6.4, 0, 5, 2.4, 2.3, STEEL) + cube(5.4, 6.9, 2.3, 1.4, .9, .1, ["#d9a066", "#a86f3c", "#c0844a"]);
      s += disc(8.4, 7.5, 2.3, .45, "#fff") + disc(8.4, 7.5, 2.42, .3, "#e07a1f");
      s += quadL(6, 10.4, 2.8, 4.4, "#e07a1f") + wallTextL(8.2, 3.4, "Salah Group · مطبخ", 12, "#fff");
      // مسؤول الطلبيات عطاولتو
      var o = station({ x: 2.4, y: 10.4, front: true, staff: STAFF.clerk, key: "orders", prop: function (x, y) { return papers(x, y) + mug(x + 2.5, y + .3, "#e07a1f"); } });
      s += o.svg + plant(12.9, 12.9);
      return { svg: s, spots: { chef: P(7.3, 5.6, 4.5), orders: o.head } };
    },
    dev: function () {
      var s = room({ floor: "#5d636e", lines: "#4a4f58", wallL: "#e6e9ef", wallR: "#eef1f6", base: "#2f5fb0" });
      s += windows(1.5, 12.5, 1.3, 4.9);
      s += quadL(1.2, 5.6, 2.2, 4.6, "#fff", ' stroke="#aab" stroke-width="1"');
      s += poly([P(0, 1.8, 4), P(0, 3.2, 4.2), P(0, 4.2, 3.4)], "none", ' stroke="#2f5fb0" stroke-width="1.6"') + quadL(4.4, 5.2, 3.4, 4.2, "none", ' stroke="#e2283a" stroke-width="1.4"');
      s += quadL(6.4, 10.8, 2.8, 4.3, "#2f5fb0") + wallTextL(8.6, 3.4, "Salah Group · برمجة", 12, "#fff");
      var spots = {};
      [3.2, 8].forEach(function (y, r) {
        [1.8, 5, 8.2].forEach(function (x, c) {
          var who = r === 0 && c === 1 ? "pm" : r === 1 && c === 0 ? "designer" : null;
          var st = station({ x: x, y: y, w: 3.1, front: false, dual: true, screen: who === "designer" ? EDIT : CODE, screen2: who === "pm" ? SHEET : CODE, staff: who ? STAFF[who] : null, key: who });
          s += st.svg;
          if (who) spots[who] = st.head;
        });
      });
      s += plant(12.9, 1.1) + plant(12.9, 12.9);
      return { svg: s, spots: spots };
    },
    media: function () {
      var s = room({ floor: "#4a3426", lines: "#3a281c", wallL: "#2c3a34", wallR: "#33433c", base: "#c9a15a", top: "#1e2a25" });
      for (var i = 0; i < 6; i++) s += quadR(1 + i * 2, 2.7 + i * 2, .8, 1.9, "#3d5048");
      // شاشة كبيرة عليها جامع
      s += quadR(3.5, 10.5, 2.3, 5, "#0f1a2e") + quadR(3.6, 10.4, 2.4, 4.9, "url(#g-night)");
      var c = P(7, 0, 3.2);
      s += '<g transform="matrix(0.866 0.5 0 1 ' + c[0] + " " + c[1] + ')" fill="#c9a15a"><ellipse cx="0" cy="-4" rx="14" ry="11"/><rect x="-16" y="-4" width="32" height="13"/><rect x="24" y="-24" width="4.5" height="33"/><path d="M23 -24 l3.2 -8 l3.3 8z"/><rect x="-1" y="-20" width="2" height="6"/></g>';
      // زخرفة: نجمة تمانية
      var st = P(0, 3, 3.6), star = "";
      for (var k = 0; k < 2; k++) star += '<rect x="-14" y="-14" width="28" height="28" transform="rotate(' + (k * 45) + ')" fill="none" stroke="#c9a15a" stroke-width="2.2"/>';
      s += '<g transform="matrix(0.866 -0.5 0 1 ' + st[0] + " " + st[1] + ')">' + star + '<circle r="6" fill="#c9a15a"/></g>';
      s += quadL(5.6, 10, 2.6, 4, "#1f7a5a") + wallTextL(7.8, 3.15, "Salah Group · ميديا", 12, "#fff");
      // طاولة المونتاج: المونتير قدام شاشات التايملاين
      var ed = station({ x: 3.6, y: 4.6, w: 5, front: false, dual: true, screen: EDIT, chair: DARK, staff: STAFF.editor, key: "editor" });
      s += ed.svg;
      // المصمّمة عطاولتها
      var ds = station({ x: 9.4, y: 9.8, front: true, staff: STAFF.mdesigner, key: "mdesigner", chair: DARK, prop: function (x, y) { return mug(x + .3, y + .3, "#c9a15a"); } });
      s += ds.svg;
      // كاميرا عالستاند وضو
      var cx = 12.6, cy = 6.4;
      s += cube(cx - .05, cy - .05, 0, .1, .1, 3, LEG) + cube(cx - .45, cy - .3, 3, .9, .6, .55, DARK) + disc(cx + .45, cy, 3.25, .18, "#8ab4f8");
      s += cube(2.35, 9.95, 0, .1, .1, 3.2, LEG) + cube(1.8, 9.6, 3.2, 1.2, .8, .9, ["#fff", "#ddd", "#f2f2f2"]);
      s += cube(1.4, 11.6, 0, 4, 1.2, 1.1, ["#5a3a20", "#3a2414", "#4a2e18"]) + cube(1.4, 12.5, 1.1, 4, .35, 1, ["#5a3a20", "#3a2414", "#4a2e18"]);
      return { svg: s, spots: { editor: ed.head, mdesigner: ds.head } };
    }
  };

  // ================= المبنى من برّا =================
  var BLD = { x: 70, w: 260, top: 62, fh: 44 };
  function plant2(x, y) { return '<rect x="' + (x - 7) + '" y="' + (y - 12) + '" width="14" height="12" fill="#8a5a3a"/><circle cx="' + x + '" cy="' + (y - 20) + '" r="11" fill="#2e8b57"/>'; }
  function building() {
    var s = '<rect width="400" height="310" fill="url(#g-sky)"/>';
    s += '<circle cx="350" cy="40" r="16" fill="#ffd34d"/><circle cx="350" cy="40" r="28" fill="#ffd34d" opacity=".2"/>';
    s += '<path d="M0 250 q60-30 120-10 q70-30 140 0 q70-25 140 5 v65 h-400z" fill="#a9c8a0"/>';
    s += '<rect y="292" width="400" height="18" fill="#6b6f78"/><rect y="290" width="400" height="3" fill="#c9ced6"/>';
    var b = BLD, bottom = b.top + b.fh * 5;
    s += '<rect x="' + b.x + '" y="' + (b.top - 8) + '" width="' + b.w + '" height="' + (290 - b.top + 8) + '" fill="#000" opacity=".15" transform="translate(7 4)"/>';
    s += '<rect x="' + (b.x - 6) + '" y="' + (b.top - 8) + '" width="' + (b.w + 12) + '" height="8" fill="#3a3d46"/>';
    s += '<rect x="' + (b.x + 40) + '" y="' + (b.top - 36) + '" width="' + (b.w - 80) + '" height="25" rx="4" fill="#7a0c28" stroke="#c9a15a" stroke-width="1.5"/><text x="200" y="' + (b.top - 18) + '" text-anchor="middle" font-size="15" font-weight="800" fill="#fff" font-family="Cairo, sans-serif">SALAH GROUP</text>';
    FLOORS.forEach(function (f, i) {
      var y = b.top + i * b.fh;
      s += '<rect x="' + b.x + '" y="' + y + '" width="' + b.w + '" height="' + b.fh + '" fill="#eef0f3"/>';
      s += '<rect x="' + b.x + '" y="' + (y + b.fh - 4) + '" width="' + b.w + '" height="4" fill="' + f.color + '"/>';
      for (var k = 0; k < 7; k++) {
        var wx = b.x + 12 + k * 34, wy = y + 7;
        s += '<rect x="' + wx + '" y="' + wy + '" width="28" height="28" rx="2" fill="' + (f.soon ? "#c9d6e2" : "#ffe7b0") + '" stroke="#9aa3ad" stroke-width="1.2"/>';
        if (!f.soon && (k === 2 || k === 3 || k === 4 || (f.key === "phones" && k === 5))) {
          s += '<circle cx="' + (wx + 14) + '" cy="' + (wy + 15) + '" r="4" fill="#3a2a1a"/><path d="M' + (wx + 6) + " " + (wy + 28) + ' q8 -10 16 0z" fill="' + f.color + '"/>';
        }
        s += '<path d="M' + (wx + 3) + " " + (wy + 3) + ' l9 0 -8 22 h-1z" fill="#fff" opacity=".35"/>';
      }
    });
    s += '<rect x="' + b.x + '" y="' + bottom + '" width="' + b.w + '" height="' + (290 - bottom) + '" fill="#3a3d46"/>';
    s += '<rect x="170" y="' + (bottom + 4) + '" width="60" height="' + (286 - bottom) + '" fill="#8fc3e8"/><path d="M200 ' + (bottom + 4) + " v" + (286 - bottom) + '" stroke="#3a3d46" stroke-width="2"/>';
    s += plant2(150, 290) + plant2(250, 290);
    return s;
  }

  // ================= التبديل بين الطوابق =================
  var desks = Array.prototype.slice.call(wrap.querySelectorAll(".desk"));
  var grid = wrap.querySelector(".desk-grid");
  var door = wrap.querySelector(".door");
  var soon = document.getElementById("floor-soon");
  var tag = document.getElementById("floor-tag");
  var lift = document.getElementById("elevator");
  var bfloors = [];
  var current = null;

  function place(el, head, w, h, up) {
    var l = (head[0] - w / 2) / VW * 100, t = (head[1] - (up || 34)) / VH * 100;
    el.style.left = Math.max(0, Math.min(100 - w / VW * 100, l)).toFixed(2) + "%";
    el.style.top = Math.max(0, t).toFixed(2) + "%";
    el.style.width = (w / VW * 100).toFixed(2) + "%";
    el.style.height = (h / VH * 100).toFixed(2) + "%";
  }
  function floorOfDesk(job) {
    for (var i = 0; i < desks.length; i++) {
      var jobs = (desks[i].getAttribute("data-jobs") || "").split(" ");
      if (jobs.indexOf(job) >= 0) return desks[i].getAttribute("data-floor");
    }
    return null;
  }

  // أزرار الطوابق بصفحة المبنى
  FLOORS.forEach(function (f, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bfloor";
    b.innerHTML = "<b></b><span></span>";
    b.querySelector("b").textContent = f.n + " · " + f.icon + " " + f.name;
    var staffN = desks.filter(function (d) { return d.getAttribute("data-floor") === f.key; }).length;
    b.querySelector("span").textContent = f.soon ? "قيد التجهيز" : (f.key === "admin" ? "المدير" : staffN + " موظفين");
    b.style.left = (BLD.x / VW * 100) + "%";
    b.style.width = (BLD.w / VW * 100) + "%";
    b.style.top = ((BLD.top + i * BLD.fh) / VH * 100) + "%";
    b.style.height = (BLD.fh / VH * 100) + "%";
    b.addEventListener("click", function () { go(f.key, true); });
    grid.appendChild(b);
    bfloors.push(b);
  });
  if (door) {
    door.style.left = "40%"; door.style.width = "20%";
    door.style.top = ((BLD.top + 5 * BLD.fh) / VH * 100) + "%";
    door.style.height = ((290 - BLD.top - 5 * BLD.fh) / VH * 100) + "%";
  }

  // الأسانسير
  function renderLift() {
    if (!lift) return;
    lift.textContent = "";
    [{ key: "building", icon: "🏢", name: "المبنى" }].concat(FLOORS).forEach(function (f) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip-btn lift-btn";
      b.setAttribute("data-floor", f.key);
      b.textContent = f.icon + " " + f.name;
      b.setAttribute("aria-pressed", f.key === current ? "true" : "false");
      b.addEventListener("click", function () { go(f.key, true); });
      lift.appendChild(b);
    });
  }

  function go(key, user) {
    if (key !== current) {
      current = key;
      try { sessionStorage.setItem("sg_floor", key); } catch (e) {}
      var f = floorOf(key), spots = {};
      wrap.setAttribute("data-floor", key);
      var svg = '<svg viewBox="0 0 ' + VW + " " + VH + '" preserveAspectRatio="xMidYMid meet" focusable="false">' + DEFS;
      if (key === "building") svg += building();
      else {
        var r = DRAW[key]();
        svg += '<rect width="400" height="310" fill="' + (key === "media" ? "#1b2420" : "#dfe3e8") + '"/>' + r.svg;
        spots = r.spots;
      }
      host.innerHTML = svg + '<rect width="400" height="310" fill="url(#g-vig)" pointer-events="none"/></svg>';
      desks.forEach(function (d) {
        var mine = d.getAttribute("data-floor") === key;
        d.hidden = !mine;
        if (!mine) return;
        var k = d.getAttribute("data-desk") === "manager" ? "manager" : (/emp-(\w+)/.exec(d.className) || [])[1];
        if (spots[k]) place(d, spots[k], k === "manager" ? 120 : 104, k === "manager" ? 104 : 74, k === "manager" ? 46 : 34);
      });
      bfloors.forEach(function (b) { b.hidden = key !== "building"; });
      if (door) door.hidden = key !== "building";
      if (soon) soon.hidden = !(f && f.soon);
      if (tag) { tag.hidden = !f; if (f) tag.textContent = "الطابق " + f.n + " · " + f.icon + " " + f.name; }
      renderLift();
    }
    // من الأسانسير: إذا الشغل المفتوح مش من هالطابق، افتح شغل أول موظف فيه
    if (user && window.SGOffice && floorOfDesk(document.body.getAttribute("data-desk")) !== key) {
      var first = desks.filter(function (d) { return d.getAttribute("data-floor") === key; })[0];
      if (first && !(first.getAttribute("data-desk") === "manager" && document.body.classList.contains("mode-me"))) SGOffice.showDesk(first.getAttribute("data-desk"));
    }
  }

  // كل ما تغيّر الشغل المفتوح (من كبسة، من المدير، من التبديل)، منروح عطابقو
  new MutationObserver(function () {
    var fl = floorOfDesk(document.body.getAttribute("data-desk"));
    if (fl && fl !== current && current !== "building") go(fl, false);
    else if (fl && current === "building") go(fl, false);
  }).observe(document.body, { attributes: true, attributeFilter: ["data-desk"] });

  go(floorOfDesk(document.body.getAttribute("data-desk")) || "phones", false);

  // ================= المدير بيعطي أوامر =================
  var bossEl = wrap.querySelector('.desk[data-desk="manager"]');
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
    app_issues: ["check", "شو الغلطات بالتطبيق؟"],
    kitchen_menu: ["kmenu", "يا شيف، شو عنا بالمنيو؟"],
    kitchen_orders: ["korders", "سجّلي الطلبية"],
    dev_projects: ["dprojects", "شو وضع المشاريع؟"],
    media_requests: ["mrequests", "شو طلبات المونتاج؟"],
    media_occasions: ["mcalendar", "شو المناسبات الجاية؟"]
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
  // الموظف بيرد. إذا طابقو مش مفتوح، بيضوي زر طابقو بالأسانسير
  function staffAnswers(job) {
    var d = wrap.querySelector('.desk[data-jobs~="' + job + '"]');
    if (!d || d === bossEl) return;
    var fl = d.getAttribute("data-floor");
    if (fl !== current) {
      var lb = lift && lift.querySelector('[data-floor="' + fl + '"]');
      if (lb) { lb.classList.remove("ping-lift"); void lb.offsetWidth; lb.classList.add("ping-lift"); }
      return;
    }
    var b = d.querySelector(".desk-say");
    if (!b) { b = document.createElement("span"); b.className = "desk-say"; b.setAttribute("aria-hidden", "true"); d.appendChild(b); }
    b.textContent = "تمام 👍";
    d.classList.remove("working");
    void d.offsetWidth;
    d.classList.add("working");
    var m = /emp-(\w+)/.exec(d.className);
    var fig = m && host.querySelector(".fig-" + m[1]);
    if (fig) fig.classList.add("busy");
    clearTimeout(d._t);
    d._t = setTimeout(function () { d.classList.remove("working"); if (fig) fig.classList.remove("busy"); }, 2600);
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

  window.SGScene = { go: go, floors: FLOORS };
})();
