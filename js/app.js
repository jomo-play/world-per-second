(function () {
  "use strict";

  var SECONDS_PER_YEAR = 365 * 24 * 60 * 60; // 31,536,000
  var UPDATE_MS = 100; // 画面の更新間隔(軽さ優先)

  var items = (window.WPS_ITEMS || []).map(function (it) {
    var factor = typeof it.displayFactor === "number" ? it.displayFactor : 1;
    return Object.assign({}, it, { perSecond: (it.annual * factor) / SECONDS_PER_YEAR });
  });
  var categories = window.WPS_CATEGORIES || [{ id: "all", label: "すべて" }];

  var startedAt = performance.now();
  var current = "all";
  var rows = []; // 表示中のカードと要素
  var lastDraw = 0;

  var nf = new Intl.NumberFormat("ja-JP");
  var nf1 = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 1 });
  var nf2 = new Intl.NumberFormat("ja-JP", { maximumSignificantDigits: 3 });

  function elapsedSec() {
    return (performance.now() - startedAt) / 1000;
  }

  function countAt(item, sec) {
    return Math.floor(item.perSecond * sec);
  }

  function formatElapsed(sec) {
    var s = Math.floor(sec);
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var r = s % 60;
    if (h > 0) return h + "時間" + m + "分" + r + "秒";
    if (m > 0) return m + "分" + r + "秒";
    return r + "秒";
  }

  function formatSeconds(sec) {
    if (sec < 60) return nf1.format(sec) + "秒";
    if (sec < 3600) return nf1.format(sec / 60) + "分";
    return nf1.format(sec / 3600) + "時間";
  }

  function rateText(item) {
    var r = item.perSecond;
    if (r >= 1) return "1秒あたり 約" + nf2.format(r) + item.unit;
    return "約" + formatSeconds(1 / r) + "に1" + item.unit;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function buildTabs() {
    var nav = document.getElementById("tabs");
    categories.forEach(function (c) {
      var b = el("button", "tab", c.label);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", c.id === current ? "true" : "false");
      b.dataset.cat = c.id;
      b.addEventListener("click", function () {
        current = c.id;
        Array.prototype.forEach.call(nav.children, function (x) {
          x.setAttribute("aria-selected", x.dataset.cat === current ? "true" : "false");
        });
        document.querySelector(".hero-sub").textContent =
          current === "japan" ? "その間に、日本では…" : "その間に、世界では…";
        buildCards();
        draw(true);
      });
      nav.appendChild(b);
    });
  }

  function buildCards() {
    var list = document.getElementById("cards");
    list.textContent = "";
    rows = [];
    items
      .filter(function (it) { return current === "all" || it.category === current; })
      .forEach(function (it) {
        var li = el("li", "card");
        var head = el("div", "card-head");
        head.appendChild(el("span", "scope" + (it.scope === "日本" ? " jp" : ""), it.scope));
        head.appendChild(el("span", "label", it.label));
        li.appendChild(head);

        var value = el("p", "value");
        var num = el("span", "num", "0");
        value.appendChild(num);
        value.appendChild(el("span", "unit", it.unit));
        li.appendChild(value);

        li.appendChild(el("p", "meta", rateText(it) + "・" + it.year));

        var bar = null;
        if (it.perSecond < 1) {
          var next = el("div", "next");
          next.title = "次の1" + it.unit + "まで";
          bar = el("span");
          next.appendChild(bar);
          li.appendChild(next);
        }
        list.appendChild(li);
        rows.push({ item: it, num: num, bar: bar, last: -1 });
      });
  }

  function draw(force) {
    var sec = elapsedSec();
    document.getElementById("elapsed").textContent = formatElapsed(sec);
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var exact = row.item.perSecond * sec;
      var n = Math.floor(exact);
      if (force || n !== row.last) {
        row.num.textContent = nf.format(n);
        row.last = n;
      }
      if (row.bar) row.bar.style.width = ((exact - n) * 100).toFixed(1) + "%";
    }
  }

  function loop(t) {
    if (t - lastDraw >= UPDATE_MS) {
      lastDraw = t;
      draw(false);
    }
    requestAnimationFrame(loop);
  }

  function byId(id) {
    for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i];
    return null;
  }

  function shareText() {
    var sec = elapsedSec();
    var parts = [];
    [["world_births", "赤ちゃんが", "生まれ"], ["lightning", "雷が", "光り"], ["trees_cut", "木が", "切られ"]]
      .forEach(function (p) {
        var it = byId(p[0]);
        if (it) parts.push(p[1] + nf.format(countAt(it, sec)) + it.unit + p[2]);
      });
    var jp = byId("jp_births");
    var tail = jp ? "、日本では赤ちゃんが" + nf.format(countAt(jp, sec)) + "人生まれていました。" : "ていました。";
    return "「世界の1秒カウンター」に" + formatElapsed(sec) + "滞在した結果、世界では" +
      parts.join("、") + tail;
  }

  function share() {
    var url = /^https?:/.test(location.protocol) ? location.origin + location.pathname : "";
    var q = "text=" + encodeURIComponent(shareText()) +
      (url ? "&url=" + encodeURIComponent(url) : "") +
      "&hashtags=" + encodeURIComponent("世界の1秒カウンター");
    window.open("https://twitter.com/intent/tweet?" + q, "_blank", "noopener");
  }

  // 動作確認用(コンソールから WPS.check() で速さを確認できる)
  window.WPS = {
    items: items,
    elapsed: elapsedSec,
    shareText: shareText,
    check: function () {
      return items.map(function (it) {
        return { id: it.id, perSecond: it.perSecond, perMinute: it.perSecond * 60 };
      });
    }
  };

  buildTabs();
  buildCards();
  draw(true);
  requestAnimationFrame(loop);
  document.getElementById("shareBtn").addEventListener("click", share);
})();
