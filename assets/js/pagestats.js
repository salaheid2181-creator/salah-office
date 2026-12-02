// 📊 الزباين بالصفحة: بيقرا site_events من مشروع salah-group-office (بس صاحب المكتب بيقدر يقرا).
// صفحة الزبائن بتسجّل: زيارة، فتح منتج، بحث (لقى أو ما لقى)، مفضّلة، طلب واتساب، فيديو اليوشير.
import { getApps } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const $ = id => document.getElementById(id);

function isoDay(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
function topOf(list, type, n) {
  const m = new Map();
  list.filter(e => e.type === type && e.v).forEach(e => {
    const k = e.v.toLowerCase();
    const x = m.get(k) || { v: e.v, c: 0 };
    x.c++; m.set(k, x);
  });
  return [...m.values()].sort((a, b) => b.c - a.c).slice(0, n || 10);
}
async function fetchEvents(days) {
  const apps = getApps();
  if (!apps.length || !getAuth(apps[0]).currentUser) throw new Error("signin");
  const from = new Date(); from.setDate(from.getDate() - (days - 1));
  const snap = await getDocs(query(collection(getFirestore(apps[0]), "site_events"), where("day", ">=", isoDay(from))));
  const list = [];
  snap.forEach(d => list.push(d.data()));
  return list;
}
// للمدير: ملخّص بالأرقام
window.SGPageStats = {
  async summary(days) {
    days = [1, 7, 30].includes(days) ? days : 7;
    let list;
    try { list = await fetchEvents(days); }
    catch (e) { return { error: e.message === "signin" ? "صاحب المكتب لازم يفوت بحسابو (زر ☁️ فوق) حتى نقدر نقرا الإحصائيات" : "ما قدرنا نجيب الإحصائيات هلّق" }; }
    const count = t => list.filter(e => e.type === t).length;
    const rows = r => r.map(x => x.v + " (" + x.c + ")");
    return {
      period_days: days,
      visits: count("view"), product_opens: count("product"), whatsapp_orders: count("order"),
      searches_found: count("search"), searches_not_found: count("miss"), favorites_added: count("fav"), ushare_video_plays: count("video"),
      searched_but_not_found: rows(topOf(list, "miss", 10)),
      most_opened_products: rows(topOf(list, "product", 10)),
      most_searched: rows(topOf(list, "search", 10)),
      most_favorited: rows(topOf(list, "fav", 10)),
      visit_sources: rows(topOf(list, "view", 6))
    };
  }
};

if ($("desk-pstats")) start();

function start() {
  let days = 7, user = null, loading = false;

  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function status(t) { $("ps-status").textContent = t || ""; $("ps-status").hidden = !t; }

  const top = topOf;
  function fillList(id, rows, empty) {
    const ol = $(id);
    ol.textContent = "";
    if (!rows.length) { ol.appendChild(el("li", "muted ps-empty", empty)); return; }
    rows.forEach(r => {
      const li = el("li");
      li.appendChild(el("span", "ps-name", r.v));
      li.appendChild(el("b", "ps-count", String(r.c)));
      ol.appendChild(li);
    });
  }

  async function load() {
    if (loading) return;
    const apps = getApps();
    if (!apps.length) { setTimeout(load, 400); return; }
    if (!user) {
      status("اكبس ☁️ فوق وفوت بحسابك حتى تشوف الإحصائيات.");
      $("ps-body").hidden = true;
      return;
    }
    loading = true;
    status("عم نجيب الأرقام…");
    try {
      const list = await fetchEvents(days);
      const count = t => list.filter(e => e.type === t).length;
      const orders = list.filter(e => e.type === "order");

      const cards = $("ps-cards");
      cards.textContent = "";
      [["زيارات", count("view")], ["منتجات انفتحت", count("product")], ["طلبات عالواتساب", orders.length],
        ["بحث بلا نتيجة", count("miss")], ["فيديو اليوشير", count("video")]].forEach(([l, v]) => {
        const box = el("div"); box.appendChild(el("b", null, String(v))); box.appendChild(el("span", null, l)); cards.appendChild(box);
      });

      fillList("ps-miss", top(list, "miss"), "ولا مرة، كل شي دوّروا عليه لقوه 👌");
      fillList("ps-products", top(list, "product"), "لسا ما حدا فتح منتج.");
      fillList("ps-search", top(list, "search"), "لسا ما حدا بحث.");
      fillList("ps-favs", top(list, "fav"), "لسا ما حدا زاد شي عالمفضّلة.");
      fillList("ps-sources", top(list, "view"), "لسا ما في زيارات.");
      fillList("ps-video", top(list, "video"), "لسا ما حدا شاف الفيديو.");

      const c = $("count-social");
      if (c && days === 1) c.textContent = count("view") ? count("view") + " زيارة" : "";
      $("ps-body").hidden = false;
      status(list.length ? "" : "لسا ما في شي مسجّل بهالمدة. الإحصائيات بلّشت تنحسب من اليوم.");
    } catch (e) {
      console.warn(e);
      status("ما قدرنا نجيب الأرقام. جرّب كمان شوي.");
    }
    loading = false;
  }

  document.querySelectorAll("[data-pperiod]").forEach(b => b.addEventListener("click", () => {
    days = Number(b.getAttribute("data-pperiod"));
    document.querySelectorAll("[data-pperiod]").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
    load();
  }));
  $("ps-refresh").addEventListener("click", load);

  (function waitApp() {
    const apps = getApps();
    if (!apps.length) { setTimeout(waitApp, 300); return; }
    onAuthStateChanged(getAuth(apps[0]), u => { user = u; load(); });
  })();
}
