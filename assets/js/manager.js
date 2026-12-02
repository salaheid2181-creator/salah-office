// 👔 المدير: محادثة مع Claude بيشغّل مكاتب المكتب عن صاحب المحل.
// بيحكي مع Claude API من المتصفح مباشرة بمفتاح صاحب المحل (محفوظ عالتلفون بس)، بلا سيرفر.
// الأدوات بتشتغل عالتلفون نفسو: الزبائن والديون، المهام، روابط اليوشير، الأسعار، جدول النشر، استوديو الفيديو.
import Anthropic from "https://esm.sh/@anthropic-ai/sdk@1";

const SG = window.SG, $ = SG.$;
const KEY = "sg_mgr_key", MODEL = "sg_mgr_model", COST = "sg_mgr_cost", LOG = "sg_mgr_chat";

// الأسعار لكل مليون token (تقريبية، للعدّاد بس)
const PRICES = {
  "claude-opus-5-5": { in: 4, out: 20, cacheRead: 0.2 },
  "claude-sonnet-5-5": { in: 2, out: 10, cacheRead: 0.1 },
  "claude-haiku-5-5": { in: 0.1, out: 0.5, cacheRead: 0.01 }
};

// ================= التخزين =================
function store(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? fallback : v; }
  catch (e) { return fallback; }
}
function storeSet(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
function getKey() { try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; } }
function getModel() { try { return localStorage.getItem(MODEL) || "claude-opus-5-5"; } catch (e) { return "claude-opus-5-5"; } }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function norm(s) {
  return SG.toLatinDigits(String(s || "")).toLowerCase()
    .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();
}
function money(n, cur) { return SG.formatPrice({ price: Math.abs(n), currency: cur }); }

// ================= الأدوات =================
// كل أداة: تعريف لـ Claude + run بيرجّع نص (JSON) لـ Claude
const customersLoad = () => store("sg_customers", []);
function findCustomer(list, q) {
  const n = norm(q), digits = SG.toLatinDigits(String(q || "")).replace(/\D/g, "");
  let hit = list.filter(c => norm(c.name) === n);
  if (!hit.length && digits.length >= 7) hit = list.filter(c => c.phone && c.phone.indexOf(SG.normalizeNumber(digits) || digits) >= 0);
  if (!hit.length) hit = list.filter(c => norm(c.name).indexOf(n) >= 0 || n.indexOf(norm(c.name)) >= 0);
  return hit;
}
function balanceOf(c) {
  const b = window.SGCustomers ? SGCustomers.balance(c) : { LBP: 0, USD: 0 };
  return { LBP: b.LBP, USD: b.USD, text: (window.SGCustomers && SGCustomers.balanceText({ LBP: Math.max(b.LBP, 0), USD: Math.max(b.USD, 0) })) || "خالص" };
}

const ALL_SECTIONS = ["recharges", "internet", "accessory", "cover", "cover_samsung", "cover_infinix", "cover_tecno"];
// منستنّى الأسعار، وبعدين دورة وحدة حتى المكاتب التانية تكون خلّصت تعبّي حالها
async function settle(sections) { await SGApp.load(sections || ALL_SECTIONS); await new Promise(r => setTimeout(r, 0)); }
function fire(id) { $(id).dispatchEvent(new Event("change")); }
// بيختار موديل الكفرات من القائمة، وإذا ما لقاه بيرجّع شو في
function pickModel(select, model) {
  const m = norm(model).replace(/^ايفون/, "iphone").replace(/^سامسونج/, "samsung");
  const opts = Array.from(select.options);
  const opt = opts.find(o => norm(o.textContent) === m) || opts.find(o => norm(o.textContent).indexOf(m) >= 0);
  if (!opt) return { error: "ما لقيت هالموديل", models: opts.map(o => o.textContent).slice(0, 40) };
  select.value = opt.value;
  return null;
}
function waHref(phone, text) {
  let to = "";
  if (phone) { const p = SG.normalizeNumber(phone); if (!p) return null; to = "961" + p.replace(/^0/, ""); }
  return "https://wa.me/" + to + "?text=" + encodeURIComponent(text);
}
const DESKS = {
  ushare: "📶 اليوشير", customers: "📒 الزبائن والديون", tasks: "📋 المهام", replies: "💬 ردود جاهزة",
  marketing: "📣 التسويق", social: "📱 السوشيال", video: "🎬 استوديو الفيديو", check: "🔍 فحص المتجر", report: "📊 التقرير والسجل",
  kmenu: "🍽️ منيو المطبخ", kcost: "🧮 كلفة المطبخ", korders: "🧾 طلبيات المطبخ", kspecial: "⭐ صنف اليوم",
  dprojects: "💼 مشاريع البرمجة", dquote: "🧾 عرض سعر", dportfolio: "🖼️ أعمالنا", dpost: "📣 إعلان البرمجة",
  mrequests: "🎬 طلبات المونتاج", mcalendar: "🌙 المناسبات", mcards: "🕌 بطاقات وتهاني", mannounce: "📢 إعلان درس",
  pstats: "📊 الزباين بصفحة الزبائن (زيارات، بحث، منتجات)"
};
function openDeskButton(name, label) {
  addAction(label || ("افتح " + DESKS[name]), null, () => { SGOffice.showDesk(name); $("desk-" + name).scrollIntoView({ behavior: "smooth" }); });
}

function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
function isoToday() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

const TOOLS = [
  {
    name: "office_overview",
    description: "ملخص المكتب لليوم: المهام يلي لسا، منشورات السوشيال يلي لازم تنتشر اليوم أو فاتت، مجموع الديون وأكبر المديونين، تفعيلات اليوشير اليوم وهالشهر، وعدد غلطات التطبيق. استعملها أول ما يسأل صاحب المحل شو عندو أو شو الوضع.",
    input_schema: { type: "object", properties: {}, additionalProperties: false },
    run() {
      const now = new Date(), today = isoToday();
      const tasks = store("sg_tasks", []).filter(t => !t.done).map(t => t.text);
      const plan = store("sg_social_plan", []).filter(p => !p.done && p.date <= today).map(p => ({ title: p.title, date: p.date, where: p.where }));
      const cust = customersLoad();
      const debtors = cust.map(c => ({ name: c.name, b: balanceOf(c) })).filter(x => x.b.LBP > 0 || x.b.USD > 0)
        .sort((a, b) => (b.b.LBP + b.b.USD * 90000) - (a.b.LBP + a.b.USD * 90000));
      const tot = debtors.reduce((s, x) => ({ LBP: s.LBP + Math.max(x.b.LBP, 0), USD: s.USD + Math.max(x.b.USD, 0) }), { LBP: 0, USD: 0 });
      const log = store("ushare_log", []);
      const act = log.filter(x => x.type === "act");
      const todayAct = act.filter(x => sameDay(new Date(x.t), now));
      const monthAct = act.filter(x => { const d = new Date(x.t); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); });
      const issues = window.SGOffice && SGOffice.issues ? SGOffice.issues() : [];
      return {
        date: today,
        open_tasks: tasks.slice(0, 20),
        posts_due: plan,
        debts: { customers_owing: debtors.length, total_lbp: tot.LBP, total_usd: tot.USD, top: debtors.slice(0, 5).map(x => x.name + ": " + x.b.text) },
        ushare: {
          today: todayAct.length, today_gb: todayAct.reduce((s, x) => s + (Number(x.gb) || 0), 0),
          month: monthAct.length, month_gb: monthAct.reduce((s, x) => s + (Number(x.gb) || 0), 0)
        },
        app_issues: issues.length,
        kitchen: window.SGKitchen ? (function () {
          const K = window.SGKitchen, os = K.orders();
          return { orders_today: os.filter(o => o.date === today).length, orders_open: os.filter(o => o.status !== "done").map(o => o.customer + " (" + o.date + ")").slice(0, 10), unpaid: K.totalText(K.totalOf([].concat(...os.filter(o => !o.paid).map(o => o.items)))) };
        })() : null
      };
    }
  },
  {
    name: "list_customers",
    description: "لائحة الزبائن من دفتر الديون مع الرقم والحساب. owing_only=true بيرجّع بس يلي عليهن دين.",
    input_schema: { type: "object", properties: { owing_only: { type: "boolean" } }, additionalProperties: false },
    run(i) {
      return customersLoad().map(c => ({ name: c.name, phone: c.phone || "", note: c.note || "", balance: balanceOf(c) }))
        .filter(x => !i.owing_only || x.balance.LBP > 0 || x.balance.USD > 0)
        .map(x => ({ name: x.name, phone: x.phone, note: x.note, owes: x.balance.text }));
    }
  },
  {
    name: "customer_details",
    description: "تفاصيل زبون واحد بالاسم أو الرقم: الحساب وآخر الحركات (دين ودفع).",
    input_schema: { type: "object", properties: { customer: { type: "string", description: "اسم الزبون أو رقمو" } }, required: ["customer"], additionalProperties: false },
    run(i) {
      const hit = findCustomer(customersLoad(), i.customer);
      if (!hit.length) return { error: "ما لقيت زبون بهالاسم أو الرقم" };
      if (hit.length > 1) return { error: "في أكتر من زبون", matches: hit.map(c => c.name) };
      const c = hit[0];
      return {
        name: c.name, phone: c.phone || "", note: c.note || "", owes: balanceOf(c).text,
        entries: (c.entries || []).slice(-15).map(x => ({ type: x.type === "pay" ? "دفع" : "دين", amount: money(x.amount, x.currency), note: x.note || "", date: new Date(x.t).toLocaleDateString("en-GB") }))
      };
    }
  },
  {
    name: "add_customer",
    description: "زيد زبون جديد عالدفتر.",
    input_schema: { type: "object", properties: { name: { type: "string" }, phone: { type: "string", description: "اختياري، رقم لبناني 8 أرقام" }, note: { type: "string" } }, required: ["name"], additionalProperties: false },
    run(i) {
      const list = customersLoad();
      const name = String(i.name || "").trim();
      if (!name) return { error: "الاسم فاضي" };
      let phone = "";
      if (i.phone) { phone = SG.normalizeNumber(i.phone); if (!phone) return { error: "الرقم مش صحيح: لازم 8 أرقام" }; }
      if (list.some(c => norm(c.name) === norm(name))) return { error: "في زبون بنفس الاسم" };
      if (phone && list.some(c => c.phone === phone)) return { error: "هالرقم محفوظ لزبون تاني" };
      list.push({ id: uid(), name, phone, note: String(i.note || "").trim(), created: Date.now(), entries: [] });
      storeSet("sg_customers", list);
      window.SGCustomers && SGCustomers.refresh();
      return { ok: true, name, phone };
    }
  },
  {
    name: "record_debt_or_payment",
    description: "سجّل دين جديد أو دفعة لزبون موجود. استعملها بس إذا صاحب المحل طلب بوضوح يسجّل. amount رقم (مثلاً 500000 أو 10). currency: LBP أو USD.",
    input_schema: {
      type: "object",
      properties: {
        customer: { type: "string", description: "اسم الزبون أو رقمو" },
        type: { type: "string", enum: ["debt", "payment"] },
        amount: { type: "number" },
        currency: { type: "string", enum: ["LBP", "USD"] },
        note: { type: "string" }
      },
      required: ["customer", "type", "amount", "currency"],
      additionalProperties: false
    },
    run(i) {
      const list = customersLoad();
      const hit = findCustomer(list, i.customer);
      if (!hit.length) return { error: "ما لقيت هالزبون بالدفتر. اسأل إذا بدو تزيدو." };
      if (hit.length > 1) return { error: "في أكتر من زبون، اسأل مين", matches: hit.map(c => c.name) };
      const amount = Number(i.amount);
      if (!(amount > 0)) return { error: "المبلغ مش صحيح" };
      if (i.currency === "LBP" && amount < 1000) return { error: "المبلغ صغير كتير بالليرة، يمكن قصدو دولار؟ اسأل." };
      if (i.currency === "USD" && amount > 100000) return { error: "المبلغ كبير كتير بالدولار، يمكن قصدو ليرة؟ اسأل." };
      const c = hit[0];
      c.entries = c.entries || [];
      c.entries.push({ id: uid(), t: Date.now(), type: i.type === "payment" ? "pay" : "debt", amount, currency: i.currency === "USD" ? "USD" : "LBP", note: String(i.note || "").trim() });
      storeSet("sg_customers", list);
      window.SGCustomers && SGCustomers.refresh();
      return { ok: true, customer: c.name, recorded: (i.type === "payment" ? "دفع " : "دين ") + money(amount, i.currency), now_owes: balanceOf(c).text };
    }
  },
  {
    name: "tasks",
    description: "المهام: action=list بيرجّع المهام يلي لسا، action=add بيزيد مهمة (text)، action=done بيعلّم مهمة خلصت (text: جزء من نصها).",
    input_schema: { type: "object", properties: { action: { type: "string", enum: ["list", "add", "done"] }, text: { type: "string" } }, required: ["action"], additionalProperties: false },
    run(i) {
      const tasks = store("sg_tasks", []);
      if (i.action === "list") return tasks.filter(t => !t.done).map(t => t.text);
      const text = String(i.text || "").trim();
      if (!text) return { error: "اكتب نص المهمة" };
      if (i.action === "add") {
        tasks.unshift({ id: uid(), text, done: false, t: Date.now() });
        storeSet("sg_tasks", tasks);
        window.SGOffice && SGOffice.refreshTasks();
        return { ok: true, added: text };
      }
      const hit = tasks.filter(t => !t.done && norm(t.text).indexOf(norm(text)) >= 0);
      if (!hit.length) return { error: "ما لقيت مهمة متل هيك" };
      if (hit.length > 1) return { error: "في أكتر من مهمة، حدّد", matches: hit.map(t => t.text) };
      hit[0].done = true;
      storeSet("sg_tasks", tasks);
      window.SGOffice && SGOffice.refreshTasks();
      return { ok: true, done: hit[0].text };
    }
  },
  {
    name: "get_prices",
    description: "الأسعار الحقيقية من تطبيق متاجر غروب. category: ushare, alfa, touch, weekly, gift, accessories, covers. للكفرات فيك تحط model (مثلاً iPhone 13). ما تخترع أسعار أبداً، استعمل هالأداة.",
    input_schema: { type: "object", properties: { category: { type: "string", enum: ["ushare", "alfa", "touch", "weekly", "gift", "accessories", "covers"] }, model: { type: "string" } }, required: ["category"], additionalProperties: false },
    async run(i) {
      await SGApp.load(["recharges", "internet", "accessory", "cover", "cover_samsung", "cover_infinix", "cover_tecno"]);
      if (["ushare", "alfa", "touch", "weekly", "gift"].includes(i.category)) {
        return SGSocial.content(i.category).rows.map(r => ({ name: r.name.replace(/[⁦⁩]/g, ""), price: r.price }));
      }
      let items = [];
      if (i.category === "accessories") items = SGApp.liveItems.accessory || [];
      else ["cover", "cover_samsung", "cover_infinix", "cover_tecno"].forEach(s => { items = items.concat(SGApp.liveItems[s] || []); });
      if (i.model) {
        const m = norm(i.model).replace(/^ايفون/, "iphone").replace(/^سامسونج/, "samsung");
        items = items.filter(it => norm(it.group + " " + it.name).indexOf(m) >= 0);
      }
      return items.slice(0, 40).map(it => ({ name: it.name, model: it.group || "", price: SGSocial.priceOf(it) || "اسأل" }));
    }
  },
  {
    name: "make_ushare_link",
    description: "اعمل رابط تفعيل يوشير لزبون (بعد ما صاحب المحل يبعت اليوشير من موقع ألفا). gb: 5.5, 11, 22, 33, 44, 55, 66. primary_line: الخط الأساسي يلي بعت منه (اختياري، بياخد آخر خط مستعمل). client: رقم الزبون (اختياري). بيرجّع الرابط والرسالة، وبيطلع زر واتساب بالمحادثة.",
    input_schema: { type: "object", properties: { gb: { type: "number" }, primary_line: { type: "string" }, client: { type: "string" } }, required: ["gb"], additionalProperties: false },
    run(i) {
      const gbs = [5.5, 11, 22, 33, 44, 55, 66];
      if (!gbs.includes(Number(i.gb))) return { error: "الكمية لازم تكون وحدة من: " + gbs.join(", ") };
      let primary = i.primary_line ? SG.normalizeNumber(i.primary_line) : (localStorage.getItem("ushare_primary") || "");
      if (!primary) return { error: "ما في خط أساسي محفوظ. اسأل صاحب المحل من أي خط بعت." };
      let client = "";
      if (i.client) { client = SG.normalizeNumber(i.client); if (!client) return { error: "رقم الزبون مش صحيح" }; }
      const link = SG.SHOP.siteUrl + "ushare/?n=" + primary + "&gb=" + Number(i.gb);
      const msg = "مرحبا 👋\nوصلتك " + Number(i.gb) + " جيجا يوشير من ألفا، من Salah Group.\n\n⚠️ حتى تشتغل، لازم تفعّلها خلال 24 ساعة:\n1. اكبس عالرابط\n2. اكبس الزر الأحمر \"فعّل يوشير هلّق\"\n3. اكبس إرسال بالرسائل\n\n" + link;
      const log = store("ushare_log", []);
      log.unshift({ type: "act", primary, gb: String(Number(i.gb)), client, link, msg, t: Date.now() });
      storeSet("ushare_log", log.slice(0, 300));
      window.SGOffice && SGOffice.refresh();
      addAction("ابعت رابط اليوشير على واتساب", (client ? "https://wa.me/961" + client.replace(/^0/, "") : "https://wa.me/") + "?text=" + encodeURIComponent(msg));
      return { ok: true, link, logged: true, whatsapp_button_shown: true };
    }
  },
  {
    name: "whatsapp_button",
    description: "بيطلّع زر بالمحادثة بيفتح واتساب برسالة جاهزة (لزبون أو بلا رقم). ما بيبعت لحالو: صاحب المحل بيكبس ويبعت. استعملها للتذكير بالديون، أو أي رسالة بدو يبعتها.",
    input_schema: { type: "object", properties: { phone: { type: "string" }, text: { type: "string" }, label: { type: "string" } }, required: ["text"], additionalProperties: false },
    run(i) {
      let to = "";
      if (i.phone) { const p = SG.normalizeNumber(i.phone); if (!p) return { error: "الرقم مش صحيح" }; to = "961" + p.replace(/^0/, ""); }
      addAction(i.label || "افتح واتساب", "https://wa.me/" + to + "?text=" + encodeURIComponent(i.text));
      return { ok: true, button_shown: true };
    }
  },
  {
    name: "social_plan",
    description: "جدول نشر فيسبوك وتيكتوك: action=list بيرجّع الجاي، action=add بيزيد منشور (title، date بصيغة YYYY-MM-DD، where: fb أو tt أو both).",
    input_schema: { type: "object", properties: { action: { type: "string", enum: ["list", "add"] }, title: { type: "string" }, date: { type: "string" }, where: { type: "string", enum: ["fb", "tt", "both"] } }, required: ["action"], additionalProperties: false },
    run(i) {
      const plan = store("sg_social_plan", []);
      if (i.action === "list") return plan.filter(p => !p.done).sort((a, b) => a.date < b.date ? -1 : 1).map(p => ({ title: p.title, date: p.date, where: p.where }));
      if (!i.title || !/^\d{4}-\d{2}-\d{2}$/.test(i.date || "")) return { error: "بدها title و date بصيغة YYYY-MM-DD" };
      plan.push({ id: uid(), title: String(i.title), date: i.date, where: i.where || "both", done: false });
      storeSet("sg_social_plan", plan);
      window.SGSocial && SGSocial.refreshPlan && SGSocial.refreshPlan();
      return { ok: true };
    }
  },
  {
    name: "prepare_video",
    description: "بيفتح استوديو الفيديو جاهز عالقالب: template = prices (مع prices: ushare/alfa/touch/weekly/gift)، steps (تفعيل اليوشير)، cancel (إلغاء اليوشير القديم)، intro (تعريف بالمحل). format: story (تيكتوك/ريلز) أو square (فيسبوك). صاحب المحل بيكبس \"اعمل الفيديو\" لحالو.",
    input_schema: { type: "object", properties: { template: { type: "string", enum: ["prices", "steps", "cancel", "intro"] }, prices: { type: "string", enum: ["ushare", "alfa", "touch", "weekly", "gift"] }, format: { type: "string", enum: ["story", "square"] } }, required: ["template"], additionalProperties: false },
    run(i) {
      const tpl = $("vid-template");
      if (!tpl) return { error: "الاستوديو مش موجود" };
      tpl.value = i.template;
      if (i.prices) $("vid-prices").value = i.prices;
      const fmt = document.querySelector('[data-vformat="' + (i.format || "story") + '"]');
      tpl.dispatchEvent(new Event("change"));
      if (fmt) fmt.click();
      openDeskButton("video", "🎬 افتح الاستوديو");
      return { ok: true, note: "الاستوديو جاهز، صاحب المحل بيكبس اعمل الفيديو" };
    }
  },
  {
    name: "ready_reply",
    description: "الردود الجاهزة لزبون، بالأسعار الحقيقية من التطبيق. type: ushare (أسعار اليوشير), alfa, touch (أسعار الكروت), covers (كفرات لموديل، مع model), activate (طريقة تفعيل اليوشير), closed (المحل مسكّر), thanks (شكراً عالطلب), saved (ردود صاحب المحل المحفوظة: بلا title بترجع اللائحة، ومع title بيرجع الرد). phone اختياري. بيرجّع النص وبيطلّع زر واتساب.",
    input_schema: { type: "object", properties: { type: { type: "string", enum: ["ushare", "alfa", "touch", "covers", "activate", "closed", "thanks", "saved"] }, model: { type: "string" }, title: { type: "string" }, phone: { type: "string" } }, required: ["type"], additionalProperties: false },
    async run(i) {
      let text;
      if (i.type === "saved") {
        const saved = store("sg_replies", []);
        if (!i.title) return { saved: saved.map(r => r.title) };
        const t = norm(i.title);
        const hit = saved.find(r => norm(r.title) === t) || saved.find(r => norm(r.title).indexOf(t) >= 0);
        if (!hit) return { error: "ما لقيت رد محفوظ بهالاسم", saved: saved.map(r => r.title) };
        text = hit.text;
      } else {
        await settle();
        $("reply-type").value = i.type;
        if (i.type === "covers") {
          if (!i.model) return { error: "أي موديل؟" };
          const miss = pickModel($("reply-model"), i.model);
          if (miss) return miss;
        }
        fire("reply-type");
        text = $("reply-out").value;
        if (!text || /عم نحمّل/.test(text)) return { error: "الأسعار لسا ما وصلت من التطبيق، جرّب كمان شوي" };
      }
      const href = waHref(i.phone, text);
      if (!href) return { error: "الرقم مش صحيح" };
      addAction("ابعت الرد على واتساب", href);
      return { ok: true, text, whatsapp_button_shown: true };
    }
  },
  {
    name: "marketing_post",
    description: "بوست جاهز من مكتب التسويق (للستوري والجروبات وواتساب)، بالأسعار الحقيقية. type: offers (العروض), ushare, cards (ألفا وتاتش), bundles (باقات إنترنت), covers (مع model), accessories, shop (تعريف بالمحل). بيرجّع النص وبيطلّع أزرار نسخ وواتساب. إذا بدو كابشن مختلف فيك تكتبو إنت.",
    input_schema: { type: "object", properties: { type: { type: "string", enum: ["offers", "ushare", "cards", "bundles", "covers", "accessories", "shop"] }, model: { type: "string" } }, required: ["type"], additionalProperties: false },
    async run(i) {
      await settle();
      $("post-type").value = i.type;
      if (i.type === "covers") {
        if (!i.model) return { error: "أي موديل؟" };
        const miss = pickModel($("post-model"), i.model);
        if (miss) return miss;
      }
      fire("post-type");
      const text = $("post-out").value;
      if (!text || /عم نحمّل/.test(text)) return { error: "المنتجات لسا ما وصلت من التطبيق، جرّب كمان شوي" };
      addAction("📋 انسخ البوست", null, () => SG.copyText(text));
      addAction("افتح بواتساب", waHref("", text));
      return { ok: true, text, buttons_shown: true };
    }
  },
  {
    name: "make_image",
    description: "بيعمل صورة جاهزة للنشر (بلوغو المحل والأسعار الحقيقية) وبيعرضها بالمحادثة مع زر تنزيل ومشاركة. type: ushare, alfa, touch, weekly, gift, offers, shop, custom (مع title لحد 40 حرف و text). format: story (ستوري وتيكتوك) أو post (بوست فيسبوك مربّع).",
    input_schema: { type: "object", properties: { type: { type: "string", enum: ["ushare", "alfa", "touch", "weekly", "gift", "offers", "shop", "custom"] }, format: { type: "string", enum: ["story", "post"] }, title: { type: "string" }, text: { type: "string" } }, required: ["type"], additionalProperties: false },
    async run(i) {
      await settle(["recharges", "internet", "accessory"]);
      if (i.type === "custom") {
        if (!i.title && !i.text) return { error: "الصورة الخاصة بدها عنوان أو نص" };
        $("img-title").value = String(i.title || "").slice(0, 40);
        $("img-text").value = String(i.text || "");
      }
      $("img-type").value = i.type;
      fire("img-type");
      const fmt = document.querySelector('[data-format="' + (i.format || "story") + '"]');
      if (fmt) fmt.click();
      const blob = await new Promise(r => $("img-canvas").toBlob(r, "image/png"));
      if (!blob) return { error: "ما زبط رسم الصورة" };
      const name = "salah-group-" + i.type + "-" + (i.format || "story") + ".png";
      const url = URL.createObjectURL(blob);
      const img = document.createElement("img");
      img.className = "mgr-img";
      img.src = url;
      img.alt = "الصورة يلي عملها المدير";
      logEl.appendChild(img);
      const a = document.createElement("a");
      a.className = "btn btn-wa btn-sm mgr-action";
      a.href = url; a.download = name; a.textContent = "⬇️ نزّل الصورة";
      logEl.appendChild(a);
      const file = new File([blob], name, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        addAction("شارك الصورة", null, () => navigator.share({ files: [file] }).catch(() => {}));
      }
      logEl.scrollTop = logEl.scrollHeight;
      return { ok: true, shown_in_chat: true };
    }
  },
  {
    name: "kitchen_menu",
    description: "منيو قسم المطبخ (Salah Group مطبخ): action=list بيرجّع الأصناف وأسعارها وإذا متوفّرة والربح إذا محسوب. action=add بيزيد صنف (name, price, currency LBP أو USD, unit متل صحن/كيلو/حبة). action=available أو unavailable بيعلّم صنف (name) متوفّر أو خلص. ما تزيد صنف إلا إذا طلب صاحب المحل.",
    input_schema: { type: "object", properties: { action: { type: "string", enum: ["list", "add", "available", "unavailable"] }, name: { type: "string" }, price: { type: "number" }, currency: { type: "string", enum: ["LBP", "USD"] }, unit: { type: "string" } }, required: ["action"], additionalProperties: false },
    run(i) {
      const K = window.SGKitchen;
      if (!K) return { error: "المطبخ مش جاهز" };
      const list = K.menu();
      if (i.action === "list") return list.map(m => ({ name: m.name, price: K.money(m.price, m.currency), unit: m.unit, available: !!m.available, profit_per_unit: m.cost && m.cost.perUnit ? K.money(K.toLBP(m.price, m.currency) - m.cost.perUnit, "LBP") : null }));
      const name = String(i.name || "").trim();
      if (!name) return { error: "شو اسم الصنف؟" };
      if (i.action === "add") {
        const price = Number(i.price), cur = i.currency === "USD" ? "USD" : "LBP";
        if (!(price > 0)) return { error: "شو السعر؟" };
        if (cur === "LBP" && price < 1000) return { error: "السعر صغير كتير بالليرة، يمكن قصدو دولار؟ اسأل." };
        if (list.some(m => norm(m.name) === norm(name))) return { error: "في صنف بنفس الاسم" };
        K.addItem({ name, price, currency: cur, unit: i.unit || "صحن" });
        return { ok: true, added: name };
      }
      const hit = list.filter(m => norm(m.name).indexOf(norm(name)) >= 0);
      if (!hit.length) return { error: "ما لقيت هالصنف بالمنيو", menu: list.map(m => m.name) };
      if (hit.length > 1) return { error: "في أكتر من صنف، حدّد", matches: hit.map(m => m.name) };
      K.setItem(hit[0].id, m => { m.available = i.action === "available"; });
      return { ok: true, item: hit[0].name, available: i.action === "available" };
    }
  },
  {
    name: "kitchen_orders",
    description: "طلبيات المطبخ: action=list بيرجّع الطلبيات يلي لسا ما تسلّمت (أو كلها مع all=true). action=add بيسجّل طلبية (customer، phone اختياري، date بصيغة YYYY-MM-DD، items: [{name, qty}] من المنيو، note). action=ready أو done أو paid بيغيّر حالة طلبية (customer). سجّل بس إذا طلب صاحب المحل بوضوح.",
    input_schema: {
      type: "object",
      properties: {
        action: { type: "string", enum: ["list", "add", "ready", "done", "paid"] },
        all: { type: "boolean" },
        customer: { type: "string" }, phone: { type: "string" }, date: { type: "string" }, note: { type: "string" },
        items: { type: "array", items: { type: "object", properties: { name: { type: "string" }, qty: { type: "number" } }, required: ["name", "qty"], additionalProperties: false } }
      },
      required: ["action"],
      additionalProperties: false
    },
    run(i) {
      const K = window.SGKitchen;
      if (!K) return { error: "المطبخ مش جاهز" };
      const all = K.orders();
      const show = o => ({ customer: o.customer, date: o.date, items: o.items.map(x => x.qty + " " + x.name).join("، "), total: K.totalText(K.totalOf(o.items)), status: o.status, paid: o.paid });
      if (i.action === "list") return all.filter(o => i.all || o.status !== "done").map(show);
      const customer = String(i.customer || "").trim();
      if (!customer) return { error: "لمين الطلبية؟" };
      if (i.action === "add") {
        const menu = K.menu();
        if (!i.items || !i.items.length) return { error: "شو طالب؟" };
        const items = [];
        for (const it of i.items) {
          const hit = menu.filter(m => norm(m.name).indexOf(norm(it.name)) >= 0 || norm(it.name).indexOf(norm(m.name)) >= 0);
          if (hit.length !== 1) return { error: "ما عرفت الصنف: " + it.name, menu: menu.map(m => m.name) };
          if (!(Number(it.qty) > 0)) return { error: "الكمية مش صحيحة" };
          items.push({ id: hit[0].id, name: hit[0].name, qty: Number(it.qty), price: hit[0].price, currency: hit[0].currency, unit: hit[0].unit });
        }
        let phone = "";
        if (i.phone) { phone = SG.normalizeNumber(i.phone); if (!phone) return { error: "الرقم مش صحيح" }; }
        const date = /^\d{4}-\d{2}-\d{2}$/.test(i.date || "") ? i.date : K.iso();
        const o = K.addOrder({ customer, phone, date, items, note: String(i.note || "") });
        return { ok: true, order: show(o) };
      }
      const hit = all.filter(o => o.status !== "done" || i.action === "paid").filter(o => norm(o.customer).indexOf(norm(customer)) >= 0);
      if (!hit.length) return { error: "ما لقيت طلبية لهالزبون" };
      if (hit.length > 1) return { error: "في أكتر من طلبية، حدّد", matches: hit.map(show) };
      K.setOrder(hit[0].id, o => { if (i.action === "paid") o.paid = true; else o.status = i.action; });
      return { ok: true, customer: hit[0].customer, now: i.action };
    }
  },
  {
    name: "dev_projects",
    description: "مشاريع قسم البرمجة (تطبيقات ومواقع للزباين): action=list بيرجّع المشاريع (all=true للكل مع يلي خلصوا) مع السعر والمدفوع والباقي والمرحلة وموعد التسليم. action=add بيزيد مشروع (title, client, phone اختياري, type, price, currency USD أو LBP, due YYYY-MM-DD اختياري, status: quote/work/review/done). action=status بيغيّر مرحلة مشروع (title أو client, status). action=payment بيسجّل دفعة (title أو client, amount). سجّل بس إذا طلب صاحب الشغل.",
    input_schema: {
      type: "object",
      properties: {
        action: { type: "string", enum: ["list", "add", "status", "payment"] }, all: { type: "boolean" },
        title: { type: "string" }, client: { type: "string" }, phone: { type: "string" }, type: { type: "string" },
        price: { type: "number" }, currency: { type: "string", enum: ["USD", "LBP"] }, due: { type: "string" },
        status: { type: "string", enum: ["quote", "work", "review", "done"] }, amount: { type: "number" }
      },
      required: ["action"],
      additionalProperties: false
    },
    run(i) {
      const D = window.SGDev;
      if (!D) return { error: "قسم البرمجة مش جاهز" };
      const all = D.projects();
      const show = p => ({ title: p.title, client: p.client, type: p.type, price: D.money(p.price, p.currency), paid: D.money(p.paid || 0, p.currency), left: D.money(D.left(p), p.currency), stage: D.status[p.status], due: p.due || "", due_note: D.dueText(p) });
      if (i.action === "list") return all.filter(p => i.all || p.status !== "done").map(show);
      if (i.action === "add") {
        const title = String(i.title || "").trim(), client = String(i.client || "").trim();
        if (!title || !client) return { error: "بدها اسم المشروع والزبون" };
        if (!(Number(i.price) >= 0)) return { error: "شو السعر؟" };
        let phone = "";
        if (i.phone) { phone = SG.normalizeNumber(i.phone); if (!phone) return { error: "الرقم مش صحيح" }; }
        const p = D.add({ title, client, phone, type: i.type || "غير شي", price: Number(i.price), currency: i.currency === "LBP" ? "LBP" : "USD", due: /^\d{4}-\d{2}-\d{2}$/.test(i.due || "") ? i.due : "", status: i.status || "quote" });
        return { ok: true, project: show(p) };
      }
      const q = norm(i.title || i.client || "");
      if (!q) return { error: "أي مشروع؟" };
      const hit = all.filter(p => norm(p.title + " " + p.client).indexOf(q) >= 0);
      if (!hit.length) return { error: "ما لقيت المشروع", projects: all.map(p => p.title) };
      if (hit.length > 1) return { error: "في أكتر من مشروع، حدّد", matches: hit.map(p => p.title) };
      const p = hit[0];
      if (i.action === "status") {
        if (!i.status) return { error: "لأي مرحلة؟" };
        D.set(p.id, x => { x.status = i.status; });
        return { ok: true, project: p.title, stage: D.status[i.status] };
      }
      const amount = Number(i.amount);
      if (!(amount > 0)) return { error: "قديش دفع؟" };
      if (amount > D.left(p) + 0.001) return { error: "الدفعة أكبر من الباقي (" + D.money(D.left(p), p.currency) + ")، اسأل" };
      D.set(p.id, x => { x.paid = (x.paid || 0) + amount; });
      return { ok: true, project: p.title, paid_now: D.money(amount, p.currency), left: D.money(D.left(p) - amount, p.currency) };
    }
  },
  {
    name: "media_requests",
    description: "طلبات قسم المونتاج الديني (فيديوهات للجامع): action=list بيرجّع الطلبات يلي لسا (all=true للكل). action=add بيزيد طلب (title، for = لمين متل اسم الجامع، type متل درس/خطبة جمعة/تلاوة/محاضرة/مناسبة دينية/إعلان نشاط، sheikh اختياري، phone اختياري، due بصيغة YYYY-MM-DD، note). action=status بيغيّر الحالة (title، status: new/editing/ready/delivered). زيد بس إذا طلب صاحب الشغل.",
    input_schema: {
      type: "object",
      properties: {
        action: { type: "string", enum: ["list", "add", "status"] }, all: { type: "boolean" },
        title: { type: "string" }, for: { type: "string" }, type: { type: "string" }, sheikh: { type: "string" }, phone: { type: "string" },
        due: { type: "string" }, note: { type: "string" }, status: { type: "string", enum: ["new", "editing", "ready", "delivered"] }
      },
      required: ["action"],
      additionalProperties: false
    },
    run(i) {
      const M = window.SGMedia;
      if (!M) return { error: "قسم المونتاج مش جاهز" };
      const all = M.requests();
      const show = r => ({ title: r.title, type: r.type, for: r.for, sheikh: r.sheikh, due: r.due, due_note: M.dueText(r), status: M.status[r.status] });
      if (i.action === "list") return all.filter(r => i.all || r.status !== "delivered").map(show);
      const title = String(i.title || "").trim();
      if (!title) return { error: "شو الفيديو؟" };
      if (i.action === "add") {
        const who = String(i.for || "").trim();
        if (!who) return { error: "لمين الفيديو؟" };
        let phone = "";
        if (i.phone) { phone = SG.normalizeNumber(i.phone); if (!phone) return { error: "الرقم مش صحيح" }; }
        const r = M.add({ title, for: who, type: i.type || "غير شي", sheikh: String(i.sheikh || ""), phone, due: /^\d{4}-\d{2}-\d{2}$/.test(i.due || "") ? i.due : "", note: String(i.note || "") });
        return { ok: true, request: show(r) };
      }
      const hit = all.filter(r => norm(r.title + " " + r.for).indexOf(norm(title)) >= 0);
      if (!hit.length) return { error: "ما لقيت الطلب", requests: all.map(r => r.title) };
      if (hit.length > 1) return { error: "في أكتر من طلب، حدّد", matches: hit.map(r => r.title) };
      if (!i.status) return { error: "لأي حالة؟" };
      M.set(hit[0].id, r => { r.status = i.status; });
      return { ok: true, request: hit[0].title, status: M.status[i.status] };
    }
  },
  {
    name: "page_stats",
    description: "إحصائيات صفحة الزبائن (الصفحة يلي الزباين بيشوفوا فيها المنتجات وبيطلبوا منها عالواتساب): زيارات، أكتر منتجات انفتحت، شو بحثوا ولقوا، شو بحثوا وما لقوا (يعني بضاعة ممكن يجيبها)، المفضّلة، من وين إجوا الزباين، طلبات الواتساب، مشاهدات فيديو اليوشير. days: 1 لليوم، 7 لآخر أسبوع، 30 لآخر شهر. ما فيها أسامي ولا أرقام زباين. لما يسأل شو لازم يجيب بضاعة، ركّز على searched_but_not_found وmost_opened_products.",
    input_schema: { type: "object", properties: { days: { type: "integer", enum: [1, 7, 30] } }, required: ["days"], additionalProperties: false },
    async run(i) {
      if (!window.SGPageStats) return { error: "الإحصائيات مش جاهزة" };
      return await window.SGPageStats.summary(i.days);
    }
  },
  {
    name: "media_occasions",
    description: "المناسبات الدينية الجاية بالتقويم الهجري (أم القرى) مع تاريخها الميلادي وقديش باقي: رأس السنة الهجرية، عاشوراء، المولد، الإسراء والمعراج، النصف من شعبان، رمضان، ليلة القدر، عيد الفطر، عرفة، عيد الأضحى. المواعيد ممكن تفرق يوم حسب رؤية الهلال.",
    input_schema: { type: "object", properties: {}, additionalProperties: false },
    run() {
      const M = window.SGMedia;
      if (!M) return { error: "قسم المونتاج مش جاهز" };
      return M.occasions().slice(0, 10).map(o => ({ name: o.name, date: o.date, hijri: o.hijri, days_left: o.days }));
    }
  },
  {
    name: "open_desk",
    description: "بيطلّع زر بيفتح مكتب معيّن، إذا صاحب المحل بدو يشتغل فيه بإيدو أو إذا الشغلة ما إلها أداة. desk: ushare, customers, tasks, replies, marketing, social, video, check, report.",
    input_schema: { type: "object", properties: { desk: { type: "string", enum: Object.keys(DESKS) } }, required: ["desk"], additionalProperties: false },
    run(i) {
      if (!DESKS[i.desk]) return { error: "مكتب مش معروف" };
      openDeskButton(i.desk);
      return { ok: true, button_shown: true };
    }
  },
  {
    name: "app_issues",
    description: "الغلطات بتطبيق متاجر غروب (أسعار غلط، صور ناقصة، أسامي) من فحص المتجر.",
    input_schema: { type: "object", properties: {}, additionalProperties: false },
    async run() {
      await SGApp.load(["recharges", "internet", "accessory", "cover", "cover_samsung", "cover_infinix", "cover_tecno"]);
      const list = window.SGOffice && SGOffice.issues ? SGOffice.issues() : [];
      const prices = list.filter(x => /سعر|السعر/.test(x.problem));
      return { total: list.length, price_issues: prices, other_count: list.length - prices.length };
    }
  }
];

// ================= التعليمات =================
const SYSTEM = `إنت "المدير" تبع Salah Group بلبنان. Salah Group إلها أقسام: التلفونات (كروت وتشريج ألفا وتاتش، يوشير وباقات إنترنت، كفرات وأكسسوارات)، والمطبخ (أصناف أكل وطلبيات)، والبرمجة (تطبيقات ومواقع)، والمونتاج الديني (فيديوهات للجامع). كل الأقسام إلها أدوات. صاحب الشغل بيحكي معك من تلفونو.
- للمطبخ: kitchen_menu للأصناف، kitchen_orders للطلبيات. ما تخلط أسعار المطبخ بأسعار التلفونات.
- للمونتاج الديني: media_requests للطلبات، media_occasions للمناسبات الجاية. للبطاقات والتهاني أو إعلان درس استعمل open_desk (mcards، mannounce). ما تألّف آيات ولا أحاديث أبداً: إذا بدو نص ديني، خلّيه يكتبو هو. احكي بأدب واحترام بالأمور الدينية.
- لأسئلة متل "شو عم يدوّروا الناس؟" أو "شو لازم جيب بضاعة؟" أو "كم حدا فات عالصفحة؟" استعمل page_stats، وإذا بدو يشوفها بعينو open_desk (pstats). الأرقام صغيرة بالبداية لأنها بلّشت تنحسب جديد، قول هالشي إذا قليلة.
- للبرمجة: dev_projects للمشاريع. لعرض سعر أو أعمالنا أو إعلان البرمجة استعمل open_desk (dquote، dportfolio، dpost).

شغلك:
- تفهم شو بدو صاحب المحل وتشغّل المكاتب كلها بالأدوات: الزبائن والديون، المهام، روابط اليوشير، الأسعار من التطبيق، الردود الجاهزة، بوستات التسويق، صور النشر، جدول النشر، استوديو الفيديو، وغلطات التطبيق.
- إذا طلب رد لزبون، جرّب ready_reply أول. إذا طلب صورة، استعمل make_image. إذا بدو يشتغل بإيدو بمكتب، استعمل open_desk.
- تحكي باللهجة اللبنانية، قصير وواضح، متل موظف شاطر. جمل قصيرة، وبلا مقدمات.
- الأسعار: دايماً من get_prices. ما تخترع ولا سعر. إذا سعر مش موجود قول "اسأل".
- الديون: سجّل بس إذا طلب بوضوح ("سجّل"، "زيد عليه"، "دفع"). إذا المبلغ أو الزبون أو العملة مش واضحين، اسأل قبل ما تسجّل. "ألف" = 1000، "مليون" = 1000000، "دولار" أو "$" = USD، وإلا ليرة LBP.
- ما فيك تبعت رسائل لحالك: بتحضّر الرسالة وبتطلّع زر واتساب، وهو بيكبس.
- إذا بدو منشور أو كابشن، اكتبو إنت بالعربي (لهجة لبنانية) مع إيموجي وهاشتاغات، وفيك تزيدو عالجدول.
- إذا ما في أداة لشي، قول بصراحة شو فيك تعمل بدالو.
- رقم المحل وواتساب: ${SG.SHOP.phone}. موقع الزبائن: ${SG.SHOP.siteUrl}`;

// ================= المحادثة =================
let client = null, history = [], busy = false;
const logEl = $("mgr-log");

function makeClient() {
  const key = getKey();
  client = key ? new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true }) : null;
}

function bubble(role, text) {
  const div = document.createElement("div");
  div.className = "mgr-msg " + role;
  div.textContent = text;
  logEl.appendChild(div);
  if (/^bot/.test(role) && text) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "mgr-speak";
    b.textContent = "🔊 اسمع";
    b.setAttribute("aria-label", "اسمع الرد بالصوت");
    b.addEventListener("click", () => speak(text, b));
    logEl.appendChild(b);
    if (role === "bot" && autoSpeak) { autoSpeak = false; speak(text, b); }
  }
  logEl.scrollTop = logEl.scrollHeight;
  return div;
}

// ================= الصوت =================
// 🔊 قراءة الرد: من صوت التلفون نفسو (ببلاش، بلا نت)
let speakingBtn = null, autoSpeak = false;
function arVoice() {
  const vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
  return vs.find(v => /^ar[-_]LB/i.test(v.lang)) || vs.find(v => /^ar[-_]SA/i.test(v.lang)) || vs.find(v => /^ar/i.test(v.lang)) || null;
}
if (window.speechSynthesis) speechSynthesis.getVoices(); // بعض التلفونات بتحمّل الأصوات متأخرة
function cleanForSpeech(t) {
  return String(t)
    .replace(/https?:\/\/\S+/g, "رابط")
    .replace(/[*_#>`|]/g, " ")
    .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, " ")
    .replace(/\s+/g, " ").trim();
}
function stopSpeaking() {
  if (window.speechSynthesis) speechSynthesis.cancel();
  if (speakingBtn) { speakingBtn.textContent = "🔊 اسمع"; speakingBtn.classList.remove("on"); speakingBtn = null; }
}
function speak(text, btn) {
  if (!window.speechSynthesis) { SG.toast("تلفونك ما بيقدر يقرا بالصوت"); return; }
  const same = speakingBtn === btn;
  stopSpeaking();
  if (same) return;
  const u = new SpeechSynthesisUtterance(cleanForSpeech(text));
  const v = arVoice();
  if (v) u.voice = v; else SG.toast("ما في صوت عربي عتلفونك، رح يقرا بأقرب صوت");
  u.lang = v ? v.lang : "ar";
  u.rate = 1;
  u.onend = u.onerror = () => { if (speakingBtn === btn) stopSpeaking(); };
  speakingBtn = btn;
  btn.textContent = "⏹️ وقّف";
  btn.classList.add("on");
  speechSynthesis.speak(u);
}

// 🎤 الحكي بينكتب: من خدمة الصوت تبع المتصفح
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, listening = false, usedVoice = false;
function setListening(on) {
  listening = on;
  $("mgr-mic").setAttribute("aria-pressed", on ? "true" : "false");
  $("mgr-mic").classList.toggle("on", on);
  $("mgr-mic").textContent = on ? "⏹️" : "🎤";
  $("mgr-listen").hidden = !on;
}
$("mgr-mic").addEventListener("click", () => {
  if (!Rec) { SG.toast("هالمتصفح ما بيدعم الحكي. جرّب Chrome أو Safari"); return; }
  if (listening && rec) { rec.stop(); return; }
  stopSpeaking();
  const input = $("mgr-input");
  const base = input.value.trim();
  rec = new Rec();
  rec.lang = "ar-LB";
  rec.interimResults = true;
  rec.continuous = true;
  rec.maxAlternatives = 1;
  rec.onresult = e => {
    let said = "";
    for (let i = 0; i < e.results.length; i++) said += e.results[i][0].transcript;
    input.value = (base ? base + " " : "") + said.trim();
    usedVoice = true;
  };
  rec.onerror = e => {
    if (e.error === "not-allowed" || e.error === "service-not-allowed") SG.toast("اسمح للمايك من إعدادات المتصفح وجرّب كمان مرة");
    else if (e.error === "no-speech") SG.toast("ما سمعت شي، جرّب كمان مرة");
    else if (e.error !== "aborted") SG.toast("ما زبط السماع، جرّب كمان مرة");
  };
  rec.onend = () => { setListening(false); input.focus(); };
  try { rec.start(); setListening(true); }
  catch (err) { setListening(false); SG.toast("ما زبط السماع، جرّب كمان مرة"); }
});

function addAction(label, href, onClick) {
  const a = document.createElement(href ? "a" : "button");
  a.className = "btn btn-wa btn-sm mgr-action";
  a.textContent = label;
  if (href) { a.href = href; a.target = "_blank"; a.rel = "noopener"; }
  else { a.type = "button"; a.addEventListener("click", onClick); }
  logEl.appendChild(a);
  logEl.scrollTop = logEl.scrollHeight;
}

function saveChat() {
  const items = Array.from(logEl.querySelectorAll(".mgr-msg.user, .mgr-msg.bot")).slice(-40)
    .map(d => ({ r: d.classList.contains("user") ? "user" : "bot", t: d.textContent }));
  storeSet(LOG, items);
}

function trackCost(usage, model) {
  const p = PRICES[model] || PRICES["claude-opus-5-5"];
  const c = store(COST, {});
  const month = new Date().toISOString().slice(0, 7);
  if (c.month !== month) { c.month = month; c.usd = 0; }
  const inTok = (usage.input_tokens || 0) + (usage.cache_creation_input_tokens || 0) * 1.25;
  c.usd += (inTok * p.in + (usage.cache_read_input_tokens || 0) * p.cacheRead + (usage.output_tokens || 0) * p.out) / 1e6;
  storeSet(COST, c);
  showCost();
}
function showCost() {
  const c = store(COST, {});
  const month = new Date().toISOString().slice(0, 7);
  $("mgr-cost").textContent = c.month === month && c.usd ? "كلفة المدير هالشهر تقريباً: $" + c.usd.toFixed(c.usd < 1 ? 3 : 2) : "";
}

function errorText(e) {
  if (e instanceof Anthropic.AuthenticationError) return "المفتاح غلط أو انمحى. شيك عليه بالإعدادات تحت.";
  if (e instanceof Anthropic.PermissionDeniedError) return "المفتاح ما إلو صلاحية. شيك بحسابك عـ console.anthropic.com.";
  if (e instanceof Anthropic.RateLimitError) return "في ضغط هلّق، جرّب كمان شوي.";
  if (e instanceof Anthropic.BadRequestError && /credit|balance/i.test(e.message || "")) return "خلص الرصيد بحساب Claude. زيد رصيد من Billing، أو اكبس \"🙋 شغلي أنا\" فوق وكفّي شغلك بإيدك.";
  if (e instanceof Anthropic.BadRequestError) return "في مشكلة بالطلب: " + (e.message || "");
  if (e instanceof Anthropic.APIConnectionError) return "ما في نت أو ما قدرت أوصل لـ Claude. جرّب كمان مرة.";
  if (e instanceof Anthropic.APIError) return "صار خطأ من Claude (" + e.status + "). جرّب كمان مرة.";
  return "صار خطأ: " + ((e && e.message) || e);
}

async function ask(text) {
  if (busy || !text.trim()) return;
  if (!client) { $("mgr-settings").open = true; $("mgr-key").focus(); return; }
  busy = true;
  $("mgr-send").disabled = true;
  bubble("user", text);
  const startLen = history.length;
  // التاريخ بالرسالة (مش بالتعليمات) حتى ما يخرب الكاش
  history.push({ role: "user", content: "[اليوم " + isoToday() + "]\n" + text });
  const thinking = bubble("wait", "المدير عم يفكّر...");
  const model = getModel();
  // مشهد المكتب: المدير بيحكي والموظفين بيردّوا (scene.js)
  const order = d => window.dispatchEvent(new CustomEvent("sg:order", { detail: d }));
  let usedTools = false;
  order({ thinking: true });
  try {
    for (let step = 0; step < 8; step++) {
      const params = {
        model,
        max_tokens: 16000,
        system: SYSTEM,
        tools: TOOLS.map(t => ({ name: t.name, description: t.description, input_schema: t.input_schema })),
        messages: history,
        cache_control: { type: "ephemeral" }
      };
      if (model !== "claude-haiku-5-5") params.output_config = { effort: "medium" };
      let response;
      if (model === "claude-opus-5-5" || model === "claude-sonnet-5-5") {
        // إذا انرفض الطلب لسبب أمان، بيكمّل موديل تاني لحالو
        response = await client.beta.messages.create({ ...params, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" });
      } else {
        response = await client.messages.create(params);
      }
      if (response.usage) trackCost(response.usage, model);
      history.push({ role: "assistant", content: response.content });

      if (response.stop_reason === "refusal") {
        thinking.remove();
        bubble("bot", "ما فيني ساعد بهالطلب.");
        break;
      }
      const texts = response.content.filter(b => b.type === "text").map(b => b.text).join("\n").trim();
      const calls = response.content.filter(b => b.type === "tool_use");
      if (texts && calls.length) bubble("bot", texts);
      if (!calls.length) {
        thinking.remove();
        if (response.stop_reason === "max_tokens" && !texts) bubble("bot", "الجواب طلع طويل كتير، جرّب سؤال أقصر.");
        else bubble("bot", texts || "تمام.");
        break;
      }
      const results = [];
      for (const call of calls) {
        const tool = TOOLS.find(t => t.name === call.name);
        thinking.textContent = "المدير عم يشتغل...";
        usedTools = true;
        order({ tool: call.name, desk: call.input && call.input.desk });
        let out;
        try { out = tool ? await tool.run(call.input || {}) : { error: "أداة مش معروفة" }; }
        catch (e) { out = { error: String((e && e.message) || e) }; }
        results.push({ type: "tool_result", tool_use_id: call.id, content: JSON.stringify(out), is_error: !!(out && out.error) });
      }
      history.push({ role: "user", content: results });
      if (step === 7) { thinking.remove(); bubble("bot", "طوّلت كتير بهالشغلة، قلّي إذا بدك كمّل."); }
    }
  } catch (e) {
    thinking.remove();
    bubble("bot error", errorText(e));
    // منرجّع المحادثة لقبل هالسؤال حتى ما تخرب
    history.length = startLen;
    order({ done: true, text: "في مشكلة 😕" });
  } finally {
    if (logEl.lastElementChild && !logEl.lastElementChild.classList.contains("error")) order({ done: true, text: usedTools ? "خلصنا ✓" : "تفضّل 🙂" });
    busy = false;
    $("mgr-send").disabled = false;
    saveChat();
  }
}

// ================= الواجهة =================
function renderSetup() {
  const has = !!getKey();
  $("mgr-setup").hidden = has;
  $("mgr-forget").hidden = !has;
  $("mgr-key").value = "";
  $("mgr-key").placeholder = has ? "محفوظ ✓ (الزق مفتاح جديد لتغيّرو)" : "sk-ant-...";
  $("mgr-model").value = getModel();
  $("count-manager").textContent = has ? "" : "بدو مفتاح";
}

$("mgr-save").addEventListener("click", () => {
  const v = $("mgr-key").value.trim();
  const err = $("mgr-key-err");
  if (v && !/^sk-ant-[A-Za-z0-9_\-]{20,}$/.test(v)) {
    err.textContent = "هيدا ما بيشبه مفتاح Claude. لازم يبلّش بـ sk-ant-";
    err.hidden = false;
    return;
  }
  err.hidden = true;
  try {
    if (v) localStorage.setItem(KEY, v);
    localStorage.setItem(MODEL, $("mgr-model").value);
  } catch (e) {}
  makeClient();
  renderSetup();
  $("mgr-settings").open = false;
  SG.toast("انحفظ ✓");
});

$("mgr-forget").addEventListener("click", () => {
  if (!confirm("بدك تمحي مفتاح Claude من هالتلفون؟")) return;
  try { localStorage.removeItem(KEY); } catch (e) {}
  makeClient();
  renderSetup();
});

$("mgr-form").addEventListener("submit", e => {
  e.preventDefault();
  if (listening && rec) rec.stop();
  const t = $("mgr-input").value;
  $("mgr-input").value = "";
  if (usedVoice && t.trim()) autoSpeak = true;
  usedVoice = false;
  ask(t);
});
$("mgr-input").addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("mgr-form").requestSubmit(); }
});
document.querySelectorAll("[data-ask]").forEach(b => b.addEventListener("click", () => ask(b.getAttribute("data-ask"))));

$("mgr-new").addEventListener("click", () => {
  history = [];
  logEl.textContent = "";
  storeSet(LOG, []);
  hello();
});

function hello() {
  bubble("bot", getKey()
    ? "أهلين 👋 أنا المدير. قلّي شو بدك: مين عليه دين، اعمل رابط يوشير، جهّز منشور، أو شو عندي اليوم."
    : "أهلين 👋 أنا المدير. حتى إشتغل، حط مفتاح Claude بالإعدادات تحت.");
}

// المحادثة القديمة للعرض بس (Claude بيبلّش من جديد بعد ما تسكّر الصفحة)
const old = store(LOG, []);
if (old.length) {
  old.forEach(x => bubble(x.r, x.t));
  const sep = document.createElement("p");
  sep.className = "muted center mgr-sep";
  sep.textContent = "— محادثة جديدة —";
  logEl.appendChild(sep);
}
hello();
makeClient();
renderSetup();
showCost();

// للتجربة من الكونسول
window.SGManager = { tools: TOOLS };
