const PANEL_SPACE = 404;
const PREVIEW_MARGIN = 14;
const SNAP_DISTANCE = 10;
const EDGE_GAP = 16;
const bar = element("bookmarks");
const movables = [...document.querySelectorAll(".movable")];

const addable = [
  ["time", "showClock", "Clock"], ["date", "showDate", "Date"], ["weather", "showWeather", "Weather"],
  ["search", "showSearch", "Search bar"], ["sites", "showSites", "Tiles"],
  ["shortcuts", "showShortcuts", "Quick access buttons"], ["bookmarks", "showBookmarks", "Bookmarks bar"]
];

const isEditing = () => document.body.classList.contains("editing");

function applyOffsets() {
  for (const target of movables) {
    const { x = 0, y = 0 } = settings.offsets[target.id] ?? {};
    target.style.translate = `${x}vw ${y}vh`;
  }
  bar.classList.toggle("floating", Boolean(settings.offsets.bookmarks));
}

function updatePreview() {
  const scale = isEditing() && innerWidth >= 900 ? (innerWidth - PANEL_SPACE - PREVIEW_MARGIN * 2) / innerWidth : 1;
  document.body.classList.toggle("preview", scale < 1);
  element("page").style.transform = scale < 1 ? `translateX(${PREVIEW_MARGIN}px) scale(${scale})` : "";
  element("pencils").hidden = !isEditing();
  element("adder").hidden = !isEditing();
  setAddMenu(false);
  placePencils();
  for (const target of movables) target.tabIndex = isEditing() ? 0 : -1;
}

function limit(value, size, low, high) {
  return size > high - low ? value : Math.min(Math.max(value, low), high - size);
}

function moveTo(target, start, deltaX, deltaY) {
  const { page, rect, offset } = start;
  const isBar = target === bar;
  const gap = isBar ? 0 : (EDGE_GAP * page.width) / innerWidth;
  const reserved = isBar || settings.offsets.bookmarks ? 0 : bar.getBoundingClientRect().height;
  let left = limit(rect.left + deltaX, rect.width, page.left + gap, page.right - gap);
  const top = limit(rect.top + deltaY, rect.height, page.top + reserved + gap, page.bottom - gap);
  const center = page.left + page.width / 2 - rect.width / 2;
  const snapped = Math.abs(left - center) < SNAP_DISTANCE;
  if (snapped) left = center;
  settings.offsets[target.id] = {
    x: offset.x + ((left - rect.left) / page.width) * 100,
    y: offset.y + ((top - rect.top) / page.height) * 100
  };
  if (isBar && left - page.left < SNAP_DISTANCE && top - page.top < SNAP_DISTANCE) delete settings.offsets.bookmarks;
  applyOffsets();
  return snapped;
}

function measure(target) {
  if (target === bar) bar.classList.add("floating");
  return {
    page: element("page").getBoundingClientRect(),
    rect: target.getBoundingClientRect(),
    offset: { x: 0, y: 0, ...settings.offsets[target.id] }
  };
}

function openSettingsFor(id) {
  const heading = [...document.querySelectorAll("[data-for]")].find((title) => title.dataset.for.split(" ").includes(id));
  const tab = document.querySelector(`[name=tab][value=${heading.closest("[data-tab]").dataset.tab}]`);
  tab.checked = true;
  tab.dispatchEvent(new Event("change"));
  heading.scrollIntoView({ block: "start" });
  const group = heading.nextElementSibling;
  document.querySelector(".flash")?.classList.remove("flash");
  group.getBoundingClientRect();
  group.classList.add("flash");
  group.querySelector("input, select").focus({ preventScroll: true });
}

function createPencil(target) {
  const pencil = document.createElement("button");
  const label = document.querySelector(`[data-for~="${target.id}"]`).textContent;
  pencil.type = "button";
  pencil.className = "pencil";
  pencil.title = `${label} settings`;
  pencil.setAttribute("aria-label", pencil.title);
  pencil.append(createIcon("pencil"));
  pencil.addEventListener("click", () => openSettingsFor(target.id));
  return pencil;
}

const isMissing = ([id, key]) => !settings[key] || (id === "weather" && !settings.city);

function addToPage(id, key) {
  const control = document.querySelector(`[data-setting=${key}]`);
  setAddMenu(false);
  control.checked = true;
  changeSetting(control);
  if (id === "weather" && !settings.city) {
    openSettingsFor(id);
    element("city").focus({ preventScroll: true });
  } else element(id).focus({ preventScroll: true });
}

function setAddMenu(open) {
  const menu = element("addMenu");
  menu.hidden = !open;
  element("addElement").setAttribute("aria-expanded", String(open));
  if (!open) return;
  const missing = addable.filter(([id]) => !isFirefox || id !== "shortcuts").filter(isMissing);
  menu.replaceChildren(...missing.map(([id, key, label]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.append(createIcon("plus"), label);
    button.addEventListener("click", () => addToPage(id, key));
    return button;
  }));
  if (missing.length) menu.firstElementChild.focus({ preventScroll: true });
  else {
    const note = document.createElement("p");
    note.textContent = "Everything is already on the page.";
    menu.append(note);
  }
}

let pencilFrame;

function placePencils() {
  cancelAnimationFrame(pencilFrame);
  if (!isEditing()) return;
  const page = element("page").getBoundingClientRect();
  movables.forEach((target, index) => {
    const rect = target.getBoundingClientRect();
    const pencil = element("pencils").children[index];
    pencil.hidden = !rect.width || !rect.height;
    const left = Math.min(rect.right - 6, page.right - 32);
    const top = Math.max(rect.top - 18, page.top + 4);
    pencil.style.transform = `translate(${left}px, ${top}px)`;
  });
  const adder = element("adder");
  const bottom = Math.min(page.bottom + 12, innerHeight - adder.offsetHeight - 12);
  adder.style.transform = `translate(${page.left + page.width / 2 - adder.offsetWidth / 2}px, ${bottom}px)`;
  pencilFrame = requestAnimationFrame(placePencils);
}

function bindMovable(target) {
  let drag;
  target.addEventListener("pointerdown", (event) => {
    if (!isEditing() || event.button) return;
    event.preventDefault();
    target.setPointerCapture(event.pointerId);
    target.classList.add("dragging");
    drag = { ...measure(target), startX: event.clientX, startY: event.clientY };
  });
  target.addEventListener("pointermove", (event) => {
    if (!drag) return;
    element("guide").hidden = !moveTo(target, drag, event.clientX - drag.startX, event.clientY - drag.startY);
  });
  target.addEventListener("lostpointercapture", () => {
    if (!drag) return;
    drag = undefined;
    applyOffsets();
    target.classList.remove("dragging");
    element("guide").hidden = true;
    saveSettings();
  });
  target.addEventListener("keydown", (event) => {
    const steps = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] };
    if (!isEditing() || !steps[event.key]) return;
    event.preventDefault();
    moveTo(target, measure(target), ...steps[event.key]);
    saveSettings();
  });
}

function bindLayout() {
  movables.forEach(bindMovable);
  element("pencils").append(...movables.map(createPencil));
  element("addElement").addEventListener("click", () => setAddMenu(element("addMenu").hidden));
  document.addEventListener("pointerdown", (event) => {
    if (!event.target.closest?.("#adder")) setAddMenu(false);
  });
  addEventListener("resize", updatePreview);
  element("resetLayout").addEventListener("click", () => {
    settings.offsets = {};
    saveSettings();
    applyOffsets();
  });
}
