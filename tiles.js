let editedTile;
let draggedTile;

function normalizeUrl(text) {
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    return /^https?:$/.test(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function createTile(site, index, own) {
  const item = document.createElement("li");
  const link = document.createElement("a");
  const icon = document.createElement("img");
  const name = document.createElement("span");
  link.href = site.url;
  link.title = site.title || site.url;
  icon.src = faviconUrl(site.url);
  icon.alt = "";
  name.textContent = site.title || new URL(site.url).hostname;
  link.append(icon, name);
  item.append(link);
  if (!own) return item;

  link.draggable = false;
  item.draggable = true;
  item.addEventListener("dragstart", (event) => {
    draggedTile = index;
    event.dataTransfer.effectAllowed = "move";
  });
  item.addEventListener("dragover", (event) => {
    if (draggedTile !== undefined) event.preventDefault();
  });
  item.addEventListener("drop", (event) => {
    if (draggedTile === undefined) return;
    event.preventDefault();
    settings.tiles.splice(index, 0, ...settings.tiles.splice(draggedTile, 1));
    draggedTile = undefined;
    saveSettings();
    renderTiles();
  });
  item.addEventListener("dragend", () => {
    draggedTile = undefined;
  });

  const edit = document.createElement("button");
  edit.type = "button";
  edit.className = "edit";
  edit.title = "Edit";
  edit.setAttribute("aria-label", `Edit ${name.textContent}`);
  edit.append(createIcon("more"));
  edit.addEventListener("click", () => openTileDialog(index));
  item.append(edit);
  return item;
}

function createAddTile() {
  const item = document.createElement("li");
  const button = document.createElement("button");
  const name = document.createElement("span");
  button.type = "button";
  button.className = "new";
  name.textContent = "Add";
  button.append(createIcon("plus"), name);
  button.addEventListener("click", () => openTileDialog());
  item.append(button);
  return item;
}

async function renderTiles() {
  const own = settings.tileSource === "own";
  if (!own || !settings.tiles) {
    const top = (await chrome.topSites.get()).slice(0, 8).map(({ title, url }) => ({ title, url }));
    if (!own) {
      element("sites").replaceChildren(...top.map((site, index) => createTile(site, index, false)));
      return;
    }
    settings.tiles = top;
    saveSettings();
  }
  element("sites").replaceChildren(...settings.tiles.map((site, index) => createTile(site, index, true)), createAddTile());
}

function openTileDialog(index) {
  editedTile = index;
  const tile = settings.tiles[index];
  element("tileTitle").textContent = tile ? "Edit tile" : "New tile";
  element("tileUrl").value = tile?.url ?? "";
  element("tileName").value = tile?.title ?? "";
  element("tileMessage").textContent = "";
  element("tileDelete").hidden = !tile;
  element("tileDialog").showModal();
}

function finishTile() {
  saveSettings();
  element("tileDialog").close();
  renderTiles();
}

function bindTiles() {
  element("tileForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const url = normalizeUrl(element("tileUrl").value.trim());
    if (!url) {
      element("tileMessage").textContent = "This address is not valid.";
      return;
    }
    const tile = { title: element("tileName").value.trim(), url };
    if (editedTile === undefined) settings.tiles.push(tile);
    else settings.tiles[editedTile] = tile;
    finishTile();
  });
  element("tileDelete").addEventListener("click", () => {
    settings.tiles.splice(editedTile, 1);
    finishTile();
  });
}
