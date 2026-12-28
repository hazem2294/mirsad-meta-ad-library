(function () {
  var words = {
    open: "افتح مكتبة الإعلانات",
    compare: "المنافسين والفولدرات · نسخة احتياطية",
    recent: "آخر التنزيلات",
    followed: "معلنين فتحت صفحتهم",
    forget: "امسح ذاكرة {name}",
    sure: "تمسحه؟",
    empty: "لسه مفيش تنزيلات. افتح المكتبة واضغط تنزيل على أي إعلان.",
    legend: "إعلان شغال من 30 يوم أو أكتر",
    folder: "الملفات بتنزل في فولدر MetaAdLibrary جوه التنزيلات",
    video: "فيديو",
    image: "صورة",
    file: "ملف",
  };

  document.querySelectorAll("[data-t]").forEach(function (node) {
    node.textContent = words[node.getAttribute("data-t")];
  });

  function timeAgo(at) {
    var minutes = Math.max(0, Math.floor((Date.now() - Number(at || 0)) / 60000));
    var format = new Intl.RelativeTimeFormat("ar-u-nu-latn", { numeric: "auto" });
    if (minutes < 60) return format.format(-minutes, "minute");
    if (minutes < 1440) return format.format(-Math.floor(minutes / 60), "hour");
    return format.format(-Math.floor(minutes / 1440), "day");
  }

  document.getElementById("open-library").addEventListener("click", function () {
    chrome.tabs.create({ url: "https://www.facebook.com/ads/library/" });
  });

  document.getElementById("compare").addEventListener("click", function () {
    chrome.tabs.create({ url: chrome.runtime.getURL("compare.html") });
  });

  function closeIcon() {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("aria-hidden", "true");
    var path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M3.5 3.5l9 9M12.5 3.5l-9 9");
    svg.appendChild(path);
    return svg;
  }

  function showAdvertisers() {
    chrome.storage.local.get(null, function (stored) {
      var saved = Object.keys(stored)
        .filter(function (key) {
          return key.indexOf("mem:") === 0 && stored[key].cur;
        })
        .map(function (key) {
          return stored[key];
        })
        .sort(function (a, b) {
          return b.cur.last - a.cur.last;
        });
      var list = document.getElementById("advertisers");
      list.textContent = "";
      document.getElementById("followed").hidden = !saved.length;
      saved.forEach(function (item) {
        var label = item.name || item.id;
        var row = document.createElement("li");
        var open = document.createElement("button");
        open.type = "button";
        open.className = "open";
        var name = document.createElement("b");
        name.dir = "auto";
        name.textContent = label;
        var when = document.createElement("span");
        when.textContent = timeAgo(item.cur.last);
        open.appendChild(name);
        open.appendChild(when);
        /* same filters as last time, so the comparison is fair */
        open.addEventListener("click", function () {
          chrome.tabs.create({ url: MLDInsights.advertiserUrl(item.id, item.cur.filters) });
        });
        var forget = document.createElement("button");
        forget.type = "button";
        forget.className = "forget";
        forget.title = words.forget.replace("{name}", label);
        forget.setAttribute("aria-label", forget.title);
        forget.appendChild(closeIcon());
        /* months of memory go with it, so the first press only asks */
        forget.addEventListener("click", function () {
          if (!forget.dataset.sure) {
            forget.dataset.sure = "1";
            forget.textContent = words.sure;
            setTimeout(function () {
              delete forget.dataset.sure;
              forget.textContent = "";
              forget.appendChild(closeIcon());
            }, 4000);
            return;
          }
          chrome.storage.local.remove("mem:" + item.id, showAdvertisers);
        });
        row.appendChild(open);
        row.appendChild(forget);
        list.appendChild(row);
      });
    });
  }
  showAdvertisers();

  chrome.runtime.sendMessage({ type: "mld-recent" }, function (response) {
    var recent = chrome.runtime.lastError || !response ? [] : response.recent || [];
    var list = document.getElementById("recent");
    recent.slice(0, 5).forEach(function (item) {
      var row = document.createElement("li");
      var name = document.createElement("b");
      name.dir = "auto";
      name.textContent = item.advertiser || words.file;
      var meta = document.createElement("span");
      meta.textContent = (words[item.kind] || words.file) + " · " + timeAgo(item.at);
      row.appendChild(name);
      row.appendChild(meta);
      list.appendChild(row);
    });
    document.getElementById("empty").hidden = recent.length > 0;
  });
})();
