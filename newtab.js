const element = (id) => document.getElementById(id);
const isFirefox = location.protocol === "moz-extension:";
const canvas = element("canvas");
const image = element("image");
const youtube = element("youtube");
const slots = [[21, "slotNight"], [17, "slotEvening"], [11, "slotDay"], [6, "slotMorning"], [0, "slotNight"]];

const defaults = {
  selected: "scene:aurora", dim: 0, blur: 0, videoDim: 40, videoBlur: 5, speed: 100, smoothLoop: true, rotation: "off",
  slotMorning: "scene:waves", slotDay: "scene:waves", slotEvening: "scene:aurora", slotNight: "scene:stars",
  showClock: true, clockSize: 130, clockWeight: "200", seconds: false, hour12: false, clockColor: "#ffffff",
  showDate: true, dateFormat: "long", dateSize: 20, dateColor: "#ffffff",
  showSearch: true, searchWidth: 560, searchOpacity: 45, searchRadius: 30, searchColor: "#0a0c14",
  position: "center", font: "system", showBookmarks: true, showSites: true, showShortcuts: false,
  revision: 1, offsets: {}, barStyle: "clear", barColor: "#141415", barText: "auto",
  tileSource: "top", tiles: null, showWeather: false, city: null, weatherUnit: "celsius",
  pauseIdle: "1", pauseBackground: false, pauseBattery: true
};

const fonts = {
  system: '-apple-system, "SF Pro Display", "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'Consolas, Menlo, monospace',
  rounded: 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", sans-serif'
};

const dateFormats = {
  long: { weekday: "long", day: "numeric", month: "long" },
  full: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  short: { weekday: "short", day: "numeric", month: "short" },
  numeric: { day: "2-digit", month: "2-digit", year: "numeric" }
};

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem("settings")) ?? {};
    if (saved.shuffle) saved.rotation ??= "tab";
    delete saved.shuffle;
    if (!saved.revision && saved.barStyle === "browser") saved.barStyle = "clear";
    saved.revision = 1;
    return { ...defaults, ...saved };
  } catch {
    return { ...defaults };
  }
}

const settings = loadSettings();
const saveSettings = () => localStorage.setItem("settings", JSON.stringify(settings));

let database;
let current;
let frame = 0;
let objectUrl;
let video = element("videoA");
let spare = element("videoB");
let videoActive = false;
let fadeTimer;
let renderScene;
let resumeScene;
let paused = false;
let idle = false;
let idleTimer;
let windowFocused = true;
let battery;
const FADE_SECONDS = 1.5;

const request = (source) => new Promise((resolve, reject) => {
  source.onsuccess = () => resolve(source.result);
  source.onerror = () => reject(source.error);
});

function openDatabase() {
  const opening = indexedDB.open("wallpapers", 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore("files", { keyPath: "id", autoIncrement: true });
  return request(opening);
}

const store = (mode) => database.transaction("files", mode).objectStore("files");

function resetVideo(target) {
  target.pause();
  target.removeAttribute("src");
  target.load();
  target.hidden = true;
}

function clearStage() {
  cancelAnimationFrame(frame);
  clearTimeout(fadeTimer);
  fadeTimer = undefined;
  videoActive = false;
  renderScene = undefined;
  if (!youtube.hidden) youtube.removeAttribute("src");
  youtube.hidden = true;
  resetVideo(video);
  resetVideo(spare);
  image.removeAttribute("src");
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = undefined;
  canvas.hidden = image.hidden = true;
}

const canFade = () => settings.smoothLoop && Number.isFinite(video.duration) && video.duration > 2;

function setLayer(target, opacity, order, seconds = 0) {
  target.style.transition = seconds ? `opacity ${seconds}s linear` : "none";
  target.style.zIndex = order;
  target.style.opacity = opacity;
}

function updatePlayback() {
  for (const target of [video, spare]) {
    target.defaultPlaybackRate = target.playbackRate = settings.speed / 100;
  }
  commandYoutube("setPlaybackRate", settings.speed / 100);
  if (!videoActive) return;
  video.loop = !canFade();
  if (canFade() && !spare.hasAttribute("src")) {
    spare.src = objectUrl;
    spare.hidden = false;
    spare.playbackRate = settings.speed / 100;
    setLayer(spare, 0, 0);
  }
}

function crossfade() {
  if (!videoActive || fadeTimer || !canFade() || spare.readyState < 3) return;
  const rate = settings.speed / 100;
  const seconds = Math.min(FADE_SECONDS, video.duration / rate / 4);
  if ((video.duration - video.currentTime) / rate > seconds + 0.3) return;
  [video, spare] = [spare, video];
  video.loop = false;
  setLayer(spare, 1, 0);
  setLayer(video, 0, 1);
  video.play().catch(() => {});
  video.getBoundingClientRect();
  setLayer(video, 1, 1, seconds);
  fadeTimer = setTimeout(() => {
    fadeTimer = undefined;
    setLayer(spare, 0, 0);
    spare.pause();
    spare.currentTime = 0;
    updatePlayback();
  }, seconds * 1000 + 50);
}

function restart(event) {
  if (!videoActive || event.target !== video) return;
  video.currentTime = 0;
  video.play().catch(() => {});
}

function playScene(key) {
  const draw = scenes[key].create();
  const ctx = canvas.getContext("2d");
  canvas.hidden = false;
  let last;
  let time = 0;
  renderScene = (now) => {
    const ratio = devicePixelRatio;
    const width = Math.round(innerWidth * ratio);
    const height = Math.round(innerHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    time += ((now - (last ?? now)) / 1000) * (settings.speed / 100);
    last = now;
    draw(ctx, innerWidth, innerHeight, time);
    if (!paused) frame = requestAnimationFrame(renderScene);
  };
  resumeScene = () => {
    last = undefined;
    frame = requestAnimationFrame(renderScene);
  };
  frame = requestAnimationFrame(renderScene);
}

function commandYoutube(func, ...args) {
  if (youtube.hidden) return;
  youtube.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "https://www.youtube-nocookie.com");
}

function syncYoutube() {
  if (youtube.hidden) return;
  youtube.contentWindow?.postMessage(JSON.stringify({ event: "listening" }), "https://www.youtube-nocookie.com");
  commandYoutube("setPlaybackRate", settings.speed / 100);
  commandYoutube(paused ? "pauseVideo" : "playVideo");
  hideCaptions();
}

function hideCaptions() {
  commandYoutube("unloadModule", "captions");
  commandYoutube("unloadModule", "cc");
}

function readYoutubeMessage(event) {
  if (event.origin !== "https://www.youtube-nocookie.com" || event.source !== youtube.contentWindow) return;
  try {
    const message = JSON.parse(event.data);
    if (message.event === "onApiChange" || message.info?.playerState === 1) {
      hideCaptions();
      setTimeout(hideCaptions, 1000);
    }
  } catch {
    return;
  }
}

async function playYoutube(id) {
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [1],
    addRules: [{
      id: 1,
      condition: { initiatorDomains: [location.host], requestDomains: ["www.youtube-nocookie.com"], resourceTypes: ["sub_frame"] },
      action: { type: "modifyHeaders", requestHeaders: [{ header: "referer", operation: "set", value: `https://${location.host}.chromiumapp.org/` }] }
    }]
  });
  const options = new URLSearchParams({
    autoplay: 1, mute: 1, controls: 0, loop: 1, playlist: id, playsinline: 1, rel: 0, iv_load_policy: 3, hl: "en", disablekb: 1, enablejsapi: 1
  });
  youtube.src = `https://www.youtube-nocookie.com/embed/${id}?${options}`;
  youtube.hidden = false;
}

function setPaused(value) {
  if (paused === value) return;
  paused = value;
  commandYoutube(paused ? "pauseVideo" : "playVideo");
  if (videoActive && paused) {
    video.pause();
    spare.pause();
  } else if (videoActive) {
    video.play().catch(() => {});
  }
  if (renderScene && !paused) resumeScene();
}

function updatePaused() {
  setPaused(document.hidden || idle
    || (settings.pauseBackground && !windowFocused)
    || (settings.pauseBattery && Boolean(battery) && !battery.charging));
}

function noteActivity() {
  clearTimeout(idleTimer);
  idle = false;
  updatePaused();
  const minutes = Number(settings.pauseIdle);
  if (!minutes) return;
  idleTimer = setTimeout(() => {
    idle = true;
    updatePaused();
  }, minutes * 60000);
}

function playFile(file) {
  if (file.youtube) return playYoutube(file.youtube);
  objectUrl = URL.createObjectURL(file.blob);
  if (!file.blob.type.startsWith("video/")) {
    image.src = objectUrl;
    image.hidden = false;
    return undefined;
  }
  videoActive = true;
  video.src = objectUrl;
  video.hidden = false;
  video.loop = true;
  setLayer(video, 1, 1);
  updatePlayback();
  if (!paused) video.play().catch(() => {});
  return undefined;
}

async function show(key) {
  const [kind, value] = key.split(":");
  const file = kind === "file" ? await request(store("readonly").get(Number(value))) : undefined;
  current = file || scenes[value] ? key : defaults.selected;
  clearStage();
  if (file) await playFile(file);
  else playScene(current.split(":")[1]);
  applySettings();
  updateRows();
}

const allFiles = () => request(store("readonly").getAll());

const currentSlot = () => slots.find(([hour]) => new Date().getHours() >= hour)[1];

async function pickKey() {
  if (settings.rotation === "time") return settings[currentSlot()];
  if (settings.rotation === "off") return settings.selected;
  const keys = [...Object.keys(scenes).map((name) => `scene:${name}`), ...(await allFiles()).map(({ id }) => `file:${id}`)];
  return keys[Math.floor(Math.random() * keys.length)];
}

async function followTime() {
  if (settings.rotation === "time" && current !== settings[currentSlot()]) {
    await show(settings[currentSlot()]);
    await renderCards();
  }
}

async function select(key) {
  settings[settings.rotation === "time" ? currentSlot() : "selected"] = key;
  saveSettings();
  await show(key);
}

function createIcon(name) {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `#icon-${name}`);
  icon.append(use);
  return icon;
}

const knownIcons = new Map();

const hostOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

function letterIcon(host) {
  const letter = /[\p{L}\p{N}]/u.exec(host)?.[0].toUpperCase() ?? "?";
  const hue = [...host].reduce((sum, character) => (sum * 31 + character.codePointAt(0)) % 360, 7);
  const text = `<text x="16" y="22" font-family="system-ui, sans-serif" font-size="17" font-weight="600" text-anchor="middle" fill="#fff">${letter}</text>`;
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="hsl(${hue}, 50%, 42%)"/>${text}</svg>`)}`;
}

function faviconUrl(url) {
  if (!isFirefox) return chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(url)}&size=32`);
  const host = hostOf(url);
  return knownIcons.get(host) ?? letterIcon(host);
}

async function loadIcons() {
  for (const { url, favicon } of await chrome.topSites.get({ includeFavicon: true })) {
    if (favicon) knownIcons.set(hostOf(url), favicon);
  }
}

const isBookmark = ({ type }) => type !== "separator";

function createBookmark(node) {
  if (node.url) {
    const link = document.createElement("a");
    const icon = document.createElement("img");
    const name = document.createElement("span");
    link.href = node.url;
    link.title = node.title || node.url;
    icon.src = faviconUrl(node.url);
    icon.alt = "";
    name.textContent = node.title;
    link.append(icon, name);
    link.addEventListener("click", (event) => {
      if (/^https?:/.test(node.url) || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      chrome.tabs.update({ url: node.url });
    });
    return link;
  }
  const folder = document.createElement("details");
  const title = document.createElement("summary");
  const content = document.createElement("div");
  const name = document.createElement("span");
  name.textContent = node.title;
  title.append(createIcon("folder"), name);
  content.append(...node.children.filter(isBookmark).map(createBookmark));
  folder.append(title, content);
  return folder;
}

async function renderBookmarks() {
  const [root] = await chrome.bookmarks.getTree();
  const bar = root.children.find(({ id }) => id === "toolbar_____") ?? root.children[0];
  const folders = root.children.filter((folder) => folder !== bar && folder.children.length);
  element("bookmarks").replaceChildren(...[...bar.children, ...folders].filter(isBookmark).map(createBookmark));
}

function placeFolder(event) {
  const folder = event.target;
  if (!folder.open || folder.parentElement !== element("bookmarks")) return;
  const rect = folder.getBoundingClientRect();
  folder.classList.toggle("up", rect.top > innerHeight / 2);
  folder.classList.toggle("left", rect.left > innerWidth * 0.65);
}

function closeFolders(target) {
  for (const folder of document.querySelectorAll("#bookmarks details[open]")) {
    if (!folder.contains(target)) folder.open = false;
  }
}

const channels = (color) => [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));

function isLight(color) {
  const [red, green, blue] = channels(color);
  return red * 0.299 + green * 0.587 + blue * 0.114 > 150;
}

const isVideoShown = () => videoActive || !youtube.hidden;

function applySettings() {
  const dim = isVideoShown() ? settings.videoDim : settings.dim;
  const blur = isVideoShown() ? settings.videoBlur : settings.blur;
  const style = document.documentElement.style;
  const [red, green, blue] = channels(settings.searchColor);
  const values = {
    "--clock-size": `${settings.clockSize}px`,
    "--clock-weight": settings.clockWeight,
    "--clock-color": settings.clockColor,
    "--date-size": `${settings.dateSize}px`,
    "--date-color": settings.dateColor,
    "--search-width": `${settings.searchWidth}px`,
    "--search-radius": `${settings.searchRadius}px`,
    "--search-background": `rgba(${red}, ${green}, ${blue}, ${settings.searchOpacity / 100})`,
    "--font": fonts[settings.font]
  };
  for (const [name, value] of Object.entries(values)) style.setProperty(name, value);
  const stage = element("stage");
  stage.style.filter = blur ? `blur(${blur}px)` : "";
  stage.style.scale = blur ? "1.05" : "";
  updatePlayback();
  const bar = element("bookmarks");
  bar.dataset.style = settings.barStyle;
  bar.style.setProperty("--custom", settings.barColor);
  if (settings.barText === "auto") bar.style.removeProperty("--text");
  else bar.style.setProperty("--text", settings.barText);
  applyOffsets();
  bar.style.setProperty("--custom-text", isLight(settings.barColor) ? "#1f1f1f" : "#ffffff");
  document.body.dataset.position = settings.position;
  element("dim").style.opacity = dim / 100;
  const visibility = {
    time: settings.showClock, date: settings.showDate, search: settings.showSearch,
    sites: settings.showSites, bookmarks: settings.showBookmarks, shortcuts: settings.showShortcuts
  };
  for (const [id, visible] of Object.entries(visibility)) element(id).hidden = !visible;
  updateClock();
}

function updateClock() {
  const now = new Date();
  element("time").textContent = now.toLocaleTimeString("en-GB", {
    hour: settings.hour12 ? "numeric" : "2-digit", minute: "2-digit", second: settings.seconds ? "2-digit" : undefined, hour12: settings.hour12
  });
  element("date").textContent = now.toLocaleDateString("en-GB", dateFormats[settings.dateFormat]);
}

function bindPage() {
  document.addEventListener("click", (event) => closeFolders(event.target));
  element("bookmarks").addEventListener("toggle", placeFolder, true);

  for (const button of document.querySelectorAll("[data-url]")) {
    button.addEventListener("click", () => chrome.tabs.update({ url: button.dataset.url }));
  }

  element("search").addEventListener("submit", (event) => {
    event.preventDefault();
    const text = element("query").value.trim();
    if (text) chrome.search.query({ text, disposition: "CURRENT_TAB" });
  });

  document.addEventListener("visibilitychange", updatePaused);
  for (const type of ["pointermove", "pointerdown", "keydown", "wheel"]) {
    document.addEventListener(type, noteActivity, { passive: true });
  }
  chrome.windows.getCurrent().then((own) => {
    windowFocused = own.focused;
    updatePaused();
    chrome.windows.onFocusChanged.addListener((id) => {
      windowFocused = id === own.id;
      updatePaused();
    });
  });
  navigator.getBattery?.().then((manager) => {
    battery = manager;
    element("batteryRow").hidden = false;
    battery.addEventListener("chargingchange", updatePaused);
    updatePaused();
  }).catch(() => {});
  addEventListener("message", readYoutubeMessage);
  youtube.addEventListener("load", () => {
    setTimeout(syncYoutube, 500);
    setTimeout(syncYoutube, 2500);
  });
  noteActivity();

  for (const target of [video, spare]) {
    target.addEventListener("timeupdate", crossfade);
    target.addEventListener("loadedmetadata", updatePlayback);
    target.addEventListener("ended", restart);
  }

  for (const change of [chrome.bookmarks.onCreated, chrome.bookmarks.onRemoved, chrome.bookmarks.onChanged, chrome.bookmarks.onMoved]) {
    change.addListener(renderBookmarks);
  }
}

async function start() {
  document.body.classList.toggle("chrome", !navigator.brave && !isFirefox);
  document.body.classList.toggle("firefox", isFirefox);
  applySettings();
  setInterval(updateClock, 1000);
  bindPage();
  bindPanel();
  if (isFirefox) await loadIcons();
  renderTiles();
  refreshWeather();
  setInterval(refreshWeather, 60000);
  renderBookmarks();
  database = await openDatabase();
  await show(await pickKey());
  setInterval(followTime, 60000);
  await renderCards();
}
