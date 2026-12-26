/* global MLD, MLDInsights, MLDAnalysis, chrome */
(function () {
  var $ = function (id) { return document.getElementById(id); };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function say(text, bad) {
    $("status").hidden = false;
    $("status").textContent = text;
    $("status").dataset.kind = bad ? "err" : "ok";
  }

  function when(ms) {
    return new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "numeric", month: "short", year: "numeric" }).format(ms);
  }

  function openAdvertiser(row) {
    var query = new URLSearchParams(row.filters);
    query.set("view_all_page_id", row.id);
    query.set("search_type", "page");
    chrome.tabs.create({ url: "https://www.facebook.com/ads/library/?" + query.toString() });
  }

  function wordingCell(row, items, nameOf, none) {
    var cell = el("td", "wording");
    if (!row.facts) {
      cell.appendChild(el("span", "", row.seen ? "لسه ماتسجلتش. افتح صفحته تاني" : "–"));
      return cell;
    }
    if (!items.length) cell.appendChild(el("span", "", none));
    var list = el("ul");
    items.slice(0, 4).forEach(function (item) {
      var line = el("li", "", nameOf(item.key) + " ");
      line.appendChild(el("b", "", "× " + item.ads)).dir = "ltr";
      list.appendChild(line);
    });
    if (items.length) cell.appendChild(list);
    if (items.length > 4) cell.appendChild(el("span", "", "و" + (items.length - 4) + " كمان"));
    return cell;
  }

  function render(stored) {
    var rows = MLDInsights.toBackup(stored, 0).advertisers
      .map(function (memory) { return MLDInsights.summary(memory, MLD.daysRunning); })
      .sort(function (a, b) { return b.at - a.at; });
    $("rows").textContent = "";
    $("empty").hidden = rows.length > 0;
    $("scroller").hidden = $("note").hidden = !rows.length;
    $("save").disabled = !rows.length;
    rows.forEach(function (row) {
      var line = el("tr");
      var head = el("th");
      head.scope = "row";
      var open = el("button", "", row.name);
      open.type = "button";
      open.dir = "auto";
      open.title = "افتح صفحته في المكتبة";
      open.addEventListener("click", function () { openAdvertiser(row); });
      head.appendChild(open);
      var seen = row.all ? "شفت كل إعلاناته: " + row.seen : row.count > row.seen ? "شفت " + row.seen + " من " + row.count + " إعلان" : "شفت " + row.seen + " إعلان";
      head.appendChild(el("span", "", seen));
      line.appendChild(head);
      line.appendChild(el("td", "num", String(row.active)));
      var long = line.appendChild(el("td", "num"));
      var mark = long.appendChild(el("b", "", String(row.long)));
      if (row.long) mark.dataset.long = "1";
      line.appendChild(el("td", "num", row.longest ? row.longest + " يوم" : "–"));
      line.appendChild(wordingCell(row, row.prices, function (key) { return key; }, "مش مكتوبة في النص"));
      line.appendChild(wordingCell(row, row.offers, function (key) { return MLDAnalysis.OFFER_NAMES[key] || key; }, "مفيش عرض واضح"));
      line.appendChild(el("td", "date", when(row.at)));
      $("rows").appendChild(line);
    });
  }

  async function refresh() {
    render(await chrome.storage.local.get(null));
  }

  $("save").addEventListener("click", async function () {
    var now = Date.now();
    var backup = MLDInsights.toBackup(await chrome.storage.local.get(null), now);
    var url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: "application/json" }));
    var day = new Intl.DateTimeFormat("en-CA").format(now);
    var result = await chrome.runtime.sendMessage({ type: "mld-backup", url: url, filename: "ad-library-memory-" + day + ".json" });
    if (result && result.ok) say("النسخة نزلت في MetaAdLibrary، وفيها " + backup.advertisers.length + " معلن. شيلها في مكان آمن.");
    else say("النسخة مانزلتش. جرّب تاني.", true);
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  });

  $("load").addEventListener("click", function () { $("file").click(); });
  $("file").addEventListener("change", async function () {
    var file = $("file").files[0];
    $("file").value = "";
    if (!file) return;
    var add = MLDInsights.fromBackup(await file.text());
    if (!add || !add.length) {
      say("الملف ده مش نسخة من ذاكرة الإضافة. مفيش حاجة اتغيّرت.", true);
      return;
    }
    try {
      var stored = await chrome.storage.local.get(add.map(function (memory) { return "mem:" + memory.id; }));
      var patch = { mldRestored: Date.now() };
      add.forEach(function (memory) {
        var key = "mem:" + memory.id;
        patch[key] = MLDInsights.mergeMemory(patch[key] || stored[key], memory);
      });
      await chrome.storage.local.set(patch);
      say("النسخة رجعت: " + add.length + " معلن. اللي كان محفوظ قبلها لسه موجود.");
    } catch (e) {
      say("النسخة مارجعتش، ومفيش حاجة اتغيّرت: " + e.message, true);
    }
  });

  chrome.storage.onChanged.addListener(refresh);
  refresh();
})();
