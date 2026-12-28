/**
 * Advertiser memory and landing page grouping. Pure functions, no browser APIs.
 *
 * Memory of one advertiser:
 *   { id, name, cur: {start, last, filters}, prev: {start, last, filters} | null, ads: { adId: record } }
 * Record: f first seen, l last seen, s active (1/0), b start date, x when we saw it stop,
 *         a last seen active, e end date Meta gave (both since 2.11),
 *         q filters it was last seen under, k landing keys, t short text,
 *         c prices written in it, o offers written in it (since 2.10)
 *         qs last seen under other filters {hash: time}, j read from Meta's data (not the card),
 *         m "v" video or "i" image (since 2.14),
 *         v version of the price reader, was {c, o, k, l} what it said the visit before (since 2.12)
 * by:     the visits made under other filters, {filters: {cur, prev}}. cur and prev are the filters in use.
 * Visit:  start, last, filters, saw ads were seen, facts prices and offers were recorded,
 *         count Meta's total, all the whole list was loaded, empty nothing was there
 */
var MLDInsights = (function () {
  var DAY = 86400000;
  var SAME_VISIT = 6 * 3600000;
  var KEEP_DAYS = 365;
  var MAX_ADS = 2000;
  var MAX_SCOPES = 8;
  /* raise it when prices or offers are read differently, or old records look like edited ads */
  var FACTS_VERSION = 4;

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
        filters.push(name + "=" + value.replace(/[%&+=#]/g, encodeURIComponent));
      }
    });
    var pageId = params.get("view_all_page_id") || "";
    return { pageId: /^\d+$/.test(pageId) ? pageId : "", filters: plainFilters(filters.join("&")) };
  }

  /* One name per set of filters: Facebook sometimes writes "all" in the address and sometimes not. */
  function plainFilters(filters) {
    return String(filters || "").split("&").filter(function (part) {
      return part && !/^(ad_type|media_type)=all$/.test(part);
    }).sort().join("&");
  }

  function advertiserUrl(id, filters) {
    var query = new URLSearchParams(filters || "");
    ["ad_type", "media_type"].forEach(function (name) { if (!query.has(name)) query.set(name, "all"); });
    query.set("view_all_page_id", id);
    query.set("search_type", "page");
    return "https://www.facebook.com/ads/library/?" + query.toString();
  }

  /* Memory saved before 2.13 may name one set of filters in two ways. */
  function tidyFilters(memory) {
    if (!memory || !memory.cur) return memory;
    var names = {};
    var add = function (visit) { if (visit) names[visit.filters || ""] = true; };
    add(memory.cur);
    add(memory.prev);
    Object.keys(memory.by || {}).forEach(function (name) { names[name] = true; add(memory.by[name].cur); add(memory.by[name].prev); });
    Object.keys(memory.ads).forEach(function (id) { if (memory.ads[id].q !== undefined) names[memory.ads[id].q] = true; });
    var renamed = {};
    Object.keys(names).forEach(function (name) { if (plainFilters(name) !== name) renamed[hash(name)] = hash(plainFilters(name)); });
    if (!Object.keys(renamed).length) return memory;
    var visit = function (v) { return v && Object.assign({}, v, { filters: plainFilters(v.filters) }); };
    var out = Object.assign({}, memory, { cur: visit(memory.cur), prev: visit(memory.prev), ads: {} });
    Object.keys(memory.ads).forEach(function (id) {
      var item = out.ads[id] = Object.assign({}, memory.ads[id]);
      if (item.q !== undefined) item.q = plainFilters(item.q);
      if (!item.qs) return;
      var seen = {};
      Object.keys(item.qs).forEach(function (key) {
        var to = renamed[key] || key;
        if (to === hash(item.q || "")) return;
        seen[to] = Math.max(seen[to] || 0, item.qs[key]);
      });
      if (Object.keys(seen).length) item.qs = seen;
      else delete item.qs;
    });
    var shown = function (v) { return sawAds(out, v) || v.empty; };
    var by = {};
    by[out.cur.filters] = { cur: out.cur, prev: out.prev };
    Object.keys(memory.by || {}).forEach(function (name) {
      var to = plainFilters(name);
      by[to] = mergeScope(by[to], { cur: visit(memory.by[name].cur), prev: visit(memory.by[name].prev) }, false, shown);
    });
    out.cur = by[out.cur.filters].cur;
    out.prev = by[out.cur.filters].prev;
    delete by[out.cur.filters];
    if (Object.keys(by).length) out.by = by;
    else delete out.by;
    return out;
  }

  function hash(text) {
    var h = 5381;
    for (var i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  /* When this ad was last seen under these filters. 0 when it never was. */
  function sight(item, filters) {
    if (item.q === filters) return item.l;
    return (item.qs && item.qs[hash(filters || "")]) || 0;
  }

  function sawAds(memory, visit) {
    return Boolean(visit.saw) || Object.keys(memory.ads).some(function (id) {
      var at = sight(memory.ads[id], visit.filters);
      return at >= visit.start && at <= visit.last;
    });
  }

  function trimScopes(by) {
    var names = Object.keys(by).sort(function (a, b) { return by[b].cur.last - by[a].cur.last; });
    names.slice(MAX_SCOPES).forEach(function (name) { delete by[name]; });
  }

  /* Each set of filters has its own visits: ads of one country must not count as another's. */
  function switchFilters(memory, filters, now) {
    var from = { cur: memory.cur, prev: memory.prev };
    var by = memory.by = memory.by || {};
    var to = by[filters];
    delete by[filters];
    var saw = sawAds(memory, from.cur) || from.cur.empty;
    if (saw || from.prev) by[from.cur.filters] = from;
    if (to) {
      memory.cur = to.cur;
      memory.prev = to.prev;
    } else {
      memory.cur = null;
      memory.prev = saw && now - from.cur.last > SAME_VISIT ? from.cur : from.prev;
    }
    trimScopes(by);
  }

  /* Facebook only spelled out its defaults in the address: the visit goes on under the longer name. */
  function renameFilters(memory, filters) {
    var cur = memory.cur;
    var old = cur.filters;
    Object.keys(memory.ads).forEach(function (id) {
      var item = memory.ads[id];
      if (item.q === old && item.l >= cur.start) item.q = filters;
    });
    var to = memory.by && memory.by[filters];
    cur.filters = filters;
    if (!to) return;
    delete memory.by[filters];
    if (cur.start - to.cur.last > SAME_VISIT) {
      memory.prev = sawAds(memory, to.cur) || to.cur.empty ? to.cur : to.prev;
    } else {
      cur.start = Math.min(cur.start, to.cur.start);
      memory.prev = to.prev;
    }
  }

  function openVisit(memory, pageId, filters, now, renamed) {
    var next = tidyFilters(memory) || { id: pageId, name: "", cur: null, prev: null, ads: {} };
    if (next.cur && next.cur.filters !== filters) {
      if (renamed) renameFilters(next, filters);
      else switchFilters(next, filters, now);
    }
    if (next.cur && now - next.cur.last > SAME_VISIT) {
      /* a visit where Facebook showed nothing has nothing to compare with, so keep the one before it */
      if (sawAds(next, next.cur) || next.cur.empty) next.prev = next.cur;
      next.cur = null;
    }
    if (!next.cur) next.cur = { start: now, last: now, filters: filters };
    return next;
  }

  /*
   * After a page opens, Facebook spells out its defaults in the address. That is still the
   * same search. Anything else that is added, a word or a media type, is a new one.
   */
  var DEFAULTS = /^(sort_data\[.*|search_type=.*|country=.*|active_status=.*|(ad|media)_type=all)$/;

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
    return kept && Object.keys(b).every(function (name) {
      return name in a || DEFAULTS.test(name + "=" + b[name]);
    });
  }

  function toMs(value) {
    var n = Number(value) || 0;
    return n && n < 1e12 ? n * 1000 : n;
  }

  function landingKeysOf(ad) {
    return landingsOf(ad).map(function (landing) { return landing.key; }).slice(0, 5);
  }

  function sameList(a, b) {
    return a.length === b.length && a.every(function (x) { return b.indexOf(x) !== -1; });
  }

  /* seenAt: when each ad really arrived. A tab left open must not pass old news off as fresh. */
  function record(memory, ads, now, factsOf, seenAt) {
    var cur = memory.cur;
    var arrived = function (ad) { return Math.min((seenAt && seenAt[ad.id]) || now, now); };
    /* a tab left open since an earlier visit: what arrives now belongs to a new one */
    var late = ads.map(arrived).filter(function (at) { return at - cur.last > SAME_VISIT; });
    if (late.length && cur.saw) {
      memory.prev = cur;
      cur = memory.cur = { start: Math.min.apply(null, late), last: Math.min.apply(null, late), filters: cur.filters, part: true };
    }
    var last = 0;
    ads.forEach(function (ad) {
      if (ad.pageId && ad.pageId !== memory.id) return;
      var item = memory.ads[ad.id];
      if (cur.start - arrived(ad) > SAME_VISIT) return;
      var at = Math.max(arrived(ad), cur.start);
      last = Math.max(last, at);
      if (item && item.l > at) return;
      /* the card says less than Meta's data did a moment ago */
      var poorer = item && item.j && ad.source === "dom" && at - item.l <= SAME_VISIT;
      if (!item) item = memory.ads[ad.id] = { f: at, s: 0, x: 0 };
      else if (item.l < cur.start && at - item.l > SAME_VISIT) {
        if (item.j && item.v === FACTS_VERSION && item.c) item.was = { c: item.c, o: item.o || [], k: item.k || [], l: item.l };
        else delete item.was;
      }
      if (ad.status === "Inactive") {
        if (item.s === 1) {
          item.x = at;
          /* saved before 2.11: the last sight of it was an active one */
          if (!item.a) item.a = item.l;
        }
        item.s = 0;
        if (toMs(ad.endDate)) item.e = toMs(ad.endDate);
      } else if (ad.status === "Active") {
        item.s = 1;
        item.x = 0;
        item.a = at;
        delete item.e;
      }
      if (item.q !== undefined && item.q !== cur.filters) {
        item.qs = item.qs || {};
        item.qs[hash(item.q)] = item.l;
      }
      if (item.qs) delete item.qs[hash(cur.filters)];
      item.l = at;
      /* left by version 2.7.0 */
      delete item.r;
      delete item.p;
      item.b = toMs(ad.startDate) || item.b || 0;
      item.q = cur.filters;
      if (!poorer) item.k = landingKeysOf(ad);
      if (ad.media && ad.media.length) item.m = ad.media.some(function (x) { return x.kind === "video"; }) ? "v" : "i";
      if (!poorer) item.t = String(ad.body || ad.title || item.t || "").replace(/\s+/g, " ").trim().slice(0, 90);
      if (!poorer && factsOf && (ad.body || ad.title || ad.description || !item.c)) {
        var facts = factsOf(ad);
        item.c = facts.priceKeys.slice(0, 8);
        /* the words around each price, in the order of c */
        if (facts.quotes && facts.quotes.length) item.w = facts.quotes.slice();
        else delete item.w;
        item.o = facts.offers.slice();
        item.v = FACTS_VERSION;
        if (ad.source === "json") item.j = 1;
        else delete item.j;
      }
      if (item.was && item.j && sameList(item.was.c, item.c) && sameList(item.was.o, item.o) && sameList(item.was.k, item.k)) delete item.was;
      if (ad.pageName && ad.pageName !== "Unknown page") memory.name = ad.pageName;
    });
    /* the last thing that arrived, not the last look at an idle tab */
    memory.cur.last = Math.max(memory.cur.last, ads.length ? last : now);
    if (ads.length) {
      delete memory.cur.empty;
      memory.cur.saw = true;
    }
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

  /* Every ad Meta counted has arrived. Only then does "not there" say anything about an ad. */
  function listExact(ads, count, more) {
    return more === false && ads >= count;
  }

  function without(a, b) {
    return a.filter(function (x) { return b.indexOf(x) === -1; });
  }

  /* What changed inside one ad since the visit before. null when nothing did. */
  function editOf(item) {
    if (!item.was || !item.j) return null;
    /* a catalog ad shows other products, with other links, every time it loads */
    var catalog = item.k.length > 1 || item.was.k.length > 1 || String(item.t).indexOf("{{") !== -1;
    var out = {
      prices: { from: without(item.was.c, item.c), to: without(item.c, item.was.c) },
      offers: { removed: without(item.was.o, item.o), added: without(item.o, item.was.o) },
      landings: catalog ? { removed: [], added: [] } : { removed: without(item.was.k, item.k), added: without(item.k, item.was.k) },
    };
    var some = [out.prices.from, out.prices.to, out.offers.removed, out.offers.added, out.landings.removed, out.landings.added];
    return some.some(function (x) { return x.length; }) ? out : null;
  }

  /*
   * Everything is said about the filters in use: an ad seen only under others is left out, and
   * "since" is the last visit under these filters even when others were opened in between.
   * fresh:   first seen after the previous visit and started after it. The date matters:
   *          an old ad the last visit never scrolled down to is not new.
   * stopped: was active when last seen, and we now see it inactive.
   * missing: was active last visit under the same filters and has not appeared yet.
   *          It may only need more scrolling. The page calls it "probably stopped"
   *          only once every ad has arrived.
   * edited:  the same ad, with another price, offer or landing page than last visit.
   * reached30: under 30 days at the last visit, still active and past 30 now.
   */
  function changes(memory, daysBetween) {
    var out = { since: 0, fresh: [], stopped: [], missing: [], landings: [], edited: [], reached30: [], sameFilters: true, comparable: false, wording: { prices: null, offers: null } };
    if (!memory || !memory.prev) return out;
    var cur = memory.cur;
    var prev = memory.prev;
    var known = {};
    var here = function (item) { return sight(item, cur.filters) >= cur.start; };
    out.since = prev.last;
    out.sameFilters = prev.filters === cur.filters;
    Object.keys(memory.ads).forEach(function (id) {
      var item = memory.ads[id];
      var row = { id: id, text: item.t || "", start: item.b, active: item.s === 1, ran: ran(item) };
      /* start dates are whole days, so allow for the day of the visit itself */
      var fresh = here(item) && item.f > prev.last && item.b && item.b + 1.5 * DAY >= prev.last;
      if (fresh) out.fresh.push(row);
      else (item.k || []).forEach(function (key) { known["$" + key] = true; });
      if (item.x && item.x > prev.last && here(item)) out.stopped.push(row);
      if (item.s === 1 && !here(item) && sight(item, cur.filters) >= prev.start) out.missing.push(row);
      if (!here(item) || item.f > prev.last) return;
      var edit = editSince(item, prev);
      if (edit) out.edited.push(Object.assign({}, row, edit));
      if (daysBetween && item.s === 1 && item.b && item.b <= prev.last && daysBetween(item.b, prev.last) < 30 && daysBetween(item.b, item.l) >= 30) out.reached30.push(row);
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
    out.edited.sort(newest);
    out.reached30.sort(newest);
    return out;
  }

  function editSince(item, prev) {
    return item.was && item.was.l >= prev.start ? editOf(item) : null;
  }

  /*
   * added: written in a fresh or an edited ad, and in no older ad we know of.
   * gone:  written in an ad that was running last visit and in none running now.
   *        Only true once every ad has arrived; the page checks that.
   */
  function wording(memory, fresh, field) {
    var isFresh = {};
    fresh.forEach(function (row) { isFresh[row.id] = true; });
    var older = {}, added = {}, running = {}, before = {};
    var sameFilters = memory.prev.filters === memory.cur.filters;
    Object.keys(memory.ads).forEach(function (id) {
      var item = memory.ads[id];
      var seenNow = sight(item, memory.cur.filters) >= memory.cur.start;
      var ranBefore = item.f <= memory.prev.last && (sameFilters ? sight(item, memory.cur.filters) : item.l) >= memory.prev.start &&
        (item.s === 1 || item.x > memory.prev.last);
      var edited = seenNow && !isFresh[id] && Boolean(editSince(item, memory.prev));
      var said = edited ? item.was[field] : item[field] || [];
      (item[field] || []).forEach(function (key) {
        if (isFresh[id] || (edited && said.indexOf(key) === -1)) added[key] = (added[key] || 0) + 1;
        if (seenNow && item.s === 1) running[key] = true;
      });
      said.forEach(function (key) {
        if (!isFresh[id]) older[key] = true;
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

  /* The last visit that showed any ads, under whichever filters. */
  function lastShown(memory) {
    var ids = Object.keys(memory.ads);
    /* an empty country opened last must not hide the one that has the ads */
    var others = Object.keys(memory.by || {}).reduce(function (all, name) {
      return all.concat(memory.by[name].cur, memory.by[name].prev);
    }, [memory.prev]).filter(Boolean).sort(function (a, b) { return b.last - a.last; });
    return [memory.cur].concat(others).filter(function (v) {
      return v && ids.some(function (id) { return sight(memory.ads[id], v.filters) >= v.start; });
    })[0];
  }

  /*
   * The memory seen from that visit, so that changes() speaks about it.
   * quiet:  the last look, under the same filters, found that nothing is running.
   * hidden: Facebook showed nothing after it, which says nothing about the ads.
   */
  function lastView(memory) {
    memory = tidyFilters(memory);
    var visit = lastShown(memory);
    if (!visit) return null;
    if (visit === memory.cur) return { memory: memory, visit: visit, state: "ok" };
    var name = Object.keys(memory.by || {}).filter(function (key) { return memory.by[key].cur === visit; })[0];
    if (name !== undefined) return { memory: Object.assign({}, memory, memory.by[name]), visit: visit, state: "ok" };
    return { memory: memory, visit: visit, state: memory.cur.empty && memory.cur.filters === visit.filters ? "quiet" : "hidden" };
  }

  /* the ads summary() counts */
  function lastAds(memory) {
    var view = lastView(memory);
    if (!view || view.state === "quiet") return [];
    var ads = view.memory.ads;
    return Object.keys(ads).filter(function (id) {
      var at = sight(ads[id], view.visit.filters);
      return at >= view.visit.start && (view.visit === view.memory.cur || at <= view.visit.last);
    }).map(function (id) { return { id: id, item: ads[id] }; });
  }

  /* One line per advertiser, from the last visit that showed any ads. */
  function summary(memory, daysBetween) {
    memory = tidyFilters(memory);
    var ids = Object.keys(memory.ads);
    var visit = lastShown(memory);
    var out = { id: memory.id, name: memory.name || memory.id, at: visit ? visit.last : memory.cur.last, filters: (visit || memory.cur).filters, seen: 0, count: 0, all: false, active: 0, long: 0, longest: 0, facts: false, prices: [], offers: [] };
    if (!visit) return out;
    out.count = visit.count || 0;
    out.all = Boolean(visit.all);
    var prices = {}, offers = {};
    ids.forEach(function (id) {
      var item = memory.ads[id];
      var at = sight(item, visit.filters);
      if (at < visit.start || (visit !== memory.cur && at > visit.last)) return;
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
    if (stored.mldFolders) out.folders = cleanFolders(stored.mldFolders);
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
    ["facts", "all", "empty", "saw"].forEach(function (flag) { if (visit[flag] === true) out[flag] = true; });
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
        if (Array.isArray(a.w)) ads[id].w = a.w.slice(0, 4).map(function (quote) { return words(quote, 80); });
        if (Array.isArray(a.o)) ads[id].o = list(a.o, 20);
        if (a.j === 1) ads[id].j = 1;
        if (a.m === "v" || a.m === "i") ads[id].m = a.m;
        if (number(a.v)) ads[id].v = a.v;
        if (a.was && number(a.was.l) && Array.isArray(a.was.c) && Array.isArray(a.was.o) && Array.isArray(a.was.k)) {
          ads[id].was = { c: list(a.was.c, 8), o: list(a.was.o, 20), k: list(a.was.k, 5), l: a.was.l };
        }
        if (a.qs && typeof a.qs === "object") {
          Object.keys(a.qs).slice(0, 20).forEach(function (key) {
            if (!/^[a-z0-9]{1,8}$/.test(key) || !number(a.qs[key])) return;
            ads[id].qs = ads[id].qs || {};
            ads[id].qs[key] = a.qs[key];
          });
        }
      });
      var clean = { id: String(raw.id), name: words(raw.name, 200), cur: cur, prev: cleanVisit(raw.prev), ads: ads };
      if (raw.by && typeof raw.by === "object") {
        clean.by = {};
        Object.keys(raw.by).slice(0, MAX_SCOPES).forEach(function (name) {
          var visit = raw.by[name] && cleanVisit(raw.by[name].cur);
          if (visit && visit.filters !== cur.filters) clean.by[visit.filters] = { cur: visit, prev: cleanVisit(raw.by[name].prev) };
        });
      }
      out.push(clean);
    });
    return out;
  }

  /* ---------- Folders: {list: [{id, name}], of: {pageId: folderId}} ---------- */

  function cleanFolders(raw) {
    var out = { list: [], of: {} };
    var known = {};
    (raw && Array.isArray(raw.list) ? raw.list : []).slice(0, 100).forEach(function (folder) {
      if (!folder || !/^[a-z0-9]{1,20}$/.test(folder.id) || known["$" + folder.id]) return;
      var name = words(folder.name, 60).trim();
      if (!name) return;
      known["$" + folder.id] = true;
      out.list.push({ id: folder.id, name: name });
    });
    var of = raw && raw.of && typeof raw.of === "object" ? raw.of : {};
    Object.keys(of).forEach(function (id) {
      if (/^\d+$/.test(id) && known["$" + of[id]]) out.of[id] = of[id];
    });
    return out;
  }

  function foldersFromBackup(text) {
    try {
      return cleanFolders(JSON.parse(text).folders);
    } catch (e) {
      return cleanFolders(null);
    }
  }

  /* A restore only adds: a competitor already in a folder stays in it. */
  function mergeFolders(have, add) {
    var out = cleanFolders(have);
    var to = {};
    cleanFolders(add).list.forEach(function (folder) {
      var same = out.list.filter(function (x) { return x.name === folder.name; })[0];
      if (!same) {
        same = { id: folder.id, name: folder.name };
        while (out.list.some(function (x) { return x.id === same.id; })) same.id = (same.id + "x").slice(-20);
        out.list.push(same);
      }
      to[folder.id] = same.id;
    });
    var of = cleanFolders(add).of;
    Object.keys(of).forEach(function (id) { if (!out.of[id]) out.of[id] = to[of[id]]; });
    return out;
  }

  /* a visit where Facebook withheld the ads is nothing to compare with */
  function latestBefore(visits, start) {
    return visits
      .filter(function (visit) { return visit && visit.last < start; })
      .sort(function (a, b) { return b.last - a.last; })[0] || null;
  }

  /* The visits of one set of filters, known from two places. */
  function mergeScope(have, add, live, shown) {
    if (!have) return add;
    var newer = add.cur.last > have.cur.last || (live && add.cur.last === have.cur.last) ? add : have;
    var older = newer === add ? have : add;
    if (newer.cur.start - older.cur.last > SAME_VISIT) {
      return { cur: newer.cur, prev: latestBefore([newer.prev, shown(older.cur) ? older.cur : null, older.prev], newer.cur.start) };
    }
    /* two tabs, or two copies, of one visit */
    var cur = Object.assign({}, newer.cur, { start: Math.min(newer.cur.start, older.cur.start) });
    ["facts", "saw"].forEach(function (flag) { if (older.cur[flag]) cur[flag] = true; });
    if (cur.saw) delete cur.empty;
    if (older.cur.count && !cur.count) cur.count = older.cur.count;
    if (older.cur.all && older.cur.count >= (cur.count || 0)) cur.all = true;
    if (cur.part && !older.cur.part) delete cur.part;
    return { cur: cur, prev: latestBefore([newer.prev, older.prev], cur.start) };
  }

  function mergeAds(a, b, live) {
    var win = Object.assign({}, b.l > a.l || (live && b.l === a.l) ? b : a);
    var other = b.l > a.l || (live && b.l === a.l) ? a : b;
    if (win.l - other.l <= SAME_VISIT) {
      /* read from the card in one tab and from Meta's data in the other: the data knows more */
      if (!win.j && other.j) delete win.w;
      if (!win.j && other.j) ["w", "c", "o", "k", "t", "v", "j", "was"].forEach(function (key) { if (other[key] !== undefined) win[key] = other[key]; });
      if (!win.was && other.was && win.j && editOf(Object.assign({}, win, { was: other.was }))) win.was = other.was;
    }
    win.f = Math.min(a.f, b.f);
    if (a.a || b.a) win.a = Math.max(a.a || 0, b.a || 0);
    if (win.s !== 1 && !win.e) {
      /* an end before the last active sight belongs to an earlier run */
      var end = Math.max(a.e || 0, b.e || 0);
      if (end && end >= (win.a || 0) - DAY) win.e = end;
    }
    var seen = {};
    [a, b].forEach(function (side) {
      var add = function (key, at) { seen[key] = Math.max(seen[key] || 0, at); };
      Object.keys(side.qs || {}).forEach(function (key) { add(key, side.qs[key]); });
      if (side.q !== undefined && side.q !== win.q) add(hash(side.q), side.l);
    });
    if (win.q !== undefined) delete seen[hash(win.q)];
    if (Object.keys(seen).length) win.qs = seen;
    else delete win.qs;
    return win;
  }

  /*
   * The newer record of each ad wins, and the earlier first sight stays.
   * live: a tab is saving over what is stored, so on a tie the tab is right.
   */
  function mergeMemory(have, add, live) {
    add = tidyFilters(add);
    if (!have || !have.cur) return add;
    have = tidyFilters(have);
    var newer = add.cur.last > have.cur.last || (live && add.cur.last === have.cur.last) ? add : have;
    var older = newer === add ? have : add;
    var ads = Object.assign({}, have.ads);
    Object.keys(add.ads).forEach(function (id) {
      ads[id] = ads[id] ? mergeAds(ads[id], add.ads[id], live) : add.ads[id];
    });
    var by = {};
    var shown = function (visit) { return visit.saw || visit.empty || sawAds(have, visit) || sawAds(add, visit); };
    [have, add].forEach(function (side) {
      var scopes = Object.assign({}, side.by);
      scopes[side.cur.filters] = { cur: side.cur, prev: side.prev };
      Object.keys(scopes).forEach(function (name) { by[name] = mergeScope(by[name], scopes[name], live, shown); });
    });
    var active = by[newer.cur.filters];
    delete by[newer.cur.filters];
    trimScopes(by);
    var out = { id: have.id, name: newer.name || older.name, cur: active.cur, prev: active.prev, ads: ads };
    if (Object.keys(by).length) out.by = by;
    prune(out, newer.cur.last);
    return out;
  }

  return {
    summary: summary,
    lastView: lastView,
    lastAds: lastAds,
    cleanFolders: cleanFolders,
    foldersFromBackup: foldersFromBackup,
    mergeFolders: mergeFolders,
    toBackup: toBackup,
    fromBackup: fromBackup,
    mergeMemory: mergeMemory,
    landingKey: landingKey,
    landingsOf: landingsOf,
    listComplete: listComplete,
    listExact: listExact,
    landingGroups: landingGroups,
    parseSearch: parseSearch,
    advertiserUrl: advertiserUrl,
    openVisit: openVisit,
    record: record,
    sameSearch: sameSearch,
    changes: changes,
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = MLDInsights;
}
