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
    chrome.tabs.create({ url: MLDInsights.advertiserUrl(row.id, row.filters) });
  }

  var countries = new Intl.DisplayNames(["ar"], { type: "region" });
  /* "country=EG&active_status=active" in words */
  function filterText(filters) {
    var parts = {};
    String(filters || "").split("&").forEach(function (part) {
      var at = part.indexOf("=");
      if (at > 0) parts[part.slice(0, at)] = part.slice(at + 1);
    });
    var place = parts.country === "ALL" ? "كل الدول" : "";
    try { place = place || (parts.country ? countries.of(parts.country) : ""); } catch (e) { place = parts.country; }
    var status = { active: "الشغال بس", inactive: "الواقف بس", all: "الشغال والواقف" }[parts.active_status] || "";
    var other = Object.keys(parts).some(function (name) {
      return !/^(country|active_status)$/.test(name) && !(/^(ad_type|media_type)$/.test(name) && parts[name] === "all");
    });
    return [place, status, other ? "وفلاتر تانية" : ""].filter(Boolean).join(" · ") || "من غير فلاتر";
  }

  var scope = "";
  function addScopes(rows) {
    var sets = rows.map(function (row) { return row.filters; }).filter(function (x, i, all) { return all.indexOf(x) === i; });
    if (sets.indexOf(scope) === -1) scope = "";
    $("scopes").hidden = sets.length < 2;
    $("mixed").hidden = Boolean(scope);
    $("scope").textContent = "";
    [""].concat(sets).forEach(function (filters) {
      var count = rows.filter(function (row) { return row.filters === filters; }).length;
      var option = el("option", "", filters ? filterText(filters) + " (" + count + ")" : "كل المعلنين (" + rows.length + ")");
      option.value = filters;
      $("scope").appendChild(option);
    });
    $("scope").value = scope;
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

  /* the ad's own words, opening that ad */
  function quoteLink(quote) {
    var link = el("a", "quote", "«" + quote.text + "»");
    link.href = MLD.libraryUrl(quote.id);
    link.target = "_blank";
    link.rel = "noopener";
    link.dir = "auto";
    link.title = "افتح الإعلان";
    return link;
  }

  /* stays open when the table is drawn again */
  var openQuotes = {};
  function addQuotes(cell, row, memory) {
    var found = row.prices.slice(0, 4).map(function (price) { return MLDReport.quotes(memory, price.key)[0]; }).filter(Boolean);
    if (!found.length) return;
    var box = cell.appendChild(el("details"));
    box.open = Boolean(openQuotes[row.id]);
    box.addEventListener("toggle", function () { openQuotes[row.id] = box.open; });
    box.appendChild(el("summary", "", "شوف كاتب إيه"));
    found.forEach(function (quote) { box.appendChild(quoteLink(quote)); });
  }

  /* ---------- Folders ---------- */

  var ALL = "";
  var OPEN_AT_ONCE = 10;
  var folder = ALL;
  var folders = MLDInsights.cleanFolders(null);
  var editing = "";
  var pendingFor = "";
  var shownRows = [];

  /* read again before each change: another tab of this page may have written */
  async function changeFolders(change) {
    var stored = await chrome.storage.local.get("mldFolders");
    var next = MLDInsights.cleanFolders(stored.mldFolders);
    change(next);
    try {
      await chrome.storage.local.set({ mldFolders: next });
    } catch (e) {
      say("الفولدر ماتحفظش: " + e.message, true);
    }
  }

  function put(of, pageId, id) {
    if (id) of[pageId] = id;
    else delete of[pageId];
  }

  function askName(id, pageId) {
    editing = id;
    pendingFor = pageId || "";
    var now = folders.list.filter(function (item) { return item.id === id; })[0];
    $("folder-form").hidden = false;
    $("folder-name").value = now ? now.name : "";
    $("folder-name").focus();
  }

  function closeForm() {
    $("folder-form").hidden = true;
    editing = pendingFor = "";
    refresh();
  }

  function renderFolders(rows) {
    if (folder && !folders.list.some(function (item) { return item.id === folder; })) folder = ALL;
    var nav = $("folders");
    nav.hidden = !rows.length && !folders.list.length;
    nav.textContent = "";
    [{ id: ALL, name: "كل المنافسين" }].concat(folders.list).forEach(function (item) {
      var count = item.id ? rows.filter(function (row) { return folders.of[row.id] === item.id; }).length : rows.length;
      var tab = nav.appendChild(el("button"));
      tab.type = "button";
      tab.appendChild(el("bdi", "", item.name));
      tab.appendChild(document.createTextNode(" (" + count + ")"));
      tab.setAttribute("aria-pressed", String(folder === item.id));
      tab.addEventListener("click", function () {
        folder = item.id;
        scope = "";
        disarm();
        closeForm();
      });
    });
    var fresh = nav.appendChild(el("button", "new", "+ فولدر جديد"));
    fresh.type = "button";
    fresh.addEventListener("click", function () { askName(""); });
  }

  function folderCell(row) {
    var cell = el("td");
    var select = cell.appendChild(el("select"));
    select.setAttribute("aria-label", "فولدر " + row.name);
    [{ id: "", name: "من غير فولدر" }].concat(folders.list, { id: "+", name: "+ فولدر جديد" }).forEach(function (item) {
      var option = select.appendChild(el("option", "", item.name));
      option.value = item.id;
    });
    select.value = folders.of[row.id] || "";
    select.addEventListener("change", async function () {
      var to = select.value;
      select.blur();
      if (to === "+") {
        select.value = folders.of[row.id] || "";
        askName("", row.id);
        return;
      }
      await changeFolders(function (next) { put(next.of, row.id, to); });
    });
    return cell;
  }

  /* the ones not opened for longest come first, so a second press opens the next ones */
  function nextToOpen() {
    return shownRows.slice().sort(function (a, b) { return a.at - b.at; }).slice(0, OPEN_AT_ONCE);
  }

  function renderBar(members) {
    $("folder-bar").hidden = !folder;
    $("folder-empty").hidden = !folder || members.length > 0;
    if (!folder) return;
    var some = shownRows.length > OPEN_AT_ONCE;
    $("open-all").hidden = !shownRows.length;
    $("open-all").textContent = some ? "افتح أقدم " + OPEN_AT_ONCE + " زيارة" : shownRows.length === 1 ? "افتح صفحة المنافس" : "افتح صفحات الـ " + shownRows.length + " منافسين";
    $("open-hint").textContent = shownRows.length ? "كل صفحة بتفتح في تاب. انزل في كل واحدة لحد ما إعلاناتها تتحمّل، والتقرير تحت هيتحدّث لوحده." : "";
  }

  var opening = false;
  $("open-all").addEventListener("click", async function () {
    if (opening) return;
    opening = $("open-all").disabled = true;
    var rows = nextToOpen();
    for (var i = 0; i < rows.length; i++) {
      await chrome.tabs.create({ url: MLDInsights.advertiserUrl(rows[i].id, rows[i].filters), active: false });
      /* one after the other, the way a person opens them */
      if (i < rows.length - 1) await new Promise(function (resolve) { setTimeout(resolve, 1500); });
    }
    opening = $("open-all").disabled = false;
  });

  $("folder-form").addEventListener("submit", async function (event) {
    event.preventDefault();
    var name = $("folder-name").value.trim();
    if (!name) return $("folder-name").focus();
    var id = editing;
    var member = pendingFor;
    var target = id;
    await changeFolders(function (next) {
      var same = next.list.filter(function (item) { return item.name === name && item.id !== id; })[0];
      if (same) target = id || same.id;
      if (id) {
        next.list.forEach(function (item) { if (item.id === id && !same) item.name = name; });
      } else if (!same) {
        target = Date.now().toString(36);
        next.list.push({ id: target, name: name });
      }
      if (same && id) say("فيه فولدر تاني بالاسم ده.", true);
      if (member) put(next.of, member, target);
    });
    if (!member) folder = target;
    closeForm();
  });
  $("folder-cancel").addEventListener("click", closeForm);
  $("rename").addEventListener("click", function () { askName(folder); });

  var armed = null;
  function disarm() {
    clearTimeout(armed);
    armed = null;
    $("remove").textContent = "امسح الفولدر";
  }
  disarm();
  $("remove").addEventListener("click", async function () {
    if (!armed) {
      $("remove").textContent = "متأكد؟ المنافسين هيفضلوا محفوظين";
      armed = setTimeout(disarm, 4000);
      return;
    }
    disarm();
    var gone = folder;
    folder = ALL;
    await changeFolders(function (next) {
      next.list = next.list.filter(function (item) { return item.id !== gone; });
      Object.keys(next.of).forEach(function (id) { if (next.of[id] === gone) delete next.of[id]; });
    });
    refresh();
  });

  /* ---------- Report of one folder ---------- */

  function offerName(key) { return MLDAnalysis.OFFER_NAMES[key] || key; }
  function names(keys, nameOf) { return keys.map(nameOf || String).join("، "); }
  function landingName(key) { return { whatsapp: "واتساب", messenger: "ماسنجر" }[key] || key; }

  function part(title) {
    var box = $("report").appendChild(el("section", "part"));
    box.appendChild(el("h3", "", title));
    return box;
  }

  function adLink(item, about) {
    var line = el("li");
    var link = line.appendChild(el("a", "", item.text || "إعلان من غير نص"));
    link.href = MLD.libraryUrl(item.id);
    link.target = "_blank";
    link.rel = "noopener";
    link.dir = "auto";
    if (about) line.appendChild(el("span", "", about));
    return line;
  }

  function editText(row) {
    var from = names(row.prices.from), to = names(row.prices.to);
    return [
      from && to ? "السعر كان " + from + "، وبقى " + to : to ? "سعر اتكتب: " + to : from ? "سعر اتشال: " + from : "",
      row.offers.added.length ? "عرض جديد: " + names(row.offers.added, offerName) : "",
      row.offers.removed.length ? "عرض اتشال: " + names(row.offers.removed, offerName) : "",
      row.landings.added.length || row.landings.removed.length ? "اللاندنج اتغيّرت" : "",
    ].filter(Boolean).join(" · ");
  }

  function ranText(item) {
    if (!item.ran) return "";
    return (item.ran.exact ? "اشتغل " : "اشتغل على الأقل ") + item.ran.days + " يوم";
  }

  function addAds(box, title, rows, about) {
    if (!rows.length) return;
    box.appendChild(el("h5", "", title + " (" + rows.length + ")"));
    var list = box.appendChild(el("ul"));
    rows.slice(0, 5).forEach(function (item) { list.appendChild(adLink(item, about(item))); });
    if (rows.length > 5) list.appendChild(el("li", "more", "و" + (rows.length - 5) + " كمان. افتح صفحته ودوس «إيه اتغيّر» تشوفهم كلهم."));
  }

  function addLine(box, title, text) {
    if (!text) return;
    var line = box.appendChild(el("p"));
    line.appendChild(el("b", "", title + ": "));
    line.appendChild(el("bdi", "", text));
  }

  function newsBlock(news) {
    var box = el("article");
    var head = box.appendChild(el("h4"));
    head.appendChild(el("bdi", "", news.name));
    var c = news.changes;
    box.appendChild(el("p", "when", {
      first: "دي أول زيارة بالفلاتر دي. اللي اتغيّر هيظهر من الزيارة الجاية.",
      quiet: "آخر مرة اتفتح ماكانش عنده ولا إعلان بالفلاتر دي. كان عنده يوم " + when(news.at) + ".",
      hidden: "ميتا ماعرضتش إعلاناته آخر مرة، فمش هنقول إن حاجة وقفت." +
        (news.before ? " آخر مرة ظهرت كانت يوم " + when(news.at) + "، وكان الشغال منها " + news.before + ". مش محسوبين في أرقام التقرير." : ""),
      same: "مفيش تغيير ظاهر بين " + when(news.since) + " و" + when(news.at) + ".",
      news: "من " + when(news.since) + " لـ " + when(news.at),
    }[news.state]));
    if (news.waiting) box.appendChild(el("p", "when", news.waiting + " إعلان ماظهروش لسه. انزل في صفحته أكتر عشان نعرف وقفوا ولا لأ."));
    if (news.state !== "news") return box;
    var start = function (item) { return item.start ? "بدأ " + when(item.start) : ""; };
    addAds(box, "إعلانات جديدة", c.fresh, start);
    addAds(box, "اتعدّلت", c.edited, editText);
    addAds(box, "وصلت لـ 30 يوم", c.reached30, function (item) { return item.ran ? "شغال من " + item.ran.days + " يوم" : ""; });
    addAds(box, "وقفت", c.stopped, ranText);
    addAds(box, "غالبًا وقفت", c.missing, ranText);
    if (c.comparable) {
      var keys = function (rows) { return rows.map(function (row) { return row.key; }); };
      addLine(box, "أسعار ظهرت جديد", names(keys(c.wording.prices.added)));
      addLine(box, "أسعار اختفت", names(keys(c.wording.prices.gone)));
      addLine(box, "عروض ظهرت جديد", names(keys(c.wording.offers.added), offerName));
      addLine(box, "عروض اختفت", names(keys(c.wording.offers.gone), offerName));
    }
    addLine(box, "لاندنج جديدة", names(c.landings, landingName));
    return box;
  }

  function addTable(box, titles, rows) {
    var wrap = box.appendChild(el("div", "wrap"));
    var table = wrap.appendChild(el("table"));
    var head = table.appendChild(el("thead")).appendChild(el("tr"));
    titles.forEach(function (title) { head.appendChild(el("th", "", title)).scope = "col"; });
    var body = table.appendChild(el("tbody"));
    rows.forEach(function (row) {
      var line = body.appendChild(el("tr"));
      row.forEach(function (value, at) {
        var cell = line.appendChild(el(at ? "td" : "th"));
        if (!at) cell.scope = "row";
        if (value && value.nodeType) cell.appendChild(value);
        else cell.appendChild(el("bdi", "", String(value)));
      });
    });
  }

  function quoteCell(quotes) {
    if (!quotes.length) return "–";
    var box = el("div", "quotes");
    quotes.forEach(function (quote) { box.appendChild(quoteLink(quote)); });
    return box;
  }

  function yellow(count) {
    var mark = el("b", "", String(count));
    if (count) mark.dataset.long = "1";
    return mark;
  }

  function renderReport(memories) {
    var box = $("report");
    box.textContent = "";
    box.hidden = !folder || !memories.length;
    if (box.hidden) return;
    var name = folders.list.filter(function (item) { return item.id === folder; })[0].name;
    var data = MLDReport.build(memories, MLD.daysRunning);
    var title = box.appendChild(el("h2", "", "تقرير "));
    title.id = "report-title";
    title.appendChild(el("bdi", "", name));
    var isToday = function (at) { return new Date(at).toDateString() === new Date().toDateString(); };
    var opened = data.news.filter(function (item) { return isToday(item.opened); });
    /* opened today, and Meta showed none of the ads */
    var dark = opened.filter(function (item) { return item.state === "hidden" || (item.state !== "quiet" && !isToday(item.at)); }).length;
    box.appendChild(el("p", "when", "اتفتح النهارده " + opened.length + " من " + memories.length + (dark ? "، ومنهم " + dark + " ميتا ماعرضتش إعلاناته" : "") + ". التقرير من الإعلانات اللي اتحمّلت قدامك بس، وكل منافس بيتقارن بالزيارة اللي قبلها."));

    var sums = box.appendChild(el("dl"));
    [["شغال", data.total.active], ["عدّى 30 يوم", data.total.long, true], ["جديد", data.total.fresh], ["اتعدّل", data.total.edited], ["وصل 30 يوم", data.total.reached30], ["وقف", data.total.stopped], ["غالبًا وقف", data.total.missing]].forEach(function (pair) {
      var cell = sums.appendChild(el("div"));
      cell.appendChild(el("dt", "", pair[0]));
      var value = cell.appendChild(el("dd", "", String(pair[1])));
      if (pair[2] && pair[1]) value.dataset.long = "1";
    });

    var news = part("إيه اتغيّر عند كل منافس");
    data.news.forEach(function (item) { news.appendChild(newsBlock(item)); });

    var many = data.shown;
    var who = function (row) { return names(row.who); };
    var longest = function (row) { return row.longest ? row.longest + " يوم" : "–"; };
    var prices = part("الأسعار في الفولدر");
    if (data.prices.length) addTable(prices, ["السعر", "كاتب إيه بالظبط", "مين كاتبه", "إعلانات شغالة", "عدّى 30 يوم", "أطولهم"], data.prices.slice(0, 15).map(function (row) { return [row.key, quoteCell(row.quotes), who(row), row.ads, yellow(row.long), longest(row)]; }));
    else prices.appendChild(el("p", "", "مالقيناش سعر مكتوب في نص الإعلانات الشغالة."));
    if (data.prices.length > 15) prices.appendChild(el("p", "when", "وأسعار تانية: " + (data.prices.length - 15)));

    var offers = part("بيبيعوا بإيه");
    if (data.offers.length) addTable(offers, ["العرض", "كام منافس", "مين", "إعلانات شغالة", "عدّى 30 يوم"], data.offers.map(function (row) { return [offerName(row.key), row.who.length + " من " + many, who(row), row.ads, yellow(row.long)]; }));
    else offers.appendChild(el("p", "", "مفيش عرض واضح في نص الإعلانات الشغالة."));

    var formats = part("فيديو ولا صورة");
    if (data.formats.list.length) addTable(formats, ["النوع", "إعلانات شغالة", "عدّى 30 يوم", "أطولهم"], data.formats.list.map(function (row) { return [row.key === "video" ? "فيديو" : "صورة", row.ads, yellow(row.long), longest(row)]; }));
    if (data.formats.unknown) formats.appendChild(el("p", "when", "النوع مش متسجّل لـ " + data.formats.unknown + " إعلان. افتح صفحة المنافس تاني وهيتسجّل."));

    var top = part("أكتر إعلانات مكمّلة");
    if (data.longest.length) {
      var list = top.appendChild(el("ul"));
      data.longest.slice(0, 10).forEach(function (item) { list.appendChild(adLink(item, item.name + " · شغال من " + item.days + " يوم")); });
    } else top.appendChild(el("p", "", "مفيش إعلان شغال عدّى 30 يوم في اللي اتحمّل."));
  }

  function render(stored) {
    folders = MLDInsights.cleanFolders(stored.mldFolders);
    var rows = MLDInsights.toBackup(stored, 0).advertisers
      .map(function (memory) { return MLDInsights.summary(memory, MLD.daysRunning); })
      .sort(function (a, b) { return b.at - a.at; });
    $("rows").textContent = "";
    $("empty").hidden = rows.length > 0;
    $("scroller").hidden = $("note").hidden = !rows.length;
    $("save").disabled = !rows.length;
    renderFolders(rows);
    var members = rows.filter(function (row) { return !folder || folders.of[row.id] === folder; });
    $("scroller").hidden = $("note").hidden = !members.length;
    addScopes(members);
    shownRows = members.filter(function (row) { return !scope || row.filters === scope; });
    renderBar(members);
    renderReport(shownRows.map(function (row) { return stored["mem:" + row.id]; }));
    shownRows.forEach(function (row) {
      var line = el("tr");
      var head = el("th");
      head.scope = "row";
      var open = el("button", "", row.name);
      open.type = "button";
      open.dir = "auto";
      open.title = "افتح صفحته في المكتبة";
      open.addEventListener("click", function () { openAdvertiser(row); });
      head.appendChild(open);
      var seen = row.all && row.seen >= row.count ? "شفت كل إعلاناته: " + row.seen : row.count > row.seen ? "شفت " + row.seen + " من " + row.count + " إعلان" : "شفت " + row.seen + " إعلان";
      head.appendChild(el("span", "", seen));
      head.appendChild(el("span", "filters", filterText(row.filters)));
      line.appendChild(head);
      line.appendChild(el("td", "num", String(row.active)));
      var long = line.appendChild(el("td", "num"));
      var mark = long.appendChild(el("b", "", String(row.long)));
      if (row.long) mark.dataset.long = "1";
      line.appendChild(el("td", "num", row.longest ? row.longest + " يوم" : "–"));
      addQuotes(line.appendChild(wordingCell(row, row.prices, function (key) { return key; }, "مش مكتوبة في النص")), row, stored["mem:" + row.id]);
      line.appendChild(wordingCell(row, row.offers, function (key) { return MLDAnalysis.OFFER_NAMES[key] || key; }, "مفيش عرض واضح"));
      line.appendChild(el("td", "date", when(row.at)));
      line.appendChild(folderCell(row));
      $("rows").appendChild(line);
    });
  }

  async function refresh() {
    render(await chrome.storage.local.get(null));
  }

  /* open tabs save often: draw once for a burst, and never under an open list */
  var later = null;
  function refreshSoon() {
    clearTimeout(later);
    later = setTimeout(function () {
      if (document.activeElement && document.activeElement.matches("#rows select, #scope")) return refreshSoon();
      refresh();
    }, 250);
  }

  $("scope").addEventListener("change", function () {
    scope = $("scope").value;
    refresh();
  });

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
    var text = await file.text();
    var add = MLDInsights.fromBackup(text);
    if (!add || !add.length) {
      say("الملف ده مش نسخة من ذاكرة الإضافة. مفيش حاجة اتغيّرت.", true);
      return;
    }
    try {
      var stored = await chrome.storage.local.get(add.map(function (memory) { return "mem:" + memory.id; }).concat("mldFolders"));
      var patch = { mldRestored: Date.now(), mldFolders: MLDInsights.mergeFolders(stored.mldFolders, MLDInsights.foldersFromBackup(text)) };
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

  chrome.storage.onChanged.addListener(refreshSoon);
  refresh();
})();
