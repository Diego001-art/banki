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
  function reset() { pay$.textContent = over$.textContent = total$.textContent = "—"; }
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
    pay$.textContent = rub(pay);
    over$.textContent = rub(total - loan);
    total$.textContent = rub(total);
  });
})();
