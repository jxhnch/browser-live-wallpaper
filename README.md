# Live Wallpaper

Live wallpapers for your new tab in Chrome and Brave.

![New tab](screenshots/start.png)

## Features

- 4K video templates, three built-in animations, and your own videos, GIFs and images
- YouTube links and direct links to videos
- Smooth loops, adjustable speed, dim and blur
- Change the wallpaper with every new tab or by time of day
- Clock, date, weather, search bar, tiles and bookmarks bar, all optional and customisable
- Drag every element to where you want it
- Pauses when idle, and optionally in the background or on battery

![Customise](screenshots/customise.png)

## Install

1. Download the ZIP file from the [latest release](../../releases/latest) and unpack it.
2. Open `chrome://extensions` or `brave://extensions`.
3. Turn on **Developer mode**.
4. Click **Load unpacked** and choose the unpacked folder.
5. Open a new tab.

To update, replace the files in the same folder and click the reload arrow on the extension card. Do not remove the extension, otherwise your wallpapers and settings are deleted.

## Privacy

There are no accounts, no analytics and no server of our own. Settings, wallpapers, tiles and bookmarks stay in your browser. The extension only connects to:

| Service | When |
| --- | --- |
| Mixkit | Previews and downloads of the video templates |
| YouTube | Adding or playing a YouTube wallpaper |
| Open-Meteo | Weather, only when turned on. The chosen location is sent |
| Other websites | Only for direct links, after you give permission |

Searches go to the default search engine of your browser.

## Good to know

- YouTube wallpapers are streamed, not saved. YouTube may show ads or its own controls.
- The template videos are not part of this repository. They come from Mixkit and are subject to its licence.
- The browser may show a grey bar at the bottom of the new tab. Right-click it to hide it.

## Development

Plain HTML, CSS and JavaScript without a build step. Load the folder as an unpacked extension and reload it after changes.
