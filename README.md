<p align="center">
  <img src="docs/screenshots/icon.png" alt="" width="96">
</p>

<h1 align="center">Browser Live Wallpaper</h1>

<p align="center">
  <strong>Your new tab, alive.</strong><br>
  Moving wallpapers for Chrome, Brave, Edge, Firefox, Zen and Opera, with a clock, weather, search and bookmarks that you place where you want them.
</p>

<p align="center">
  <a href="https://github.com/jxhnch/browser-live-wallpaper/releases/latest"><img src="https://img.shields.io/github/v/release/jxhnch/browser-live-wallpaper?style=flat-square&label=release&color=3b9bff" alt="Latest release"></a>
  <a href="https://github.com/jxhnch/browser-live-wallpaper/releases"><img src="https://img.shields.io/github/downloads/jxhnch/browser-live-wallpaper/total?style=flat-square&label=downloads&color=3b9bff" alt="Total downloads"></a>
  <img src="https://img.shields.io/badge/browser-Chrome%20%7C%20Brave%20%7C%20Edge%20%7C%20Firefox%20%7C%20Zen%20%7C%20Opera-3b9bff?style=flat-square" alt="Browsers: Chrome, Brave, Edge, Firefox, Zen and Opera">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-source--available-1a2133?style=flat-square" alt="License: source-available"></a>
</p>

<p align="center">
  <a href="https://github.com/jxhnch/browser-live-wallpaper/releases/latest"><b>Download</b></a> ·
  <a href="#features">Features</a> ·
  <a href="#install">Install</a> ·
  <a href="#privacy">Privacy</a>
</p>

<p align="center">
  <img src="docs/screenshots/live.webp" alt="New tab with the moving wallpapers Aurora, Waves and Starflight" width="900">
</p>

<table>
  <tr>
    <td width="33%"><a href="docs/screenshots/weather.png"><img src="docs/screenshots/weather.png" alt="New tab with weather and tiles"></a></td>
    <td width="33%"><a href="docs/screenshots/appearance.png"><img src="docs/screenshots/appearance.png" alt="Appearance settings next to the live preview"></a></td>
    <td width="33%"><a href="docs/screenshots/add.png"><img src="docs/screenshots/add.png" alt="Dialog for adding a wallpaper"></a></td>
  </tr>
  <tr>
    <td align="center">Weather and tiles</td>
    <td align="center">Settings with preview</td>
    <td align="center">Add your own</td>
  </tr>
</table>

Browser Live Wallpaper replaces the new tab page with a moving background. Pick a template or add your own video, then show only what you need. Everything else hides behind one small gear icon. It is free to use and source-available (not open source).

## Features

### Wallpapers

| | |
|---|---|
| **Templates** | 24 videos in 4K, sorted into mountains, space, aurora, water, nature and city |
| **Animations** | Aurora, Starflight and Waves are built in and need no download |
| **Your own files** | Videos, GIFs and images, also by drag & drop |
| **Links** | Paste a YouTube link or a direct link to a video |
| **Rotation** | A new wallpaper with every tab, or one each for morning, day, evening and night |
| **Look** | Smooth loops, speed, dim and blur |

### Arrange everything

Open the gear icon and drag the clock, date, weather, search bar, tiles and bookmarks bar in the live preview. The pencil on each element opens its settings, and the plus below the preview adds hidden elements such as the weather.

<p align="center">
  <img src="docs/screenshots/arrange.webp" alt="Dragging the clock, date, search bar and bookmarks bar to new places" width="900">
</p>

### On the page

- **Clock and date** with size, colour, weight, seconds and 12-hour format
- **Weather** for a place you choose, in °C or °F
- **Search bar** that uses the default search engine of your browser
- **Tiles** with your most visited pages or your own links
- **Bookmarks bar** with folders, transparent or in any colour

### Save power

The wallpaper pauses when you are idle. It can also pause when the browser is in the background and, where the browser reports it, when the computer runs on battery.

## Install

| Browser | File | How it opens |
|---|---|---|
| **Chrome, Brave, Edge** | `...-chromium.zip` | In every new tab |
| **Firefox** | `...-firefox.xpi` | In every new tab |
| **Zen** | `...-firefox.xpi` | With the toolbar icon. For every new tab, set `zen.urlbar.replace-newtab` to `false` in `about:config` |
| **Opera** | `...-opera.zip` | In every new tab. The extension switches from Opera's start page to the wallpaper, so the start page may flash briefly |

### Chrome, Brave, Edge and Opera

1. Download the ZIP file for your browser from the **[Releases page](https://github.com/jxhnch/browser-live-wallpaper/releases/latest)** and unpack it.
2. Open `chrome://extensions`, `brave://extensions`, `edge://extensions` or `opera://extensions`.
3. Turn on **Developer mode**.
4. Click **Load unpacked** and choose the unpacked folder.
5. Open a new tab.

To update, replace the files in the same folder and click the reload arrow on the extension card.

> [!IMPORTANT]
> **Do not remove the extension to update it.** Removing it deletes your wallpapers and settings.

### Firefox and Zen

1. Open the **[Releases page](https://github.com/jxhnch/browser-live-wallpaper/releases/latest)** in Firefox or Zen and click the `.xpi` file.
2. Allow the installation and click **Add**.
3. Open a new tab and choose to keep the change if the browser asks.

The file is signed by Mozilla, so the add-on stays installed. It needs version 142 or newer. To update, install the newer `.xpi` file the same way.

> [!NOTE]
> **Grey bar at the bottom of the new tab?** It comes from the browser. Right-click it and choose the option to hide it.

## Privacy

There are no accounts, no analytics and no server of our own. Settings, wallpapers, tiles and bookmarks stay in your browser. The extension only connects to these services:

| Service | When |
|---|---|
| **Mixkit** | Previews and downloads of the video templates |
| **YouTube** | Adding or playing a YouTube wallpaper |
| **Open-Meteo** | Weather, only when turned on. The chosen place is sent |
| **Other websites** | Direct links, only after you give permission |

The template videos are not part of this repository. They come from [Mixkit](https://mixkit.co) and are subject to its licence.

## Development

Plain HTML, CSS and JavaScript without dependencies. For Chrome, Brave and Edge, load the folder as an unpacked extension and reload it after changes. `node scripts/build.mjs` creates the packages for all browsers in `dist`.

## License

[Browser Live Wallpaper Source-Available License](LICENSE): free to use, including commercial use inside your own organization. Redistribution and independent forks are not allowed. Contributions are welcome through issues and pull requests.
