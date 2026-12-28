/**
 * What the saved competitors of one folder add up to. Counts and dates only, no scores.
 * Reads what the memory already holds: nothing here opens a page. Pure functions.
 */
var MLDReport = (function () {
  var Insights = typeof MLDInsights !== "undefined" ? MLDInsights : require("./insights.js");

  var Analysis = typeof MLDAnalysis !== "undefined" ? MLDAnalysis : require("./analysis.js");

  /* How one competitor writes a price, most used wording first: [{text, id, ads}] */
  function quotes(memory, key) {
    var found = {};
    Insights.lastAds(memory).forEach(function (ad) {
      var at = ad.item.s === 1 ? (ad.item.c || []).indexOf(key) : -1;
      if (at === -1) return;
      /* ads saved before 2.14.2 kept only the start of their copy */
      var text = (ad.item.w || [])[at] || Analysis.quoteOf(ad.item.t, key);
      if (!text) return;
      var row = found["$" + text] || (found["$" + text] = { text: text, id: ad.id, ads: 0 });
      row.ads += 1;
    });
    return Object.keys(found).map(function (name) { return found[name]; }).sort(function (a, b) { return b.ads - a.ads; });
  }

  function add(map, key, who, item, days) {
    var row = map[key] || (map[key] = { key: key, who: [], ads: 0, long: 0, longest: 0 });
    if (row.who.indexOf(who) === -1) row.who.push(who);
    row.ads += 1;
    if (days >= 30) row.long += 1;
    row.longest = Math.max(row.longest, days);
  }

  function rows(map) {
    return Object.keys(map).map(function (key) { return map[key]; }).sort(function (a, b) {
      return b.who.length - a.who.length || b.long - a.long || b.ads - a.ads;
    });
  }

  /* One competitor: the last visit against the one before it, under the same filters. */
  function newsOf(memory, daysBetween) {
    var view = Insights.lastView(memory);
    var out = { id: memory.id, name: memory.name || memory.id, state: "", since: 0, at: 0, opened: memory.cur.last, before: 0, waiting: 0, changes: null };
    if (!view) { out.state = "hidden"; out.at = memory.cur.last; return out; }
    out.at = view.visit.last;
    if (view.state !== "ok") { out.state = view.state; return out; }
    var changes = Insights.changes(view.memory, daysBetween);
    if (!changes.since || !changes.sameFilters) { out.state = "first"; return out; }
    var line = Insights.summary(memory, daysBetween);
    /* "not there" means something only when every ad Meta counted has arrived */
    var whole = line.all && line.count > 0 && line.seen >= line.count;
    out.since = changes.since;
    if (!whole) {
      out.waiting = changes.missing.length;
      changes.missing = [];
      if (changes.comparable) changes.wording.prices.gone = changes.wording.offers.gone = [];
    }
    var some = ["fresh", "stopped", "missing", "edited", "reached30", "landings"].some(function (name) { return changes[name].length; }) ||
      (changes.comparable && ["prices", "offers"].some(function (name) { return changes.wording[name].added.length || changes.wording[name].gone.length; }));
    out.state = some ? "news" : "same";
    out.changes = changes;
    return out;
  }

  function build(memories, daysBetween) {
    var out = { news: [], shown: 0, total: { active: 0, long: 0, fresh: 0, stopped: 0, missing: 0, edited: 0, reached30: 0 }, prices: [], offers: [], longest: [], formats: null };
    var prices = {}, offers = {}, kinds = {};
    var unknown = 0, seen = [];
    memories.forEach(function (memory) {
      var news = newsOf(memory, daysBetween);
      out.news.push(news);
      if (news.changes) ["fresh", "stopped", "missing", "edited", "reached30"].forEach(function (name) { out.total[name] += news.changes[name].length; });
      seen.push(news.state !== "hidden");
      if (news.state !== "hidden") out.shown += 1;
      Insights.lastAds(memory).forEach(function (ad) {
        var item = ad.item;
        if (item.s !== 1) return;
        /* seen before Meta stopped showing them: no longer known to run, so in no total or table */
        if (news.state === "hidden") {
          news.before += 1;
          return;
        }
        var days = item.b ? daysBetween(item.b, item.l) : 0;
        out.total.active += 1;
        if (days >= 30) out.total.long += 1;
        (item.c || []).forEach(function (key) { add(prices, key, news.name, item, days); });
        (item.o || []).forEach(function (key) { add(offers, key, news.name, item, days); });
        if (item.m) add(kinds, item.m === "v" ? "video" : "image", news.name, item, days);
        else unknown += 1;
        if (days >= 30) out.longest.push({ id: ad.id, text: item.t || "", days: days, name: news.name });
      });
    });
    out.prices = rows(prices);
    var shown = memories.filter(function (memory, at) { return seen[at]; });
    out.prices.forEach(function (row) {
      var each = shown.map(function (memory) { return quotes(memory, row.key); }).filter(function (list) { return list.length; });
      /* one from every competitor; a lone one may show two wordings */
      row.quotes = each.length === 1 ? each[0].slice(0, 2) : each.map(function (list) { return list[0]; }).slice(0, 3);
    });
    out.offers = rows(offers);
    out.formats = { list: ["video", "image"].map(function (key) { return kinds[key]; }).filter(Boolean), unknown: unknown };
    out.longest.sort(function (a, b) { return b.days - a.days; });
    /* those with news first, then the most recently opened */
    out.news.sort(function (a, b) { return (b.state === "news") - (a.state === "news") || b.at - a.at; });
    return out;
  }

  return { build: build, quotes: quotes };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = MLDReport;
}
