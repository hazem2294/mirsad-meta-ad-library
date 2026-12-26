(function () {
  if (window.__MLD_INTERCEPTOR__) return;
  window.__MLD_INTERCEPTOR__ = true;

  var BUFFER_LIMIT = 40;
  var buffer = [];

  function isReadableContentType(ct) {
    if (!ct || typeof ct !== "string") return false;
    var t = ct.toLowerCase();
    if (
      t.indexOf("video/") !== -1 ||
      t.indexOf("image/") !== -1 ||
      t.indexOf("audio/") !== -1
    ) {
      return false;
    }
    return (
      t.indexOf("json") !== -1 ||
      t.indexOf("text/") !== -1 ||
      t.indexOf("javascript") !== -1
    );
  }

  function postBatch(batch) {
    try {
      window.postMessage({ source: "mld-interceptor", ads: batch.ads, search: batch.search }, "*");
    } catch (e) {
      /* page may be closing */
    }
  }

  function emitAds(ads, search) {
    if ((!ads || !ads.length) && !search) return;
    var batch = { ads: ads || [], search: search };
    buffer.push(batch);
    if (buffer.length > BUFFER_LIMIT) {
      buffer = buffer.slice(buffer.length - BUFFER_LIMIT);
    }
    postBatch(batch);
  }

  window.addEventListener("message", function (event) {
    try {
      if (event.source !== window) return;
      var data = event.data;
      if (!data || data.source !== "mld-content" || data.type !== "ready") return;
      var snapshot = buffer.slice();
      buffer = [];
      for (var i = 0; i < snapshot.length; i++) {
        postBatch(snapshot[i]);
      }
    } catch (e) {
      /* ignore */
    }
  });

  function scan(payload) {
    try {
      var ads = MLD.adsFromPayload(payload);
      emitAds(ads, MLD.searchFromPayload(payload));
    } catch (e) {
      /* ignore malformed payloads */
    }
  }

  function fromText(text) {
    if (!text || text.length < 20) return;
    if (text.indexOf("ad_archive") === -1 && text.indexOf("adArchive") === -1 && text.indexOf("search_results_connection") === -1) return;
    scan(text);
  }

  var origFetch = window.fetch;
  if (typeof origFetch === "function") {
    window.fetch = function () {
      var args = arguments;
      return origFetch.apply(this, args).then(function (res) {
        try {
          if (res && res.headers && typeof res.headers.get === "function") {
            var ct = res.headers.get("content-type") || "";
            if (isReadableContentType(ct)) {
              var clone = res.clone();
              clone.text().then(fromText).catch(function () {});
            }
          }
        } catch (e) {}
        return res;
      });
    };
  }

  var origOpen = XMLHttpRequest.prototype.open;
  var origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (method, url) {
    try {
      this.__mldUrl = url;
    } catch (e) {}
    return origOpen.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function () {
    try {
      this.addEventListener("load", function () {
        try {
          if (this.responseType !== "" && this.responseType !== "text") return;
          var ct = "";
          if (typeof this.getResponseHeader === "function") {
            ct = this.getResponseHeader("content-type") || "";
          }
          if (!isReadableContentType(ct)) return;
          fromText(this.responseText);
        } catch (e) {}
      });
    } catch (e) {}
    return origSend.apply(this, arguments);
  };
})();
