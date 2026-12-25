const downloads = new Map();
const previews = new Map();
const ANIMATIONS = "Animations";
let category = "All";

const isFromGallery = (file) => file.quality === 2160;

function createPreview(key, build) {
  if (!previews.has(key)) previews.set(key, build());
  return previews.get(key);
}

function createScenePreview(key) {
  const preview = document.createElement("canvas");
  preview.width = 320;
  preview.height = 180;
  const ctx = preview.getContext("2d");
  ctx.scale(1 / 3, 1 / 3);
  scenes[key].create()(ctx, 960, 540, 4);
  return preview;
}

function createFilePreview(file) {
  if (file.youtube) {
    const preview = document.createElement("img");
    preview.alt = "";
    preview.src = `https://i.ytimg.com/vi/${file.youtube}/hqdefault.jpg`;
    return preview;
  }
  const isVideo = file.blob.type.startsWith("video/");
  const preview = document.createElement(isVideo ? "video" : "img");
  if (isVideo) {
    preview.muted = true;
    preview.preload = "metadata";
  }
  preview.src = URL.createObjectURL(file.blob) + (isVideo ? "#t=0.1" : "");
  return preview;
}

function createThumb(entry) {
  const preview = document.createElement("img");
  preview.loading = "lazy";
  preview.alt = "";
  preview.src = thumbUrl(entry);
  return preview;
}

function createCard({ id, name, preview, selected, badge, progress, onChoose, onRemove }) {
  const card = document.createElement("li");
  const choose = document.createElement("button");
  const frame = document.createElement("span");
  const title = document.createElement("span");
  choose.type = "button";
  choose.className = "choose";
  choose.dataset.card = id;
  choose.title = name;
  if (selected !== undefined) choose.setAttribute("aria-pressed", String(selected));
  choose.disabled = progress !== undefined;
  choose.addEventListener("click", onChoose);
  frame.className = "frame";
  title.className = "name";
  title.textContent = name;
  frame.append(preview);
  if (progress !== undefined) {
    const ring = document.createElement("span");
    ring.className = "ring";
    frame.append(ring);
    paintProgress(ring, progress);
  } else if (selected || badge) {
    const mark = document.createElement("span");
    mark.className = selected ? "mark active" : "mark";
    mark.append(createIcon(selected ? "check" : badge));
    frame.append(mark);
  }
  choose.append(frame, title);
  card.append(choose);
  if (onRemove) {
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove";
    remove.title = "Delete";
    remove.setAttribute("aria-label", `Delete ${name}`);
    remove.append(createIcon("close"));
    remove.addEventListener("click", onRemove);
    card.append(remove);
  }
  return card;
}

function paintProgress(ring, progress) {
  ring.style.setProperty("--progress", `${progress}%`);
  ring.textContent = progress;
}

async function choose(key) {
  await select(key);
  await renderCards();
}

async function removeFile(file) {
  const key = `file:${file.id}`;
  await request(store("readwrite").delete(file.id));
  const preview = previews.get(key);
  if (preview?.src.startsWith("blob:")) URL.revokeObjectURL(preview.src.split("#")[0]);
  previews.delete(key);
  for (const name of ["selected", ...slots.map(([, slot]) => slot)]) {
    if (settings[name] === key) settings[name] = defaults[name];
  }
  saveSettings();
  if (current === key) await show(await pickKey());
  await renderCards();
}

async function renderCards() {
  const files = await allFiles();
  const focused = document.activeElement?.dataset.card;

  const add = createCard({
    id: "add", name: "Add", preview: createPreview("add", () => createIcon("plus")), onChoose: openAddDialog
  });
  add.classList.add("add");

  const animated = Object.entries(scenes).filter(() => category === "All" || category === ANIMATIONS).map(([name, scene]) => {
    const key = `scene:${name}`;
    return createCard({
      id: key, name: scene.name, selected: current === key,
      preview: createPreview(key, () => createScenePreview(name)), onChoose: () => choose(key)
    });
  });

  const uploaded = files.filter((file) => !isFromGallery(file)).map((file) => {
    const key = `file:${file.id}`;
    return createCard({
      id: key, name: file.name, selected: current === key,
      preview: createPreview(key, () => createFilePreview(file)), onChoose: () => choose(key), onRemove: () => removeFile(file)
    });
  });

  const gallery = catalog.filter((entry) => category === "All" || entry.category === category).map((entry) => {
    const saved = files.find((file) => isFromGallery(file) && file.source === entry.id);
    return createCard({
      id: `gallery:${entry.id}`, name: entry.name, selected: Boolean(saved) && current === `file:${saved.id}`,
      badge: saved ? undefined : "download", progress: downloads.get(entry.id),
      preview: createPreview(`gallery:${entry.id}`, () => createThumb(entry)),
      onChoose: () => (saved ? choose(`file:${saved.id}`) : downloadEntry(entry)),
      onRemove: saved && (() => removeFile(saved))
    });
  });

  for (const select of document.querySelectorAll("[data-wallpapers]")) {
    const options = [
      ...Object.entries(scenes).map(([name, scene]) => new Option(scene.name, `scene:${name}`)),
      ...files.map((file) => new Option((isFromGallery(file) && catalog.find(({ id }) => id === file.source)?.name) || file.name, `file:${file.id}`))
    ];
    select.replaceChildren(...options);
    select.value = settings[select.dataset.setting];
  }

  element("own").replaceChildren(add, ...uploaded);
  element("gallery").replaceChildren(...animated, ...gallery);
  if (focused) document.querySelector(`[data-card="${focused}"]`)?.focus({ preventScroll: true });
}

function renderCategories() {
  const names = ["All", ANIMATIONS, ...new Set(catalog.map((entry) => entry.category))];
  const chips = names.map((name) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.textContent = name;
    chip.setAttribute("aria-pressed", String(name === category));
    chip.addEventListener("click", async () => {
      category = name;
      for (const other of chips) other.setAttribute("aria-pressed", String(other === chip));
      await renderCards();
    });
    return chip;
  });
  element("categories").replaceChildren(...chips);
}

async function fetchBlob(url, onProgress) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(response.statusText);
  const total = Number(response.headers.get("content-length"));
  const reader = response.body.getReader();
  const parts = [];
  let loaded = 0;
  let last = -1;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    loaded += value.length;
    const progress = total ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
    if (progress !== last) onProgress(progress);
    last = progress;
  }
  return new Blob(parts, { type: (response.headers.get("content-type") ?? "").split(";")[0] });
}

async function fetchVideo(entry) {
  const blob = await fetchBlob(videoUrl(entry), (progress) => {
    downloads.set(entry.id, progress);
    const ring = document.querySelector(`[data-card="gallery:${entry.id}"] .ring`);
    if (ring) paintProgress(ring, progress);
  });
  return new Blob([blob], { type: "video/mp4" });
}

function youtubeId(url) {
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  let id;
  if (host === "youtu.be") id = url.pathname.slice(1);
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = url.searchParams.get("v") ?? url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
  } else return undefined;
  return /^[\w-]{11}$/.test(id ?? "") ? id : null;
}

async function addYoutube(id) {
  const page = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
  const response = await fetch(`https://www.youtube.com/oembed?format=json&url=${page}`);
  if (response.status === 401 || response.status === 403) throw new Error("This video does not allow embedding.");
  if (!response.ok) throw new Error("The video was not found.");
  const { title } = await response.json();
  return request(store("readwrite").add({ name: title, youtube: id }));
}

async function addDirect(url) {
  const origins = [`${url.origin}/*`];
  const checking = chrome.permissions.contains({ origins });
  const granted = await chrome.permissions.request({ origins });
  const known = await checking;
  if (!granted) throw new Error("The video cannot be loaded without permission.");
  try {
    const blob = await fetchBlob(url, (progress) => {
      element("linkSubmit").textContent = `Loading ${progress}%`;
    }).catch(() => {
      throw new Error("The link could not be loaded.");
    });
    if (!/^(video|image)\//.test(blob.type)) throw new Error("The link does not point directly to a video or image.");
    const name = decodeURIComponent(url.pathname.split("/").pop()).replace(/\.[^.]+$/, "") || url.hostname;
    return await request(store("readwrite").add({ name, blob }));
  } finally {
    if (!known) chrome.permissions.remove({ origins });
  }
}

async function addLink(text) {
  let url;
  try {
    url = new URL(text);
  } catch {
    throw new Error("This is not a valid link.");
  }
  if (url.protocol !== "https:") throw new Error("The link must start with https://.");
  const id = youtubeId(url);
  if (id === null) throw new Error("This YouTube link does not contain a video.");
  return id ? addYoutube(id) : addDirect(url);
}

function openAddDialog() {
  element("linkMessage").textContent = "";
  element("addDialog").showModal();
}

async function downloadEntry(entry) {
  if (downloads.has(entry.id)) return;
  element("message").textContent = "";
  downloads.set(entry.id, 0);
  await renderCards();
  try {
    const blob = await fetchVideo(entry);
    const id = await request(store("readwrite").add({ name: entry.name, source: entry.id, quality: 2160, blob }));
    await select(`file:${id}`);
  } catch {
    element("message").textContent = `“${entry.name}” could not be downloaded.`;
  }
  downloads.delete(entry.id);
  await renderCards();
}

async function addFiles(files) {
  const message = element("message");
  message.textContent = "";
  let lastId;
  for (const file of files) {
    if (!/^(video|image)\//.test(file.type)) {
      message.textContent = `“${file.name}” is not supported.`;
      continue;
    }
    try {
      lastId = await request(store("readwrite").add({ name: file.name.replace(/\.[^.]+$/, ""), blob: file }));
    } catch {
      message.textContent = `“${file.name}” could not be saved.`;
    }
  }
  if (lastId !== undefined) await choose(`file:${lastId}`);
}

const settingEffects = {
  tileSource: () => renderTiles(),
  showWeather: () => toggleWeather(),
  weatherUnit: () => refreshWeather(),
  pauseIdle: () => noteActivity(),
  pauseBackground: () => updatePaused(),
  pauseBattery: () => updatePaused()
};
for (const key of ["rotation", ...slots.map(([, slot]) => slot)]) {
  settingEffects[key] = async () => {
    const next = await pickKey();
    if (next !== current) await show(next);
    await renderCards();
  };
}

function syncControls() {
  for (const control of document.querySelectorAll("[data-setting]")) {
    const value = settings[control.dataset.setting];
    if (control.type === "checkbox") control.checked = value;
    else if (control.type === "radio") control.checked = control.value === value;
    else control.value = value;
    showValue(control);
  }
  updateRows();
}

function updateRows() {
  const kind = isVideoShown() ? "video" : "still";
  for (const row of document.querySelectorAll("[data-kind]")) row.hidden = row.dataset.kind !== kind;
  element("backgroundTitle").textContent = kind === "video" ? "Background for videos" : "Background for animations and images";
  for (const row of document.querySelectorAll("[data-needs]")) {
    row.hidden = !row.dataset.needs.split(" ").every((need) => {
      const [key, value] = need.split("=");
      return value ? settings[key] === value : settings[key];
    });
  }
}

function showValue(control) {
  const output = control.nextElementSibling;
  if (output?.matches("output")) output.textContent = `${control.value}${output.dataset.unit === "%" ? "" : " "}${output.dataset.unit}`;
}

function changeSetting(control) {
  const key = control.dataset.setting;
  if (control.type === "checkbox") settings[key] = control.checked;
  else settings[key] = control.type === "range" ? Number(control.value) : control.value;
  if (key === "barColor") {
    settings.barStyle = "custom";
    document.querySelector("[data-setting=barStyle]").value = "custom";
  }
  if (key === "position") settings.offsets = {};
  saveSettings();
  applySettings();
  updateRows();
  showValue(control);
  settingEffects[key]?.();
}

function setPanel(open, restoreFocus = true) {
  const panel = element("panel");
  if (panel.inert === !open) return;
  panel.inert = !open;
  document.body.classList.toggle("editing", open);
  updatePreview();
  element("toggle").setAttribute("aria-expanded", String(open));
  if (open) element("close").focus({ preventScroll: true });
  else if (restoreFocus) element("toggle").focus({ preventScroll: true });
  else if (panel.contains(document.activeElement)) document.activeElement.blur();
}

function setHint(visible) {
  element("hint").hidden = !visible;
  if (!visible) localStorage.setItem("hintSeen", "1");
}

function bindPanel() {
  element("toggle").addEventListener("click", () => setPanel(true));
  element("close").addEventListener("click", () => setPanel(false));
  document.addEventListener("pointerdown", (event) => {
    if (!event.target.closest?.("#panel, #hint, #toggle, dialog, .movable, .pencil, #adder")) setPanel(false, false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
    if (!element("addMenu").hidden) {
      setAddMenu(false);
      element("addElement").focus({ preventScroll: true });
      return;
    }
    closeFolders(null);
    setPanel(false);
  });

  for (const tab of document.querySelectorAll("[name=tab]")) {
    tab.addEventListener("change", () => {
      for (const section of document.querySelectorAll("[data-tab]")) section.hidden = section.dataset.tab !== tab.value;
      element("content").scrollTop = 0;
    });
  }

  element("file").addEventListener("change", async (event) => {
    element("addDialog").close();
    await addFiles([...event.target.files]);
    event.target.value = "";
  });
  element("pickFile").addEventListener("click", () => element("file").click());
  for (const button of document.querySelectorAll("dialog [data-close]")) {
    button.addEventListener("click", () => button.closest("dialog").close());
  }
  element("linkForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const submit = element("linkSubmit");
    const message = element("linkMessage");
    message.textContent = "";
    submit.disabled = true;
    try {
      const id = await addLink(element("link").value.trim());
      element("link").value = "";
      element("addDialog").close();
      await choose(`file:${id}`);
    } catch (error) {
      message.textContent = error.message;
    }
    submit.disabled = false;
    submit.textContent = "Add";
  });

  document.addEventListener("dragover", (event) => {
    if (event.dataTransfer.types.includes("Files")) event.preventDefault();
  });
  document.addEventListener("drop", (event) => {
    if (!event.dataTransfer.files.length) return;
    event.preventDefault();
    addFiles([...event.dataTransfer.files]);
  });
  bindLayout();
  bindTiles();
  bindWeather();

  syncControls();
  for (const control of document.querySelectorAll("[data-setting]")) {
    control.addEventListener("input", () => changeSetting(control));
  }

  element("reset").addEventListener("click", () => {
    const kept = ["selected", "tiles", "city", ...slots.map(([, slot]) => slot)];
    Object.assign(settings, structuredClone(defaults), Object.fromEntries(kept.map((key) => [key, settings[key]])));
    saveSettings();
    syncControls();
    applySettings();
    noteActivity();
    renderTiles();
    refreshWeather();
    settingEffects.rotation();
  });

  element("showHint").addEventListener("click", () => {
    setPanel(false);
    setHint(true);
  });
  element("hintDone").addEventListener("click", () => setHint(false));
  element("version").textContent = `Version ${chrome.runtime.getManifest().version}`;
  if (!isFirefox && !localStorage.getItem("hintSeen")) setHint(true);
  renderCategories();
}

start();
