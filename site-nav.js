/* Dental Library shared clean top bar + bottom bar for inner pages.
   Top: brand + عربي/EN + dark/light only. Everything else: bottom bar + More. */
(function () {
  "use strict";
  if (document.querySelector(".topnav")) return; /* home page already has its bars */
  var L = {
    ar: { home: "الرئيسية", library: "المكتبة", summaries: "الملخصات", more: "المزيد",
          moreLabel: "المزيد · باقي الأقسام", challenge: "تحدي اليوم", questions: "بنك الأسئلة",
          kids: "الأطفال", screening: "فحص سوء الإطباق", book: "كتاب أكسفورد",
          install: "ثبّت الموقع", admin: "أدمن", brand: "مكتبة الأسنان" },
    en: { home: "Home", library: "Library", summaries: "Summaries", more: "More",
          moreLabel: "More · all sections", challenge: "Daily Challenge", questions: "Question Bank",
          kids: "Kids", screening: "Malocclusion Screening", book: "Oxford Handbook",
          install: "Install the site", admin: "Admin", brand: "Dental Library" }
  };
  var lang = "ar";
  try { if (localStorage.getItem("dl-lang") === "en") lang = "en"; } catch (e) {}

  var top = document.createElement("nav");
  top.className = "dl-topbar";
  top.setAttribute("aria-label", "Dental Library");
  top.innerHTML =
    '<div class="dl-wrap">' +
    '<a class="dl-brand" href="index.html">🦷 <span data-l="brand"></span> <span class="en">Dental Library</span></a>' +
    '<div class="dl-controls">' +
    '<div class="lang-toggle" role="group" aria-label="لغة الصفحة · Page language">' +
    '<button type="button" id="dlLangEn" aria-pressed="false">EN</button>' +
    '<button type="button" id="dlLangAr" aria-pressed="true">عربي</button></div>' +
    '<button type="button" class="theme-toggle" id="dlTheme" aria-pressed="false" aria-label="الوضع الداكن · Dark mode">' +
    '<svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z"/></svg>' +
    '<svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' +
    "</button></div></div>";
  document.body.insertBefore(top, document.body.firstChild);

  var bottom = document.createElement("nav");
  bottom.className = "dl-bottom";
  bottom.setAttribute("aria-label", "تنقل سريع · Quick navigation");
  bottom.innerHTML =
    '<a href="index.html#dashHome" data-l="home"></a>' +
    '<a href="index.html#library" data-l="library"></a>' +
    '<a href="index.html#clinical">Clinical</a>' +
    '<a href="index.html#instruments">Instruments</a>' +
    '<a href="index.html#tooth3d">3D Jaw</a>' +
    '<a href="index.html#summaries" data-l="summaries"></a>' +
    '<button type="button" id="dlMore" aria-expanded="false" aria-controls="dlMorePanel" data-l="more"></button>';
  document.body.appendChild(bottom);

  var panel = document.createElement("div");
  panel.className = "dash-more";
  panel.id = "dlMorePanel";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.innerHTML =
    '<span class="secondary-label" data-l="moreLabel"></span><div class="secondary-links">' +
    '<a href="challenge.html" data-l="challenge"></a>' +
    '<a href="index.html#questions" data-l="questions"></a>' +
    '<a href="index.html#endodontics">Endodontics · الإندو</a>' +
    '<a href="index.html#operative">Operative · الكونز</a>' +
    '<a href="index.html#periodontics">Periodontics · البريو</a>' +
    '<a href="index.html#pedodontics">Pedodontics · البيدو</a>' +
    '<a href="index.html#fixed">Fixed · الفيكسد</a>' +
    '<a href="index.html#orthodontics">Orthodontics · الأورثو</a>' +
    '<a href="index.html#kids" data-l="kids"></a>' +
    '<a href="index.html#morphology">Morphology</a>' +
    '<a href="index.html#anatomy">Anatomy</a>' +
    '<a href="index.html#histology">Histology</a>' +
    '<a href="screening.html" data-l="screening"></a>' +
    '<a href="book.html" data-l="book"></a>' +
    '<a href="index.html#install" data-l="install"></a>' +
    '<a href="admin.html" data-l="admin"></a>' +
    "</div>";
  document.body.appendChild(panel);

  var moreBtn = document.getElementById("dlMore");
  function setOpen(open) {
    panel.hidden = !open;
    moreBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  moreBtn.addEventListener("click", function () { setOpen(panel.hidden); });
  panel.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("a")) setOpen(false);
  });
  document.addEventListener("click", function (e) {
    if (panel.hidden) return;
    if (e.target.closest && (e.target.closest(".dl-bottom") || e.target.closest("#dlMorePanel"))) return;
    setOpen(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panel.hidden) { setOpen(false); moreBtn.focus(); }
  });

  var btnAr = document.getElementById("dlLangAr");
  var btnEn = document.getElementById("dlLangEn");
  function applyLang(next) {
    lang = next;
    document.documentElement.lang = next === "en" ? "en" : "ar";
    document.documentElement.dir = next === "en" ? "ltr" : "rtl";
    btnAr.setAttribute("aria-pressed", next === "en" ? "false" : "true");
    btnEn.setAttribute("aria-pressed", next === "en" ? "true" : "false");
    document.querySelectorAll("[data-l]").forEach(function (el) {
      var k = el.getAttribute("data-l");
      if (L[next][k]) el.textContent = L[next][k];
    });
  }
  btnAr.addEventListener("click", function () {
    applyLang("ar"); try { localStorage.setItem("dl-lang", "ar"); } catch (e) {}
  });
  btnEn.addEventListener("click", function () {
    applyLang("en"); try { localStorage.setItem("dl-lang", "en"); } catch (e) {}
  });
  applyLang(lang);

  var themeBtn = document.getElementById("dlTheme");
  function applyTheme(dark) {
    if (dark) document.documentElement.setAttribute("data-theme", "dark");
    else document.documentElement.removeAttribute("data-theme");
    themeBtn.setAttribute("aria-pressed", dark ? "true" : "false");
    themeBtn.setAttribute("aria-label", dark ? "الوضع الفاتح · Light mode" : "الوضع الداكن · Dark mode");
  }
  try { if (localStorage.getItem("dl-theme") === "dark") applyTheme(true); } catch (e) {}
  themeBtn.addEventListener("click", function () {
    var dark = document.documentElement.getAttribute("data-theme") !== "dark";
    applyTheme(dark);
    try { localStorage.setItem("dl-theme", dark ? "dark" : "light"); } catch (e) {}
  });
})();
