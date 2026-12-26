/* Dental Library — first-visit welcome + personal greeting.
   Name/level live only on the visitor's device: localStorage plus a
   one-year first-party cookie backup, kept in sync. Nothing is sent
   to any server; the cookie is only read back by this page. */
(function () {
  "use strict";
  var KEY = "dl-visitor-v1";
  var LEVELS = [
    { v: "1", ar: "السنة الأولى", en: "First year" },
    { v: "2", ar: "السنة الثانية", en: "Second year" },
    { v: "3", ar: "السنة الثالثة", en: "Third year" },
    { v: "4", ar: "السنة الرابعة", en: "Fourth year" },
    { v: "5", ar: "السنة الخامسة", en: "Fifth year" },
    { v: "grad", ar: "خريج", en: "Graduate" }
  ];
  var T = {
    ar: {
      title: "أهلاً بيك في مكتبة الأسنان",
      sub: "عرّفنا بنفسك عشان نرحّب بيك باسمك، أو تخطّى عادي.",
      name: "اسمك", namePh: "مثال: أحمد",
      level: "المستوى الدراسي", pick: "اختار مستواك (اختياري)",
      start: "ابدأ", skip: "تخطي", edit: "تعديل الاسم",
      doctor: "يا دكتور", dr: "د."
    },
    en: {
      title: "Welcome to Dental Library",
      sub: "Tell us who you are so we can greet you by name, or just skip.",
      name: "Your name", namePh: "e.g. Ahmed",
      level: "Study level", pick: "Choose your level (optional)",
      start: "Start", skip: "Skip", edit: "Edit name",
      doctor: "Doctor", dr: "Dr."
    }
  };

  function lang() { return document.documentElement.lang === "en" ? "en" : "ar"; }
  function valid(v) {
    return v && typeof v === "object" && (v.name || v.skipped);
  }
  function readLocal() {
    try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; }
  }
  function readCookie() {
    try {
      var m = document.cookie.match(new RegExp("(?:^|; )" + KEY + "=([^;]*)"));
      return m ? JSON.parse(decodeURIComponent(m[1])) : null;
    } catch (e) { return null; }
  }
  function writeLocal(v) {
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {}
  }
  function writeCookie(v) {
    try {
      var secure = location.protocol === "https:" ? "; Secure" : "";
      document.cookie = KEY + "=" + encodeURIComponent(JSON.stringify(v)) +
        "; Max-Age=31536000; Path=/; SameSite=Lax" + secure;
    } catch (e) {}
  }
  function load() {
    var a = readLocal(), b = readCookie();
    if (!valid(a)) a = null;
    if (!valid(b)) b = null;
    if (!a && !b) return null;
    /* newest copy wins; then heal whichever store is missing/stale */
    var v = !b || (a && (a.ts || 0) >= (b.ts || 0)) ? a : b;
    if (!a || JSON.stringify(a) !== JSON.stringify(v)) writeLocal(v);
    writeCookie(v); /* renew the one-year cookie on every visit */
    return v;
  }
  function save(v) {
    v.ts = Date.now();
    writeLocal(v);
    writeCookie(v);
  }
  function timeGreeting(l) {
    var h = new Date().getHours();
    if (l === "en") return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
    if (h >= 5 && h < 12) return "صباح الخير";
    if (h >= 12 && h < 17) return "نهارك سعيد";
    return "مساء الخير";
  }
  function levelLabel(v, l) {
    for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].v === v) return LEVELS[i][l];
    return "";
  }

  function renderGreeting() {
    var el = document.getElementById("dashGreeting");
    if (!el) return;
    var l = lang(), t = T[l], v = load();
    var text;
    if (v && v.name) {
      text = timeGreeting(l) + (l === "ar" ? "، " : ", ") + t.dr + " " + v.name;
      var lv = v.level ? levelLabel(v.level, l) : "";
      if (lv) text += " · " + lv;
    } else {
      text = timeGreeting(l) + (l === "ar" ? " " : ", ") + t.doctor;
    }
    el.textContent = text;
    var btn = document.getElementById("dashEditName");
    if (btn) btn.textContent = "✎ " + t.edit;
  }

  function closeModal() {
    var m = document.getElementById("dlWelcome");
    if (m) m.remove();
    document.documentElement.style.overflow = "";
  }

  function openModal() {
    closeModal();
    var l = lang(), t = T[l], v = load() || {};
    var wrap = document.createElement("div");
    wrap.id = "dlWelcome";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", t.title);
    var opts = '<option value="">' + t.pick + "</option>" + LEVELS.map(function (lv) {
      return '<option value="' + lv.v + '"' + (v.level === lv.v ? " selected" : "") + ">" + lv[l] + "</option>";
    }).join("");
    wrap.innerHTML =
      '<div class="dlw-card glass">' +
      '<div class="dlw-tooth" aria-hidden="true">🦷</div>' +
      "<h2>" + t.title + "</h2><p>" + t.sub + "</p>" +
      '<label>' + t.name + '<input id="dlwName" type="text" maxlength="40" autocomplete="name" placeholder="' + t.namePh + '"></label>' +
      '<label>' + t.level + '<select id="dlwLevel">' + opts + "</select></label>" +
      '<div class="dlw-actions"><button type="button" class="dlw-start" id="dlwStart">' + t.start + "</button>" +
      '<button type="button" class="dlw-skip" id="dlwSkip">' + t.skip + "</button></div></div>";
    document.body.appendChild(wrap);
    document.documentElement.style.overflow = "hidden";
    var input = document.getElementById("dlwName");
    if (v.name) input.value = v.name;
    setTimeout(function () { input.focus(); }, 60);

    function start() {
      var name = input.value.trim().replace(/\s+/g, " ").slice(0, 40);
      var level = document.getElementById("dlwLevel").value;
      if (name) save({ name: name, level: level });
      else save({ skipped: true, level: level });
      closeModal(); renderGreeting();
    }
    document.getElementById("dlwStart").addEventListener("click", start);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") start(); });
    document.getElementById("dlwSkip").addEventListener("click", function () {
      save({ skipped: true }); closeModal(); renderGreeting();
    });
  }

  function init() {
    renderGreeting();
    var btn = document.getElementById("dashEditName");
    if (btn) btn.addEventListener("click", openModal);
    if (!load()) openModal();
    /* follow the site language toggle */
    new MutationObserver(renderGreeting).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
