/**
 * Advertiser memory and landing page grouping. Pure functions, no browser APIs.
 *
 * Memory of one advertiser:
 *   { id, name, cur: {start, last, filters}, prev: {start, last, filters} | null, ads: { adId: record } }
 * Record: f first seen, l last seen, s active (1/0), b start date, x when we saw it stop,
 *         a last seen active, e end date Meta gave (both since 2.11),
 *         q filters it was last seen under, k landing keys, t short text,
 *         c prices written in it, o offers written in it (since 2.10)
 * Visit:  start, last, filters, facts prices and offers were recorded,
 *         count Meta's total, all the whole list was loaded, empty nothing was there
 */
var MLDInsights = (function () {
  var DAY = 86400000;
  var SAME_VISIT = 6 * 3600000;
  var KEEP_DAYS = 365;
  var MAX_ADS = 2000;

  var TRACKING =
    /^(utm_.*|fbclid|gclid|gbraid|wbraid|ttclid|msclkid|sccid|twclid|igshid|mc_[ce]id|_ga|_gl|hsa_.*|(h_|hc_)?ad_?id|adset_?id|campaign_?id|ad_?name|adset_?name|campaign_?name|placement|site_source_name|ref|referrer|src|source|variant|currency)$/i;

  /* One key per destination, whatever tracking the ad adds to it. */
  function landingKey(link) {
    var text = String(link || "").trim();
    if (!text || text.indexOf("{{") !== -1) return "";
    if (!/^[a-z][a-z0-9+.-]*:/i.test(text)) text = "https://" + text;
    var url;
    try {
      url = new URL(text);
    } catch (e) {
      return "";
    }
    if (!/^https?:$/.test(url.protocol) || url.hostname.indexOf(".") === -1) return "";
    var host = url.hostname.toLowerCase().replace(/^(www|m)\.(?=[^.]+\.)/, "");
    if (/^(wa\.me|(api|web|chat)\.whatsapp\.com|whatsapp\.com)$/.test(host)) return "whatsapp";
    if (host === "m.me" || (/^(fb|facebook)\.com$/.test(host) && /^\/messenger/i.test(url.pathname))) {
      return "messenger";
    }
    var path = url.pathname.replace(/\/{2,}/g, "/").replace(/\/+$/, "");
    try {
      path = decodeURIComponent(path);
    } catch (e) {
      /* keep the encoded path */
    }
    var kept = [];
    url.searchParams.forEach(function (value, name) {
      if (!TRACKING.test(name) && value.indexOf("{{") === -1) kept.push(name + "=" + value);
    });
    kept.sort();
    return host + path + (kept.length ? "?" + kept.join("&") : "");
  }

  function landingsOf(ad) {
    var links = ad.links && ad.links.length ? ad.links : [ad.link];
    var out = [];
    links.forEach(function (link) {
      var key = landingKey(link);
      if (key && !out.some(function (item) { return item.key === key; })) out.push({ key: key, url: link });
    });
    return out;
  }

  /* An ad with several destinations counts once under each. */
  function landingGroups(ads) {
    var map = {};
    var without = 0;
    (ads || []).forEach(function (ad) {
      var landings = landingsOf(ad);
      if (!landings.length) without += 1;
      landings.forEach(function (landing) {
        var group = map["$" + landing.key];
        if (!group) {
          group = map["$" + landing.key] = { key: landing.key, url: landing.url, ads: 0, active: 0, winners: 0 };
        }
        group.ads += 1;
        if (ad.status === "Active") group.active += 1;
        if (ad.isWinner) group.winners += 1;
      });
    });
    var groups = Object.keys(map).map(function (key) {
      return map[key];
    });
    groups.sort(function (a, b) {
      return b.active - a.active || b.ads - a.ads || (a.key < b.key ? -1 : 1);
    });
    return { groups: groups, without: without };
  }

  /* The advertiser page and the filters that decide which ads it can show. */
  function parseSearch(search) {
    var params = new URLSearchParams(search || "");
    var filters = [];
    params.forEach(function (value, name) {
      if (/^(active_status|ad_type|country|media_type|q|publisher_platforms|content_languages|start_date|end_date)/.test(name) && value) {
        filters.push(name + "=" + value);
      }
    });
    filters.sort();
    var pageId = params.get("view_all_page_id") || "";
    return { pageId: /^\d+$/.test(pageId) ? pageId : "", filters: filters.join("&") };
  }

  function openVisit(memory, pageId, filters, now) {
    var next = memory || { id: pageId, name: "", cur: null, prev: null, ads: {} };
    if (next.cur && now - next.cur.last > SAME_VISIT) {
      /* a visit where Facebook showed nothing has nothing to compare with, so keep the one before it */
      var sawAds = Object.keys(next.ads).some(function (id) { return next.ads[id].l >= next.cur.start; });
      if (sawAds || next.cur.empty) next.prev = next.cur;
      next.cur = null;
    }
    if (!next.cur) next.cur = { start: now, last: now, filters: filters };
    else next.cur.filters = filters;
    return next;
  }

  /*
   * After a page opens, Facebook spells out its defaults in the address. That is still the
   * same search. Once they are spelled out, any difference is a new one.
   */
  function sameSearch(before, after) {
    var read = function (search) {
      var out = {};
      new URLSearchParams(search || "").forEach(function (value, name) {
        if (!/^(_rdc|_rdr|id|is_targeted_country)$/.test(name)) out[name] = value;
      });
      return out;
    };
    var a = read(before);
    var b = read(after);
    var kept = Object.keys(a).every(function (name) {
      return a[name] === b[name];
    });
    return kept && (!a["sort_data[mode]"] || Object.keys(a).length === Object.keys(b).length);
  }

  function toMs(value) {
    var n = Number(value) || 0;
    return n && n < 1e12 ? n * 1000 : n;
  }

  function record(memory, ads, now, factsOf) {
    ads.forEach(function (ad) {
      if (ad.pageId && ad.pageId !== memory.id) return;
      var item = memory.ads[ad.id];
      if (!item) item = memory.ads[ad.id] = { f: now, s: 0, x: 0 };
      if (ad.status === "Inactive") {
        if (item.s === 1) {
          item.x = now;
          /* saved before 2.11: the last sight of it was an active one */
          if (!item.a) item.a = item.l;
        }
        item.s = 0;
        if (toMs(ad.endDate)) item.e = toMs(ad.endDate);
      } else if (ad.status === "Active") {
        item.s = 1;
        item.x = 0;
        item.a = now;
        delete item.e;
      }
      item.l = now;
      /* left by version 2.7.0 */
      delete item.r;
      delete item.p;
      item.b = toMs(ad.startDate) || item.b || 0;
      item.q = memory.cur.filters;
      item.k = landingsOf(ad).map(function (landing) { return landing.key; }).slice(0, 5);
      item.t = String(ad.body || ad.title || item.t || "").replace(/\s+/g, " ").trim().slice(0, 90);
      if (factsOf && (ad.body || ad.title || ad.description || !item.c)) {
        var facts = factsOf(ad);
        item.c = facts.priceKeys.slice(0, 8);
        item.o = facts.offers.slice();
      }
      if (ad.pageName && ad.pageName !== "Unknown page") memory.name = ad.pageName;
    });
    memory.cur.last = now;
    if (ads.length) delete memory.cur.empty;
    if (ads.length && factsOf) memory.cur.facts = true;
    prune(memory, now);
    return memory;
  }

  function prune(memory, now) {
    var ids = Object.keys(memory.ads);
    ids.forEach(function (id) {
      if (now - memory.ads[id].l > KEEP_DAYS * DAY) delete memory.ads[id];
    });
    ids = Object.keys(memory.ads);
    if (ids.length <= MAX_ADS) return;
    ids.sort(function (a, b) {
      return memory.ads[a].l - memory.ads[b].l;
    });
    ids.slice(0, ids.length - MAX_ADS).forEach(function (id) {
      delete memory.ads[id];
    });
  }

  /*
   * How long an ad ran. exact: Meta gave the day it ended. Otherwise a floor, from its start
   * to the last time we saw it active. null when there is nothing to count from.
   */
  function ran(item) {
    if (!item.b) return null;
    var exact = item.s !== 1 && Boolean(item.e);
    var until = exact ? item.e : item.a || (item.s === 1 ? item.l : 0);
    var days = Math.floor((until - item.b) / DAY);
    return days > 0 ? { days: days, exact: exact } : null;
  }

  /*
   * Meta says the list ended. Its total is sometimes a little above what it sends, so allow
   * 5%, or one or two ads of a small list, but never more than a tenth of it: calling a list
   * complete too early tells the user that ads stopped.
   */
  function listComplete(ads, count, more) {
    if (more !== false) return false;
    return ads >= count * 0.95 || (count - ads <= 2 && ads >= count * 0.9);
  }

  /*
   * fresh:   first seen in this visit and started after the previous one. The date matters:
   *          an old ad the last visit never scrolled down to is not new.
   * stopped: was active when last seen, and we now see it inactive.
   * missing: was active last visit under the same filters and has not appeared yet.
   *          It may only need more scrolling. The page calls it "probably stopped"
   *          only once the whole list has loaded.
   */
  function changes(memory) {
    var out = { since: 0, fresh: [], stopped: [], missing: [], landings: [], sameFilters: true, comparable: false, wording: { prices: null, offers: null } };
    if (!memory || !memory.prev) return out;
    var cur = memory.cur;
    var prev = memory.prev;
    var known = {};
    out.since = prev.last;
    out.sameFilters = prev.filters === cur.filters;
    Object.keys(memory.ads).forEach(function (id) {
      var item = memory.ads[id];
      var row = { id: id, text: item.t || "", start: item.b, active: item.s === 1, ran: ran(item) };
      /* start dates are whole days, so allow for the day of the visit itself */
      var fresh = item.f >= cur.start && item.b && item.b + 1.5 * DAY >= prev.last;
      if (fresh) out.fresh.push(row);
      else (item.k || []).forEach(function (key) { known["$" + key] = true; });
      if (item.x && item.x >= cur.start) out.stopped.push(row);
      if (item.s === 1 && item.l < cur.start && item.l >= prev.start && item.q === cur.filters) out.missing.push(row);
    });
    out.fresh.forEach(function (row) {
      (memory.ads[row.id].k || []).forEach(function (key) {
        if (!known["$" + key] && out.landings.indexOf(key) === -1) out.landings.push(key);
      });
    });
    out.comparable = Boolean(prev.facts);
    if (out.comparable) out.wording = { prices: wording(memory, out.fresh, "c"), offers: wording(memory, out.fresh, "o") };
    var newest = function (a, b) {
      return b.start - a.start;
    };
    out.fresh.sort(newest);
    out.stopped.sort(newest);
    out.missing.sort(newest);
    return out;
  }

  /*
   * added: written in a fresh ad and in no older ad we know of.
   * gone:  written in an ad that was running last visit and in none running now.
   *        Only true once the whole list has loaded; the page checks that.
   */
  function wording(memory, fresh, field) {
    var isFresh = {};
    fresh.forEach(function (row) { isFresh[row.id] = true; });
    var older = {}, added = {}, running = {}, before = {};
    Object.keys(memory.ads).forEach(function (id) {
      var item = memory.ads[id];
      var seenNow = item.l >= memory.cur.start;
      var ranBefore = item.f < memory.cur.start && item.l >= memory.prev.start && (item.s === 1 || item.x >= memory.cur.start);
      (item[field] || []).forEach(function (key) {
        if (isFresh[id]) added[key] = (added[key] || 0) + 1;
        else older[key] = true;
        if (seenNow && item.s === 1) running[key] = true;
        if (ranBefore) before[key] = (before[key] || 0) + 1;
      });
    });
    var rows = function (map, not) {
      return Object.keys(map)
        .filter(function (key) { return !not[key]; })
        .map(function (key) { return { key: key, ads: map[key] }; })
        .sort(function (a, b) { return b.ads - a.ads; });
    };
    return { added: rows(added, older), gone: rows(before, running) };
  }

  /* One line per advertiser, from the last visit that showed any ads. */
  function summary(memory, daysBetween) {
    var ids = Object.keys(memory.ads);
    var visit = [memory.cur, memory.prev].filter(function (v) {
      return v && ids.some(function (id) { return memory.ads[id].l >= v.start; });
    })[0];
    var out = { id: memory.id, name: memory.name || memory.id, at: visit ? visit.last : memory.cur.last, filters: memory.cur.filters, seen: 0, count: 0, all: false, active: 0, long: 0, longest: 0, facts: false, prices: [], offers: [] };
    if (!visit) return out;
    out.count = visit.count || 0;
    out.all = Boolean(visit.all);
    var prices = {}, offers = {};
    ids.forEach(function (id) {
      var item = memory.ads[id];
      if (item.l < visit.start || (visit !== memory.cur && item.l > visit.last)) return;
      out.seen += 1;
      if (item.c) out.facts = true;
      if (item.s !== 1) return;
      out.active += 1;
      var days = item.b ? daysBetween(item.b, item.l) : 0;
      if (days >= 30) out.long += 1;
      out.longest = Math.max(out.longest, days);
      (item.c || []).forEach(function (key) { prices[key] = (prices[key] || 0) + 1; });
      (item.o || []).forEach(function (key) { offers[key] = (offers[key] || 0) + 1; });
    });
    var top = function (map) {
      return Object.keys(map)
        .map(function (key) { return { key: key, ads: map[key] }; })
        .sort(function (a, b) { return b.ads - a.ads; });
    };
    out.prices = top(prices);
    out.offers = top(offers);
    return out;
  }

  /* ---------- Backup file ---------- */

  var BACKUP = "mld-memory";

  function toBackup(stored, now) {
    var out = { type: BACKUP, version: 1, at: now, advertisers: [] };
    Object.keys(stored).forEach(function (key) {
      if (key.indexOf("mem:") === 0 && stored[key] && stored[key].cur) out.advertisers.push(stored[key]);
    });
    return out;
  }

  function number(value) {
    return typeof value === "number" && isFinite(value) && value > 0 ? value : 0;
  }

  function words(value, size) {
    return typeof value === "string" ? value.slice(0, size) : "";
  }

  function list(value, most) {
    return value.filter(function (x) { return typeof x === "string"; }).slice(0, most);
  }

  function cleanVisit(visit) {
    if (!visit || !number(visit.start) || !number(visit.last)) return null;
    var out = { start: visit.start, last: visit.last, filters: words(visit.filters, 2000) };
    if (number(visit.count)) out.count = visit.count;
    ["facts", "all", "empty"].forEach(function (flag) { if (visit[flag] === true) out[flag] = true; });
    return out;
  }

  /* The file comes from outside, so only known fields of the right type get in. */
  function fromBackup(text) {
    var file;
    try {
      file = JSON.parse(text);
    } catch (e) {
      return null;
    }
    if (!file || file.type !== BACKUP || file.version !== 1 || !Array.isArray(file.advertisers)) return null;
    var out = [];
    file.advertisers.forEach(function (raw) {
      var cur = raw && cleanVisit(raw.cur);
      if (!cur || !/^\d+$/.test(raw.id) || !raw.ads || typeof raw.ads !== "object") return;
      var ads = {};
      Object.keys(raw.ads).forEach(function (id) {
        var a = raw.ads[id];
        if (!/^\d+$/.test(id) || !a || !number(a.f) || !number(a.l)) return;
        ads[id] = { f: a.f, l: a.l, s: a.s === 1 ? 1 : 0, x: number(a.x), b: number(a.b), q: words(a.q, 2000), k: Array.isArray(a.k) ? list(a.k, 5) : [], t: words(a.t, 90) };
        if (number(a.a)) ads[id].a = a.a;
        if (number(a.e)) ads[id].e = a.e;
        if (Array.isArray(a.c)) ads[id].c = list(a.c, 8);
        if (Array.isArray(a.o)) ads[id].o = list(a.o, 20);
      });
      out.push({ id: String(raw.id), name: words(raw.name, 200), cur: cur, prev: cleanVisit(raw.prev), ads: ads });
    });
    return out;
  }

  /* Restoring never loses anything: the newer record of each ad wins, and the earlier first sight stays. */
  function mergeMemory(have, add) {
    if (!have || !have.cur) return add;
    var newer = add.cur.last > have.cur.last ? add : have;
    var ads = {};
    [have, add].forEach(function (side) {
      Object.keys(side.ads).forEach(function (id) {
        var a = ads[id];
        var b = side.ads[id];
        var win = Object.assign({}, !a || b.l > a.l ? b : a);
        if (a) {
          win.f = Math.min(a.f, b.f);
          if (a.a || b.a) win.a = Math.max(a.a || 0, b.a || 0);
          if (win.s !== 1 && (a.e || b.e)) win.e = win.e || a.e || b.e;
        }
        ads[id] = win;
      });
    });
    /* the visit to compare with is the latest one that ended before the current one began */
    var older = newer === add ? have : add;
    var prev = [newer.prev, older.cur, older.prev]
      .filter(function (visit) { return visit && visit.last < newer.cur.start; })
      .sort(function (a, b) { return b.last - a.last; })[0] || null;
    var out = { id: have.id, name: newer.name || older.name, cur: newer.cur, prev: prev, ads: ads };
    prune(out, newer.cur.last);
    return out;
  }

  return {
    summary: summary,
    toBackup: toBackup,
    fromBackup: fromBackup,
    mergeMemory: mergeMemory,
    landingKey: landingKey,
    landingsOf: landingsOf,
    listComplete: listComplete,
    landingGroups: landingGroups,
    parseSearch: parseSearch,
    openVisit: openVisit,
    record: record,
    sameSearch: sameSearch,
    changes: changes,
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = MLDInsights;
}
