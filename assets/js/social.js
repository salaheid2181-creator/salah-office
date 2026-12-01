// مكتب السوشيال: صور جاهزة، كابشن وهاشتاغات، أفكار تيكتوك، وجدول النشر
// ببلاش: الصور بتنرسم بالمتصفح (canvas)، والنشر بيعملو صاحب المحل بإيدو.
(function () {
  "use strict";

  var $ = SG.$;
  var SITE = SG.SHOP.siteUrl;
  var PHONE = SG.SHOP.phone.replace(/(\d{2})(\d{3})(\d{3})/, "$1 $2 $3");
  var appReady = false;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function store(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function storeSet(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  // ================= المنتجات من التطبيق =================
  function group(section, groupId) {
    return (SGApp.liveItems[section] || []).filter(function (it) {
      return it.id.indexOf(section + "/groups/" + groupId + "/") === 0;
    });
  }
  function priceOf(it) {
    var l = it.live || {};
    var p = l.price ? { price: l.price, currency: l.currency } : null;
    return SGApp.validPrice(p) ? SG.formatPrice(p) : "";
  }
  function numIn(s) { var m = /(\d+(?:\.\d+)?)/.exec(s); return m ? parseFloat(m[1]) : 0; }
  function byNum(a, b) { return numIn(a.name) - numIn(b.name); }
  function byPrice(a, b) { return ((a.live && a.live.price) || 0) - ((b.live && b.live.price) || 0); }

  // أسامي مرتّبة للصور (التطبيق كاتب "جيغا" و"الفا"، منوحّدن)
  function nice(name) {
    return String(name).replace(/جيغا/g, "جيجا").replace(/(^|\s)الفا(?=\s|$)/g, "$1ألفا").replace(/ام تي سي/g, "تاتش")
      .replace(/\s*\$\s*/g, "$ ").replace(/\s+/g, " ").trim()
      .replace(/^(\d+(?:\.\d+)?) جيجا يوشير$/, "يوشير $1 جيجا")
      .replace(/^(\d+(?:\.\d+)?\$)\s*(ألفا|تاتش)$/, "$2 $1");
  }

  // عالصور بس: منعزل "10$" و"3.03$" حتى ما يطلع "$10" بالنص العربي
  function isolateNums(s) {
    return s.replace(/(\d+(?:\.\d+)?\$)/g, "⁦$1⁩");
  }

  function offers() {
    var out = [];
    Object.keys(SGApp.liveItems).forEach(function (s) {
      SGApp.liveItems[s].forEach(function (it) { if (it.live && it.live.offer) out.push(it); });
    });
    return out;
  }

  // محتوى كل نوع: عنوان، وسطور (اسم + سعر)
  function content(type) {
    var rows = function (items) {
      return items.map(function (it) { return { name: isolateNums(nice(it.name)), price: priceOf(it) || "اسألنا" }; });
    };
    switch (type) {
      case "ushare": return { title: "أسعار اليوشير", emoji: "📶", sub: "منبعتلك ياه وبتفعّلو بكبسة وحدة", rows: rows(group("internet", "usher").sort(byNum)) };
      case "alfa": return { title: "كروت ألفا", emoji: "🔴", sub: "تشريج فوري", rows: rows(group("recharges", "alfa").sort(byPrice)) };
      case "touch": return { title: "كروت تاتش", emoji: "🔵", sub: "تشريج فوري", rows: rows(group("recharges", "mtc").sort(byPrice)) };
      case "weekly": return { title: "باقات أسبوعية", emoji: "📅", sub: "إنترنت ألفا لأسبوع كامل", rows: rows(group("internet", "weekly").sort(byNum)) };
      case "gift": return { title: "Alfa Gift", emoji: "🎁", sub: "جيجات هدية لحبابك", rows: rows(group("internet", "alfa_gift").sort(byNum)) };
      case "offers":
        var o = offers();
        return { title: "عروض", emoji: "🔥", sub: o.length ? "لفترة محدودة!" : "ما في عروض شغّالة بالتطبيق هلّق", rows: rows(o) };
      case "shop":
        return { title: "Salah Group", emoji: "✨", sub: "كل شي لتلفونك بمحل واحد", rows: [
          { name: "💳 كروت وتشريج ألفا وتاتش", price: "" },
          { name: "📶 يوشير وباقات إنترنت", price: "" },
          { name: "📱 كفرات لكل الموديلات", price: "" },
          { name: "🎧 سماعات وشواحن وأكسسوارات", price: "" }
        ] };
    }
    return { title: "", rows: [] };
  }

  // ================= صور جاهزة (canvas) =================
  var canvas = $("img-canvas"), ctx = canvas.getContext("2d");
  var format = "story";
  var logo = new Image();
  logo.src = document.querySelector('link[rel="icon"]').getAttribute("href");
  logo.onload = function () { draw(); };

  var FONT = "Cairo, system-ui, sans-serif";
  function font(weight, size) { return weight + " " + Math.round(size) + "px " + FONT; }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // بيصغّر الخط لحتى النص يساع
  function fitText(text, weight, size, maxW) {
    var s = size;
    ctx.font = font(weight, s);
    while (s > 18 && ctx.measureText(text).width > maxW) { s -= 2; ctx.font = font(weight, s); }
    return s;
  }

  function wrap(text, maxW) {
    var words = String(text).split(/\s+/), lines = [], line = "";
    words.forEach(function (w) {
      var test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
      else line = test;
    });
    if (line) lines.push(line);
    return lines;
  }

  function draw() {
    var W = 1080, H = format === "story" ? 1920 : 1080;
    canvas.width = W; canvas.height = H;
    var u = W / 1080, pad = 70 * u;
    ctx.direction = "rtl";
    ctx.textBaseline = "middle";

    // الخلفية
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#8a1030");
    g.addColorStop(1, "#4a0014");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // حلقة ذهبية للزينة
    ctx.strokeStyle = "rgba(201,161,90,.22)";
    ctx.lineWidth = 60 * u;
    ctx.beginPath(); ctx.arc(80 * u, H - 60 * u, 300 * u, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(W - 40 * u, 120 * u, 160 * u, 0, Math.PI * 2); ctx.stroke();

    // الهيدر: لوغو واسم
    var top = (format === "story" ? 110 : 60) * u, ls = 130 * u;
    if (logo.complete && logo.naturalWidth) {
      ctx.save(); roundRect(W - pad - ls, top, ls, ls, 28 * u); ctx.clip();
      ctx.drawImage(logo, W - pad - ls, top, ls, ls); ctx.restore();
    }
    ctx.textAlign = "right";
    ctx.fillStyle = "#fff";
    ctx.font = font(800, 60 * u);
    ctx.fillText("Salah Group", W - pad - ls - 30 * u, top + 45 * u);
    ctx.fillStyle = "#e6c587";
    ctx.font = font(700, 34 * u);
    ctx.fillText("كروت · إنترنت · أكسسوارات", W - pad - ls - 30 * u, top + 100 * u);

    var type = $("img-type").value;
    var y = top + ls + (format === "story" ? 110 : 60) * u;

    if (type === "custom") {
      var title = $("img-title").value.trim() || "عنوانك هون";
      var text = $("img-text").value.trim() || "اكتب النص يلي بدك ياه بالخانة فوق.";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff";
      var ts = fitText(title, 800, (format === "story" ? 96 : 80) * u, W - 2 * pad);
      ctx.fillText(title, W / 2, y + ts / 2);
      y += ts + 60 * u;
      ctx.font = font(600, (format === "story" ? 54 : 44) * u);
      ctx.fillStyle = "#f5e6c8";
      var lines = wrap(text, W - 2 * pad - 40 * u);
      var lh = (format === "story" ? 84 : 66) * u;
      lines.slice(0, format === "story" ? 12 : 7).forEach(function (l, i) { ctx.fillText(l, W / 2, y + i * lh + lh / 2); });
    } else {
      if (!appReady && type !== "shop") {
        ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = font(700, 48 * u);
        ctx.fillText("عم نحمّل الأسعار من التطبيق...", W / 2, H / 2);
        drawFooter(W, H, u, pad);
        return;
      }
      var c = content(type);
      // العنوان
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff";
      var tsize = fitText(c.emoji + " " + c.title + " " + c.emoji, 800, (format === "story" ? 100 : 84) * u, W - 2 * pad);
      ctx.fillText(c.emoji + " " + c.title + " " + c.emoji, W / 2, y + tsize / 2);
      y += tsize + 30 * u;
      ctx.fillStyle = "#e6c587";
      ctx.font = font(700, (format === "story" ? 44 : 38) * u);
      ctx.fillText(c.sub, W / 2, y + 22 * u);
      y += 80 * u;

      // كرت السطور
      var footerH = (format === "story" ? 260 : 170) * u;
      var rows = c.rows.slice(0, format === "story" ? 10 : 8);
      if (rows.length) {
        var avail = H - y - footerH;
        var rh = Math.min((format === "story" ? 128 : 92) * u, Math.max(64 * u, (avail - 40 * u) / rows.length));
        var cardH = rh * rows.length + 40 * u;
        ctx.fillStyle = "rgba(255,255,255,.96)";
        roundRect(pad, y, W - 2 * pad, cardH, 36 * u); ctx.fill();
        var fs = Math.min(rh * 0.42, 50 * u);
        rows.forEach(function (r, i) {
          var cy = y + 20 * u + rh * i + rh / 2;
          if (i > 0) {
            ctx.strokeStyle = "#eadfe2"; ctx.lineWidth = 2 * u;
            ctx.beginPath(); ctx.moveTo(pad + 40 * u, cy - rh / 2); ctx.lineTo(W - pad - 40 * u, cy - rh / 2); ctx.stroke();
          }
          var priceW = 0;
          if (r.price) {
            ctx.textAlign = "left"; ctx.fillStyle = "#c4001a"; ctx.font = font(800, fs);
            priceW = ctx.measureText(r.price).width;
            ctx.fillText(r.price, pad + 40 * u, cy);
          }
          ctx.textAlign = r.price ? "right" : "center";
          ctx.fillStyle = "#1a1a1a";
          var maxName = W - 2 * pad - 80 * u - priceW - 30 * u;
          fitText(r.name, 700, fs, maxName);
          ctx.fillText(r.name, r.price ? W - pad - 40 * u : W / 2, cy);
        });
      }
    }
    drawFooter(W, H, u, pad);
  }

  function drawFooter(W, H, u, pad) {
    var fy = H - (format === "story" ? 190 : 120) * u;
    ctx.textAlign = "center";
    ctx.fillStyle = "#1f9d55";
    var bw = 640 * u, bh = 96 * u;
    roundRect((W - bw) / 2, fy - bh / 2, bw, bh, bh / 2); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = font(800, 48 * u);
    // الرقم بين علامات عزل حتى ما ينقلب ترتيبو جوّا النص العربي
    ctx.fillText("واتساب ⁦" + PHONE + "⁩", W / 2, fy + 2 * u);
    ctx.fillStyle = "rgba(255,255,255,.75)";
    ctx.font = font(600, 28 * u);
    ctx.fillText("اطلب من موقعنا: " + SITE.replace(/^https?:\/\//, "").replace(/\/$/, ""), W / 2, fy + bh / 2 + 44 * u);
  }

  function fileName() {
    return "salah-group-" + $("img-type").value + "-" + format + ".png";
  }

  $("img-download").addEventListener("click", function () {
    canvas.toBlob(function (blob) {
      if (!blob) { SG.toast("ما زبط تنزيل الصورة"); return; }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = fileName();
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      SG.toast("نزلت الصورة ✓");
    }, "image/png");
  });

  if (navigator.canShare && window.File) {
    try {
      if (navigator.canShare({ files: [new File([""], "x.png", { type: "image/png" })] })) $("img-share").hidden = false;
    } catch (e) {}
  }
  $("img-share").addEventListener("click", function () {
    canvas.toBlob(function (blob) {
      var file = new File([blob], fileName(), { type: "image/png" });
      navigator.share({ files: [file] }).catch(function () {});
    }, "image/png");
  });

  $("img-type").addEventListener("change", function () {
    $("img-custom").hidden = $("img-type").value !== "custom";
    draw();
  });
  ["img-title", "img-text"].forEach(function (id) { $(id).addEventListener("input", draw); });
  document.querySelectorAll("[data-format]").forEach(function (b) {
    b.addEventListener("click", function () {
      format = b.getAttribute("data-format");
      document.querySelectorAll("[data-format]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      draw();
    });
  });

  // ================= كابشن وهاشتاغات =================
  var platform = "fb", variant = 0;
  var TAGS = {
    base: ["#SalahGroup", "#لبنان"],
    ushare: ["#يوشير", "#ألفا", "#alfa", "#انترنت"],
    cards: ["#ألفا", "#تاتش", "#تشريج", "#alfa", "#touch"],
    bundles: ["#ألفا", "#انترنت", "#باقات", "#alfa"],
    covers: ["#كفرات", "#كفرات_موبايل", "#iPhone", "#Samsung"],
    accessories: ["#اكسسوارات_موبايل", "#سماعات", "#شواحن"],
    offers: ["#عروض", "#تخفيضات"],
    shop: ["#محل_موبايلات", "#اكسسوارات_موبايل"],
    activate: ["#يوشير", "#ألفا", "#شرح"],
    tt: ["#fyp", "#explore", "#foryou", "#لبنان_🇱🇧"]
  };

  function list(items, max) {
    return items.slice(0, max).map(function (it) {
      var p = priceOf(it);
      return "▫️ " + nice(it.name) + (p ? ": " + p : "");
    }).join("\n");
  }

  function captionBody(type) {
    var V = variant;
    var pick = function (arr) { return arr[V % arr.length]; };
    var cta = platform === "fb"
      ? "\n\n📲 واتساب: " + PHONE + "\n🛒 اطلب من موقعنا: " + SITE +
        (SG.SHOP.tiktok ? "\n🎬 تابعونا عتيكتوك: " + SG.SHOP.tiktok : "")
      : "\n\n📲 واتساب " + PHONE + " · الرابط بالبايو";
    var fb = platform === "fb";
    switch (type) {
      case "ushare":
        return pick(["📶 خلّص الإنترنت؟ ولا يهمك!", "📶 يوشير ألفا بأحسن الأسعار", "📶 بدك جيجات؟ نحنا هون"]) +
          (fb && appReady ? "\n\n" + list(group("internet", "usher").sort(byNum), 8) : "\nأسعار اليوشير كلها بالفيديو 👆") +
          "\n\n✅ منبعتلك ياه وبتفعّلو بكبسة وحدة" + cta;
      case "cards":
        return pick(["💳 تشريج ألفا وتاتش بثواني", "💳 خلّص رصيدك؟ مرقلنا", "💳 كل الكروت موجودة"]) +
          (fb && appReady ? "\n\n🔴 ألفا:\n" + list(group("recharges", "alfa").sort(byPrice), 7) + "\n\n🔵 تاتش:\n" + list(group("recharges", "mtc").sort(byPrice), 7) : "") + cta;
      case "bundles":
        return pick(["🌐 باقات إنترنت ألفا: أسبوعية وGift", "🎁 فاجئ حدا بتحبو بجيجات Alfa Gift", "🌐 إنترنت لأسبوع كامل بسعر حلو"]) +
          (fb && appReady ? "\n\n📅 أسبوعية:\n" + list(group("internet", "weekly").sort(byNum), 5) + "\n\n🎁 Alfa Gift:\n" + list(group("internet", "alfa_gift").sort(byNum), 7) : "") + cta;
      case "covers":
        return pick(["📱 كفرات جديدة وصلت!", "📱 تلفونك بدو لبس جديد؟", "📱 كفرات iPhone وSamsung وInfinix وTecno"]) +
          "\n" + pick(["كل الموديلات وكل الألوان، شوف الصور عالموقع 👀", "حماية وستايل بنفس الوقت 😎", "اختار موديلك ومنجهّزلك ياه"]) + cta;
      case "accessories":
        return pick(["🎧 سماعات وشواحن وكل شي لتلفونك", "🔌 شاحنك خربان؟ عنا الحل", "🎧 أكسسوارات أصلية بأسعار حلوة"]) +
          (fb && appReady ? "\n\n" + list((SGApp.liveItems.accessory || []).filter(priceOf), 6) : "") + cta;
      case "offers":
        var o = offers();
        return "🔥 " + pick(["عروض Salah Group", "عرض ما بيتفوّت", "لحقوا حالكن!"]) + " 🔥" +
          (o.length ? "\n\n" + list(o, 8) : "\n\n(ما في عروض شغّالة بالتطبيق هلّق)") + "\n\n⏳ لفترة محدودة" + cta;
      case "shop":
        return pick(["✨ Salah Group: كل شي لتلفونك بمحل واحد", "✨ تعرّفوا علينا!", "✨ محلّك لكل شي موبايل"]) +
          "\n\n💳 كروت وتشريج ألفا وتاتش\n📶 يوشير وباقات إنترنت\n📱 كفرات لكل الموديلات\n🎧 سماعات وشواحن وأكسسوارات" + cta;
      case "activate":
        return pick(["⚡ فعّل اليوشير بكبسة وحدة!", "🤔 ما بتعرف كيف تفعّل اليوشير؟", "📶 اليوشير صار أسهل من هيك؟"]) +
          "\n1️⃣ اكبس عالرابط يلي منبعتلك ياه\n2️⃣ اكبس الزر الأحمر\n3️⃣ ابعت الرسالة وخلصنا ✅" + cta;
    }
    return "";
  }

  function buildCaption() {
    var type = $("cap-type").value;
    var tags = TAGS.base.concat(TAGS[type] || []);
    if (platform === "tt") tags = tags.concat(TAGS.tt);
    $("cap-out").value = captionBody(type) + "\n\n" + tags.join(" ");
  }

  document.querySelectorAll("[data-platform]").forEach(function (b) {
    b.addEventListener("click", function () {
      platform = b.getAttribute("data-platform");
      document.querySelectorAll("[data-platform]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      buildCaption();
    });
  });
  $("cap-type").addEventListener("change", function () { variant = 0; buildCaption(); });
  $("cap-again").addEventListener("click", function () { variant++; buildCaption(); });

  // ================= أفكار تيكتوك =================
  var IDEAS = [
    { id: "activate", title: "فعّل يوشير بـ 10 ثواني", hook: "\"خلّص الإنترنت؟ شوف كيف بترجّعو بـ 10 ثواني!\"",
      shots: "صوّر شاشة التلفون وإنت فاتح رابط التفعيل، كبسة عالزر الأحمر، وإرسال الرسالة، ورسالة التأكيد من ألفا.",
      text: "1. اكبس الرابط  2. الزر الأحمر  3. إرسال ✅", cap: "activate" },
    { id: "price-today", title: "أسعار اليوشير اليوم", hook: "\"قديش صار سعر اليوشير؟\"",
      shots: "نزّل صورة \"أسعار اليوشير\" من تبويب الصور، وحطها بالفيديو مع صوتك أو موسيقى ترند.",
      text: "أسعار اليوشير اليوم 📶", cap: "ushare" },
    { id: "cover-unbox", title: "فتح كرتونة كفرات جديدة", hook: "\"وصلت الكفرات الجديدة! أي واحد أحلى؟\"",
      shots: "افتح الكرتونة قدام الكاميرا، وطلّع الكفرات وحدة وحدة على تلفون حقيقي. خلّي الإضاءة منيحة.",
      text: "كفرات iPhone 13 وصلت 🔥 أي لون بتختار؟", cap: "covers" },
    { id: "guess", title: "احزر السعر!", hook: "\"احزر قديش سعر هالسماعة؟ اكتب بالتعليقات!\"",
      shots: "فرجي المنتج من كل الجهات، وبآخر الفيديو اكشف السعر. بيجيب تعليقات كتير.",
      text: "احزر السعر 🤔 الجواب بالآخر", cap: "accessories" },
    { id: "screen-protector", title: "تركيب لاصقة شاشة بلا فقاعات", hook: "\"هيك بتركّب اللاصقة صح!\"",
      shots: "صوّر من فوق وإنت عم تنضّف الشاشة وتركّب اللاصقة خطوة خطوة.",
      text: "تركيب اللاصقة بلا فقاعات ✅", cap: "accessories" },
    { id: "ushare-vs-weekly", title: "يوشير ولا باقة أسبوعية؟", hook: "\"شو الفرق بين اليوشير والباقة الأسبوعية؟\"",
      shots: "حكي قدام الكاميرا 20 ثانية: اليوشير لمين، والأسبوعية لمين، وشو الأوفر.",
      text: "يوشير 🆚 أسبوعية: شو الأوفر؟", cap: "bundles" },
    { id: "day-in-shop", title: "نهار بالمحل", hook: "\"تعا شوف نهار كامل بـ Salah Group\"",
      shots: "لقطات قصيرة: فتح المحل، ترتيب الكفرات، زبون عم يشحن، تسكير بالليل. كل لقطة ثانيتين.",
      text: "نهار بالمحل ☀️➡️🌙", cap: "shop" },
    { id: "charger-test", title: "شاحن سريع ولا كذبة؟", hook: "\"هالشاحن بيشحن من 0 لـ 50% بقديش؟\"",
      shots: "صوّر التلفون عم يشحن مع ساعة توقيت، وسرّع الفيديو. بالآخر فرجي النتيجة.",
      text: "تجربة شاحن 33W ⚡", cap: "accessories" },
    { id: "gift", title: "هدية جيجات لحدا بتحبو", hook: "\"أحلى هدية بلبنان؟ جيجات! 😂\"",
      shots: "مقطع مضحك: حدا زعلان لأنو خلّص الإنترنت، بتبعتلو Alfa Gift وبيفرح.",
      text: "Alfa Gift 🎁 أحلى هدية", cap: "bundles" },
    { id: "faq", title: "سؤال من زبون", hook: "\"زبون سألني: ليش اليوشير ما اشتغل؟\"",
      shots: "اقرا سؤال حقيقي من زبون (بلا اسمو)، وجاوب عليه بـ 15 ثانية.",
      text: "سؤال وجواب 💬", cap: "activate" },
    { id: "offer", title: "عرض الأسبوع", hook: "\"عرض بس لهالأسبوع!\"",
      shots: "فرجي منتج العرض قريب، والسعر مكتوب عالشاشة كبير.",
      text: "🔥 عرض الأسبوع 🔥", cap: "offers" },
    { id: "before-after", title: "كفر قبل وبعد", hook: "\"تلفونك قبل الكفر وبعدو 😍\"",
      shots: "لقطة للتلفون بلا كفر، وبعدين transition (كبسة أو لفّة) وهوي لابس الكفر الجديد.",
      text: "قبل ➡️ بعد", cap: "covers" }
  ];
  var IDEAS_DONE = "sg_ideas_done";
  var ideaFilter = "todo";

  function renderIdeas() {
    var done = store(IDEAS_DONE, []);
    var ul = $("idea-list");
    ul.textContent = "";
    IDEAS.filter(function (x) { return (done.indexOf(x.id) >= 0) === (ideaFilter === "done"); }).forEach(function (x) {
      var li = el("li", "card idea");
      li.appendChild(el("h3", null, "🎬 " + x.title));
      [["أول 3 ثواني", x.hook], ["شو تصوّر", x.shots], ["الكتابة عالفيديو", x.text]].forEach(function (r) {
        var p = el("p");
        p.appendChild(el("b", null, r[0] + ": "));
        p.appendChild(document.createTextNode(r[1]));
        li.appendChild(p);
      });
      var row = el("div", "idea-actions");
      var cap = el("button", "btn btn-outline btn-sm", "الكابشن");
      cap.type = "button";
      cap.addEventListener("click", function () {
        platform = "tt";
        document.querySelectorAll("[data-platform]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-platform") === "tt" ? "true" : "false"); });
        $("cap-type").value = x.cap;
        variant = 0;
        buildCaption();
        showTab("captions");
      });
      var plan = el("button", "btn btn-outline btn-sm", "زيد عالجدول");
      plan.type = "button";
      plan.addEventListener("click", function () {
        addPlan({ title: "فيديو تيكتوك: " + x.title, date: nextFreeDay(), where: "tt" });
        plan.disabled = true;
        plan.textContent = "انزادت ✓";
      });
      var mark = el("button", "btn btn-sm " + (ideaFilter === "done" ? "btn-outline" : "btn-primary"), ideaFilter === "done" ? "رجّعها" : "صوّرتها ✓");
      mark.type = "button";
      mark.addEventListener("click", function () {
        var d = store(IDEAS_DONE, []);
        if (d.indexOf(x.id) >= 0) d = d.filter(function (y) { return y !== x.id; }); else d.push(x.id);
        storeSet(IDEAS_DONE, d);
        renderIdeas();
      });
      row.appendChild(mark); row.appendChild(cap); row.appendChild(plan);
      li.appendChild(row);
      ul.appendChild(li);
    });
    if (!ul.children.length) ul.appendChild(el("li", "card muted center", ideaFilter === "done" ? "لسا ما صوّرت ولا فكرة." : "صوّرت كل الأفكار! 👏"));
  }
  document.querySelectorAll("[data-ifilter]").forEach(function (b) {
    b.addEventListener("click", function () {
      ideaFilter = b.getAttribute("data-ifilter");
      document.querySelectorAll("[data-ifilter]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      renderIdeas();
    });
  });

  // ================= جدول النشر =================
  var PLAN = "sg_social_plan";
  var DAYS = ["الأحد", "التنين", "التلاتا", "الأربعا", "الخميس", "الجمعة", "السبت"];
  var WHERE = { fb: "فيسبوك", tt: "تيكتوك", both: "فيسبوك وتيكتوك" };

  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function today() { return iso(new Date()); }
  function parseIso(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }

  function dayLabel(s) {
    var t = today();
    if (s === t) return "اليوم";
    var d = parseIso(s), n = parseIso(t);
    var diff = Math.round((d - n) / 864e5);
    if (diff === 1) return "بكرا";
    if (diff === -1) return "مبارح";
    return DAYS[d.getDay()] + " " + d.getDate() + "/" + (d.getMonth() + 1);
  }

  function nextFreeDay() {
    var plan = store(PLAN, []);
    var d = new Date();
    for (var i = 0; i < 30; i++) {
      var s = iso(d);
      if (!plan.some(function (p) { return p.date === s && !p.done; })) return s;
      d.setDate(d.getDate() + 1);
    }
    return today();
  }

  function addPlan(p) {
    var plan = store(PLAN, []);
    plan.push({ id: uid(), title: p.title, date: p.date, where: p.where || "both", done: false });
    storeSet(PLAN, plan);
    renderPlan();
    SG.toast("انزادت عالجدول ✓");
  }

  function renderPlan() {
    var plan = store(PLAN, []).slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var box = $("plan-list");
    box.textContent = "";
    var t = today();
    var byDay = {};
    plan.forEach(function (p) { (byDay[p.date] = byDay[p.date] || []).push(p); });
    Object.keys(byDay).sort().forEach(function (day) {
      var items = byDay[day];
      if (day < t && items.every(function (p) { return p.done; })) return; // الماضي المنشور ما منفرجيه
      var h = el("h3", "plan-day" + (day < t ? " late" : day === t ? " today" : ""), dayLabel(day) + (day < t ? " (فات)" : ""));
      box.appendChild(h);
      var ul = el("ul", "task-list");
      items.forEach(function (p) {
        var li = el("li", "task-item" + (p.done ? " done" : ""));
        var check = el("button", "task-check", p.done ? "✓" : "");
        check.type = "button";
        check.setAttribute("aria-label", p.done ? "رجّعها مش منشورة" : "علّمها انتشرت");
        check.addEventListener("click", function () {
          var all = store(PLAN, []);
          all.forEach(function (x) { if (x.id === p.id) x.done = !x.done; });
          storeSet(PLAN, all);
          renderPlan();
        });
        li.appendChild(check);
        var txt = el("span", "task-text");
        txt.appendChild(document.createTextNode(p.title + " "));
        txt.appendChild(el("span", "plan-where where-" + p.where, WHERE[p.where] || ""));
        li.appendChild(txt);
        var del = el("button", "task-del", "×");
        del.type = "button";
        del.setAttribute("aria-label", "امحي");
        del.addEventListener("click", function () {
          storeSet(PLAN, store(PLAN, []).filter(function (x) { return x.id !== p.id; }));
          renderPlan();
        });
        li.appendChild(del);
        ul.appendChild(li);
      });
      box.appendChild(ul);
    });
    $("plan-empty").hidden = box.children.length > 0;
    $("plan-clear-done").hidden = !plan.some(function (p) { return p.done; });
    var due = plan.filter(function (p) { return !p.done && p.date <= t; }).length;
    $("count-social").textContent = due ? due + " للنشر اليوم" : "";
  }

  $("plan-date").value = today();
  $("plan-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var title = $("plan-title").value.trim();
    var err = $("plan-err");
    if (!title || !$("plan-date").value) {
      err.textContent = "اكتب شو بدك تنشر واختار النهار.";
      err.hidden = false;
      return;
    }
    err.hidden = true;
    addPlan({ title: title, date: $("plan-date").value, where: $("plan-where").value });
    $("plan-title").value = "";
  });

  // خطة أسبوع جاهزة: بتبلّش من اليوم
  $("plan-suggest").addEventListener("click", function () {
    var WEEK = [
      { title: "ستوري: أسعار اليوشير (من تبويب الصور)", where: "both" },
      { title: "فيديو تيكتوك: فعّل يوشير بـ 10 ثواني", where: "tt" },
      { title: "بوست: كروت ألفا وتاتش", where: "fb" },
      { title: "فيديو تيكتوك: فتح كرتونة كفرات جديدة", where: "tt" },
      { title: "بوست: العروض", where: "both" },
      { title: "فيديو تيكتوك: احزر السعر!", where: "tt" },
      { title: "ستوري: تعريف بالمحل", where: "both" }
    ];
    if (!confirm("بزيد 7 منشورات عالجدول، واحد كل يوم من اليوم. موافق؟")) return;
    var plan = store(PLAN, []);
    var d = new Date();
    WEEK.forEach(function (w) {
      plan.push({ id: uid(), title: w.title, date: iso(d), where: w.where, done: false });
      d.setDate(d.getDate() + 1);
    });
    storeSet(PLAN, plan);
    renderPlan();
    SG.toast("انزادت خطة الأسبوع ✓");
  });

  $("plan-clear-done").addEventListener("click", function () {
    storeSet(PLAN, store(PLAN, []).filter(function (p) { return !p.done; }));
    renderPlan();
  });

  // ================= روابط الصفحات =================
  var LINKS = "sg_social_links";
  function renderLinks() {
    // المحفوظ عالتلفون بيغلب، وإلا الروابط الأساسية من common.js
    var saved = store(LINKS, {});
    var l = { fb: saved.fb || SG.SHOP.facebook || "", tt: saved.tt || SG.SHOP.tiktok || "" };
    $("sl-fb").hidden = !l.fb; if (l.fb) $("sl-fb").href = l.fb;
    $("sl-tt").hidden = !l.tt; if (l.tt) $("sl-tt").href = l.tt;
    $("link-fb").value = l.fb || "";
    $("link-tt").value = l.tt || "";
    $("links-edit").open = !l.fb && !l.tt ? $("links-edit").open : false;
  }
  function cleanUrl(v) {
    v = String(v || "").trim();
    if (!v) return "";
    if (!/^https?:\/\//i.test(v)) v = "https://" + v;
    try { var u = new URL(v); return u.protocol === "https:" || u.protocol === "http:" ? u.href : ""; } catch (e) { return ""; }
  }
  $("links-save").addEventListener("click", function () {
    var fb = cleanUrl($("link-fb").value), tt = cleanUrl($("link-tt").value);
    if (($("link-fb").value.trim() && !fb) || ($("link-tt").value.trim() && !tt)) { SG.toast("في رابط مش صحيح"); return; }
    storeSet(LINKS, { fb: fb, tt: tt });
    $("links-edit").open = false;
    renderLinks();
    SG.toast("انحفظت الروابط ✓");
  });

  // ================= تبويبات السوشيال =================
  function showTab(name) {
    document.querySelectorAll("[data-stab]").forEach(function (b) {
      b.setAttribute("aria-selected", b.getAttribute("data-stab") === name ? "true" : "false");
    });
    document.querySelectorAll(".stab").forEach(function (s) { s.hidden = s.id !== "stab-" + name; });
    if (name === "images") draw();
  }
  document.querySelectorAll("[data-stab]").forEach(function (b) {
    b.addEventListener("click", function () { showTab(b.getAttribute("data-stab")); });
  });
  document.querySelectorAll('[data-desk="social"]').forEach(function (d) {
    d.addEventListener("click", function () { setTimeout(draw, 0); });
  });

  // لاستوديو الفيديو: نفس المحتوى والأسامي
  window.SGSocial = {
    content: content, nice: nice, isolateNums: isolateNums, priceOf: priceOf, offers: offers,
    ready: function () { return appReady; },
    refreshPlan: function () { renderPlan(); }
  };

  // ================= البداية =================
  renderLinks();
  renderIdeas();
  renderPlan();
  buildCaption();
  // الخط لازم يكون محمّل قبل الرسم، وإلا بتطلع الصورة بخط تاني
  var fontsReady = document.fonts && document.fonts.load
    ? Promise.all([document.fonts.load(font(800, 40)), document.fonts.load(font(700, 40)), document.fonts.load(font(600, 40))]).catch(function () {})
    : Promise.resolve();
  fontsReady.then(draw);
  SGApp.load(["recharges", "internet", "accessory"]).then(function () {
    appReady = true;
    draw();
    buildCaption();
  });
})();
