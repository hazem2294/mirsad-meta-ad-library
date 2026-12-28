/**
 * Shared helpers for Meta Library Downloader.
 * Loaded by the service worker (importScripts) and content scripts.
 */
var MLD = (function () {
  var WINNER_DAYS = 30;

  var CTA_ALIASES = {
    SHOP_NOW: "Shop now",
    LEARN_MORE: "Learn more",
    SIGN_UP: "Sign up",
    SUBSCRIBE: "Subscribe",
    DOWNLOAD: "Download",
    BOOK_NOW: "Book now",
    CONTACT_US: "Contact us",
    GET_QUOTE: "Get quote",
    APPLY_NOW: "Apply now",
    WATCH_MORE: "Watch more",
    LISTEN_NOW: "Listen now",
    GET_OFFER: "Get offer",
    ORDER_NOW: "Order now",
    SEND_MESSAGE: "Send message",
    WHATSAPP_MESSAGE: "WhatsApp",
    CALL_NOW: "Call now",
    INSTALL_MOBILE_APP: "Install",
    USE_APP: "Use app",
    PLAY_GAME: "Play game",
    GET_DIRECTIONS: "Get directions",
    OPEN_LINK: "Open link",
    DONATE_NOW: "Donate now",
    BUY_NOW: "Buy now",
    GET_SHOWTIMES: "Get showtimes",
    REQUEST_TIME: "Request time",
    SEE_MENU: "See menu",
    GET_PROMOTIONS: "Get promotions",
    NO_BUTTON: "",
  };

  var CTA_PHRASES = [
    "shop now",
    "learn more",
    "sign up",
    "subscribe",
    "download",
    "book now",
    "contact us",
    "get quote",
    "apply now",
    "watch more",
    "listen now",
    "get offer",
    "order now",
    "send message",
    "whatsapp",
    "call now",
    "install",
    "use app",
    "play game",
    "get directions",
    "open link",
    "donate now",
    "buy now",
    "buy tickets",
    "get showtimes",
    "see menu",
    "get deal",
    "try now",
    "send whatsapp message",
    "watch video",
    "get started",
    "start now",
    "register",
    "join now",
    "book a call",
    "اطلب الآن",
    "طلب الآن",
    "تسوق الآن",
    "اعرف المزيد",
    "تعرف على المزيد",
    "إرسال رسالة",
    "عرض التفاصيل",
    "سجل الآن",
    "تواصل معنا",
  ];

  var CHROME_LINE = [
    /^library id:/i,
    /^see ad details$/i,
    /^see summary details$/i,
    /^started running on\b/i,
    /^(active|inactive)$/i,
    /^(facebook|instagram|messenger|audience network|threads|whatsapp)$/i,
    /^(see more|see less)$/i,
    /^sponsored$/i,
    /^open\s*drop[\s-]*down$/i,
    /^copy brief$/i,
    /^offer$/i,
    /^spy$/i,
    /^download$/i,
    /^watch$/i,
    /^\d+d$/i,
    /^about this ad$/i,
    /^\d+\s+versions?$/i,
    /^this ad (is|has|was)\b/i,
    /^opens? in (a )?new tab$/i,
    /^use this ad$/i,
    /^platforms?$/i,
    /^transparency by location$/i,
    /^معرف المكتبة\s*[:\u061F：]?/,
    /^عرض تفاصيل الإعلان$/,
    /^عرض تفاصيل الملخص$/,
    /^بدأ التشغيل في(\s|$)/,
    /^(نشط|غير نشط)$/,
    /^ممول$/,
    /^فتح القائمة المنسدلة$/,
    /^المنصات$/,
    /^الشفافية حسب الموقع$/,
    /^توجد عدة إصدارات لهذا الإعلان\.?$/,
  ];

  function stripBidi(text) {
    return String(text || "").replace(
      /[\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF\u00AD]/g,
      ""
    );
  }

  function stripDiacritics(text) {
    return String(text || "").replace(/[\u064B-\u065F\u0670]/g, "");
  }

  function toLatinDigits(text) {
    return String(text || "")
      .replace(/[\u0660-\u0669]/g, function (d) {
        return String(d.charCodeAt(0) - 0x0660);
      })
      .replace(/[\u06F0-\u06F9]/g, function (d) {
        return String(d.charCodeAt(0) - 0x06F0);
      });
  }

  function parseMaybeJson(text) {
    if (!text || typeof text !== "string") return null;
    var s = text.trim();
    if (s.indexOf("for (;;);") === 0) s = s.slice(9);
    else if (s.indexOf("for(;;);") === 0) s = s.slice(8);
    var brace = s.indexOf("{");
    var bracket = s.indexOf("[");
    if (brace === -1 && bracket === -1) return null;
    var start =
      brace === -1 ? bracket : bracket === -1 ? brace : Math.min(brace, bracket);
    try {
      return JSON.parse(s.slice(start));
    } catch (e) {
      return null;
    }
  }

  function first() {
    for (var i = 0; i < arguments.length; i++) {
      var value = arguments[i];
      if (value === 0) return 0;
      if (value !== undefined && value !== null && value !== "") return value;
    }
    return "";
  }

  function cleanCopy(text) {
    return stripBidi(text)
      .replace(/\u00A0/g, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function isChromeLine(line) {
    var t = stripDiacritics(cleanCopy(line));
    if (!t) return true;
    for (var i = 0; i < CHROME_LINE.length; i++) {
      if (CHROME_LINE[i].test(t)) return true;
    }
    return false;
  }

  function looksLikeDomDump(text) {
    var s = stripDiacritics(stripBidi(text || ""));
    return /Library ID:|Started running on|See ad details|See summary details|Transparency by location|معرف المكتبة\s*[:\u061F：]?|بدأ التشغيل في|عرض تفاصيل الإعلان|عرض تفاصيل الملخص|الشفافية حسب الموقع/i.test(
      s
    );
  }

  function humanizeCta(value) {
    var raw = cleanCopy(value);
    if (!raw) return "";
    var key = raw.replace(/\s+/g, "_").toUpperCase();
    if (Object.prototype.hasOwnProperty.call(CTA_ALIASES, key)) return CTA_ALIASES[key];
    return raw;
  }

  function isCta(value) {
    var t = cleanCopy(value).toLowerCase();
    if (!t) return false;
    if (Object.prototype.hasOwnProperty.call(CTA_ALIASES, t.replace(/\s+/g, "_").toUpperCase())) return true;
    for (var i = 0; i < CTA_PHRASES.length; i++) {
      if (t === CTA_PHRASES[i]) return true;
    }
    return false;
  }

  function isUsableCopy(text) {
    var c = cleanCopy(text);
    if (c.length < 2) return false;
    if (isChromeLine(c)) return false;
    if (looksLikeDomDump(c)) return false;
    if (!/[A-Za-z0-9\u0600-\u06FF\u00C0-\u024F]/.test(c)) return false;
    return true;
  }

  function pickCopy(current, incoming) {
    var aOk = isUsableCopy(current);
    var bOk = isUsableCopy(incoming);
    if (aOk && bOk) {
      var a = cleanCopy(current);
      var b = cleanCopy(incoming);
      return b.length > a.length ? b : a;
    }
    if (bOk) return cleanCopy(incoming);
    if (aOk) return cleanCopy(current);
    return "";
  }

  function textFrom(value) {
    if (!value) return "";
    if (typeof value === "string") return cleanCopy(value);
    if (typeof value === "object") return cleanCopy(value.text || value.body || "");
    return "";
  }

  function extractCopyFromSnapshot(snapshot) {
    snapshot = snapshot || {};
    var cards = snapshot.cards || [];
    var extras = snapshot.extra_texts || snapshot.extraTexts || [];
    var body = textFrom(snapshot.body) || textFrom(snapshot.body_text);
    var i;
    if (!body) {
      for (i = 0; i < extras.length; i++) {
        var extra = textFrom(extras[i]);
        if (extra) body = body ? body + "\n" + extra : extra;
      }
    }
    var title = cleanCopy(snapshot.title || snapshot.headline || "");
    var description = cleanCopy(first(snapshot.link_description, snapshot.description, ""));
    var caption = textFrom(snapshot.caption);
    if (description && (description === body || description === title)) description = "";
    var cta = humanizeCta(snapshot.cta_text || snapshot.ctaText || "");
    if (!cta && snapshot.cta_type && snapshot.cta_type !== "UNKNOWN" && snapshot.cta_type !== "NO_BUTTON") {
      cta = humanizeCta(snapshot.cta_type);
    }
    var link = first(snapshot.link_url, snapshot.linkUrl, snapshot.link_destination_display_url, "");
    for (i = 0; i < cards.length; i++) {
      var card = cards[i] || {};
      if (!body) body = textFrom(card.body) || textFrom(card.text);
      if (!title) title = cleanCopy(card.title || card.headline || "");
      if (!description) description = cleanCopy(card.link_description || card.description || "");
      if (!cta) cta = humanizeCta(card.cta_text || card.cta_type || "");
      if (!link) link = first(card.link_url, card.linkUrl, "");
    }
    if (!body && caption) body = caption;
    if (description && (description === body || description === title)) description = "";
    return {
      body: body,
      title: title,
      description: description,
      cta: cta,
      link: String(link || ""),
    };
  }

  var CARD_CUTOFFS = [
    /sponsored/i,
    /open\s*drop[\s-]*down/i,
    /م[\u064B-\u065F\u0670]*م[\u064B-\u065F\u0670]*و[\u064B-\u065F\u0670]*ل[\u064B-\u065F\u0670]*/,
    /فتح\s+القائمة\s+المنسدلة/,
  ];

  var CARD_TAIL = [
    /^\s*see ad details\s*$/im,
    /^\s*see summary details\s*$/im,
    /^\s*Library ID:\s*\d/im,
    /^\s*System status\s*/im,
    /^\s*عرض تفاصيل الإعلان\s*$/m,
    /^\s*عرض تفاصيل الملخص\s*$/m,
    /^\s*معر[\u064B-\u065F\u0670]*ف\s+المكتبة\s*[:\u061F：]?\s*[\d\u0660-\u0669\u06F0-\u06F9]/m,
  ];

  function sliceAdCopyText(text) {
    var s = stripBidi(String(text || "")).replace(/\r/g, "");
    var bestIdx = -1;
    for (var c = 0; c < CARD_CUTOFFS.length; c++) {
      var match = s.match(CARD_CUTOFFS[c]);
      if (match) {
        var idx = s.indexOf(match[0]) + match[0].length;
        if (idx > bestIdx) bestIdx = idx;
      }
    }
    if (bestIdx > 0) s = s.slice(bestIdx);
    for (var t = 0; t < CARD_TAIL.length; t++) {
      var tail = s.match(CARD_TAIL[t]);
      if (tail) s = s.slice(0, tail.index);
    }
    return s.trim();
  }

  function parseCardCopy(text, pageName) {
    var hasCutoff = false;
    for (var c = 0; c < CARD_CUTOFFS.length; c++) {
      if (CARD_CUTOFFS[c].test(text || "")) { hasCutoff = true; break; }
    }
    var source = hasCutoff ? sliceAdCopyText(text) : String(text || "");
    var rawLines = source.split(/\r?\n/);
    var lines = [];
    var i;
    for (i = 0; i < rawLines.length; i++) {
      var line = cleanCopy(rawLines[i]);
      if (!line) continue;
      if (isChromeLine(line)) continue;
      if (pageName && line.toLowerCase() === cleanCopy(pageName).toLowerCase()) continue;
      if (
        /^(facebook|instagram|messenger|audience network|threads)(\s*[·|,]\s*(facebook|instagram|messenger|audience network|threads))+$/i.test(
          line
        )
      ) {
        continue;
      }
      lines.push(line);
    }
    var status = parseStatus(text);
    var cta = "";
    var title = "";
    var bodyLines = [];
    for (i = 0; i < lines.length; i++) {
      if (!cta && isCta(lines[i]) && (!hasCutoff || i === lines.length - 1)) {
        cta = humanizeCta(lines[i]);
        continue;
      }
      bodyLines.push(lines[i]);
    }
    if (!hasCutoff && bodyLines.length >= 2) {
      var last = bodyLines[bodyLines.length - 1];
      var firstLine = bodyLines[0];
      if (last.length <= 80 && last.length < firstLine.length && last.split(" ").length <= 12) {
        title = last;
        bodyLines = bodyLines.slice(0, -1);
      }
    }
    return {
      body: cleanCopy(bodyLines.join("\n")),
      title: title,
      description: "",
      cta: cta,
      status: status,
    };
  }

  function unwrapFacebookLink(href) {
    if (!href) return "";
    try {
      var u = new URL(href, "https://www.facebook.com");
      var dest = u.searchParams.get("u");
      if ((u.pathname === "/l.php" || u.pathname.indexOf("/flx/warn") === 0) && dest) {
        return dest;
      }
      var host = u.hostname.replace(/^www\./, "");
      if (
        /(^|\.)facebook\.com$|(^|\.)fb\.com$|(^|\.)fbcdn\.net$|(^|\.)instagram\.com$|(^|\.)fbsbx\.com$/.test(host)
      ) {
        return "";
      }
      return u.href;
    } catch (e) {
      return href;
    }
  }

  function libraryUrl(id) {
    return id ? "https://www.facebook.com/ads/library/?id=" + encodeURIComponent(id) : "";
  }

  /* search: the address in use, so that the country and status chosen there stay */
  function pageAdsUrl(pageId, pageName, search) {
    if (pageId) {
      var now = new URLSearchParams(search || "");
      return (
        "https://www.facebook.com/ads/library/?active_status=" + encodeURIComponent(now.get("active_status") || "all") +
        "&ad_type=all&country=" + encodeURIComponent(now.get("country") || "ALL") + "&view_all_page_id=" +
        encodeURIComponent(pageId) +
        "&search_type=page"
      );
    }
    if (pageName) {
      return (
        "https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=" +
        encodeURIComponent(pageName) +
        "&search_type=keyword_unordered"
      );
    }
    return "https://www.facebook.com/ads/library/";
  }

  function pickVideoUrl(obj) {
    if (!obj || typeof obj !== "object") return "";
    var candidates = [
      obj.video_hd_url,
      obj.videoHdUrl,
      obj.video_sd_url,
      obj.videoSdUrl,
      obj.video_url,
      obj.videoUrl,
      obj.url,
    ];
    var i;
    for (i = 0; i < candidates.length; i++) {
      if (candidates[i] && !/\.m3u8(\?|$)/i.test(candidates[i])) return candidates[i];
    }
    for (i = 0; i < candidates.length; i++) {
      if (candidates[i]) return candidates[i];
    }
    return "";
  }

  /* Meta signs the same file differently for each ad version; the path is the file. */
  function mediaKey(url) {
    var text = String(url || "");
    return /^https?:\/\/[^/]*\.(fbcdn|fbsbx)\.(net|com)\//i.test(text)
      ? text.replace(/^https?:\/\/[^/]+/i, "").split("?")[0]
      : text;
  }

  function addMedia(list, kind, url, extra) {
    if (!url || typeof url !== "string") return;
    if (url.indexOf("data:") === 0) return;
    for (var i = 0; i < list.length; i++) {
      if (mediaKey(list[i].url) === mediaKey(url)) return;
    }
    var item = { kind: kind, url: url };
    if (extra) {
      for (var key in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, key) && extra[key] != null) {
          item[key] = extra[key];
        }
      }
    }
    list.push(item);
  }

  function collectMedia(snapshot) {
    var media = [];
    if (!snapshot || typeof snapshot !== "object") return media;
    var images = snapshot.images || [];
    var i;
    for (i = 0; i < images.length; i++) {
      var img = images[i] || {};
      addMedia(media, "image", first(img.original_image_url, img.resized_image_url, img.url));
    }
    var videos = snapshot.videos || [];
    for (i = 0; i < videos.length; i++) {
      var vid = videos[i] || {};
      addMedia(media, "video", pickVideoUrl(vid), {
        sd: vid.video_sd_url || "",
        hd: vid.video_hd_url || "",
        preview: vid.video_preview_image_url || "",
      });
    }
    addMedia(
      media,
      "image",
      first(snapshot.original_image_url, snapshot.resized_image_url, snapshot.image_url)
    );
    addMedia(media, "video", pickVideoUrl(snapshot), {
      sd: snapshot.video_sd_url || "",
      hd: snapshot.video_hd_url || "",
    });
    var cards = snapshot.cards || [];
    for (i = 0; i < cards.length; i++) {
      var card = cards[i] || {};
      var n = i + 1;
      addMedia(media, "image", first(card.original_image_url, card.resized_image_url, card.image_url), {
        card: n,
      });
      addMedia(media, "video", pickVideoUrl(card), { card: n });
    }
    return media;
  }

  function toMs(ts) {
    if (!ts && ts !== 0) return 0;
    var n = Number(ts);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return n < 1e12 ? n * 1000 : n;
  }

  function daysRunning(start, end) {
    var s = toMs(start);
    if (!s) return 0;
    var e = toMs(end) || Date.now();
    return Math.max(0, Math.floor((e - s) / 86400000));
  }

  function startDateIso(start) {
    var ms = toMs(start);
    if (!ms) return "";
    try {
      return new Date(ms).toISOString().slice(0, 10);
    } catch (e) {
      return "";
    }
  }

  function computeDays(start, end, status) {
    if (status === "Active") return daysRunning(start, 0);
    if (status === "Inactive") return toMs(end) ? daysRunning(start, end) : 0;
    return daysRunning(start, end);
  }

  function asList(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value.map(String);
    return [String(value)];
  }

  function collectLinks(snapshot) {
    var links = [];
    [snapshot].concat(snapshot.cards || []).forEach(function (item) {
      var link = item && (item.link_url || item.linkUrl);
      if (link && links.indexOf(link) === -1) links.push(String(link));
    });
    return links;
  }

  function normalizeAd(raw, source) {
    raw = raw || {};
    var src = source === "dom" ? "dom" : "json";
    var snapshot = raw.snapshot || raw.ad_snapshot || raw.adSnapshot || {};
    var id = String(
      first(raw.ad_archive_id, raw.adArchiveID, raw.adArchiveId, raw.adid, raw.id, "")
    );
    var pageName = String(
      first(raw.page_name, raw.pageName, snapshot.page_name, snapshot.pageName, "Unknown page")
    );
    /* partnership ads: the snapshot carries the creator, the ad itself the advertiser */
    var pageId = String(first(raw.page_id, raw.pageID, raw.pageId, snapshot.page_id, ""));
    var start = first(raw.start_date, raw.startDate, snapshot.start_date, 0);
    var end = first(raw.end_date, raw.endDate, 0);
    var platforms = asList(raw.publisher_platform || raw.publisherPlatform);
    var media = collectMedia(snapshot);
    var copy = extractCopyFromSnapshot(snapshot);
    var status =
      raw.is_active === false || raw.isActive === false
        ? "Inactive"
        : raw.is_active || raw.isActive
          ? "Active"
          : raw.status === "Active" || raw.status === "Inactive"
            ? raw.status
            : "";
    var days = computeDays(start, end, status);
    return {
      id: id,
      pageName: pageName,
      pageId: pageId,
      startDate: start,
      endDate: end,
      platforms: platforms,
      body: copy.body,
      title: copy.title,
      description: copy.description,
      cta: copy.cta,
      link: copy.link,
      links: collectLinks(snapshot),
      status: status,
      source: src,
      media: media,
      days: days,
      isWinner: status === "Active" && days >= WINNER_DAYS,
    };
  }

  function looksLikeAd(obj) {
    if (!obj || typeof obj !== "object") return false;
    var id = obj.ad_archive_id || obj.adArchiveID || obj.adArchiveId || obj.adid;
    if (!id) return false;
    return Boolean(
      obj.snapshot ||
        obj.ad_snapshot ||
        obj.adSnapshot ||
        obj.page_name ||
        obj.pageName ||
        obj.page_id ||
        obj.pageID
    );
  }

  function collectAds(root) {
    var out = [];
    var seen = new WeakSet();
    var ids = {};
    function walk(obj) {
      if (!obj || typeof obj !== "object") return;
      if (seen.has(obj)) return;
      seen.add(obj);
      if (looksLikeAd(obj)) {
        var ad = normalizeAd(obj, "json");
        if (ad.id) {
          if (ids[ad.id] == null) {
            ids[ad.id] = out.length;
            out.push(ad);
          } else {
            out[ids[ad.id]] = mergeAd(out[ids[ad.id]], ad);
          }
        }
      }
      if (Array.isArray(obj)) {
        for (var a = 0; a < obj.length; a++) walk(obj[a]);
      } else {
        var keys = Object.keys(obj);
        for (var k = 0; k < keys.length; k++) walk(obj[keys[k]]);
      }
    }
    walk(root);
    return out;
  }

  function adsFromPayload(textOrJson) {
    if (typeof textOrJson !== "string") {
      return textOrJson ? collectAds(textOrJson) : [];
    }
    var json = parseMaybeJson(textOrJson);
    if (json) return collectAds(json);
    var out = [];
    var ids = {};
    var lines = textOrJson.split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (!line) continue;
      var parsed = parseMaybeJson(line);
      if (!parsed) continue;
      var found = collectAds(parsed);
      for (var f = 0; f < found.length; f++) {
        var ad = found[f];
        if (!ad.id) continue;
        if (ids[ad.id] == null) {
          ids[ad.id] = out.length;
          out.push(ad);
        } else {
          out[ids[ad.id]] = mergeAd(out[ids[ad.id]], ad);
        }
      }
    }
    return out;
  }

  /*
   * The result list itself: the ads it holds, Meta's total, and whether more pages follow.
   * Null when the payload is not a result list.
   */
  function searchFromPayload(textOrJson) {
    var roots = [];
    if (typeof textOrJson === "string") {
      if (textOrJson.indexOf("search_results_connection") === -1) return null;
      var whole = parseMaybeJson(textOrJson);
      if (whole) roots.push(whole);
      else {
        textOrJson.split(/\r?\n/).forEach(function (line) {
          var parsed = line.trim() && parseMaybeJson(line.trim());
          if (parsed) roots.push(parsed);
        });
      }
    } else if (textOrJson) roots.push(textOrJson);
    var out = null;
    (function walk(node) {
      if (!node || typeof node !== "object") return;
      var list = node.search_results_connection;
      if (list && typeof list === "object") {
        out = out || { ids: [], count: 0, more: null };
        collectAds(list).forEach(function (ad) {
          if (out.ids.indexOf(ad.id) === -1) out.ids.push(ad.id);
        });
        /* said only when something is off: no total, or results we could not read an ad from */
        if (list.count == null || list.count === "" || !isFinite(Number(list.count))) out.counted = false;
        else delete out.counted;
        if (Array.isArray(list.edges) && list.edges.length && !collectAds(list).length) out.unread = true;
        if (Number(list.count) > 0) out.count = Number(list.count);
        if (list.page_info && typeof list.page_info.has_next_page === "boolean") out.more = list.page_info.has_next_page;
        return;
      }
      Object.keys(node).forEach(function (key) {
        walk(node[key]);
      });
    })(roots);
    return out;
  }

  function csvEscape(value) {
    var s = String(value == null ? "" : value);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  /* Meta did not always say when a stopped ad ended: that is unknown, not zero days */
  function knownDays(ad) {
    return Boolean(toMs(ad.startDate)) && (ad.status !== "Inactive" || Boolean(toMs(ad.endDate)));
  }

  function csvName(ads, now) {
    var one = ads.length && ads.every(function (ad) { return ad.pageId === ads[0].pageId && ad.pageName === ads[0].pageName; });
    var name = one ? sanitizeFilename(ads[0].pageName).slice(0, 45) : "ad-library";
    return cleanName(name) + "_" + new Intl.DateTimeFormat("en-CA").format(now) + ".csv";
  }

  function adsToCsv(ads) {
    var headers = [
      "المعلن",
      "رقم الصفحة",
      "رقم الإعلان",
      "عدد الأيام",
      "شغال من 30 يوم أو أكتر",
      "الحالة",
      "تاريخ البداية",
      "المنصات",
      "النص الأساسي",
      "العنوان",
      "الوصف",
      "زرار الإعلان",
      "لينك اللاندنج",
      "لينك الإعلان",
      "نوع الميديا",
      "لينك الميديا",
    ];
    var lines = [headers.map(csvEscape).join(",")];
    var list = ads || [];
    for (var i = 0; i < list.length; i++) {
      var ad = list[i];
      var types = [];
      var urls = [];
      var media = ad.media || [];
      for (var m = 0; m < media.length; m++) {
        if (media[m].kind && types.indexOf(media[m].kind) === -1) types.push(media[m].kind);
        if (media[m].url) urls.push(media[m].url);
      }
      lines.push(
        [
          ad.pageName,
          ad.pageId,
          ad.id,
          knownDays(ad) ? ad.days : "",
          ad.isWinner ? "أيوه" : "لأ",
          { Active: "نشط", Inactive: "واقف" }[ad.status] || "",
          startDateIso(ad.startDate),
          (ad.platforms || []).join("|"),
          ad.body,
          ad.title,
          ad.description || "",
          ad.cta,
          ad.link,
          libraryUrl(ad.id),
          types.map(function (kind) { return { video: "فيديو", image: "صورة" }[kind] || kind; }).join(" + ") || "غير معروف",
          urls.join(" | "),
        ]
          .map(csvEscape)
          .join(",")
      );
    }
    return "\uFEFF" + lines.join("\r\n");
  }

  function advertiserPlaybook(ads) {
    var list = ads || [];
    var pageName = (list[0] && list[0].pageName) || "Unknown page";
    var pageId = (list[0] && list[0].pageId) || "";
    var ranked = list.slice().sort(function (a, b) {
      return (b.days || 0) - (a.days || 0);
    });
    var top = ranked[0] || null;
    var totalDays = 0;
    var counted = 0;
    var video = 0;
    var image = 0;
    var mixed = 0;
    var winners = 0;
    for (var i = 0; i < list.length; i++) {
      var ad = list[i];
      if (knownDays(ad)) {
        totalDays += ad.days || 0;
        counted += 1;
      }
      if (ad.isWinner) winners += 1;
      var kinds = {};
      var media = ad.media || [];
      for (var m = 0; m < media.length; m++) kinds[media[m].kind] = true;
      if (kinds.video && kinds.image) mixed += 1;
      else if (kinds.video) video += 1;
      else if (kinds.image) image += 1;
    }
    return {
      pageName: pageName,
      pageId: pageId,
      adCount: list.length,
      topCreative: top,
      avgRuntime: counted ? Math.round((totalDays / counted) * 10) / 10 : 0,
      video: video,
      image: image,
      mixed: mixed,
      winners: winners,
      ads: list,
    };
  }

  function groupByAdvertiser(ads) {
    var map = {};
    var order = [];
    var list = ads || [];
    for (var i = 0; i < list.length; i++) {
      var ad = list[i];
      var key = ad.pageId || ad.pageName || "unknown";
      if (!map[key]) {
        map[key] = [];
        order.push(key);
      }
      map[key].push(ad);
    }
    var groups = [];
    for (var g = 0; g < order.length; g++) {
      groups.push(advertiserPlaybook(map[order[g]]));
    }
    groups.sort(function (a, b) {
      return b.adCount - a.adCount;
    });
    return groups;
  }

  /* The browser refuses a whole file over one hidden mark, half an emoji, or a leading dot. */
  function cleanName(name) {
    return String(name).replace(/\p{C}/gu, "").replace(/^[.~_\s]+/, "") || "ad";
  }

  function sanitizeFilename(name) {
    var cleaned = cleanName(name || "ad")
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "")
      .replace(/\s+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_+|_+$/g, "");
    if (cleaned.length > 80) {
      var extMatch = cleaned.match(/(\.[A-Za-z0-9]{2,5})$/);
      if (extMatch) {
        var ext = extMatch[1];
        var stem = cleaned
          .slice(0, cleaned.length - ext.length)
          .slice(0, 80 - ext.length)
          .replace(/_+$/g, "");
        cleaned = (stem || "ad") + ext;
      } else {
        cleaned = cleaned.slice(0, 80).replace(/_+$/g, "");
      }
    }
    return cleanName(cleaned);
  }

  function extensionFor(media) {
    var url = (media && media.url) || "";
    var kind = (media && media.kind) || "";
    if (/\.m3u8(\?|$)/i.test(url)) return "";
    var match = url.match(/\.(mp4|webm|mov|jpg|jpeg|png|webp|gif)(?:\?|$)/i);
    if (match) return match[1].toLowerCase() === "jpeg" ? "jpg" : match[1].toLowerCase();
    if (kind === "video") return "mp4";
    return "jpg";
  }

  function isStreamUrl(url) {
    return /\.m3u8(\?|$)/i.test(url || "");
  }

  function filenameFor(ad, media, index) {
    var ext = extensionFor(media);
    var page = cleanName(sanitizeFilename(ad.pageName || "ad").slice(0, 45)).replace(/_+$/g, "") || "ad";
    var id = sanitizeFilename(ad.id || "unknown");
    var card = media && media.card ? "_card" + media.card : "";
    var extra = index > 0 && !card ? "_" + (index + 1) : "";
    return page + "_" + id + card + extra + (ext ? "." + ext : "");
  }

  var MONTH_MAP = {
    jan: 0, january: 0,
    feb: 1, february: 1,
    mar: 2, march: 2,
    apr: 3, april: 3,
    may: 4,
    jun: 5, june: 5,
    jul: 6, july: 6,
    aug: 7, august: 7,
    sep: 8, sept: 8, september: 8,
    oct: 9, october: 9,
    nov: 10, november: 10,
    dec: 11, december: 11,
  };

  function utcDateMs(year, monthIndex, day) {
    if (year < 1970 || year > 2100) return 0;
    if (monthIndex < 0 || monthIndex > 11) return 0;
    if (day < 1 || day > 31) return 0;
    var ms = Date.UTC(year, monthIndex, day);
    var d = new Date(ms);
    if (
      d.getUTCFullYear() !== year ||
      d.getUTCMonth() !== monthIndex ||
      d.getUTCDate() !== day
    ) {
      return 0;
    }
    return ms;
  }

  function parseSingleDateToken(token) {
    var t = toLatinDigits(stripBidi(String(token || "")))
      .replace(/,/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!t) return 0;
    var m = t.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (m) {
      return utcDateMs(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    }
    m = t.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/);
    if (m) {
      var mon = MONTH_MAP[m[2].toLowerCase()];
      return mon === undefined ? 0 : utcDateMs(Number(m[3]), mon, Number(m[1]));
    }
    m = t.match(/^([A-Za-z]{3,9})\s+(\d{1,2})\s+(\d{4})$/);
    if (m) {
      var mon2 = MONTH_MAP[m[1].toLowerCase()];
      return mon2 === undefined ? 0 : utcDateMs(Number(m[3]), mon2, Number(m[2]));
    }
    return 0;
  }

  function parseLibraryId(text) {
    if (!text) return "";
    var norm = toLatinDigits(stripDiacritics(stripBidi(text)));
    var match =
      norm.match(/Library ID:\s*(\d+)/i) ||
      norm.match(/معرف\s+المكتبة\s*[:\u061F：]?\s*(\d+)/);
    return match ? match[1] : "";
  }

  function parseStatus(text) {
    if (!text) return "";
    var lines = stripBidi(String(text)).split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var line = stripDiacritics(cleanCopy(lines[i]));
      if (!line) continue;
      if (/^inactive$/i.test(line) || /^غير\s+نشط$/.test(line)) return "Inactive";
      if (/^active$/i.test(line) || /^نشط$/.test(line)) return "Active";
    }
    return "";
  }

  function parseDates(text) {
    if (!text) return { start: 0, end: 0 };
    var norm = toLatinDigits(stripDiacritics(stripBidi(text))).replace(/\u00A0/g, " ");
    var enDatePat = "(?:[A-Za-z]{3,9}\\s+\\d{1,2},?\\s+\\d{4}|\\d{1,2}\\s+[A-Za-z]{3,9}\\s+\\d{4})";
    var numDatePat = "\\d{1,2}[\\/\\-]\\d{1,2}[\\/\\-]\\d{4}";

    var numRange = new RegExp(
      "(?:^|[^\\d\\/\\-])(" + numDatePat + ")\\s*[-\\u2013\\u2014]\\s*(" + numDatePat + ")(?![\\d\\/\\-])"
    );
    var m = norm.match(numRange);
    if (m) {
      var a = parseSingleDateToken(m[1]);
      var b = parseSingleDateToken(m[2]);
      if (a && b) return { start: Math.min(a, b), end: Math.max(a, b) };
    }

    var enRange = new RegExp(
      "(" + enDatePat + ")\\s*[-\\u2013\\u2014]\\s*(" + enDatePat + ")",
      "i"
    );
    m = norm.match(enRange);
    if (m) {
      var c = parseSingleDateToken(m[1]);
      var d = parseSingleDateToken(m[2]);
      if (c && d) return { start: Math.min(c, d), end: Math.max(c, d) };
    }

    var enStart = new RegExp("Started running on\\s+(" + enDatePat + ")", "i");
    m = norm.match(enStart);
    if (m) {
      var s1 = parseSingleDateToken(m[1]);
      if (s1) return { start: s1, end: 0 };
    }

    var arStart = new RegExp("بدأ التشغيل في\\s+(" + numDatePat + ")(?![\\d\\/\\-])");
    m = norm.match(arStart);
    if (m) {
      var s2 = parseSingleDateToken(m[1]);
      if (s2) return { start: s2, end: 0 };
    }

    return { start: 0, end: 0 };
  }

  function parseStartDate(text) {
    return parseDates(text).start;
  }

  function mergeAd(current, incoming) {
    if (!current) return incoming;
    if (!incoming) return current;
    var curSrc = current.source === "dom" ? "dom" : "json";
    var incSrc = incoming.source === "dom" ? "dom" : "json";
    var start;
    var end;
    var platforms;
    var media;
    var body;
    var title;
    var description;
    var cta;
    var link;
    var status;
    var id;
    var pageName;
    var pageId;
    var source;

    if (curSrc !== incSrc) {
      var j = curSrc === "json" ? current : incoming;
      var d = curSrc === "json" ? incoming : current;
      source = "json";
      id = j.id || d.id;
      pageName = j.pageName && j.pageName !== "Unknown page" ? j.pageName : d.pageName;
      pageId = j.pageId || d.pageId;
      start = toMs(j.startDate) ? j.startDate : d.startDate;
      end = toMs(j.endDate) ? j.endDate : d.endDate;
      platforms = (j.platforms && j.platforms.length ? j.platforms : d.platforms) || [];
      media = j.media && j.media.length ? j.media.slice() : (d.media || []).slice();
      body = cleanCopy(j.body) ? cleanCopy(j.body) : isUsableCopy(d.body) ? cleanCopy(d.body) : "";
      title = cleanCopy(j.title) ? cleanCopy(j.title) : isUsableCopy(d.title) ? cleanCopy(d.title) : "";
      description = cleanCopy(j.description)
        ? cleanCopy(j.description)
        : isUsableCopy(d.description)
          ? cleanCopy(d.description)
          : "";
      cta = humanizeCta(j.cta) || humanizeCta(d.cta);
      link = j.link || d.link;
      status = j.status || d.status || "";
    } else {
      source = curSrc;
      media = (current.media || []).slice();
      var existing = {};
      var i;
      for (i = 0; i < media.length; i++) existing[mediaKey(media[i].url)] = i + 1;
      var nextMedia = incoming.media || [];
      for (i = 0; i < nextMedia.length; i++) {
        /* same file under a newer signature: the old link stops working after a few days */
        var at = nextMedia[i].url && existing[mediaKey(nextMedia[i].url)];
        if (at) media[at - 1] = Object.assign({}, media[at - 1], nextMedia[i]);
        if (nextMedia[i].url && !existing[mediaKey(nextMedia[i].url)]) media.push(nextMedia[i]);
      }
      start = current.startDate || incoming.startDate;
      if (current.startDate && incoming.startDate) {
        start = toMs(current.startDate) <= toMs(incoming.startDate) ? current.startDate : incoming.startDate;
      }
      end = current.endDate || incoming.endDate;
      platforms = (current.platforms && current.platforms.length ? current.platforms : incoming.platforms) || [];
      id = current.id || incoming.id;
      pageName = current.pageName && current.pageName !== "Unknown page" ? current.pageName : incoming.pageName;
      pageId = current.pageId || incoming.pageId;
      body = pickCopy(current.body, incoming.body);
      title = pickCopy(current.title, incoming.title);
      description = pickCopy(current.description, incoming.description);
      cta = humanizeCta(current.cta) || humanizeCta(incoming.cta);
      link = current.link || incoming.link;
      status = incoming.status || current.status || "";
    }

    var days = computeDays(start, end, status);
    return {
      id: id,
      pageName: pageName,
      pageId: pageId,
      startDate: start,
      endDate: end,
      platforms: platforms,
      body: body,
      title: title,
      description: description,
      cta: cta,
      link: link,
      links: (incoming.links && incoming.links.length && incoming.source !== "dom") || !(current.links && current.links.length)
        ? incoming.links || []
        : current.links,
      status: status,
      source: source,
      media: media,
      days: days,
      isWinner: status === "Active" && days >= WINNER_DAYS,
    };
  }

  return {
    WINNER_DAYS: WINNER_DAYS,
    parseMaybeJson: parseMaybeJson,
    cleanCopy: cleanCopy,
    isUsableCopy: isUsableCopy,
    isCta: isCta,
    humanizeCta: humanizeCta,
    extractCopyFromSnapshot: extractCopyFromSnapshot,
    parseCardCopy: parseCardCopy,
    sliceAdCopyText: sliceAdCopyText,
    unwrapFacebookLink: unwrapFacebookLink,
    libraryUrl: libraryUrl,
    pageAdsUrl: pageAdsUrl,
    pickVideoUrl: pickVideoUrl,
    collectMedia: collectMedia,
    daysRunning: daysRunning,
    startDateIso: startDateIso,
    normalizeAd: normalizeAd,
    collectAds: collectAds,
    adsFromPayload: adsFromPayload,
    searchFromPayload: searchFromPayload,
    csvEscape: csvEscape,
    adsToCsv: adsToCsv,
    csvName: csvName,
    advertiserPlaybook: advertiserPlaybook,
    groupByAdvertiser: groupByAdvertiser,
    sanitizeFilename: sanitizeFilename,
    filenameFor: filenameFor,
    isStreamUrl: isStreamUrl,
    parseLibraryId: parseLibraryId,
    parseStatus: parseStatus,
    parseDates: parseDates,
    parseStartDate: parseStartDate,
    mergeAd: mergeAd,
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = MLD;
}
