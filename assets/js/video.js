// استوديو الفيديو: فيديوهات قصيرة متحركة بألوان المحل، بتنرسم وبتتسجّل بالمتصفح (canvas + MediaRecorder)
// ببلاش. الأسعار من التطبيق. MP4 إذا المتصفح بيدعم، وإلا WebM.
(function () {
  "use strict";

  var $ = SG.$;
  var canvas = $("vid-canvas"), ctx = canvas.getContext("2d");
  var FONT = "Cairo, system-ui, sans-serif";
  var PHONE = SG.SHOP.phone.replace(/(\d{2})(\d{3})(\d{3})/, "$1 $2 $3");
  var SITE_SHORT = SG.SHOP.siteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
  var format = "story";
  var playing = null;       // requestAnimationFrame id
  var recording = false;
  var photo = null;         // صورة المنتج من التلفون
  var logo = new Image();
  logo.src = document.querySelector('link[rel="icon"]').getAttribute("href");

  // ================= أدوات الحركة =================
  function clamp(x) { return Math.max(0, Math.min(1, x)); }
  function prog(t, start, dur) { return clamp((t - start) / dur); }
  function easeOut(x) { return 1 - Math.pow(1 - x, 3); }
  function easeBack(x) { var c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }
  function lerp(a, b, x) { return a + (b - a) * x; }

  function font(w, s) { return w + " " + Math.round(s) + "px " + FONT; }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function fit(text, w, size, maxW) {
    var s = size;
    ctx.font = font(w, s);
    while (s > 16 && ctx.measureText(text).width > maxW) { s -= 2; ctx.font = font(w, s); }
    return s;
  }

  // بيرسم نص بشفافية وحركة (طلوع من تحت أو من اليمين)
  function textIn(text, x, y, opts) {
    var p = opts.p;
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = clamp(p * 1.4) * (opts.alpha == null ? 1 : opts.alpha);
    var dx = opts.fromRight ? (1 - easeOut(p)) * 90 * U : 0;
    var dy = opts.fromRight ? 0 : (1 - easeOut(p)) * 50 * U;
    ctx.fillStyle = opts.color || "#fff";
    ctx.textAlign = opts.align || "center";
    var s = fit(text, opts.weight || 800, opts.size, opts.maxW || W - 140 * U);
    ctx.font = font(opts.weight || 800, s);
    ctx.fillText(text, x + dx, y + dy);
    ctx.restore();
  }

  var W = 1080, H = 1920, U = 1;

  // ================= الخلفية والإطار =================
  function background(t) {
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#8a1030");
    g.addColorStop(1, "#4a0014");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // حلقات ذهبية بتدور شوي
    ctx.save();
    ctx.strokeStyle = "rgba(201,161,90,.20)";
    ctx.lineWidth = 56 * U;
    var a = t * 0.25;
    ctx.beginPath(); ctx.arc(80 * U + Math.cos(a) * 20 * U, H - 80 * U, 300 * U, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(W - 30 * U, 140 * U + Math.sin(a) * 20 * U, 170 * U, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // نجوم صغيرة طايرة
    ctx.save();
    for (var i = 0; i < 26; i++) {
      var sx = ((i * 397) % 1000) / 1000 * W;
      var sy = (((i * 613) % 1000) / 1000 * H - t * (20 + (i % 5) * 12) * U) % H;
      if (sy < 0) sy += H;
      ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(t * 2 + i));
      ctx.fillStyle = i % 3 ? "#e6c587" : "#fff";
      ctx.beginPath(); ctx.arc(sx, sy, (2 + (i % 3)) * U, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function header(t, big) {
    var p = easeBack(prog(t, 0.1, 0.7));
    if (p <= 0) return;
    var ls = (big ? 150 : 120) * U, top = (format === "story" ? 120 : 60) * U;
    ctx.save();
    ctx.globalAlpha = clamp(p);
    var cx = W - 70 * U - ls / 2, cy = top + ls / 2;
    ctx.translate(cx, cy); ctx.scale(p, p); ctx.translate(-cx, -cy);
    if (logo.complete && logo.naturalWidth) {
      ctx.save(); roundRect(W - 70 * U - ls, top, ls, ls, 26 * U); ctx.clip();
      ctx.drawImage(logo, W - 70 * U - ls, top, ls, ls); ctx.restore();
    }
    ctx.restore();
    textIn("Salah Group", W - 100 * U - ls, top + ls * 0.38, { p: prog(t, 0.4, 0.6), size: 58 * U, align: "right", fromRight: true });
    textIn("كروت · إنترنت · أكسسوارات", W - 100 * U - ls, top + ls * 0.8, { p: prog(t, 0.6, 0.6), size: 32 * U, weight: 700, color: "#e6c587", align: "right", fromRight: true });
  }

  function cta(t, start) {
    var p = prog(t, start, 0.8);
    if (p <= 0) return;
    var e = easeBack(p);
    var y = H - (format === "story" ? 230 : 130) * U;
    var bw = 700 * U, bh = 110 * U;
    var pulse = 1 + 0.03 * Math.sin((t - start) * 6) * clamp((t - start - 0.8) * 2);
    ctx.save();
    ctx.globalAlpha = clamp(p * 1.5);
    ctx.translate(W / 2, y + (1 - e) * 120 * U);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "#1f9d55";
    ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 30 * U;
    roundRect(-bw / 2, -bh / 2, bw, bh, bh / 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = font(800, 54 * U);
    ctx.fillText("اطلب واتساب ⁦" + PHONE + "⁩", 0, 4 * U);
    ctx.restore();
    textIn(SITE_SHORT, W / 2, y + bh / 2 + 60 * U, { p: prog(t, start + 0.4, 0.6), size: 30 * U, weight: 600, color: "rgba(255,255,255,.8)" });
  }

  // ================= القوالب =================
  // كل قالب: { dur: ثواني، draw: function(t) }

  function tplPrices(type) {
    var c = SGSocial.content(type);
    var rows = c.rows.slice(0, format === "story" ? 9 : 7);
    var rowsStart = 1.8, stagger = 0.42;
    var rowsEnd = rowsStart + stagger * rows.length + 0.6;
    var dur = Math.max(11, rowsEnd + 4.2);
    return {
      dur: dur,
      draw: function (t) {
        background(t);
        header(t);
        var y0 = (format === "story" ? 420 : 250) * U;
        var title = c.emoji + " " + c.title + " " + c.emoji;
        var tp = prog(t, 0.9, 0.7);
        ctx.save();
        var s = 1 + 0.15 * (1 - easeBack(tp));
        ctx.translate(W / 2, y0); ctx.scale(s, s); ctx.translate(-W / 2, -y0);
        textIn(title, W / 2, y0, { p: tp, size: (format === "story" ? 100 : 80) * U });
        ctx.restore();
        textIn(c.sub, W / 2, y0 + 95 * U, { p: prog(t, 1.3, 0.6), size: 42 * U, weight: 700, color: "#e6c587" });

        // كرت الأسعار
        var top = y0 + 160 * U;
        var footer = (format === "story" ? 330 : 210) * U;
        var rh = Math.min((format === "story" ? 118 : 86) * U, (H - top - footer - 40 * U) / Math.max(rows.length, 1));
        var cardH = rh * rows.length + 40 * U;
        var cp = easeOut(prog(t, 1.4, 0.6));
        if (cp > 0) {
          ctx.save();
          ctx.globalAlpha = cp;
          ctx.fillStyle = "rgba(255,255,255,.97)";
          roundRect(70 * U, top, W - 140 * U, cardH * cp, 34 * U); ctx.fill();
          ctx.restore();
        }
        var fs = Math.min(rh * 0.42, 48 * U);
        rows.forEach(function (r, i) {
          var rp = prog(t, rowsStart + i * stagger, 0.55);
          if (rp <= 0) return;
          var cy = top + 20 * U + rh * i + rh / 2;
          ctx.save();
          ctx.globalAlpha = clamp(rp * 1.6);
          var dx = (1 - easeOut(rp)) * 120 * U;
          if (i > 0) {
            ctx.strokeStyle = "#eadfe2"; ctx.lineWidth = 2 * U;
            ctx.beginPath(); ctx.moveTo(110 * U, cy - rh / 2); ctx.lineTo(W - 110 * U, cy - rh / 2); ctx.stroke();
          }
          ctx.textBaseline = "middle";
          var priceText = r.price;
          ctx.textAlign = "left"; ctx.fillStyle = "#c4001a"; ctx.font = font(800, fs);
          var pw = ctx.measureText(r.price).width;
          ctx.fillText(priceText, 110 * U - dx * 0.3, cy);
          ctx.textAlign = "right"; ctx.fillStyle = "#1a1a1a";
          fit(r.name, 700, fs, W - 220 * U - pw - 30 * U);
          ctx.fillText(r.name, W - 110 * U + dx, cy);
          ctx.restore();
        });

        // لمعة بتمرق عالكرت بعد ما يخلصوا السطور
        var sp = prog(t, rowsEnd, 1.0);
        if (sp > 0 && sp < 1) {
          ctx.save();
          roundRect(70 * U, top, W - 140 * U, cardH, 34 * U); ctx.clip();
          var gx = lerp(-300 * U, W + 300 * U, sp);
          var sg = ctx.createLinearGradient(gx - 150 * U, 0, gx + 150 * U, 0);
          sg.addColorStop(0, "rgba(255,255,255,0)");
          sg.addColorStop(0.5, "rgba(255,230,180,.45)");
          sg.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = sg;
          ctx.fillRect(70 * U, top, W - 140 * U, cardH);
          ctx.restore();
        }
        cta(t, rowsEnd + 0.4);
      }
    };
  }

  // خطوات: تفعيل اليوشير، أو إلغاء اليوشير القديم
  var STEPS = {
    activate: {
      title: "⚡ فعّل اليوشير", sub: "بكبسة وحدة!", done: "✅ صار عندك إنترنت!", tap: 1,
      steps: [
        { icon: "🔗", title: "اكبس عالرابط", text: "يلي منبعتلك ياه عالواتساب" },
        { icon: "👆", title: "اكبس الزر الأحمر", text: "\"فعّل يوشير هلّق\"" },
        { icon: "✉️", title: "اكبس إرسال", text: "بالرسائل، وخلصنا!" }
      ]
    },
    cancel: {
      title: "❌ ألغي اليوشير القديم", sub: "قبل ما تاخد يوشير جديد", done: "✅ انلغى! هلّق خود يوشير جديد", tap: 0,
      steps: [
        { icon: "📞", title: "اطلب هالكود واكبس اتصال", text: "*111*7*2*1*2#", code: true },
        { icon: "💬", title: "بتطلعلك رسالة من ألفا", text: "فيها كلمة Confirm" },
        { icon: "✉️", title: "اكتب الرقم يلي جنب Confirm", text: "واكبس إرسال (Send)" }
      ]
    }
  };

  function tplSteps(kind) {
    var cfg = STEPS[kind] || STEPS.activate;
    var steps = cfg.steps;
    var dur = 12.5;
    return {
      dur: dur,
      draw: function (t) {
        background(t);
        header(t);
        var y0 = (format === "story" ? 430 : 225) * U;
        textIn(cfg.title, W / 2, y0, { p: prog(t, 0.9, 0.6), size: (format === "story" ? 96 : 76) * U });
        textIn(cfg.sub, W / 2, y0 + 105 * U, { p: prog(t, 1.3, 0.6), size: (format === "story" ? 80 : 62) * U, color: "#e6c587" });

        var top = y0 + (format === "story" ? 220 : 150) * U;
        var ch = (format === "story" ? 220 : 124) * U, gap = (format === "story" ? 40 : 16) * U;
        steps.forEach(function (s, i) {
          var p = prog(t, 2.2 + i * 1.6, 0.7);
          if (p <= 0) return;
          var e = easeBack(p);
          var y = top + i * (ch + gap);
          ctx.save();
          ctx.globalAlpha = clamp(p * 1.5);
          ctx.translate(W / 2, y + ch / 2); ctx.scale(lerp(0.8, 1, e), lerp(0.8, 1, e)); ctx.translate(-W / 2, -(y + ch / 2));
          ctx.fillStyle = "rgba(255,255,255,.97)";
          roundRect(70 * U, y, W - 140 * U, ch, 34 * U); ctx.fill();
          // الرقم
          var r = ch * 0.32;
          ctx.fillStyle = "#e2001a";
          ctx.beginPath(); ctx.arc(W - 70 * U - 40 * U - r, y + ch / 2, r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.font = font(800, r * 1.1);
          ctx.fillText(String(i + 1), W - 70 * U - 40 * U - r, y + ch / 2 + 4 * U);
          // النص
          ctx.textAlign = "right"; ctx.fillStyle = "#1a1a1a";
          var tx = W - 70 * U - 80 * U - 2 * r;
          var room = tx - 270 * U; // مسافة للأيقونة عالشمال
          fit(s.title, 800, ch * 0.24, room);
          ctx.fillText(s.title, tx, y + ch * 0.38);
          if (s.code) {
            // الكود: كبير وأحمر، ومن الشمال لليمين متل ما بينكتب عالتلفون
            ctx.save();
            ctx.direction = "ltr";
            ctx.fillStyle = "#c4001a";
            fit(s.text, 800, ch * 0.24, room);
            ctx.fillText(s.text, tx, y + ch * 0.72);
            ctx.restore();
          } else {
            ctx.fillStyle = "#5f5f66";
            fit(s.text, 600, ch * 0.16, room);
            ctx.fillText(s.text, tx, y + ch * 0.7);
          }
          // الأيقونة
          ctx.textAlign = "center";
          ctx.font = font(400, ch * 0.4);
          ctx.fillText(s.icon, 70 * U + 110 * U, y + ch / 2 + 6 * U);
          ctx.restore();

          // كبسة إصبع (عالزر الأحمر بالتفعيل، وعالاتصال بالإلغاء)
          if (i === cfg.tap) {
            var tp = prog(t, 2.2 + i * 1.6 + 0.8, 0.8);
            if (tp > 0 && tp < 1) {
              ctx.save();
              ctx.strokeStyle = "rgba(226,0,26," + (1 - tp) + ")";
              ctx.lineWidth = 8 * U;
              ctx.beginPath(); ctx.arc(70 * U + 110 * U, y + ch / 2, (40 + tp * 90) * U, 0, Math.PI * 2); ctx.stroke();
              ctx.restore();
            }
          }
        });

        // ✅ خلصنا
        var dp = prog(t, 7.4, 0.7);
        if (dp > 0) {
          var dy = top + 3 * (ch + gap) + (format === "story" ? 90 : 34) * U;
          ctx.save();
          var e2 = easeBack(dp);
          ctx.globalAlpha = clamp(dp * 1.5);
          ctx.translate(W / 2, dy); ctx.scale(e2, e2);
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillStyle = "#4ade80";
          ctx.font = font(800, (format === "story" ? 84 : 60) * U);
          fit(cfg.done, 800, (format === "story" ? 84 : 52) * U, W - 140 * U);
          ctx.fillText(cfg.done, 0, 0);
          ctx.restore();
        }
        cta(t, 8.6);
      }
    };
  }

  function tplIntro() {
    var lines = ["💳 كروت وتشريج ألفا وتاتش", "📶 يوشير وباقات إنترنت", "📱 كفرات لكل الموديلات", "🎧 سماعات وشواحن وأكسسوارات"];
    var dur = 12;
    return {
      dur: dur,
      draw: function (t) {
        background(t);
        // اللوغو الكبير بالنص، وبعدين بيطلع لفوق
        var p = easeBack(prog(t, 0.2, 1.0));
        var move = easeOut(prog(t, 2.2, 0.9));
        var size = lerp(380, 220, move) * U;
        var cy = lerp(H * 0.42, (format === "story" ? 330 : 200) * U, move);
        if (p > 0 && logo.complete && logo.naturalWidth) {
          ctx.save();
          ctx.globalAlpha = clamp(p);
          ctx.translate(W / 2, cy); ctx.scale(p, p);
          ctx.shadowColor = "rgba(230,197,135,.6)"; ctx.shadowBlur = 60 * U * (1 - move * 0.6);
          roundRect(-size / 2, -size / 2, size, size, 48 * U); ctx.fillStyle = "#000"; ctx.fill();
          ctx.shadowBlur = 0;
          roundRect(-size / 2, -size / 2, size, size, 48 * U); ctx.clip();
          ctx.drawImage(logo, -size / 2, -size / 2, size, size);
          ctx.restore();
        }
        var ny = cy + size / 2 + 90 * U;
        textIn("Salah Group", W / 2, ny, { p: prog(t, 1.2, 0.7), size: (format === "story" ? 110 : 86) * U });
        textIn("كل شي لتلفونك بمحل واحد", W / 2, ny + 100 * U, { p: prog(t, 2.6, 0.7), size: (format === "story" ? 52 : 42) * U, weight: 700, color: "#e6c587" });

        var top = ny + (format === "story" ? 220 : 170) * U;
        var lh = (format === "story" ? 125 : 82) * U;
        lines.forEach(function (l, i) {
          var lp = prog(t, 3.6 + i * 0.7, 0.6);
          if (lp <= 0) return;
          var y = top + i * lh;
          ctx.save();
          ctx.globalAlpha = clamp(lp * 1.5);
          var dx = (1 - easeOut(lp)) * 140 * U;
          ctx.fillStyle = "rgba(255,255,255,.12)";
          roundRect(110 * U + dx, y - lh * 0.4, W - 220 * U, lh * 0.8, lh * 0.4); ctx.fill();
          ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          fit(l, 700, (format === "story" ? 50 : 38) * U, W - 280 * U);
          ctx.fillText(l, W / 2 + dx, y);
          ctx.restore();
        });
        cta(t, 7.2);
      }
    };
  }

  function tplProduct(item, oldPrice) {
    var name = item ? SGSocial.nice(item.name) : "اختار منتج";
    var price = item ? SGSocial.priceOf(item) : "";
    var dur = 10;
    return {
      dur: dur,
      draw: function (t) {
        background(t);
        header(t);
        var top = (format === "story" ? 370 : 200) * U;
        // شارة "جديد / عرض"
        var bp = easeBack(prog(t, 0.8, 0.6));
        if (bp > 0) {
          ctx.save();
          ctx.translate(W / 2, top);
          ctx.rotate(Math.sin(t * 5) * 0.04);
          ctx.scale(bp, bp);
          ctx.fillStyle = "#e6c587";
          roundRect(-170 * U, -48 * U, 340 * U, 96 * U, 48 * U); ctx.fill();
          ctx.fillStyle = "#5a0019"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.font = font(800, 52 * U);
          ctx.fillText(oldPrice ? "🔥 عرض 🔥" : "✨ عنا ✨", 0, 4 * U);
          ctx.restore();
        }
        // الصورة
        var box = (format === "story" ? 720 : 470) * U;
        var iy = top + 90 * U;
        var ip = easeOut(prog(t, 1.2, 0.8));
        if (ip > 0) {
          ctx.save();
          ctx.globalAlpha = ip;
          var zoom = 1 + 0.06 * prog(t, 1.2, dur - 1.2); // زوم خفيف (Ken Burns)
          ctx.fillStyle = "#fff";
          ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 40 * U;
          roundRect((W - box) / 2, iy + (1 - ip) * 60 * U, box, box, 40 * U); ctx.fill();
          ctx.shadowBlur = 0;
          roundRect((W - box) / 2, iy + (1 - ip) * 60 * U, box, box, 40 * U); ctx.clip();
          if (photo) {
            var r = Math.max(box / photo.width, box / photo.height) * zoom;
            var pw = photo.width * r, ph = photo.height * r;
            ctx.drawImage(photo, W / 2 - pw / 2, iy + box / 2 - ph / 2 + (1 - ip) * 60 * U, pw, ph);
          } else {
            ctx.textAlign = "center"; ctx.textBaseline = "middle";
            ctx.font = font(400, box * 0.45);
            ctx.fillText("📦", W / 2, iy + box / 2);
          }
          ctx.restore();
        }
        var ty = iy + box + (format === "story" ? 110 : 70) * U;
        textIn(SGSocial.isolateNums(name), W / 2, ty, { p: prog(t, 2.0, 0.6), size: (format === "story" ? 64 : 48) * U });
        // السعر: قديم مشطوب وجديد كبير
        var pp = prog(t, 2.8, 0.7);
        if (pp > 0 && price) {
          var py = ty + (format === "story" ? 130 : 90) * U;
          ctx.save();
          var e = easeBack(pp);
          ctx.globalAlpha = clamp(pp * 1.5);
          ctx.translate(W / 2, py); ctx.scale(e, e);
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          if (oldPrice) {
            ctx.font = font(700, 44 * U);
            ctx.fillStyle = "rgba(255,255,255,.6)";
            var ow = ctx.measureText(oldPrice).width;
            ctx.fillText(oldPrice, 0, -70 * U);
            ctx.strokeStyle = "#ff5a6a"; ctx.lineWidth = 6 * U;
            ctx.beginPath(); ctx.moveTo(-ow / 2 - 10 * U, -70 * U); ctx.lineTo(ow / 2 + 10 * U, -70 * U); ctx.stroke();
          }
          ctx.fillStyle = "#fff";
          ctx.font = font(800, (format === "story" ? 96 : 72) * U);
          ctx.fillText(price, 0, 10 * U);
          ctx.restore();
        }
        cta(t, 5.6);
      }
    };
  }

  function tplCustom(title, text) {
    var lines = String(text || "").split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 6);
    if (!title) title = "عنوانك هون";
    if (!lines.length) lines = ["اكتب النص بالخانة فوق", "كل سطر بيطلع لحالو"];
    var dur = Math.max(9, 3 + lines.length * 0.9 + 4);
    return {
      dur: dur,
      draw: function (t) {
        background(t);
        header(t);
        var y0 = (format === "story" ? 560 : 300) * U;
        var tp = prog(t, 0.9, 0.8);
        ctx.save();
        var s = lerp(1.3, 1, easeOut(tp));
        ctx.translate(W / 2, y0); ctx.scale(s, s); ctx.translate(-W / 2, -y0);
        textIn(title, W / 2, y0, { p: tp, size: (format === "story" ? 104 : 82) * U });
        ctx.restore();
        var lh = (format === "story" ? 110 : 80) * U;
        lines.forEach(function (l, i) {
          textIn(l, W / 2, y0 + (format === "story" ? 190 : 140) * U + i * lh,
            { p: prog(t, 2.0 + i * 0.9, 0.6), size: (format === "story" ? 56 : 44) * U, weight: 700, color: "#f5e6c8", fromRight: true });
        });
        cta(t, 2.4 + lines.length * 0.9 + 0.6);
      }
    };
  }

  // ================= اختيار القالب =================
  function currentTemplate() {
    var tpl = $("vid-template").value;
    if (tpl === "prices") return tplPrices($("vid-prices").value);
    if (tpl === "steps") return tplSteps("activate");
    if (tpl === "cancel") return tplSteps("cancel");
    if (tpl === "intro") return tplIntro();
    if (tpl === "product") {
      var v = $("vid-product").value.split("#");
      var item = (SGApp.liveItems[v[0]] || [])[Number(v[1])];
      var old = SG.parsePrice(SG.toLatinDigits($("vid-old").value));
      var cur = item && item.live && item.live.currency === "USD" ? "USD" : "LBP";
      return tplProduct(item, old ? SG.formatPrice({ price: old, currency: cur }) : "");
    }
    return tplCustom($("vid-title").value.trim(), $("vid-text").value);
  }

  function setSize() {
    W = 1080; H = format === "story" ? 1920 : 1080; U = W / 1080;
    canvas.width = W; canvas.height = H;
    ctx.textBaseline = "middle";
    ctx.direction = "rtl";
  }

  function frame(tpl, t) {
    ctx.save();
    ctx.textBaseline = "middle";
    ctx.direction = "rtl";
    tpl.draw(t);
    ctx.restore();
  }

  // لقطة ثابتة (آخر الفيديو) للمعاينة السريعة
  function still() {
    if (playing || recording) return;
    setSize();
    var tpl = currentTemplate();
    frame(tpl, tpl.dur - 0.01);
    $("vid-status").textContent = "مدة الفيديو: " + Math.round(tpl.dur) + " ثانية";
  }

  function play(onDone) {
    stop();
    setSize();
    var tpl = currentTemplate();
    var start = performance.now();
    function tick(now) {
      var t = (now - start) / 1000;
      frame(tpl, Math.min(t, tpl.dur));
      if (t < tpl.dur) playing = requestAnimationFrame(tick);
      else { playing = null; if (onDone) onDone(); }
    }
    playing = requestAnimationFrame(tick);
    return tpl;
  }

  function stop() {
    if (playing) cancelAnimationFrame(playing);
    playing = null;
  }

  // ================= التسجيل =================
  function pickType() {
    var types = ["video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
    for (var i = 0; i < types.length; i++) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported(types[i])) return types[i];
    }
    return "";
  }

  // ---------- الطريقة الأساسية: كل لقطة لحالها (30 بالثانية) + VideoEncoder + MP4 ----------
  // ناعمة دايماً (ما بتتأثر ببطء الشاشة)، والملف بيتقدّم وبيرجع منيح.
  var FPS = 30;
  function encoderConfig(w, h) {
    var codecs = ["avc1.640028", "avc1.4d0028", "avc1.42e028", "avc1.640032"];
    var tries = codecs.map(function (c) {
      return { codec: c, width: w, height: h, bitrate: 8000000, framerate: FPS, avc: { format: "avc" } };
    });
    var i = 0;
    function next() {
      if (i >= tries.length) return Promise.resolve(null);
      var cfg = tries[i++];
      return VideoEncoder.isConfigSupported(cfg).then(function (r) { return r.supported ? cfg : next(); }, next);
    }
    return next();
  }

  function renderFrames(onProgress) {
    setSize();
    var tpl = currentTemplate();
    var total = Math.ceil(tpl.dur * FPS) + FPS / 2; // نص ثانية زيادة عآخر لقطة
    return encoderConfig(W, H).then(function (cfg) {
      if (!cfg) throw new Error("no-encoder");
      return new Promise(function (resolve, reject) {
        var samples = [], avcC = null, failed = null;
        var enc = new VideoEncoder({
          output: function (chunk, meta) {
            if (meta && meta.decoderConfig && meta.decoderConfig.description && !avcC) {
              avcC = new Uint8Array(meta.decoderConfig.description);
            }
            var data = new Uint8Array(chunk.byteLength);
            chunk.copyTo(data);
            samples.push({ data: data, key: chunk.type === "key", duration: 1000 });
          },
          error: function (e) { failed = e; }
        });
        enc.configure(cfg);
        var i = 0;
        function step() {
          if (failed) { reject(failed); return; }
          // ما منكدّس لقطات كتير بالانتظار
          if (enc.encodeQueueSize > 4) { setTimeout(step, 5); return; }
          if (i >= total) {
            enc.flush().then(function () {
              enc.close();
              if (!avcC || !samples.length) { reject(new Error("no-output")); return; }
              resolve(SGMp4Mux.mux({ width: W, height: H, timescale: FPS * 1000, samples: samples, avcC: avcC }));
            }, reject);
            return;
          }
          frame(tpl, Math.min(i / FPS, tpl.dur));
          var vf = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
          enc.encode(vf, { keyFrame: i % FPS === 0 });
          vf.close();
          i++;
          if (onProgress && i % 10 === 0) onProgress(i / total);
          // كل كم لقطة منرتاح شوي حتى الصفحة تضل ترد
          if (i % 6 === 0) setTimeout(step, 0); else step();
        }
        step();
      });
    });
  }

  // بيعمل الفيديو وبيرجّع Blob: الطريقة الأساسية، وإذا المتصفح ما بيدعمها منسجّل الشاشة
  function render(onProgress) {
    if (window.VideoEncoder && window.VideoFrame && window.SGMp4Mux) {
      recording = true;
      return renderFrames(onProgress).then(function (blob) {
        recording = false;
        still();
        return blob;
      }, function (err) {
        recording = false;
        return renderRealtime();
      });
    }
    return renderRealtime();
  }

  // ---------- الطريقة الاحتياطية: تسجيل الشاشة بالوقت الحقيقي (MediaRecorder) ----------
  function renderRealtime() {
    return new Promise(function (resolve, reject) {
      var type = pickType();
      if (!type || !canvas.captureStream) { reject(new Error("المتصفح ما بيدعم تسجيل الفيديو")); return; }
      recording = true;
      setSize();
      var stream = canvas.captureStream(30);
      // لقطة كاملة كل ثانية: الفيديو بيتقدّم وبيرجع منيح، وبينرفع أسهل
      var rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8000000, videoKeyFrameIntervalDuration: 1000 });
      var chunks = [];
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () {
        recording = false;
        stream.getTracks().forEach(function (tr) { tr.stop(); });
        var blob = new Blob(chunks, { type: type.split(";")[0] });
        // MP4 المسجّل ما فيه مدة: منكتبها إذا فينا
        if (blob.type === "video/mp4" && window.SGMp4Fix && blob.arrayBuffer) {
          blob.arrayBuffer().then(function (ab) {
            var fixed = null;
            try { fixed = SGMp4Fix.fix(ab); } catch (e) {}
            resolve(fixed ? new Blob([fixed], { type: "video/mp4" }) : blob);
          }, function () { resolve(blob); });
        } else resolve(blob);
      };
      rec.onerror = function (e) { recording = false; reject(e.error || new Error("فشل التسجيل")); };
      rec.start(250);
      play(function () {
        // نص ثانية زيادة عآخر لقطة
        setTimeout(function () { rec.stop(); }, 500);
      });
    });
  }

  function fileName(ext) {
    var tpl = $("vid-template").value;
    var sub = tpl === "prices" ? "-" + $("vid-prices").value : "";
    return "salah-group-" + tpl + sub + "-" + format + "." + ext;
  }

  var lastUrl = null, lastBlob = null;
  $("vid-make").addEventListener("click", function () {
    if (recording) return;
    var btn = $("vid-make");
    btn.disabled = true;
    $("vid-download").hidden = true;
    $("vid-share").hidden = true;
    var fast = !!(window.VideoEncoder && window.VideoFrame);
    var left = Math.round(currentTemplate().dur);
    $("vid-status").textContent = fast ? "عم نعمل الفيديو... 0%" : "عم يتسجّل الفيديو... " + left + " ثانية";
    var timer = fast ? 0 : setInterval(function () {
      left = Math.max(0, left - 1);
      $("vid-status").textContent = "عم يتسجّل الفيديو... " + left + " ثانية";
    }, 1000);
    render(function (p) {
      $("vid-status").textContent = "عم نعمل الفيديو... " + Math.round(p * 100) + "%";
    }).then(function (blob) {
      clearInterval(timer);
      lastBlob = blob;
      if (lastUrl) URL.revokeObjectURL(lastUrl);
      lastUrl = URL.createObjectURL(blob);
      var ext = blob.type.indexOf("mp4") >= 0 ? "mp4" : "webm";
      var a = $("vid-download");
      a.href = lastUrl;
      a.download = fileName(ext);
      a.hidden = false;
      if (navigator.canShare && navigator.canShare({ files: [new File([blob], a.download, { type: blob.type })] })) $("vid-share").hidden = false;
      $("vid-status").textContent = "الفيديو جاهز ✓ (" + (blob.size / 1048576).toFixed(1) + " ميغا، " + ext.toUpperCase() + ")";
      btn.disabled = false;
    }).catch(function (err) {
      clearInterval(timer);
      $("vid-status").textContent = (err && err.message) || "ما زبط عمل الفيديو";
      btn.disabled = false;
    });
  });

  $("vid-share").addEventListener("click", function () {
    if (!lastBlob) return;
    var file = new File([lastBlob], $("vid-download").download, { type: lastBlob.type });
    navigator.share({ files: [file] }).catch(function () {});
  });

  $("vid-play").addEventListener("click", function () {
    if (recording) return;
    play(function () { setTimeout(still, 800); });
  });

  // ================= الخانات =================
  function syncFields() {
    var tpl = $("vid-template").value;
    $("vid-prices-box").hidden = tpl !== "prices";
    $("vid-product-box").hidden = tpl !== "product";
    $("vid-custom-box").hidden = tpl !== "custom";
    $("vid-download").hidden = true;
    $("vid-share").hidden = true;
    still();
  }

  function fillProducts() {
    var sel = $("vid-product");
    sel.textContent = "";
    var names = { accessory: "أكسسوارات", cover: "كفرات iPhone", cover_samsung: "كفرات Samsung", cover_infinix: "كفرات Infinix",
      cover_tecno: "كفرات Tecno", recharges: "تشريجات", internet: "إنترنت" };
    ["accessory", "cover", "cover_samsung", "cover_infinix", "cover_tecno", "recharges", "internet"].forEach(function (s) {
      var items = SGApp.liveItems[s] || [];
      if (!items.length) return;
      var og = document.createElement("optgroup");
      og.label = names[s];
      items.forEach(function (it, i) {
        if (!SGSocial.priceOf(it)) return;
        var label = it.group && it.name.indexOf(it.group) < 0 && s.indexOf("cover") === 0 ? it.name + " (" + it.group + ")" : it.name;
        og.appendChild(new Option(label, s + "#" + i));
      });
      if (og.children.length) sel.appendChild(og);
    });
  }

  $("vid-photo").addEventListener("change", function () {
    var f = $("vid-photo").files[0];
    if (!f) { photo = null; still(); return; }
    var img = new Image();
    img.onload = function () { photo = img; still(); };
    img.src = URL.createObjectURL(f);
  });

  ["vid-template", "vid-prices", "vid-product"].forEach(function (id) { $(id).addEventListener("change", syncFields); });
  ["vid-old", "vid-title", "vid-text"].forEach(function (id) { $(id).addEventListener("input", still); });
  document.querySelectorAll("[data-vformat]").forEach(function (b) {
    b.addEventListener("click", function () {
      format = b.getAttribute("data-vformat");
      document.querySelectorAll("[data-vformat]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      syncFields();
    });
  });
  document.querySelectorAll('[data-desk="video"]').forEach(function (d) {
    d.addEventListener("click", function () { setTimeout(still, 0); });
  });

  // ================= البداية =================
  logo.onload = still;
  var fontsReady = document.fonts && document.fonts.load
    ? Promise.all([document.fonts.load(font(800, 40)), document.fonts.load(font(700, 40)), document.fonts.load(font(600, 40))]).catch(function () {})
    : Promise.resolve();
  fontsReady.then(still);
  SGApp.load(["recharges", "internet", "accessory", "cover", "cover_samsung", "cover_infinix", "cover_tecno"]).then(function () {
    fillProducts();
    still();
  });

  // للتجربة ولعمل الفيديوهات من برّا: SGVideo.make({template, prices, format}) -> Blob
  window.SGVideo = {
    make: function (o) {
      if (o.template) $("vid-template").value = o.template;
      if (o.prices) $("vid-prices").value = o.prices;
      if (o.title != null) $("vid-title").value = o.title;
      if (o.text != null) $("vid-text").value = o.text;
      if (o.format) format = o.format;
      syncFields();
      return render();
    },
    frameAt: function (o, t) {
      if (o.template) $("vid-template").value = o.template;
      if (o.prices) $("vid-prices").value = o.prices;
      if (o.format) format = o.format;
      setSize();
      var tpl = currentTemplate();
      frame(tpl, t == null ? tpl.dur - 0.01 : t);
      return tpl.dur;
    }
  };
})();
