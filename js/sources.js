(function () {
  "use strict";
  var items = window.WPS_ITEMS || [];
  var cats = {};
  (window.WPS_CATEGORIES || []).forEach(function (c) { cats[c.id] = c.label; });
  var nf = new Intl.NumberFormat("ja-JP");
  var list = document.getElementById("list");

  function add(dl, term, value, href) {
    var dt = document.createElement("dt");
    dt.textContent = term;
    var dd = document.createElement("dd");
    if (href) {
      var a = document.createElement("a");
      a.href = href;
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = value;
      dd.appendChild(a);
    } else {
      dd.textContent = value;
    }
    dl.appendChild(dt);
    dl.appendChild(dd);
  }

  items.forEach(function (it) {
    var box = document.createElement("section");
    box.className = "src";
    var h = document.createElement("h2");
    h.textContent = "[" + (cats[it.category] || it.category) + "] " + it.scope + ":" + it.label;
    box.appendChild(h);
    var dl = document.createElement("dl");
    add(dl, "年間の値", nf.format(it.annual) + " " + it.annualUnit);
    add(dl, "対象年", it.year);
    add(dl, "計算", it.calc);
    add(dl, "出典", it.sourceName);
    add(dl, "URL", it.sourceUrl, it.sourceUrl);
    (it.extraSources || []).forEach(function (s) { add(dl, "追加の出典", s.name, s.url); });
    if (it.dataUrl) add(dl, "数値の取得元", it.dataUrl, it.dataUrl);
    if (it.note) add(dl, "注記", it.note);
    box.appendChild(dl);
    list.appendChild(box);
  });
})();
