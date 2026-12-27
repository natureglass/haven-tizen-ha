# Haven

A home screen for Samsung Tizen TVs, powered by Home Assistant. Your apps, sensors, lights, cameras,
weather, energy, Jellyfin films, music and photos, on pages you slide between with the remote.

![Haven Home page, dark theme](docs/screenshots/home-dark.jpg)

## Contents

- [Why](#why)
- [Features](#features)
- [Screenshots](#screenshots)
- [Requirements](#requirements)
- **[Setup](#setup)**
  - [1. A token for the TV](#1-a-token-for-the-tv)
  - [2. Install on the TV](#2-install-on-the-tv)
  - [3. Optional: Home Assistant files](#3-optional-home-assistant-files)
  - [4. Optional: open Haven when the TV turns on](#4-optional-open-haven-when-the-tv-turns-on)
- [Remote control](#remote-control)
- [Troubleshooting](#troubleshooting)
  - [HTTPS and certificates](#https-and-certificates)
- [Security notes](#security-notes)
- [Undo](#undo)
- [Credits](#credits)

**Guides**

| Guide | What's in it |
|---|---|
| [Using Haven](docs/guide.md) | Every page and setting: [screens](docs/guide.md#screens-which-pages-in-what-order), [widgets](docs/guide.md#home-assistant-widgets), [cameras](docs/guide.md#cameras), [Jellyfin](docs/guide.md#jellyfin), [music](docs/guide.md#music), [media](docs/guide.md#media), [online photos](docs/guide.md#wallpapers-and-online-photos), [screen saver](docs/guide.md#screen-saver), [notifications](docs/guide.md#notifications), [effects](docs/guide.md#seasonal-and-weather-effects) |
| [TV backlight](docs/backlight.md) | An LED strip behind the TV that follows the picture: parts, ESP32 firmware, setup |
| [Changing and developing Haven](docs/development.md) | How it works, editing the design, your own theme, trying it on a computer |
| [Tizen Studio](docs/tizen-studio.md) | Building and installing Haven yourself |

## Why

Samsung's home screen on older Tizen TVs is slow and full of ads. Android TV owners can
debloat over ADB and replace the launcher, but Tizen allows neither. Haven is a normal
sideloaded Tizen web app instead: no root, no exploits, fully reversible. Add an optional
Home Assistant automation and it opens whenever the TV turns on, so in practice it becomes
the home screen.

## Features

- **[Home](docs/guide.md#apps-in-the-dock):** clock, wallpaper, up to 30 live sensors and a dock with
  your apps.
- **[Controls](docs/guide.md#controls):** lights, switches, scenes, scripts and buttons by room, with
  dimming.
- **[Weather](docs/guide.md#weather):** the week ahead, in one of two styles.
- **[Cameras](docs/guide.md#cameras):** up to 9, with live streams.
- **[Library](docs/guide.md#library):** your Jellyfin films and series, played by the TV's own player.
- **[Music](docs/guide.md#music) and [Media](docs/guide.md#media):** the songs, photos and videos in
  Home Assistant's media folder, with a slideshow.
- **[Energy](docs/guide.md#energy):** today's energy, animated like Home Assistant's own card.
- **[TV backlight](docs/backlight.md):** an LED strip that follows films, photos and wallpapers, with
  an ESP32 or WLED.
- **[Notifications](docs/guide.md#notifications):** any Home Assistant automation can show a message or
  a camera at the top right, over films too.
- **Looks:** eight themes, [wallpapers](docs/guide.md#wallpapers-and-online-photos) (built in, your own
  or new photos from the internet), [seasonal and weather
  effects](docs/guide.md#seasonal-and-weather-effects) and a [screen
  saver](docs/guide.md#screen-saver).
- **Yours to arrange:** choose [which pages show and in what
  order](docs/guide.md#screens-which-pages-in-what-order). Haven picks sensible widgets by itself, and
  you change them on the TV.
- **[Updates from Home Assistant](docs/development.md#changing-the-design):** edit the design there and
  the TV follows. A broken change is rolled back by itself.

## Screenshots

| Controls | Weather |
|---|---|
| ![Controls page](docs/screenshots/controls.jpg) | ![Weather page](docs/screenshots/weather-a.jpg) |

| Cameras | Library (Jellyfin) |
|---|---|
| ![Cameras page](docs/screenshots/cameras.jpg) | ![Library page](docs/screenshots/library.jpg) |

| Music | Energy |
|---|---|
| ![Music page](docs/screenshots/music.jpg) | ![Energy page](docs/screenshots/energy.jpg) |

<details>
<summary><b>More screenshots</b></summary>

| Weather: next 24 hours and week | Cameras, three in one layout |
|---|---|
| ![Weather page, second style](docs/screenshots/weather-b.jpg) | ![Three cameras](docs/screenshots/cameras-3.jpg) |

| Movie details | Playing a film, with subtitles |
|---|---|
| ![Movie details](docs/screenshots/library-details.jpg) | ![Player](docs/screenshots/player.jpg) |

| Audio and subtitles | Jellyfin settings |
|---|---|
| ![Audio and subtitle picker](docs/screenshots/player-tracks.jpg) | ![Jellyfin settings](docs/screenshots/jellyfin.jpg) |

| Media: photos and videos | A photo full screen |
|---|---|
| ![Media page](docs/screenshots/media.jpg) | ![A photo full screen](docs/screenshots/media-photo.jpg) |

| The small music player on Home | Screen saver |
|---|---|
| ![Small player on Home](docs/screenshots/music-mini.jpg) | ![Screen saver](docs/screenshots/screen-saver.jpg) |

| Toolbar | Home with 30 sensors and no apps |
|---|---|
| ![Toolbar](docs/screenshots/toolbar.jpg) | ![30 sensors](docs/screenshots/home-sensors.jpg) |

| Settings | Widget picker |
|---|---|
| ![Settings](docs/screenshots/settings.jpg) | ![Widget picker](docs/screenshots/widget-picker.jpg) |

| Settings > Screens | TV backlight settings |
|---|---|
| ![Screens](docs/screenshots/screens.jpg) | ![TV backlight settings](docs/screenshots/backlight.jpg) |

| A camera notification over a film |
|---|
| ![Camera notification over a film](docs/screenshots/notification.jpg) |

| Light theme | Energy in the light theme |
|---|---|
| ![Light theme](docs/screenshots/home-light.jpg) | ![Energy page, light theme](docs/screenshots/energy-light.jpg) |

| Theme: Comic Book | Theme: Geocities 98 |
|---|---|
| ![Comic Book theme](docs/screenshots/theme-comic.jpg) | ![Geocities 98 theme](docs/screenshots/theme-geocities.jpg) |

| Theme: Night City | Theme: Woodtype |
|---|---|
| ![Night City theme](docs/screenshots/theme-nightcity.jpg) | ![Woodtype theme](docs/screenshots/theme-woodtype.jpg) |

| Theme: Slate | TV backlight (illustration) |
|---|---|
| ![Slate theme](docs/screenshots/theme-slate.jpg) | ![TV backlight](docs/screenshots/backlight-glow.jpg) |

</details>

*Screenshots use sample data.*

## Requirements

- **TV:** a Samsung Tizen TV that allows Developer Mode. Built and tested on a UE49NU7100 (2018, Tizen
  4.0). It works on newer models too, and other models from 2017 on should behave similarly.
- **Home Assistant** with a fixed IP address on your network. Written against HA 2026.x.
- **A computer on the same network** for installing, and a Samsung account for the signing
  certificate.
- **Optional:** file access to `/config` on Home Assistant (Samba share or Studio Code Server add-on)
  for step 3, and the Samsung Smart TV integration for step 4.

## Setup

Steps 1 and 2 are enough to use Haven.

### 1. A token for the TV

1. Give Home Assistant a fixed IP address (a DHCP reservation on your router). The TV may
   not resolve `homeassistant.local`.
2. Optional, but a good idea: a separate non-admin Home Assistant user for the TV (see
   [Security notes](#security-notes)), and sign in as that user for the next step.
3. Create a long-lived access token: your HA profile > **Security** > **Long-lived access
   tokens** > **Create token**. Copy it, because it's shown only once.

### 2. Install on the TV

This uses [Apps2Samsung](https://github.com/Apps2Samsung/Apps2Samsung) (Windows, macOS or Linux), the
easiest way. To build and install Haven yourself, see [Tizen Studio](docs/tizen-studio.md).

Haven is listed in the Apps2Samsung
[community catalog](https://github.com/Apps2Samsung/tizen-community-packages), which builds it
from this repository. Apps2Samsung signs it with a certificate it creates for your TV.

1. **Developer Mode:** on the TV, open **Apps**, then type **1 2 3 4 5**. On the Samsung
   Smart Remote, press the **123** button for an on-screen number pad. Switch Developer
   Mode **On**, enter the IP of the computer that will run Apps2Samsung, then fully restart
   the TV: hold the power button until it reboots, or unplug it for 30 seconds.
2. **Apps2Samsung:** download it from its
   [releases page](https://github.com/Apps2Samsung/Apps2Samsung/releases) and start it. It
   finds the TV on your network. The first install for a TV asks you to sign in to a Samsung
   account once, to create that TV's certificate.
3. **Haven:** pick it from the community apps (category *Other*). Apps2Samsung asks for:
   - your **Home Assistant address**, such as `http://192.168.1.10:8123`: no path and no
     slash at the end, Haven adds the rest. If Home Assistant has a certificate for a
     domain, see [HTTPS and certificates](#https-and-certificates);
   - the **token** from step 1.

   It writes both into Haven, then installs and opens it.
4. **First-run check:** press **Yellow** on the remote. The status panel should show
   *Home Assistant widgets: connected*, and YouTube and Internet highlighted green in the
   app list.

**Updating:** a push to this repository reaches the catalog within a day. Update Haven from
Apps2Samsung: it reuses your TV's certificate and fills in the address and token again, so
Haven keeps its settings on the TV. You can change the address on the TV (Settings > Home
Assistant address); a new token means installing again from Apps2Samsung with the new value.

### 3. Optional: Home Assistant files

Without these, Haven runs the design and wallpapers built into the app, and the widgets,
cameras, Library and Music all work. Copy them to Home Assistant to edit the design there
(see [Changing the design](docs/development.md#changing-the-design)) and to show your own photos as wallpapers.

1. Copy the files from `ha/` into `/config`:
   - `ha/www/haven/` to `/config/www/haven/`
   - `ha/haven/haven_wallpapers.py` to `/config/haven/haven_wallpapers.py`
   - `ha/haven/haven_media_thumbs.py` to `/config/haven/haven_media_thumbs.py` (for the
     [Media](docs/guide.md#media) page's thumbnails)
   - `ha/haven/haven_backlight.py` to `/config/haven/haven_backlight.py` (for the
     [TV backlight](docs/backlight.md) during films)
   - `ha/packages/haven.yaml` to `/config/packages/haven.yaml`
2. In `haven.yaml`, change `/media/Pictures` to the folder of pictures you want as wallpapers.
   It is only read; the TV gets resized copies without location data. Those copies are in
   `/config/www`, which anyone who can reach your Home Assistant can open without logging in
   (see [Security notes](#security-notes)), so don't point it at private photos. To keep only
   the built-in wallpapers, point it at an empty folder of its own, such as `/media/Wallpapers`.
   Private photos belong anywhere else in the media folder: the [Media](docs/guide.md#media) page shows
   them without making copies in `/config/www`.
3. Make sure `configuration.yaml` loads packages. `packages:` must sit **under**
   `homeassistant:`; on its own at the top level you get *Integration 'packages' not
   found*.
   ```yaml
   homeassistant:
     packages: !include_dir_named packages
   ```
4. Check the configuration, then restart Home Assistant. Since HA 2026.2, Developer Tools
   is under **Settings** (bottom of the page), not in the sidebar. The restart is also
   needed the first time `/config/www` exists.
5. Run the wallpaper sync once: **Settings > Developer Tools > Actions**,
   `shell_command.haven_wallpapers`, **Perform action**. The response shows something like
   `haven_wallpapers: 42 wallpapers, 42 new`. After that it runs at startup and every 15
   minutes. Each run stops after 50 seconds, so a big first import takes a few runs.
6. Check in a browser: `http://<HA-IP>:8123/local/haven/wallpapers/list.json` should list
   your pictures.

### 4. Optional: open Haven when the TV turns on

Without this step, Haven is an app like any other: open it from the TV's Apps screen. With
**Autorun Last App** on (Settings > General > Smart Features), the TV also reopens it when it
was the last app you used.

To have it open every time the TV turns on, so it takes the place of Samsung's home screen:
Tizen won't let a sideloaded app replace Smart Hub, but Home Assistant's Samsung Smart TV
integration can launch it.

1. Test it first in **Developer Tools > Actions**:
   ```yaml
   action: media_player.play_media
   target:
     entity_id: media_player.samsung_tv
   data:
     media:
       media_content_type: app
       media_content_id: HavenHome1.Haven
   ```
2. If Haven opens, add the automation from
   [`ha/examples/haven_open_on_power_on.yaml`](ha/examples/haven_open_on_power_on.yaml).
   It triggers on the **media_player** entity (not the remote one) turning on, waits 10
   seconds, and opens Haven.
3. Check under **History** that HA really sees your TV go off and on. Some TVs stay "on"
   in standby.
4. If the TV asks to allow Home Assistant after every power cycle, go to TV **Settings >
   General > External Device Manager > Device Connection Manager**. Set **Access
   Notification** to **First Time Only**, and set Home Assistant to **Allow** in the
   **Device List**.
5. Turn **Autorun Last App** off (Settings > General > Smart Features). With both on, the
   TV reopens Haven itself, the automation's launch arrives while it's already open, and
   the TV shows *Not available*.

Developer Mode can stay on or be turned off; Haven keeps running either way. You only need
it again to reinstall the app.

## Remote control

| Key | Does |
|---|---|
| Arrows | Move around the page |
| Up from the top of a page | The toolbar: Left / Right for another page, OK on the gear for Settings |
| Right on the last item / Left on the first | The arrow at the side; the same key again slides to the next page |
| OK | Open an app, switch a light, run a scene, open a camera, play a film or song |
| CH + / CH - | Dim the focused light; jump through long lists |
| Back | Close a panel or go up a folder; otherwise go to the first page |
| Play / Pause, Stop, Fast-forward, Rewind | Music, on any page: pause or play, stop, next, previous |
| Blue | Screen saver now (any key brings the screen back) |
| Yellow | Status panel: connections, what each page uses, installed apps |
| Red, within 6 seconds of opening | Safe mode: the built-in design |

Everything else is in [Using Haven](docs/guide.md).

## Troubleshooting

**Yellow** on the remote opens the status panel, which usually says what's wrong. More for the
[TV backlight](docs/backlight.md#troubleshooting) and [Tizen Studio](docs/tizen-studio.md#troubleshooting).

| Symptom | Fix |
|---|---|
| *Integration 'packages' not found* | `packages:` must be under `homeassistant:` in `configuration.yaml` |
| Energy numbers lag behind | Home Assistant makes its energy statistics once an hour; the page shows the same as its card |
| No Developer Tools in the sidebar | HA 2026.2+: Settings, bottom of the page, or Ctrl+K |
| TV boots to Samsung's home, not Haven | Expected; add the optional power-on automation (setup step 4) |
| TV asks to allow Home Assistant every time | Device Connection Manager > Access Notification > First Time Only |
| *Not available* when the automation runs | Turn off Autorun Last App |
| Automation never fires | Trigger on the media_player entity; check History shows off then on |
| "Home Assistant token rejected" at the top | Wrong token: in Apps2Samsung, install Haven again with the right one; with Tizen Studio, fix `haToken` in `shell-config.js` and reinstall |
| Apps2Samsung: no widgets, "Home Assistant offline" | Check the address you entered (`http://<HA-IP>:8123`, the IP rather than `homeassistant.local`) and install again |
| "Not connected" with an `https` address | The certificate must match the address you typed; see [HTTPS and certificates](#https-and-certificates) |
| Apps2Samsung: installing Haven fails | Haven was installed with Tizen Studio before: uninstall it from the TV first ([this deletes its settings](docs/tizen-studio.md#switching-between-apps2samsung-and-tizen-studio)) |
| A page is missing | Tick it in Settings > Screens. Library also needs the Jellyfin sign-in, Energy an Energy dashboard in Home Assistant |
| Jellyfin: "No Jellyfin server answered" | Check the address and port (8096); the TV and the server must be on the same network |
| Jellyfin: Quick Connect "turned off on this server" | Jellyfin Dashboard > Quick Connect > enable, or sign in with a password |
| Media thumbnails stay empty (icons only) | Copy `haven_media_thumbs.py` to `/config/haven/` and the updated `haven.yaml` to `/config/packages/`, restart Home Assistant. Yellow on the remote: the Media line says where thumbnails come from |
| Music: "No songs in Music yet" | Copy the songs into `/media/Music` (the `media` folder on the Samba share), or pick the folder in Settings > Music folder |
| Music: a song is greyed out or skipped | The TV can't play that format (Yellow panel lists what it can), or the file was moved |
| Library: a title says it needs video conversion | The TV can't play that video format; allow *Audio and video* in Settings > Jellyfin, or use a server with a GPU |
| Player: picture subtitles say they need video conversion | They're images (PGS, DVD) and must be burned in; pick a text track, or allow *Audio and video* |
| No notifications | Yellow panel, the Notifications line. *Not set up* means the updated `haven.yaml` isn't in `/config/packages/` yet, or Home Assistant wasn't restarted |
| A camera shows only snapshots | Yellow panel shows why; use the camera's H.264 sub-stream |

### HTTPS and certificates

If Home Assistant has a certificate for a domain (Let's Encrypt, DuckDNS), Haven can't
connect to it by IP: the certificate doesn't match the IP, and the TV refuses the connection
before Haven sees it. Tizen has no way for an app to skip that check, and skipping it would
expose the token on your network. Two setups work:

1. **Use the domain in Haven.** Enter `https://your.domain:PORT` as the address in
   Apps2Samsung, or on the TV in Settings > Home Assistant address. Without a port, an
   `https` address uses 443. The TV must reach your own domain from inside your network
   (NAT loopback, or hairpin NAT, on the router). Most routers do this; if Haven stays
   *Not connected* with the domain, yours probably doesn't. Haven then also needs the
   internet to reach Home Assistant.
2. **HTTPS outside, plain HTTP at home.** Take `ssl_certificate` and `ssl_key` out of the
   `http:` section of `configuration.yaml`, and let the *NGINX Home Assistant SSL proxy*
   add-on serve the certificate instead:

   ```yaml
   http:
     use_x_forwarded_for: true
     trusted_proxies:
       - 172.30.33.0/24
   ```

   Point the router's port forward at the NGINX add-on (443) instead of 8123. Remote access
   stays on `https://your.domain`, and Haven uses `http://<HA-IP>:8123` at home, also when
   the internet is down.

## Security notes

- The token can do anything its HA user can do, and it is packaged into the app on the TV.
  - With Apps2Samsung, it's written into the package on your computer, and Apps2Samsung
    keeps it there to fill it in again on updates.
  - With Tizen Studio, it's in `shell-config.js`: keep the file out of git (it's in
    `.gitignore`), never copy it into `/config/www`, and never share a `.wgt` you built
    with it.
- Consider a separate non-admin HA user for the TV. It can still read and switch
  everything, but it can't change HA's configuration.
- If the TV is lost or sold, delete the token in HA, and sign the TV out in Jellyfin
  (Dashboard > Devices) if you used the Library.
- Everything in `/config/www` can be fetched without logging in by anyone who can reach
  your HA, including from the internet if HA is exposed. Only the resized wallpapers and
  the design are there, never the token. The TV backlight adds the edge colours of the last ten
  films there, without their names.
- The Media page uses the TV's logged-in Home Assistant connection: Home Assistant hands the
  TV a link per file, signed and valid for 24 hours. The thumbnails in `/media/.haven` are as
  private as the media folder itself, nothing goes to `/config/www`, and the TV keeps no
  photos once Haven closes.
- A Pexels key typed in Settings stays on that TV only. One kept in Home Assistant's helper
  is read over the TV's logged-in connection and only held in memory on the TV. Neither is
  in the repo or under `/config/www`. Like any helper, its value is in Home Assistant's
  history.

## Undo

Uninstall Haven from Apps on the TV and turn Developer Mode off. On Home Assistant, delete
`/config/www/haven`, `/config/haven`, `/config/packages/haven.yaml` and the power-on
automation, then revoke the token.

## Credits

Built by [natureglass](https://github.com/natureglass) together with Claude (Anthropic).
