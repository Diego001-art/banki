/*
 * Поведение страниц: выбор города, вкладки предложений, банки, калькулятор,
 * карусель карт, мобильное меню, анимации. Запускается после гидратации React.
 */
(function () {
  "use strict";
  var started = false;
  var REGION_LINKS = 30; // сколько городов региона перечислять в блоках статистики (как REGION_LINKS в src/lib/stats-fmt.ts)
  /* Каталог — статический файл site-data/catalog.json (адрес с версией в <html data-catalog>), одинаковый для всех страниц.
     Запрос уходит сразу при загрузке скрипта, не дожидаясь гидратации; при ошибке страница работает без каталога (серверный HTML остаётся). */
  function getJson(url) {
    return fetch(url).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  var CATP = (function () {
    var url = document.documentElement.getAttribute("data-catalog");
    return url ? getJson(url) : Promise.resolve(null);
  })();
  function init() {
    if (started) return;
    started = true;
    CATP.then(main);
  }
  function main(CATDATA) {
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    var R = window.OffersRender;
    var BASE = document.documentElement.getAttribute("data-base") || "";
    var page = $("#page") || document.body;
    var CAT = CATDATA;
    // фото города по умолчанию в файл не пишется (см. catalogJson в src/lib/content.ts)
    if (CAT) CAT.cities.forEach(function (c) { if (!c.banner) c.banner = "img/cities/" + c.id + ".webp"; if (!c.thumb) c.thumb = "img/cities/sm/" + c.id + ".webp"; });
    var TODAY = new Date().toISOString().slice(0, 10);
    var smooth = reduce ? "auto" : "smooth";

    var CITIES = CAT ? CAT.cities.map(function (c) { return { id: c.id, slug: c.slug, name: c.name, loc: c.nameIn, banner: BASE + "/" + c.banner, center: c.center, re: new RegExp(c.geo, "i") }; }) : [];
    var isCity = function (id) { return CITIES.some(function (c) { return c.id === id; }); };
    var PAGE_CITY = page.getAttribute("data-city");
    var CITY = PAGE_CITY || "moscow";
    // Адрес услуги для города: /<вид>/ у Москвы, /<вид>/<город>/ у остальных
    var cityById = function (id) { return CITIES.filter(function (c) { return c.id === id; })[0] || null; };
    function typeUrl(typeSlug, cityId) {
      var c = cityId && cityId !== "moscow" ? cityById(cityId) : null;
      return BASE + "/" + typeSlug + "/" + (c ? c.slug + "/" : "");
    }
    // страница услуги: /<вид>/ (базовая, Москва) или /<вид>/<город>/ (городская)
    var PAGE_TYPE = null, URL_CITY = null;
    (function () {
      if (!CAT) return;
      var p = location.pathname;
      if (BASE && p.indexOf(BASE) === 0) p = p.slice(BASE.length);
      var seg = p.split("/").filter(Boolean);
      if (!seg.length || seg.length > 2) return;
      var ty = CAT.types.filter(function (t) { return t.slug === seg[0]; })[0];
      if (!ty) return;
      if (seg[1]) { URL_CITY = CITIES.filter(function (c) { return c.slug === seg[1]; })[0] || null; if (!URL_CITY) return; }
      PAGE_TYPE = ty;
    })();
    // ссылки на услуги (data-type-link="<slug вида>") ведут в выбранный город
    function applyTypeLinks(cityId) {
      $$("a[data-type-link]").forEach(function (a) { a.setAttribute("href", typeUrl(a.getAttribute("data-type-link"), cityId)); });
    }

    /* ── Предложения ── */
    var offers = $("#offers");
    var TYPE = offers ? offers.getAttribute("data-type") || "cash" : "cash";
    var FIXED_BANK = offers ? offers.getAttribute("data-bank") : null;
    var BANK = FIXED_BANK || null;
    var shown = CAT ? CAT.pageSize : 10;
    var SORT_REV = false; // false — сначала популярные (порядок каталога), true — наоборот
    function syncSort() {
      var b = $("#sortBtn");
      if (!b) return;
      var txt = "Сортировка по популярности: " + (SORT_REV ? "сначала менее популярные" : "сначала популярные");
      b.setAttribute("aria-label", txt); b.setAttribute("title", txt);
      b.setAttribute("aria-pressed", SORT_REV ? "true" : "false");
      b.setAttribute("data-dir", SORT_REV ? "up" : "down");
    }

    function renderOffers() {
      if (!offers || !CAT) return;
      var tabsEl = $("#offTabs");
      if (tabsEl) tabsEl.innerHTML = R.tabs(CAT, CITY, TYPE, BANK, TODAY);
      var l = R.list(CAT, CITY, TYPE, BANK, shown, TODAY, SORT_REV);
      syncSort();
      $("#bankList").innerHTML = l.html;
      $("#offCount").textContent = l.count;
      $("#moreWrap").hidden = l.rest <= 0;
      var sl = $(".offers-bar .sort-label"); if (sl) sl.hidden = !!l.empty;
      $("#moreBtn").textContent = l.more;
      var bf = $("#bankFilter");
      if (BANK && !FIXED_BANK) {
        var b = CAT.lenders.filter(function (x) { return x.id === BANK; })[0];
        $("#bankFilterName").textContent = b ? b.name : "";
        bf.hidden = false;
      } else bf.hidden = true;
    }
    /* ── Реферальные ссылки с хостинга: /data/referrals.json пишет PHP-админка. На GitHub Pages файла нет — остаются ссылки из сборки ── */
    function applyReferrals(ref) {
      if (!ref || !Array.isArray(ref.links)) return;
      if (CAT) {
        CAT.offers.forEach(function (o) {
          var m = ref.links.filter(function (l) { return l && l.lenderId === o.lenderId && l.type === o.type && typeof l.url === "string"; })[0];
          o.affiliateUrl = m ? m.url : null;
        });
        renderOffers(); renderBanks();
      }
      var disc = typeof ref.disclosure === "string" ? ref.disclosure.trim() : "";
      var fb = $(".foot-bottom");
      if (!fb) return;
      var note = $(".ad-note", fb);
      if (!disc) { if (note) note.remove(); return; }
      if (!note) { note = document.createElement("p"); note.className = "ad-note"; fb.insertBefore(note, fb.firstChild); }
      note.textContent = disc;
    }
    fetch(BASE + "/data/referrals.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(applyReferrals)
      .catch(function () {});
    function renderBanks() {
      var g = $("#bankGrid");
      if (g && CAT) g.innerHTML = R.banks(CAT, CITY, BANK, TODAY);
    }
    function setType(id, scroll) {
      if (!CAT || !CAT.types.some(function (t) { return t.id === id; })) return false;
      TYPE = id; shown = CAT.pageSize; renderOffers();
      if (scroll) offers.scrollIntoView({ behavior: smooth });
      return true;
    }
    // страница отдельного продукта (/<вид>/): вкладки ведут на страницы других продуктов
    var PRODUCT_PAGE = !!(CAT && offers && PAGE_TYPE);
    if (offers) {
      var tabsBox = $("#offTabs");
      if (tabsBox) tabsBox.addEventListener("click", function (e) {
        var b = e.target.closest("[data-type]");
        if (!b) return;
        var id = b.getAttribute("data-type");
        if (PRODUCT_PAGE && id !== TYPE) {
          var t = CAT.types.filter(function (x) { return x.id === id; })[0];
          if (t) { location.href = typeUrl(t.slug, CITY); return; }
        }
        setType(id);
      });
      var sortBtn = $("#sortBtn");
      if (sortBtn) sortBtn.addEventListener("click", function () {
        SORT_REV = !SORT_REV;
        renderOffers();
      });
      $("#moreBtn").addEventListener("click", function () {
        var from = shown; shown += CAT.pageSize; renderOffers();
        var fresh = $$("#bankList > .oc").slice(from, shown);
        var go = fresh[0] && fresh[0].querySelector(".oc-go, .oc-cc-go");
        if (go) go.focus({ preventScroll: true });
        if (window.gsap && !reduce) gsap.from(fresh, { y: 20, opacity: 0, duration: 0.5, stagger: 0.04, ease: "power3.out", clearProps: "transform,opacity" });
      });
      // кредитные карты: «Ещё N предложений» раскрывает другие карты того же банка
      $("#bankList").addEventListener("click", function (e) {
        var b = e.target.closest(".oc-cc-more");
        if (!b) return;
        var box = b.closest(".oc-cc").querySelector(".oc-cc-extra");
        if (!box) return;
        var open = box.hidden;
        box.hidden = !open;
        b.setAttribute("aria-expanded", open ? "true" : "false");
        b.classList.toggle("on", open);
      });
      $("#bankFilterX").addEventListener("click", function () { BANK = null; shown = CAT.pageSize; renderOffers(); renderBanks(); });
      // плитки, меню и подвал — обычные ссылки: каждый продукт открывается своей страницей
    }
    var grid = $("#bankGrid");
    if (grid) grid.addEventListener("click", function (e) {
      var b = e.target.closest("[data-bank]");
      if (!b || !CAT) return;
      BANK = b.getAttribute("data-bank");
      if (!R.offersOf(CAT, CITY, TYPE, BANK, TODAY).length) {
        var t = CAT.types.filter(function (t) { return R.offersOf(CAT, CITY, t.id, BANK, TODAY).length; })[0];
        if (t) TYPE = t.id;
      }
      shown = CAT.pageSize; renderOffers(); renderBanks();
      if (offers) offers.scrollIntoView({ behavior: smooth });
    });
    // якоря на разделы этой же страницы: «Банки», «Калькулятор», «Города»
    $$("a[data-anchor]").forEach(function (a) {
      var target = document.getElementById(a.getAttribute("data-anchor"));
      if (!target) return;
      a.addEventListener("click", function (e) { e.preventDefault(); target.scrollIntoView({ behavior: smooth }); });
    });

    /* ── Статистика по региону: общий модуль для блоков «кредитные карты» (CardStats.tsx, data/stats/credit-cards.json)
       и «ипотека» (MortgageStats.tsx, data/stats/mortgage.json). Блок описывается конфигом: разметка находит элементы
       по атрибуту data-<attr>="…", числа приходят из <script type="application/json">. Формат чисел совпадает с TSX. ── */
    var NB = "\u00a0";
    function stDec(n, d) { return n.toFixed(d == null ? 1 : d).replace(".", ","); }
    function stInt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NB); }
    function stFix(n, d) { var p = n.toFixed(d).split("."); return stInt(+p[0]) + (p[1] ? "," + p[1] : ""); }
    function stMoney(mln) { return mln >= 1e6 ? stFix(mln / 1e6, 2) + NB + "трлн" + NB + "₽" : stFix(mln / 1000, 1) + NB + "млрд" + NB + "₽"; }
    function stSign(y, d) { return (y >= 0 ? "+" : "−") + stDec(Math.abs(y), d) + "%"; }
    function stW(v, max) { return Math.max(0, Math.min(100, v / max * 100)); }
    function stPct1(p) { return (p > 0 && p < 0.1 ? "менее 0,1" : stDec(p)) + "%"; }
    var STATS = [];
    function statsBlock(o) {
      var box = $(o.box), src = box && box.getAttribute("data-src");
      if (!box || !src || !CAT) return;
      getJson(src).then(function (D) { if (D) statsStart(o, box, D); });
    }
    function statsStart(o, box, D) {
      // города региона и «город → регион» берём из каталога, а не из файла статистики: список городов растёт отдельно от неё
      var slug = box.getAttribute("data-slug"), byReg = {};
      D.c = {};
      CAT.cities.forEach(function (c) { D.c[c.id] = c.regionId; (byReg[c.regionId] = byReg[c.regionId] || []).push(c); });
      Object.keys(D.r).forEach(function (k) { D.r[k].l = (byReg[k] || []).slice(0, REGION_LINKS).map(function (c) { return [c.name, typeUrl(slug, c.id)]; }); });
      var st = { region: box.getAttribute("data-region"), seen: false, raf: 0 };
      function q(k) { return $("[" + o.attr + '="' + k + '"]', box); }
      function show(f, c) {
        // f — доля прогресса 0..1 для чисел и шкал; c = o.calc(регион)
        q("big").textContent = o.fmtBig(c.big * f);
        o.scales.forEach(function (k, i) {
          var sc = q(k);
          $("[" + o.attr + '="v"]', sc).textContent = o.fmtVal[i](c.vals[i] * f);
          $(".ccs-fill", sc).style.width = (c.widths[i] * f) + "%";
        });
      }
      function play(animate) {
        var c = o.calc(D.r[st.region], D);
        if (st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; }
        var fills = $$(".ccs-fill", box);
        fills.forEach(function (f) { f.style.transition = "none"; });
        if (reduce || !animate || !window.requestAnimationFrame) { show(1, c); return; }
        show(0, c);
        var dur = 1000, t0 = null;
        function step(t) {
          if (t0 === null) t0 = t;
          var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
          show(p >= 1 ? 1 : e, c);
          st.raf = p < 1 ? requestAnimationFrame(step) : 0;
        }
        st.raf = requestAnimationFrame(step);
      }
      function fillCities(r) {
        var ce = q("cities"); ce.textContent = "";
        if (r.l.length) {
          ce.appendChild(document.createTextNode("Регион включает города на сайте: "));
          r.l.forEach(function (x, i) {
            if (i) ce.appendChild(document.createTextNode(", "));
            var a = document.createElement("a"); a.href = x[1]; a.textContent = x[0]; ce.appendChild(a);
          });
        }
        ce.hidden = !r.l.length;
      }
      function fillYoy(y, suffix, extreme) {
        var ye = q("yoy");
        if (extreme) ye.setAttribute("data-extreme", "1"); else ye.removeAttribute("data-extreme");
        ye.className = "ccs-yoy" + (y === null ? " is-hide" : y >= 0 ? " is-up" : " is-down");
        ye.textContent = "";
        if (y !== null) {
          var ar = document.createElement("span"); ar.className = "ccs-arrow"; ar.setAttribute("aria-hidden", "true"); ar.textContent = y >= 0 ? "▲" : "▼";
          var tx = document.createElement("span"); tx.setAttribute(o.attr, "yoyt"); tx.textContent = (y >= 0 ? "+" : "−") + stDec(Math.abs(y)) + "%" + suffix;
          ye.appendChild(ar); ye.appendChild(document.createTextNode(" ")); ye.appendChild(tx);
        }
      }
      st.api = { q: q, fillCities: fillCities, fillYoy: fillYoy };
      st.set = function (rid) {
        var r = D.r[rid];
        if (!r || rid === st.region) return;
        st.region = rid;
        box.setAttribute("data-region", rid);
        q("region").textContent = r.n;
        o.fill(r, D, st.api);
        play(st.seen);
      };
      st.cityRegion = function (cid) { return D.c[cid]; };
      if (!reduce && "IntersectionObserver" in window) {
        $$(".ccs-fill", box).forEach(function (f) { f.style.transition = "none"; });
        show(0, o.calc(D.r[st.region], D));
        var io = new IntersectionObserver(function (es) {
          if (!es.some(function (e) { return e.isIntersecting; })) return;
          io.disconnect(); st.seen = true; play(true);
        }, { threshold: 0.25 });
        io.observe(box);
      } else st.seen = true;
      STATS.push(st);
      var rid = st.cityRegion(CITY); // город мог смениться, пока файл загружался
      if (rid) st.set(rid);
    }
    function ccPct(p) { return (p > 0 && p < 0.1 ? "менее 0,1" : stDec(p)) + "%"; }
    statsBlock({
      box: "#ccStatsBlock", attr: "data-cc", scales: ["sc1", "sc2"],
      calc: function (r) {
        var p = [r.c / r.t * 100, r.c > 0 ? r.a / r.c * 100 : 0];
        return { big: r.c, vals: p, widths: p };
      },
      fmtBig: function (k) { return k >= 1000 ? stDec(k / 1000) + NB + "млн" : Math.round(k) + NB + "тыс."; },
      fmtVal: [ccPct, ccPct],
      fill: function (r, D, api) {
        api.fillYoy(r.p > 0 ? (r.c / r.p - 1) * 100 : null, NB + "за" + NB + "год");
        api.q("inru").textContent = ccPct(r.c / r.rc * 100);
        api.fillCities(r);
        // отметки «в среднем по России» не зависят от региона; подписи и положение заданы при сборке
      }
    });
    function mtPct1(p) { return (p > 0 && p < 0.1 ? "менее 0,1" : stDec(p)) + "%"; }
    statsBlock({
      box: "#mtStatsBlock", attr: "data-mt", scales: ["sc1", "sc2", "sc3"],
      calc: function (r, D) {
        var yrs = r.term / 12, od = r.debt > 0 ? r.od / r.debt * 100 : 0, m = D.max;
        return { big: r.yc, vals: [r.rate, yrs, od],
          widths: [Math.min(100, r.rate / m[0] * 100), Math.min(100, yrs / m[1] * 100), Math.min(100, od / m[2] * 100)] };
      },
      fmtBig: stInt,
      fmtVal: [function (v) { return stDec(v, 2) + "%"; }, function (v) { return stDec(v) + NB + "года"; }, function (v) { return stDec(v, 2) + "%"; }],
      fill: function (r, D, api) {
        api.fillYoy(r.pc > 0 ? (r.yc / r.pc - 1) * 100 : null, NB + D.yoyTail);
        api.q("sum").textContent = stFix(r.yv / 1000, 1);
        api.q("mcred").textContent = r.mc > 0 ? stDec(r.mv / r.mc, 2) : "—";
        api.q("debt").textContent = stFix(r.debt / 1000, 1);
        api.q("inru").textContent = mtPct1(r.yc / D.ru.yc * 100);
        api.fillCities(r);
      }
    });

    /* ── Кредиты населению (LoansStats.tsx, loans.json + mortgage.json), вклады (DepositsStats.tsx, deposits.json),
       дебетовые карты (DebitStats.tsx, debit-cards.json) ── */
    function stYoy(a, b) { return b > 0 ? (a / b - 1) * 100 : null; }
    statsBlock({
      box: "#lnStatsBlock", attr: "data-ln", scales: ["sc1", "sc2"],
      calc: function (r, D) {
        var od = r.d > 0 ? r.od / r.d * 100 : 0, ms = r.mm !== null && r.mv > 0 ? r.mm / r.mv * 100 : 0;
        return { big: r.mv, vals: [od, ms], widths: [stW(od, D.max[0]), stW(ms, D.max[1])] };
      },
      fmtBig: stMoney,
      fmtVal: [function (v) { return stDec(v, 2) + "%"; }, stPct1],
      fill: function (r, D, api) {
        api.fillYoy(stYoy(r.mv, r.mp), NB + D.tail);
        var nm = r.mm !== null && r.mv - r.mm > 0 ? r.mv - r.mm : null, ne = api.q("nom");
        ne.hidden = nm === null;
        api.q("nomv").textContent = nm === null ? "" : stMoney(nm);
        api.q("inru").textContent = stPct1(r.mv / D.ru.mv * 100);
        api.q("debt").textContent = stFix(r.d / 1000, 1);
        var g = stYoy(r.d, r.dp);
        api.q("dg").textContent = g === null ? "—" : stSign(g);
        api.fillCities(r);
      }
    });
    statsBlock({
      box: "#dbStatsBlock", attr: "data-db", scales: ["sc1", "sc2"],
      calc: function (r, D) {
        var rub = r.dp > 0 ? r.rb / r.dp * 100 : 0, y = stYoy(r.dp, r.pp);
        return { big: r.dp, vals: [rub, y === null ? 0 : y], widths: [stW(rub, D.max[0]), stW(y === null ? 0 : y, D.max[1])] };
      },
      fmtBig: stMoney,
      fmtVal: [stPct1, function (v) { return (v >= 0 ? "" : "−") + stDec(Math.abs(v)) + "%"; }],
      fill: function (r, D, api) {
        api.fillYoy(stYoy(r.dp, r.pp), NB + "за" + NB + "год");
        api.q("inru").textContent = stPct1(r.dp / D.ru.dep * 100);
        var re = api.q("ratio"), k = null;
        if (r.ld !== null && r.dp > 0 && r.ld > 0) k = r.dp >= r.ld ? ["Сбережения больше долга по кредитам в" + NB, stDec(r.dp / r.ld, 2)] : ["Долг по кредитам больше сбережений в" + NB, stDec(r.ld / r.dp, 2)];
        re.textContent = ""; re.hidden = !k;
        if (k) { var b = document.createElement("b"); b.textContent = k[1]; re.appendChild(document.createTextNode(k[0])); re.appendChild(b); re.appendChild(document.createTextNode(NB + "раза")); }
        api.fillCities(r);
      }
    });
    statsBlock({
      box: "#dcStatsBlock", attr: "data-dc", scales: ["sc1", "sc2"],
      calc: function (r) {
        var a = r.d > 0 ? r.a / r.d * 100 : 0, s = r.t > 0 ? r.d / r.t * 100 : 0;
        return { big: r.d, vals: [a, s], widths: [stW(a, 100), stW(s, 100)] };
      },
      fmtBig: function (k) { return k >= 1000 ? stDec(k / 1000) + NB + "млн" : Math.round(k) + NB + "тыс."; },
      fmtVal: [stPct1, stPct1],
      fill: function (r, D, api) {
        var y = stYoy(r.d, r.p);
        api.fillYoy(y, NB + "за" + NB + "год", y !== null && Math.abs(y) > 30);
        api.q("inru").textContent = stPct1(r.d / D.ru.d * 100);
        api.fillCities(r);
      }
    });

    /* ── Город ── */
    var select = $("#citySelect"), rail = $("#cityList");
    if (select && CAT) { // в HTML только текущий город; остальные — из каталога
      var curOpt = select.value;
      select.innerHTML = CAT.cities.map(function (c) { return '<option value="' + c.id + '">' + R.esc(c.name) + "</option>"; }).join("");
      select.value = curOpt;
    }
    // Яндекс Карты: виджет и ссылка с поиском «банк» вокруг центра города; без центра — как есть
    function mapSrc(ctr) { return ctr && ctr.length === 2 ? "https://yandex.ru/map-widget/v1/?ll=" + ctr[0] + "%2C" + ctr[1] + "&z=12&text=%D0%B1%D0%B0%D0%BD%D0%BA" : null; }
    function mapLink(ctr) { return "https://yandex.ru/maps/?ll=" + ctr[0] + "%2C" + ctr[1] + "&z=12&text=банк"; }
    function setCity(id, remember) {
      var c = CITIES.filter(function (x) { return x.id === id; })[0] || CITIES[0];
      if (!c) return;
      CITY = c.id;
      $$('[data-city="name"]').forEach(function (el) { el.textContent = c.name; });
      $$('[data-city="loc"]').forEach(function (el) { el.textContent = c.loc; });
      if (select) select.value = c.id;
      applyTypeLinks(c.id);
      var cc = CAT ? CAT.cities.filter(function (x) { return x.id === c.id; })[0] : null;
      if (cc) $$("[data-city-link]").forEach(function (a) { a.href = R.cityUrl(CAT, cc); });
      var hi = $("#heroCityImg");
      if (hi && hi.getAttribute("data-city") !== c.id) {
        hi.setAttribute("data-city", c.id);
        var pre = new Image(); pre.src = c.banner; hi.style.opacity = 0;
        var swap = function () { if (hi.getAttribute("data-city") !== c.id) return; hi.src = c.banner; hi.style.opacity = 1; };
        if (pre.complete) setTimeout(swap, reduce ? 0 : 200); else { pre.onload = swap; pre.onerror = swap; }
      }
      $$("img[data-city-img]").forEach(function (im) {
        if (im.getAttribute("data-city-img") === c.id) return;
        im.setAttribute("data-city-img", c.id);
        im.alt = c.name;
        var pre = new Image(); pre.src = c.banner;
        var swap = function () { if (im.getAttribute("data-city-img") === c.id) im.src = c.banner; };
        if (pre.complete) swap(); else { pre.onload = swap; pre.onerror = swap; }
      });
      var mapUrl = mapSrc(c.center);
      if (mapUrl) {
        $$("iframe[data-city-map]").forEach(function (f) { if (f.getAttribute("src") !== mapUrl) f.setAttribute("src", mapUrl); });
        $$("a[data-city-map-link]").forEach(function (a) { a.href = mapLink(c.center); });
      }
      if (rail) $$(".ccard", rail).forEach(function (a) { a.classList.toggle("cur", a.getAttribute("data-id") === c.id); });
      STATS.forEach(function (b) { var rid = b.cityRegion(c.id); if (rid) b.set(rid); });
      if (remember) { try { localStorage.setItem("city", c.id); } catch (e) {} }
      shown = CAT ? CAT.pageSize : 10;
      renderOffers(); renderBanks();
    }
    if (rail) rail.addEventListener("click", function (e) {
      var a = e.target.closest(".ccard");
      if (a && rail.getAttribute("data-moved") === "1") e.preventDefault();
      if (a) { try { localStorage.setItem("city", a.getAttribute("data-id")); } catch (x) {} }
    });
    /* ── Вкладки и рубрики: контейнер [data-tabs], кнопки [data-tab], панели [data-panel] ── */
    $$("[data-tabs]").forEach(function (box) {
      box.addEventListener("click", function (e) {
        var b = e.target.closest("[data-tab]");
        if (!b || b.closest("[data-tabs]") !== box) return;
        var key = b.getAttribute("data-tab");
        $$("[data-tab]", b.parentNode).forEach(function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-selected", on ? "true" : "false"); });
        if (b.hasAttribute("data-filter")) {
          $$("[data-cat]", box).forEach(function (li) { li.hidden = key !== "Все" && li.getAttribute("data-cat") !== key; });
          return;
        }
        $$("[data-panel]", box).forEach(function (p) { if (p.closest("[data-tabs]") === box) p.hidden = p.getAttribute("data-panel") !== key; });
      });
    });

    /* ── Выбор города: панель с поиском (кнопка в шапке #cityBtn и на главной #hCity) ── */
    var cityBtn = $("#cityBtn");
    var nrm = function (x) { return String(x).toLowerCase().replace(/ё/g, "е"); };
    var wordsOf = function (x) { return nrm(x).split(/[\s\-–—.,()]+/).filter(Boolean); };
    CITIES.forEach(function (c) { c.w = wordsOf(c.name); c.n = nrm(c.name); });
    var pick = null, pickBg = null, pickIn = null, pickUl = null, pickNo = null, pickAnchor = null, pickAct = -1, pickRows = [];
    // пустой запрос — 12 первых городов каталога (порядок по населению); иначе слова запроса — начала слов названия, ё = е
    function pickFind(q) {
      var qw = wordsOf(q);
      if (!qw.length) return CITIES.slice(0, 12);
      var full = nrm(q).trim();
      var hit = CITIES.filter(function (c) { return qw.every(function (w) { return c.w.some(function (x) { return x.indexOf(w) === 0; }); }); });
      return hit.map(function (c, i) { return { c: c, r: c.n.indexOf(full) === 0 ? 0 : 1, i: i }; })
        .sort(function (a, b) { return a.r - b.r || a.i - b.i; }).map(function (o) { return o.c; });
    }
    function pickSetAct(i, scroll) {
      if (!pickRows.length) { pickAct = -1; return; }
      pickAct = (i + pickRows.length) % pickRows.length;
      pickRows.forEach(function (r, k) { r.classList.toggle("is-act", k === pickAct); });
      if (scroll) pickRows[pickAct].scrollIntoView({ block: "nearest" });
      pickIn.setAttribute("aria-activedescendant", pickRows[pickAct].id);
    }
    function pickRender() {
      var q = pickIn.value, list = pickFind(q).slice(0, 60);
      pickUl.textContent = ""; pickRows = [];
      if (!q.trim()) { var h = document.createElement("li"); h.className = "cpick-h"; h.setAttribute("role", "presentation"); h.textContent = "Популярные города"; pickUl.appendChild(h); }
      list.forEach(function (c, i) {
        var li = document.createElement("li");
        li.className = "cpick-row"; li.id = "cpick-" + c.id; li.setAttribute("role", "option"); li.setAttribute("data-id", c.id);
        li.setAttribute("aria-selected", c.id === CITY ? "true" : "false"); li.textContent = c.name;
        pickUl.appendChild(li); pickRows.push(li);
      });
      pickNo.hidden = list.length > 0;
      pickSetAct(0, false);
      pickPlace();
    }
    function pickPlace() {
      if (!pick || pick.hidden || !pickAnchor) return;
      var vw = document.documentElement.clientWidth, vh = window.innerHeight;
      if (vw <= 640) { pick.style.width = ""; pick.style.left = ""; pick.style.top = ""; return; }
      var r = pickAnchor.getBoundingClientRect(), w = Math.max(320, Math.min(r.width, 420));
      pick.style.width = w + "px";
      var left = r.left; if (left + w > vw - 12) left = Math.max(12, r.right - w);
      var top = r.bottom + 8, h = pick.offsetHeight;
      if (top + h > vh - 8) top = Math.max(8, r.top - 8 - h);
      pick.style.left = left + "px"; pick.style.top = top + "px";
    }
    function pickClose(back) {
      if (!pick || pick.hidden) return;
      pick.hidden = true; pickBg.hidden = true;
      if (pickAnchor) { pickAnchor.setAttribute("aria-expanded", "false"); if (back) pickAnchor.focus({ preventScroll: true }); }
    }
    function pickChoose(id) {
      var c = cityById(id);
      if (!c) return;
      try { localStorage.setItem("city", c.id); } catch (e) {}
      pickClose(false);
      // на странице услуги город — часть адреса: переходим на /<вид>/<город>/ (Москва — /<вид>/)
      if (PAGE_TYPE) {
        var to = typeUrl(PAGE_TYPE.slug, c.id);
        if (location.pathname.replace(/\/*$/, "/") !== to) location.href = to;
        return;
      }
      setCity(c.id, true); calc();
    }
    function pickBuild() {
      pickBg = document.createElement("div"); pickBg.className = "cpick-bg"; pickBg.hidden = true;
      pick = document.createElement("div"); pick.className = "cpick"; pick.id = "cityPick"; pick.hidden = true;
      pick.setAttribute("role", "dialog"); pick.setAttribute("aria-label", "Выбор города");
      pick.innerHTML = '<div class="cpick-bar"><input class="cpick-in" type="text" placeholder="Найти город" aria-label="Найти город" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="cityPickList">' +
        '<button type="button" class="cpick-x" aria-label="Закрыть"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
        '<ul class="cpick-list" id="cityPickList" role="listbox" aria-label="Города"></ul><p class="cpick-empty" hidden>Такого города нет в списке</p>';
      document.body.appendChild(pickBg); document.body.appendChild(pick);
      pickIn = $(".cpick-in", pick); pickUl = $(".cpick-list", pick); pickNo = $(".cpick-empty", pick);
      pickIn.addEventListener("input", pickRender);
      pickIn.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown") { e.preventDefault(); pickSetAct(pickAct + 1, true); }
        else if (e.key === "ArrowUp") { e.preventDefault(); pickSetAct(pickAct - 1, true); }
        else if (e.key === "Enter") { e.preventDefault(); if (pickRows[pickAct]) pickChoose(pickRows[pickAct].getAttribute("data-id")); }
        else if (e.key === "Escape") { e.preventDefault(); pickClose(true); }
      });
      pickUl.addEventListener("click", function (e) { var r = e.target.closest(".cpick-row"); if (r) pickChoose(r.getAttribute("data-id")); });
      pickUl.addEventListener("mousemove", function (e) { var r = e.target.closest(".cpick-row"); if (r) { var k = pickRows.indexOf(r); if (k !== pickAct) pickSetAct(k, false); } });
      $(".cpick-x", pick).addEventListener("click", function () { pickClose(true); });
      pickBg.addEventListener("click", function () { pickClose(false); });
      document.addEventListener("mousedown", function (e) { if (pick.hidden || pick.contains(e.target) || (pickAnchor && pickAnchor.contains(e.target))) return; pickClose(false); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !pick.hidden) pickClose(true); });
      window.addEventListener("resize", pickPlace);
      window.addEventListener("scroll", pickPlace, { passive: true });
    }
    function pickOpen(anchor) {
      if (!CITIES.length) return;
      if (!pick) pickBuild();
      if (!pick.hidden && pickAnchor === anchor) { pickClose(true); return; }
      if (pickAnchor) pickAnchor.setAttribute("aria-expanded", "false");
      pickAnchor = anchor; anchor.setAttribute("aria-expanded", "true");
      pickIn.value = ""; pick.hidden = false; pickBg.hidden = false;
      pickRender();
      pickIn.focus({ preventScroll: true });
    }
    ["#cityBtn", "#hCity"].forEach(function (sel) {
      var b = $(sel);
      if (b) b.addEventListener("click", function (e) { e.stopPropagation(); pickOpen(b); });
    });
    var search = $("#citySearch");
    if (search) search.addEventListener("input", function (e) {
      var q = e.target.value.trim().toLowerCase(), n = 0;
      $$(".ccard", rail).forEach(function (a) { var ok = a.querySelector(".n").textContent.toLowerCase().indexOf(q) > -1; a.style.display = ok ? "" : "none"; if (ok) n++; });
      $("#cityEmpty").hidden = n > 0; rail.scrollLeft = 0;
    });
    if (rail) {
      var step = function () { var c = $(".ccard", rail); return c ? c.getBoundingClientRect().width * 2 + 24 : 400; };
      $("#railPrev").addEventListener("click", function () { rail.scrollBy({ left: -step(), behavior: smooth }); });
      $("#railNext").addEventListener("click", function () { rail.scrollBy({ left: step(), behavior: smooth }); });
      (function () {
        var down = false, sx = 0, sl = 0;
        rail.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") return; down = true; sx = e.clientX; sl = rail.scrollLeft; rail.setAttribute("data-moved", "0"); });
        window.addEventListener("pointermove", function (e) { if (!down) return; var dx = e.clientX - sx; if (Math.abs(dx) > 5) { rail.setAttribute("data-moved", "1"); rail.classList.add("drag"); } rail.scrollLeft = sl - dx; });
        window.addEventListener("pointerup", function () { if (!down) return; down = false; rail.classList.remove("drag"); setTimeout(function () { rail.setAttribute("data-moved", "0"); }, 50); });
      })();
    }

    /* ── Калькулятор: среднерыночная ПСК Банка России ── */
    var calcBox = $("[data-rates]"), cP = $("#cProduct"), cA = $("#cAmount"), cT = $("#cTerm");
    var RATES = {};
    try { RATES = JSON.parse(calcBox.getAttribute("data-rates")); } catch (e) {}
    var rub = function (n) { return Math.round(n).toLocaleString("ru-RU") + " ₽"; };
    var pct = function (n) { return n.toFixed(1).replace(".", ",") + "%"; };
    function amount() { var v = parseInt(String(cA.value).replace(/\D/g, ""), 10); return isNaN(v) ? 0 : v; }
    function psk(kind, a) {
      var rows = RATES[kind] || [];
      for (var i = 0; i < rows.length; i++) if (rows[i][0] == null || a <= rows[i][0]) return [rows[i][1], rows[i][2]];
      return [0, 0];
    }
    function calc() {
      if (!calcBox) return;
      var a = amount(), bad = a && (a < 10000 || a > 100000000);
      $("#cHint").textContent = bad ? (a < 10000 ? "Минимальная сумма — 10 000 ₽" : "Максимальная сумма — 100 000 000 ₽") : "";
      if (bad) a = 0;
      var m = +cT.value, r = psk(cP.value, a), avg = r[0], i = avg / 100 / 12;
      var pay = a ? a * i / (1 - Math.pow(1 + i, -m)) : 0, over = pay * m - a;
      $("#oRate").textContent = "≈" + pct(avg);
      $("#oPay").textContent = a ? rub(pay) : "—";
      $("#oOver").textContent = a ? rub(over) : "—";
      $("#maxRate").textContent = pct(r[1]);
    }
    if (calcBox) {
      cA.addEventListener("input", function () { var a = amount(); cA.value = a ? a.toLocaleString("ru-RU") : ""; calc(); });
      cA.addEventListener("blur", function () { var a = amount(); cA.value = a ? rub(a) : ""; });
      cP.addEventListener("change", calc); cT.addEventListener("change", calc);
      calc();
    }

    /* ── Карусель карт ── */
    var stage = $("#stage");
    if (stage) {
      var cards = $$(".bcard", stage), n = cards.length, active = 0, timer = null, dragging = false;
      var POS = [
        { t: "translate3d(0,0,0) rotate(-5deg) scale(1)", z: 3, f: "none", o: 1 },
        { t: "translate3d(16%,20%,-60px) rotate(1deg) scale(.9)", z: 2, f: "brightness(.86)", o: 1 },
        { t: "translate3d(31%,40%,-120px) rotate(7deg) scale(.8)", z: 1, f: "brightness(.72)", o: 0.96 },
        { t: "translate3d(31%,40%,-120px) rotate(7deg) scale(.8)", z: 0, f: "brightness(.72)", o: 0 }, // 4-й элемент (колода бланков) ждёт за третьим
      ];
      if (stage.getAttribute("data-deck") === "cars") POS = [ // шоурум: передний по центру, соседи по бокам меньше и бледнее
        { t: "translate3d(0,0,0) scale(1)", z: 3, f: "none", o: 1 },
        { t: "translate3d(36%,-4%,-80px) scale(.5)", z: 2, f: "brightness(.9)", o: 0.5 },
        { t: "translate3d(0,-8%,-160px) scale(.4)", z: 1, f: "brightness(.9)", o: 0 },
        { t: "translate3d(-36%,-4%,-80px) scale(.5)", z: 2, f: "brightness(.9)", o: 0.5 },
      ];
      var layout = function () {
        cards.forEach(function (c, i) {
          var rel = (i - active + n) % n, p = POS[rel];
          c.style.setProperty("--pos", p.t); c.style.zIndex = p.z; c.style.filter = p.f; c.style.opacity = p.o;
        });
      };
      var go = function (i) { active = (i + n) % n; layout(); };
      var auto = function (on) { clearInterval(timer); timer = null; if (on && !reduce) timer = setInterval(function () { go(active + 1); }, 5000); layout(); };
      stage.addEventListener("mouseenter", function () { auto(false); });
      stage.addEventListener("mouseleave", function () { var c = cards[active]; c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); c.classList.remove("tilting"); auto(true); });
      stage.addEventListener("mousemove", function (e) {
        if (reduce || dragging) return;
        var r = stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5, c = cards[active];
        cards.forEach(function (o) { if (o !== c) { o.classList.remove("tilting"); o.style.setProperty("--rx", "0deg"); o.style.setProperty("--ry", "0deg"); } });
        c.classList.add("tilting"); c.style.setProperty("--ry", (x * 10).toFixed(2) + "deg"); c.style.setProperty("--rx", (-y * 8).toFixed(2) + "deg");
      });
      var sx = 0, dx = 0;
      stage.addEventListener("pointerdown", function (e) { dragging = true; sx = e.clientX; dx = 0; stage.classList.add("dragging"); if (stage.setPointerCapture) stage.setPointerCapture(e.pointerId); });
      stage.addEventListener("pointermove", function (e) { if (!dragging) return; dx = e.clientX - sx; cards[active].style.setProperty("--drag", dx + "px"); });
      var end = function () { if (!dragging) return; dragging = false; stage.classList.remove("dragging"); cards[active].style.setProperty("--drag", "0px"); if (Math.abs(dx) > 50) { go(active + (dx < 0 ? 1 : -1)); auto(true); } };
      stage.addEventListener("pointerup", end); stage.addEventListener("pointercancel", end);
      auto(true);
    }

    /* ── Мобильное меню ── */
    var burger = $("#burger"), mnav = $("#mnav"), topEl = $("#top");
    if (burger && mnav) {
      var menu = function (open) {
        topEl.classList.toggle("open", open); mnav.classList.toggle("open", open); document.body.classList.toggle("menu-open", open);
        burger.setAttribute("aria-expanded", open); burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню"); mnav.setAttribute("aria-hidden", !open);
        if (open) { var f = mnav.querySelector("a"); if (f) f.focus({ preventScroll: true }); }
      };
      burger.addEventListener("click", function () { menu(!mnav.classList.contains("open")); });
      $$("a", mnav).forEach(function (a) { a.addEventListener("click", function () { menu(false); }); });
      $("#mCity").addEventListener("click", function () { menu(false); if (cityBtn) cityBtn.click(); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && mnav.classList.contains("open")) { menu(false); burger.focus(); } });
      window.addEventListener("resize", function () { if (window.innerWidth > 1080 && mnav.classList.contains("open")) menu(false); });
    }

    /* ── Меню «Ещё» ── */
    var more = $(".nav-more"), moreBtn = more && $(".nav-more-btn", more);
    if (moreBtn) {
      var moreSet = function (o) { more.classList.toggle("open", o); moreBtn.setAttribute("aria-expanded", o); };
      moreBtn.addEventListener("click", function () { moreSet(!more.classList.contains("open")); });
      more.addEventListener("mouseenter", function () { moreBtn.setAttribute("aria-expanded", "true"); });
      more.addEventListener("mouseleave", function () { moreBtn.setAttribute("aria-expanded", more.classList.contains("open")); });
      document.addEventListener("click", function (e) { if (!more.contains(e.target)) moreSet(false); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && more.classList.contains("open")) { moreSet(false); moreBtn.focus(); } });
    }

    /* ── Анимации ── */
    if (window.gsap && window.ScrollTrigger && !reduce) {
      gsap.registerPlugin(ScrollTrigger);
      var tl = gsap.timeline({ defaults: { ease: "power4.out" } }).from("h1 .ln>span", { yPercent: 110, duration: 1, stagger: 0.1 });
      if ($$("[data-hero]:not(.deck)").length) tl.from("[data-hero]:not(.deck)", { y: 20, opacity: 0, duration: 0.8, stagger: 0.06, clearProps: "transform,opacity" }, "-=.7");
      if (stage) tl.from(".bcard", stage.getAttribute("data-deck") === "cars"
        ? { x: 120, opacity: 0, duration: 1.1, stagger: { each: 0.12, from: "end" }, ease: "expo.out", clearProps: "transform,opacity" } // машины въезжают без наклона
        : { x: 160, y: -140, rotation: -24, opacity: 0, duration: 1.3, stagger: { each: 0.14, from: "end" }, ease: "expo.out", clearProps: "transform,opacity" }, 0.1);
      if ($(".tile")) tl.from(".tile", { y: 30, opacity: 0, duration: 0.8, stagger: 0.05, ease: "power3.out", clearProps: "transform,opacity" }, "-=.6");
      if ($(".hero-city")) gsap.to(".hero-city", { yPercent: 10, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
      $$("[data-reveal]").forEach(function (el) { gsap.from(el, { y: 40, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%", once: true } }); });
      if ($("#bankList")) ScrollTrigger.create({ trigger: "#bankList", start: "top 88%", once: true, onEnter: function () { gsap.from("#bankList > .oc:not([hidden])", { y: 20, opacity: 0, duration: 0.6, stagger: 0.04, ease: "power3.out", clearProps: "transform,opacity" }); } });
      if (grid) ScrollTrigger.create({ trigger: "#bankGrid", start: "top 90%", once: true, onEnter: function () { gsap.from("#bankGrid .bt", { y: 20, opacity: 0, duration: 0.5, stagger: 0.025, ease: "power3.out", clearProps: "transform,opacity" }); } });
      if (rail) ScrollTrigger.create({ trigger: "#cityList", start: "top 90%", once: true, onEnter: function () { gsap.from("#cityList .ccard", { x: 60, opacity: 0, duration: 0.8, stagger: 0.04, ease: "power3.out", clearProps: "transform,opacity" }); } });
    }

    /* ── Начальный город ── */
    if (!CAT) return;
    // городская страница услуги запоминает город: со страницы Петербурга ссылки на продукты откроются для Петербурга
    if (PAGE_CITY && isCity(PAGE_CITY)) { setCity(PAGE_CITY, true); return; }
    if (!$("[data-city]")) return; // на странице нет блоков, зависящих от города
    var saved = null;
    try { saved = localStorage.getItem("city"); } catch (e) {}
    // базовая страница услуги (/<вид>/) — версия для Москвы: посетителя другого города переводим на /<вид>/<город>/
    var toCity = function (id) { location.replace(typeUrl(PAGE_TYPE.slug, id) + location.hash); };
    var baseService = !!PAGE_TYPE && !URL_CITY;
    if (saved && isCity(saved)) {
      if (baseService && saved !== "moscow") { toCity(saved); return; }
      setCity(saved); calc(); return;
    }
    setCity("moscow"); // по умолчанию и для иностранных IP — Москва
    if (document.documentElement.getAttribute("data-geo") !== "1") return;
    if (!$('[data-city="loc"], #heroCityImg, #offers')) return; // на странице нет содержимого, зависящего от города
    // Город по IP: ipapi.co, запасной — ipwho.is (см. страницу cookies). На базовой странице услуги (/<вид>/) город кроме Москвы ведёт на /<вид>/<город>/.
    // Упрощённое написание для сравнения транслитераций («Sergiyev»/«Sergiev», «Naberezhnyye»/«Naberezhnye»); должно совпадать с canon() в скрипте генерации geoMatch
    function canon(x) {
      return String(x).toLowerCase().replace(/[^a-z]/g, "").replace(/shch|sch/g, "sh").replace(/zh/g, "@").replace(/kh/g, "h")
        .replace(/ts|tc|ch/g, "c").replace(/x/g, "h").replace(/[iyj]+/g, "i").replace(/i([eaou])/g, "$1");
    }
    // Среди совпавших городов побеждает совпадение на всю строку, затем самое длинное: «Kirovsk» не уходит в «Киров», «Nizhny Tagil» — в Нижний Новгород.
    // Каждый город проверяется и на исходной строке, и на упрощённой
    function geoPick(str) {
      var forms = [str, canon(str)], best = null, bs = null;
      CITIES.forEach(function (x, i) {
        forms.forEach(function (f) {
          var m = f && x.re.exec(f);
          if (!m || !m[0]) return;
          var sc = [m[0].length === f.length ? 0 : 1, -m[0].length, i];
          if (!bs || sc[0] < bs[0] || (sc[0] === bs[0] && (sc[1] < bs[1] || (sc[1] === bs[1] && sc[2] < bs[2])))) { best = x; bs = sc; }
        });
      });
      return best;
    }
    function geo(url, map) { return fetch(url, { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) { var g = map(d); if (!g || !g.cc) throw new Error("geo"); return g; }); }
    geo("https://ipapi.co/json/", function (d) { return d && !d.error ? { cc: d.country_code, city: d.city, region: d.region } : null; })
      .catch(function () { return geo("https://ipwho.is/", function (d) { return d && d.success !== false ? { cc: d.country_code, city: d.city, region: d.region } : null; }); })
      .then(function (g) {
        if (String(g.cc).toUpperCase() !== "RU") return;
        var hay = [g.city, g.region].filter(Boolean).join(" ");
        var c = geoPick(g.city || "") || geoPick(hay);
        if (c) { if (baseService && c.id !== "moscow") { toCity(c.id); return; } setCity(c.id); calc(); }
      })
      .catch(function () {});
  }
  if (window.__siteReady) init();
  else window.__initSite = init;
})();
/* Частые вопросы: плавное раскрытие и сворачивание ответа (делегирование, без зависимости от гидратации) */
(function () {
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !Element.prototype.animate) return;
  var EASE = "cubic-bezier(.33,1,.68,1)"; // мягкое замедление в конце (easeOutCubic)
  document.addEventListener("click", function (e) {
    var s = e.target.closest && e.target.closest(".faq summary");
    if (!s) return;
    var d = s.parentNode, b = d.querySelector(":scope > p");
    if (!b) return;
    e.preventDefault();
    var closing = d.classList.contains("is-closing");
    if (d._faqAnim) { d._faqAnim.cancel(); d._faqAnim = null; }
    var mt = "10px";
    b.style.overflow = "hidden";
    if (d.open && !closing) {
      d.classList.add("is-closing");
      var h = b.offsetHeight;
      var a = b.animate([{ height: h + "px", marginTop: mt, opacity: 1, transform: "translateY(0)" }, { height: "0px", marginTop: "0px", opacity: 0, transform: "translateY(-6px)" }], { duration: 520, easing: "cubic-bezier(.65,0,.35,1)" });
      d._faqAnim = a;
      a.onfinish = function () { d.open = false; d.classList.remove("is-closing"); b.style.overflow = ""; d._faqAnim = null; };
      a.oncancel = function () { d.classList.remove("is-closing"); };
    } else {
      d.open = true;
      var h2 = b.offsetHeight;
      var a2 = b.animate([{ height: "0px", marginTop: "0px", opacity: 0, transform: "translateY(-6px)", offset: 0 }, { opacity: .2, offset: .35 }, { height: h2 + "px", marginTop: mt, opacity: 1, transform: "translateY(0)", offset: 1 }], { duration: 640, easing: EASE });
      d._faqAnim = a2;
      a2.onfinish = function () { b.style.overflow = ""; d._faqAnim = null; };
    }
  });
})();
