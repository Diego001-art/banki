/* Онлайн-калькулятор на страницах продуктов: аннуитетный платёж, расчёт по кнопке. */
(function () {
  var form = document.querySelector(".qcalc-in");
  if (!form) return;
  var $ = function (id) { return document.getElementById(id); };
  var rateI = $("qcRate"), sumI = $("qcSum"), yearsI = $("qcYears"), downI = $("qcDown");
  var rub = function (n) { return Math.round(n).toLocaleString("ru-RU") + " ₽"; };
  var num = function (s) { s = String(s).replace(/[\s ₽]/g, "").replace(",", "."); return /^\d*\.?\d+$|^\d+\.$/.test(s) ? parseFloat(s) : NaN; };
  function group(el) {
    var d = String(el.value).replace(/\D/g, "");
    el.value = d ? parseInt(d, 10).toLocaleString("ru-RU") : "";
  }
  var pay$ = $("qcPay"), over$ = $("qcOver"), total$ = $("qcTotal");
  var out$ = document.querySelector(".qcalc-out");
  var els = [pay$, over$, total$], cur = [0, 0, 0], raf = 0;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function show() { for (var k = 0; k < 3; k++) els[k].textContent = rub(cur[k]); }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
  function reset() { stop(); cur = [0, 0, 0]; show(); out$.classList.add("is-empty"); }
  function animate(to) {
    stop();
    out$.classList.remove("is-empty");
    if (reduce || !window.requestAnimationFrame) { cur = to.slice(); show(); return; }
    var from = cur.slice(), dur = 1000, t0 = null;
    function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      for (var k = 0; k < 3; k++) cur[k] = p >= 1 ? to[k] : from[k] + (to[k] - from[k]) * e;
      show();
      raf = p < 1 ? requestAnimationFrame(step) : 0;
    }
    raf = requestAnimationFrame(step);
  }
  [sumI, downI].forEach(function (el) { el.addEventListener("input", function () { group(el); reset(); }); });
  [rateI, yearsI].forEach(function (el) { el.addEventListener("input", reset); });
  function err(inp, msg) {
    $(inp.id + "H").textContent = msg || "";
    if (msg) inp.setAttribute("aria-invalid", "true"); else inp.removeAttribute("aria-invalid");
    return !msg;
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var r = num(rateI.value), s = num(sumI.value), y = num(yearsI.value), dn = downI.value.trim() === "" ? 0 : num(downI.value);
    var ok = true, first = null;
    function chk(inp, msg) { if (!err(inp, msg)) { ok = false; if (!first) first = inp; } }
    chk(rateI, rateI.value.trim() === "" ? "Введите ставку, например 20" : isNaN(r) || r < 0 || r > 100 ? "Ставка — число от 0 до 100" : "");
    chk(sumI, sumI.value.trim() === "" ? "Введите сумму" : isNaN(s) || s <= 0 ? "Сумма должна быть больше нуля" : "");
    chk(yearsI, yearsI.value.trim() === "" ? "Введите срок в годах" : isNaN(y) || y <= 0 ? "Срок должен быть больше нуля" : y > 50 ? "Срок — не больше 50 лет" : "");
    chk(downI, isNaN(dn) ? "Введите сумму взноса или 0" : !isNaN(s) && s > 0 && dn > s ? "Взнос не может быть больше суммы" : !isNaN(s) && s > 0 && dn === s ? "Взнос равен сумме — кредит не нужен" : "");
    if (!ok) { reset(); if (first) first.focus(); return; }
    var loan = s - dn, n = Math.max(1, Math.round(y * 12)), i = r / 100 / 12;
    var pay = i === 0 ? loan / n : loan * i / (1 - Math.pow(1 + i, -n));
    var total = pay * n;
    animate([pay, total - loan, total]);
  });
})();
