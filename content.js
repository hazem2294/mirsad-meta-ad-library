/* global MLD, MLDInsights, MLDAnalysis, chrome */
(function () {
  if (window.__MLD_CONTENT__) return;
  window.__MLD_CONTENT__ = true;

  /* The interface is always Arabic. Page text is still read in Arabic and English. */
  var STRINGS = {
    days: "يوم",
    daysStopped: "يوم · واقف",
    stopped: "واقف",
    ad: "إعلان",
    unknownDays: "مدة غير معروفة",
    longTitle: "شغال من {n} يوم",
    stoppedTitle: "واقف، اشتغل {n} يوم",
    download: "تنزيل",
    landing: "اللاندنج",
    advertiser: "المعلن",
    ads: "إعلان",
    long: "عدّوا 30 يوم",
    downloadAll: "تنزيل الكل",
    advertisers: "المعلنين",
    sheet: "تصدير شيت",
    longOnly: "اللي عدّى 30 يوم بس",
    close: "قفل",
    back: "رجوع",
    adsOnPage: "إعلانات في الصفحة",
    avg: "متوسط المدة",
    longActive: "شغالة من 30 يوم أو أكتر",
    formats: "فيديو / صورة / الاتنين",
    longest: "أطول إعلان مدة",
    pageAds: "افتح صفحته وحلّلها",
    saved: "بدأ تنزيل {n} ملف",
    bulkDone: "بدأ تنزيل {ok} من {n} إعلان",
    progress: "بينزّل {i} من {n}",
    busy: "فيه تنزيل شغال دلوقتي",
    noMedia: "مفيش صورة أو فيديو ينفع يتنزّل في الإعلان ده",
    noAds: "لسه مفيش إعلانات. انزل في الصفحة شوية وجرّب تاني",
    noLanding: "الإعلان ده مالوش لينك لاندنج",
    filesFailed: "{n} ملف مانزلش من {total}. حدّث الصفحة وجرّب تاني",
    failed: "التنزيل مانفعش. حدّث الصفحة وجرّب تاني",
    csv: "ملف CSV نزل. في الشيت اللي اتفتح: File ثم Import",
    reload: "الإضافة اتحدّثت. اعمل refresh للصفحة",
    daysNew: "يوم · جديد",
    changes: "إيه اتغيّر",
    since: "من آخر زيارة، {date}",
    firstVisit: "دي أول زيارة محفوظة للمعلن ده. انزل في الصفحة عشان إعلاناته تتسجّل، والمرة الجاية هتلاقي هنا إيه اتغيّر.",
    noChanges: "مفيش تغيير ظاهر لحد دلوقتي. انزل في الصفحة عشان باقي الإعلانات تتقارن.",
    fresh: "إعلانات جديدة",
    stoppedNow: "وقفت",
    missing: "ماظهرتش لحد دلوقتي",
    missingNote: "كانت شغالة المرة اللي فاتت. ممكن تكون وقفت، أو محتاجة تنزل أكتر في الصفحة.",
    withheld: "ميتا بتقول إن المعلن ده عنده {count} إعلان، بس مش عارضاهم دلوقتي. مانقدرش نقول إنهم وقفوا. جرّب تاني بعدين.",
    analysis: "تحليل",
    basisAll: "محسوب على كل الإعلانات ({n}).",
    basisPart: "محسوب على {n} من {count} إعلان. انزل في الصفحة والأرقام هتكمّل لوحدها.",
    basisSome: "محسوب على {n} إعلان، وفيه لسه. انزل في الصفحة والأرقام هتكمّل لوحدها.",
    activeOnly: "الصفحة عارضة الشغال بس، فاللي اتقفل قبل كده مش محسوب.",
    launches: "بدأ إعلانات امتى",
    weekOf: "أسبوع {date}",
    olderAds: "أقدم من كده: {n}",
    ages: "شغالة من امتى",
    young: "أقل من 7 أيام",
    mid: "من 7 لـ 29 يوم",
    longAge: "30 يوم أو أكتر",
    stoppedAds: "واقفة",
    prices: "الأسعار المكتوبة",
    was: "بدل {n}",
    noPrices: "مفيش سعر مكتوب في نص الإعلانات. ممكن يكون جوه الصورة أو الفيديو.",
    morePrices: "وأسعار تانية: {n}",
    offers: "بيبيع بإيه",
    noOffers: "مفيش عرض واضح في نص الإعلانات.",
    ideas: "الأفكار",
    ideasNote: "الإعلانات اللي بتبدأ بنفس الكلام محسوبة فكرة واحدة.",
    moreIdeas: "وأفكار تانية: {n}",
    noCopy: "من غير نص ثابت: {n}",
    longestDays: "أطولهم {n} يوم",
    video: "فيديو",
    image: "صورة",
    formatTitle: "فيديو ولا صورة",
    chooseAdvertiser: "التحليل و«إيه اتغيّر» بيشتغلوا على معلن واحد. اختار معلن، وبعدها دوس «افتح صفحته وحلّلها».",
    tapHint: "دوس على أي سطر عشان تشوف إعلاناته في الصفحة.",
    pickCount: "{n} إعلان",
    pickAt: "{i} من {n}",
    pickFolded: "{n} منهم ميتا مجمّعاهم جوه كارت تاني",
    pickNext: "التالي",
    pickPrev: "السابق",
    pickClear: "رجّع الكل",
    pickNone: "الإعلانات دي مالهاش كارت ظاهر في الصفحة دلوقتي",
    downloadPick: "تنزيل الـ {n}",
    compare: "قارن بالمنافسين",
    newPrices: "أسعار ظهرت جديد",
    newOffers: "عروض ظهرت جديد",
    newWordingNote: "مكتوبة في إعلانات جديدة أو اتعدّلت، ومش في أي إعلان أقدم شفته.",
    gonePrices: "أسعار اختفت من الإعلانات الشغالة",
    goneOffers: "عروض اختفت من الإعلانات الشغالة",
    inFresh: "في {n} إعلان",
    wasIn: "كان في {n} إعلان",
    wordingStarts: "الأسعار والعروض بدأت تتسجّل من الزيارة دي. من الزيارة الجاية هتلاقي هنا اللي اتغيّر فيها.",
    otherFilters: "الفلاتر مختلفة عن آخر زيارة، فمش هنقدر نقول إيه اللي ماظهرش.",
    newLandings: "لاندنج جديدة",
    landings: "الإعلانات رايحة فين",
    noLink: "من غير لينك",
    active: "شغال",
    whatsapp: "واتساب",
    messenger: "ماسنجر",
    noText: "إعلان من غير نص",
    gone: "غالبًا وقفت",
    unlisted: "ماظهرتش في القايمة",
    unlistedNote: "كانت شغالة المرة اللي فاتت. القايمة خلصت على {n} من {count} إعلان، فممكن تكون وقفت، أو من اللي ميتا ماعرضتهمش.",
    unreadable: "مش قادرين نقرا إعلانات الصفحة دي، فمش هنقول إن حاجة وقفت. حدّث الصفحة وجرّب تاني.",
    edited: "إعلانات اتعدّلت",
    editedNote: "نفس الإعلان، بس اتغيّر فيه السعر أو العرض أو اللاندنج.",
    priceWas: "السعر كان {a}، وبقى {b}",
    priceNew: "سعر اتكتب: {b}",
    priceGone: "سعر اتشال: {a}",
    offerNew: "عرض جديد: {b}",
    offerGone: "عرض اتشال: {a}",
    landingChanged: "اللاندنج اتغيّرت",
    reached30: "وصلت لـ 30 يوم من آخر زيارة",
    reached30Note: "كانت أقل من 30 يوم المرة اللي فاتت، ولسه شغالة.",
    holdActive: "شغال {n}",
    holdLong: "عدّى 30 يوم {n}",
    holdLongest: "أطولهم {n} يوم",
    holdNone: "مفيش شغال",
    goneNote: "كانت شغالة المرة اللي فاتت، ومش موجودة دلوقتي مع إن القايمة اتحمّلت كلها.",
    modeLabel: "التحليل على أنهي إعلانات",
    modeAll: "كل الإعلانات",
    modeLong: "عدّى 30 يوم بس",
    basisLong: "محسوب على اللي شغال وعدّى 30 يوم بس: {m} من {n} إعلان.",
    basisLongPart: "محسوب على اللي شغال وعدّى 30 يوم بس: {m}، من {n} إعلان اتحمّلوا من {count}. انزل في الصفحة والأرقام هتكمّل لوحدها.",
    basisLongSome: "محسوب على اللي شغال وعدّى 30 يوم بس: {m}، من {n} إعلان اتحمّلوا، وفيه لسه. انزل في الصفحة والأرقام هتكمّل لوحدها.",
    noLong: "مفيش إعلان شغال وعدّى 30 يوم في الإعلانات اللي اتحمّلت.",
    ranExact: "اشتغل {n} يوم",
    ranAtLeast: "اشتغل على الأقل {n} يوم",
    showFresh: "اعرضهم في الصفحة",
    landingPick: "اعرض إعلانات {name} في الصفحة: {n} إعلان",
    landingOpen: "افتح اللينك {name}",
  };

  var ICONS = {
    analysis: "M2.5 13.5h11M4.5 13V8.5M8 13V3M11.5 13V6",
    download: "M8 2v8M4.5 7 8 10.5 11.5 7M2.5 13.5h11",
    landing: "M6.5 3.5h-4v10h10v-4M9 2.5h4.5V7M13 3 7 9",
    advertiser: "M2.5 13.5v-7M13.5 13.5v-7M1.5 6.5 3 2.5h10l1.5 4zM2.5 13.5h11M6.5 13.5V10h3v3.5",
    sheet: "M2.5 2.5h11v11h-11zM2.5 6.5h11M2.5 10h11M7 6.5v7",
    close: "M3.5 3.5l9 9M12.5 3.5l-9 9",
    back: "M10 3 5 8l5 5",
    prev: "M4 10l4-4 4 4",
    next: "M4 6l4 4 4-4",
    changes: "M2.5 5.5h10M9.5 2.5l3 3-3 3M13.5 10.5h-10M6.5 7.5l-3 3 3 3",
  };

  var adsById = {};
  var pageIds = {};
  /* every ad Meta sent for this search, including ones folded under another card */
  var sentIds = {};
  /* Meta's own result list: how many ads came, the total, and whether more is to come */
  var results = noResults();
  /* when each ad last arrived from Meta or was read from its card */
  var seenAt = {};
  var toolbars = {};
  var rootByText = new WeakMap();
  var staleRoots = new WeakSet();
  var staleUntil = 0;
  var searchKey = "";
  var longOnly = false;
  var busy = false;
  var ui = null;
  var memory = null;
  var memoryFor = "";
  var memorySearch = "";
  var diff = null;
  var freshIds = {};
  var saveTimer = null;
  /* the last write to storage, so that a read can wait for it */
  var saving = Promise.resolve();
  /* the ads behind one line of the analysis: {label, test, ids, at} */
  var pick = null;

  /* counted: Meta gave a total. unread: it sent results we could not read. */
  function noResults() {
    return { ads: 0, seen: {}, count: 0, more: null, counted: false, unread: false };
  }

  function t(key, values) {
    var text = STRINGS[key] || key;
    Object.keys(values || {}).forEach(function (name) {
      text = text.replace("{" + name + "}", String(values[name]));
    });
    return text;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function icon(name) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("class", "mld-icon" + (name === "back" || name === "landing" ? " mld-icon-flip" : ""));
    svg.setAttribute("aria-hidden", "true");
    var path = document.createElementNS(ns, "path");
    path.setAttribute("d", ICONS[name]);
    svg.appendChild(path);
    return svg;
  }

  function cell(label, iconName, onClick, className) {
    var button = el("button", "mld-cell" + (className ? " " + className : ""));
    button.type = "button";
    if (iconName) button.appendChild(icon(iconName));
    button.appendChild(el("span", "", label));
    button.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      onClick(button);
    });
    return button;
  }

  function send(message) {
    return new Promise(function (resolve) {
      try {
        chrome.runtime.sendMessage(message, function (response) {
          if (chrome.runtime.lastError) {
            resolve({ ok: false, error: chrome.runtime.lastError.message });
            return;
          }
          resolve(response || { ok: false, error: "No response" });
        });
      } catch (e) {
        /* thrown when the extension was reloaded under an open tab */
        resolve({ ok: false, stale: true, error: String(e.message || e) });
      }
    });
  }

  var toastTimer = null;
  function toast(message, kind) {
    var host = document.querySelector(".mld-toast");
    if (!host) {
      host = el("div", "mld-toast");
      host.setAttribute("role", "status");
      document.documentElement.appendChild(host);
    }
    host.dir = "rtl";
    host.textContent = message;
    host.dataset.kind = kind || "ok";
    void host.offsetWidth;
    host.classList.add("mld-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      host.classList.remove("mld-show");
    }, 3600);
  }

  /* ---------- Ads ---------- */

  function remember(ad) {
    if (!ad || !ad.id) return;
    adsById[ad.id] = MLD.mergeAd(adsById[ad.id], ad);
    seenAt[ad.id] = Date.now();
  }

  function rememberSent(ad) {
    remember(ad);
    if (ad && ad.id) sentIds[ad.id] = true;
  }

  function rememberResults(search) {
    if (!search) return;
    search.ids.forEach(function (id) {
      if (results.seen[id]) return;
      results.seen[id] = true;
      results.ads += 1;
    });
    if (search.counted !== false) results.counted = true;
    if (search.unread) results.unread = true;
    if (search.count) results.count = search.count;
    if (search.more !== null) results.more = search.more;
  }

  function allLoaded() {
    return results.counted && !results.unread && MLDInsights.listComplete(results.ads, results.count, results.more);
  }

  function everyAdArrived() {
    return allLoaded() && MLDInsights.listExact(results.ads, results.count, results.more);
  }

  function memoryAds(shown) {
    var folded = Object.keys(sentIds).filter(function (id) {
      return !pageIds[id] && adsById[id] && adsById[id].pageId === memory.id;
    });
    return shown.concat(folded.map(function (id) { return adsById[id]; }));
  }

  function pageAds() {
    return Object.keys(pageIds)
      .map(function (id) {
        return adsById[id];
      })
      .filter(Boolean);
  }

  function allAds() {
    return memory ? memoryAds(pageAds()) : pageAds();
  }

  function selectedAds() {
    if (pick) return allAds().filter(pick.test);
    return pageAds().filter(function (ad) {
      return !longOnly || ad.isWinner;
    });
  }

  function mediaOf(ad) {
    return (ad.media || []).filter(function (item) {
      return item.url && item.url.indexOf("blob:") !== 0 && !MLD.isStreamUrl(item.url);
    });
  }

  /* The first batch of ads is embedded in the page, not fetched. */
  var readScripts = new WeakSet();
  function readEmbeddedAds() {
    document.querySelectorAll('script[type="application/json"]').forEach(function (script) {
      if (readScripts.has(script)) return;
      readScripts.add(script);
      var text = script.textContent || "";
      if (text.indexOf("ad_archive_id") === -1 && text.indexOf("search_results_connection") === -1) return;
      MLD.adsFromPayload(text).forEach(rememberSent);
      rememberResults(MLD.searchFromPayload(text));
    });
  }

  function ownUi(node) {
    var element = node && (node.nodeType === 1 ? node : node.parentElement);
    return Boolean(element && element.closest && element.closest(".mld-toolbar, .mld-bar, .mld-toast"));
  }

  function scrapeMedia(root) {
    var media = [];
    root.querySelectorAll("video, video source").forEach(function (node) {
      var url = node.currentSrc || node.src;
      if (url) media.push({ video_hd_url: url });
    });
    if (media.length) return { videos: media, images: [] };
    root.querySelectorAll("img").forEach(function (img) {
      var width = img.naturalWidth || img.width || 0;
      var height = img.naturalHeight || img.height || 0;
      if (width < 120 || height < 120) return;
      var url = img.currentSrc || img.src;
      if (url && url.indexOf("data:") !== 0) media.push({ original_image_url: url });
    });
    return { videos: [], images: media };
  }

  function scrapeLink(root) {
    var links = root.querySelectorAll("a[href]");
    for (var i = 0; i < links.length; i++) {
      var href = MLD.unwrapFacebookLink(links[i].href);
      if (href && /^https?:/i.test(href)) return href;
    }
    return "";
  }

  function scrapeCta(root) {
    var buttons = root.querySelectorAll('a[role="button"], div[role="button"]');
    for (var i = 0; i < buttons.length; i++) {
      var text = MLD.cleanCopy(buttons[i].textContent);
      if (MLD.isCta(text)) return MLD.humanizeCta(text);
    }
    return "";
  }

  /* Only a fallback: used for a card whose data never arrived. */
  function scrapeCard(root, id) {
    var lines = [];
    Array.prototype.forEach.call(root.children, function (child) {
      if (!ownUi(child)) lines.push(child.innerText || "");
    });
    var text = lines.join("\n");
    var nameNode = root.querySelector('a[href*="facebook.com/"]');
    var pageName = nameNode ? (nameNode.textContent || "").trim() : "";
    var copy = MLD.parseCardCopy(text, pageName);
    var dates = MLD.parseDates(text);
    var status = MLD.parseStatus(text);
    var media = scrapeMedia(root);
    var raw = {
      ad_archive_id: id,
      page_name: pageName,
      start_date: dates.start ? Math.floor(dates.start / 1000) : 0,
      end_date: dates.end ? Math.floor(dates.end / 1000) : 0,
      snapshot: {
        page_name: pageName,
        body: { text: copy.body },
        title: copy.title,
        cta_text: scrapeCta(root) || copy.cta,
        link_url: scrapeLink(root),
        images: media.images,
        videos: media.videos,
      },
    };
    if (status) raw.is_active = status === "Active";
    return MLD.normalizeAd(raw, "dom");
  }

  function countIds(node) {
    var text = node.textContent || "";
    var found = text.match(/(?:Library ID|معر\S{0,3}ف المكتبة)\s*:/gi);
    return found ? found.length : 0;
  }

  function cardRoot(textNode) {
    var node = textNode.parentElement;
    var best = null;
    while (node && node !== document.body) {
      if (countIds(node) > 1) break;
      best = node;
      node = node.parentElement;
    }
    if (!best) return null;
    /* a lone ad (dialog or single result) has no second ID to stop the climb */
    if (node === document.body) return loneCard(textNode);
    /* step in from the grid slot to the visible card */
    while (best.children.length === 1 && best.firstElementChild.contains(textNode)) {
      var inner = best.firstElementChild;
      if (inner.children.length < 1) break;
      best = inner;
    }
    return best.offsetWidth > 900 ? loneCard(textNode) : best;
  }

  /* The card itself is the first box with a border around the ID. The dialog and page
     wrappers around it have none. No such box: better no strip than one on the page. */
  function loneCard(textNode) {
    for (var node = textNode.parentElement; node && node !== document.body; node = node.parentElement) {
      if (node.getAttribute("role") === "dialog") return null;
      if (node.offsetWidth >= 200 && node.offsetWidth <= 900 && parseFloat(getComputedStyle(node).borderTopWidth) > 0) return node;
    }
    return null;
  }

  function findCards() {
    var found = [];
    if (!document.body) return found;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      var node = walker.currentNode;
      var value = node.nodeValue || "";
      if (value.length < 14 || value.length > 80) continue;
      var id = MLD.parseLibraryId(value);
      if (!id || ownUi(node)) continue;
      var root = rootByText.get(node);
      if (!root || !root.isConnected || !root.contains(node)) {
        root = cardRoot(node);
        if (!root) continue;
        rootByText.set(node, root);
      }
      found.push({ id: id, root: root });
    }
    return found;
  }

  /* ---------- Actions ---------- */

  function fail(result) {
    toast(result && result.stale ? t("reload") : t("failed"), "err");
  }

  async function downloadAd(ad) {
    var media = mediaOf(ad);
    if (!media.length) return { ok: false, empty: true };
    var ids = [];
    for (var i = 0; i < media.length; i++) {
      var result = await send({
        type: "mld-download",
        url: media[i].url,
        filename: MLD.filenameFor(ad, media[i], i),
        advertiser: ad.pageName,
        adId: ad.id,
        kind: media[i].kind,
      });
      if (!result.ok) return Object.assign({ ids: ids }, result);
      ids.push(result.downloadId);
    }
    return { ok: true, count: media.length, ids: ids };
  }

  /* "Started" is not "saved": wait for the files and speak up only when some did not make it. */
  async function watchFiles(ids) {
    if (!ids.length) return;
    for (var i = 0; i < 90; i++) {
      await new Promise(function (resolve) { setTimeout(resolve, 2000); });
      var state = await send({ type: "mld-check", ids: ids });
      if (!state.ok) return;
      if (state.running && i < 89) continue;
      if (state.failed) toast(t("filesFailed", { n: state.failed, total: ids.length }), "err");
      return;
    }
  }

  async function downloadOne(id, button) {
    button.disabled = true;
    var result = await downloadAd(adsById[id]);
    button.disabled = false;
    watchFiles(result.ids || []);
    if (result.ok) toast(t("saved", { n: result.count }));
    else if (result.empty) toast(t("noMedia"), "err");
    else fail(result);
  }

  function allLabel() {
    return pick ? t("downloadPick", { n: Object.keys(pick.ids).length }) : t("downloadAll");
  }

  function setProgress(done, total) {
    ui.progress.hidden = !total;
    ui.all.disabled = Boolean(total);
    ui.all.lastChild.textContent = total ? t("progress", { i: done, n: total }) : allLabel();
    ui.progress.firstChild.style.transform = "scaleX(" + (total ? done / total : 0) + ")";
  }

  async function downloadMany(list) {
    if (busy) {
      toast(t("busy"));
      return;
    }
    var ads = list.filter(function (ad) {
      return mediaOf(ad).length;
    });
    if (!ads.length) {
      toast(t(list.length ? "noMedia" : "noAds"), "err");
      return;
    }
    var files = [];
    busy = true;
    var ok = 0;
    var last = null;
    setProgress(0, ads.length);
    for (var i = 0; i < ads.length; i++) {
      last = await downloadAd(ads[i]);
      files = files.concat(last.ids || []);
      if (last.ok) ok += 1;
      else if (last.stale) break;
      setProgress(i + 1, ads.length);
    }
    busy = false;
    setProgress(0, 0);
    watchFiles(files);
    if (ok) toast(t("bulkDone", { ok: ok, n: ads.length }));
    else fail(last);
  }

  async function exportSheet(ads) {
    if (!ads.length) {
      toast(t("noAds"), "err");
      return;
    }
    var result = await send({ type: "mld-csv", csv: MLD.adsToCsv(ads), filename: MLD.csvName(ads, Date.now()) });
    if (!result.ok) {
      fail(result);
      return;
    }
    window.open("https://sheets.google.com/create", "_blank", "noopener");
    toast(t("csv"));
  }

  function openUrl(link) {
    if (link && !/^[a-z][a-z0-9+.-]*:/i.test(link)) link = "https://" + link;
    if (link && /^https?:/i.test(link)) window.open(link, "_blank", "noopener");
    else toast(t("noLanding"), "err");
  }

  function openLanding(id) {
    openUrl(adsById[id] && adsById[id].link);
  }

  /* ---------- Memory of each advertiser ---------- */

  function memoryKey(pageId) {
    return "mem:" + pageId;
  }

  function openMemory() {
    var where = MLDInsights.parseSearch(location.search);
    var target = where.pageId ? where.pageId + "|" + where.filters : "";
    if (target === memoryFor) return;
    /* what was collected under the old search has not been written yet: write it now */
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveMemory();
    }
    var renamed = Boolean(memoryFor) && MLDInsights.sameSearch(memorySearch, location.search);
    memoryFor = target;
    memorySearch = location.search;
    memory = null;
    diff = null;
    freshIds = {};
    ui.changes.hidden = !target;
    /* on one advertiser's page the analysis replaces a list of one */
    ui.advertisers.hidden = Boolean(target);
    setText(ui.changeCount, "");
    if (!target) return;
    saving.then(function () {
      if (memoryFor !== target) return;
      try {
        chrome.storage.local.get(memoryKey(where.pageId), function (stored) {
          if (chrome.runtime.lastError || memoryFor !== target) return;
          memory = MLDInsights.openVisit(stored[memoryKey(where.pageId)], where.pageId, where.filters, Date.now(), renamed);
          scan();
        });
      } catch (e) {
        ui.changes.hidden = true;
      }
    });
  }

  function updateMemory(shown) {
    if (!memory) return;
    var ads = memoryAds(shown);
    /* No ads on the page: wait until Facebook has answered. A total above zero with an
       empty list means the ads are being withheld, not that they stopped. */
    if (!ads.length && (results.more === null || results.ads)) return;
    var unreadable = !ads.length && (results.unread || !results.counted);
    var withheld = !ads.length && !unreadable && (results.count > 0 || results.more);
    MLDInsights.record(memory, ads, Date.now(), MLDAnalysis.factsOf, seenAt);
    memory.cur.count = results.count;
    /* part: a new visit began in a tab that was already open, so its list is older than the visit */
    memory.cur.all = allLoaded() && !memory.cur.part;
    if (!ads.length && !withheld && !unreadable) memory.cur.empty = true;
    diff = MLDInsights.changes(memory, MLD.daysRunning);
    diff.unreadable = unreadable;
    if (unreadable) diff.missing = [];
    diff.withheld = withheld ? results.count || "" : null;
    diff.complete = diff.sameFilters && everyAdArrived() && !memory.cur.part;
    diff.ended = !diff.complete && allLoaded() && !memory.cur.part;
    freshIds = {};
    diff.fresh.forEach(function (row) {
      freshIds[row.id] = true;
    });
    Object.keys(toolbars).forEach(function (id) {
      var entry = toolbars[id];
      var bar = entry.root.querySelector(":scope > .mld-toolbar");
      if (!bar || bar.getAttribute("data-mld-id") !== id || !adsById[id]) return;
      updateToolbar(bar, adsById[id]);
      dimCard(entry.root, adsById[id]);
    });
    var count = diff.fresh.length + diff.stopped.length + diff.edited.length + diff.reached30.length + (diff.complete ? diff.missing.length : 0);
    setText(ui.changeCount, count ? String(count) : "");
    if (ui.view === "changes") showChanges(true);
    if (!saveTimer) saveTimer = setTimeout(saveMemory, 1200);
  }

  function saveMemory() {
    saving = new Promise(writeMemory);
    return saving;
  }

  /* The worker adds this to what is stored, so another tab on the same advertiser loses nothing. */
  function writeMemory(done) {
    saveTimer = null;
    if (!memory) return done();
    send({ type: "mld-save", memory: memory }).then(function (result) {
      /* stale: the extension was reloaded under an open tab; the next page load saves again */
      if (!result.ok && !result.stale) console.warn("MLD memory not saved:", result.error);
      done();
    });
  }

  /* ---------- Strip on each ad ---------- */

  function buildToolbar(id) {
    var bar = el("div", "mld-toolbar");
    bar.dir = "rtl";
    bar.setAttribute("data-mld-id", id);
    var stub = el("div", "mld-stub");
    stub.appendChild(el("b"));
    stub.appendChild(el("span"));
    bar.appendChild(stub);
    bar.appendChild(
      cell(t("download"), "download", function (button) {
        downloadOne(id, button);
      })
    );
    bar.appendChild(
      cell(t("landing"), "landing", function () {
        openLanding(id);
      })
    );
    bar.appendChild(
      cell(t("advertiser"), "advertiser", function () {
        var ad = adsById[id];
        var group = MLD.groupByAdvertiser(pageAds()).filter(function (item) {
          return ad.pageId ? item.pageId === ad.pageId : item.pageName === ad.pageName;
        })[0];
        showAdvertiser(group || MLD.advertiserPlaybook([ad]), false);
      })
    );
    return bar;
  }

  function updateToolbar(bar, ad) {
    var stopped = ad.status === "Inactive";
    var fresh = Boolean(freshIds[ad.id]) && !stopped;
    var state = ad.isWinner ? "long" : stopped ? "stopped" : fresh ? "fresh" : "new";
    var key = [state, ad.days, ad.startDate ? 1 : 0, fresh].join("|");
    if (bar.dataset.key === key) return;
    bar.dataset.key = key;
    var stub = bar.firstChild;
    var known = Boolean(ad.startDate) && (ad.days > 0 || !stopped);
    stub.dataset.state = state;
    stub.title = known ? t(stopped ? "stoppedTitle" : "longTitle", { n: ad.days }) : t("unknownDays");
    stub.firstChild.textContent = known ? String(ad.days) : "–";
    stub.lastChild.textContent = t(stopped ? "daysStopped" : fresh ? "daysNew" : "days");
  }

  function placeToolbar(card) {
    var ad = adsById[card.id];
    var entry = toolbars[card.id];
    var bar = card.root.querySelector(":scope > .mld-toolbar");
    if (bar && bar.getAttribute("data-mld-id") !== card.id) {
      bar.remove();
      bar = null;
    }
    if (!bar) {
      bar = buildToolbar(card.id);
      card.root.insertBefore(bar, card.root.firstChild);
    }
    if (!entry || entry.root !== card.root) toolbars[card.id] = { root: card.root };
    updateToolbar(bar, ad);
    dimCard(card.root, ad);
  }

  function dimCard(root, ad) {
    var dim = pick ? !pick.ids[ad.id] : longOnly && !ad.isWinner;
    if (root.classList.contains("mld-dim") !== dim) root.classList.toggle("mld-dim", dim);
  }

  /* ---------- Ads behind one number ---------- */

  function pickCards() {
    return Object.keys(pick.ids)
      .filter(function (id) { return pageIds[id] && toolbars[id] && toolbars[id].root.isConnected; })
      .sort(function (a, b) {
        return toolbars[a].root.compareDocumentPosition(toolbars[b].root) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
      });
  }

  function setPick(label, test) {
    pick = { label: label, test: test, ids: {}, at: "" };
    closeSheet();
    scan();
    if (pickCards().length) movePick(1);
    else toast(t("pickNone"), "err");
    ui.pick.focus({ preventScroll: true });
  }

  function clearPick() {
    if (!pick) return;
    pick = null;
    scan();
  }

  function movePick(step) {
    var cards = pickCards();
    if (!cards.length) return;
    var at = cards.indexOf(pick.at);
    pick.at = cards[at === -1 ? 0 : Math.min(cards.length - 1, Math.max(0, at + step))];
    var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    toolbars[pick.at].root.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
    showPick();
  }

  /* Ads that load later join in if they match. */
  function refreshPick() {
    if (!pick) return;
    pick.ids = {};
    allAds().filter(pick.test).forEach(function (ad) { pick.ids[ad.id] = true; });
  }

  function showPick() {
    ui.pick.hidden = !pick;
    ui.checkBox.hidden = Boolean(pick);
    if (!busy) setText(ui.all.lastChild, allLabel());
    if (!pick) return;
    var cards = pickCards();
    var at = cards.indexOf(pick.at);
    var total = Object.keys(pick.ids).length;
    setText(ui.pickLabel, pick.label);
    var folded = total - cards.length;
    setText(ui.pickCount, t("pickCount", { n: total }) + (folded ? " · " + t("pickFolded", { n: folded }) : ""));
    setText(ui.pickAt, cards.length ? t("pickAt", { i: at + 1, n: cards.length }) : "");
    ui.pickPrev.disabled = at <= 0;
    ui.pickNext.disabled = at >= cards.length - 1;
  }

  /* ---------- Bottom bar ---------- */

  function closeSheet() {
    ui.sheet.hidden = true;
    ui.sheet.textContent = "";
    ui.view = "";
    ui.advertisers.setAttribute("aria-expanded", "false");
    ui.changes.setAttribute("aria-expanded", "false");
    ui.analysis.setAttribute("aria-expanded", "false");
  }

  function openSheet(title, withBack, view) {
    ui.view = view || "advertisers";
    ui.sheet.textContent = "";
    ui.sheet.hidden = false;
    ui.sheet.scrollTop = 0;
    ui.advertisers.setAttribute("aria-expanded", String(ui.view === "advertisers"));
    ui.changes.setAttribute("aria-expanded", String(ui.view === "changes"));
    ui.analysis.setAttribute("aria-expanded", String(ui.view === "analysis"));
    var head = el("div", "mld-sheet-head");
    if (withBack) head.appendChild(cell(t("back"), "back", showAdvertisers));
    var heading = el("h3", "", title);
    heading.dir = "auto";
    head.appendChild(heading);
    head.appendChild(cell(t("close"), "close", closeSheet));
    ui.sheet.appendChild(head);
    ui.sheet.focus({ preventScroll: true });
  }

  function showAdvertisers() {
    var groups = MLD.groupByAdvertiser(pageAds());
    if (!groups.length) {
      toast(t("noAds"), "err");
      return;
    }
    openSheet(t("advertisers"), false);
    ui.sheet.appendChild(el("p", "mld-note mld-note-big", t("chooseAdvertiser")));
    groups.forEach(function (group) {
      var row = el("button", "mld-row");
      row.type = "button";
      row.appendChild(el("strong", "", group.pageName));
      row.appendChild(el("span", "", group.adCount + " " + t(group.adCount === 1 ? "ad" : "ads")));
      var long = el("em", "", group.winners ? "30+ × " + group.winners : "");
      long.dir = "ltr";
      if (group.winners) long.dataset.long = "1";
      row.appendChild(long);
      row.addEventListener("click", function () {
        showAdvertiser(group, true);
      });
      ui.sheet.appendChild(row);
    });
  }

  function showAdvertiser(group, withBack) {
    openSheet(group.pageName, withBack);
    var facts = el("dl", "mld-facts");
    [
      [t("adsOnPage"), group.adCount],
      [t("avg"), group.avgRuntime + " " + t("days")],
      [t("longActive"), group.winners],
      [t("formats"), group.video + " / " + group.image + " / " + group.mixed],
    ].forEach(function (pair) {
      var row = el("div");
      row.appendChild(el("dt", "", pair[0]));
      row.appendChild(el("dd", "", String(pair[1])));
      facts.appendChild(row);
    });
    ui.sheet.appendChild(facts);

    addLandings(group.ads);

    var top = group.topCreative;
    if (top && top.days) {
      var block = el("div", "mld-longest");
      block.appendChild(el("h4", "", t("longest")));
      block.appendChild(el("p", "", top.days + " " + t("days") + " · " + top.id));
      if (top.body) {
        var copy = el("p", "", top.body.length > 280 ? top.body.slice(0, 280) + "…" : top.body);
        copy.dir = "auto";
        block.appendChild(copy);
      }
      ui.sheet.appendChild(block);
    }

    var foot = el("div", "mld-sheet-foot");
    foot.appendChild(
      cell(t("downloadAll"), "download", function () {
        downloadMany(group.ads);
      })
    );
    foot.appendChild(
      cell(t("sheet"), "sheet", function () {
        exportSheet(group.ads);
      })
    );
    foot.appendChild(
      cell(t("pageAds"), "landing", function () {
        window.open(MLD.pageAdsUrl(group.pageId, group.pageName, location.search), "_blank", "noopener");
      })
    );
    ui.sheet.appendChild(foot);
  }

  function landingName(key) {
    return key === "whatsapp" || key === "messenger" ? t(key) : key;
  }

  function section(title, count) {
    var heading = el("h4", "mld-section");
    heading.appendChild(el("span", "", title));
    if (count != null) heading.appendChild(el("b", "", String(count)));
    ui.sheet.appendChild(heading);
  }

  /* pickTest: in the analysis a row lights its ads, and a small button beside it opens the link */
  function addLandings(ads, pickTest) {
    var result = MLDInsights.landingGroups(ads);
    if (!result.groups.length) return;
    section(t("landings"));
    result.groups.forEach(function (group) {
      var row = el("button", "mld-row");
      row.type = "button";
      row.title = group.url;
      var name = el("strong", "", landingName(group.key));
      name.dir = name.textContent === group.key ? "ltr" : "auto";
      row.appendChild(name);
      row.appendChild(
        el("span", "", group.ads + " " + t(group.ads === 1 ? "ad" : "ads") + " · " + group.active + " " + t("active"))
      );
      var long = el("em", "", group.winners ? "30+ × " + group.winners : "");
      long.dir = "ltr";
      if (group.winners) long.dataset.long = "1";
      row.appendChild(long);
      if (!pickTest) {
        row.addEventListener("click", function () {
          openUrl(group.url);
        });
        ui.sheet.appendChild(row);
        return;
      }
      var label = landingName(group.key);
      row.setAttribute("aria-label", t("landingPick", { name: label, n: group.ads }));
      row.addEventListener("click", function () {
        setPick(label, pickTest(function (ad) {
          return MLDInsights.landingsOf(ad).some(function (item) { return item.key === group.key; });
        }));
      });
      var line = ui.sheet.appendChild(el("div", "mld-landing-row"));
      line.appendChild(row);
      var open = line.appendChild(el("button", "mld-cell mld-open"));
      open.type = "button";
      open.title = group.url;
      open.setAttribute("aria-label", t("landingOpen", { name: label }));
      open.appendChild(icon("landing"));
      open.addEventListener("click", function () {
        openUrl(group.url);
      });
    });
    if (result.without) {
      ui.sheet.appendChild(el("p", "mld-note", t("noLink") + ": " + result.without));
    }
  }

  /* ---------- Analysis of one advertiser ---------- */

  var OFFER_NAMES = MLDAnalysis.OFFER_NAMES;

  function shortDate(ms, unit) {
    return new Intl.DateTimeFormat("ar-EG-u-nu-latn", unit === "month" ? { month: "long", year: "numeric" } : { day: "numeric", month: "short" }).format(ms);
  }

  function panel(title, count, wide) {
    var box = el("section", "mld-panel" + (wide ? " mld-panel-wide" : ""));
    var heading = el("h4", "mld-section");
    heading.appendChild(el("span", "", title));
    if (count != null) heading.appendChild(el("b", "", String(count)));
    box.appendChild(heading);
    ui.grid.appendChild(box);
    return box;
  }

  /* which ads the analysis counts: all of them, or only active ones past 30 days */
  var analysisLong = false;

  function counted(test) {
    if (!analysisLong) return test;
    return function (ad) { return ad.isWinner && test(ad); };
  }

  function addModeSwitch() {
    var group = ui.sheet.appendChild(el("div", "mld-mode"));
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", t("modeLabel"));
    [false, true].forEach(function (long) {
      var button = group.appendChild(cell(t(long ? "modeLong" : "modeAll"), "", function () {
        if (analysisLong === long) return;
        analysisLong = long;
        showAnalysis(false);
        ui.sheet.querySelector('.mld-mode [aria-pressed="true"]').focus({ preventScroll: true });
      }));
      button.setAttribute("aria-pressed", String(analysisLong === long));
    });
  }

  function holdText(item) {
    if (!item.active) return t("holdNone");
    var parts = analysisLong ? [] : [t("holdActive", { n: item.active }), item.long ? t("holdLong", { n: item.long }) : ""];
    return parts.concat(item.longest ? t("holdLongest", { n: item.longest }) : "").filter(Boolean).join(" · ");
  }

  function addBar(box, label, value, max, long, test, detail) {
    var row = el(test && value ? "button" : "div", "mld-meter");
    if (test && value) {
      row.type = "button";
      row.addEventListener("click", function () { setPick(label, counted(test)); });
    }
    row.appendChild(el("span", "", label));
    var track = row.appendChild(el("i"));
    var fill = track.appendChild(el("u"));
    fill.style.width = (max ? (value / max) * 100 : 0) + "%";
    if (long) fill.dataset.long = "1";
    row.appendChild(el("b", "", String(value)));
    if (detail) row.appendChild(el("small", "", detail));
    box.appendChild(row);
  }

  function note(box, text) {
    box.appendChild(el("p", "mld-note", text));
  }

  function showAnalysis(refresh) {
    var ads = allAds();
    var used = analysisLong ? ads.filter(function (ad) { return ad.isWinner; }) : ads;
    var shape = ads.length + "|" + used.length + "|" + results.count + "|" + allLoaded();
    if (refresh && shape === ui.shape) return;
    if (!ads.length && !(diff && (diff.withheld !== null || diff.unreadable))) {
      toast(t("noAds"), "err");
      return;
    }
    var scroll = refresh ? ui.sheet.scrollTop : 0;
    openSheet((memory && memory.name) || t("analysis"), false, "analysis");
    ui.shape = shape;
    if (!ads.length) {
      ui.sheet.appendChild(el("p", "mld-note mld-note-big", nothingText()));
      return;
    }
    addModeSwitch();
    var basis = allLoaded() ? "All" : results.count > ads.length ? "Part" : "Some";
    basis = analysisLong ? "basisLong" + (basis === "All" ? "" : basis) : "basis" + basis;
    var activeOnly = /active_status=active(&|$)/.test(location.search);
    ui.sheet.appendChild(el("p", "mld-note mld-basis", t(basis, { n: ads.length, m: used.length, count: results.count }) + (activeOnly ? " " + t("activeOnly") : "") + (used.length ? " " + t("tapHint") : "")));
    if (!used.length) {
      ui.sheet.appendChild(el("p", "mld-note mld-note-big", t("noLong")));
      addAnalysisFoot();
      return;
    }
    var a = MLDAnalysis.analyze(used);
    ui.grid = ui.sheet.appendChild(el("div", "mld-grid"));

    var box = panel(t("launches"));
    var most = Math.max.apply(null, a.launches.rows.map(function (row) { return row.count; }));
    a.launches.rows.forEach(function (row) {
      var date = shortDate(row.at, a.launches.unit);
      addBar(box, a.launches.unit === "week" ? t("weekOf", { date: date }) : date, row.count, most, false, function (ad) {
        return MLDAnalysis.startedBetween(ad, row.at, row.end);
      });
    });
    if (a.launches.older) note(box, t("olderAds", { n: a.launches.older }));

    box = panel(t("ages"));
    var top = Math.max(a.ages.young, a.ages.mid, a.ages.long, a.ages.stopped);
    var aged = function (age) {
      return function (ad) { return MLDAnalysis.ageOf(ad) === age; };
    };
    addBar(box, t("young"), a.ages.young, top, false, aged("young"));
    addBar(box, t("mid"), a.ages.mid, top, false, aged("mid"));
    addBar(box, t("longAge"), a.ages.long, top, true, aged("long"));
    if (a.ages.stopped) addBar(box, t("stoppedAds"), a.ages.stopped, top, false, aged("stopped"));

    box = panel(t("formatTitle"), null, true);
    ["video", "image"].forEach(function (name) {
      addBar(box, t(name), a.formats[name].ads, a.total, false, function (ad) { return MLDAnalysis.formatOf(ad) === name; }, a.formats[name].ads ? holdText(a.formats[name]) : "");
    });

    box = panel(t("prices"));
    a.prices.slice(0, 6).forEach(function (price) {
      addBar(box, price.value + " " + price.currency + (price.old ? " " + t("was", { n: price.old }) : ""), price.ads, a.total, false, withPrice(price.key), holdText(price));
    });
    if (!a.prices.length) note(box, t("noPrices"));
    if (a.prices.length > 6) note(box, t("morePrices", { n: a.prices.length - 6 }));

    box = panel(t("offers"));
    a.offers.slice(0, 7).forEach(function (offer) {
      addBar(box, OFFER_NAMES[offer.name], offer.ads, a.total, false, withOffer(offer.name), holdText(offer));
    });
    if (!a.offers.length) note(box, t("noOffers"));

    if (a.ideas.list.length) {
      box = panel(t("ideas"), a.ideas.list.length, true);
      note(box, t("ideasNote"));
      a.ideas.list.slice(0, 8).forEach(function (idea) {
        var row = el("button", "mld-row");
        row.type = "button";
        var text = el("strong", "", idea.text.replace(/\s+/g, " ").slice(0, 200));
        text.dir = "auto";
        text.title = idea.text;
        row.appendChild(text);
        row.appendChild(el("span", "", t("longestDays", { n: idea.longest.days || 0 })));
        var many = el("em", "", "× " + idea.ads.length);
        many.dir = "ltr";
        row.appendChild(many);
        row.addEventListener("click", function () {
          setPick(idea.text.replace(/\s+/g, " ").slice(0, 60), counted(function (ad) { return MLDAnalysis.ideaKey(ad) === idea.key; }));
        });
        box.appendChild(row);
      });
      if (a.ideas.list.length > 8) note(box, t("moreIdeas", { n: a.ideas.list.length - 8 }));
      if (a.ideas.without) note(box, t("noCopy", { n: a.ideas.without }));
    }
    addLandings(used, counted);
    addAnalysisFoot();
    ui.sheet.scrollTop = scroll;
  }

  function addAnalysisFoot() {
    var foot = el("div", "mld-sheet-foot");
    foot.appendChild(cell(t("compare"), "advertiser", openCompare));
    ui.sheet.appendChild(foot);
  }

  function withPrice(key) {
    return function (ad) { return MLDAnalysis.factsOf(ad).priceKeys.indexOf(key) !== -1; };
  }

  function withOffer(name) {
    return function (ad) { return MLDAnalysis.factsOf(ad).offers.indexOf(name) !== -1; };
  }

  async function openCompare() {
    clearTimeout(saveTimer);
    await saveMemory();
    var result = await send({ type: "mld-compare" });
    if (!result.ok) fail(result);
  }

  function addWordingRows(title, rows, hint, line, nameOf, testOf) {
    if (!rows.length) return;
    section(title, rows.length);
    if (hint) ui.sheet.appendChild(el("p", "mld-note", hint));
    rows.forEach(function (item) {
      var row = el(testOf ? "button" : "div", "mld-row mld-row-2");
      row.appendChild(el("strong", "", nameOf(item.key)));
      row.appendChild(el("span", "", t(line, { n: item.ads })));
      if (testOf) {
        row.type = "button";
        row.addEventListener("click", function () { setPick(nameOf(item.key), testOf(item.key)); });
      }
      ui.sheet.appendChild(row);
    });
  }

  function addChangeRows(title, rows, note, markStopped, running) {
    if (!rows.length) return;
    section(title, rows.length);
    if (note) ui.sheet.appendChild(el("p", "mld-note", note));
    rows.forEach(function (item) {
      var row = el("button", "mld-row mld-row-2");
      row.type = "button";
      var text = el("strong", "", item.text || t("noText"));
      text.dir = "auto";
      row.appendChild(text);
      var ran = running ? t("longTitle", { n: item.ran ? item.ran.days : 30 }) : item.ran && !(markStopped && item.active) ? t(item.ran.exact ? "ranExact" : "ranAtLeast", { n: item.ran.days }) : "";
      var about = [item.start ? formatDate(item.start) : "", markStopped && !item.active ? t("stopped") : "", ran];
      row.appendChild(el("span", "", about.filter(Boolean).join(" · ")));
      row.addEventListener("click", function () {
        openUrl(MLD.libraryUrl(item.id));
      });
      ui.sheet.appendChild(row);
    });
  }

  /* why the page has no ads to show */
  function nothingText() {
    return diff.unreadable ? t("unreadable") : t("withheld", { count: diff.withheld });
  }

  function editText(row) {
    var prices = row.prices, offers = row.offers;
    var names = function (keys) { return keys.map(function (key) { return OFFER_NAMES[key] || key; }).join("، "); };
    var a = prices.from.join("، "), b = prices.to.join("، ");
    return [
      a && b ? t("priceWas", { a: a, b: b }) : b ? t("priceNew", { b: b }) : a ? t("priceGone", { a: a }) : "",
      offers.added.length ? t("offerNew", { b: names(offers.added) }) : "",
      offers.removed.length ? t("offerGone", { a: names(offers.removed) }) : "",
      row.landings.added.length || row.landings.removed.length ? t("landingChanged") : "",
    ].filter(Boolean).join(" · ");
  }

  function addEditedRows(rows) {
    if (!rows.length) return;
    section(t("edited"), rows.length);
    ui.sheet.appendChild(el("p", "mld-note", t("editedNote")));
    rows.forEach(function (item) {
      var row = el("button", "mld-row mld-row-edit");
      row.type = "button";
      var text = el("strong", "", item.text || t("noText"));
      text.dir = "auto";
      row.appendChild(text);
      row.appendChild(el("span", "", editText(item)));
      row.addEventListener("click", function () { openUrl(MLD.libraryUrl(item.id)); });
      ui.sheet.appendChild(row);
    });
  }

  /* a button that lights these ads in the page */
  function addShowButton(title, rows) {
    if (!rows.length) return;
    var ids = {};
    rows.forEach(function (row) { ids[row.id] = true; });
    var show = ui.sheet.appendChild(el("div", "mld-mode"));
    show.appendChild(cell(t("showFresh"), "changes", function () {
      setPick(title, function (ad) { return Boolean(ids[ad.id]); });
    }));
  }

  function formatDate(ms) {
    return new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(ms);
  }

  function showChanges(refresh) {
    var shape = diff
      ? [diff.since, diff.sameFilters, diff.complete, diff.ended, diff.withheld, diff.unreadable, JSON.stringify(diff.wording), JSON.stringify(diff.edited)].concat(
          [diff.fresh, diff.stopped, diff.missing, diff.reached30].map(function (rows) {
            return rows.map(function (row) { return row.id + (row.ran ? ":" + row.ran.days + row.ran.exact : ""); }).join();
          })
        ).join("|")
      : "";
    if (refresh && shape === ui.shape) return;
    ui.shape = shape;
    var scroll = refresh ? ui.sheet.scrollTop : 0;
    if (!diff || !diff.since) {
      openSheet(t("changes"), false, "changes");
      var hidden = diff && (diff.withheld !== null || diff.unreadable);
      ui.sheet.appendChild(el("p", "mld-note mld-note-big", hidden ? nothingText() : t("firstVisit")));
      return;
    }
    openSheet(t("since", { date: formatDate(diff.since) }), false, "changes");
    var hiddenAds = diff.withheld !== null || diff.unreadable;
    if (hiddenAds) ui.sheet.appendChild(el("p", "mld-note mld-note-big", nothingText()));
    var same = function (key) { return key; };
    var offerName = function (key) { return OFFER_NAMES[key] || key; };
    if (diff.comparable) {
      addWordingRows(t("newPrices"), diff.wording.prices.added, t("newWordingNote"), "inFresh", same, withPrice);
      addWordingRows(t("newOffers"), diff.wording.offers.added, t("newWordingNote"), "inFresh", offerName, withOffer);
      if (diff.complete) {
        addWordingRows(t("gonePrices"), diff.wording.prices.gone, "", "wasIn", same);
        addWordingRows(t("goneOffers"), diff.wording.offers.gone, "", "wasIn", offerName);
      }
    }
    addChangeRows(t("fresh"), diff.fresh, "", true);
    if (diff.fresh.length) {
      var show = ui.sheet.appendChild(el("div", "mld-mode"));
      show.appendChild(cell(t("showFresh"), "changes", function () {
        setPick(t("fresh"), function (ad) { return Boolean(freshIds[ad.id]); });
      }));
    }
    if (diff.landings.length) {
      section(t("newLandings"), diff.landings.length);
      diff.landings.forEach(function (key) {
        var line = el("p", "mld-note mld-landing", landingName(key));
        line.dir = line.textContent === key ? "ltr" : "auto";
        ui.sheet.appendChild(line);
      });
    }
    addEditedRows(diff.edited);
    addChangeRows(t("reached30"), diff.reached30, t("reached30Note"), false, true);
    addShowButton(t("reached30"), diff.reached30);
    addChangeRows(t("stoppedNow"), diff.stopped);
    var absent = diff.complete ? "gone" : diff.ended ? "unlisted" : "missing";
    addChangeRows(t(absent), diff.missing, hiddenAds ? "" : t(absent + "Note", { n: results.ads, count: results.count }));
    if (!diff.sameFilters) ui.sheet.appendChild(el("p", "mld-note", t("otherFilters")));
    else if (!hiddenAds && !diff.fresh.length && !diff.stopped.length && !diff.missing.length && !diff.edited.length && !diff.reached30.length) {
      ui.sheet.appendChild(el("p", "mld-note mld-note-big", t("noChanges")));
    }
    if (!diff.comparable && !hiddenAds) ui.sheet.appendChild(el("p", "mld-note", t("wordingStarts")));
    ui.sheet.scrollTop = scroll;
  }

  function buildBar() {
    var bar = el("div", "mld-bar");
    bar.dir = "rtl";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "مِرصاد");
    ui = { bar: bar };

    ui.sheet = el("div", "mld-sheet");
    ui.sheet.hidden = true;
    ui.sheet.tabIndex = -1;
    bar.appendChild(ui.sheet);

    ui.progress = el("div", "mld-progress");
    ui.progress.hidden = true;
    ui.progress.appendChild(el("i"));
    bar.appendChild(ui.progress);

    ui.pick = el("div", "mld-pick");
    ui.pick.hidden = true;
    ui.pick.tabIndex = -1;
    var words = ui.pick.appendChild(el("p"));
    ui.pickLabel = words.appendChild(el("strong"));
    ui.pickLabel.dir = "auto";
    ui.pickCount = words.appendChild(el("span"));
    ui.pickPrev = ui.pick.appendChild(cell(t("pickPrev"), "prev", function () { movePick(-1); }));
    ui.pickAt = ui.pick.appendChild(el("b", "mld-pick-at"));
    ui.pickNext = ui.pick.appendChild(cell(t("pickNext"), "next", function () { movePick(1); }));
    ui.pick.appendChild(cell(t("pickClear"), "close", clearPick));
    bar.appendChild(ui.pick);

    var strip = el("div", "mld-strip");
    var long = el("div", "mld-count mld-count-long");
    ui.longCount = long.appendChild(el("b", "", "0"));
    long.appendChild(el("span", "", t("long")));
    var total = el("div", "mld-count");
    ui.adCount = total.appendChild(el("b", "", "0"));
    total.appendChild(el("span", "", t("ads")));
    strip.appendChild(long);
    strip.appendChild(total);

    var check = el("label", "mld-check");
    ui.check = el("input");
    ui.check.type = "checkbox";
    ui.check.checked = longOnly;
    ui.check.addEventListener("change", function () {
      longOnly = ui.check.checked;
      try {
        chrome.storage.local.set({ mldWinnersOnly: longOnly });
      } catch (e) {
        /* extension reloaded; the filter still works on this page */
      }
      scan();
    });
    check.appendChild(ui.check);
    check.appendChild(el("span", "", t("longOnly")));
    ui.checkBox = check;
    strip.appendChild(check);

    ui.advertisers = cell(t("advertisers"), "advertiser", function () {
      if (ui.view === "advertisers") closeSheet();
      else showAdvertisers();
    });
    ui.advertisers.setAttribute("aria-expanded", "false");
    ui.changes = cell(t("changes"), "changes", function () {
      if (ui.view === "changes") closeSheet();
      else showChanges(false);
    });
    ui.changes.hidden = true;
    ui.changes.setAttribute("aria-expanded", "false");
    ui.changeCount = ui.changes.appendChild(el("b", "mld-change-count"));
    ui.analysis = cell(t("analysis"), "analysis", function () {
      if (ui.view === "analysis") closeSheet();
      /* a search has many advertisers: choose one first */
      else if (!memoryFor) showAdvertisers();
      else showAnalysis(false);
    });
    ui.analysis.setAttribute("aria-expanded", "false");
    strip.appendChild(ui.analysis);
    strip.appendChild(ui.changes);
    strip.appendChild(ui.advertisers);
    strip.appendChild(
      cell(t("sheet"), "sheet", function () {
        exportSheet(selectedAds());
      })
    );
    ui.all = cell(
      t("downloadAll"),
      "download",
      function () {
        downloadMany(selectedAds());
      },
      "mld-main"
    );
    strip.appendChild(ui.all);
    bar.appendChild(strip);

    bar.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !ui.sheet.hidden) {
        var opener = ui.view === "changes" ? ui.changes : ui.view === "analysis" ? ui.analysis : ui.advertisers;
        closeSheet();
        opener.focus();
      } else if (event.key === "Escape" && pick) clearPick();
    });
    document.documentElement.appendChild(bar);
  }

  function setText(node, value) {
    if (node.textContent !== String(value)) node.textContent = String(value);
  }

  /* ---------- Scanning ---------- */

  /* Facebook changes searches without reloading, so start the counts over. */
  function checkSearch() {
    if (location.search === searchKey) return;
    var same = !searchKey || MLDInsights.sameSearch(searchKey, location.search);
    searchKey = location.search;
    if (same) return;
    findCards().forEach(function (card) {
      staleRoots.add(card.root);
    });
    staleUntil = Date.now() + 4000;
    pageIds = {};
    sentIds = {};
    results = noResults();
    toolbars = {};
    pick = null;
    if (!busy) closeSheet();
    setTimeout(scan, 4100);
  }

  function scan() {
    checkSearch();
    openMemory();
    readEmbeddedAds();
    var waiting = Date.now() < staleUntil;
    findCards().forEach(function (card) {
      if (waiting && staleRoots.has(card.root)) return;
      var ad = adsById[card.id];
      if (!ad || ad.source !== "json") {
        var entry = toolbars[card.id];
        if (!ad || !entry || entry.tries < 4) {
          remember(scrapeCard(card.root, card.id));
        }
      }
      if (!adsById[card.id]) return;
      pageIds[card.id] = true;
      placeToolbar(card);
      if (adsById[card.id].source !== "json") {
        toolbars[card.id].tries = (toolbars[card.id].tries || 0) + 1;
      }
    });
    var ads = pageAds();
    refreshPick();
    ads.forEach(function (ad) {
      if (toolbars[ad.id]) dimCard(toolbars[ad.id].root, ad);
    });
    showPick();
    if (!waiting) updateMemory(ads);
    if (!waiting && ui.view === "analysis") showAnalysis(true);
    setText(ui.adCount, ads.length);
    setText(
      ui.longCount,
      ads.filter(function (ad) {
        return ad.isWinner;
      }).length
    );
  }

  var scheduled = null;
  function scheduleScan() {
    if (scheduled) return;
    scheduled = setTimeout(function () {
      scheduled = null;
      scan();
    }, 400);
  }

  function fromPage(mutation) {
    if (ownUi(mutation.target)) return false;
    var nodes = Array.prototype.slice.call(mutation.addedNodes);
    return nodes.some(function (node) {
      return !ownUi(node);
    });
  }

  function start(stored) {
    longOnly = Boolean(stored && stored.mldWinnersOnly);
    buildBar();
    window.addEventListener("message", function (event) {
      if (event.source !== window || !event.data || event.data.source !== "mld-interceptor") return;
      checkSearch();
      (event.data.ads || []).forEach(rememberSent);
      rememberResults(event.data.search);
      scheduleScan();
    });
    window.addEventListener("pagehide", saveMemory);
    /* a backup was restored: read it again instead of writing over it */
    chrome.storage.onChanged.addListener(function (changed) {
      /* forgotten from the popup: this tab must not write it back */
      var mine = memory && changed[memoryKey(memory.id)];
      if (mine && !mine.newValue) {
        clearTimeout(saveTimer);
        saveTimer = null;
        memory = null;
        diff = null;
        freshIds = {};
        setText(ui.changeCount, "");
        if (ui.view === "changes") closeSheet();
        scan();
        return;
      }
      if (!changed.mldRestored) return;
      clearTimeout(saveTimer);
      saveTimer = null;
      memory = null;
      memoryFor = "";
      scan();
    });
    window.postMessage({ source: "mld-content", type: "ready" }, location.origin);
    scan();
    new MutationObserver(function (mutations) {
      if (mutations.some(fromPage)) scheduleScan();
    }).observe(document.body, { childList: true, subtree: true });
    setInterval(function () {
      if (location.search !== searchKey) scan();
    }, 1000);
  }

  chrome.storage.local.get({ mldWinnersOnly: false }, start);
})();
