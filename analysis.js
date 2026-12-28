/**
 * What the loaded ads of one advertiser add up to. Counts only, no scores. Pure functions.
 */
var MLDAnalysis = (function () {
  var DAY = 86400000;

  /* keepLines: same text and same length, but a run of spaces with a line break stays a "\n". */
  function plain(text, keepLines) {
    return String(text || "")
      /* read before letters are folded: "LE" is a currency and the French "le" is not */
      .replace(/د\s?\.\s?إ\.?/g, " aed")
      .replace(/د\s?\.\s?أ\.?/g, " jod")
      .replace(/(?<!\d\s?)\bL\.?E\b\.?(?=\s*[\d٠-٩])/g, "egp")
      .replace(/\bSR\b\.?/g, "sar")
      .replace(/\bMAD\b/g, "dmad")
      .replace(/\bdhs\b\.?/gi, "aed")
      .replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); })
      .replace(/٪/g, "%")
      .replace(/(\d)٫(?=\d)/g, "$1.")
      .replace(/[\u064b-\u0652\u0640\u200b-\u200f\u202a-\u202e]/g, "")
      .replace(/[إأآ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/(\d)[,٬](?=\d{3}(?!\d))/g, "$1")
      .replace(/\s+/g, function (run) { return keepLines && run.indexOf("\n") !== -1 ? "\n" : " "; })
      .toLowerCase();
  }

  var CURRENCIES = [
    ["جنيه", "جنيهات|جنيها|جنيه|ج\\.م\\.?|ج|egp|l\\.?e\\.?"],
    ["ريال قطري", "ريال قطري|ر\\.ق\\.?|qar"],
    ["ريال عماني", "ريال عماني|ر\\.ع\\.?|omr"],
    ["دينار عراقي", "دينار عراقي|د\\.ع\\.?|iqd"],
    ["دينار بحريني", "دينار بحريني|د\\.ب\\.?|bhd"],
    ["دينار أردني", "دينار اردني|jod"],
    ["درهم مغربي", "درهم مغربي|dmad"],
    ["ريال", "ريال|ر\\.س\\.?|sar"],
    ["درهم", "درهم|aed"],
    ["دينار", "دينار|د\\.ك\\.?|kwd"],
    ["دولار", "دولار|usd|\\$"],
    ["يورو", "يورو|eur|€"],
    ["£", "£|gbp"],
  ];
  var ANY = CURRENCIES.map(function (c) { return c[1]; }).join("|");
  /* three decimals are read for the dinar only (1000 fils); see add() in pricesOf */
  var NUM = "(\\d+(?:\\.\\d{1,3})?)";
  var END = "(?![a-z\\u0621-\\u064a])";
  /* these numbers are thresholds, savings or per-piece talk, not the asking price */
  var NOT_PRICE = /(اقل من|اكتر من|اكثر من|فوق|وفر|توفير|توفر|خصم|لحد|حتي|هدف|under|over|save|off|up to)\s*(ب|بـ)?\s*$/;

  /* "why spend 1000 pounds on an outing": the cost of something else */
  var SPEND = /(^|[^\u0621-\u064a])(ه|هت|ب|بت|ت|ي|ن|ا|هن|بن|بي|هي)?صرف(ت|تي|تو|توا|نا|و|وا|ي)?\s*(حوالي |اكتر من )?$/;
  var SPENT_ON = /^\s*(علي|في|كل)(?![\u0621-\u064a])/;

  /* "shipping by area: 65 for Cairo, 80 elsewhere" is a delivery fee */
  var DELIVERY = /(شحن|توصيل|shipping|delivery)(?!\s*(ال)?(مجان|ببلاش))[^.!|\n✅✔🔹]{0,60}$/;
  var SHIPPING_WORD = /شحن|توصيل|shipping|delivery/;
  /* a line that talks about the product is not part of the delivery talk above it */
  var PRODUCT_LINE = /سعر(?!\s*(ال)?(شحن|توصيل))|قطعه|قطعتين|قطع|علبه|عبوه|العرض|price/;
  /* but a line that announces fees keeps the lines under it */
  var FEE_HEADER = /[:=\-–]\s*$|مصاريف|تكلفه|رسوم|حسب|سعر (ال)?(شحن|توصيل)|خدمه (ال)?(شحن|توصيل)$|(شحن|توصيل).*(داخل|خارج|قاهره|جيزه|اسكندريه|دلتا|صعيد)|\bfees?\b|\bcost\b|^[^a-z\u0621-\u064a\d]*(ال)?(شحن|توصيل|shipping|delivery)[^a-z\u0621-\u064a\d]*$/;
  var PLACE = /قاهره|جيزه|اسكندريه|دلتا|صعيد|اقاليم|محافظات|وجه (بحري|قبلي)|القناه|سيناء|باقي|cairo|giza|alex/;
  var FOR_PLACE = /^\s*(لل?(قاهره|جيزه|اسكندريه|دلتا|صعيد|اقاليم|محافظات)|لباقي|داخل |خارج )/;

  /* before and after keep their line breaks. Without one the answer is DELIVERY alone. */
  function deliveryFee(before, after) {
    if (!DELIVERY.test(before.replace(/\n/g, " "))) return false;
    var lines = before.split("\n");
    var line = lines.pop();
    /* "delivery everywhere, price 350": the price is named after the delivery talk */
    if (/سعر(?!\s*(ال)?(شحن|توصيل))|\bprice\b/.test(line.split(SHIPPING_WORD).pop()) && SHIPPING_WORD.test(line)) return false;
    if (!lines.length || DELIVERY.test(line)) return true;
    if (PRODUCT_LINE.test(line)) return false;
    var header = lines.filter(function (item) { return SHIPPING_WORD.test(item); }).pop() || "";
    return FEE_HEADER.test(header) || PLACE.test(line) || FOR_PLACE.test(after);
  }

  function askingPrice(before, after) {
    var said = before.replace(/\n/g, " ");
    if (SPEND.test(said) && SPENT_ON.test(after)) return false;
    return !NOT_PRICE.test(said) && !deliveryFee(before, after);
  }

  /* "shipping 50 instead of 100": the delivery word sits right on the number */
  var FEE_PAIR = /(شحن|توصيل|shipping|delivery)\s*(لل?\S+\s*)?(ب|بـ|بقي|بس|فقط|[:=\-])?\s*$/;

  /* "350 instead of 600" with no currency: a price only when it is a discount and the phrase ends there */
  var BARE_PAIR = new RegExp("(^|[^\\d.])" + NUM + "\\s*(?:فقط |بس )?بدل(?:ا)?(?: من)?\\s*" + NUM + "(?=[ \\t]*(?:$|[\\n|!،,✅✔🔹🔥+)–-]|\\.(?!\\d)|(?:فقط|بس)(?![\\u0621-\\u064a])))", "g");
  var NO_CURRENCY = "(العملة مش مكتوبة)";

  function currencyOf(text) {
    for (var i = 0; i < CURRENCIES.length; i++) {
      if (new RegExp("^(?:" + CURRENCIES[i][1] + ")$").test(text)) return CURRENCIES[i][0];
    }
    return "";
  }

  function pricesOf(text) {
    var lines = plain(text, true);
    var body = lines.replace(/\n/g, " ");
    var out = [];
    /* Iraqi and Algerian ads write ten thousand as 10.000: there the dot is not a decimal */
    var dotIsThousands = /عراق|بغداد|جزاير|جزائر/.test(body);
    var add = function (raw, currency, old) {
      if (/\.\d{3}$/.test(raw)) {
        if (currency === "دينار عراقي" || (currency === "دينار" && dotIsThousands)) raw = raw.replace(".", "");
        else if (!/^(دينار|ريال عماني)/.test(currency)) return;
      }
      var value = Number(raw);
      if (!value || out.some(function (p) { return p.value === value && p.currency === currency; })) return;
      out.push({ value: value, currency: currency, old: Number(old) || 0 });
    };
    var pair = new RegExp(NUM + "\\s*(" + ANY + ")?\\s*(?:فقط |بس )?بدل(?:ا)?(?: من)?\\s*" + NUM + "\\s*(" + ANY + ")?" + END, "g");
    /* cut each read pair out of both copies, so their positions stay equal */
    var rest = "", restLines = "", last = 0, match;
    while ((match = pair.exec(body))) {
      var currency = currencyOf(match[2] || match[4]);
      if (!match[2] && !match[4]) continue;
      if (FEE_PAIR.test(body.slice(0, match.index)) && deliveryFee(lines.slice(0, match.index), lines.slice(pair.lastIndex))) continue;
      add(match[1], currency, match[3]);
      rest += body.slice(last, match.index) + " ";
      restLines += lines.slice(last, match.index) + " ";
      last = pair.lastIndex;
    }
    body = rest + body.slice(last);
    lines = restLines + lines.slice(last);
    var after = new RegExp("(^|[^\\d.])" + NUM + "\\s*(" + ANY + ")" + END, "g");
    while ((match = after.exec(body))) {
      if (askingPrice(lines.slice(0, match.index + match[1].length), lines.slice(after.lastIndex))) add(match[2], currencyOf(match[3]));
    }
    /* a code must not be the tail of a word: "amateur 10" is not 10 euro */
    var before = new RegExp("(\\$|€|£|(?<![a-z]|\\d\\s?)(?:egp|sar|aed|kwd|usd|eur|gbp|qar|omr|bhd|iqd|jod|dmad)|(?<![\\u0621-\\u064a]|\\d\\s?)(?:ر\\.[سقع]|ج\\.م|د\\.[كبع])\\.?)\\s*" + NUM, "g");
    while ((match = before.exec(body))) {
      if (askingPrice(lines.slice(0, match.index), lines.slice(before.lastIndex))) add(match[2], currencyOf(match[1]));
    }
    /* the currency is the one the rest of the copy uses; with two of them there is no telling which */
    var used = out.map(function (p) { return p.currency; }).filter(function (name, at, all) { return all.indexOf(name) === at; });
    var whole = plain(text, true);
    while (used.length < 2 && (match = BARE_PAIR.exec(whole))) {
      var value = Number(match[2]);
      var start = match.index + match[1].length;
      if (value < 10 || value >= Number(match[3]) || out.some(function (p) { return p.value === value; })) continue;
      if (/\.\d{3}$/.test(match[2]) || !askingPrice(whole.slice(0, start), whole.slice(BARE_PAIR.lastIndex))) continue;
      add(match[2], used[0] || NO_CURRENCY, match[3]);
    }
    BARE_PAIR.lastIndex = 0;
    return out;
  }

  var OFFERS = [
    ["cod", /(ال)?دفع\s*(كاش|نقدي|نقدا)?\s*(عند|بعد|وقت)\s*(ال)?(استلام|توصيل)|ادفع لما تستلم|cash on delivery/],
    ["freeShip", /(شحن|توصيل)\s*((ال)?مجان|ببلاش|فري(?![\u0621-\u064a])|علينا(?![\u0621-\u064a]))|free (shipping|delivery)/],
    ["shipExtra", /مصاريف (ال)?شحن|شحن حسب|\+\s*(ال)?شحن/],
    ["discount", /خصم|خصومات|تخفيض|discount|\d\s*% off|\bsale\b/],
    ["was", /\d\s*(\S{1,6}\s*)?(فقط |بس )?بدل(ا)?( من)?\s*\d/],
    ["bundle", /(قطعتين|\d+ قطع)\s*(ب|بـ)\s*\d|اشتري? .{0,20}(واحصل|وخد|هديه)|\bbuy \d.{0,12}get\b/],
    ["gift", /هديه (مجاني|مع)|هدايا مع|(معاه|معاها|معاهم|\+) ?هد(يه|ايا)|free gift/],
    ["warranty", /ضمان\s*(لمده |لحد )?(\d|سن|شهر|عام|ضد)|\bwarranty\b/],
    ["inspect", /معاينه/],
    ["returns", /استرجاع|استبدال|ارجاع مجاني|free returns|money.back/],
    ["installments", /تقسيط|\bvalu\b|installments?/],
    ["urgency", /لفتره (محدوده|قصيره)|قبل ما (العرض|يخلص)|العرض (محدود|ساري)|اخر فرصه|(ايام|يوم) فقط|limited time|last chance/],
  ];

  /* "without inspection", "there is no return": the words are there, the offer is not.
     Only a negation right before the phrase; "X nor Y" carries it to the second one. */
  var NEGATED = /(?:(?:^|[^\u0621-\u064a])و?(?:بدون|من غير|بلا|لا\s*يوجد|مفيش|ما\s?فيش|ليس هناك|لا(?=\s*(?:ال)?(?:استرجاع|استبدال|ارجاع)))\s*(?:اي\s+)?(?:(?:ال)?(?:استرجاع|استبدال|ارجاع|معاينه)\s*(?:ولا|او|و)\s*)?(?:ال)?|\b(?:no|without)\s+)$/;
  /* "no returns", "no exchange and no returns": a bare "no" counts only before these words */
  var NO_RETURNS = /(?:^|[^\u0621-\u064a])و?لا\s*(?:ال)?$/;
  var RETURNS_WORD = /^(?:استرجاع|استبدال|ارجاع)/;
  /* "there is no discount like this" praises the discount */
  var PRAISE = /^\S*\s*(زي |كده|احسن|اقوي|اكبر|بالشكل)/;

  function offered(body, pattern) {
    var every = new RegExp(pattern.source, "g");
    var match;
    while ((match = every.exec(body))) {
      var before = body.slice(0, match.index);
      if (RETURNS_WORD.test(match[0]) && NO_RETURNS.test(before)) continue;
      if (!NEGATED.test(before) || PRAISE.test(body.slice(every.lastIndex))) return true;
    }
    return false;
  }

  function offersOf(text) {
    var body = plain(text);
    return OFFERS.filter(function (offer) { return offered(body, offer[1]); }).map(function (offer) { return offer[0]; });
  }

  var OFFER_NAMES = {
    cod: "الدفع عند الاستلام",
    freeShip: "شحن مجاني",
    shipExtra: "الشحن على العميل",
    discount: "خصم",
    was: "سعر قديم مشطوب (بدل)",
    bundle: "عرض على كذا قطعة",
    gift: "هدية",
    warranty: "ضمان",
    inspect: "معاينة قبل الدفع",
    returns: "استرجاع أو استبدال",
    installments: "تقسيط",
    urgency: "استعجال (لفترة محدودة)",
  };

  /* Reading the copy is the slow part, and the page is scanned often: read each text once. */
  var read = {};
  function factsOf(ad) {
    var copy = copyOf(ad);
    var known = read[ad.id];
    if (known && known.copy === copy) return known;
    var facts = { copy: copy, prices: pricesOf(copy), offers: offersOf(copy) };
    facts.priceKeys = facts.prices.map(priceKey);
    facts.quotes = facts.priceKeys.slice(0, 4).map(function (key) { return quoteOf(copy, key); });
    if (ad.id) read[ad.id] = facts;
    return facts;
  }

  /*
   * The advertiser's own words around a price, copied and never explained: "the piece for 54"
   * is a share of a box in one ad and the whole product in the next. Only the reader can tell.
   */
  var AROUND = 8;
  function quoteOf(text, key) {
    var value = parseFloat(key);
    var has = function (part) {
      return (plain(part).match(/\d+(?:\.\d+)?/g) || []).some(function (n) { return Number(n) === value || Number(n.replace(".", "")) === value; });
    };
    var reads = function (part) { return pricesOf(part).some(function (p) { return p.value === value; }); };
    var lines = String(text || "").split("\n").filter(has);
    var line = lines.filter(reads)[0] || lines[0];
    if (!line) return "";
    var parts = line.trim().split(/\s+/);
    var spots = parts.map(function (part, at) { return has(part) ? at : -1; }).filter(function (at) { return at !== -1; });
    if (!spots.length) return "";
    var near = function (at) { return parts.slice(Math.max(0, at - 1), at + 4).join(" "); };
    var spot = spots.filter(function (at) { return reads(near(at)); })[0];
    if (spot === undefined) spot = spots[0];
    var from = Math.max(0, spot - AROUND), to = Math.min(parts.length, spot + AROUND);
    var cut = function () { return (from ? "… " : "") + parts.slice(from, to).join(" ") + (to < parts.length ? " …" : ""); };
    while (cut().length > 80 && to - from > 1) {
      if (spot - from >= to - 1 - spot) from += 1;
      else to -= 1;
    }
    return cut().slice(0, 80);
  }

  function priceKey(price) {
    return price.value + " " + price.currency;
  }

  function copyOf(ad) {
    return [ad.body, ad.title, ad.description].filter(Boolean).join(" \n ");
  }

  function toMs(value) {
    var n = Number(value) || 0;
    return n && n < 1e12 ? n * 1000 : n;
  }

  /* Library dates are whole days on Meta's clock. */
  var calendar = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" });
  function dayOf(ms) {
    return Date.parse(calendar.format(ms) + "T12:00:00Z");
  }

  function launches(ads) {
    var days = ads.map(function (ad) { return toMs(ad.startDate); }).filter(Boolean).map(dayOf);
    if (!days.length) return { unit: "day", rows: [], older: 0 };
    var newest = Math.max.apply(null, days);
    var span = (newest - Math.min.apply(null, days)) / DAY;
    var unit = span <= 13 ? "day" : span <= 70 ? "week" : "month";
    var map = {};
    days.forEach(function (day) {
      var key = day;
      if (unit === "week") key = newest - Math.floor((newest - day) / (7 * DAY)) * 7 * DAY - 6 * DAY;
      if (unit === "month") { var d = new Date(day); key = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1, 12); }
      map[key] = (map[key] || 0) + 1;
    });
    var rows = Object.keys(map).map(function (key) {
      var at = Number(key);
      var d = new Date(at);
      var end = unit === "month" ? Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1, 12) : at + (unit === "week" ? 7 : 1) * DAY;
      return { at: at, end: end, count: map[key] };
    });
    rows.sort(function (a, b) { return b.at - a.at; });
    var older = rows.slice(8).reduce(function (sum, row) { return sum + row.count; }, 0);
    return { unit: unit, rows: rows.slice(0, 8), older: older };
  }

  function startedBetween(ad, at, end) {
    var start = toMs(ad.startDate);
    var day = start ? dayOf(start) : 0;
    return Boolean(start) && day >= at && day < end;
  }

  function ageOf(ad) {
    if (ad.status === "Inactive") return "stopped";
    if (ad.status !== "Active") return "";
    return ad.days >= 30 ? "long" : ad.days >= 7 ? "mid" : "young";
  }

  function ages(ads) {
    var out = { young: 0, mid: 0, long: 0, stopped: 0, stoppedLongest: 0 };
    ads.forEach(function (ad) {
      var age = ageOf(ad);
      if (age) out[age] += 1;
      if (age === "stopped") out.stoppedLongest = Math.max(out.stoppedLongest, ad.days || 0);
    });
    return out;
  }

  /* Ads that open with the same words are versions of one idea. */
  function ideaKey(ad) {
    var text = plain(ad.body || ad.title);
    if (text.indexOf("{{") !== -1) return "";
    return text.replace(/https?:\S+/g, "").replace(/[^a-z0-9\u0621-\u064a\u00c0-\u024f\u0400-\u04ff\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/g, "").slice(0, 60);
  }

  function ideas(ads) {
    var map = {};
    var without = 0;
    ads.forEach(function (ad) {
      var key = ideaKey(ad);
      if (!key) { without += 1; return; }
      var idea = map["$" + key] || (map["$" + key] = { key: key, text: ad.body || ad.title, ads: [], active: 0, longest: null });
      idea.ads.push(ad);
      if (ad.status === "Active") idea.active += 1;
      if (!idea.longest || (ad.days || 0) > (idea.longest.days || 0)) idea.longest = ad;
    });
    var list = Object.keys(map).map(function (key) { return map[key]; });
    list.sort(function (a, b) { return b.ads.length - a.ads.length || (b.longest.days || 0) - (a.longest.days || 0); });
    return { list: list, without: without };
  }

  /* how many of the ads behind a price or an offer are still running, and for how long */
  function hold(item, ad) {
    item.ads += 1;
    if (ad.status !== "Active") return;
    item.active += 1;
    if (ad.days >= 30) item.long += 1;
    item.longest = Math.max(item.longest, ad.days || 0);
  }

  function tally(ads) {
    var prices = {};
    var offers = {};
    ads.forEach(function (ad) {
      var facts = factsOf(ad);
      facts.prices.forEach(function (price) {
        var key = priceKey(price);
        var item = prices[key] || (prices[key] = { key: key, value: price.value, currency: price.currency, old: 0, ads: 0, active: 0, long: 0, longest: 0 });
        hold(item, ad);
        item.old = item.old || price.old;
      });
      facts.offers.forEach(function (name) {
        hold(offers[name] || (offers[name] = { name: name, ads: 0, active: 0, long: 0, longest: 0 }), ad);
      });
    });
    return {
      prices: Object.keys(prices).map(function (key) { return prices[key]; }).sort(function (a, b) { return b.long - a.long || b.ads - a.ads || a.value - b.value; }),
      offers: Object.keys(offers).map(function (name) { return offers[name]; }).sort(function (a, b) { return b.long - a.long || b.ads - a.ads; }),
    };
  }

  function formatOf(ad) {
    var media = ad.media || [];
    if (media.some(function (item) { return item.kind === "video"; })) return "video";
    return media.length ? "image" : "";
  }

  function formats(ads) {
    var none = function (name) { return { name: name, ads: 0, active: 0, long: 0, longest: 0 }; };
    var out = { video: none("video"), image: none("image") };
    ads.forEach(function (ad) {
      if (formatOf(ad)) hold(out[formatOf(ad)], ad);
    });
    return out;
  }

  function analyze(ads) {
    var sums = tally(ads);
    return { total: ads.length, launches: launches(ads), ages: ages(ads), ideas: ideas(ads), prices: sums.prices, offers: sums.offers, formats: formats(ads) };
  }

  return { OFFER_NAMES: OFFER_NAMES, pricesOf: pricesOf, offersOf: offersOf, launches: launches, ideas: ideas, analyze: analyze, factsOf: factsOf, quoteOf: quoteOf, startedBetween: startedBetween, ageOf: ageOf, ideaKey: ideaKey, formatOf: formatOf };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = MLDAnalysis;
}
