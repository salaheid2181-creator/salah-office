// ☁️ حفظ المكتب بالسحابة (Firebase: مشروع salah-group-office).
// كل بيانات المكتب (مفاتيح sg_ بالتلفون) بتنحفظ بـ users/{uid}/kv/{المفتاح}، وما حدا بيشوفها غير صاحب الحساب (firestore.rules).
// بيشتغل بلا نت متل قبل: بيحفظ عالتلفون، وأول ما يرجع النت والحساب فاتح بيبعت التغييرات.
// شغلات ما بتطلع من الجهاز: رمز القفل، مفتاح Claude، والشاشة المفتوحة.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, doc, getDocs, setDoc, onSnapshot }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const app = initializeApp({
  apiKey: "AIzaSyAxqhcZfW0DPN8pe7pAC7aiIUjNwckdy5Y",
  authDomain: "salah-group-office.firebaseapp.com",
  projectId: "salah-group-office",
  storageBucket: "salah-group-office.firebasestorage.app",
  messagingSenderId: "25511164312",
  appId: "1:25511164312:web:2af020fdfe475f96d953ed"
});
const auth = getAuth(app);
const db = getFirestore(app);

const DEVICE_ONLY = ["sg_admin_pin", "sg_admin_open", "sg_mgr_key", "sg_mode", "sg_floor"];
const META = "sg__meta";        // { key: آخر تعديل (ms) } + __uid
const BEFORE = "sg__before_sync"; // نسخة من بيانات الجهاز قبل أول مزامنة
const MAX = 900000;             // حد الوثيقة بـ Firestore مليون بايت
const synced = k => typeof k === "string" && k.indexOf("sg_") === 0 && k.indexOf("sg__") !== 0 && DEVICE_ONLY.indexOf(k) < 0;

const rawSet = Storage.prototype.setItem, rawRemove = Storage.prototype.removeItem;
function meta() { try { return JSON.parse(localStorage.getItem(META) || "{}"); } catch (e) { return {}; } }
function saveMeta(m) { try { rawSet.call(localStorage, META, JSON.stringify(m)); } catch (e) {} }
const device = (() => {
  let d = "";
  try { d = sessionStorage.getItem("sg__dev") || ""; } catch (e) {}
  if (!d) { d = Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem("sg__dev", d); } catch (e) {} }
  return d;
})();

let user = null, pending = new Set(), timer = null, unsub = null, state = "off";

// ---------- كل كتابة عالتلفون بتنسجّل وبتنبعت ----------
function touched(k) {
  if (!synced(k)) return;
  const m = meta(); m[k] = Date.now(); saveMeta(m);
  pending.add(k);
  clearTimeout(timer); timer = setTimeout(flush, 800);
}
Storage.prototype.setItem = function (k, v) { rawSet.call(this, k, v); if (this === localStorage) touched(k); };
Storage.prototype.removeItem = function (k) { rawRemove.call(this, k); if (this === localStorage) touched(k); };

function ref(k) { return doc(db, "users", user.uid, "kv", k); }
function push(k, t) {
  const v = localStorage.getItem(k);
  if (v && v.length > MAX) { console.warn("كبير كتير، ما انحفظ بالسحابة:", k); return Promise.resolve(); }
  return setDoc(ref(k), { v: v, t: t || meta()[k] || Date.now(), dev: device });
}
async function flush() {
  if (!user || !pending.size) return;
  const keys = [...pending]; pending.clear();
  setState("saving");
  try { await Promise.all(keys.map(k => push(k))); setState("ok"); }
  catch (e) { keys.forEach(k => pending.add(k)); setState("error"); console.warn(e); }
}
addEventListener("online", flush);

// ---------- أول ما يفتح الحساب ----------
function applyRemote(k, d) {
  if (d.v === null || d.v === undefined) rawRemove.call(localStorage, k); else rawSet.call(localStorage, k, d.v);
  const m = meta(); m[k] = d.t || 0; saveMeta(m);
}
async function syncNow() {
  setState("saving");
  const snap = await getDocs(collection(db, "users", user.uid, "kv"));
  const remote = {}; snap.forEach(s => { remote[s.id] = s.data(); });
  const m = meta(), firstHere = m.__uid !== user.uid, cloudEmpty = !snap.size;
  const local = Object.keys(localStorage).filter(synced);
  let changed = false;
  const ups = [];
  if (firstHere && !cloudEmpty) {
    // جهاز جديد: منحفظ نسخة من يلي عليه، وبعدين السحابة بتربح، ويلي مش بالسحابة منبعتو
    const copy = {}; local.forEach(k => { copy[k] = localStorage.getItem(k); });
    try { rawSet.call(localStorage, BEFORE, JSON.stringify({ at: new Date().toISOString(), data: copy })); } catch (e) {}
    Object.keys(remote).forEach(k => { if (synced(k) && localStorage.getItem(k) !== remote[k].v) { applyRemote(k, remote[k]); changed = true; } });
    local.filter(k => !remote[k]).forEach(k => ups.push(push(k, Date.now())));
  } else {
    // نفس الجهاز (أو السحابة فاضية): الأجدد بيربح
    Object.keys(remote).forEach(k => {
      if (!synced(k)) return;
      const lt = m[k] || 0, r = remote[k];
      if ((r.t || 0) > lt) { if (localStorage.getItem(k) !== r.v) { applyRemote(k, r); changed = true; } }
      else if (lt > (r.t || 0) && localStorage.getItem(k) !== r.v) ups.push(push(k));
    });
    local.filter(k => !remote[k]).forEach(k => ups.push(push(k, cloudEmpty ? Date.now() : (m[k] || Date.now()))));
  }
  await Promise.all(ups);
  const m2 = meta(); m2.__uid = user.uid; saveMeta(m2);
  await flush();
  setState("ok");
  return changed;
}

// تغييرات من جهاز تاني وهالمكتب مفتوح
function listen() {
  if (unsub) unsub();
  let first = true;
  unsub = onSnapshot(collection(db, "users", user.uid, "kv"), snap => {
    if (first) { first = false; return; }
    let changed = false;
    snap.docChanges().forEach(c => {
      const k = c.doc.id, d = c.doc.data();
      if (!synced(k) || d.dev === device || (d.t || 0) <= (meta()[k] || 0)) return;
      applyRemote(k, d); changed = true;
    });
    if (changed) refreshSoon();
  }, e => { console.warn(e); setState("error"); });
}
// عم يكتب شي؟ (منتجاهل خانات النتيجة يلي بيعبّيها المكتب لحالو، والخيارات)
const TYPING = /^(text|tel|number|email|url|search|password|date|time)$/;
function busy() {
  const a = document.activeElement;
  if (a && (a.tagName === "TEXTAREA" || a.tagName === "INPUT" && TYPING.test(a.type))) return true;
  const outputs = new Set([...document.querySelectorAll("[data-copy-from],[data-wa-from]")].map(b => b.getAttribute("data-copy-from") || b.getAttribute("data-wa-from")));
  return [...document.querySelectorAll(".desk-panel:not([hidden]) input, .desk-panel:not([hidden]) textarea")].some(x =>
    x.offsetParent && !x.readOnly && !outputs.has(x.id) && (x.tagName === "TEXTAREA" || TYPING.test(x.type)) && x.value !== x.defaultValue);
}
function refreshSoon() {
  if (!busy()) { location.reload(); return; }
  if (document.getElementById("cloud-new")) return;
  const b = document.createElement("button");
  b.type = "button"; b.id = "cloud-new"; b.className = "cloud-new";
  b.textContent = "☁️ في تحديث من جهاز تاني، اكبس لتشوفو";
  b.addEventListener("click", () => location.reload());
  document.body.appendChild(b);
}

// ---------- الزر فوق ----------
const btn = document.getElementById("cloud-btn"), lbl = document.getElementById("cloud-state");
const LABEL = { off: "مش محفوظ بالسحابة", saving: "عم يحفظ…", ok: "محفوظ ✓", error: "ما انحفظ، رح يرجع يجرّب" };
function setState(s) {
  state = s;
  if (!btn) return;
  btn.dataset.state = s;
  lbl.textContent = LABEL[s];
}
setState("off");

onAuthStateChanged(auth, async u => {
  user = u;
  if (!u) { if (unsub) unsub(); unsub = null; setState("off"); return; }
  try {
    const changed = await syncNow();
    let reloaded = false;
    try { reloaded = sessionStorage.getItem("sg__reloaded") === "1"; } catch (e) {}
    if (changed && !reloaded) { try { sessionStorage.setItem("sg__reloaded", "1"); } catch (e) {} location.reload(); return; }
    try { sessionStorage.removeItem("sg__reloaded"); } catch (e) {}
    listen();
  } catch (e) { console.warn(e); setState("error"); }
});

// ---------- نافذة الحساب ----------
const ERR = {
  "auth/invalid-email": "الإيميل مش مزبوط.",
  "auth/invalid-credential": "الإيميل أو كلمة السر غلط.",
  "auth/invalid-login-credentials": "الإيميل أو كلمة السر غلط.",
  "auth/wrong-password": "كلمة السر غلط.",
  "auth/user-not-found": "ما في حساب بهالإيميل. اكبس \"أول مرة؟ اعمل حساب\".",
  "auth/email-already-in-use": "في حساب بهالإيميل، فوت عليه.",
  "auth/weak-password": "كلمة السر لازم تكون 8 أحرف عالقليلة.",
  "auth/too-many-requests": "جرّبت كتير، استنّى شوي.",
  "auth/network-request-failed": "ما في نت."
};
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function close() { const b = document.getElementById("cloud-box"); if (b) b.remove(); }

function download() {
  const data = {};
  Object.keys(localStorage).filter(k => k.indexOf("sg_") === 0 && k.indexOf("sg__") !== 0 && k !== "sg_mgr_key" && k !== "sg_admin_pin").forEach(k => { data[k] = localStorage.getItem(k); });
  const blob = new Blob([JSON.stringify({ app: "salah-office", at: new Date().toISOString(), data }, null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  const d = new Date();
  a.href = URL.createObjectURL(blob);
  a.download = "salah-office-backup-" + d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2) + ".json";
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  window.SG && SG.toast("نزلت النسخة ✓");
}
function restore(file) {
  const r = new FileReader();
  r.onload = () => {
    let j;
    try { j = JSON.parse(r.result); } catch (e) { alert("الملف مش نسخة من المكتب."); return; }
    if (!j || j.app !== "salah-office" || !j.data) { alert("الملف مش نسخة من المكتب."); return; }
    if (!confirm("رح ترجع البيانات متل ما كانت بـ " + String(j.at).slice(0, 10) + "، ويلي هلّق بيتبدّل. أكيد؟")) return;
    Object.keys(j.data).forEach(k => { if (k.indexOf("sg_") === 0 && k.indexOf("sg__") !== 0) localStorage.setItem(k, j.data[k]); });
    flush().then(() => location.reload());
  };
  r.readAsText(file);
}

function openBox() {
  close();
  const box = el("div", "lock cloud-box"); box.id = "cloud-box";
  box.addEventListener("click", e => { if (e.target === box) close(); });
  const card = el("div", "card lock-card");
  const x = el("button", "cloud-x", "×"); x.type = "button"; x.setAttribute("aria-label", "سكّر"); x.addEventListener("click", close);
  card.appendChild(x);
  card.appendChild(el("h1", null, "☁️ السحابة"));
  if (user) {
    card.appendChild(el("p", "muted", "فاتح بحساب:"));
    card.appendChild(el("p", "cloud-mail", user.email));
    card.appendChild(el("p", "muted", "كل شي بتعملو بالمكتب بينحفظ بالسحابة، وبيبيّن عأي تلفون أو كمبيوتر بتفوت منو بنفس الحساب. مفتاح Claude ورمز القفل بيضلّوا عهالجهاز بس."));
    const st = el("p", "cloud-st", LABEL[state]); card.appendChild(st);
    const out = el("button", "btn btn-outline", "اطلع من الحساب"); out.type = "button";
    out.addEventListener("click", async () => { if (!confirm("بدك تطلع؟ البيانات بتضل عهالجهاز وبالسحابة.")) return; await flush(); await signOut(auth); close(); });
    card.appendChild(out);
  } else {
    card.appendChild(el("p", "muted", "فوت بحسابك حتى ينحفظ المكتب بالسحابة، وتفتحو من أي جهاز. إذا أول مرة، اعمل حساب بإيميلك وكلمة سر من عندك."));
    const f = document.createElement("form"); f.noValidate = true;
    f.innerHTML = '<label class="f" for="cl-mail">الإيميل</label><input type="email" class="office-input" id="cl-mail" autocomplete="username" dir="ltr">' +
      '<label class="f" for="cl-pass">كلمة السر</label><input type="password" class="office-input" id="cl-pass" autocomplete="current-password" dir="ltr">' +
      '<p class="err" id="cl-err" hidden></p>' +
      '<button type="submit" class="btn btn-primary btn-xl" id="cl-go">فوت</button>' +
      '<button type="button" class="text-link" id="cl-mode">أول مرة؟ اعمل حساب</button>' +
      '<button type="button" class="text-link" id="cl-forgot">نسيت كلمة السر</button>';
    card.appendChild(f);
    let create = false;
    const err = msg => { const e = f.querySelector("#cl-err"); e.textContent = msg || ""; e.hidden = !msg; };
    f.querySelector("#cl-mode").addEventListener("click", () => {
      create = !create;
      f.querySelector("#cl-go").textContent = create ? "اعمل الحساب" : "فوت";
      f.querySelector("#cl-mode").textContent = create ? "عندي حساب، بدي فوت" : "أول مرة؟ اعمل حساب";
      f.querySelector("#cl-pass").autocomplete = create ? "new-password" : "current-password";
      err("");
    });
    f.querySelector("#cl-forgot").addEventListener("click", async () => {
      const mail = f.querySelector("#cl-mail").value.trim();
      if (!mail) { err("اكتب إيميلك فوق أول."); return; }
      try { await sendPasswordResetEmail(auth, mail); err(""); window.SG && SG.toast("بعتنالك إيميل لتغيّر كلمة السر"); }
      catch (e) { err(ERR[e.code] || "ما زبط، جرّب كمان مرة."); }
    });
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const mail = f.querySelector("#cl-mail").value.trim(), pass = f.querySelector("#cl-pass").value;
      if (!mail || !pass) { err("اكتب الإيميل وكلمة السر."); return; }
      if (create && pass.length < 8) { err(ERR["auth/weak-password"]); return; }
      const go = f.querySelector("#cl-go"); go.disabled = true; err("");
      try {
        if (create) await createUserWithEmailAndPassword(auth, mail, pass); else await signInWithEmailAndPassword(auth, mail, pass);
        close(); window.SG && SG.toast("فتت ✓ عم نحفظ بالسحابة");
      } catch (x) { err(ERR[x.code] || "ما زبط (" + (x.code || "") + ")"); }
      go.disabled = false;
    });
  }
  // نسخة احتياطية: بتشتغل مع أو بلا حساب
  card.appendChild(el("h2", null, "نسخة احتياطية"));
  card.appendChild(el("p", "muted", "ملف فيه كل بيانات المكتب، احفظو بالواتساب أو Drive."));
  const dl = el("button", "btn btn-outline", "⬇️ نزّل نسخة"); dl.type = "button"; dl.addEventListener("click", download); card.appendChild(dl);
  const up = el("label", "btn btn-outline", "⬆️ رجّع من نسخة");
  const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json"; inp.hidden = true;
  inp.addEventListener("change", () => { if (inp.files[0]) restore(inp.files[0]); });
  up.appendChild(inp); card.appendChild(up);
  let before = null;
  try { before = JSON.parse(localStorage.getItem(BEFORE) || "null"); } catch (e) {}
  if (before) {
    const rb = el("button", "text-link", "رجّع يلي كان عهالجهاز قبل أول مزامنة (⁦" + String(before.at).slice(0, 10) + "⁩)"); rb.type = "button";
    rb.addEventListener("click", () => {
      if (!confirm("رح ترجع بيانات هالجهاز متل ما كانت قبل ما يوصل بالسحابة، وبتنحفظ بالسحابة كمان. أكيد؟")) return;
      Object.keys(before.data).forEach(k => localStorage.setItem(k, before.data[k]));
      flush().then(() => location.reload());
    });
    card.appendChild(rb);
  }
  box.appendChild(card);
  document.body.appendChild(box);
  const m = box.querySelector("#cl-mail"); if (m) m.focus();
}
if (btn) btn.addEventListener("click", openBox);
addEventListener("keydown", e => { if (e.key === "Escape") close(); });

window.SGCloud = { open: openBox, flush, get user() { return user && user.email; }, get state() { return state; } };
