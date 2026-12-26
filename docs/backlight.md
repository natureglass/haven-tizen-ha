# TV backlight

[Back to the README](../README.md)

An addressable LED strip on the back of the TV, in the colours at the edges of the picture.
**Settings > TV backlight**, off until you switch it on.

![A TV with an LED backlight that follows the picture](screenshots/backlight-glow.jpg)

*Illustration of the effect.*

![TV backlight settings](screenshots/backlight.jpg)

## What you need

An ESP32 (classic, S2, S3, C3 or C6), a strip of WS2812B or SK6812 LEDs (30 or
60 per metre is plenty; about 3 m for a 49 inch TV) and a 5 V power supply for the strip. Count on
up to 60 mA per LED at full white; the firmware keeps the strip under the limit you set. The TV's
USB port can run the ESP32, not the strip.

## Flash the ESP32

Open `esp32/haven_backlight/haven_backlight.ino` in the Arduino IDE. The top
of the file lists the two libraries, the wiring and the few settings: Wi-Fi name and password, the
pin, the kind of strip and the power limit. After uploading, the Serial Monitor (115200) prints
its address; give it a fixed one in your router. Rather use WLED? Haven works with WLED 16 or
newer as well (older versions can't take colours from a TV app).

## Set it up on the TV

1. Switch **Backlight** on and type the **LED controller address**.
2. Pick the **TV size** and **LEDs per metre**: Haven works out how many LEDs go along each edge.
   Or enter the total, or each edge, yourself (OK to type a number, up to 600 in all). No LEDs along
   the bottom is fine too: set it to 0.
3. Set where the **first LED** is and which way the strip runs, *seen from the front*. While you
   are on these rows the strip shows top red, right green, bottom blue, left white, so a wrong
   count or corner is easy to spot. Red and green swapped everywhere? Change `LED_TYPE` in the sketch.

## What it shows

- **Films, videos and photos:** follow the picture, *My colour*, or off. **Films change** sets how
  quickly.
- **The rest of Haven:** follow the wallpaper (in the screen saver too), *My colour*, or off.
- **My colour:** a ready-made colour, or your own hue and strength, live on the strip.
- **When you open another app:** Haven can't see YouTube, Netflix or other apps, so the strip goes
  dark, or keeps My colour for up to four hours. From another app the strip can't tell that you
  switched the TV off, so then My colour stays on as well.
- When the TV is switched off while Haven is open, the strip goes dark within a few seconds.

## Where a film's colours come from

Samsung's player doesn't let an app see its picture, so
Haven uses, in this order:

1. **Home Assistant** ([setup step 3](../README.md#3-optional-home-assistant-files): `haven_backlight.py` and the updated `haven.yaml`, then a
   restart). It reads the video file itself a few minutes ahead of playback, five times a second,
   so the strip follows cuts as they happen. For Jellyfin titles this needs the file in `/media` or
   `/share` on Home Assistant, under the same path in Jellyfin, as with the Jellyfin add-on; add
   other folders in `haven.yaml`. It runs at low priority. When the machine can't keep up, 4K on a
   Raspberry Pi for example, it reads only the key frames, one every few seconds.
2. **Jellyfin's trickplay pictures**, if it can't reach the file: one picture every 10 seconds
   by default, so a slow mood light. For a quick one, set in Jellyfin (Dashboard > Playback >
   Trickplay) an image interval of 1000 ms, the shortest it allows, and add a width of 64: Haven
   takes the smallest there is, and 64 pixels is all it needs (roughly 2 MB for a two-hour film).
3. The colours of the **cover**.

The Yellow panel shows which one is in use, and why.

## Troubleshooting

| Symptom | Fix |
|---|---|
| *Not connected* | Check the address, and that the ESP32 and the TV are on the same network. The first LED is blue while the ESP32 looks for Wi-Fi (2.4 GHz only) |
| Films show one steady colour | Yellow panel, the TV backlight line says why. Usually `haven_backlight.py` isn't in `/config/haven/` yet, `haven.yaml` is the old one, or Home Assistant wasn't restarted |
| Flickering or random colours | Connect the strip's GND to the ESP32's GND as well as to the power supply; keep the data wire short |
