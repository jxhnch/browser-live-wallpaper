import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateRawSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const contents = [
  "background.js", "newtab.html", "newtab.css", "panel.css", "newtab.js", "panel.js", "layout.js",
  "tiles.js", "weather.js", "scenes.js", "catalog.js", "icons", "LICENSE"
];
const base = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));

const targets = {
  chromium: () => base,
  firefox: () => ({
    ...base,
    permissions: base.permissions.filter((name) => name !== "favicon"),
    background: { scripts: ["background.js"] },
    browser_specific_settings: {
      gecko: {
        id: "browser-live-wallpaper@jxhnch",
        strict_min_version: "142.0",
        data_collection_permissions: { required: ["none"], optional: ["locationInfo"] }
      }
    }
  }),
  opera: () => {
    const { chrome_url_overrides: removed, ...rest } = base;
    return { ...rest, permissions: [...base.permissions, "tabs"], description: "Live wallpapers with clock, weather, search and bookmarks." };
  }
};

function listFiles(folder) {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });
}

function createZip(folder) {
  const locals = [];
  const entries = [];
  let offset = 0;
  for (const path of listFiles(folder)) {
    const name = Buffer.from(relative(folder, path).replaceAll("\\", "/"));
    const data = readFileSync(path);
    const packed = deflateRawSync(data, { level: 9 });
    const header = Buffer.alloc(26);
    header.writeUInt16LE(20, 0);
    header.writeUInt16LE(8, 4);
    header.writeUInt16LE(33, 8);
    header.writeUInt32LE(crc32(data), 10);
    header.writeUInt32LE(packed.length, 14);
    header.writeUInt32LE(data.length, 18);
    header.writeUInt16LE(name.length, 22);
    const local = Buffer.concat([Buffer.from("PK\x03\x04"), header, name, packed]);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(offset, 10);
    entries.push(Buffer.concat([Buffer.from("PK\x01\x02\x14\x00"), header, tail, name]));
    locals.push(local);
    offset += local.length;
  }
  const directory = Buffer.concat(entries);
  const end = Buffer.alloc(18);
  end.writeUInt16LE(entries.length, 4);
  end.writeUInt16LE(entries.length, 6);
  end.writeUInt32LE(directory.length, 8);
  end.writeUInt32LE(offset, 12);
  return Buffer.concat([...locals, directory, Buffer.from("PK\x05\x06"), end]);
}

rmSync(dist, { recursive: true, force: true });
for (const [target, createManifest] of Object.entries(targets)) {
  const folder = join(dist, target);
  mkdirSync(folder, { recursive: true });
  for (const name of contents) cpSync(join(root, name), join(folder, name), { recursive: true });
  writeFileSync(join(folder, "manifest.json"), `${JSON.stringify(createManifest(), null, 2)}\n`);
  const file = `browser-live-wallpaper-${base.version}-${target}.zip`;
  writeFileSync(join(dist, file), createZip(folder));
  console.log(file);
}
