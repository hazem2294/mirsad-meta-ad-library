/* global MLD, MLDInsights, chrome */
importScripts("shared.js", "insights.js");

var RECENT_KEY = "mldRecent";
var RECENT_LIMIT = 20;

function arrayBufferToBase64(buffer) {
  var bytes = new Uint8Array(buffer);
  var chunk = 0x8000;
  var parts = [];
  for (var i = 0; i < bytes.length; i += chunk) {
    parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunk)));
  }
  return btoa(parts.join(""));
}

function guessMime(filename, fallback) {
  var ext = String(filename || "")
    .split(".")
    .pop()
    .toLowerCase();
  if (ext === "mp4") return "video/mp4";
  if (ext === "webm") return "video/webm";
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  if (ext === "gif") return "image/gif";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  return fallback || "application/octet-stream";
}

async function rememberDownload(entry) {
  var stored = await chrome.storage.local.get({ mldRecent: [] });
  var recent = Array.isArray(stored[RECENT_KEY]) ? stored[RECENT_KEY] : [];
  recent.unshift({
    id: entry.id || "",
    advertiser: entry.advertiser || "Unknown page",
    filename: entry.filename || "",
    kind: entry.kind || "file",
    at: Date.now(),
  });
  if (recent.length > RECENT_LIMIT) recent = recent.slice(0, RECENT_LIMIT);
  await chrome.storage.local.set({ mldRecent: recent });
}

/* Every tab saves through here, one at a time and onto what is stored now, so that two tabs
   on one advertiser do not wipe each other's ads. */
var saves = Promise.resolve();
function saveMemory(message) {
  var mine = message.memory;
  if (!mine || !/^\d+$/.test(mine.id) || !mine.cur || !mine.ads) return Promise.resolve({ ok: false, error: "Bad memory" });
  var key = "mem:" + mine.id;
  var task = saves.then(async function () {
    var stored = await chrome.storage.local.get(key);
    var patch = {};
    patch[key] = MLDInsights.mergeMemory(stored[key], mine, true);
    await chrome.storage.local.set(patch);
    return { ok: true };
  });
  saves = task.catch(function () {});
  return task;
}

function isAllowedMediaUrl(rawUrl) {
  try {
    var u = new URL(rawUrl);
    if (u.protocol !== "https:") return false;
    var host = u.hostname.toLowerCase();
    return /(^|\.)fbcdn\.net$|(^|\.)fbsbx\.com$/.test(host);
  } catch (e) {
    return false;
  }
}

/* When another extension listens for download names, the browser drops the name passed to
   download() and falls back to the one in the link. Answering for our own files keeps it. */
var wantedNames = {};
chrome.downloads.onDeterminingFilename.addListener(function (item, suggest) {
  if (item.byExtensionId !== chrome.runtime.id || !wantedNames[item.url]) return;
  suggest({ filename: wantedNames[item.url], conflictAction: "uniquify" });
});

function startDownload(url, path) {
  wantedNames[url] = path;
  setTimeout(function () { delete wantedNames[url]; }, 60000);
  return chrome.downloads.download({ url: url, filename: path, saveAs: false, conflictAction: "uniquify" });
}

async function downloadUrl(url, filename) {
  var path = "MetaAdLibrary/" + filename;
  try {
    return await startDownload(url, path);
  } catch (e) {
    /* fall back to fetch + data URL */
  }
  var res = await fetch(url, { credentials: "omit", cache: "no-store" });
  if (!res.ok) throw new Error("HTTP " + res.status);
  var buf = await res.arrayBuffer();
  if (!buf || !buf.byteLength) throw new Error("empty file");
  if (buf.byteLength >= 12 * 1024 * 1024) {
    throw new Error("File too large for fallback download");
  }
  var b64 = arrayBufferToBase64(buf);
  var mime = guessMime(filename, res.headers.get("content-type"));
  var dataUrl = "data:" + mime + ";base64," + b64;
  return await startDownload(dataUrl, path);
}

async function downloadMedia(message) {
  var url = message.url;
  var filename = MLD.sanitizeFilename(message.filename || "ad.bin");
  if (!url) return { ok: false, error: "No media URL" };
  if (!isAllowedMediaUrl(url)) {
    return { ok: false, error: "Media URL must be https on fbcdn.net or fbsbx.com" };
  }
  if (MLD.isStreamUrl(url)) {
    return { ok: false, error: "This ad only exposed an .m3u8 stream, not a clean MP4." };
  }
  var downloadId = await downloadUrl(url, filename);
  await rememberDownload({
    id: message.adId,
    advertiser: message.advertiser,
    filename: filename,
    kind: message.kind || "file",
  });
  return { ok: true, downloadId: downloadId, filename: filename };
}

/* How the started files ended. A link Meta has expired starts like any other, then fails. */
async function checkDownloads(message) {
  var out = { ok: true, running: 0, failed: 0 };
  var ids = Array.isArray(message.ids) ? message.ids : [];
  for (var i = 0; i < ids.length; i++) {
    var item = (await chrome.downloads.search({ id: ids[i] }))[0];
    if (!item || item.byExtensionId !== chrome.runtime.id) continue;
    if (item.state === "in_progress") out.running += 1;
    else if (item.state === "interrupted" && !/^USER_/.test(item.error || "")) out.failed += 1;
  }
  return out;
}

/* The file is made in our own page; naming it here keeps other extensions from renaming it. */
async function downloadBackup(message) {
  if (String(message.url).indexOf("blob:" + chrome.runtime.getURL("")) !== 0) return { ok: false, error: "Not our file" };
  var downloadId = await startDownload(message.url, "MetaAdLibrary/" + MLD.sanitizeFilename(message.filename));
  return { ok: true, downloadId: downloadId };
}

async function openCompare() {
  await chrome.tabs.create({ url: chrome.runtime.getURL("compare.html") });
  return { ok: true };
}

async function downloadCsv(message) {
  var csv = message.csv || MLD.adsToCsv(message.ads || []);
  var filename = MLD.sanitizeFilename(message.filename || "ad-library-export.csv");
  var dataUrl = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
  var downloadId = await startDownload(dataUrl, "MetaAdLibrary/" + filename);
  return { ok: true, downloadId: downloadId };
}

chrome.runtime.onMessage.addListener(function (message, _sender, sendResponse) {
  if (!message || !message.type) return;
  var task;
  if (message.type === "mld-download") task = downloadMedia(message);
  else if (message.type === "mld-check") task = checkDownloads(message);
  else if (message.type === "mld-save") task = saveMemory(message);
  else if (message.type === "mld-csv") task = downloadCsv(message);
  else if (message.type === "mld-backup") task = downloadBackup(message);
  else if (message.type === "mld-compare") task = openCompare();
  else if (message.type === "mld-recent") {
    chrome.storage.local.get({ mldRecent: [] }).then(function (stored) {
      sendResponse({ ok: true, recent: stored.mldRecent || [] });
    });
    return true;
  } else {
    return;
  }
  task
    .then(function (result) {
      sendResponse(result);
    })
    .catch(function (error) {
      sendResponse({ ok: false, error: String(error && error.message ? error.message : error) });
    });
  return true;
});
