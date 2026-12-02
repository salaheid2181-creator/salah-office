// بيخلّي المكتب يشتغل متل تطبيق، ويفتح حتى لو النت ضعيف.
// دايماً منجرّب النت أول (حتى تطلع آخر نسخة)، وإذا ما في نت منفتح النسخة المحفوظة.
// أسعار ومنتجات التطبيق (firestore) ما منحفظها: لازم تكون دايماً جديدة.
var CACHE = "salah-office-v18";
var SHELL = [
  "./",
  "./assets/css/style.css",
  "./assets/js/common.js",
  "./assets/js/appdata.js",
  "./assets/js/admin.js",
  "./assets/js/office.js",
  "./assets/js/scene.js",
  "./assets/js/customers.js",
  "./assets/js/kitchen.js",
  "./assets/js/dev.js",
  "./assets/js/media.js",
  "./assets/js/social.js",
  "./assets/js/mp4mux.js",
  "./assets/js/mp4fix.js",
  "./assets/js/video.js",
  "./assets/js/manager.js",
  "./assets/js/lock.js",
  "./assets/js/cloud.js",
  "./assets/js/pagestats.js",
  "./assets/img/logo.jpg"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).catch(function () {}));
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf("salah-office-") === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  // بس ملفات المكتب: نفس الحساب فيه كمان موقع الزبائن، ما منلمسو
  if (url.origin !== location.origin || url.pathname.indexOf(new URL("./", location.href).pathname) !== 0) return;

  e.respondWith(
    // للملفات: منسأل السيرفر إذا في نسخة أجدد (ما منصدّق ذاكرة المتصفح)
    fetch(req.mode === "navigate" ? req : new Request(req, { cache: "no-cache" })).then(function (res) {
      if (res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true });
    })
  );
});
