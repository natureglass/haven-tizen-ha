/* Haven backlight: an ESP32 that lights the LED strip behind your TV with the colours Haven sends.
 *
 * 1. Fill in your Wi-Fi name and password below, and check LED_PIN and LED_TYPE.
 * 2. Arduino IDE > Library Manager: install "Adafruit NeoPixel" and "WebSockets" by Markus Sattler.
 *    Boards Manager: "esp32" by Espressif, version 3.
 * 3. Upload, open the Serial Monitor at 115200 and note the address it prints.
 *    (ESP32-C3 / C6 / S3 over their own USB port: Tools > USB CDC On Boot > Enabled, or it stays empty.)
 * 4. On the TV: Haven > Settings > TV backlight: switch it on and type that address.
 *
 * Wiring:  strip 5V  -> 5 V power supply (not the ESP32's pin: a TV-sized strip needs amperes)
 *          strip GND -> power supply GND and ESP32 GND (both; without it the colours flicker)
 *          strip DIN -> LED_PIN, through a 330 ohm resistor if you have one
 *
 * The number of LEDs isn't set here: it follows Haven's settings.
 * The first LED tells how it is doing: blue = connecting to Wi-Fi, green for 3 seconds = ready.
 *
 * It speaks the same language as WLED 16 (DDP packets over a WebSocket at ws://address/ws), so
 * Haven works with either. When Haven goes quiet, because the TV was switched off or you opened
 * another app, the strip fades out by itself.
 */
#include <WiFi.h>
#include <ESPmDNS.h>
#include <WebSocketsServer.h>
#include <Adafruit_NeoPixel.h>

// ------------------------------------------------------------ your settings

const char *WIFI_NAME = "YOUR-WIFI-NAME";          // 2.4 GHz: an ESP32 can't see 5 GHz networks
const char *WIFI_PASSWORD = "YOUR-WIFI-PASSWORD";

// The pin the strip's DIN is on. These are free on the usual boards; any free output pin will do.
#if CONFIG_IDF_TARGET_ESP32C3
const int LED_PIN = 4;
#elif CONFIG_IDF_TARGET_ESP32C6
const int LED_PIN = 10;
#else
const int LED_PIN = 16;                            // classic ESP32 (WROOM), S2, S3
#endif

// The kind of strip. WS2812B: NEO_GRB. SK6812 with a white LED: NEO_GRBW. If Haven's setup screen
// shows red where green should be, swap the letters: NEO_RGB, NEO_BRG ...
const neoPixelType LED_TYPE = NEO_GRB + NEO_KHZ800;

// The most the strip may draw, in milliamperes: a bit under what your power supply can give.
// Brighter pictures are dimmed to stay under it. 60 LEDs at full white take about 3600.
const uint32_t MAX_MILLIAMPS = 3000;

// ------------------------------------------------------------ the rest needs no changes

const char *VERSION = "1.0.0";
const char *NAME = "haven-backlight";              // also http://haven-backlight.local
const uint16_t MAX_LEDS = 600;                     // the LED library needs 96 bytes of memory for each
const uint32_t QUIET_MS = 5000;                    // no colours for this long: Haven is gone
const uint32_t FRAME_MS = 20;                      // the strip is redrawn 50 times a second
const uint32_t BLEND_MS = 70;                      // and glides between the 12 frames a second Haven sends

Adafruit_NeoPixel strip(1, LED_PIN, LED_TYPE);
WebSocketsServer server(80);

uint8_t target[MAX_LEDS * 3];                      // what Haven asked for
uint16_t now16[MAX_LEDS * 3];                      // what is shown, in 1/256 steps
uint16_t count = 0;                                // LEDs in use
uint32_t lastColours = 0, lastFrame = 0, holdUntil = 0, wifiLost = 0, readyAt = 0;
bool live = false, holding = false, wasConnected = false, changed = true;

bool hasWhite() { return ((LED_TYPE >> 6) & 3) != ((LED_TYPE >> 4) & 3); }

// Haven changed the number of LEDs: dark first, so none past the new end stays lit.
void setCount(uint16_t n) {
  if (n == count || n == 0 || n > MAX_LEDS) return;
  strip.clear();
  strip.show();
  strip.updateLength(n);
  strip.clear();
  for (uint32_t i = (uint32_t)count * 3; i < (uint32_t)n * 3; i++) now16[i] = 0;
  count = n;
  changed = true;
}

// One message: a byte 2 (DDP), then a DDP packet of RGB values.
void onColours(const uint8_t *p, size_t len) {
  if (len < 11 || p[0] != 2) return;
  const uint8_t *h = p + 1;
  bool push = h[0] & 0x01;
  uint32_t offset = ((uint32_t)h[4] << 24) | ((uint32_t)h[5] << 16) | ((uint32_t)h[6] << 8) | h[7];
  uint32_t bytes = ((uint32_t)h[8] << 8) | h[9];
  if (bytes > len - 11) return;                                     // cut short
  if (offset > sizeof(target) || bytes > sizeof(target) - offset) return;
  memcpy(target + offset, p + 11, bytes);
  if (push) {                                                       // the last packet of a frame
    setCount((offset + bytes) / 3);
    lastColours = millis();
    live = true;
    holding = false;
  }
}

// {"hold":240}: keep the last colours for this many minutes (another app is on screen)
void onText(const char *text) {
  const char *p = strstr(text, "\"hold\":");
  if (!p || !live) return;
  long minutes = constrain(atol(p + 7), 0L, 720L);
  holding = minutes > 0;
  holdUntil = millis() + (uint32_t)minutes * 60000UL;
}

void onEvent(uint8_t client, WStype_t type, uint8_t *payload, size_t length) {
  switch (type) {
    case WStype_CONNECTED: {
      String hello = String("{\"info\":{\"brand\":\"Haven\",\"product\":\"backlight\",\"ver\":\"") + VERSION +
                     "\",\"leds\":{\"count\":" + String(count) + ",\"max\":" + String(MAX_LEDS) + "}}}";
      server.sendTXT(client, hello);
      Serial.printf("Haven connected from %s\n", server.remoteIP(client).toString().c_str());
      break;
    }
    case WStype_DISCONNECTED:
      Serial.println("Haven disconnected");
      break;
    case WStype_BIN:
      onColours(payload, length);
      break;
    case WStype_TEXT:
      if (payload) onText((const char *)payload);                   // the library ends it with a 0
      break;
    default:
      break;
  }
}

// Glide towards the target, keep within the power supply, and light the strip.
void draw(uint32_t elapsed) {
  uint32_t n = (uint32_t)count * 3, sum = 0;
  uint32_t step = min<uint32_t>(256, 256 * elapsed / BLEND_MS);     // share of the way, in 1/256
  if (step == 0) step = 1;
  for (uint32_t i = 0; i < n; i++) {
    int32_t goal = live ? (int32_t)target[i] << 8 : 0, diff = goal - now16[i];
    if (diff) {
      int32_t move = diff * (int32_t)step / 256;
      if (abs(diff) < 64 || move == 0) move = diff;                 // close enough: there
      now16[i] += move;
      changed = true;
    }
    sum += (now16[i] + 128) >> 8;
  }
  if (!changed) return;
  changed = false;
  // about 20 mA per colour at full, 1 mA per LED for its chip
  uint32_t idle = count, wantMa = sum * 20 / 255, room = MAX_MILLIAMPS > idle ? MAX_MILLIAMPS - idle : 1;
  uint32_t scale = wantMa > room ? room * 256 / wantMa : 256;
  bool white = hasWhite();
  for (uint16_t i = 0; i < count; i++) {
    uint8_t c[3];
    for (int k = 0; k < 3; k++) c[k] = (((uint32_t)now16[i * 3 + k] * scale >> 8) + 128) >> 8;
    if (white) {                                                    // the white LED takes the part all three share
      uint8_t w = min(c[0], min(c[1], c[2]));
      strip.setPixelColor(i, c[0] - w, c[1] - w, c[2] - w, w);
    } else {
      strip.setPixelColor(i, c[0], c[1], c[2]);
    }
  }
  strip.show();
}

void statusLed(uint8_t r, uint8_t g, uint8_t b) {
  strip.setPixelColor(0, r, g, b);
  strip.show();
  changed = true;
}

void startWifi() {
  WiFi.disconnect();
  WiFi.begin(WIFI_NAME, WIFI_PASSWORD);
  wifiLost = millis();
}

void watchWifi() {
  bool connected = WiFi.status() == WL_CONNECTED;
  if (connected && !wasConnected) {
    Serial.printf("\nReady. Type this address in Haven (Settings > TV backlight):  %s\n\n", WiFi.localIP().toString().c_str());
    MDNS.end();
    if (MDNS.begin(NAME)) MDNS.addService("http", "tcp", 80);
    if (!live) { statusLed(0, 24, 0); readyAt = millis() | 1; }
  } else if (!connected && wasConnected) {
    Serial.println("Wi-Fi lost, reconnecting");
    wifiLost = millis();
  } else if (!connected && millis() - wifiLost > 20000) {           // still nothing: from scratch
    Serial.println("No Wi-Fi yet. Check the name and password, and that it is a 2.4 GHz network.");
    startWifi();
  }
  wasConnected = connected;
  if (readyAt && millis() - readyAt > 3000) {
    readyAt = 0;
    if (!live) statusLed(0, 0, 0);
  }
}

void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.printf("\nHaven backlight %s, connecting to \"%s\"\n", VERSION, WIFI_NAME);
  strip.begin();
  strip.updateLength(MAX_LEDS);                                     // whatever is connected starts dark
  strip.clear();
  strip.show();
  strip.updateLength(1);
  statusLed(0, 0, 24);
  WiFi.mode(WIFI_STA);
  WiFi.setHostname(NAME);
  WiFi.setAutoReconnect(true);
  WiFi.setSleep(false);                                             // answer at once, colours shouldn't lag
  startWifi();
  server.begin();
  server.onEvent(onEvent);
  server.enableHeartbeat(10000, 3000, 2);                           // drops a TV that lost its power
}

void loop() {
  server.loop();
  watchWifi();
  uint32_t t = millis();
  if (live && !holding && t - lastColours > QUIET_MS) { live = false; changed = true; }
  if (live && holding && (int32_t)(t - holdUntil) >= 0) { holding = false; live = false; changed = true; }
  if (count && t - lastFrame >= FRAME_MS) {
    draw(min<uint32_t>(t - lastFrame, 200));
    lastFrame = t;
  }
  delay(1);
}
