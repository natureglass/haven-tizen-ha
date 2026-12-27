# Using Haven

[Back to the README](../README.md)

- [Moving around](#moving-around)
- [Screens: which pages, in what order](#screens-which-pages-in-what-order)
- [Apps in the dock](#apps-in-the-dock)
- [Home Assistant widgets](#home-assistant-widgets)
- [Controls](#controls)
- [Weather](#weather)
- [Cameras](#cameras)
- [Energy](#energy)
- [Jellyfin](#jellyfin)
- [Library](#library)
- [Playing films](#playing-films)
- [Music](#music)
- [Media](#media)
- [Wallpapers and online photos](#wallpapers-and-online-photos)
- [Screen saver](#screen-saver)
- [Notifications](#notifications)
- [Seasonal and weather effects](#seasonal-and-weather-effects)
- [TV backlight](backlight.md) (its own page)

**When something doesn't work**, press **Yellow**: the status panel shows the connection, what each
page is using and the last problem.

## Moving around

The remote's keys are in the [README](../README.md#remote-control). Press **Up** from the top of a
page to reach the toolbar: the gear opens Settings, the tabs go to the other pages. Right on the
last item of a page (or Left on the first) reaches the round arrow at the side of the screen, and the
same key again slides to the next page.

## Screens: which pages, in what order

Settings > **Screens**. **OK** shows or hides a page; **Right** picks it up, **Up / Down** move it,
**OK** drops it.

- The first page shown is where Haven opens and where **Back** takes you.
- **Music** and **Media** start hidden: tick them here.
- **Library** appears once you're signed in to Jellyfin, **Energy** once Home Assistant has an Energy
  dashboard.
- Home can be hidden too. Its app dock goes with it; apps then open from the TV's own Home button.
- At least one page stays on.

## Apps in the dock

Settings > **Apps in the dock** lists the apps in the dock, then everything else installed on the TV.

- **OK** adds or removes an app. To reorder, press **Right** on one, move it with **Up / Down** and
  drop it with **OK**.
- Untick them all and the sensors take the whole Home page: up to 30 fit. With the dock, three rows
  show and the rest scroll.
- YouTube and Internet keep their simple symbols unless Settings > **Tile icons** is set to *App
  icons*.

## Home Assistant widgets

On first connection Haven picks a sensible set: weather, a few temperatures, solar, humidity, up to
12 lights and all cameras. Change it in Settings > **Home Assistant widgets**: a *Suggested* section,
then everything else by area, with live values. OK ticks or unticks; items appear in the order you
tick them.

- Sensors go to Home (up to 30); lights, switches, scenes, scripts and buttons to Controls (up to
  48); cameras to Cameras (up to 9).
- Names are shortened by room: "Living Room Temperature" shows as "Living Room". Rename the entity in
  Home Assistant for a different label.
- Settings > **Sensors location** puts the sensors on *Controls* instead of *Home*, each in its own
  room.

## Controls

Tiles are grouped by room, A to Z, with anything without a room last under *Other*.

- **OK** switches a light or switch. **CH + / CH -** dim the focused light on the tile, in 10 %
  steps. Holding the key sends one update when you let go.
- **Scenes, scripts and buttons** run when you press OK. The tile says when they last ran.

## Weather

The forecast of your weather entity, or the first one Haven finds. Settings > **Weather style**:

- *Today and week*: a large card and seven days. Works with every weather integration.
- *Next 24 hours and week*: an hourly temperature and rain chart above the week. Needs an hourly
  forecast.

Left / Right move along the days, and the large card follows.

## Cameras

The grid fits the number you pick, from one full-size camera to 3 by 3. Stills refresh every 4
seconds with up to 4 cameras; with more, the focused one refreshes every 3 seconds and the others
every 12. **OK** opens the live stream, Left / Right switch cameras.

- Pick the light H.264 sub-stream (Reolink *Fluent*, Tapo *SD* or *live view*): it starts quicker and
  every older Samsung can play it.
- Expect 2 to 5 seconds to start, and a picture a few seconds behind live.
- Home Assistant's streams only carry AAC sound, so some cameras (the Tapo C200, for one) are silent.

## Energy

Appears by itself once Home Assistant has an Energy dashboard (Settings > Dashboards > Energy). It
shows today since midnight, with the same numbers as Home Assistant's own *Energy distribution* card:
solar, grid, battery, gas and water around your home. A dot runs along every flow; the busier the
flow, the faster.

Home Assistant counts energy once an hour, so like its card the page can be up to an hour behind. The
battery's charge is live.

## Jellyfin

Settings > **Jellyfin**. Needs Jellyfin 10.9 or newer.

- **Address:** Haven first tries your Home Assistant's address on port 8096, where the Jellyfin
  add-on listens. Otherwise type it once: an IP, or a full URL such as
  `https://media.example.com/jellyfin`.
- **Signing in:** *Quick Connect* shows a 6-digit code to enter in Jellyfin on your phone (your
  profile > Quick Connect), or use your username and password. The session stays on the TV.
- **Server conversion:** what the server may convert when the TV can't play a file. Haven detects
  what your TV plays and only asks for what's needed.
  - *Audio only* (default): only unsupported audio (DTS, TrueHD). Light enough for a Raspberry Pi.
  - *Audio and video*: also video (AV1 on older TVs, picture subtitles). Needs a strong server or a
    GPU.
  - *Off*: only files the TV plays as they are.
- **Highest resolution:** *Auto* uses the panel; 1080p or 720p save bandwidth.
- **Languages** for audio and subtitles come from your Jellyfin profile.

## Library

- The chips at the top show *All*, *Movies* or *Series*. Below them: *Continue watching*, *Recently
  added*, then *All titles* in a grid you can sort by name, date added, year or unwatched.
- **CH + / CH -** jump to the next or previous letter, or three rows in the other sorts.
- **OK on a film** opens its details: rating, runtime, when it would end, languages, and whether it
  plays as it is (*Direct play*) or needs conversion. Audio and Subtitles there open a list to choose
  from.
- **OK on a series** opens the season you're up to. *Play* starts the next episode, OK on an episode
  plays that one.

## Playing films

Films play in the TV's own player, so MKV, HEVC, HDR10 and Dolby audio play as they are.

| Key | Does |
|---|---|
| OK, Play / Pause | Pause or play |
| Left / Right | Back or forward 10 seconds; hold for bigger steps |
| Fast-forward / Rewind | 30 seconds |
| CH + / CH - | Next or previous chapter (5 minutes without chapters) |
| Up | Audio and subtitles |
| Back, Stop | End playback |

- Text subtitles (SRT, ASS, WebVTT) always work. Picture subtitles (PGS, DVD) have to be burned into
  the video, so they need *Audio and video* conversion.
- Your place is saved to Jellyfin every 10 seconds and when you pause, jump or stop.

## Music

Tick **Music** in Settings > **Screens**. It plays the songs in Home Assistant's media folder on the
TV: the `Music` folder in *My media* (`/media/Music`) if there is one, otherwise all of it. Settings >
**Music folder** picks another.

- **OK** on a song plays the folder from there. The card at the top has Play all, Shuffle, Repeat,
  previous and next. CH + / CH - move a page at a time.
- Title, artist and cover come from the MP3 tags. A song without a cover shows `cover.jpg` or
  `folder.jpg` from its folder.
- The music plays on while you move around, with a small player at the bottom left. **Play / Pause**,
  **Stop**, **Fast-forward** (next) and **Rewind** (previous) work on every page. A camera or a film
  pauses it until you close them.
- Leaving Haven pauses the music. Press Play when you're back, also after the TV was off.
- MP3 plays everywhere; the Yellow panel lists what your TV can do with AAC, FLAC, OGG and WAV.

## Media

Tick **Media** in Settings > **Screens**. A gallery of Home Assistant's media folder (`/media`): folders,
photos and videos.

- **OK** opens a folder, shows a photo full screen or plays a video. Left / Right go to the next one,
  Back returns to the grid. CH + / CH - jump three rows.
- **Slideshow:** OK or Play on a full-screen photo, or the button at the top. The chips next to it set
  the time per photo (3 to 30 seconds), the order, and whether videos are skipped or played.
- **Music plays on / Music pauses:** what a song does while a video plays. When it plays on, the video
  is muted.
- **Formats:** JPEG, PNG, WebP, GIF and BMP; MP4, MOV, MKV and WebM. iPhone HEIC photos don't show:
  save them as JPEG (iPhone: Settings > Camera > Formats > Most Compatible).

**Thumbnails** are made by the Home Assistant files ([setup step 3](../README.md#3-optional-home-assistant-files)):

- Opening a folder makes its missing thumbnails, plus a copy of each photo at TV size. Folders you
  never open are left alone, and your originals are never changed.
- They're kept in `/media/.haven`, take roughly a tenth of the photos' own size, and carry no location
  data. A copy whose original is gone is removed the next time you open the folder.
- To make them all ahead, run the script **Haven: make all media thumbnails** a few times. Each run
  works for 50 seconds and continues where the last one stopped.
- Without these files the TV makes the thumbnails itself: slower, and videos show an icon.

## Wallpapers and online photos

Settings > **Wallpapers**: the six built-in ones, your own pictures from Home Assistant
([setup step 3](../README.md#3-optional-home-assistant-files)), both, or a new photo from the internet
at each change:

- **Online: seasons and effects:** photos that match the season, the holiday or the weather outside.
- **Online: nature:** landscapes, mountains, forests, lakes and coasts.
- **Online: editors' picks:** Pexels' or Wikimedia Commons' featured photos.

Without a key they come from **Wikimedia Commons**. For **Pexels**, get a free key at
[pexels.com/api](https://www.pexels.com/api/), then either:

- type it on the TV under Settings > **Online photos**, or
- paste it into the Home Assistant helper **Haven Pexels key**, which comes with the package from
  setup step 3. To make it yourself: a **Text** helper with the entity ID
  `input_text.haven_pexels_key`, maximum length 100, display mode **Password**. A key typed on the TV
  wins over this one.

Photos are never saved on the TV, and one shows only once it has fully arrived. Settings >
**Wallpaper names** turns names and photo credits on or off. Without internet, Haven shows its own
pictures.

## Screen saver

Settings > **Screen saver**: Off, or after 5, 10, 15 or 30 minutes without a key press. **Blue** starts
it straight away, whatever this setting says.

Only the wallpaper, the effects, the clock, the wallpaper name and the small music player stay on
screen. Any key brings everything back, and does nothing else. It only starts by itself when
**Change wallpaper** isn't *Never*, and never over a panel, a film or a camera.

## Notifications

Any Home Assistant automation can put a card at the top right of the TV: a person in the garden, the
doorbell, the washing machine. It shows on every page, over the screen saver and over films, and never
takes a key press. Needs the package from
[setup step 3](../README.md#3-optional-home-assistant-files).

In the automation, use the action **Haven: show a notification**:

```yaml
- action: script.haven_notify
  data:
    title: "Person in the garden"
    camera: camera.garden_camera_fluent
```

| Field | What it does |
|---|---|
| `title`, `message` | The text: one bold line and a smaller one |
| `camera` | Shows this camera's picture, refreshed about every second. Take the low resolution one |
| `duration` | Seconds on screen, 3 to 300 (15 if you leave it out) |
| `id` | A new message with the same ID replaces the card. Different ones stack, two at most |

- Fill in at least a title, a message or a camera.
- To try it, run the script from **Developer Tools > Actions**.
- [haven_notify_camera.yaml](../ha/examples/haven_notify_camera.yaml) is a complete automation for a
  camera that recognises people and animals.
- Settings > **Notifications**: *On*, *Not during films* or *Off*.
- Cards only show while Haven is open, not over YouTube or another app. One that is still fresh shows
  when you come back; older ones are skipped.

## Seasonal and weather effects

Settings > **Seasonal effects**: *Holidays, seasons and weather* (default), *Holidays and seasons*,
*Weather only* or *Off*. The *Preview* options show any effect right now.

| When | Effect |
|---|---|
| Snow / sleet or hail | Snow / light snow with rain |
| Rain / pouring / thunderstorm | Rain / heavy rain / rain with lightning |
| Fog | Drifting fog |
| Clear night | Stars and the odd shooting star |
| Sunset without heavy cloud | A golden glow |
| 22 Sep to 30 Nov | Autumn leaves |
| 24 to 31 Oct | Halloween |
| 1 Dec to 6 Jan | Christmas snow |
| 31 Dec 23:50 to 1 Jan 00:30 | Fireworks, with a countdown |
| 14 Feb / 17 Mar | Valentine's hearts / St. Patrick's clovers |
| 20 Mar to 15 May | Spring blossoms |
| 4 Jul from 20:00 | Fourth of July fireworks |
| A calendar event with "birthday" in its title | Confetti all day |

When several apply: fireworks, then birthdays, real weather, holidays, seasons, clear-night stars.
Wind from your weather entity blows rain, snow and leaves sideways.

If your TV struggles, *All + frame rate* shows the frames per second. Fog is the heaviest. Effects
pause on the Cameras page and while a film plays.
