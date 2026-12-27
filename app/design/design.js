/* Haven design: everything you see. This file (and style.css next to it) can be edited
 * on Home Assistant at /config/www/haven/design/ and the TV picks the change up by itself.
 *
 * Rules for this file:
 *  - Plain ES5 (the TV runs an old Chromium): no arrow functions, let/const, classes, `?.`.
 *  - Use window.Haven for anything TV-specific (launching apps, storage, Home Assistant).
 *  - Call Haven.ready() once the screen is drawn, or the shell rolls the change back.
 *  - Never display or log Haven.ha().token.
 */
(function () {
    'use strict';

    var H = window.Haven;

    // ------------------------------------------------------------------ dock apps
    // The dock holds the apps you pick with the "+" tile (stored as Tizen app IDs, in order).
    // These two are the defaults; they keep their own glyphs and are found by name if their
    // usual ID differs on your TV. Press Yellow on the TV to see installed apps and their IDs.
    var APPS = {
        youtube: { name: 'YouTube', ids: ['9Ur5IzDKqV.TizenYouTube'], match: /youtube/i, glyph: 'play' },
        internet: { name: 'Internet', ids: ['org.tizen.browser', 'com.samsung.tv.browser'], match: /^(internet|web ?browser|browser)$/i, glyph: 'globe' }
    };
    var SELF_ID = /^HavenHome1\./;          // never offer Haven itself in the app picker

    var GLYPHS = {
        play: '<svg class="glyph" viewBox="0 0 100 100"><path d="M38 28 L74 50 L38 72 Z" fill="currentColor" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/></svg>',
        globe: '<svg class="glyph" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="5"><circle cx="50" cy="50" r="30"/><ellipse cx="50" cy="50" rx="13" ry="30"/><path d="M20 50 H80 M25 35 H75 M25 65 H75"/></svg>',
        gear: '<svg class="glyph" viewBox="0 0 100 100"><path fill="currentColor" fill-rule="evenodd" stroke="currentColor" stroke-width="3" stroke-linejoin="round" d="M43.7 23.7 L44.4 14.4 L55.6 14.4 L56.3 23.7 L64.1 27.0 L71.2 20.9 L79.1 28.8 L73.0 35.9 L76.3 43.7 L85.6 44.4 L85.6 55.6 L76.3 56.3 L73.0 64.1 L79.1 71.2 L71.2 79.1 L64.1 73.0 L56.3 76.3 L55.6 85.6 L44.4 85.6 L43.7 76.3 L35.9 73.0 L28.8 79.1 L20.9 71.2 L27.0 64.1 L23.7 56.3 L14.4 55.6 L14.4 44.4 L23.7 43.7 L27.0 35.9 L20.9 28.8 L28.8 20.9 L35.9 27.0 Z M39 50 A11 11 0 1 0 61 50 A11 11 0 1 0 39 50 Z"/></svg>',
        bulb: '<svg class="glyph" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M50 16 C34 16 24 28 24 41 C24 51 30 57 35 62 C38 65 39 68 39 72 H61 C61 68 62 65 65 62 C70 57 76 51 76 41 C76 28 66 16 50 16 Z"/><path d="M40 81 H60 M43 89 H57"/></svg>',
        power: '<svg class="glyph" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"><path d="M50 16 V48"/><path d="M33 27 A30 30 0 1 0 67 27"/></svg>',
        camera: '<svg class="glyph" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"><rect x="12" y="30" width="54" height="40" rx="9"/><path d="M66 45 L88 33 V67 L66 55 Z"/></svg>',
        fan: '<svg class="glyph" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round"><circle cx="50" cy="50" r="7"/><path d="M50 43 C46 26 52 16 62 18 C70 20 66 36 50 43 Z M57 50 C74 46 84 52 82 62 C80 70 64 66 57 50 Z M50 57 C54 74 48 84 38 82 C30 80 34 64 50 57 Z M43 50 C26 54 16 48 18 38 C20 30 36 34 43 50 Z"/></svg>',
        plus: '<svg class="glyph" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"><path d="M50 24 V76 M24 50 H76"/></svg>',
        // scenes, scripts and buttons on Controls (see RUN_DOMAINS)
        palette: '<svg class="glyph" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"><path d="M50 16 C29 16 15 31 15 50 C15 69 29 84 47 84 C54 84 57 79 55 73 C53 67 56 62 63 62 H71 C80 62 85 55 85 46 C85 28 70 16 50 16 Z"/><circle cx="33" cy="47" r="5" fill="currentColor" stroke="none"/><circle cx="44" cy="31" r="5" fill="currentColor" stroke="none"/><circle cx="62" cy="31" r="5" fill="currentColor" stroke="none"/><circle cx="72" cy="46" r="5" fill="currentColor" stroke="none"/></svg>',
        script: '<svg class="glyph" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><rect x="22" y="16" width="56" height="68" rx="9"/><path d="M36 36 H64 M36 50 H64 M36 64 H52"/></svg>',
        press: '<svg class="glyph" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="6"><circle cx="50" cy="50" r="32"/><circle cx="50" cy="50" r="15" fill="currentColor" stroke="none"/></svg>'
    };

    var KEY = {
        LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, ENTER: 13,
        BACK: 10009, YELLOW: 405, BLUE: 406, B: 66, IME_DONE: 65376, IME_CANCEL: 65385,
        ESC: 27, BACKSPACE: 8, Y: 89, EXIT: 10182,
        CH_UP: 427, CH_DOWN: 428, PAGE_UP: 33, PAGE_DOWN: 34,  // CH +/- on the remote; Page Up/Down in preview
        PLAY: 415, PAUSE: 19, PLAYPAUSE: 10252, STOP: 413, FF: 417, RW: 412, SPACE: 32   // media keys; Space in preview
    };

    var MAX_SENSORS = 30, MAX_BUTTONS = 48, MAX_CAMERAS = 9;

    // ------------------------------------------------------------------ themes
    //
    // A theme is the dark/light palette in style.css (its --var block) plus the variables it
    // overrides here. Settings > Theme picks one; 'auto' is Default by night, Light by day.
    // To make a theme: copy an entry, change the id and label, list only the variables it changes.
    // dark: true keeps the white-on-dark icon colours in style.css, false is a light palette.
    var THEMES = [
        { id: 'dark', label: 'Default', dark: true, vars: {} },
        { id: 'light', label: 'Light', dark: false, vars: {} },
        { id: 'slate', label: 'Slate', dark: true, vars: {
            '--fg': '#eaf0f4', '--fg-dim': 'rgba(234, 240, 244, 0.62)',
            '--card-bg': 'rgba(30, 38, 44, 0.6)', '--card-border': 'rgba(255, 255, 255, 0.13)',
            '--tile-bg': 'rgba(255, 255, 255, 0.13)', '--tile-border': 'rgba(255, 255, 255, 0.2)',
            '--focus-bg': '#eaf0f4', '--focus-fg': '#0f171c',
            '--panel-bg': '#141b20', '--panel-fg': '#eaf0f4', '--panel-dim': 'rgba(234, 240, 244, 0.55)',
            '--panel-soft': 'rgba(255, 255, 255, 0.06)', '--panel-hover': 'rgba(255, 255, 255, 0.12)',
            '--panel-border': 'rgba(255, 255, 255, 0.1)',
            '--toast-bg': 'rgba(18, 24, 29, 0.94)', '--toast-fg': '#eaf0f4',
            '--chip-bg': 'rgba(30, 38, 44, 0.6)', '--chip-fg': '#eaf0f4',
            '--chip-on-bg': '#8fe3d0', '--chip-on-fg': '#052621',
            '--veil': 'rgba(6, 12, 14, 0.6)', '--icon-bg': 'rgba(255, 255, 255, 0.12)',
            '--ok': '#8fe3b0', '--music': '#8fe3d0',
            '--wx': '#7fcfe0', '--wx-focus': '#2b7f96', '--bar': '#8fe3d0'
        } },
        // Night City: the palette of the MIT "Blade Runner" Obsidian theme by DuckTapeKiller.
        { id: 'nightcity', label: 'Night City', dark: true, vars: {
            '--r': '0',                        // machined, straight corners
            '--font': '"Haven Tomorrow", "SamsungOne", sans-serif',
            '--fg': '#eef4fb', '--fg-dim': 'rgba(200, 211, 226, 0.7)',
            '--card-bg': 'rgba(11, 15, 24, 0.62)', '--card-border': 'rgba(94, 220, 240, 0.18)',
            '--tile-bg': 'rgba(21, 28, 40, 0.62)', '--tile-border': 'rgba(94, 220, 240, 0.22)',
            '--focus-bg': '#22e0f5', '--focus-fg': '#04060b',
            '--panel-bg': '#0b0f18', '--panel-fg': '#c8d3e2', '--panel-dim': '#94a1b5',
            '--panel-soft': 'rgba(21, 28, 40, 0.7)', '--panel-hover': '#151c28', '--panel-border': '#1e2735',
            '--toast-bg': 'rgba(11, 15, 24, 0.95)', '--toast-fg': '#eef4fb',
            '--chip-bg': 'rgba(11, 15, 24, 0.62)', '--chip-fg': '#c8d3e2',
            '--chip-on-bg': '#22e0f5', '--chip-on-fg': '#04060b',
            '--overlay': 'rgba(2, 4, 8, 0.72)', '--veil': 'rgba(4, 6, 11, 0.6)',
            '--icon-bg': 'rgba(200, 234, 245, 0.12)',
            '--ok': '#6ef7a0', '--music': '#ffb13d',
            '--wx': '#22e0f5', '--wx-focus': '#0a7183', '--bar': '#ff4fa3'
        } },
        // Comic Book: the printed page — cream stock, ink outlines, primary colours and
        // halftone screens. style.css draws the heavy lines and hard shadows under #stage.cb.
        { id: 'comic', label: 'Comic Book', dark: false, chrome: 'cb', vars: {
            '--r': '0',
            '--fg': '#101014', '--fg-dim': 'rgba(16, 16, 20, 0.66)',
            // the paper fades are kept light so they veil neither the wallpaper nor the dock
            // labels; a crisp paper halo on the text does the legibility work instead
            '--shade-top': 'rgba(255, 248, 230, 0.46)', '--shade-bottom': 'rgba(255, 248, 230, 0.52)',
            '--text-shadow': '0 2px 0 rgba(255, 248, 230, 0.9), 0 0 10px rgba(255, 248, 230, 0.85)',
            '--card-bg': 'rgba(255, 248, 230, 0.93)', '--card-border': '#101014',
            '--tile-bg': 'rgba(255, 248, 230, 0.94)', '--tile-border': '#101014', '--tile-fg': '#101014',
            '--focus-bg': '#ffd400', '--focus-fg': '#101014',
            '--panel-bg': '#fff8e6', '--panel-fg': '#101014', '--panel-dim': '#6b6470',
            '--panel-soft': '#f3e7c6', '--panel-hover': '#ffe9a8', '--panel-border': '#101014',
            '--toast-bg': '#e23636', '--toast-fg': '#ffffff',
            '--chip-bg': 'rgba(255, 248, 230, 0.93)', '--chip-fg': '#101014',
            '--chip-on-bg': '#1450a3', '--chip-on-fg': '#ffffff',
            '--overlay': 'rgba(10, 10, 16, 0.6)', '--veil': 'rgba(255, 248, 230, 0.6)',
            '--icon-bg': '#f3e7c6',
            '--ok': '#1a7f37', '--music': '#e23636',
            '--wx': '#1450a3', '--wx-focus': '#e23636', '--bar': '#e23636'
        } },
        // Woodtype: the palette of the MIT "Woodtype" Obsidian theme by abdallahaladl.
        // Cream paper turned ink-dark for a TV: heavy white lines, hard offset shadows
        // (style.css draws those under #stage.wt), squared corners and DM Sans.
        { id: 'woodtype', label: 'Woodtype', dark: true, chrome: 'wt', vars: {
            '--r': '0',
            '--font': '"Haven Woodtype", "SamsungOne", sans-serif',
            '--fg': '#ffffff', '--fg-dim': 'rgba(255, 255, 255, 0.66)',
            '--text-shadow': '2px 2px 0 rgba(0, 0, 0, 0.6)',
            '--card-bg': 'rgba(17, 17, 17, 0.82)', '--card-border': '#ffffff',
            '--tile-bg': 'rgba(26, 26, 26, 0.85)', '--tile-border': '#ffffff', '--tile-fg': '#ffffff',
            '--focus-bg': '#5294ff', '--focus-fg': '#000000',
            '--panel-bg': '#111111', '--panel-fg': '#ffffff', '--panel-dim': '#b9b9b9',
            '--panel-soft': '#232323', '--panel-hover': '#2f2f2f', '--panel-border': '#ffffff',
            '--toast-bg': '#facc00', '--toast-fg': '#000000',
            '--chip-bg': 'rgba(26, 26, 26, 0.85)', '--chip-fg': '#e8e8e8',
            '--chip-on-bg': '#facc00', '--chip-on-fg': '#000000',
            '--overlay': 'rgba(0, 0, 0, 0.74)', '--veil': 'rgba(0, 0, 0, 0.55)',
            '--icon-bg': '#232323',
            '--ok': '#05e17a', '--music': '#ff4d50',
            '--wx': '#facc00', '--wx-focus': '#7a5c00', '--bar': '#facc00'
        } },
        // Switch: the Horizon OS home screen — grey system background, white tiles with
        // hairline edges and soft shadows, cyan focus. style.css draws those under #stage.sw.
        { id: 'switch', label: 'Switch', dark: false, chrome: 'sw', vars: {
            '--r': '0.42',
            '--fg': '#2b2b2b', '--fg-dim': 'rgba(43, 43, 43, 0.66)',
            '--shade-top': 'rgba(238, 238, 238, 0.82)', '--shade-bottom': 'rgba(238, 238, 238, 0.86)',
            '--text-shadow': '0 1px 3px rgba(255, 255, 255, 0.9)',
            '--card-bg': 'rgba(255, 255, 255, 0.95)', '--card-border': '#dcdcdc',
            '--tile-bg': 'rgba(255, 255, 255, 0.96)', '--tile-border': '#dcdcdc', '--tile-fg': '#2b2b2b',
            '--focus-bg': '#ffffff', '--focus-fg': '#2b2b2b',
            '--panel-bg': '#fafafa', '--panel-fg': '#2b2b2b', '--panel-dim': '#6f6f6f',
            '--panel-soft': '#efefef', '--panel-hover': '#e3e3e3', '--panel-border': '#dcdcdc',
            '--toast-bg': '#2b2b2b', '--toast-fg': '#ffffff',
            '--chip-bg': 'rgba(255, 255, 255, 0.95)', '--chip-fg': '#2b2b2b',
            '--chip-on-bg': '#0ab9e6', '--chip-on-fg': '#ffffff',
            '--overlay': 'rgba(90, 90, 90, 0.5)', '--veil': 'rgba(235, 235, 235, 0.6)',
            '--icon-bg': '#efefef',
            '--ok': '#12b36b', '--music': '#e60012',
            '--wx': '#0ab9e6', '--wx-focus': '#067a97', '--bar': '#e60012'
        } },
        // Geocities 98: the MIT Obsidian theme by b1rdmania — midnight starfield navy, neon
        // magenta frames, cyan and yellow text, Comic Neue. style.css draws the glow under #stage.gc.
        { id: 'geocities', label: 'Geocities 98', dark: true, chrome: 'gc', vars: {
            '--r': '0',
            '--font': '"Haven Geocities", "SamsungOne", cursive',
            '--fg': '#eafcff', '--fg-dim': 'rgba(234, 252, 255, 0.8)',
            '--shade-top': 'rgba(0, 0, 34, 0.62)', '--shade-bottom': 'rgba(0, 0, 34, 0.7)',
            '--text-shadow': '0 0 4px rgba(0, 0, 34, 0.95), 0 0 10px rgba(0, 0, 34, 0.8)',
            '--card-bg': 'rgba(0, 0, 58, 0.9)', '--card-border': '#ff00ff',
            '--tile-bg': 'rgba(0, 0, 58, 0.9)', '--tile-border': '#ff00ff', '--tile-fg': '#ffff33',
            '--focus-bg': '#ffff00', '--focus-fg': '#000022',
            '--panel-bg': '#00003a', '--panel-fg': '#eafcff', '--panel-dim': '#66ccff',
            '--panel-soft': '#10004a', '--panel-hover': '#3a0080', '--panel-border': '#ff00ff',
            '--toast-bg': '#ff00ff', '--toast-fg': '#000022',
            '--chip-bg': 'rgba(0, 0, 58, 0.9)', '--chip-fg': '#00ffff',
            '--chip-on-bg': '#ff00ff', '--chip-on-fg': '#15002e',
            '--overlay': 'rgba(0, 0, 34, 0.82)', '--veil': 'rgba(0, 0, 34, 0.6)',
            '--icon-bg': '#10004a',
            '--ok': '#00ff66', '--music': '#ff3366',
            '--wx': '#00ffff', '--wx-focus': '#ffff33', '--bar': '#ff00ff'
        } }
    ];

    // Every theme above, plus the sun-driven automatic one, for the Theme setting.
    function themeOptions() {
        var out = [];
        each(THEMES, function (t) { out.push([t.id, t.label]); });
        out.push(['auto', 'Auto (Default by night, Light by day)']);
        return out;
    }

    function themeById(id) {
        for (var i = 0; i < THEMES.length; i++) { if (THEMES[i].id === id) { return THEMES[i]; } }
        return THEMES[0];                    // a theme that left the list falls back to the default
    }

    // ------------------------------------------------------------------ settings

    var SETTINGS_DEF = [
        { sec: 'Wallpaper', key: 'interval', label: 'Change wallpaper',
          options: [[30, 'Every 30 seconds'], [60, 'Every minute'], [300, 'Every 5 minutes'], [1800, 'Every 30 minutes'], [0, 'Never']] },
        { key: 'saver', label: 'Screen saver',
          options: [[0, 'Off'], [5, 'After 5 minutes'], [10, 'After 10 minutes'], [15, 'After 15 minutes'], [30, 'After 30 minutes']] },
        { key: 'source', label: 'Wallpapers',
          options: [['both', 'Built-in + Home Assistant'], ['ha', 'Home Assistant'], ['builtin', 'Built-in'],
                    ['online-season', 'Online: seasons and effects'], ['online-nature', 'Online: nature'], ['online-curated', 'Online: editors\' picks']] },
        { key: 'motion', label: 'Slow wallpaper motion', options: [[false, 'Off (fastest)'], [true, 'On']] },
        { key: 'captions', label: 'Wallpaper names', options: [[true, 'Show'], [false, 'Hide']] },
        { key: 'season', label: 'Seasonal effects', options: [] },     // filled in by fxOptions()
        { sec: 'Clock and weather', key: 'clock24', label: 'Clock', options: [[true, '24-hour'], [false, '12-hour']] },
        { key: 'wxStyle', label: 'Weather style', options: [['a', 'Today and week'], ['b', 'Next 24 hours and week']] },
        { sec: 'Look', key: 'theme', label: 'Theme', options: [] },     // filled in by themeOptions()
        { key: '_backlight', label: 'TV backlight', action: 'backlight' },
        { key: 'icons', label: 'Tile icons', options: [['simple', 'Simple'], ['original', 'App icons']] },
        { sec: 'Screens and dock', key: '_screens', label: 'Screens', action: 'screens' },
        { key: '_apps', label: 'Apps in the dock', action: 'apps' },
        { key: '_widgets', label: 'Home Assistant widgets', action: 'widgets' },
        { key: 'senLoc', label: 'Sensors location', options: [['home', 'Home'], ['controls', 'Controls']] },
        { sec: 'Services', key: '_jellyfin', label: 'Jellyfin', action: 'jellyfin' },
        { key: 'musDir', label: 'Music folder', options: [] },            // filled in by musDirOptions()
        { key: '_address', label: 'Home Assistant address', action: 'address' },
        { key: '_pexels', label: 'Online photos', action: 'pexels' },
        { key: 'notify', label: 'Notifications', options: [['on', 'On'], ['nofilm', 'Not during films'], ['off', 'Off']] },
        { sec: 'System', key: '_update', label: 'Check for design update', action: 'update' },
        { key: '_diag', label: 'Installed apps and status', action: 'diag' }
    ];

    // widgets: entity IDs in display order; null = never chosen, so suggestions get picked.
    // dockApps: app IDs in dock order; null = never chosen, so YouTube and Internet are used.
    var DEFAULTS = { interval: 60, saver: 0, source: 'both', motion: false, season: 'auto', wxStyle: 'a', jfConvert: 'audio', jfMaxRes: 'auto', jfLibrary: 'show', theme: 'dark', clock24: true,
        icons: 'simple', captions: true, focus: 0, widgets: null, dockApps: null, screens: null, screensOff: null,
        musDir: '', musDirName: '', musShuffle: false, musRepeat: 'all', senLoc: 'home', medSecs: 5, medShuffle: false, medVideos: false, medMusic: false, notify: 'on',
        bl: false, blHost: '', blBri: 60, blSmooth: 'normal', blFilm: 'follow', blRest: 'follow', blApps: 'off', blHue: 28, blSat: 60,
        blSize: 55, blDens: 60, blTop: 68, blSide: 36, blBottom: 68, blFirst: 'bl', blDir: 'cw' };
    var cfg = {};
    (function () {
        for (var k in DEFAULTS) { if (DEFAULTS.hasOwnProperty(k)) { cfg[k] = H.get(k, DEFAULTS[k]); } }
        // Settings > Jellyfin > Library page: Hide (before Settings > Screens existed)
        if (cfg.screensOff === null && cfg.jfLibrary === 'hide') { cfg.screensOff = ['library']; }
        // Music arrives switched off, once; after that Settings > Screens decides
        if (!H.get('musIntro', false)) {
            var off = (cfg.screensOff || []).slice(0);
            if (off.indexOf('music') < 0) { off.push('music'); }
            cfg.screensOff = off;
            H.set('screensOff', off);
            H.set('musIntro', true);
        }
        // Media too: Settings > Screens turns it on
        if (!H.get('medIntro', false)) {
            var off2 = (cfg.screensOff || []).slice(0);
            if (off2.indexOf('media') < 0) { off2.push('media'); }
            cfg.screensOff = off2;
            H.set('screensOff', off2);
            H.set('medIntro', true);
        }
    }());

    function save(key) { H.set(key, cfg[key]); }

    // ------------------------------------------------------------------ helpers

    function $(id) { return document.getElementById(id); }
    function each(list, fn) { for (var i = 0; i < list.length; i++) { fn(list[i], i); } }
    function keys(obj) { var out = [], k; for (k in obj) { if (obj.hasOwnProperty(k)) { out.push(k); } } return out; }
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    function setFocused(el, on) { el.className = el.className.replace(/\s*focused/g, '') + (on ? ' focused' : ''); }
    function cap(s) { s = String(s); return s.charAt(0).toUpperCase() + s.slice(1); }
    function esc(s) {
        return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    var toastTimer = null;
    function toast(msg, ms) {
        var el = $('toast');
        el.textContent = msg;
        el.className = 'show';
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { el.className = ''; }, ms || 2600);
    }

    // ------------------------------------------------------------------ markup

    function build() {
        $('stage').innerHTML =
            '<div id="bg"><div class="wall" id="wallA"></div><div class="wall" id="wallB"></div></div>' +
            '<div id="shade"></div>' +
            '<div id="fxTint"></div>' +
            '<div id="fx"></div><style id="fxStyle"></style>' +
            '<div id="veil"></div>' +
            '<div id="pages">' +
                '<section class="page" id="pageHome">' +
                    '<section id="senBox" hidden><div id="sensors"></div></section><div id="senBar"><b></b></div>' +
                    '<nav id="dock"><div id="dockTrack"></div></nav>' +
                    '<div id="dockMoreL" class="dockMore">&lsaquo;</div><div id="dockMoreR" class="dockMore">&rsaquo;</div>' +
                    '<div id="caption"></div>' +
                '</section>' +
                '<section class="page" id="pageControls">' +
                    '<section id="ctlArea"><div id="ctlTrack"></div></section>' +
                    '<div id="ctlMoreU" class="dockMore vmore">&lsaquo;</div><div id="ctlMoreD" class="dockMore vmore">&rsaquo;</div>' +
                '</section>' +
                '<section class="page" id="pageWeather"><section id="wxArea"></section></section>' +     // pages in id order (P_HOME .. P_LIB); where each sits on screen comes from ORDER
                '<section class="page" id="pageCameras"><section id="camArea"></section></section>' +
                '<section class="page" id="pageLibrary"><section id="libArea"></section><section id="libDetail"></section></section>' +
                '<section class="page" id="pageMusic"><section id="musArea"></section></section>' +
                '<section class="page" id="pageEnergy"><section id="enArea"></section></section>' +
                '<section class="page" id="pageMedia"><section id="medArea"></section></section>' +
            '</div>' +
            '<div id="tabs"></div>' +
            '<div id="saverCap"></div>' +
            '<header id="clock"><div id="time">--:--</div><div id="date"></div></header>' +
            '<div id="haStatus"></div>' +
            '<div id="musMini" hidden><span class="eq"><i></i><i></i><i></i></span><span id="musMiniText"></span><b class="mb"><i id="musMiniFill"></i></b></div>' +
            '<audio id="musAudio"></audio>' +
            '<div id="edgeL" class="edge l"></div><div id="edgeR" class="edge r"></div>' +
            '<div id="dots"></div>' +
            '<section id="player" hidden>' +
                '<img id="camSnap" alt="">' +
                '<video id="camVideo" hidden></video>' +
                '<div id="camBar"><span id="camLive" hidden></span><span id="camName"></span></div>' +
                '<div id="camStatus"></div>' +
                '<div id="camHint"></div>' +
            '</section>' +
            '<section id="medView" hidden>' +
                '<img class="mvimg" id="medA" alt=""><img class="mvimg" id="medB" alt="">' +
                '<div id="medCard"></div><div id="medSpin"></div>' +
                '<div id="medInfo"><div id="medName"></div><div id="medMeta"></div><div id="medHint"></div></div>' +
            '</section>' +
            '<section id="vid" hidden>' +
                '<video id="vidVideo" hidden></video>' +
                '<div id="vidSub"></div><div id="vidCenter"></div><div id="vidMsg"></div>' +
                '<div id="vidOsd">' +
                    '<div class="vtop"><div><h2 id="vidTitle"></h2><div id="vidMeta"></div></div><div id="vidClock"></div></div>' +
                    '<div class="vbot">' +
                        '<div class="vbar"><div id="vidFill"></div><div id="vidMarks"></div><div id="vidThumb"><span id="vidTip"></span></div></div>' +
                        '<div class="vtimes"><span id="vidPos"></span><span id="vidDur"></span></div>' +
                        '<div class="vrow"><span id="vidTracks"></span>' +
                            '<span>OK pause  ·  Left / Right 10 s  ·  CH chapters  ·  Up audio and subtitles  ·  Back to stop</span></div>' +
                    '</div>' +
                '</div>' +
            '</section>' +
            '<section id="trk" hidden></section>' +
            '<section id="settings" class="overlay" hidden><div class="panel">' +
                '<h2>Haven settings</h2><div id="settingsRows"></div>' +
                '<p class="hint">Up / Down to choose &middot; Left / Right to change &middot; Back to close</p></div></section>' +
            '<section id="picker" class="overlay" hidden><div class="panel wide">' +
                '<h2>Home Assistant widgets</h2><p id="pickCount" class="hint left"></p><ul id="pickList" class="picklist"></ul>' +
                '<p class="hint" id="pickHint"></p></div></section>' +
            '<section id="screens" class="overlay" hidden><div class="panel">' +
                '<h2>Screens</h2><p class="hint left">The screens you slide between, in this order. Haven opens on the first one.</p>' +
                '<ul id="scrList" class="picklist"></ul><p id="scrHint" class="hint"></p></div></section>' +
            '<section id="apps" class="overlay" hidden><div class="panel wide">' +
                '<h2>Apps in the dock</h2><p id="appsCount" class="hint left"></p><ul id="appsList" class="picklist"></ul>' +
                '<p id="appsHint" class="hint"></p></div></section>' +
            '<section id="editor" class="overlay" hidden><div class="panel">' +
                '<h2 id="editTitle">Home Assistant address</h2>' +
                '<p class="hint left" id="editHint">The IP is enough, for example 192.168.1.10. Haven adds :8123/local/haven/ itself.</p>' +
                '<input id="addr" type="text" autocomplete="off" spellcheck="false">' +
                '<p class="hint">OK or Done to save &middot; Back to cancel</p></div></section>' +
            '<section id="blp" class="overlay" hidden><div class="panel">' +
                '<h2>TV backlight<span id="blState"></span></h2>' +
                '<div class="blcols"><ul id="blLeft"></ul><div class="blright"><ul id="blRows"></ul><canvas id="blCanvas" width="640" height="270"></canvas></div></div>' +
                '<p class="hint left" id="blNote"></p><p class="hint" id="blHint"></p></div></section>' +
            '<section id="jf" class="overlay" hidden><div class="panel jfpanel" id="jfPanel"></div></section>' +
            '<section id="diag" class="overlay" hidden><div class="panel wide">' +
                '<h2>Installed apps and status</h2><div id="diagStatus"></div><ul id="diagList"></ul>' +
                '<p class="hint">Up / Down to scroll &middot; Back or Yellow to close</p></div></section>' +
            '<div id="toast"></div>' +
            '<div id="notes"></div>' +
            '<div id="fps"></div>' +
            '<div id="countdown"></div>';
    }

    // ------------------------------------------------------------------ theme

    function themeNow() {
        if (cfg.theme !== 'auto') { return themeById(cfg.theme); }
        var sun = ha.states['sun.sun'], dark;
        if (sun && (sun.state === 'below_horizon' || sun.state === 'above_horizon')) {
            dark = sun.state === 'below_horizon';
        } else {
            var h = new Date().getHours();
            dark = h < 7 || h >= 19;
        }
        return themeById(dark ? 'dark' : 'light');
    }

    var appliedTheme = '', appliedVars = [];
    function applyTheme() {
        var t = themeNow(), stage = $('stage'), k;
        var want = 'theme-' + (t.dark ? 'dark' : 'light') + (t.chrome ? ' ' + t.chrome : '') +
                   (/avplay-on/.test(stage.className) ? ' avplay-on' : '');
        if (stage.className !== want) { stage.className = want; }
        if (appliedTheme === t.id) { return; }        // set the palette only when the theme changes
        appliedTheme = t.id;
        each(appliedVars, function (n) { stage.style.removeProperty(n); });
        appliedVars = [];
        for (k in t.vars) {
            if (t.vars.hasOwnProperty(k)) { stage.style.setProperty(k, t.vars[k]); appliedVars.push(k); }
        }
    }

    // ------------------------------------------------------------------ clock

    var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
        'August', 'September', 'October', 'November', 'December'];
    var clockTimer = null;

    var clockDay = '';
    function tickClock() {
        var d = new Date(), h = d.getHours();
        if (clockDay && clockDay !== d.toDateString()) { renderWidgets(); }    // "Activated 23:40" becomes a date
        clockDay = d.toDateString();
        $('time').textContent = cfg.clock24 ? pad(h) + ':' + pad(d.getMinutes())
            : ((h + 11) % 12 + 1) + ':' + pad(d.getMinutes()) + (h < 12 ? ' AM' : ' PM');
        $('date').textContent = DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
        applyTheme();
        updateFx();
        clearTimeout(clockTimer);
        clockTimer = setTimeout(tickClock, 60500 - d.getSeconds() * 1000 - d.getMilliseconds());
    }

    // ------------------------------------------------------------------ Jellyfin: core
    //
    // A small Jellyfin client for the Library page, ported to ES5 from the Brewser Jellyfin
    // Client's core.js: same endpoints, the same MediaBrowser auth header, Quick Connect, and the
    // PlaybackInfo negotiation with a device profile. What differs is the target: a Samsung TV
    // plays far more natively than the Switch, so the profile is built from what this TV reports
    // it can decode (detected at startup, never assumed), and video conversion is a user choice
    // (Settings > Jellyfin > Server conversion), because a Raspberry Pi can't transcode video.
    // Needs Jellyfin 10.9 or newer.

    var JF_VERSION = '1.0.0', JF_TICKS = 10000000, JF_MIN = [10, 9];
    var jf = { url: '', token: '', userId: '', userName: '', serverName: '', version: '', deviceId: '',
               userCfg: null, state: 'off', caps: null };

    (function () {
        var s = H.get('jfSession', null);
        if (s && s.url && s.token && s.userId) {
            jf.url = s.url; jf.token = s.token; jf.userId = s.userId; jf.userName = s.userName || '';
            jf.serverName = s.serverName || ''; jf.version = s.version || ''; jf.state = 'signed-in';
        }
        jf.deviceId = H.get('jfDevice', null);
        if (!jf.deviceId) {
            jf.deviceId = '';
            for (var i = 0; i < 32; i++) { jf.deviceId += Math.floor(Math.random() * 16).toString(16); }
            H.set('jfDevice', jf.deviceId);
        }
    }());

    function jfSignedIn() { return !!(jf.token && jf.userId); }

    // "192.168.1.10" -> "http://192.168.1.10:8096"; full URLs (https, a /jellyfin path) are kept as given.
    function jfNormalize(input) {
        var s = String(input || '').replace(/^\s+|\s+$/g, '');
        if (!s) { return ''; }
        if (!/^https?:\/\//i.test(s)) { s = 'http://' + s; }
        s = s.replace(/\/+$/, '');
        if (/^http:\/\/[^\/:]+$/i.test(s)) { s += ':8096'; }          // bare host: Jellyfin's default port
        return s;
    }

    // First guess: Jellyfin next to Home Assistant (the add-on listens on 8096).
    function jfDefaultUrl() {
        var m = /^(https?:\/\/[^\/:]+)/i.exec(H.ha().url || '');
        return m ? m[1].replace(/^https:/i, 'http:') + ':8096' : '';
    }

    function jfVersionOk(v) {
        var p = String(v || '').split('.');
        var a = +p[0] || 0, b = +p[1] || 0;
        return a > JF_MIN[0] || (a === JF_MIN[0] && b >= JF_MIN[1]);
    }

    function jfDeviceName() {
        var pi = window.webapis && window.webapis.productinfo;
        try { if (pi && pi.getRealModel) { return 'Samsung ' + pi.getRealModel(); } } catch (e) { /* not on a TV */ }
        return H.isTV ? 'Samsung TV' : 'Browser';
    }

    // The auth header the official clients send: MediaBrowser Client=.., Device=.., DeviceId=.., Version=.., Token=..
    function jfAuthHeader() {
        return 'MediaBrowser Client="Haven", Device="' + encodeURIComponent(jfDeviceName()) + '", DeviceId="' + jf.deviceId +
            '", Version="' + JF_VERSION + '"' + (jf.token ? ', Token="' + jf.token + '"' : '');
    }

    function jfQuery(q) {
        var out = [], k;
        for (k in q) {
            if (q.hasOwnProperty(k) && q[k] !== undefined && q[k] !== null && q[k] !== '') {
                out.push(encodeURIComponent(k) + '=' + encodeURIComponent(q[k]));
            }
        }
        return out.length ? '?' + out.join('&') : '';
    }

    // For <img> and the player, which can't send headers: the token rides along as api_key.
    function jfMediaUrl(path, q) {
        var o = {}, k;
        for (k in (q || {})) { if (q.hasOwnProperty(k)) { o[k] = q[k]; } }
        if (jf.token) { o.api_key = jf.token; }
        return jf.url + path + jfQuery(o);
    }

    // opts: { query, body, base (a server not signed in to yet), timeout }. Resolves the parsed JSON.
    function jfRequest(method, path, opts) {
        opts = opts || {};
        var base = opts.base || jf.url;
        return new Promise(function (resolve, reject) {
            var x = new XMLHttpRequest();
            function fail(msg, status) { var e = new Error(msg); e.status = status; reject(e); }
            try { x.open(method, base + path + jfQuery(opts.query || {}), true); } catch (e) { fail('bad address ' + base, 0); return; }
            x.timeout = opts.timeout || 15000;
            x.setRequestHeader('Authorization', jfAuthHeader());
            if (opts.body !== undefined) { x.setRequestHeader('Content-Type', 'application/json'); }
            x.onload = function () {
                if (x.status >= 200 && x.status < 300) {
                    var t = x.responseText;
                    if (opts.raw) { resolve(t); return; }
                    try { resolve(t ? JSON.parse(t) : null); } catch (e) { resolve(null); }
                } else {
                    fail(method + ' ' + path + ' answered ' + x.status, x.status);
                }
            };
            x.onerror = function () { fail('no Jellyfin server answered at ' + base, 0); };
            x.ontimeout = function () { fail('no answer from ' + base + ' (timed out)', 0); };
            x.send(opts.body !== undefined ? JSON.stringify(opts.body) : null);
        });
    }

    // ---------------------------------------------------- sign in

    function jfPublicInfo(base) { return jfRequest('GET', '/System/Info/Public', { base: base, timeout: 8000 }); }

    function jfQcEnabled(base) {
        return jfRequest('GET', '/QuickConnect/Enabled', { base: base }).then(function (r) { return r === true; }, function () { return false; });
    }

    function jfAdopt(base, res, info) {
        if (!res || !res.AccessToken || !res.User || !res.User.Id) { throw new Error('Jellyfin did not return a session'); }
        jf.url = base;
        jf.token = res.AccessToken;
        jf.userId = res.User.Id;
        jf.userName = res.User.Name || '';
        jf.userCfg = null;                     // reloaded for this user
        jf.serverName = (info && info.ServerName) || jf.serverName;
        jf.version = (info && info.Version) || jf.version;
        jf.state = 'signed-in';
        H.set('jfSession', { url: jf.url, token: jf.token, userId: jf.userId, userName: jf.userName,
            serverName: jf.serverName, version: jf.version });
        return res;
    }

    function jfAuthByName(base, info, user, pass) {
        var keep = jf.token;
        jf.token = '';                       // sign in fresh, even when switching servers
        return jfRequest('POST', '/Users/AuthenticateByName', { base: base, body: { Username: user, Pw: pass } })
            .then(function (res) { return jfAdopt(base, res, info); }, function (e) { jf.token = keep; throw e; });
    }

    // Quick Connect: Initiate -> show Code -> poll Connect until Authenticated -> exchange the secret.
    function jfQcInitiate(base) {
        var keep = jf.token;
        jf.token = '';
        return jfRequest('POST', '/QuickConnect/Initiate', { base: base }).then(function (r) { jf.token = keep; return r; },
            function (e) { jf.token = keep; throw e; });
    }

    function jfQcCheck(base, secret) { return jfRequest('GET', '/QuickConnect/Connect', { base: base, query: { secret: secret } }); }

    function jfQcFinish(base, info, secret) {
        jf.token = '';
        return jfRequest('POST', '/Users/AuthenticateWithQuickConnect', { base: base, body: { Secret: secret } })
            .then(function (res) { return jfAdopt(base, res, info); });
    }

    function jfForget() {
        jf.token = jf.userId = jf.userName = '';
        jf.userCfg = null;
        jf.state = 'off';
        H.set('jfSession', null);
    }

    function jfLogout() {
        var done = function () { jfForget(); };
        return jfRequest('POST', '/Sessions/Logout', { timeout: 5000 }).then(done, done);   // a revoked token is fine: signing out anyway
    }

    // The signed-in user's settings (audio / subtitle languages); also tells us the session still works.
    function jfVerify() {
        if (!jfSignedIn()) { return Promise.resolve(null); }
        return jfRequest('GET', '/Users/' + jf.userId).then(function (u) {
            jf.userCfg = (u && u.Configuration) || {};
            jf.state = 'signed-in';
            return u;
        }, function (e) {
            if (e.status === 401 || e.status === 403) { jfForget(); jf.state = 'revoked'; }
            else { jf.state = 'unreachable'; }
            throw e;
        });
    }

    // ---------------------------------------------------- library

    var JF_FIELDS = 'PrimaryImageAspectRatio,Overview,ProductionYear,RunTimeTicks,OfficialRating,CommunityRating';

    function jfViews() { return jfRequest('GET', '/UserViews', { query: { userId: jf.userId } }); }

    // q: { parentId, startIndex, limit, sortBy, sortOrder, includeItemTypes, recursive, filters, searchTerm }
    function jfItems(q) {
        q = q || {};
        return jfRequest('GET', '/Items', { query: {
            userId: jf.userId, parentId: q.parentId, startIndex: q.startIndex || 0, limit: q.limit === undefined ? 60 : q.limit,
            sortBy: q.sortBy || 'SortName', sortOrder: q.sortOrder || 'Ascending', includeItemTypes: q.includeItemTypes,
            recursive: q.recursive, filters: q.filters, searchTerm: q.searchTerm, nameLessThan: q.nameLessThan,
            collapseBoxSetItems: false,          // a Jellyfin collection must not swallow the titles it holds
            fields: JF_FIELDS + ',SortName', enableUserData: true
        } });
    }

    function jfResume(limit, types) {
        return jfRequest('GET', '/UserItems/Resume', { query: { userId: jf.userId, limit: limit || 12, mediaTypes: 'Video',
            includeItemTypes: types, fields: JF_FIELDS, enableUserData: true } });
    }

    function jfLatest(types, limit) {
        return jfRequest('GET', '/Items/Latest', { query: { userId: jf.userId, includeItemTypes: types, limit: limit || 16,
            fields: JF_FIELDS, enableUserData: true } });
    }

    function jfItem(id) { return jfRequest('GET', '/Items/' + id, { query: { userId: jf.userId, fields: 'Chapters,MediaStreams,Genres,Overview' } }); }

    // A series: its seasons, and the episodes of one season.
    function jfSeasons(id) {
        return jfRequest('GET', '/Shows/' + id + '/Seasons', { query: { userId: jf.userId,
            fields: 'PrimaryImageAspectRatio,UserData', enableUserData: true } });
    }

    function jfEpisodes(seriesId, seasonId) {
        return jfRequest('GET', '/Shows/' + seriesId + '/Episodes', { query: { userId: jf.userId, seasonId: seasonId,
            fields: 'PrimaryImageAspectRatio,RunTimeTicks,UserData', enableUserData: true,
            sortBy: 'ParentIndexNumber,IndexNumber', sortOrder: 'Ascending' } });
    }

    // The episode to play next in a series, across seasons: the one part way through, else the
    // next unwatched one (Jellyfin's own Next up, which leaves specials out).
    function jfNextUp(seriesId) {
        return jfRequest('GET', '/Shows/NextUp', { query: { userId: jf.userId, seriesId: seriesId, limit: 1,
            fields: 'PrimaryImageAspectRatio,RunTimeTicks,UserData', enableUserData: true } });
    }

    // The episode right after `ep` in its series, across seasons: the list starts at `ep`,
    // so the second item is the next one (one item means the series ends there).
    function jfEpisodeAfter(seriesId, episodeId) {
        return jfRequest('GET', '/Shows/' + seriesId + '/Episodes', { query: { userId: jf.userId, startItemId: episodeId, limit: 2,
            fields: 'PrimaryImageAspectRatio,RunTimeTicks,UserData', enableUserData: true,
            sortBy: 'ParentIndexNumber,IndexNumber', sortOrder: 'Ascending' } });
    }

    function jfSimilar(id, limit) {
        return jfRequest('GET', '/Items/' + id + '/Similar', { query: { userId: jf.userId, limit: limit || 10, fields: JF_FIELDS } });
    }

    // Artwork at exactly the size drawn: the server resizes, the TV only decodes what it shows.
    // opts: { type: 'Primary' | 'Backdrop' | 'Thumb', width, height, quality }
    function jfImage(item, opts) {
        opts = opts || {};
        var type = opts.type || 'Primary', tag = type === 'Backdrop'
            ? (item.BackdropImageTags && item.BackdropImageTags[0]) : (item.ImageTags && item.ImageTags[type]);
        if (!tag || !item.Id) { return null; }
        return jfMediaUrl('/Items/' + item.Id + '/Images/' + type, { tag: tag, fillWidth: opts.width, fillHeight: opts.height,
            quality: opts.quality || 85 });
    }

    // ---------------------------------------------------- what this TV can play (detected, not assumed)

    function jfDetectCaps() {
        if (jf.caps) { return jf.caps; }
        var v = document.createElement('video'), ms = window.MediaSource, wa = window.webapis || {};
        function can(type) {
            try {
                if (ms && ms.isTypeSupported && ms.isTypeSupported(type)) { return true; }
                var r = v.canPlayType ? v.canPlayType(type) : '';
                return r === 'probably' || r === 'maybe';
            } catch (e) { return false; }
        }
        function call(obj, fn) { try { return !!(obj && obj[fn] && obj[fn]()); } catch (e) { return false; } }
        var tv = !!H.isTV, uhd = call(wa.productinfo, 'isUdPanelSupported');
        var c = {
            tv: tv, uhd: uhd,
            h264: true,
            // every Samsung UHD TV decodes HEVC; on other screens trust the probe
            hevc: (tv && uhd) || can('video/mp4; codecs="hvc1.1.6.L150.B0"') || can('video/mp4; codecs="hev1.1.6.L150.B0"'),
            vp9: can('video/webm; codecs="vp9"'),
            av1: can('video/mp4; codecs="av01.0.08M.08"'),
            hdr: call(wa.avinfo, 'isHdrTvSupport'),
            aac: true, mp3: true,
            ac3: tv || can('audio/mp4; codecs="ac-3"'),         // Samsung TVs decode Dolby Digital (Plus)
            eac3: tv || can('audio/mp4; codecs="ec-3"'),
            dts: can('audio/mp4; codecs="dtsc"') || can('audio/mp4; codecs="dtse"'),
            truehd: can('audio/mp4; codecs="mlpa"'),
            flac: can('audio/flac') || can('audio/mp4; codecs="flac"'),
            opus: can('audio/webm; codecs="opus"'),
            mkv: tv,                                              // the TV's player reads MKV; a browser doesn't
            mp4: true, ts: tv, webm: can('video/webm; codecs="vp9"'),
            model: '', platform: ''
        };
        try { if (wa.productinfo && wa.productinfo.getRealModel) { c.model = wa.productinfo.getRealModel(); } } catch (e) { /* preview */ }
        try {
            if (window.tizen && window.tizen.systeminfo) { c.platform = 'Tizen ' + window.tizen.systeminfo.getCapability('http://tizen.org/feature/platform.version'); }
        } catch (e2) { /* preview */ }
        jf.caps = c;
        return c;
    }

    // 4K for this TV: detected, or chosen in Settings > Jellyfin for a 4K set that reports itself as 1080p.
    function jfUhd() { return cfg.jfMaxRes === '2160' || jfDetectCaps().uhd; }

    function jfMaxSize() {
        var c = jfDetectCaps(), r = cfg.jfMaxRes;
        if (r === '2160') { return [3840, 2160]; }
        if (r === '720') { return [1280, 720]; }
        if (r === '1080' || !c.uhd) { return [1920, 1080]; }
        return [3840, 2160];
    }

    // The DeviceProfile sent with PlaybackInfo: direct play everything this TV decodes; for the rest,
    // ask for HLS with the video copied when possible (only audio converted: light even on a Pi).
    function jfDeviceProfile() {
        var c = jfDetectCaps(), size = jfMaxSize(), v = ['h264'], a = ['aac', 'mp3'], cont = ['mp4', 'm4v', 'mov'];
        if (c.hevc) { v.push('hevc'); }
        if (c.vp9) { v.push('vp9'); }
        if (c.av1) { v.push('av1'); }
        each(['ac3', 'eac3', 'dts', 'truehd', 'flac', 'opus'], function (k) { if (c[k]) { a.push(k === 'dts' ? 'dca,dts' : k); } });
        if (c.mkv) { cont.push('mkv'); }
        if (c.ts) { cont.push('ts', 'm2ts'); }
        if (c.webm) { cont.push('webm'); }
        var tAudio = ['aac'].concat(c.ac3 ? ['ac3'] : []).concat(c.eac3 ? ['eac3'] : []);
        return {
            Name: 'Haven (' + (c.model || (c.tv ? 'Samsung TV' : 'browser')) + ')',
            MaxStreamingBitrate: 120000000,
            MaxStaticBitrate: 120000000,
            DirectPlayProfiles: [{ Container: cont.join(','), Type: 'Video', VideoCodec: v.join(','), AudioCodec: a.join(',') }],
            TranscodingProfiles: [{ Container: 'ts', Type: 'Video', Protocol: 'hls', Context: 'Streaming',
                VideoCodec: v.slice(0, c.hevc ? 2 : 1).join(','), AudioCodec: tAudio.join(','), MaxAudioChannels: '6',
                MinSegments: 1, BreakOnNonKeyFrames: true }],
            CodecProfiles: [{ Type: 'Video', Conditions: [
                { Condition: 'LessThanEqual', Property: 'Width', Value: String(size[0]), IsRequired: true },
                { Condition: 'LessThanEqual', Property: 'Height', Value: String(size[1]), IsRequired: true }
            ].concat(c.hdr ? [] : [{ Condition: 'Equals', Property: 'VideoRangeType', Value: 'SDR', IsRequired: false }]) }],
            // Haven draws text subtitles itself; picture subtitles (PGS, DVD) can only be burned in,
            // which is a full video conversion.
            SubtitleProfiles: [
                { Format: 'vtt', Method: 'External' }, { Format: 'srt', Method: 'External' },
                { Format: 'subrip', Method: 'External' }, { Format: 'ass', Method: 'External' }, { Format: 'ssa', Method: 'External' },
                { Format: 'pgssub', Method: 'Encode' }, { Format: 'dvdsub', Method: 'Encode' }
            ]
        };
    }

    // ---------------------------------------------------- playback negotiation

    // opts: { startTicks, audioIndex, subtitleIndex, mediaSourceId, noDirectPlay }
    function jfPlaybackInfo(itemId, opts) {
        opts = opts || {};
        var conv = cfg.jfConvert;
        return jfRequest('POST', '/Items/' + itemId + '/PlaybackInfo', {
            query: { userId: jf.userId, startTimeTicks: opts.startTicks || 0, maxStreamingBitrate: 120000000,
                mediaSourceId: opts.mediaSourceId, audioStreamIndex: opts.audioIndex, subtitleStreamIndex: opts.subtitleIndex,
                enableDirectPlay: !opts.noDirectPlay, enableDirectStream: true, enableTranscoding: conv !== 'off',
                allowVideoStreamCopy: true, allowAudioStreamCopy: true, autoOpenLiveStream: true },
            body: { DeviceProfile: jfDeviceProfile() }
        });
    }

    function jfReasons(source) {
        var r = source.TranscodeReasons || [];
        return typeof r === 'string' ? r.split(',') : r;
    }

    // Would the server have to re-encode the video (or burn in subtitles)? That's the heavy kind.
    function jfNeedsVideo(source) {
        var heavy = false;
        each(jfReasons(source), function (r) { if (/^Video|^SubtitleCodec|^RefFrames|^Anamorphic|^Interlaced/i.test(r)) { heavy = true; } });
        return heavy;
    }

    // PlaybackInfo -> one URL for the player, honouring Settings > Jellyfin > Server conversion.
    // returns { url, method: 'DirectPlay' | 'DirectStream' | 'Transcode', label, mediaSourceId, playSessionId, source }
    function jfResolve(itemId, info) {
        if (info && info.ErrorCode) { throw jfError('Jellyfin refused this title (' + info.ErrorCode + ')', 'refused'); }
        var s = info && info.MediaSources && info.MediaSources[0];
        if (!s || !s.Id) { throw jfError('Jellyfin returned nothing to play', 'empty'); }
        var base = { mediaSourceId: s.Id, playSessionId: info.PlaySessionId || null, source: s };
        if (s.SupportsDirectPlay) {
            base.url = jfMediaUrl('/Videos/' + itemId + '/stream.' + (s.Container || 'mkv').split(',')[0],
                { static: true, mediaSourceId: s.Id, deviceId: jf.deviceId, Tag: s.ETag });
            base.method = 'DirectPlay';
            base.label = 'Direct play';
            return base;
        }
        if (!s.TranscodingUrl) {
            throw jfError(cfg.jfConvert === 'off' ? 'This TV can\'t play this file as it is, and server conversion is off'
                : 'Jellyfin offered no way to play this file', 'unplayable');
        }
        if (jfNeedsVideo(s) && cfg.jfConvert !== 'av') {
            throw jfError('This file needs its video converted, which is off (Settings > Jellyfin > Server conversion)', 'needs-video');
        }
        var url = jf.url + s.TranscodingUrl;
        if (!/[?&]api_key=/i.test(url) && jf.token) { url += (url.indexOf('?') >= 0 ? '&' : '?') + 'api_key=' + encodeURIComponent(jf.token); }
        base.url = url;
        base.method = jfNeedsVideo(s) ? 'Transcode' : 'DirectStream';
        base.label = base.method === 'Transcode' ? 'Video converted' : (jfReasons(s).length ? 'Audio converted' : 'Remuxed');
        return base;
    }

    function jfError(msg, code) { var e = new Error(msg); e.code = code; return e; }

    // Progress reports: start once, every ~10 s and on pause / seek, stopped on exit (that saves the resume point).
    // kind: 'start' | 'progress' | 'stopped'; ctx: { itemId, mediaSourceId, playSessionId, method, audioIndex, subIndex }
    function jfReport(kind, ctx, seconds, paused) {
        var path = kind === 'start' ? '/Sessions/Playing' : kind === 'stopped' ? '/Sessions/Playing/Stopped' : '/Sessions/Playing/Progress';
        return jfRequest('POST', path, { body: { ItemId: ctx.itemId, MediaSourceId: ctx.mediaSourceId, PlaySessionId: ctx.playSessionId || undefined,
            PlayMethod: ctx.method === 'Transcode' ? 'Transcode' : ctx.method === 'DirectStream' ? 'DirectStream' : 'DirectPlay',
            AudioStreamIndex: ctx.audioIndex, SubtitleStreamIndex: ctx.subIndex === undefined ? -1 : ctx.subIndex,
            PositionTicks: Math.max(0, Math.round((seconds || 0) * JF_TICKS)), IsPaused: !!paused, CanSeek: true } });
    }

    // A conversion keeps running on the server until it's told playback ended (a Pi notices).
    function jfStopEncoding(playSessionId) {
        if (!playSessionId) { return; }
        jfRequest('DELETE', '/Videos/ActiveEncodings', { query: { deviceId: jf.deviceId, playSessionId: playSessionId } })
            .then(null, function () { /* the server ends it by itself after a while */ });
    }

    // ------------------------------------------------------------------ Jellyfin: Settings panel
    //
    // Settings > Jellyfin. Not signed in: the server address (Home Assistant's own address on
    // port 8096 is tried first), then Quick Connect (a code to approve on your phone) or a
    // password. Signed in: server conversion, highest resolution, the languages from your
    // Jellyfin profile, what this TV can play, change server, sign out.

    var jfp = { view: 'connect', row: 0, items: [], addr: '', info: null, qcOn: false, msg: '', err: false,
                code: '', secret: '', qcRun: 0, qcTimer: null, user: '', pass: '', input: null };

    var JF_LOGO = '<svg class="jflogo" viewBox="0 0 100 100"><defs><linearGradient id="jfg" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="#aa5cc3"/><stop offset="1" stop-color="#00a4dc"/></linearGradient></defs>' +
        '<path d="M50 8 L92 86 H8 Z" fill="none" stroke="url(#jfg)" stroke-width="9" stroke-linejoin="round"/>' +
        '<path d="M50 44 L66 74 H34 Z" fill="url(#jfg)"/></svg>';

    var JF_CONVERT = [['audio', 'Audio only (light, good for a Raspberry Pi)'], ['av', 'Audio and video (needs a strong server)'],
        ['off', 'Off (only files this TV plays as they are)']];

    function jfShortHost(u) { return String(u || '').replace(/^https?:\/\//, ''); }

    function jfSettingsValue() {
        if (jfSignedIn()) { return (jf.userName || 'Signed in') + ' on ' + jfShortHost(jf.url); }
        return jf.state === 'revoked' ? 'Signed out (session ended)' : 'Not connected';
    }

    function jfOpen() {
        mode = 'jf';
        $('settings').hidden = true;
        $('jf').hidden = false;
        if (jfSignedIn()) { jfShowAccount(); } else { jfShowConnect(true); }
    }

    function jfClose() {
        jfStopQc();
        jfBlurInput();
        $('jf').hidden = true;
        $('settings').hidden = false;
        mode = 'settings';
        renderSettings();
    }

    // ---------------------------------------------------- views

    function jfShowConnect(probe) {
        jfStopQc();
        jfp.view = 'connect';
        jfp.addr = jfp.addr || jf.url || jfDefaultUrl();
        jfConnectItems();
        jfp.row = jfp.info && jfp.qcOn ? 1 : 0;
        if (probe) { jfProbe(); } else { jfRender(); }
    }

    function jfConnectItems() {
        var found = !!jfp.info && jfVersionOk(jfp.info.Version);
        jfp.items = [
            { type: 'input', key: 'addr', label: 'Server address', value: jfp.addr, hint: '192.168.1.10 or https://media.example.com/jellyfin',
              done: function (v) { jfp.addr = jfNormalize(v); jfp.info = null; jfProbe(); } },
            { type: 'row', label: 'Sign in with Quick Connect', value: found && !jfp.qcOn ? 'turned off on this server' : '',
              off: !found || !jfp.qcOn, act: jfStartQc },
            { type: 'row', label: 'Sign in with a password', off: !found, act: jfShowPassword },
            { type: 'row', label: 'Close', act: jfClose }
        ];
    }

    function jfProbe() {
        var addr = jfp.addr;
        jfp.info = null;
        jfp.qcOn = false;
        jfSetMsg(addr ? 'Looking for Jellyfin at ' + jfShortHost(addr) + '...' : 'Enter the address of your Jellyfin server.', false);
        jfConnectItems();
        jfRender();
        if (!addr) { return; }
        jfPublicInfo(addr).then(function (info) {
            if (addr !== jfp.addr || jfp.view !== 'connect') { return null; }
            jfp.info = info || {};
            if (!jfVersionOk(jfp.info.Version)) {
                jfSetMsg('Found Jellyfin ' + (jfp.info.Version || '(unknown version)') + ' at ' + jfShortHost(addr) +
                    ', but Haven needs 10.9 or newer.', true);
                jfConnectItems();
                jfRender();
                return null;
            }
            return jfQcEnabled(addr).then(function (on) {
                if (addr !== jfp.addr || jfp.view !== 'connect') { return; }
                jfp.qcOn = on;
                jfSetMsg('Found ' + (jfp.info.ServerName ? '"' + jfp.info.ServerName + '", ' : '') + 'Jellyfin ' + jfp.info.Version + ' at ' +
                    jfShortHost(addr) + (addr === jfDefaultUrl() ? ' (your Home Assistant)' : '') + '.', false);
                jfConnectItems();
                jfp.row = on ? 1 : 2;
                jfRender();
            });
        }, function (e) {
            if (addr !== jfp.addr || jfp.view !== 'connect') { return; }
            jfSetMsg('No Jellyfin server answered at ' + jfShortHost(addr) + '. Check the address and port (Jellyfin uses 8096), ' +
                'and that the server is running.', true);
            jfConnectItems();
            jfp.row = 0;
            jfRender();
        });
    }

    function jfStartQc() {
        var addr = jfp.addr, info = jfp.info, run = ++jfp.qcRun;
        jfSetMsg('Asking Jellyfin for a code...', false);
        jfRender();
        jfQcInitiate(addr).then(function (r) {
            if (run !== jfp.qcRun) { return; }
            jfp.view = 'qc';
            jfp.code = String((r && r.Code) || '');
            jfp.secret = (r && r.Secret) || '';
            jfp.items = [
                { type: 'row', label: 'Sign in with a password instead', act: jfShowPassword },
                { type: 'row', label: 'Change server', act: function () { jfp.qcRun++; jfShowConnect(false); jfp.row = 0; jfRender(); } },
                { type: 'row', label: 'Cancel', act: function () { jfShowConnect(false); } }
            ];
            jfp.row = 2;
            jfSetMsg('Waiting for approval. The code works for a few minutes.', false);
            jfRender();
            var until = Date.now() + 10 * 60000;
            (function poll() {
                jfp.qcTimer = setTimeout(function () {
                    if (run !== jfp.qcRun) { return; }
                    if (Date.now() > until) { jfQcFailed('The code expired. Start Quick Connect again.'); return; }
                    jfQcCheck(addr, jfp.secret).then(function (st) {
                        if (run !== jfp.qcRun) { return; }
                        if (!st || !st.Authenticated) { poll(); return; }
                        jfSetMsg('Approved, signing in...', false);
                        jfRender();
                        jfQcFinish(addr, info, jfp.secret).then(function () {
                            if (run === jfp.qcRun) { jfSignedInNow(); }
                        }, function (e) { if (run === jfp.qcRun) { jfQcFailed('Signing in failed: ' + e.message); } });
                    }, function (e) {
                        if (run !== jfp.qcRun) { return; }
                        if (e.status === 404 || e.status === 401) { jfQcFailed('The code expired. Start Quick Connect again.'); } else { poll(); }
                    });
                }, 2000);
            }());
        }, function (e) {
            if (run !== jfp.qcRun) { return; }
            jfSetMsg('Quick Connect didn\'t start: ' + e.message, true);
            jfRender();
        });
    }

    function jfQcFailed(msg) {
        jfShowConnect(false);
        jfSetMsg(msg, true);
        jfRender();
    }

    function jfStopQc() {
        jfp.qcRun++;
        clearTimeout(jfp.qcTimer);
        jfp.code = '';
    }

    function jfShowPassword() {
        jfStopQc();
        jfp.view = 'password';
        jfp.pass = '';
        jfp.items = [
            { type: 'input', key: 'user', label: 'Username', value: jfp.user, done: function (v) { jfp.user = v; } },
            { type: 'input', key: 'pass', label: 'Password', value: '', secret: true, done: function (v) { jfp.pass = v; } },
            { type: 'row', label: 'Sign in', act: jfPasswordSignIn },
            { type: 'row', label: 'Back', act: function () { jfShowConnect(false); } }
        ];
        jfp.row = 0;
        jfSetMsg('Sign in to ' + (jfp.info && jfp.info.ServerName ? '"' + jfp.info.ServerName + '"' : jfShortHost(jfp.addr)) + '.', false);
        jfRender();
    }

    function jfPasswordSignIn() {
        if (!jfp.user) { jfSetMsg('Enter your username first.', true); jfp.row = 0; jfRender(); return; }
        jfSetMsg('Signing in...', false);
        jfRender();
        jfAuthByName(jfp.addr, jfp.info, jfp.user, jfp.pass).then(jfSignedInNow, function (e) {
            jfSetMsg(e.status === 401 ? 'Wrong username or password.' : 'Signing in failed: ' + e.message, true);
            jfp.row = 1;
            jfRender();
        });
    }

    function jfSignedInNow() {
        jfp.pass = '';
        jfShowAccount();
        jfSetMsg('Signed in as ' + jf.userName + '.', false);
        jfRender();
        renderSettings();
        jfOnSessionChange();
    }

    function jfShowAccount() {
        jfStopQc();
        jfp.view = 'account';
        var c = jfDetectCaps();
        jfp.items = [
            { type: 'info', label: 'Server', value: jfShortHost(jf.url) + (jf.version ? ' · Jellyfin ' + jf.version : '') + ' · signed in as ' + jf.userName },
            { type: 'info', label: 'Library page', value: (screenOn(P_LIB) ? 'Shown' : 'Hidden') + ' · Settings > Screens to change' },
            { type: 'option', key: 'jfConvert', label: 'Server conversion', options: JF_CONVERT },
            { type: 'option', key: 'jfMaxRes', label: 'Highest resolution',
              options: [['auto', 'Auto (this TV: ' + (c.uhd ? '4K' : '1080p') + ')'], ['2160', '4K (2160p)'], ['1080', '1080p'], ['720', '720p']] },
            { type: 'info', label: 'Audio and subtitle languages', value: jfLanguages() },
            { type: 'caps' },
            { type: 'row', label: 'Change server', act: function () { jfp.addr = jf.url; jfp.info = null; jfShowConnect(true); } },
            { type: 'row', label: 'Sign out', act: jfSignOut },
            { type: 'row', label: 'Close', act: jfClose }
        ];
        jfp.row = 2;                           // Server conversion
        jfSetMsg('', false);
        jfRender();
        if (!jf.userCfg) {
            jfVerify().then(function () {
                if (jfp.view === 'account') { jfp.items[4].value = jfLanguages(); jfRender(); }
            }, function (e) {
                if (jfp.view !== 'account') { return; }
                if (!jfSignedIn()) { jfShowConnect(true); jfSetMsg('Jellyfin ended this session. Sign in again.', true); jfRender(); }
                else { jfSetMsg('Jellyfin isn\'t answering right now (' + e.message + ').', true); jfRender(); }
            });
        }
    }

    function jfLanguages() {
        var u = jf.userCfg;
        if (!u) { return 'Loading from your Jellyfin profile...'; }
        var a = u.AudioLanguagePreference || 'default', s = u.SubtitleMode === 'None' ? 'off'
            : (u.SubtitleLanguagePreference || 'default') + (u.SubtitleMode && u.SubtitleMode !== 'Default' ? ' (' + u.SubtitleMode.toLowerCase() + ')' : '');
        return 'From your Jellyfin profile: audio ' + a + ', subtitles ' + s;
    }

    function jfSignOut() {
        jfLogout().then(function () {
            toast('Signed out of Jellyfin', 3000);
            jfp.addr = jf.url || jfp.addr;
            jfShowConnect(true);
            renderSettings();
            jfOnSessionChange();
        });
    }

    // Hook for the Library page (Phase 2): the session appeared or went away.
    function jfOnSessionChange() {
        lib.loadedAt = 0;
        lib.all = []; lib.cw = []; lib.ra = []; lib.total = -1; lib.pages = {}; lib.detail = null;
        lib.gen++;
        libPagesUpdate();
    }

    // ---------------------------------------------------- rendering

    function jfSetMsg(msg, err) { jfp.msg = msg; jfp.err = !!err; }

    function jfCapsHtml() {
        var c = jfDetectCaps(), list = [['4K panel', c.uhd], ['H.264', c.h264], ['HEVC', c.hevc], ['VP9', c.vp9], ['AV1', c.av1],
            ['HDR10', c.hdr], ['AAC', c.aac], ['AC3', c.ac3], ['E-AC3', c.eac3], ['DTS', c.dts], ['TrueHD', c.truehd],
            ['FLAC', c.flac], ['MKV', c.mkv], ['MP4', c.mp4]], html = '<div class="jfcaps">', noA = [], noV = [];
        each(list, function (x) { html += '<span class="cap' + (x[1] ? '' : ' no') + '">' + x[0] + '</span>'; });
        each([['DTS', c.dts], ['TrueHD', c.truehd]], function (x) { if (!x[1]) { noA.push(x[0]); } });
        each([['AV1', c.av1], ['VP9', c.vp9], ['HEVC', c.hevc]], function (x) { if (!x[1]) { noV.push(x[0]); } });
        html += '</div><div class="jfnote">Anything this TV can\'t play is converted on the server' +
            (noA.length ? ': ' + noA.join(' and ') + ' audio only (light)' : '') +
            (noV.length ? (noA.length ? ', ' : ': ') + noV.join(', ') + ' video needs <b>Audio and video</b> conversion' : '') + '.' +
            (c.model || c.platform ? ' ' + esc([c.model ? 'Samsung ' + c.model : '', c.platform].join(', ').replace(/^, |, $/g, '')) + '.' : '') + '</div>';
        return html;
    }

    function jfRender() {
        var titles = { connect: 'Connect to Jellyfin', qc: 'Quick Connect', password: 'Sign in to Jellyfin', account: 'Jellyfin' };
        var html = '<h2>' + JF_LOGO + titles[jfp.view] + '</h2>';
        if (jfp.msg) { html += '<p class="jfmsg' + (jfp.err ? ' err' : '') + '">' + esc(jfp.msg) + '</p>'; }
        if (jfp.view === 'qc') {
            html += '<ol class="jfsteps"><li>Open Jellyfin on your phone or computer</li><li>Go to your profile, then <b>Quick Connect</b></li>' +
                '<li>Enter this code:</li></ol><div class="jfcode">';
            each(jfp.code.split(''), function (d, i) { html += (i === 3 && jfp.code.length === 6 ? '<span class="gap"></span>' : '') + '<span>' + esc(d) + '</span>'; });
            html += '</div>';
        }
        html += '<ul id="jfRows">';
        each(jfp.items, function (it, i) {
            var f = i === jfp.row ? ' focused' : '';
            if (it.type === 'caps') { html += '<li class="jfsec">This TV can play (detected)</li><li class="jfcapsrow">' + jfCapsHtml() + '</li>'; return; }
            if (it.type === 'input') {
                html += '<li class="jfin' + f + '"><span class="label">' + esc(it.label) + '</span><input id="jfIn' + i + '" type="' +
                    (it.secret ? 'password' : 'text') + '" autocomplete="off" spellcheck="false" placeholder="' + esc(it.hint || '') + '"></li>';
                return;
            }
            var val = it.type === 'option' ? jfOptLabel(it) : (it.value || '');
            html += '<li class="' + it.type + (it.off ? ' off' : '') + f + '"><span class="label">' + esc(it.label) + '</span>' +
                '<span class="value' + (it.type === 'option' ? ' opt' : '') + '">' + esc(val) + '</span></li>';
        });
        html += '</ul><p class="hint">' + (jfp.view === 'account' ? 'Up / Down to choose &middot; Left / Right to change &middot; Back to close'
            : 'Up / Down to choose &middot; OK to type or select &middot; Back to go back') + '</p>';
        $('jfPanel').innerHTML = html;
        each(jfp.items, function (it, i) {
            var input = $('jfIn' + i);
            if (input) { input.value = it.secret ? (jfp.pass ? jfp.pass : '') : (it.value || ''); }
        });
    }

    function jfOptLabel(it) {
        for (var i = 0; i < it.options.length; i++) { if (it.options[i][0] === cfg[it.key]) { return it.options[i][1]; } }
        return it.options[0][1];
    }

    function jfFocusable(i) { var it = jfp.items[i]; return it && it.type !== 'info' && it.type !== 'caps' && !it.off; }

    function jfMove(dir) {
        var i = jfp.row;
        do { i += dir; } while (i >= 0 && i < jfp.items.length && !jfFocusable(i));
        if (i >= 0 && i < jfp.items.length) { jfp.row = i; jfRender(); }
    }

    function jfChange(dir) {
        var it = jfp.items[jfp.row];
        if (!it || it.type !== 'option') { return; }
        var idx = 0, n = it.options.length;
        for (var i = 0; i < n; i++) { if (it.options[i][0] === cfg[it.key]) { idx = i; } }
        cfg[it.key] = it.options[(idx + dir + n) % n][0];
        save(it.key);
        if (it.key === 'jfLibrary') { libPagesUpdate(); }
        if (it.key === 'jfConvert' || it.key === 'jfMaxRes') { lib.loadedAt = 0; }
        jfRender();
    }

    function jfActivate() {
        var it = jfp.items[jfp.row];
        if (!it || it.off) { return; }
        if (it.type === 'option') { jfChange(1); return; }
        if (it.type === 'input') {
            var input = $('jfIn' + jfp.row);
            jfp.input = jfp.row;
            mode = 'jfinput';
            setTimeout(function () { input.focus(); }, 50);
            return;
        }
        if (it.act) { it.act(); }
    }

    // The TV keyboard closes with Done (saves) or Cancel; OK also saves.
    function jfInputDone(saveIt) {
        var i = jfp.input, it = jfp.items[i], input = $('jfIn' + i);
        jfBlurInput();
        mode = 'jf';
        if (!it) { return; }
        if (saveIt && input) {
            if (it.secret) { jfp.pass = input.value; } else { it.value = input.value; }
            if (it.done) { it.done(input.value); }
            if (jfp.view === 'password') { jfMove(1); return; }
        }
        jfRender();
    }

    function jfBlurInput() {
        if (jfp.input === null) { return; }
        var input = $('jfIn' + jfp.input);
        if (input) { input.blur(); }
        jfp.input = null;
    }

    function jfBack() {
        if (jfp.view === 'qc' || jfp.view === 'password') { jfShowConnect(false); return; }
        jfClose();
    }

    function onJfKey(k) {
        if (k === KEY.UP) { jfMove(-1); }
        else if (k === KEY.DOWN) { jfMove(1); }
        else if (k === KEY.LEFT) { jfChange(-1); }
        else if (k === KEY.RIGHT) { jfChange(1); }
        else if (k === KEY.ENTER) { jfActivate(); }
        else if (isBack(k)) { jfBack(); }
        else { return false; }
        return true;
    }

    function jfStatus() {
        if (!jfSignedIn()) { return jf.state === 'revoked' ? 'signed out by the server' : 'not connected'; }
        return jf.userName + ' on ' + jfShortHost(jf.url) + (jf.version ? ' (Jellyfin ' + jf.version + ')' : '') +
            (jf.state === 'unreachable' ? ', not answering' : '') + ' · conversion: ' + cfg.jfConvert;
    }

    // For checking from a browser console or the tests; the token itself stays inside.
    window.HavenJF = {
        caps: jfDetectCaps, profile: jfDeviceProfile, normalize: jfNormalize, defaultUrl: jfDefaultUrl,
        session: function () { return { url: jf.url, userId: jf.userId, userName: jf.userName, state: jf.state, signedIn: jfSignedIn() }; },
        views: jfViews, items: jfItems, resume: jfResume, latest: jfLatest, item: jfItem, similar: jfSimilar, image: jfImage,
        seasons: jfSeasons, episodes: jfEpisodes, nextUp: jfNextUp, episodeAfter: jfEpisodeAfter,
        playbackInfo: jfPlaybackInfo, resolve: jfResolve, report: jfReport,
        play: function (id, opts) { return jfPlaybackInfo(id, opts).then(function (info) { return jfResolve(id, info); }); },
        player: function () {
            return { open: mode === 'video', started: vp.started, paused: vp.paused, pos: vp.pos, dur: vp.dur, seek: vp.seek,
                     method: vp.ctx ? vp.ctx.method : null, url: null, audio: vp.audio, sub: vp.sub, burn: vp.burn,
                     subs: vp.subs ? vp.subs.length : 0, engine: vp.engine ? vp.engine.name : null, osd: vp.osd };
        },
        vtt: function (t) { return vpParseVtt(t); },
        detail: function (id) { return jfItem(id).then(function (it) { if (page === P_LIB) { libOpenDetail(it); } return !!lib.detail; }); }
    };

    // ------------------------------------------------------------------ seasonal effects
    //
    // Weather and holiday effects: snow, rain, storms, fog, stars, golden hour, autumn leaves,
    // Halloween, Valentine's, St. Patrick's, spring blossoms, fireworks, birthdays.
    //
    // Every particle is a small element drawn once and moved only by CSS keyframes (transform and
    // opacity). The TV's compositor animates those by itself, so the effect keeps running evenly while
    // the page's JavaScript is busy, and each particle costs only a few pixels. No canvas, no blur
    // filters, no JavaScript animation loop. Keyframes are generated for the effect in use only.
    // Everything sits over the wallpaper and behind the cards, and is switched off on the Cameras page,
    // in the camera player and while Haven is in the background.
    //
    // What runs, highest first: fireworks (New Year, Fourth of July evening) > a birthday in a Home
    // Assistant calendar > real weather (snow, sleet, rain, storm, fog) > holidays > seasons >
    // clear-night stars. Wind from the weather entity blows falling things sideways, and a warm tint
    // fades in around sunset.

    var FX_LABEL = {
        snow: 'Snow', christmas: 'Christmas snow', sleet: 'Sleet', rain: 'Rain', pouring: 'Heavy rain',
        storm: 'Thunderstorm', fog: 'Fog', stars: 'Clear night', golden: 'Golden hour', windy: 'Windy (leaves)',
        autumn: 'Autumn leaves', thanksgiving: 'Thanksgiving', halloween: 'Halloween', valentine: 'Valentine\'s Day',
        stpatrick: 'St. Patrick\'s Day', spring: 'Spring blossoms', newyear: 'New Year\'s fireworks',
        july4: 'Fourth of July', birthday: 'Birthday'
    };
    var FX_PREVIEWS = ['snow', 'sleet', 'rain', 'pouring', 'storm', 'fog', 'stars', 'golden', 'windy', 'autumn',
        'thanksgiving', 'halloween', 'valentine', 'stpatrick', 'spring', 'newyear', 'july4', 'birthday'];
    var FX_WEATHER = { snowy: 'snow', 'snowy-rainy': 'sleet', hail: 'sleet', rainy: 'rain', pouring: 'pouring',
        'lightning-rainy': 'storm', lightning: 'storm', fog: 'fog' };
    var FX_STOPS = 24;

    each(SETTINGS_DEF, function (def) { if (def.key === 'season') { def.options = fxOptions(); } });
    each(SETTINGS_DEF, function (def) { if (def.key === 'theme') { def.options = themeOptions(); } });
    if (cfg.season === 'on') { cfg.season = 'p:snow'; save('season'); }   // the first test build's "Snow"

    var fx = { sig: '', on: false, name: null, why: '', count: 0, plan: null, fps: null, kf: 0, bdayToast: '' };

    // The Settings options: three modes, a test mode with a frame-rate counter, Off, then a preview of
    // every effect (previews also show the counter).
    function fxOptions() {
        var o = [['auto', 'Holidays, seasons and weather'], ['holidays', 'Holidays and seasons'], ['weather', 'Weather only'],
            ['fps', 'All + frame rate'], ['off', 'Off']];
        each(FX_PREVIEWS, function (n) { o.push(['p:' + n, 'Preview: ' + FX_LABEL[n]]); });
        return o;
    }

    // A weather entity: the one on Home if there is one, otherwise the first one in HA.
    function weatherEid() {
        var list = selected(), i;
        for (i = 0; i < list.length; i++) { if (domainOf(list[i]) === 'weather' && !widgetGone(list[i])) { return list[i]; } }
        for (i = 0; i < ha.all.length; i++) { if (domainOf(ha.all[i].entity_id) === 'weather') { return ha.all[i].entity_id; } }
        return null;
    }

    function calendarEids() {
        var out = [];
        each(ha.all, function (s) { if (domainOf(s.entity_id) === 'calendar' && out.length < 12) { out.push(s.entity_id); } });
        return out;
    }

    // 4th Thursday of November
    function thanksgivingDay(year) { return 1 + (4 - new Date(year, 10, 1).getDay() + 7) % 7 + 21; }

    function calendarFx(d) {
        var m = d.getMonth() + 1, day = d.getDate(), h = d.getHours(), min = d.getMinutes(), md = m * 100 + day;
        if ((md === 1231 && h === 23 && min >= 50) || (md === 101 && h === 0 && min < 30)) { return 'newyear'; }
        if (md === 704) { return h >= 20 ? 'july4' : null; }
        if (md === 214) { return 'valentine'; }
        if (md === 317) { return 'stpatrick'; }
        if (md >= 1024 && md <= 1031) { return 'halloween'; }
        if (m === 11 && day === thanksgivingDay(d.getFullYear())) { return 'thanksgiving'; }
        if (md >= 1201 || md <= 106) { return 'christmas'; }
        if (md >= 922 && md <= 1130) { return 'autumn'; }
        if (md >= 320 && md <= 515) { return 'spring'; }
        return null;
    }

    // An all-day (or current) calendar event with "birthday" in its title.
    function birthdayEvent() {
        var cals = calendarEids();
        for (var i = 0; i < cals.length; i++) {
            var st = ha.states[cals[i]], msg = st && st.attributes && st.attributes.message;
            if (st && st.state === 'on' && /birthday|bday/i.test(msg || '')) { return String(msg); }
        }
        return null;
    }

    // Wind from the weather entity: level 0 calm, 1 breezy, 2 windy; dir +1 blows to the right.
    function windNow() {
        var w = weatherEid(), st = w && ha.states[w], a = (st && st.attributes) || {};
        var unit = String(a.wind_speed_unit || 'km/h'), v = parseFloat(a.wind_speed);
        var kmh = isNaN(v) ? 0 : unit === 'mph' ? v * 1.609 : unit === 'm/s' ? v * 3.6 : unit === 'kn' ? v * 1.852 : v;
        var level = kmh >= 35 ? 2 : kmh >= 15 ? 1 : 0;
        if (st && /^windy/.test(st.state)) { level = Math.max(level, 2); }
        var bearing = parseFloat(a.wind_bearing);          // where the wind comes FROM, degrees from north
        var dir = isNaN(bearing) ? 1 : (-Math.sin(bearing * Math.PI / 180) < 0 ? -1 : 1);
        return { level: level, dir: dir };
    }

    // Sunset glow: the sun just above or below the horizon in the evening, and not overcast.
    function goldenHour(weatherState) {
        var sun = ha.states['sun.sun'], a = sun && sun.attributes;
        if (!a || typeof a.elevation !== 'number' || a.rising) { return false; }
        return a.elevation > -2 && a.elevation < 8 && !FX_WEATHER[weatherState] && weatherState !== 'cloudy';
    }

    function fxPlanNow() {
        var mode = cfg.season === 'on' ? 'p:snow' : cfg.season, calm = { level: 0, dir: 1 };
        var plan = { name: null, why: '', wind: calm, tint: false, meter: mode === 'fps' };   // the counter: only with All + frame rate
        if (mode === 'off') { return plan; }
        if (mode.indexOf('p:') === 0) {
            var p = mode.slice(2);
            plan.why = 'preview';
            if (p === 'golden') { plan.tint = true; return plan; }
            plan.name = p === 'windy' ? 'autumn' : p;
            if (p === 'windy') { plan.wind = { level: 2, dir: 1 }; }
            return plan;
        }
        var useCal = mode !== 'weather', useWx = mode !== 'holidays';
        var w = weatherEid(), wstate = w && ha.states[w] ? ha.states[w].state : '';
        var cal = useCal ? calendarFx(new Date()) : null;
        var wx = useWx ? FX_WEATHER[wstate] || null : null;
        if (cal === 'newyear' || cal === 'july4') { plan.name = cal; plan.why = 'calendar'; }
        else if (useCal && birthdayEvent()) { plan.name = 'birthday'; plan.why = 'calendar'; }
        else if (wx) { plan.name = wx; plan.why = 'weather'; }
        else if (cal) { plan.name = cal; plan.why = 'calendar'; }
        else if (useWx && wstate === 'clear-night') { plan.name = 'stars'; plan.why = 'weather'; }
        plan.wind = useWx ? windNow() : calm;
        plan.tint = useWx && goldenHour(wstate);
        return plan;
    }

    // ---------------------------------------------------- keyframes

    function rnd(a, b) { return a + Math.random() * (b - a); }
    function n1(v) { return (Math.round(v * 10) / 10).toString(); }

    function kfName() { fx.kf++; return 'fx' + fx.kf; }

    // falling: sine sway, wind drift, optional spin and a confetti-style flip
    function kfFall(css, amp, waves, drift, rot, flip) {
        var name = kfName(), s = '@keyframes ' + name + '{';
        for (var k = 0; k <= FX_STOPS; k++) {
            var t = k / FX_STOPS, x = drift * t + amp * Math.sin(2 * Math.PI * waves * t);
            s += (t * 100).toFixed(2) + '%{transform:translate3d(' + n1(x) + 'px,' + Math.round(-70 + 1200 * t) + 'px,0)' +
                (rot ? ' rotate(' + Math.round(rot * t) + 'deg)' : '') +
                (flip ? ' scale(' + Math.cos(2 * Math.PI * flip * t).toFixed(2) + ',1)' : '') + '}';
        }
        css.push(s + '}');
        return name;
    }

    // rising (embers, hearts): fades in at the bottom and out near the top
    function kfRise(css, amp, waves, op) {
        var name = kfName(), s = '@keyframes ' + name + '{';
        for (var k = 0; k <= FX_STOPS; k++) {
            var t = k / FX_STOPS, o = t < 0.12 ? op * t / 0.12 : t > 0.7 ? op * (1 - t) / 0.3 : op;
            s += (t * 100).toFixed(2) + '%{transform:translate3d(' + n1(amp * Math.sin(2 * Math.PI * waves * t)) + 'px,' +
                Math.round(1150 - 1220 * t) + 'px,0);opacity:' + o.toFixed(2) + '}';
        }
        css.push(s + '}');
        return name;
    }

    // rain: a straight slanted line
    function kfRain(css, angle) {
        var name = kfName(), dx = Math.round(Math.tan(angle * Math.PI / 180) * 1260);
        css.push('@keyframes ' + name + '{0%{transform:translate3d(0,-110px,0) rotate(' + (-angle) + 'deg)}' +
            '100%{transform:translate3d(' + dx + 'px,1150px,0) rotate(' + (-angle) + 'deg)}}');
        return name;
    }

    // bats: cross the screen in the first part of the cycle, then wait off screen
    function kfGlide(css, dir, bob) {
        var name = kfName(), s = '@keyframes ' + name + '{', STEPS = 16, from = dir > 0 ? -160 : 2080, to = dir > 0 ? 2080 : -160;
        for (var k = 0; k <= STEPS; k++) {
            var t = k / STEPS;
            s += (t * 45).toFixed(2) + '%{transform:translate3d(' + Math.round(from + (to - from) * t) + 'px,' +
                n1(bob * Math.sin(2 * Math.PI * 2 * t)) + 'px,0)' + (dir < 0 ? ' scale(-1,1)' : '') + '}';
        }
        css.push(s + '100%{transform:translate3d(' + to + 'px,0,0)}}');
        return name;
    }

    // fireworks: one keyframe per spark direction, shared by every burst
    function kfSparks(css, count) {
        var names = [];
        for (var i = 0; i < count; i++) {
            var name = kfName(), a = 2 * Math.PI * i / count, r = 170, cx = Math.cos(a), cy = Math.sin(a);
            css.push('@keyframes ' + name + '{0%{transform:translate3d(0,0,0) scale(.5);opacity:0}' +
                '3%{transform:translate3d(' + n1(cx * 14) + 'px,' + n1(cy * 14) + 'px,0) scale(1);opacity:1}' +
                '28%{transform:translate3d(' + n1(cx * r) + 'px,' + n1(cy * r + 34) + 'px,0) scale(.9);opacity:.9}' +
                '40%{transform:translate3d(' + n1(cx * r * 1.12) + 'px,' + n1(cy * r * 1.12 + 110) + 'px,0) scale(.6);opacity:0}' +
                '100%{transform:translate3d(' + n1(cx * r * 1.12) + 'px,' + n1(cy * r * 1.12 + 110) + 'px,0);opacity:0}}');
            names.push(name);
        }
        return names;
    }

    // ---------------------------------------------------- building an effect

    function particle(cls, style, anim) {
        return '<i class="fxp ' + cls + '" style="' + style + ';animation:' + anim + '"></i>';
    }

    // n particles that fall with sway (and optional spin); returns html
    function fallers(css, n, cls, size, dur, opacity, sway, drift, spin, colors, flip, aspect) {
        var paths = [], html = '';
        for (var v = 0; v < 3; v++) {
            var amp = sway[0] + (sway[1] - sway[0]) * v / 2, rot = spin ? (v === 1 ? -1 : 1) * spin : 0;
            paths.push(kfFall(css, amp, [2, 3, 2][v], drift, rot, flip));
        }
        for (var i = 0; i < n; i++) {
            var w = Math.round(rnd(size[0], size[1])), d = rnd(dur[1], dur[0]);
            var bg = colors ? ';background-color:' + colors[i % colors.length] : '';
            html += particle(cls, 'left:' + rnd(-4, 100).toFixed(2) + '%;width:' + w + 'px;height:' + Math.round(w * (aspect || 1)) +
                'px;opacity:' + opacity + bg, paths[i % 3] + ' ' + n1(d) + 's linear -' + n1(rnd(0, d)) + 's infinite');
        }
        return html;
    }

    function risers(css, n, cls, size, dur, opacity, sway) {
        var paths = [], html = '';
        for (var v = 0; v < 3; v++) { paths.push(kfRise(css, sway * (0.6 + 0.4 * v), [1, 2, 1][v], opacity)); }
        for (var i = 0; i < n; i++) {
            var w = Math.round(rnd(size[0], size[1])), d = rnd(dur[1], dur[0]);
            html += particle(cls + (cls === 'heart' ? ' h' + (i % 3) : ''), 'left:' + rnd(0, 98).toFixed(2) + '%;width:' + w + 'px;height:' + w + 'px',
                paths[i % 3] + ' ' + n1(d) + 's linear -' + n1(rnd(0, d)) + 's infinite');
        }
        return html;
    }

    function rainHtml(css, n, dur, opacity, wind) {
        var angle = [4, 10, 20][wind.level] * wind.dir, path = kfRain(css, angle), html = '';
        for (var i = 0; i < n; i++) {
            var d = rnd(dur[1], dur[0]), len = Math.round(rnd(38, 72));
            html += particle('drop', 'left:' + rnd(-12, 104).toFixed(2) + '%;height:' + len + 'px;opacity:' + n1(opacity * rnd(0.6, 1)),
                path + ' ' + d.toFixed(2) + 's linear -' + (d * rnd(0, 1)).toFixed(2) + 's infinite');
        }
        return html;
    }

    function snowHtml(css, scale, drift) {
        var html = '';
        each([[30, 5, 8, 24, 17, 0.55], [24, 9, 13, 16, 12, 0.75], [12, 15, 21, 11, 8, 0.9]], function (L, i) {
            html += fallers(css, Math.round(L[0] * scale), 'flake', [L[1], L[2]], [L[3], L[4]], L[5], [10 + 8 * i, 24 + 12 * i], drift, 0);
        });
        return html;
    }

    function fireworksHtml(css, colors) {
        var sparks = kfSparks(css, 24), html = '';
        for (var b = 0; b < 4; b++) {
            var cycle = rnd(3.4, 5.8), delay = rnd(0, cycle);
            html += '<div class="burst" style="left:' + (8 + b * 22 + rnd(0, 14)).toFixed(1) + '%;top:' + rnd(14, 50).toFixed(1) + '%;--c:' + colors[b % colors.length] + '">';
            for (var s = 0; s < sparks.length; s++) {
                html += particle('spark', 'left:0;top:0', sparks[s] + ' ' + n1(cycle) + 's ease-out -' + n1(delay) + 's infinite');
            }
            html += '</div>';
        }
        return html;
    }

    var LEAVES = ['#d9622b', '#e8a33d', '#b8452a', '#f0c75e', '#8f3b1b', '#c97b2a'];
    var CONFETTI = ['#ff5c8a', '#ffd36b', '#5cc8ff', '#7be07b', '#c69bff', '#ff9f43'];

    // Builds the particles for one effect; returns [html, count].
    function fxBuild(name, wind) {
        var css = [], html = '', drift = [0, 150, 380][wind.level] * wind.dir;
        fx.kf = 0;
        if (name === 'snow' || name === 'christmas') { html = snowHtml(css, 1, drift); }
        else if (name === 'sleet') { html = snowHtml(css, 0.5, drift) + rainHtml(css, 40, [1.1, 0.8], 0.35, wind); }
        else if (name === 'rain') { html = rainHtml(css, 70, [1.1, 0.7], 0.45, wind); }
        else if (name === 'pouring') { html = rainHtml(css, 115, [0.8, 0.5], 0.55, wind); }
        else if (name === 'storm') {
            html = rainHtml(css, 100, [0.8, 0.5], 0.55, wind) +
                '<i class="flash" style="animation:fxflash ' + n1(rnd(11, 16)) + 's linear -' + n1(rnd(2, 6)) + 's infinite"></i>';
        } else if (name === 'fog') {
            each([[420, 70], [700, 55]], function (b, i) {          // two wide bands: fog is the heaviest effect
                html += '<i class="fogband" style="top:' + b[0] + 'px;animation:fxfog ' + b[1] + 's ease-in-out -' + (i * 13) +
                    's infinite alternate"></i>';
            });
        } else if (name === 'stars') {
            for (var i = 0; i < 45; i++) {
                var sz = Math.round(rnd(3, 5)), d = rnd(2.2, 5.5);
                html += particle('star', 'left:' + rnd(1, 99).toFixed(2) + '%;top:' + rnd(1, 40).toFixed(2) + '%;width:' + sz + 'px;height:' + sz + 'px',
                    'fxtwinkle ' + n1(d) + 's ease-in-out -' + n1(rnd(0, d)) + 's infinite alternate');
            }
            html += particle('shoot', 'left:72%;top:8%', 'fxshoot 23s linear -4s infinite') +
                particle('shoot', 'left:38%;top:4%', 'fxshoot 37s linear -21s infinite');
        } else if (name === 'autumn' || name === 'thanksgiving') {
            html = fallers(css, name === 'thanksgiving' ? 38 : 24, 'leaf', [18, 34], [15, 9], 0.92, [30, 70], drift, 540, LEAVES);
        } else if (name === 'halloween') {
            for (var b = 0; b < 6; b++) {
                var dir = b % 2 ? -1 : 1, cyc = rnd(14, 26), size = Math.round(rnd(56, 96));
                html += '<i class="fxp bat" style="top:' + rnd(6, 46).toFixed(1) + '%;width:' + size + 'px;height:' + Math.round(size * 0.75) +
                    'px;animation:' + kfGlide(css, dir, rnd(16, 40)) + ' ' + n1(cyc) + 's linear -' + n1(rnd(0, cyc)) + 's infinite"><b></b></i>';
            }
            html += risers(css, 30, 'ember', [9, 16], [16, 10], 0.95, 26);
        } else if (name === 'valentine') { html = risers(css, 22, 'heart', [18, 34], [17, 11], 0.85, 40); }
        else if (name === 'stpatrick') { html = fallers(css, 22, 'clover', [20, 34], [16, 10], 0.9, [20, 50], drift, 300); }
        else if (name === 'spring') { html = fallers(css, 30, 'petal', [12, 22], [17, 11], 0.9, [40, 90], drift, 420); }
        else if (name === 'newyear') { html = fireworksHtml(css, ['#ffd36b', '#ffffff', '#ff7ab6', '#7fe3ff', '#c69bff']); }
        else if (name === 'july4') { html = fireworksHtml(css, ['#ff4b4b', '#ffffff', '#4b7bff', '#ff4b4b', '#ffffff']); }
        else if (name === 'birthday') { html = fallers(css, 50, 'confetti', [8, 12], [11, 7], 0.95, [20, 50], drift, 720, CONFETTI, 3, 1.6); }
        $('fxStyle').textContent = css.join('\n');
        $('fx').className = name === 'newyear' || name === 'july4' ? 'top' : '';   // fireworks show above the cards
        $('fx').innerHTML = html;
        return $('fx').querySelectorAll('.fxp, .flash, .fogband').length;
    }

    // Called whenever something that affects the effects changes; cheap when nothing does.
    function updateFx() {
        var plan = fxPlanNow(), visible = !document.hidden && mode !== 'camera' && mode !== 'video' && mode !== 'media' && page !== P_CAM;
        fx.plan = plan;
        var sig = plan.name ? plan.name + '|' + plan.wind.level + '|' + plan.wind.dir : '';
        if (sig !== fx.sig) {
            fx.sig = sig;
            fx.name = plan.name;
            fx.why = plan.why;
            fx.count = plan.name ? fxBuild(plan.name, plan.wind) : 0;
            if (!plan.name) { $('fx').innerHTML = ''; $('fxStyle').textContent = ''; }
            if (plan.name === 'birthday') { birthdayToast(); }
        }
        var show = !!plan.name && visible;
        if (show !== fx.on) {
            fx.on = show;
            $('fx').style.display = show ? 'block' : 'none';   // display:none stops the animations and frees the layers
        }
        $('fxTint').className = plan.tint && visible ? 'on' : '';
        var meter = plan.meter && visible;
        if (meter && !fx.fps) { startFps(); }
        else if (!meter && fx.fps) { stopFps(); }
        checkCountdown(false);
    }

    function birthdayToast() {
        var msg = fx.plan && fx.plan.why === 'preview' ? 'Happy birthday!' : birthdayEvent(), today = new Date().toDateString();
        if (!msg || fx.bdayToast === today + msg) { return; }
        fx.bdayToast = today + msg;
        toast(msg.length > 60 ? msg.slice(0, 58) + '...' : msg, 6000);
    }

    // ---------------------------------------------------- New Year countdown (last minute of the year)

    var countdown = { timer: null, end: 0 };

    function checkCountdown(demo) {
        var d = new Date();
        var live = cfg.season !== 'off' && cfg.season !== 'weather' &&
            d.getMonth() === 11 && d.getDate() === 31 && d.getHours() === 23 && d.getMinutes() === 59;
        if (countdown.timer || !(live || demo)) { return; }
        countdown.end = demo ? Date.now() + 10000 : new Date(d.getFullYear() + 1, 0, 1).getTime();
        tickCountdown();
        countdown.timer = setInterval(tickCountdown, 250);
    }

    function tickCountdown() {
        var el = $('countdown'), left = Math.ceil((countdown.end - Date.now()) / 1000);
        var hidden = document.hidden || mode === 'camera' || mode === 'video';
        if (left > 0) {
            el.textContent = String(left);
            el.className = hidden ? '' : 'on' + (left <= 10 ? ' big' : '');
        } else if (left > -8) {
            el.textContent = 'Happy New Year!';
            el.className = hidden ? '' : 'on cheer';
        } else {
            el.className = '';
            clearInterval(countdown.timer);
            countdown.timer = null;
        }
    }

    // ---------------------------------------------------- frame-rate counter (testing on the TV)

    function startFps() {
        var el = $('fps'), f = { n: 0, t0: 0, hist: [] };
        fx.fps = f;
        el.textContent = 'Measuring...';
        el.style.display = 'block';
        function frame(t) {
            if (fx.fps !== f) { return; }
            if (!f.t0) { f.t0 = t; }
            f.n++;
            if (t - f.t0 >= 1000) {
                var v = Math.round(f.n * 1000 / (t - f.t0));
                f.hist.push(v);
                if (f.hist.length > 10) { f.hist.shift(); }
                el.textContent = (fx.on ? FX_LABEL[fx.name] : fx.plan && fx.plan.tint ? 'Golden hour' : 'No effect now') +
                    ' · ' + v + ' fps · lowest ' + Math.min.apply(null, f.hist) + ' (10 s)';
                f.n = 0;
                f.t0 = t;
            }
            window.requestAnimationFrame(frame);
        }
        window.requestAnimationFrame(frame);
    }

    function stopFps() {
        fx.fps = null;
        $('fps').style.display = 'none';
    }

    function fxStatus() {
        var p = fx.plan;
        if (cfg.season === 'off') { return 'off'; }
        if (fx.on) { return FX_LABEL[fx.name] + ' (' + fx.why + ') · ' + fx.count + ' particles' + (p && p.tint ? ' · golden hour' : ''); }
        if (p && p.name) { return FX_LABEL[p.name] + ', paused here'; }
        return p && p.tint ? 'golden hour' : 'nothing right now';
    }

    // ------------------------------------------------------------------ wallpapers

    var builtinWalls = [];
    each(window.HAVEN_WALLS || [], function (w) { builtinWalls.push({ src: w.src, caption: w.caption, builtin: true }); });
    var haWalls = [];
    var brokenUntil = {};          // src -> time; images that failed to load are skipped for a while
    var wallPos = Math.floor(Math.random() * 1000);
    var wallFront = 0, wallTimer = null, haListAt = 0;

    // Built-in and Home Assistant pictures. With online photos they are the fallback, both kinds.
    function playlist() {
        var list = [], now = Date.now(), usable = [];
        if (cfg.source !== 'ha') { list = list.concat(builtinWalls); }
        if (cfg.source !== 'builtin') { list = list.concat(haWalls); }
        each(list, function (w) { if (!(brokenUntil[w.src] > now)) { usable.push(w); } });
        return usable.length ? usable : builtinWalls;
    }

    function prettify(file) {
        return file.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').replace(/^\s+|\s+$/g, '');
    }

    function refreshHaWalls() {
        var b = H.base();
        if (cfg.source === 'builtin' || !b) { return; }
        haListAt = Date.now();
        H.fetchText(b + 'wallpapers/list.json?t=' + haListAt, 4000, function (text) {
            var data, list = [];
            try { data = JSON.parse(text); } catch (e) { return; }
            each(data || [], function (item) {
                var file = typeof item === 'string' ? item : item.file;
                if (!file) { return; }
                list.push({
                    src: b + 'wallpapers/' + encodeURIComponent(file),
                    caption: (item && item.caption) || prettify(file)
                });
            });
            var wasEmpty = !haWalls.length;
            haWalls = list;
            if (wasEmpty && list.length && cfg.source === 'ha') { nextWall(); }
            if (wasEmpty && list.length && onlineOn() && !online.shown) { nextLocalWall(); }
        }, function () { /* keep the last list; broken images fall back to built-in */ });
    }

    var wallOnline = [false, false];   // per layer: does it hold an online photo?
    var wallShown = null;              // the picture on screen, for its caption
    var wallSeq = 0;

    // The picture is downloaded first and only crossfades in once it has fully arrived. An online
    // photo that fades out is then dropped from its layer, so only the one on screen is kept.
    function showWall(w, attemptsLeft) {
        var layers = [$('wallA'), $('wallB')];
        var img = new Image(), seq = ++wallSeq;
        img.onload = function () {
            if (seq !== wallSeq) { return; }            // a newer picture was asked for meanwhile
            var n = 1 - wallFront, next = layers[n], prev = layers[wallFront], p = wallFront;
            next.style.backgroundImage = 'url("' + w.src + '")';
            next.className = 'wall';
            void next.offsetWidth; // restart the drift animation
            next.className = 'wall on' + (cfg.motion ? ' drift' : '');
            prev.className = 'wall' + (cfg.motion ? ' drift' : '');
            wallOnline[n] = !!w.online;
            wallFront = n;
            if (wallOnline[p]) {
                setTimeout(function () {
                    if (wallFront !== p) { prev.style.backgroundImage = 'none'; wallOnline[p] = false; }
                }, 2000);                               // after the 1.6 s crossfade
            }
            wallShown = w;
            $('caption').textContent = $('saverCap').textContent = cfg.captions ? w.caption : '';   // names, and the credits of online photos
            if (w.online) { online.shown++; online.lastShown = w.credit; }
            img.onload = img.onerror = null;
        };
        img.onerror = function () {
            if (seq !== wallSeq) { return; }
            img.onload = img.onerror = null;
            if (w.online) { onlineNext(attemptsLeft > 0 ? attemptsLeft - 1 : -1); return; }
            brokenUntil[w.src] = Date.now() + 10 * 60000;
            if (attemptsLeft > 0) { nextLocalWall(attemptsLeft - 1); }
        };
        img.src = w.src;
    }

    // ------------------------------------------------------------------ screen saver
    //
    // After the chosen idle time on a screen (no overlay, film or camera open) everything fades
    // out but the wallpapers, the effects, the wallpaper caption and the clock. Any key brings the
    // screen back and does nothing else, so OK can't launch an app by accident. Only while the
    // wallpapers change: a still picture with a clock is not much of a saver.

    var saver = { on: false, timer: null };

    function saverArm() {
        clearTimeout(saver.timer);
        saver.timer = null;
        if (!cfg.saver || !cfg.interval || document.hidden) { return; }
        saver.timer = setTimeout(saverTry, cfg.saver * 60000);
    }

    function saverTry() {
        saver.timer = null;
        if (mode === 'dock' && !trk.open && !document.hidden && cfg.saver && cfg.interval) { saverShow(true); }
        else { saverArm(); }                    // busy (Settings, a film, a camera): wait another round
    }

    // On demand (Blue on the remote): straight away, also with the setting Off or still wallpapers.
    function saverNow() {
        clearTimeout(saver.timer);
        saver.timer = null;
        saverShow(true);
    }

    function saverShow(on) {
        saver.on = on;
        var root = document.documentElement;
        if (on) { root.classList.add('saver'); } else { root.classList.remove('saver'); }
        musMini();
    }

    // ------------------------------------------------------------------ online photos
    //
    // Pexels when a key is set (Settings > Online photos), Wikimedia Commons featured pictures
    // without one. The TV asks for a list of photos (links and credits only, kept in memory), then
    // downloads one photo per wallpaper change at screen size. Nothing is stored: the list lives in
    // memory and the photo that fades out is dropped. With "seasons and effects" the photos follow
    // whatever Seasonal effects would show now (or a preview of one), else the time of year.

    var ONLINE_TOPICS = {
        snow: ['snowy landscape', 'snow forest', 'snowy mountains'],
        christmas: ['snowy village', 'christmas lights snow', 'winter cabin snow'],
        sleet: ['winter rain', 'icy landscape'],
        rain: ['rainy landscape', 'rain forest mist'],
        pouring: ['heavy rain', 'rain storm'],
        storm: ['thunderstorm', 'lightning storm', 'storm clouds'],
        fog: ['foggy forest', 'misty mountains', 'fog lake'],
        stars: ['starry night sky', 'milky way', 'night sky mountains'],
        golden: ['sunset landscape', 'golden hour landscape'],
        autumn: ['autumn forest', 'autumn leaves', 'fall landscape'],
        thanksgiving: ['autumn harvest', 'autumn countryside'],
        halloween: ['misty autumn forest', 'pumpkins', 'foggy woods night'],
        valentine: ['red roses', 'pink flowers'],
        stpatrick: ['green hills', 'ireland landscape'],
        spring: ['cherry blossom', 'spring flowers meadow', 'blooming trees'],
        newyear: ['fireworks', 'city lights night'],
        july4: ['fireworks'],
        birthday: ['colorful balloons', 'confetti'],
        winter: ['winter landscape', 'frozen lake', 'snowy mountains'],
        summer: ['summer landscape', 'beach', 'mountain lake summer'],
        night: ['night sky landscape', 'city at night', 'moonlight'],
        nature: ['landscape', 'mountains', 'forest', 'lake', 'coast', 'waterfall', 'valley', 'desert']
    };
    // Photos that are mostly about a person: skipped, this is scenery
    var ONLINE_PEOPLE = /\b(man|men|woman|women|person|people|girl|boy|child|children|kid|kids|couple|selfie|portrait|face|model|bride|groom|family)\b/i;
    var online = { queue: [], topic: '', query: '', provider: '', loading: false, pausedUntil: 0, emptyPause: false, keyUsed: '',
        lastError: '', pages: {}, seen: {}, seenCount: 0, shown: 0, lastShown: '', requests: 0 };

    function onlineOn() { return cfg.source.indexOf('online') === 0; }

    // The Pexels key: typed on the TV, or kept in Home Assistant as a Text helper (Settings >
    // Helpers, entity input_text.haven_pexels_key) so nobody has to type it with the remote. The
    // one from Home Assistant is read over the widgets' connection and only held in memory.
    var HA_PEXELS = 'input_text.haven_pexels_key';
    function haPexelsKey() {
        var st = ha.states[HA_PEXELS], v = st && String(st.state || '').replace(/\s+/g, '');
        return v && v !== 'unknown' && v !== 'unavailable' ? v : '';
    }
    function pexelsFrom() {
        if (H.get('pexelsKey', '')) { return 'tv'; }
        if (haPexelsKey()) { return 'ha'; }
        return (window.HAVEN_SHELL_CONFIG || {}).pexelsKey ? 'shell' : '';
    }
    function pexelsKey() { return H.get('pexelsKey', '') || haPexelsKey() || (window.HAVEN_SHELL_CONFIG || {}).pexelsKey || ''; }

    // Home Assistant's key arrived or changed: the next photo already comes from the right place.
    function onlineKeyCheck() {
        if (!onlineOn() || !online.requests || pexelsKey() === online.keyUsed) { return; }
        onlineReset();
        nextWall();
    }

    function onlineReset() {
        online.queue = [];
        online.topic = '';
        online.pausedUntil = 0;
        online.lastError = '';
    }

    function seasonOfYear(d) {
        var m = d.getMonth() + 1;
        return m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'autumn';
    }

    function isNightNow() {
        var sun = ha.states['sun.sun'];
        if (sun && sun.state) { return sun.state === 'below_horizon'; }
        var h = new Date().getHours();
        return h >= 21 || h < 6;
    }

    // What the photos should show right now: an effect name, a season, night, or nature.
    function onlineTopic() {
        if (cfg.source === 'online-nature') { return 'nature'; }
        if (cfg.source === 'online-curated') { return 'curated'; }
        var plan = fxPlanNow();
        if (plan.name && ONLINE_TOPICS[plan.name]) { return plan.name; }
        if (plan.tint) { return 'golden'; }
        return isNightNow() ? 'night' : seasonOfYear(new Date());
    }

    function onlineGet(url, headers, ok, bad) {
        var x = new XMLHttpRequest(), done = false;
        function end(fn, arg) { if (!done) { done = true; fn(arg); } }
        try {
            x.open('GET', url, true);
            x.timeout = 10000;
            for (var h in headers) { if (headers.hasOwnProperty(h)) { x.setRequestHeader(h, headers[h]); } }
            x.onreadystatechange = function () {
                if (x.readyState !== 4) { return; }
                var data = null;
                if (x.status >= 200 && x.status < 300) {
                    try { data = JSON.parse(x.responseText); } catch (e) { end(bad, 'unreadable answer'); return; }
                    end(ok, data);
                } else { end(bad, x.status ? 'HTTP ' + x.status : 'no connection'); }
            };
            x.ontimeout = function () { end(bad, 'timed out'); };
            x.send();
        } catch (e) { end(bad, e.message); }
    }

    // Credits from Wikimedia arrive as HTML: reduced to text with string work only (nothing is
    // parsed into the page, so no markup in them can ever run)
    var ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
    function stripTags(html) {
        return String(html || '').replace(/<[^>]*>/g, ' ')
            .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, function (m, e) {
                if (e.charAt(0) === '#') {
                    var n = e.charAt(1).toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
                    return n > 31 && n < 65536 ? String.fromCharCode(n) : ' ';
                }
                return ENTITIES[e.toLowerCase()] || m;
            })
            .replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
    }

    function shorten(t, n) { return t.length > n ? t.slice(0, n - 1) + '\u2026' : t; }

    function onlineRemember(id) {
        if (online.seenCount > 600) { online.seen = {}; online.seenCount = 0; }   // a long session starts over
        online.seen[id] = 1;
        online.seenCount++;
    }

    function fromPexels(data) {
        var out = [];
        each((data && data.photos) || [], function (p) {
            var id = 'px' + p.id, src = p.src && p.src.original;
            if (!src || online.seen[id] || ONLINE_PEOPLE.test(p.alt || '')) { return; }
            if (p.width && p.height && p.width / p.height < 1.3) { return; }
            var credit = 'Photo: ' + shorten(String(p.photographer || 'unknown'), 40) + ' / Pexels';
            out.push({ id: id, online: true, credit: credit, caption: credit,
                src: src + (src.indexOf('?') < 0 ? '?' : '&') + 'auto=compress&cs=tinysrgb&fit=crop&w=1920&h=1080' });
        });
        return out;
    }

    function fromCommons(data) {
        var out = [], pages = (data && data.query && data.query.pages) || {};
        for (var k in pages) {
            if (!pages.hasOwnProperty(k)) { continue; }
            var pg = pages[k], ii = pg.imageinfo && pg.imageinfo[0], id = 'wc' + k;
            if (!ii || !ii.thumburl || online.seen[id]) { continue; }
            var ratio = ii.width / ii.height;
            if (!(ratio >= 1.3 && ratio <= 2.4) || ii.width < 1920) { continue; }
            if (ONLINE_PEOPLE.test(pg.title || '')) { continue; }
            var meta = ii.extmetadata || {};
            var artist = shorten(stripTags(meta.Artist && meta.Artist.value) || 'unknown', 40);
            var lic = stripTags(meta.LicenseShortName && meta.LicenseShortName.value);
            var credit = 'Photo: ' + artist + (lic ? ', ' + lic : '') + ' / Wikimedia Commons';
            out.push({ id: id, online: true, credit: credit, caption: credit, src: ii.thumburl });
        }
        return out;
    }

    function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
    function randInt(n) { return 1 + Math.floor(Math.random() * n); }     // 1 .. n

    function shuffle(list) {
        for (var i = list.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1)), t = list[i];
            list[i] = list[j];
            list[j] = t;
        }
        return list;
    }

    // One request fills the list for a while (up to 40 photos), so the TV asks rarely. Pexels
    // answers a search in a fixed order, so Haven starts on a random page (1 to 10 until it knows
    // how many pages there are, then any of the first 50) and shuffles what comes back: a restart
    // doesn't replay the same photos. A random page past the end comes back empty but says how many
    // pages exist, and is asked again once, on a page that does.
    var PEXELS_PAGES = 50;

    function onlineFetch(done, retry) {
        var key = pexelsKey(), topic = online.topic, url, headers = {};
        var query = retry ? retry.query : topic === 'curated' ? '' : pick(ONLINE_TOPICS[topic] || ONLINE_TOPICS.nature);
        var pageKey = (key ? 'p|' : 'w|') + (query || 'curated'), known = online.pages[pageKey] || 0;
        var page = retry ? retry.page : known ? randInt(Math.min(known, PEXELS_PAGES)) : randInt(10);
        online.provider = key ? 'Pexels' : 'Wikimedia Commons';
        online.keyUsed = key;
        online.query = query || 'editors\' picks';
        if (key) {
            headers.Authorization = key;
            url = 'https://api.pexels.com/v1/' + (query ? 'search?orientation=landscape&size=large&query=' + encodeURIComponent(query) + '&' : 'curated?') +
                'per_page=40&page=' + page;
        } else {
            url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6' +
                '&gsrsearch=' + encodeURIComponent((query ? query + ' ' : '') + 'incategory:Featured_pictures_on_Wikimedia_Commons filetype:bitmap') +
                '&gsrlimit=40&gsrsort=random&prop=imageinfo&iiprop=url%7Csize%7Cextmetadata&iiurlwidth=1920' +
                '&iiextmetadatafilter=Artist%7CLicenseShortName';
        }
        online.loading = true;
        online.requests++;
        onlineGet(url, headers, function (data) {
            online.loading = false;
            if (topic !== online.topic) { done(); return; }      // the topic moved on while asking
            if (key && data && data.total_results !== undefined) { online.pages[pageKey] = Math.max(1, Math.ceil(data.total_results / 40)); }
            if (key && !retry && page > 1 && data && !(data.photos && data.photos.length) && data.total_results > 0) {
                onlineFetch(done, { query: query, page: randInt(Math.min(online.pages[pageKey], PEXELS_PAGES)) });
                return;
            }
            var list = shuffle(key ? fromPexels(data) : fromCommons(data));
            online.lastError = list.length ? '' : 'no usable photos for "' + online.query + '"';
            online.queue = list;
            online.emptyPause = !list.length;
            if (!list.length) { online.pausedUntil = Date.now() + 2 * 60000; }
            done();
        }, function (why) {
            online.loading = false;
            online.lastError = online.provider + ': ' + why;
            online.emptyPause = false;
            // a refused key or a used-up hour: wait longer before asking again
            online.pausedUntil = Date.now() + (/HTTP (401|403|429)/.test(why) ? 30 : 5) * 60000;
            done();
        });
    }

    // The next online photo; while none can be had, the built-in and Home Assistant pictures.
    function onlineNext(attemptsLeft) {
        if (attemptsLeft === undefined) { attemptsLeft = 3; }
        if (attemptsLeft < 0) { offlineNext(); return; }          // several photos in a row would not load
        var topic = onlineTopic();
        if (topic !== online.topic) {
            online.topic = topic;
            online.queue = [];
            if (online.emptyPause) { online.pausedUntil = 0; }     // nothing new for the old topic says nothing about this one
        }
        if (online.queue.length) {
            var w = online.queue.shift();
            onlineRemember(w.id);
            showWall(w, attemptsLeft);
            return;
        }
        if (online.loading || Date.now() < online.pausedUntil) { offlineNext(); return; }
        onlineFetch(function () {
            if (online.queue.length) { onlineNext(attemptsLeft); } else { offlineNext(); }
        });
    }

    // Keep what is on screen when it is already one of ours; start one if the screen is still empty.
    function offlineNext() {
        if (!online.shown || !wallOnline[wallFront]) { nextLocalWall(5); }
    }

    function onlineStatus() {
        if (!onlineOn()) { return 'not in use'; }
        return online.provider + ' · ' + online.topic + ' ("' + online.query + '") · ' + online.queue.length + ' waiting · ' +
            online.shown + ' shown, ' + online.requests + ' requests' + (online.lastError ? ' · ' + online.lastError : '');
    }

    function nextWall(attemptsLeft) {
        if (onlineOn()) { onlineNext(attemptsLeft); return; }
        nextLocalWall(attemptsLeft);
    }

    function nextLocalWall(attemptsLeft) {
        var list = playlist();
        if (!list.length) { return; }
        wallPos = (wallPos + 1) % list.length;
        showWall(list[wallPos], attemptsLeft === undefined ? 5 : attemptsLeft);
    }

    function scheduleWalls() {
        clearInterval(wallTimer);
        wallTimer = null;
        if (cfg.interval > 0 && !document.hidden) {
            wallTimer = setInterval(function () {
                if (Date.now() - haListAt > 30 * 60000) { refreshHaWalls(); }
                nextWall();
            }, cfg.interval * 1000);
        }
    }

    // ================================================================== Home Assistant widgets
    //
    // One WebSocket to Home Assistant. Discovery (states, areas, energy prefs) runs once per
    // launch; after that HA pushes changes only for the entities on screen
    // (subscribe_entities with entity_ids), so the TV does almost no work.

    var BUTTON_DOMAINS = { light: 1, 'switch': 1, input_boolean: 1, fan: 1, scene: 1, script: 1, button: 1, input_button: 1 };

    // Press-to-run entities on Controls: OK always runs them (never "off"), they're never shown as
    // on (a script while it runs aside, which is its real state), and their state line says when
    // they last ran. Scenes and buttons keep that time as their state; scripts in last_triggered.
    var RUN_DOMAINS = {
        scene: { service: 'turn_on', glyph: 'palette', label: 'Scene', did: 'Activated', verb: 'activate' },
        script: { service: 'turn_on', glyph: 'script', label: 'Script', did: 'Last run', verb: 'run' },
        button: { service: 'press', glyph: 'press', label: 'Button', did: 'Pressed', verb: 'press' },
        input_button: { service: 'press', glyph: 'press', label: 'Button', did: 'Pressed', verb: 'press' }
    };
    function runOf(eid) { return RUN_DOMAINS[domainOf(eid)] || null; }
    var SENSOR_DOMAINS = { sensor: 1, binary_sensor: 1, weather: 1, climate: 1 };
    // Camera names often end in the stream they are: drop that on the tile.
    var CAMERA_SUFFIX = /[\s\-:_]*(live ?view|live|stream|fluent|clear|sub ?stream|main ?stream|sd|hd|low|high)$/i;
    var CAMERA_SUBSTREAM = /fluent|sub|\bsd\b|_sd|low|live ?view|minor/i;   // light streams suit the TV best
    var CAMERA_MAINSTREAM = /clear|main|\bhd\b|_hd|high|major/i;
    var NOT_ROOM_TEMP = /cpu|processor|battery|chip|soc|core|disk|nvme|ssd|gpu|board|system|device temp|internal/i;
    var SOLAR = /solar|\bpv\b|pv_|inverter|photovolt|zonne|yield/i;

    var ha = {
        ws: null, connected: false, authFailed: false, status: '', nextId: 1, pending: {}, subId: null,
        retryMs: 2000, retryTimer: null,
        discovered: false, all: [], states: {}, areaName: {}, entityArea: {}, entityDevice: {}, hidden: { 'sensor.haven_notification': true },   // carries the notifications, not a widget
        solarEnergy: [], solarPower: [], suggested: [],
        // For widgets whose entity left Home Assistant: the entity ids in the last get_states, the
        // entity registry ('on' or 'disabled' per id, null when this user can't read it) and whether
        // HA has finished starting. Only all three together say an entity is really gone.
        live: null, registry: null, running: false,
        energyPrefs: null       // the Energy dashboard's settings (energy/get_prefs), for the Energy page
    };

    // Last known values so widgets can show (dimmed) while Home Assistant is unreachable.
    (function () {
        var cache = H.get('haCache', null);
        if (cache) { ha.states = cache.states || {}; ha.areaName = cache.areaName || {}; ha.entityArea = cache.entityArea || {}; }
    }());

    var cacheTimer = null;
    function saveCacheSoon() {
        if (cacheTimer) { return; }
        cacheTimer = setTimeout(function () {
            cacheTimer = null;
            var states = {}, areas = {}, entityArea = {};
            each(selected(), function (eid) {
                var st = ha.states[eid];
                if (!st || widgetGone(eid)) { return; }
                var a = st.attributes || {}, keep = {};
                each(['friendly_name', 'unit_of_measurement', 'device_class', 'temperature', 'current_temperature', 'hvac_action', 'entity_picture',
                    'brightness', 'supported_color_modes', 'last_triggered'],
                    function (k) { if (a[k] !== undefined) { keep[k] = a[k]; } });
                states[eid] = { state: st.state, attributes: keep };
                if (ha.entityArea[eid]) { entityArea[eid] = ha.entityArea[eid]; areas[ha.entityArea[eid]] = ha.areaName[ha.entityArea[eid]]; }
            });
            H.set('haCache', { states: states, areaName: areas, entityArea: entityArea });
        }, 30000);
    }

    function domainOf(eid) { return eid.split('.')[0]; }
    function kindOf(eid) {
        var d = domainOf(eid);
        if (d === 'camera') { return 'camera'; }
        return BUTTON_DOMAINS[d] ? 'button' : (SENSOR_DOMAINS[d] ? 'sensor' : null);
    }
    function selected() { return cfg.widgets || []; }
    function selectedOf(kind) {
        var out = [];
        each(selected(), function (eid) { if (kindOf(eid) === kind && !widgetGone(eid)) { out.push(eid); } });
        return out;
    }

    // 'removed' or 'disabled' for a saved widget whose entity Home Assistant no longer has, '' otherwise.
    // Such widgets are hidden and listed in the picker to remove; nothing is deleted on its own, so a
    // widget comes back if its entity does. It only counts as gone once HA has finished starting, its
    // entity registry could be read and the entity is in neither the states nor (enabled) the registry.
    function widgetGone(eid) {
        if (!ha.live || !ha.registry || !ha.running || ha.live[eid]) { return ''; }
        var r = ha.registry[eid];
        return !r ? 'removed' : r === 'disabled' ? 'disabled' : '';
    }

    function goneWidgets() {
        var out = [];
        each(selected(), function (eid) { if (kindOf(eid) && widgetGone(eid)) { out.push(eid); } });
        return out;
    }

    // ---------------------------------------------------- connection

    function haSend(type, payload, cb) {
        if (!ha.ws || !ha.connected) { if (cb) { cb(false, null, { message: 'not connected' }); } return null; }
        payload = payload || {};
        payload.id = ha.nextId++;
        payload.type = type;
        if (cb) { ha.pending[payload.id] = cb; }
        try { ha.ws.send(JSON.stringify(payload)); } catch (e) { if (cb) { delete ha.pending[payload.id]; cb(false, null, { message: e.message }); } }
        return payload.id;
    }

    function haScheduleRetry() {
        clearTimeout(ha.retryTimer);
        ha.retryTimer = setTimeout(haConnect, ha.retryMs);
        ha.retryMs = Math.min(ha.retryMs * 2, 60000);
    }

    function haConnect() {
        clearTimeout(ha.retryTimer);
        var info = H.ha();
        if (!info.token) { ha.status = 'no token in shell-config.js'; renderWidgets(); return; }
        if (!info.url) { ha.status = 'no Home Assistant address'; renderWidgets(); return; }
        if (ha.ws || ha.authFailed) { return; }
        var ws;
        try {
            ws = new WebSocket(info.url.replace(/^http/i, 'ws') + '/api/websocket');
        } catch (e) {
            ha.status = 'cannot connect (' + e.message + ')';
            haScheduleRetry();
            return;
        }
        ha.ws = ws;
        ha.status = 'connecting';

        ws.onmessage = function (ev) {
            var msg;
            try { msg = JSON.parse(ev.data); } catch (e) { return; }
            if (msg instanceof Array) { each(msg, haOnMessage); } else { haOnMessage(msg); }
        };
        ws.onclose = function () {
            if (ha.ws !== ws) { return; }
            var was = ha.connected;
            ha.ws = null;
            ha.connected = false;
            ha.subId = null;
            wx.subDaily = wx.subHourly = null;        // forecast subscriptions end with the connection
            var pend = ha.pending;
            ha.pending = {};
            each(keys(pend), function (id) { pend[id](false, null, { message: 'connection closed' }); });
            if (!ha.authFailed) {
                ha.status = was ? 'connection lost, retrying' : 'unreachable, retrying';
                haScheduleRetry();
            }
            renderWidgets();
        };
        ws.onerror = function () { /* onclose follows */ };
    }

    function haReconnect() {
        ha.authFailed = false;
        ha.retryMs = 2000;
        if (ha.ws) {
            var ws = ha.ws;
            ha.ws = null;
            ha.connected = false;
            try { ws.close(); } catch (e) { /* already closed */ }
        }
        ha.discovered = false;
        haConnect();
    }

    function haOnMessage(msg) {
        if (msg.type === 'auth_required') {
            ha.ws.send(JSON.stringify({ type: 'auth', access_token: H.ha().token }));
        } else if (msg.type === 'auth_ok') {
            ha.connected = true;
            ha.retryMs = 2000;
            ha.status = 'connected';
            if (ha.discovered) { haSubscribe(); } else { haDiscover(); }
            musOnConnect();
            if (pos(P_MED) >= 0 && (page === P_MED || !med.loadedAt)) { medLoad(true); }
        } else if (msg.type === 'auth_invalid') {
            ha.authFailed = true;
            ha.status = 'token rejected, check haToken in shell-config.js';
            try { ha.ws.close(); } catch (e) { /* closing anyway */ }
            renderWidgets();
        } else if (msg.type === 'event' && msg.id === ha.subId) {
            haApplyEvent(msg.event || {});
        } else if (msg.type === 'event' && msg.id && (msg.id === wx.subDaily || msg.id === wx.subHourly)) {
            wxEvent(msg);
        } else if (msg.type === 'result' && ha.pending[msg.id]) {
            var cb = ha.pending[msg.id];
            delete ha.pending[msg.id];
            cb(msg.success, msg.result, msg.error);
        }
    }

    // ---------------------------------------------------- discovery

    function haDiscover(done) {
        var left = 6, devArea = {}, reg = [], regOk = false;
        function step() {
            if (--left > 0) { return; }
            each(reg, function (e) {
                ha.entityArea[e.entity_id] = e.area_id || devArea[e.device_id] || null;
                if (e.device_id) { ha.entityDevice[e.entity_id] = e.device_id; }
                if (e.hidden_by || e.disabled_by || e.entity_category) { ha.hidden[e.entity_id] = true; }
            });
            if (regOk) {
                ha.registry = {};
                each(reg, function (e) { ha.registry[e.entity_id] = e.disabled_by ? 'disabled' : 'on'; });
            } else {
                ha.registry = null;
            }
            if (!ha.all.length) { if (done) { done(); } return; }   // connection dropped mid-way; retry later
            ha.discovered = true;
            buildSuggestions();
            if (cfg.widgets === null) {
                cfg.widgets = defaultPicks();
                save('widgets');
            }
            haSubscribe();
            renderWidgets();
            if (mode === 'picker') { renderPicker(); }
            if (done) { done(); }
        }
        haSend('get_states', {}, function (ok, result) {
            if (ok && result) {
                ha.all = result;
                ha.live = {};
                each(result, function (s) { ha.states[s.entity_id] = { state: s.state, attributes: s.attributes || {} }; ha.live[s.entity_id] = true; });
                onlineKeyCheck();
            }
            step();
        });
        haSend('config/area_registry/list', {}, function (ok, result) {
            if (ok && result) { each(result, function (a) { ha.areaName[a.area_id] = a.name; }); }
            step();
        });
        haSend('config/device_registry/list', {}, function (ok, result) {
            if (ok && result) { each(result, function (d) { if (d.area_id) { devArea[d.id] = d.area_id; } }); }
            step();
        });
        haSend('config/entity_registry/list', {}, function (ok, result) {
            if (ok && result) { reg = result; regOk = true; }
            step();
        });
        // RUNNING once every integration has had its go at starting; before that, missing entities may just be late
        haSend('get_config', {}, function (ok, result) {
            ha.running = !!(ok && result && (result.state === undefined || result.state === 'RUNNING'));
            step();
        });
        // The Energy dashboard knows exactly which sensors are your solar panels.
        haSend('energy/get_prefs', {}, function (ok, result) {
            ha.solarEnergy = [];
            ha.solarPower = [];
            ha.energyPrefs = ok && result ? result : (ok ? { energy_sources: [] } : ha.energyPrefs);
            setTimeout(enPrefsChanged, 0);
            if (ok && result && result.energy_sources) {
                each(result.energy_sources, function (src) {
                    if (src.type !== 'solar') { return; }
                    if (src.stat_rate) { ha.solarPower.push(src.stat_rate); }
                    if (src.stat_energy_from) { ha.solarEnergy.push(src.stat_energy_from); }
                });
            }
            step();
        });
    }

    function areaOf(eid) { var a = ha.entityArea[eid]; return a ? ha.areaName[a] || '' : ''; }

    function buildSuggestions() {
        var weather = [], temps = [], humid = [], lights = [], switches = [];
        var solarPower = ha.solarPower.slice(0), solarEnergy = ha.solarEnergy.slice(0);
        each(ha.all, function (s) {
            var eid = s.entity_id, d = domainOf(eid), a = s.attributes || {};
            var text = (a.friendly_name || '') + ' ' + eid;
            if (ha.hidden[eid] || !kindOf(eid)) { return; }
            if (d === 'weather') { weather.push(eid); }
            else if (d === 'sensor' && a.device_class === 'temperature' && !NOT_ROOM_TEMP.test(text)) { temps.push(eid); }
            else if (d === 'sensor' && a.device_class === 'humidity' && !NOT_ROOM_TEMP.test(text)) { humid.push(eid); }
            else if (d === 'sensor' && a.device_class === 'power' && SOLAR.test(text) && solarPower.indexOf(eid) < 0) { solarPower.push(eid); }
            else if (d === 'sensor' && a.device_class === 'energy' && SOLAR.test(text) && solarEnergy.indexOf(eid) < 0) { solarEnergy.push(eid); }
            else if (d === 'light') { lights.push(eid); }
            else if (d === 'switch' || d === 'input_boolean') { switches.push(eid); }
        });
        function withAreaFirst(list) {
            return list.sort(function (x, y) {
                var ax = areaOf(x) ? 0 : 1, ay = areaOf(y) ? 0 : 1;
                return ax - ay || (areaOf(x) + x < areaOf(y) + y ? -1 : 1);
            });
        }
        withAreaFirst(temps); withAreaFirst(humid); withAreaFirst(lights); withAreaFirst(switches);

        // Cameras: one per physical camera, preferring its light sub-stream; skip snapshot-only entities.
        var bestPerDevice = {}, cameras = [];
        each(ha.all, function (s) {
            var eid = s.entity_id, a = s.attributes || {};
            if (domainOf(eid) !== 'camera' || ha.hidden[eid]) { return; }
            var text = (a.friendly_name || '') + ' ' + eid;
            if (/snapshot/i.test(text)) { return; }
            var score = CAMERA_SUBSTREAM.test(text) ? 0 : (CAMERA_MAINSTREAM.test(text) ? 2 : 1);
            var dev = ha.entityDevice[eid] || eid;
            if (!bestPerDevice[dev] || score < bestPerDevice[dev].score) { bestPerDevice[dev] = { eid: eid, score: score }; }
        });
        each(keys(bestPerDevice), function (dev) { cameras.push(bestPerDevice[dev].eid); });
        withAreaFirst(cameras);

        ha.groups = { weather: weather, temps: temps, humid: humid, solarPower: solarPower,
            solarEnergy: solarEnergy, lights: lights, switches: switches, cameras: cameras };
        ha.suggested = [].concat(weather.slice(0, 1), temps.slice(0, 4), solarPower.slice(0, 2),
            solarEnergy.slice(0, 1), humid.slice(0, 2), cameras.slice(0, 4), lights.slice(0, 8), switches.slice(0, 6));
    }

    function defaultPicks() {
        // A first set for each page: sensors on Home, lights on Controls, every camera.
        var g = ha.groups, sensors = [];
        sensors = sensors.concat(g.weather.slice(0, 1), g.temps.slice(0, 4),
            g.solarPower.slice(0, 1), g.solarEnergy.slice(0, 1), g.humid.slice(0, 2));
        return sensors.slice(0, MAX_SENSORS).concat(g.lights.slice(0, 12), g.cameras.slice(0, MAX_CAMERAS));
    }

    function haSubscribe() {
        if (!ha.connected) { return; }
        var ids = selected().slice(0);
        if (cfg.theme === 'auto' && ids.indexOf('sun.sun') < 0) { ids.push('sun.sun'); }
        // the Weather page and the effects follow the weather entity and the sun; effects also read calendars
        each([weatherEid(), 'sun.sun'].concat(cfg.season !== 'off' ? calendarEids() : []).concat(screenOn(P_EN) ? enSocEids() : []), function (e) { if (e && ids.indexOf(e) < 0) { ids.push(e); } });
        if (onlineOn() && ha.states[HA_PEXELS]) { ids.push(HA_PEXELS); }      // a key changed in Home Assistant applies at once
        if (cfg.notify !== 'off') { ids.push(HA_NOTE); }
        wxSubscribe();
        if (ha.subId) {
            haSend('unsubscribe_events', { subscription: ha.subId });
            ha.subId = null;
        }
        if (!ids.length) { return; }
        var id = haSend('subscribe_entities', { entity_ids: ids }, function (ok, r, err) {
            if (!ok) { ha.status = 'subscribe failed: ' + (err && err.message); renderWidgets(); }
        });
        ha.subId = id;
    }

    // subscribe_entities sends compressed states: a = added, c = changed (+ / -), r = removed
    function haApplyEvent(ev) {
        var eid, k;
        if (ev.a) {
            for (eid in ev.a) {
                if (ev.a.hasOwnProperty(eid)) { ha.states[eid] = { state: ev.a[eid].s, attributes: ev.a[eid].a || {} }; }
            }
        }
        if (ev.c) {
            for (eid in ev.c) {
                if (!ev.c.hasOwnProperty(eid) || !ha.states[eid]) { continue; }
                var cur = ha.states[eid], diff = ev.c[eid];
                if (diff['+']) {
                    if (diff['+'].s !== undefined) { cur.state = diff['+'].s; }
                    if (diff['+'].a) { for (k in diff['+'].a) { if (diff['+'].a.hasOwnProperty(k)) { cur.attributes[k] = diff['+'].a[k]; } } }
                }
                if (diff['-'] && diff['-'].a) { each(diff['-'].a, function (name) { delete cur.attributes[name]; }); }
            }
        }
        if (ev.r) { each(ev.r, function (gone) { delete ha.states[gone]; if (ha.live) { delete ha.live[gone]; } }); }
        if (ev.a && ev.a[HA_NOTE]) { ntArrived(true); } else if (ev.c && ev.c[HA_NOTE]) { ntArrived(false); }
        renderWidgets();
        if (ev.a && selectedOf('camera').length) { refreshCamStills(); }
        if (cfg.season !== 'off') { updateFx(); }
        if (cfg.theme === 'auto') { applyTheme(); }
        if (en.data && page === P_EN) { renderEnergy(); }     // the battery's charge
        onlineKeyCheck();
        saveCacheSoon();
    }

    // ---------------------------------------------------- formatting

    var WEATHER = {
        'clear-night': 'Clear', cloudy: 'Cloudy', exceptional: 'Alert', fog: 'Fog', hail: 'Hail',
        lightning: 'Storm', 'lightning-rainy': 'Storm', partlycloudy: 'Partly cloudy', pouring: 'Heavy rain',
        rainy: 'Rain', snowy: 'Snow', 'snowy-rainy': 'Sleet', sunny: 'Sunny', windy: 'Windy', 'windy-variant': 'Windy'
    };

    function num(n, unit) {
        var a = Math.abs(n), d;
        if (unit === '°C' || unit === '°F' || unit === '°') { d = 1; }
        else if (/^(%|W|Wh|lx|ppm|dB|dBm)$/.test(unit)) { d = 0; }
        else { d = a >= 100 ? 0 : (a >= 1 ? 1 : 2); }
        var s = n.toFixed(d);
        if (d > 0 && unit !== '°C' && unit !== '°F' && unit !== '°') { s = s.replace(/\.?0+$/, ''); }
        return s;
    }

    // -> {value, unit, note, dim}
    function formatState(eid) {
        var st = ha.states[eid];
        if (!st) { return { value: '–', unit: '', note: '', dim: true }; }
        var s = st.state, a = st.attributes || {}, d = domainOf(eid), u, n;
        if (s === 'unavailable' || s === 'unknown') { return { value: '–', unit: '', note: '', dim: true }; }
        if (d === 'weather') {
            return { value: a.temperature !== undefined ? num(+a.temperature, '°') : '', unit: '°',
                note: WEATHER[s] || cap(s.replace(/-/g, ' ')) };
        }
        if (d === 'climate') {
            return { value: a.current_temperature !== undefined ? num(+a.current_temperature, '°') : '–', unit: '°',
                note: a.hvac_action ? cap(String(a.hvac_action).replace(/_/g, ' ')) : '' };
        }
        if (d === 'binary_sensor') {
            var on = s === 'on', dc = a.device_class;
            var pair = /door|window|opening|garage/.test(dc || '') ? ['Open', 'Closed']
                : /motion|occupancy|presence/.test(dc || '') ? ['Detected', 'Clear']
                : dc === 'moisture' ? ['Wet', 'Dry'] : ['On', 'Off'];
            return { value: on ? pair[0] : pair[1], unit: '', note: '', text: true };
        }
        n = parseFloat(s);
        u = a.unit_of_measurement || '';
        if (isNaN(n) || !/^-?[\d.]+(e[-+]?\d+)?$/i.test(s)) { return { value: cap(s), unit: '', note: '', text: true }; }
        if (u === 'W' && Math.abs(n) >= 1000) { n = n / 1000; u = 'kW'; }
        if (u === 'Wh' && Math.abs(n) >= 1000) { n = n / 1000; u = 'kWh'; }
        if (u === '°C' || u === '°F') { return { value: num(n, u), unit: '°', note: '' }; }
        return { value: num(n, u), unit: u, note: '' };
    }

    var GENERIC = /^(temperature|temp|sensor|thermometer|climate|thermostat|lights?|switch|plug|socket)$/i;   // "humidity" stays, so it isn't mistaken for the temperature

    function displayName(eid) {
        var st = ha.states[eid];
        var name = (st && st.attributes && st.attributes.friendly_name) || cap(eid.split('.')[1].replace(/_/g, ' '));
        var area = areaOf(eid);
        // the default name of HA's weather integrations says nothing on a TV
        if (domainOf(eid) === 'weather' && /^(forecast\b.*|home|weather)$/i.test(name)) { return 'Outside'; }
        if (domainOf(eid) === 'camera') { return name.replace(CAMERA_SUFFIX, '') || area || name; }
        if (area && name.toLowerCase().indexOf(area.toLowerCase()) === 0) {
            var rest = name.slice(area.length).replace(/^[\s\-:]+/, '');
            if (!rest || GENERIC.test(rest)) { return area; }
            if (kindOf(eid) === 'button') { return rest; }
        }
        if (area && GENERIC.test(name)) { return area; }
        return name;
    }

    function isOn(eid) {
        var st = ha.states[eid];
        return !!st && st.state === 'on';
    }

    // A light can be dimmed unless Home Assistant says it only does on/off.
    function isDimmable(eid) {
        if (domainOf(eid) !== 'light') { return false; }
        var st = ha.states[eid], a = (st && st.attributes) || {};
        var modes = a.supported_color_modes;
        if (modes && modes.length) { return !(modes.length === 1 && modes[0] === 'onoff'); }
        return a.brightness !== undefined && a.brightness !== null;
    }

    // 0 to 100; 0 when off.
    function brightnessPct(eid) {
        var st = ha.states[eid];
        if (!st || st.state !== 'on') { return 0; }
        var b = st.attributes && st.attributes.brightness;
        return (b === undefined || b === null) ? 100 : Math.max(1, Math.round(b / 2.55));
    }

    // ================================================================== pages
    //
    // Three pages side by side that slide: Home (sensor cards + app dock), Controls (lights
    // and switches as tiles, grouped by room) and Cameras (stills in a grid that adapts to
    // how many there are). Right on the last item, Left on the first, or OK on the round
    // arrows at the screen edges, slides to the next page.

    // A page's number is its identity (and its place in #pages); ORDER is what's shown, left to right
    // (Settings > Screens). Home is always there and always first.
    var PAGE_NAMES = ['Home', 'Controls', 'Weather', 'Cameras', 'Library', 'Music', 'Energy', 'Media'];
    var PAGE_KEYS = ['home', 'controls', 'weather', 'cameras', 'library', 'music', 'energy', 'media'];
    var P_HOME = 0, P_CTL = 1, P_WX = 2, P_CAM = 3;
    var ORDER = [0, 1, 2, 3];
    var tabFocus = null;      // the toolbar at the top has the focus: 0 = the gear, 1.. = ORDER[n - 1]
    var tabsSig = '';
    var page = 0;
    var sel = ['dock', null, null, null, null, null, null, null];   // focus per page: 'dock', 'edge:l', 'edge:r', 'eid:<id>', 'cam:<id>', 'day:<n>', 'lib', 'mus', 'med'
    var selBeforeEdge = [null, null, null, null, null, null, null, null];
    var pageTimer = null;

    function pos(p) { return ORDER.indexOf(p); }
    function hasSide(p, side) { var i = pos(p); return side === 'l' ? i > 0 : i >= 0 && i < ORDER.length - 1; }
    function neighbor(p, dir) { return ORDER[pos(p) + dir]; }

    // Every screen in the chosen order (shown or not). Home is first unless you moved it; an order
    // saved before Home could move doesn't list it, so it goes in front.
    function screensList() {
        var out = [], seen = {}, i;
        each(cfg.screens || [], function (k) { i = PAGE_KEYS.indexOf(k); if (i >= 0 && !seen[i]) { seen[i] = true; out.push(i); } });
        if (!seen[P_HOME]) { seen[P_HOME] = true; out.unshift(P_HOME); }
        for (i = 1; i < PAGE_KEYS.length; i++) { if (!seen[i]) { out.push(i); } }
        return out;
    }

    function screenOn(p) { return (cfg.screensOff || []).indexOf(PAGE_KEYS[p]) < 0; }

    // A screen that's ticked and can show now (Library needs a Jellyfin sign-in).
    function screenShows(p, off) {
        return (off || cfg.screensOff || []).indexOf(PAGE_KEYS[p]) < 0 && (p !== P_LIB || jfSignedIn()) && (p !== P_EN || en.known);
    }

    function computeOrder() {
        var o = [];
        each(screensList(), function (p) { if (screenShows(p)) { o.push(p); } });
        return o.length ? o : [P_HOME];       // never nothing: Home, if every screen that's ticked can't show
    }

    // The first screen: where Haven opens and where Back leads.
    function startPage() { return ORDER[0]; }

    // Puts every shown page at its slot in the strip; the others are taken out.
    function pagesUpdate() {
        ORDER = computeOrder();
        each(document.querySelectorAll('#pages .page'), function (el, i) {
            var at = pos(i);
            el.style.display = at < 0 ? 'none' : '';
            if (at >= 0) { el.style.left = (at * 1920) + 'px'; }
            el.style.visibility = i === page ? 'visible' : 'hidden';
        });
        if (pos(page) < 0) {
            page = -1;
            if (tabFocus !== null) { tabFocus = 1; }
            showPage(startPage());
        } else {
            $('pages').style.transform = 'translate3d(' + (-1920 * pos(page)) + 'px,0,0)';
            if (tabFocus !== null) { tabFocus = Math.min(tabFocus, ORDER.length); }
        }
        renderChrome();
        applyFocus();
    }

    function showPage(p) {
        if (pos(p) < 0 || p === page) { return; }
        var dir = pos(p) > pos(page) ? 1 : -1;
        page = p;
        var s = sel[p];
        if (!s || s.indexOf('edge:') === 0 || (p > 0 && !itemByKey(p, s))) {
            var items = itemsOf(p);
            sel[p] = p === 0 ? 'dock'
                : (items.length ? items[0].key : 'edge:' + (hasSide(p, dir > 0 ? 'r' : 'l') ? (dir > 0 ? 'r' : 'l') : (dir > 0 ? 'l' : 'r')));
        }
        if (p === 0 && dir < 0 && sel[0] === 'dock') { focus = tiles.length - 1; }   // back from Controls: the dock's last tile
        if (p === 0 && dir > 0 && sel[0] === 'dock' && pos(p) > 0) { focus = 0; }    // from a screen before Home: the first tile
        each(document.querySelectorAll('#pages .page'), function (el) { el.style.visibility = 'visible'; });
        $('pages').style.transform = 'translate3d(' + (-1920 * pos(p)) + 'px,0,0)';
        clearTimeout(pageTimer);
        pageTimer = setTimeout(function () {       // only the visible page stays drawn
            each(document.querySelectorAll('#pages .page'), function (el, i) { el.style.visibility = i === page ? 'visible' : 'hidden'; });
        }, 450);
        renderChrome();
        renderWidgets();
        refreshCamStills();
        updateFx();
        if (p === P_LIB) { libLoad(false); }
        if (p === P_MUS) { musLoad(false); }
        if (p === P_MED) { medLoad(false); }
        if (p === P_EN) { enLoad(false); }
        enAnimate();
    }

    // Toolbar (gear and tabs), dots, edge arrows and the darker veil behind the other pages.
    // The toolbar is rebuilt only when the screens change; focus and the current page are classes.
    function renderChrome() {
        var sig = ORDER.join(',');
        if (sig !== tabsSig) {
            tabsSig = sig;
            var t = '<div class="tab gear">' + GLYPHS.gear + '</div>', d = '';
            each(ORDER, function (p) { t += '<div class="tab">' + PAGE_NAMES[p] + '</div>'; d += '<i></i>'; });
            $('tabs').innerHTML = t;
            $('dots').innerHTML = d;
        }
        renderTabs();
        $('veil').className = page ? 'on' : '';
        $('edgeL').innerHTML = '<span class="chev">&lsaquo;</span><span class="lbl">' + (PAGE_NAMES[neighbor(page, -1)] || '') + '</span>';
        $('edgeR').innerHTML = '<span class="lbl">' + (PAGE_NAMES[neighbor(page, 1)] || '') + '</span><span class="chev">&rsaquo;</span>';
        musMini();
    }

    function renderTabs() {
        var tabs = $('tabs').children, dots = $('dots').children, i, c;
        for (i = 0; i < tabs.length; i++) {
            c = 'tab' + (i === 0 ? ' gear' : '') + (i > 0 && ORDER[i - 1] === page ? ' on' : '') + (tabFocus === i ? ' focused' : '');
            if (tabs[i].className !== c) { tabs[i].className = c; }
        }
        for (i = 0; i < dots.length; i++) { c = ORDER[i] === page ? 'on' : ''; if (dots[i].className !== c) { dots[i].className = c; } }
        c = tabFocus !== null ? 'nav' : '';
        if ($('tabs').className !== c) { $('tabs').className = c; }
    }

    // Up from the top of any page: the toolbar, on the current page's tab.
    function toTabs() {
        tabFocus = pos(page) + 1;
        applyFocus();
    }

    // Can Down / OK from the toolbar land on something on this page?
    function pageCanFocus(p) {
        if (p === P_HOME) { return dockApps().length > 0 || sensorsFocusable(); }
        if (p === P_LIB) { return !!lib.loadedAt; }
        if (p === P_MUS) { return musHasFocus(); }
        if (p === P_MED) { return medHasFocus(); }
        return itemsOf(p).length > 0;
    }

    function leaveTabs() {
        var p = page;
        if (!pageCanFocus(p)) { return; }
        tabFocus = null;
        if (p === P_HOME) {
            if (sel[0] === 'dock' && !dockApps().length) { sel[0] = 'dock'; senEnter(); return; }
            if (String(sel[0]).indexOf('sen:') === 0 && !itemByKey(0, sel[0])) { sel[0] = 'dock'; }
        } else if (p === P_LIB) {
            sel[p] = 'lib';
        } else if (p === P_MUS) {
            sel[p] = 'mus';
        } else if (p === P_MED) {
            sel[p] = 'med';
        } else if (!sel[p] || sel[p].indexOf('edge:') === 0 || !itemByKey(p, sel[p])) {
            var back = selBeforeEdge[p] && itemByKey(p, selBeforeEdge[p]) ? selBeforeEdge[p] : itemsOf(p)[0].key;
            sel[p] = back;
        }
        applyFocus();
    }

    // The focus was put on the toolbar only because the page had nothing yet: it goes into the page
    // once it has something, unless you've used the toolbar since.
    var tabParked = false;
    function unpark() {
        if (tabParked && tabFocus !== null && mode === 'dock') { tabFocus = null; }
        tabParked = false;
    }

    function onTabsKey(k) {
        var n = ORDER.length + 1;
        tabParked = false;
        if (k === KEY.LEFT || k === KEY.RIGHT) {
            var to = tabFocus + (k === KEY.LEFT ? -1 : 1);
            if (to < 0 || to >= n) { return true; }
            tabFocus = to;
            if (to > 0 && ORDER[to - 1] !== page) { showPage(ORDER[to - 1]); } else { applyFocus(); }
        } else if (k === KEY.ENTER) {
            if (tabFocus === 0) { openSettings(); } else { leaveTabs(); }
        } else if (k === KEY.DOWN) {
            leaveTabs();
        } else if (isBack(k)) {
            if (page !== startPage()) { tabFocus = 1; showPage(startPage()); } else { leaveTabs(); }
        } else if (k !== KEY.UP) {
            return false;
        }
        return true;
    }

    // Focusable items of a page, in the page's own coordinates (unaffected by scrolling).
    function itemsOf(p) {
        var out = [];
        if (p === P_LIB) { return lib.loadedAt ? [{ key: 'lib', el: $('libArea'), x: 0, y: 0, w: 1, h: 1 }] : []; }
        if (p === P_MUS) { return musHasFocus() ? [{ key: 'mus', el: $('musArea'), x: 0, y: 0, w: 1, h: 1 }] : []; }
        if (p === P_MED) { return medHasFocus() ? [{ key: 'med', el: $('medArea'), x: 0, y: 0, w: 1, h: 1 }] : []; }
        var nodes = p === P_CTL ? document.querySelectorAll('#ctlTrack .ctl') : p === P_CAM ? document.querySelectorAll('#camArea .camtile')
            : p === P_WX ? document.querySelectorAll('#wxArea .wday') : p === P_HOME && sensorsFocusable() ? document.querySelectorAll('#sensors .scard') : [];
        each(nodes, function (el) {
            out.push({ key: el.getAttribute('data-key'), el: el, x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
        });
        return out;
    }

    function itemByKey(p, key) {
        var items = itemsOf(p);
        for (var i = 0; i < items.length; i++) { if (items[i].key === key) { return items[i]; } }
        return null;
    }

    function applyFocus() {
        if (tabFocus === null && page === P_HOME && mode === 'dock' && !homeHasFocus()) { tabFocus = pos(P_HOME) + 1; }
        // an arrow toward a side that has no screen (the only screen shown, with nothing on it yet): the toolbar
        var es = String(sel[page] || '');
        if (tabFocus === null && page !== P_HOME && mode === 'dock' && es.indexOf('edge:') === 0 && !hasSide(page, es.slice(5))) {
            tabFocus = pos(page) + 1;
            tabParked = true;
        }
        var s = tabFocus === null ? sel[page] : null;   // on the toolbar, nothing on the page shows focus
        renderTabs();
        renderDock();
        $('edgeL').className = 'edge l' + (hasSide(page, 'l') ? '' : ' off') + (s === 'edge:l' ? ' focused' : '');
        $('edgeR').className = 'edge r' + (hasSide(page, 'r') ? '' : ' off') + (s === 'edge:r' ? ' focused' : '');
        each(document.querySelectorAll('#ctlTrack .ctl'), function (el) { setFocused(el, page === P_CTL && el.getAttribute('data-key') === s); });
        each(document.querySelectorAll('#camArea .camtile'), function (el) { setFocused(el, page === P_CAM && el.getAttribute('data-key') === s); });
        each(document.querySelectorAll('#wxArea .wday'), function (el) { setFocused(el, page === P_WX && el.getAttribute('data-key') === s); });
        each(document.querySelectorAll('#sensors .scard'), function (el) { setFocused(el, page === P_HOME && el.getAttribute('data-key') === s); });
        if (page === P_HOME) { scrollSensors(); }
        if (page === 1) { scrollControls(); if (s) { maybeDimHint(); } }
        if (page === P_WX) { wxFollowFocus(); }
        libApplyFocus();
        musApplyFocus();
        medApplyFocus();
    }

    function toEdge(side) {
        if (!hasSide(page, side)) { return; }
        if (sel[page] && sel[page].indexOf('edge:') !== 0) { selBeforeEdge[page] = sel[page]; }
        sel[page] = 'edge:' + side;
        applyFocus();
    }

    // Arrow keys on Controls and Cameras: the nearest item in that direction. Left / Right
    // stay in the same row; past the end of a row they go to the round arrow at the edge.
    function moveSpatial(dx, dy) {
        var items = itemsOf(page), cur = null, best = null, bestScore = 1e9;
        each(items, function (it) { if (it.key === sel[page]) { cur = it; } });
        if (!cur) {
            if (items.length) { sel[page] = items[0].key; applyFocus(); }
            else if (dx) { toEdge(dx > 0 ? 'r' : 'l'); }
            return;
        }
        var cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2;
        each(items, function (it) {
            if (it === cur) { return; }
            var ix = it.x + it.w / 2, iy = it.y + it.h / 2, score;
            if (dx) {
                if ((ix - cx) * dx <= 4) { return; }
                if (!(it.y < cur.y + cur.h - 4 && it.y + it.h > cur.y + 4)) { return; }   // same row only
                score = Math.abs(ix - cx);
            } else {
                if ((iy - cy) * dy <= 4) { return; }
                var sameColumn = it.x < cur.x + cur.w - 4 && it.x + it.w > cur.x + 4;
                score = Math.abs(iy - cy) + (sameColumn ? 0 : 1000) + Math.abs(ix - cx) * 0.5;
            }
            if (score < bestScore) { bestScore = score; best = it; }
        });
        if (best) { sel[page] = best.key; applyFocus(); }
        else if (dx) { toEdge(dx > 0 ? 'r' : 'l'); }
        else if (dy < 0) { toTabs(); }                                  // top row: up to the toolbar
        else if (page === P_HOME && dockApps().length) { sel[0] = 'dock'; applyFocus(); }   // sensors: down to the dock
    }

    // Keys while the pages are showing (no panel open). Returns false if not used.
    function onPageKey(k) {
        if (tabFocus !== null) { return onTabsKey(k); }
        var s = sel[page] || '';
        if (s.indexOf('edge:') === 0) {
            var right = s === 'edge:r';
            if (k === KEY.ENTER || (right && k === KEY.RIGHT) || (!right && k === KEY.LEFT)) { showPage(neighbor(page, right ? 1 : -1)); }
            else if ((right && k === KEY.LEFT) || (!right && k === KEY.RIGHT)) {
                sel[page] = selBeforeEdge[page] && (page === 0 || itemByKey(page, selBeforeEdge[page])) ? selBeforeEdge[page]
                    : (page === 0 ? 'dock' : (itemsOf(page)[0] || {}).key || s);
                applyFocus();
            } else if (isBack(k) && page !== startPage()) { showPage(startPage()); }
            else if (k === KEY.UP) { toTabs(); }
            else if (k !== KEY.DOWN) { return false; }
            return true;
        }
        if (page === P_LIB) { return onLibKey(k); }
        if (page === P_MUS) { return onMusKey(k); }
        if (page === P_MED) { return onMedKey(k); }
        if (page === 0 && s.indexOf('sen:') === 0) {
            if (k === KEY.LEFT) { moveSpatial(-1, 0); }
            else if (k === KEY.RIGHT) { moveSpatial(1, 0); }
            else if (k === KEY.UP) { moveSpatial(0, -1); }
            else if (k === KEY.DOWN) { moveSpatial(0, 1); }
            else if (k === KEY.ENTER) { /* sensor cards only show values */ }
            else if (isBack(k)) { sel[0] = 'dock'; applyFocus(); }
            else { return false; }
            return true;
        }
        if (page === 0) {
            if (k === KEY.LEFT) { if (focus > 0) { focus--; renderDock(); } else { toEdge('l'); } }   // a screen before Home, if you moved it
            else if (k === KEY.RIGHT) { if (focus < tiles.length - 1) { focus++; renderDock(); } else { toEdge('r'); } }
            else if (k === KEY.UP) { if (sensorsFocusable()) { senEnter(); } else { toTabs(); } }
            else if (k === KEY.ENTER) { activateTile(tiles[focus]); }
            else if (isBack(k)) { showPage(startPage()); }     // as the first screen, Back does nothing; Home and Exit still work
            else { return false; }
            return true;
        }
        if (k === KEY.LEFT) { moveSpatial(-1, 0); }
        else if (k === KEY.RIGHT) { moveSpatial(1, 0); }
        else if (k === KEY.UP) { moveSpatial(0, -1); }
        else if (k === KEY.DOWN) { moveSpatial(0, 1); }
        else if (isBack(k)) { showPage(startPage()); }
        else if (page === 1 && k === KEY.ENTER) { if (s.indexOf('eid:') === 0) { toggleEid(s.slice(4)); } }
        else if (page === 1 && (k === KEY.CH_UP || k === KEY.PAGE_UP)) { nudgeBrightness(1); }
        else if (page === 1 && (k === KEY.CH_DOWN || k === KEY.PAGE_DOWN)) { nudgeBrightness(-1); }
        else if (page === P_CAM && k === KEY.ENTER) { if (s.indexOf('cam:') === 0) { openCamera(s.slice(4)); } }
        else { return false; }
        return true;
    }

    function emptyHtml(what, where) {
        var why = !H.ha().token ? 'Add a long-lived access token to shell-config.js (see the README) to use Home Assistant.'
            : 'Choose ' + what + ' in Settings &gt; Home Assistant widgets. They appear on this page' + where + '.';
        return '<div class="empty">' + why + '</div>';
    }

    // ---------------------------------------------------- rendering

    function renderWidgets() {
        var stale = !ha.connected;
        $('haStatus').textContent = stale && H.ha().token ? (ha.authFailed ? 'Home Assistant token rejected' : 'Home Assistant offline') : '';
        $('haStatus').className = $('haStatus').textContent ? 'show' : '';
        renderHome(stale);
        renderControls(stale);
        renderCameras(stale);
        renderWeather(stale);
        // arrived (at start-up, say) while the page had nothing to focus, so the focus went to the
        // arrow at the side: its first item, now that it has one
        if (page !== P_HOME && page !== P_LIB && page !== P_MUS && page !== P_MED && String(sel[page] || '').indexOf('edge:') === 0 && !selBeforeEdge[page]) {
            var first = itemsOf(page)[0];
            if (first) { sel[page] = first.key; unpark(); }
        }
        applyFocus();
        buildDock();
    }

    // Home: up to 30 sensor cards, six to a row. Without apps in the dock they fill the screen
    // (five rows, no scrolling); with the dock, three rows show and the rest scroll: Up from the
    // dock moves into the cards, and a bar at the side shows where you are.
    var SEN_COLS = 6, SEN_ROW_H = 150, homeHtml = '', senTop = 0;

    // Sensors are on Home unless Settings > Sensors location puts them on Controls.
    function homeSensors() { return cfg.senLoc === 'controls' ? [] : selectedOf('sensor').slice(0, MAX_SENSORS); }
    function ctlSensors() { return cfg.senLoc === 'controls' ? selectedOf('sensor').slice(0, MAX_SENSORS) : []; }
    function sensorRows() { return Math.ceil(homeSensors().length / SEN_COLS); }
    function sensorRowsVisible() { return dockApps().length ? 3 : 5; }
    function sensorsFocusable() { return !$('senBox').hidden && sensorRows() > sensorRowsVisible(); }

    function homeHasFocus() {
        var s = sel[0] || '';
        if (s.indexOf('sen:') === 0) { return sensorsFocusable() && !!itemByKey(0, s); }
        if (s === 'dock') { return dockApps().length > 0; }
        return s.indexOf('edge:') === 0;
    }

    // Up from the dock: the card above the focused app, in the lowest row that's showing.
    function senEnter() {
        var items = itemsOf(0);
        if (!items.length) { toTabs(); return; }
        var row = Math.min(sensorRows(), senTop + sensorRowsVisible()) - 1, best = null, x = 1e9;
        var t = tiles[focus], tx = t ? t.getBoundingClientRect().left + t.offsetWidth / 2 - $('sensors').getBoundingClientRect().left : 0;
        each(items, function (it) {
            if (Math.round(it.y / SEN_ROW_H) !== row) { return; }
            var d = Math.abs(it.x + it.w / 2 - tx);
            if (d < x) { x = d; best = it; }
        });
        sel[0] = (best || items[items.length - 1]).key;
        applyFocus();
    }

    function scrollSensors() {
        var box = $('senBox'), track = $('sensors'), rows = sensorRows(), vis = sensorRowsVisible(), maxTop = Math.max(0, rows - vis);
        var s = sel[0] || '', it = s.indexOf('sen:') === 0 && tabFocus === null ? itemByKey(0, s) : null;
        if (it) {
            var row = Math.round(it.y / SEN_ROW_H);
            if (row < senTop) { senTop = row; } else if (row > senTop + vis - 1) { senTop = row - vis + 1; }
        }
        senTop = Math.max(0, Math.min(maxTop, senTop));
        track.style.transform = 'translate3d(0,' + (-senTop * SEN_ROW_H) + 'px,0)';
        var c = (dockApps().length ? 'withdock' : 'nodock') + (/stale/.test(box.className) ? ' stale' : '') +
            (senTop > 0 ? ' fade-t' : '') + (senTop < maxTop ? ' fade-b' : '');
        if (box.className !== c) { box.className = c; }
        var bar = $('senBar');
        bar.className = (maxTop > 0 && !box.hidden ? 'show ' : '') + (dockApps().length ? 'withdock' : 'nodock');
        if (maxTop > 0) {
            var h = dockApps().length ? 340 : 732;
            bar.firstChild.style.height = Math.round(h * vis / rows) + 'px';
            bar.firstChild.style.transform = 'translate3d(0,' + Math.round(h * senTop / rows) + 'px,0)';
        }
    }

    function renderHome(stale) {
        var sensors = homeSensors(), html = '', anyKnown = false;
        var focusKey = tabFocus === null && page === P_HOME ? sel[0] : null;
        each(sensors, function (eid) {
            var f = formatState(eid);
            if (ha.states[eid]) { anyKnown = true; }
            html += '<div class="scard' + (f.dim ? ' dim' : '') + (f.text ? ' text' : '') + ('sen:' + eid === focusKey ? ' focused' : '') +
                '" data-key="sen:' + esc(eid) + '">' +
                '<div class="val">' + esc(f.value) + (f.unit === '°' ? '°' : (f.unit ? '<span class="unit">' + esc(f.unit) + '</span>' : '')) + '</div>' +
                '<div class="name">' + esc(displayName(eid)) + (f.note ? ' <span class="note">' + esc(f.note) + '</span>' : '') + '</div></div>';
        });
        if (html !== homeHtml) { homeHtml = html; $('sensors').innerHTML = html; }   // unchanged values: nothing redrawn
        var box = $('senBox');
        box.hidden = !sensors.length || !anyKnown;
        box.className = box.className.replace(/\s*stale/g, '') + (stale ? ' stale' : '');
        if (String(sel[0]).indexOf('sen:') === 0 && !sensorsFocusable()) { sel[0] = 'dock'; }
        scrollSensors();
    }

    // ---------------------------------------------------- Controls page

    function ctlIcon(eid) {
        var d = domainOf(eid);
        if (RUN_DOMAINS[d]) { return RUN_DOMAINS[d].glyph; }
        return d === 'light' ? 'bulb' : d === 'fan' ? 'fan' : 'power';
    }

    // When a scene, script or button last ran: "20:15" today, "27 Oct" before; '' if never or unreadable.
    function runWhen(iso) {
        if (!iso || iso === 'unknown') { return ''; }
        var t = Date.parse(String(iso).replace(/(\.\d{3})\d+/, '$1'));     // HA sends microseconds
        if (isNaN(t)) { return ''; }
        var d = new Date(t), now = new Date();
        return d.toDateString() === now.toDateString() ? hhmm(d) : d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3);
    }

    function runState(eid) {
        var st = ha.states[eid], r = runOf(eid);
        if (st.state === 'unavailable') { return 'Unavailable'; }
        if (domainOf(eid) === 'script' && st.state === 'on') { return 'Running'; }
        var when = runWhen(domainOf(eid) === 'script' ? (st.attributes || {}).last_triggered : st.state);
        return when ? r.did + ' ' + when : 'Not used yet';
    }

    function ctlState(eid) {
        var st = ha.states[eid];
        if (!st) { return '–'; }
        if (runOf(eid)) { return runState(eid); }
        if (st.state === 'unavailable' || st.state === 'unknown') { return 'Unavailable'; }
        if (st.state === 'on') { return isDimmable(eid) ? 'On · ' + brightnessPct(eid) + '%' : 'On'; }
        if (st.state === 'off') { return 'Off'; }
        return cap(st.state);
    }

    // Rooms A to Z (no room last, as "Other"), buttons in the order you picked them.
    function roomsOf(eids) {
        var byArea = {}, names = [];
        each(eids, function (eid) {
            var a = areaOf(eid) || '';
            if (!byArea[a]) { byArea[a] = []; names.push(a); }
            byArea[a].push(eid);
        });
        names.sort(function (x, y) {
            if (!x) { return 1; }
            if (!y) { return -1; }
            return x.toLowerCase() < y.toLowerCase() ? -1 : 1;
        });
        var out = [];
        each(names, function (a) { out.push({ name: a || 'Other', eids: byArea[a] }); });
        return out;
    }

    // A sensor's name on Controls, where its room is the heading: "Living Room Temperature" is
    // "Temperature" there (on Home it's "Living Room").
    function ctlSensorName(eid) {
        var st = ha.states[eid], a = (st && st.attributes) || {}, area = areaOf(eid);
        var name = a.friendly_name || cap(eid.split('.')[1].replace(/_/g, ' '));
        if (domainOf(eid) === 'weather' && /^(forecast\b.*|home|weather)$/i.test(name)) { return 'Outside'; }
        if (area && name.toLowerCase().indexOf(area.toLowerCase()) === 0) {
            var rest = name.slice(area.length).replace(/^[\s\-:]+/, '');
            if (rest) { return cap(rest); }
            if (a.device_class) { return cap(String(a.device_class).replace(/_/g, ' ')); }
            return domainOf(eid) === 'climate' ? 'Thermostat' : name;
        }
        return name;
    }

    // A sensor as a Controls tile: the value large, the name and any note below. OK and CH do nothing on it.
    function ctlSensorTile(eid, focused) {
        var f = formatState(eid);
        return '<div class="ctl sen' + (f.dim ? ' unav' : '') + (f.text ? ' text' : '') + (focused ? ' focused' : '') +
            '" data-key="sen:' + esc(eid) + '"><div class="sv">' + esc(f.value) +
            (f.unit === '°' ? '°' : (f.unit ? '<span class="unit">' + esc(f.unit) + '</span>' : '')) + '</div>' +
            '<div class="txt"><div class="nm">' + esc(ctlSensorName(eid)) + '</div><div class="st">' + esc(f.note || '') + '</div></div></div>';
    }

    // Redrawn only when something on it changed, with the focused tile already marked: a fresh
    // tile without the mark would shrink and grow again (a second bounce) on every HA update.
    var ctlHtml = '';

    function renderControls(stale) {
        var buttons = selectedOf('button').slice(0, MAX_BUTTONS), sensors = ctlSensors(), html = '';
        var focusKey = tabFocus === null && page === P_CTL ? sel[1] : null, isSensor = {};
        each(sensors, function (eid) { isSensor[eid] = true; });
        if (!buttons.length && !sensors.length) {
            html = emptyHtml(cfg.senLoc === 'controls' ? 'sensors, lights and switches' : 'lights and switches', '');
        } else {
            each(roomsOf(buttons.concat(sensors)), function (room) {     // in each room: lights and switches, then sensors
                html += '<div class="room"><h3>' + esc(room.name) + '</h3><div class="ts">';
                each(room.eids, function (eid) {
                    if (isSensor[eid]) { html += ctlSensorTile(eid, 'sen:' + eid === focusKey); return; }
                    var st = ha.states[eid];
                    var unav = !st || st.state === 'unavailable';
                    var on = isOn(eid), dimmable = !unav && isDimmable(eid);
                    html += '<div class="ctl' + (on ? ' on' : '') + (unav ? ' unav' : '') + (dimmable ? ' dimmable' : '') +
                        (ranUntil[eid] > Date.now() ? ' ran' : '') +
                        ('eid:' + eid === focusKey ? ' focused' : '') +
                        '" data-key="eid:' + esc(eid) + '"><div class="ic">' + GLYPHS[ctlIcon(eid)] + '</div>' +
                        '<div class="txt"><div class="nm">' + esc(displayName(eid)) + '</div><div class="st">' + esc(ctlState(eid)) + '</div></div>' +
                        (dimmable && on ? '<div class="bar"><b style="width:' + brightnessPct(eid) + '%"></b></div>' : '') + '</div>';
                });
                html += '</div></div>';
            });
        }
        if (html !== ctlHtml) { ctlHtml = html; $('ctlTrack').innerHTML = html; }
        $('ctlArea').className = $('ctlArea').className.replace(/\s*stale/g, '') + (stale ? ' stale' : '');
        var s = sel[1];
        if (s && (s.indexOf('eid:') === 0 || s.indexOf('sen:') === 0) && !itemByKey(1, s)) { sel[1] = null; }
        if (!sel[1] && page === 1) {
            var items = itemsOf(1);
            sel[1] = items.length ? items[0].key : 'edge:r';
        }
    }

    // Keeps the focused tile (and its room title) in view; fades the edge where more rows continue.
    function scrollControls() {
        var box = $('ctlArea'), track = $('ctlTrack');
        var boxH = box.clientHeight, trackH = track.offsetHeight, y = 0;
        var it = sel[1] && (sel[1].indexOf('eid:') === 0 || sel[1].indexOf('sen:') === 0) ? itemByKey(1, sel[1]) : null;
        if (trackH > boxH && it) {
            var room = it.el.parentNode.parentNode;
            var top = it.y - room.offsetTop < 80 ? room.offsetTop : it.y;
            y = Math.round(boxH / 2 - (top + (it.y + it.h - top) / 2));
            y = Math.max(boxH - trackH, Math.min(0, y));
        } else if (trackH > boxH) {
            y = parseInt((track.style.transform.match(/,\s*(-?\d+)px/) || [0, 0])[1], 10) || 0;
        }
        track.style.transform = 'translate3d(0,' + y + 'px,0)';
        var above = y < 0, below = y + trackH > boxH + 1;
        $('ctlMoreU').className = 'dockMore vmore' + (above ? ' show' : '');
        $('ctlMoreD').className = 'dockMore vmore' + (below ? ' show' : '');
        box.className = box.className.replace(/\s*fade-[tb]/g, '') + (above ? ' fade-t' : '') + (below ? ' fade-b' : '');
    }

    // One-time tip the first time a dimmable light is focused on Controls.
    function maybeDimHint() {
        if (mode !== 'dock' || H.get('dimHintShownCtl', false)) { return; }
        var s = sel[1];
        if (s && s.indexOf('eid:') === 0 && isDimmable(s.slice(4))) {
            H.set('dimHintShownCtl', true);
            toast('Press CH + / CH - to change the brightness', 4500);
        }
    }

    // ---------------------------------------------------- weather page
    //
    // The 4th page: the weather entity's forecast from Home Assistant (weather/subscribe_forecast:
    // daily, plus hourly for style B). Settings > Weather style:
    //   A  a large card for now or the focused day, and seven day columns
    //   B  now or the focused day on top, the next 24 hours as a chart, and the week as a strip
    // Left / Right move along the days and the large card follows. Units come from Home Assistant.

    var wx = { eid: null, daily: null, hourly: null, subDaily: null, subHourly: null, hourlyFailed: false, dailyError: '', html: '', heroDay: -1 };

    function wxSubscribe() {
        var eid = weatherEid();
        if (eid !== wx.eid) {
            wxUnsubscribe();
            wx.eid = eid;
            wx.daily = wx.hourly = null;
            wx.hourlyFailed = false;
            wx.dailyError = '';
            renderWeather(!ha.connected);
        }
        if (!eid || !ha.connected) { return; }
        if (!wx.subDaily && !wx.dailyError) { wx.subDaily = wxSub(eid, 'daily'); }
        if (cfg.wxStyle === 'b' && !wx.subHourly && !wx.hourlyFailed) { wx.subHourly = wxSub(eid, 'hourly'); }
        if (cfg.wxStyle !== 'b' && wx.subHourly) {
            haSend('unsubscribe_events', { subscription: wx.subHourly });
            wx.subHourly = null;
            wx.hourly = null;
        }
    }

    function wxSub(eid, type) {
        return haSend('weather/subscribe_forecast', { entity_id: eid, forecast_type: type }, function (ok, r, err) {
            if (ok || !ha.connected) { return; }                    // a dropped connection is not "no forecast"
            if (type === 'hourly') { wx.hourlyFailed = true; wx.subHourly = null; }
            else { wx.dailyError = (err && err.message) || 'no forecast'; wx.subDaily = null; }
            renderWeather(false);
        });
    }

    function wxUnsubscribe() {
        each([wx.subDaily, wx.subHourly], function (id) { if (id && ha.connected) { haSend('unsubscribe_events', { subscription: id }); } });
        wx.subDaily = wx.subHourly = null;
    }

    function wxEvent(msg) {
        var list = (msg.event && msg.event.forecast) || [];
        if (msg.id === wx.subDaily) { wx.daily = list; } else { wx.hourly = list; }
        renderWeather(!ha.connected);
    }

    // ---------------------------------------------------- icons (classes carry the colours, per theme)

    function wxSunSvg(cx, cy, r) {
        var s = '<circle class="wi-sun" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
        for (var i = 0; i < 8; i++) {
            var a = i * Math.PI / 4, c = Math.cos(a), si = Math.sin(a);
            s += '<line class="wi-ray" x1="' + n1(cx + c * (r + 6)) + '" y1="' + n1(cy + si * (r + 6)) + '" x2="' + n1(cx + c * (r + 13)) +
                '" y2="' + n1(cy + si * (r + 13)) + '"/>';
        }
        return s;
    }

    function wxCloudSvg(x, y, s, cls) {
        return '<path class="' + (cls || 'wi-cloud') + '" transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M14 40h44a14 14 0 0 0 1-28 20 20 0 0 0-38-4A16 16 0 0 0 14 40z"/>';
    }

    function wxLinesSvg(n, x0, y0, len, slant) {
        var s = '';
        for (var i = 0; i < n; i++) {
            var x = x0 + i * (n > 3 ? 11 : 15);
            s += '<line class="wi-rain" x1="' + x + '" y1="' + y0 + '" x2="' + (x - slant) + '" y2="' + (y0 + len) + '"/>';
        }
        return s;
    }

    function wxIcon(cond) {
        var b;
        if (cond === 'sunny') { b = wxSunSvg(50, 50, 20); }
        else if (cond === 'clear-night') { b = '<path class="wi-sun" d="M62 18a30 30 0 1 0 22 46A26 26 0 0 1 62 18z"/>'; }
        else if (cond === 'partlycloudy') { b = wxSunSvg(36, 36, 15) + wxCloudSvg(18, 38, 0.95); }
        else if (cond === 'rainy') { b = wxCloudSvg(12, 14, 1) + wxLinesSvg(3, 34, 64, 16, 5); }
        else if (cond === 'pouring') { b = wxCloudSvg(12, 14, 1) + wxLinesSvg(5, 28, 62, 22, 6); }
        else if (cond === 'lightning' || cond === 'lightning-rainy') {
            b = wxCloudSvg(12, 14, 1) + '<path class="wi-sun" d="M50 56h12l-8 14h10L46 92l6-16h-9z"/>' + (cond === 'lightning-rainy' ? wxLinesSvg(2, 30, 64, 14, 4) : '');
        } else if (cond === 'snowy' || cond === 'snowy-rainy' || cond === 'hail') {
            b = wxCloudSvg(12, 14, 1) + '<circle class="wi-snow" cx="34" cy="72" r="4"/><circle class="wi-snow" cx="50" cy="80" r="4"/><circle class="wi-snow" cx="66" cy="72" r="4"/>' +
                (cond === 'snowy-rainy' ? wxLinesSvg(1, 58, 76, 12, 3) : '');
        } else if (cond === 'fog') {
            b = '<line class="wi-fog" x1="18" y1="40" x2="82" y2="40"/><line class="wi-fog" x1="26" y1="56" x2="90" y2="56"/><line class="wi-fog" x1="12" y1="72" x2="70" y2="72"/>';
        } else if (cond === 'windy' || cond === 'windy-variant') {
            b = '<path class="wi-fog" d="M14 40h48a10 10 0 1 0-10-10M14 58h62a10 10 0 1 1-10 10M20 76h30"/>';
        } else { b = wxCloudSvg(30, 20, 0.8, 'wi-cloud2') + wxCloudSvg(10, 36, 1); }   // cloudy, exceptional, unknown
        return '<svg class="wi" viewBox="0 0 100 100">' + b + '</svg>';
    }

    var DROP_SVG = '<svg class="drp" viewBox="0 0 18 22"><path d="M9 1C6 6 2 10 2 14a7 7 0 0 0 14 0c0-4-4-8-7-13z"/></svg>';

    // ---------------------------------------------------- formatting

    function compass(b) { return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round((((+b) % 360) + 360) % 360 / 45) % 8]; }
    function rnum(v) { return v === undefined || v === null || isNaN(+v) ? null : Math.round(+v); }
    function hhmm(d) {
        var h = d.getHours();
        return cfg.clock24 ? pad(h) + ':' + pad(d.getMinutes()) : ((h + 11) % 12 + 1) + (d.getMinutes() ? ':' + pad(d.getMinutes()) : '') + (h < 12 ? ' AM' : ' PM');
    }

    function wxDayLabel(f, i) {
        var d = new Date(f.datetime), today = new Date();
        var isToday = d.toDateString() === today.toDateString();
        return { name: isToday ? 'Today' : DAYS[d.getDay()].slice(0, 3), date: d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3),
            long: isToday ? 'Today' : DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3), today: isToday, idx: i };
    }

    function wxAttrs() { var st = wx.eid && ha.states[wx.eid]; return (st && st.attributes) || {}; }

    function wxUnits() {
        var a = wxAttrs();
        return { wind: a.wind_speed_unit || 'km/h', rain: a.precipitation_unit || 'mm' };
    }

    // Details for the large card: index 0 that is today shows the current conditions.
    function wxDetail(i) {
        var days = (wx.daily || []).slice(0, 7), f = days[i] || {}, a = wxAttrs(), u = wxUnits(), lab = days[i] ? wxDayLabel(f, i) : { today: true, long: 'Now' };
        var now = i === 0 && lab.today, st = ha.states[wx.eid] || {}, rows = [];
        var hi = rnum(f.temperature), lo = rnum(f.templow);
        var cond = now ? st.state : f.condition;
        if (hi !== null) { rows.push(['High / low', hi + '°' + (lo !== null ? ' / ' + lo + '°' : '')]); }
        var pp = rnum(f.precipitation_probability);
        if (pp !== null || f.precipitation) {
            rows.push(['Rain', (pp !== null ? pp + '%' : '') + (f.precipitation ? (pp !== null ? ' · ' : '') + f.precipitation + ' ' + u.rain : '')]);
        }
        var ws = rnum(now ? a.wind_speed : f.wind_speed), wb = now ? a.wind_bearing : f.wind_bearing;
        if (ws !== null) { rows.push(['Wind', ws + ' ' + u.wind + (wb !== undefined && wb !== null ? ' ' + compass(wb) : '')]); }
        var hum = rnum(now ? a.humidity : f.humidity);
        if (hum !== null) { rows.push(['Humidity', hum + '%']); }
        var sun = ha.states['sun.sun'], sa = (sun && sun.attributes) || {};
        if (now && sa.next_rising && sa.next_setting) { rows.push(['Sunrise / sunset', hhmm(new Date(sa.next_rising)) + ' / ' + hhmm(new Date(sa.next_setting))]); }
        if (now && rnum(a.uv_index) !== null) { rows.push(['UV index', rnum(a.uv_index)]); }
        var feels = rnum(a.apparent_temperature);
        return {
            title: now ? 'Now' : lab.long, cond: cond, label: WEATHER[cond] || cap(cond || ''),
            temp: now ? rnum(a.temperature) : hi,
            sub: now ? (feels !== null ? 'Feels like ' + feels + '°' : (hi !== null ? 'High ' + hi + '° · Low ' + lo + '°' : ''))
                : (hi !== null ? 'High ' + hi + '°' + (lo !== null ? ' · Low ' + lo + '°' : '') : ''),
            rows: rows
        };
    }

    function wxFocusedDay() {
        var s = sel[P_WX] || '';
        return s.indexOf('day:') === 0 ? +s.slice(4) : 0;
    }

    // ---------------------------------------------------- rendering

    function wxHeroHtml(i, style) {
        var d = wxDetail(i), rows = '';
        each(d.rows, function (r) { rows += '<div class="wrow"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; });
        if (style === 'b') {
            return '<div class="wnowIc">' + wxIcon(d.cond) + '</div><div class="wnowT">' + (d.temp !== null ? d.temp + '°' : '–') + '</div>' +
                '<div class="wnowC"><div class="wwhen">' + esc(d.title) + '</div><div class="wcond">' + esc(d.label) + '</div><div class="wsub">' + esc(d.sub) + '</div></div>' +
                '<div class="wnowRows">' + rows + '</div>';
        }
        return '<div class="wwhen">' + esc(d.title) + '</div><div class="wbig">' + wxIcon(d.cond) + '<div class="wtemp">' + (d.temp !== null ? d.temp + '°' : '–') + '</div></div>' +
            '<div class="wcond">' + esc(d.label) + '</div><div class="wsub">' + esc(d.sub) + '</div><div class="wrows">' + rows + '</div>';
    }

    function wxWeekA(days) {
        var lo = 1e9, hi = -1e9, html = '';
        each(days, function (f) { lo = Math.min(lo, rnum(f.templow) !== null ? +f.templow : +f.temperature); hi = Math.max(hi, +f.temperature); });
        var span = Math.max(1, hi - lo), u = wxUnits();
        each(days, function (f, i) {
            var lab = wxDayLabel(f, i), t = rnum(f.temperature), l = rnum(f.templow), pp = rnum(f.precipitation_probability), ws = rnum(f.wind_speed);
            var top = (hi - f.temperature) / span * 100, bot = ((l !== null ? f.templow : f.temperature) - lo) / span * 100;
            html += '<div class="wday wcol" data-key="day:' + i + '"><div class="dn">' + lab.name + '</div><div class="dd">' + lab.date + '</div>' +
                wxIcon(f.condition) + '<div class="hi">' + (t !== null ? t + '°' : '–') + '</div>' +
                '<div class="range"><b style="top:' + n1(top) + '%;bottom:' + n1(bot) + '%"></b></div>' +
                '<div class="lo">' + (l !== null ? l + '°' : '') + '</div>' +
                '<div class="pp">' + (pp !== null ? DROP_SVG + pp + '%' : '') + '</div><div class="wind">' + (ws !== null ? ws + ' ' + u.wind : '') + '</div></div>';
        });
        return html;
    }

    function wxStripB(days) {
        var html = '';
        each(days, function (f, i) {
            var lab = wxDayLabel(f, i), t = rnum(f.temperature), l = rnum(f.templow), pp = rnum(f.precipitation_probability);
            html += '<div class="wday wcard" data-key="day:' + i + '"><div class="dn">' + lab.name + '</div>' + wxIcon(f.condition) +
                '<div class="t">' + (t !== null ? t + '°' : '–') + (l !== null ? ' <span>' + l + '°</span>' : '') + '</div>' +
                '<div class="pp">' + (pp !== null ? pp + '% rain' : '') + '</div></div>';
        });
        return html;
    }

    // Next 24 hours: temperature line with labels and icons every 3 hours, rain chance as bars.
    function wxHoursSvg() {
        var now = Date.now() - 3600000, list = [];
        each(wx.hourly || [], function (f) { if (list.length < 24 && new Date(f.datetime).getTime() >= now) { list.push(f); } });
        if (list.length < 4) { return '<div class="wnote">' + (wx.hourlyFailed ? 'This weather service has no hourly forecast.' : 'Loading the hourly forecast...') + '</div>'; }
        var W = 1620, x0 = 30, step = (W - 60) / (list.length - 1), lo = 1e9, hi = -1e9;
        each(list, function (f) { lo = Math.min(lo, +f.temperature); hi = Math.max(hi, +f.temperature); });
        var span = Math.max(4, hi - lo);
        function y(t) { return 178 - (t - lo) / span * 84; }
        var path = '', svg = '<svg class="whours" width="' + W + '" height="250" viewBox="0 0 ' + W + ' 250">';
        each(list, function (f, i) { path += (i ? 'L' : 'M') + n1(x0 + i * step) + ' ' + n1(y(+f.temperature)); });
        svg += '<path class="wfill" d="' + path + 'L' + n1(x0 + (list.length - 1) * step) + ' 190 L' + x0 + ' 190 Z"/><path class="wline" d="' + path + '"/>';
        each(list, function (f, i) {
            var pp = rnum(f.precipitation_probability);
            if (pp !== null) { var h = Math.max(4, pp * 0.36); svg += '<rect class="wbar" x="' + n1(x0 + i * step - 9) + '" y="' + n1(250 - h) + '" width="18" height="' + n1(h) + '" rx="4"/>'; }
        });
        each(list, function (f, i) {
            if (i % 3) { return; }
            var x = x0 + i * step, yy = y(+f.temperature);
            svg += '<text class="wtt" x="' + n1(x) + '" y="' + n1(yy - 16) + '">' + rnum(f.temperature) + '°</text>' +
                '<text class="wht" x="' + n1(x) + '" y="214">' + (i === 0 ? 'Now' : hhmm(new Date(f.datetime))) + '</text>' +
                '<g transform="translate(' + n1(x + 22) + ' ' + n1(yy - 52) + ') scale(.4)">' + wxIcon(f.condition).replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g>';
        });
        return svg + '</svg>';
    }

    function renderWeather(stale) {
        var area = $('wxArea'), html, style = cfg.wxStyle === 'b' ? 'b' : 'a';
        var days = (wx.daily || []).slice(0, 7);
        if (!H.ha().token) { html = emptyHtml('', ''); }
        else if (!wx.eid) {
            html = '<div class="empty">' + (ha.connected ? 'No weather entity in Home Assistant. Add a weather integration (Met.no works well) to see the forecast here.'
                : 'Waiting for Home Assistant...') + '</div>';
        } else if (wx.dailyError) { html = '<div class="empty">' + esc(wx.eid) + ' has no daily forecast (' + esc(wx.dailyError) + ').</div>'; }
        else if (!days.length) { html = '<div class="empty">Loading the forecast...</div>'; }
        else {
            var i = Math.min(wxFocusedDay(), days.length - 1);
            wx.heroDay = i;
            html = style === 'a'
                ? '<div class="wxA"><div class="wcard2 whero" id="wxHero">' + wxHeroHtml(i, 'a') + '</div><div class="wweek">' + wxWeekA(days) + '</div></div>'
                : '<div class="wxB"><div class="wcard2 wnow" id="wxHero">' + wxHeroHtml(i, 'b') + '</div>' +
                  '<div class="wcard2 whrs"><h4>Next 24 hours</h4>' + wxHoursSvg() + '</div><div class="wstrip">' + wxStripB(days) + '</div></div>';
        }
        html += '<div class="wsrc">' + esc(wx.eid || '') + '</div>';
        area.className = stale ? 'stale' : '';
        if (html !== wx.html) {
            wx.html = html;
            area.innerHTML = html;
            var s = sel[P_WX];
            if (s && s.indexOf('day:') === 0 && !itemByKey(P_WX, s)) { sel[P_WX] = null; }
            if (!sel[P_WX] && page === P_WX) { var items = itemsOf(P_WX); sel[P_WX] = items.length ? items[0].key : 'edge:l'; }
            if (page === P_WX) { applyFocus(); }
        }
    }

    // The large card follows the focused day.
    function wxFollowFocus() {
        var hero = $('wxHero'), i = wxFocusedDay();
        if (!hero || i === wx.heroDay) { return; }
        wx.heroDay = i;
        hero.innerHTML = wxHeroHtml(i, cfg.wxStyle === 'b' ? 'b' : 'a');
    }

    function wxStatus() {
        if (!wx.eid) { return 'no weather entity'; }
        return wx.eid + ' · ' + (wx.daily ? wx.daily.length + ' days' : wx.dailyError ? 'no forecast' : 'waiting for the forecast') +
            (cfg.wxStyle === 'b' ? (wx.hourly ? ' · ' + wx.hourly.length + ' hours' : wx.hourlyFailed ? ' · no hourly forecast' : '') : '');
    }

    // ---------------------------------------------------- Library page (Jellyfin)
    //
    // The optional 5th page, only while signed in to Jellyfin (Settings > Jellyfin > Library page).
    // Rows for Continue watching and Recently added, then All movies as a poster grid with sort
    // chips. The grid keeps only the rows near the screen in the page (a big library stays light
    // on the TV's memory) and fetches 60 titles at a time. Posters are requested at exactly the
    // size drawn. OK opens the details view; playing comes with the player.

    var P_LIB = 4;
    var LIB_COLS = 7, LIB_CELL_W = 222, LIB_CELL_H = 388, LIB_WIDE_W = 422, LIB_PAGE = 60;
    var LIB_AREA_H = 870, LIB_STRIP_W = 1770;
    // 40 px shorter while the music indicator shows in the bottom-left corner (see style.css)
    function libAreaH() { return document.documentElement.classList.contains('musmini') ? LIB_AREA_H - 40 : LIB_AREA_H; }
    // The episode strip on a series page: card width, card + gap, and the visible window.
    // Its cards are wider than the library's posters, so it gets its own numbers.
    var LIB_EP_CARD_W = 300, LIB_EP_STEP = 322, LIB_EP_VIEW_W = 1740;
    // A row is its heading plus a card (art + title + subtitle): 42 + 287 wide, 42 + 362 poster.
    // The extra room over that keeps the subtitle clear of the row's overflow edge, which a
    // television's own fonts need - on some sets the two text lines are taller than in a browser.
    var LIB_ROW_H = 351, LIB_ROW_RA_H = 426;
    var LIB_SORTS = [['name', 'A to Z'], ['added', 'Recently added'], ['year', 'Year'], ['unwatched', 'Unwatched']];
    var LIB_TYPES = [['all', 'All'], ['movie', 'Movies'], ['series', 'Series']];   // the filter chips at the top
    var lib = { loadedAt: 0, loading: false, error: '', cw: [], ra: [], all: [], total: -1, sort: 'name', type: 'all', pages: {},
                row: 0, col: 0, scrollY: 0, stripX: { cw: 0, ra: 0 }, wantX: 0, layout: null, gen: 0, detail: null };

    // Called when the Jellyfin session or Settings > Screens changes: the pages are laid out again,
    // and a Library that went away forgets what it had loaded.
    function libPagesUpdate() {
        var had = pos(P_LIB) >= 0;
        pagesUpdate();
        var has = pos(P_LIB) >= 0;
        if (had && !has) {
            lib.loadedAt = 0;
            lib.all = []; lib.cw = []; lib.ra = []; lib.total = -1; lib.pages = {}; lib.detail = null;
            libRenderDetail();
        } else if (!had && has) {
            sel[P_LIB] = null;
            selBeforeEdge[P_LIB] = null;
        }
    }

    // ---------------------------------------------------- data

    // The filter chips decide which item types both the rows and the grid ask for.
    function libTypeItems() { return lib.type === 'movie' ? 'Movie' : lib.type === 'series' ? 'Series' : 'Movie,Series'; }
    function libTypeResume() { return lib.type === 'movie' ? 'Movie' : lib.type === 'series' ? 'Episode' : 'Movie,Episode'; }
    function libHeading() { return lib.type === 'movie' ? 'All movies' : lib.type === 'series' ? 'All series' : 'All titles'; }
    function libCountNoun(n) {
        if (lib.type === 'movie') { return n === 1 ? ' movie' : ' movies'; }
        if (lib.type === 'series') { return ' series'; }
        return n === 1 ? ' title' : ' titles';
    }
    function libTypeIndex() {
        for (var i = 0; i < LIB_TYPES.length; i++) { if (LIB_TYPES[i][0] === lib.type) { return i; } }
        return 0;
    }

    // A filter change throws the loaded pages away and asks again.
    function libSetType(type) {
        if (type === lib.type) { return; }
        lib.type = type;
        lib.all = []; lib.pages = {}; lib.total = -1; lib.cw = []; lib.ra = [];
        lib.row = 0; lib.col = libTypeIndex(); lib.scrollY = 0;
        libRender();                              // the chips answer straight away, the grid fills next
        libLoad(true);
        libApplyFocus();
    }

    function libSortQuery() {
        var q = { includeItemTypes: libTypeItems(), recursive: true };
        if (lib.sort === 'added') { q.sortBy = 'DateCreated,SortName'; q.sortOrder = 'Descending'; }
        else if (lib.sort === 'year') { q.sortBy = 'ProductionYear,SortName'; q.sortOrder = 'Descending'; }
        else { q.sortBy = 'SortName'; q.sortOrder = 'Ascending'; }
        if (lib.sort === 'unwatched') { q.filters = 'IsUnplayed'; }
        return q;
    }

    function libLoad(force) {
        if (!jfSignedIn()) { return; }
        if (!force && lib.loading) { return; }
        if (!force && lib.loadedAt && Date.now() - lib.loadedAt < 120000) { return; }
        lib.loading = true;
        var gen = ++lib.gen;
        if (!lib.loadedAt) { libRender(); }
        Promise.all([jfResume(12, libTypeResume()), jfLatest(libTypeItems(), 16), libFetchPage(0, gen)]).then(function (r) {
            if (gen !== lib.gen) { return; }
            lib.loading = false;
            lib.error = '';
            lib.loadedAt = Date.now();
            lib.cw = (r[0] && r[0].Items) || [];
            lib.ra = r[1] || [];
            libKeepFocus();
            var arrived = page === P_LIB && String(sel[P_LIB] || '').indexOf('edge:') === 0 && !selBeforeEdge[P_LIB];
            if (arrived) { sel[P_LIB] = 'lib'; }
            if (page === P_LIB && tabParked) { unpark(); arrived = true; }
            libRender();
            if (arrived) { applyFocus(); }           // the arrow loses its highlight, the first card gets it
        }, function (e) {
            if (gen !== lib.gen) { return; }
            lib.loading = false;
            lib.error = e.status === 401 ? 'Jellyfin ended this session. Sign in again in Settings > Jellyfin.'
                : 'Jellyfin isn\'t answering (' + e.message + '). Haven tries again when you come back to this page.';
            if (e.status === 401) { jfForget(); jf.state = 'revoked'; libPagesUpdate(); return; }
            libRender();
        });
    }

    // One page of 60 titles for the grid, at its offset in the sorted list.
    function libFetchPage(start, gen) {
        start = Math.floor(start / LIB_PAGE) * LIB_PAGE;
        if (lib.pages[start]) { return lib.pages[start]; }
        var q = libSortQuery();
        q.startIndex = start;
        q.limit = LIB_PAGE;
        var pr = jfItems(q).then(function (res) {
            if (gen !== lib.gen) { return; }
            lib.total = (res && res.TotalRecordCount) || 0;
            each((res && res.Items) || [], function (it, i) { lib.all[start + i] = it; });
            if (lib.layout) { libRenderGrid(true); }
        }, function (e) { delete lib.pages[start]; throw e; });
        lib.pages[start] = pr;
        return pr;
    }

    function libSetSort(sortKey) {
        if (sortKey === lib.sort) { return; }
        lib.sort = sortKey;
        lib.all = []; lib.pages = {}; lib.total = -1;
        var gen = ++lib.gen;
        libFetchPage(0, gen).then(function () { if (gen === lib.gen) { libRender(); } }, function () { /* shown on the next load */ });
        libRender();
    }

    // ---------------------------------------------------- formatting

    function libRuntime(ticks) {
        var m = Math.round((ticks || 0) / JF_TICKS / 60);
        return !m ? '' : m < 60 ? m + 'm' : Math.floor(m / 60) + 'h ' + (m % 60 ? (m % 60) + 'm' : '');
    }

    function libLeft(it) {
        var u = it.UserData || {}, left = (it.RunTimeTicks || 0) - (u.PlaybackPositionTicks || 0);
        return left > 0 ? libRuntime(left) + ' left' : '';
    }

    function libPct(it) { var u = it.UserData || {}; return Math.max(0, Math.min(100, u.PlayedPercentage || 0)); }

    // ---------------------------------------------------- layout and rendering

    function libRows() {
        var rows = [{ k: 'type', n: LIB_TYPES.length }];
        if (lib.cw.length) { rows.push({ k: 'cw', n: lib.cw.length }); }
        if (lib.ra.length) { rows.push({ k: 'ra', n: lib.ra.length }); }
        rows.push({ k: 'chips', n: LIB_SORTS.length });
        var total = Math.max(0, lib.total);
        for (var r = 0; r * LIB_COLS < total; r++) { rows.push({ k: 'grid', r: r, n: Math.min(LIB_COLS, total - r * LIB_COLS) }); }
        return rows;
    }

    function libComputeLayout() {
        var y = 0, L = { cw: -1, ra: -1 };
        L.type = y; y += 96;                        // All / Movies / Series at the top of the page
        if (lib.cw.length) { L.cw = y; y += LIB_ROW_H + 30; }
        if (lib.ra.length) { L.ra = y; y += LIB_ROW_RA_H + 30; }
        L.all = y;
        L.chips = y + 50;
        L.grid = y + 128;
        L.height = L.grid + Math.ceil(Math.max(0, lib.total) / LIB_COLS) * LIB_CELL_H;
        lib.layout = L;
        return L;
    }

    function libCard(it, kind, i) {
        var img, text;
        if (kind === 'cw') {
            img = jfImage(it, { type: it.ImageTags && it.ImageTags.Thumb ? 'Thumb' : 'Backdrop', width: 400, height: 225 }) ||
                jfImage(it, { width: 400, height: 225 });
            // an episode shows the series it belongs to, so the row reads like a watch list
            text = '<div class="nm">' + esc(libCardTitle(it)) + '</div><div class="sub">' + esc(libLeft(it)) + '</div>';
            return '<div class="lcard wide" data-i="' + i + '"><div class="art" style="' + (img ? 'background-image:url(' + img + ')' : '') + '">' +
                '<div class="pbar"><b style="width:' + libPct(it) + '%"></b></div></div>' + text + '</div>';
        }
        img = jfImage(it, { width: 200, height: 300 });
        return '<div class="lcard" data-i="' + i + '"><div class="art" style="' + (img ? 'background-image:url(' + img + ')' : '') + '">' +
            (it.UserData && it.UserData.Played ? '<span class="tick">&#10003;</span>' : '') + (img ? '' : '<span class="noart">' + esc(it.Name || '') + '</span>') +
            '</div><div class="nm">' + esc(it.Name || '') + '</div><div class="sub">' + esc(libCardSub(it)) + '</div></div>';
    }

    // "The Apothecary Diaries · S1 E4" for an episode, the plain name for anything else.
    function libCardTitle(it) {
        if (!it || !it.SeriesName) { return (it && it.Name) || ''; }
        var l = libSeriesLabel(it);
        return it.SeriesName + (l ? ' · ' + l : '');
    }

    function libCardSub(it) {
        if (!it) { return ''; }
        if (it.Type === 'Series') {
            if (lib.type === 'series') { return it.ProductionYear || ''; }
            return it.ProductionYear ? it.ProductionYear + ' · Series' : 'Series';
        }
        return it.ProductionYear || '';
    }

    function libRender() {
        var area = $('libArea');
        if (!area) { return; }
        if (!jfSignedIn()) { area.innerHTML = ''; return; }
        if (!lib.loadedAt) {
            area.innerHTML = '<div class="empty">' + esc(lib.error || 'Loading your library...') + '</div>';
            return;
        }
        var L = libComputeLayout(), html = '<div id="libTrack">';
        html += '<div class="lall" id="libType" style="top:' + L.type + 'px"><div class="lchips">';
        each(LIB_TYPES, function (t, i) { html += '<span class="lchip' + (t[0] === lib.type ? ' on' : '') + '" data-i="' + i + '">' + t[1] + '</span>'; });
        html += '</div></div>';
        if (L.cw >= 0) {
            html += '<div class="lrow" id="libCW" style="top:' + L.cw + 'px;height:' + LIB_ROW_H + 'px"><h3>Continue watching</h3><div class="lstrip">';
            each(lib.cw, function (it, i) { html += libCard(it, 'cw', i); });
            html += '</div></div>';
        }
        if (L.ra >= 0) {
            html += '<div class="lrow" id="libRA" style="top:' + L.ra + 'px;height:' + LIB_ROW_RA_H + 'px"><h3>Recently added</h3><div class="lstrip">';
            each(lib.ra, function (it, i) { html += libCard(it, 'ra', i); });
            html += '</div></div>';
        }
        html += '<div class="lall" id="libAll" style="top:' + L.all + 'px"><h3>' + libHeading() + '<span id="libCount"></span></h3><div class="lchips">';
        each(LIB_SORTS, function (s, i) { html += '<span class="lchip' + (s[0] === lib.sort ? ' on' : '') + '" data-i="' + i + '">' + s[1] + '</span>'; });
        html += '</div></div><div id="libGrid" style="top:' + L.grid + 'px"></div></div>';
        if (lib.error) { html += '<div class="empty">' + esc(lib.error) + '</div>'; }
        area.innerHTML = html + '<div id="libRail"></div>';
        libRenderGrid(true);
        libScroll();
        if (page === P_LIB) { libApplyFocus(); }
    }

    // Only the grid rows near the screen exist in the page; others are added and removed as you scroll.
    function libRenderGrid(force) {
        var grid = $('libGrid'), L = lib.layout;
        if (!grid || !L) { return; }
        var count = $('libCount');
        if (count) {
            count.textContent = lib.total < 0 ? '' : lib.total + libCountNoun(lib.total) +
                (lib.sort === 'name' ? ', A to Z' : lib.sort === 'unwatched' ? ' not watched yet' : '');
        }
        if (lib.total === 0) {
            grid.innerHTML = '<div class="lnone">' + (lib.sort === 'unwatched' ? 'You\'ve watched everything. Nice.' : 'No films or series in your Jellyfin library yet.') + '</div>';
            return;
        }
        var first = Math.max(0, Math.floor((lib.scrollY - L.grid) / LIB_CELL_H) - 1);
        var last = Math.floor((lib.scrollY + libAreaH() - L.grid) / LIB_CELL_H) + 1;
        var from = first * LIB_COLS, to = Math.min(Math.max(0, lib.total), (last + 1) * LIB_COLS);
        var keep = {}, i;
        each(grid.querySelectorAll('.lcard'), function (el) {
            var n = +el.getAttribute('data-i');
            if (n < from || n >= to || (force && !el.getAttribute('data-ok') && lib.all[n])) { grid.removeChild(el); } else { keep[n] = true; }
        });
        var html = '';
        for (i = from; i < to; i++) {
            if (keep[i]) { continue; }
            var it = lib.all[i], x = (i % LIB_COLS) * LIB_CELL_W, y = Math.floor(i / LIB_COLS) * LIB_CELL_H;
            html += it ? libCard(it, 'grid', i).replace('<div class="lcard"', '<div class="lcard" data-ok="1" style="left:' + x + 'px;top:' + y + 'px"')
                : '<div class="lcard wait" data-i="' + i + '" style="left:' + x + 'px;top:' + y + 'px"><div class="art"></div></div>';
            if (!it) { libFetchPage(i, lib.gen).then(null, function () { /* retried when scrolled to again */ }); }
        }
        if (html) { grid.insertAdjacentHTML('beforeend', html); }
        if (page === P_LIB) { libApplyFocus(); }
    }

    function libEl(row, col) {
        var R = libRows()[row];
        if (!R) { return null; }
        if (R.k === 'cw') { return document.querySelectorAll('#libCW .lcard')[col] || null; }
        if (R.k === 'ra') { return document.querySelectorAll('#libRA .lcard')[col] || null; }
        if (R.k === 'type') { return document.querySelectorAll('#libType .lchip')[col] || null; }
        if (R.k === 'chips') { return document.querySelectorAll('#libAll .lchip')[col] || null; }
        return document.querySelector('#libGrid .lcard[data-i="' + (R.r * LIB_COLS + col) + '"]');
    }

    function libItemAt(row, col) {
        var R = libRows()[row];
        if (!R) { return null; }
        if (R.k === 'cw') { return lib.cw[col]; }
        if (R.k === 'ra') { return lib.ra[col]; }
        if (R.k === 'grid') { return lib.all[R.r * LIB_COLS + col] || null; }
        return null;
    }

    function libApplyFocus() {
        each(document.querySelectorAll('#libArea .focused'), function (el) { setFocused(el, false); });
        var on = page === P_LIB && sel[P_LIB] === 'lib' && !lib.detail && tabFocus === null;
        var el = on ? libEl(lib.row, lib.col) : null;
        if (el) { setFocused(el, true); }
        if (page === P_LIB && lib.detail) {       // the page arrows would sit on top of the details view
            $('edgeL').className = 'edge l off';
            $('edgeR').className = 'edge r off';
        }
        libRail();
    }

    // Keeps the focused row in view, and the focused card inside its strip.
    function libScroll() {
        var L = lib.layout, R = libRows()[lib.row];
        if (!L || !R) { return; }
        var top, bottom;
        if (R.k === 'type') { top = L.type; bottom = L.type + 96; }
        else if (R.k === 'cw') { top = L.cw; bottom = L.cw + LIB_ROW_H; }
        else if (R.k === 'ra') { top = L.ra; bottom = L.ra + LIB_ROW_RA_H; }
        else if (R.k === 'chips') { top = L.all; bottom = L.grid + LIB_CELL_H; }
        else { top = R.r === 0 ? L.all : L.grid + R.r * LIB_CELL_H - 20; bottom = L.grid + (R.r + 1) * LIB_CELL_H; }
        // a row that isn't fully visible is brought in with its top at the top: no half rows above it
        if (top < lib.scrollY || bottom > lib.scrollY + libAreaH()) { lib.scrollY = top; }
        lib.scrollY = Math.max(0, lib.scrollY);
        var track = $('libTrack');
        if (track) { track.style.transform = 'translate3d(0,' + (-lib.scrollY) + 'px,0)'; }
        $('libArea').className = lib.scrollY > 0 ? 'fade-t' : '';
        each(['cw', 'ra'], function (k) {
            var strip = document.querySelector('#lib' + k.toUpperCase() + ' .lstrip');
            if (!strip) { return; }
            if (R.k === k) {
                var w = k === 'cw' ? LIB_WIDE_W : LIB_CELL_W, x = lib.col * w;
                if (x - lib.stripX[k] < 0) { lib.stripX[k] = x; }
                else if (x + w - lib.stripX[k] > LIB_STRIP_W) { lib.stripX[k] = x + w - LIB_STRIP_W; }
            }
            strip.style.transform = 'translate3d(' + (-lib.stripX[k]) + 'px,0,0)';
        });
        libRenderGrid(false);
    }

    // A–Z rail: shows where you are in the alphabet while moving through the grid.
    function libRail() {
        var rail = $('libRail');
        if (!rail) { return; }
        var R = libRows()[lib.row], it = page === P_LIB && R && R.k === 'grid' ? libItemAt(lib.row, lib.col) : null;
        if (lib.sort !== 'name' || !R || R.k !== 'grid') { rail.className = ''; return; }
        var cur = libLetter(it), html = '';
        each('#ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), function (c) { html += '<i' + (c === cur ? ' class="on"' : '') + '>' + c + '</i>'; });
        rail.innerHTML = html;
        rail.className = 'show';
    }

    function libLetter(it) {
        var c = it ? String(it.SortName || it.Name || '').charAt(0).toUpperCase() : '';
        return /[A-Z]/.test(c) ? c : c ? '#' : '';
    }

    // Where the focus goes when the data changes: the same row kind if it still exists.
    function libKeepFocus() {
        var rows = libRows();
        if (lib.row >= rows.length) { lib.row = 0; }
        lib.col = Math.min(lib.col, Math.max(0, (rows[lib.row] || { n: 1 }).n - 1));
    }

    // ---------------------------------------------------- keys

    function libScreenX(row, col) {
        var R = libRows()[row];
        if (!R) { return 0; }
        if (R.k === 'cw') { return col * LIB_WIDE_W - lib.stripX.cw + 200; }
        if (R.k === 'ra') { return col * LIB_CELL_W - lib.stripX.ra + 100; }
        if (R.k === 'chips' || R.k === 'type') { var el = libEl(row, col); return el ? el.offsetLeft + el.offsetWidth / 2 : 0; }
        return col * LIB_CELL_W + 100;
    }

    function libMoveRow(dir) {
        var rows = libRows(), to = lib.row + dir;
        if (to < 0) { toTabs(); return; }
        if (to >= rows.length) { return; }
        var x = libScreenX(lib.row, lib.col), best = 0, bestD = 1e9;
        for (var c = 0; c < rows[to].n; c++) {
            var d = Math.abs(libScreenX(to, c) - x);
            if (d < bestD) { bestD = d; best = c; }
        }
        lib.row = to;
        lib.col = best;
        if (rows[to].k === 'chips') {            // entering the chips: land on the current sort
            for (c = 0; c < LIB_SORTS.length; c++) { if (LIB_SORTS[c][0] === lib.sort) { lib.col = c; } }
        } else if (rows[to].k === 'type') {      // and on the filter in use
            lib.col = libTypeIndex();
        }
        libScroll();
        libApplyFocus();
    }

    function libMoveCol(dir) {
        var R = libRows()[lib.row];
        if (!R) { return; }
        if (dir < 0 && lib.col === 0) { toEdge('l'); libApplyFocus(); return; }
        if (dir > 0 && lib.col >= R.n - 1) { toEdge('r'); libApplyFocus(); return; }   // a next page, if Library isn't last
        lib.col += dir;
        libScroll();
        libApplyFocus();
    }

    // CH + / CH -: the next / previous letter when sorted A to Z, otherwise three rows at a time.
    function libJump(dir) {
        var rows = libRows(), R = rows[lib.row];
        if (!R || R.k !== 'grid') {
            if (dir > 0) { for (var i = lib.row; i < rows.length; i++) { if (rows[i].k === 'grid') { lib.row = i; lib.col = 0; libScroll(); libApplyFocus(); return; } } }
            return;
        }
        if (lib.sort !== 'name') {
            var firstGrid = rows.length - Math.ceil(lib.total / LIB_COLS);
            lib.row = Math.max(firstGrid, Math.min(rows.length - 1, lib.row + dir * 3));
            libKeepFocus(); libScroll(); libApplyFocus();
            return;
        }
        var letters = '#ABCDEFGHIJKLMNOPQRSTUVWXYZ', cur = libLetter(libItemAt(lib.row, lib.col)) || 'A';
        var idx = letters.indexOf(cur) + dir;
        if (idx < 0 || idx >= letters.length) { return; }
        var target = letters.charAt(idx), gen = lib.gen;
        var q = libSortQuery();
        q.limit = 0;
        q.nameLessThan = target === '#' ? '0' : target;
        jfItems(q).then(function (res) {
            if (gen !== lib.gen) { return; }
            var n = Math.min(Math.max(0, lib.total - 1), (res && res.TotalRecordCount) || 0);
            var firstGridRow = libRows().length - Math.ceil(lib.total / LIB_COLS);
            lib.row = firstGridRow + Math.floor(n / LIB_COLS);
            lib.col = n % LIB_COLS;
            libScroll();
            libFetchPage(n, gen).then(function () { if (gen === lib.gen) { libRenderGrid(true); libApplyFocus(); } });
            libApplyFocus();
        }, function () { /* stay */ });
    }

    function onLibKey(k) {
        if (lib.detail) { return onDetailKey(k); }
        if (!lib.loadedAt) {
            if (k === KEY.LEFT) { toEdge('l'); return true; }
            if (k === KEY.RIGHT) { toEdge('r'); return true; }
            if (k === KEY.UP) { toTabs(); return true; }
            if (isBack(k)) { showPage(startPage()); return true; }
            return k === KEY.DOWN || k === KEY.ENTER;
        }
        var R = libRows()[lib.row];
        if (k === KEY.LEFT) { libMoveCol(-1); }
        else if (k === KEY.RIGHT) { libMoveCol(1); }
        else if (k === KEY.UP) { libMoveRow(-1); }
        else if (k === KEY.DOWN) { libMoveRow(1); }
        else if (k === KEY.CH_UP || k === KEY.PAGE_UP) { libJump(1); }
        else if (k === KEY.CH_DOWN || k === KEY.PAGE_DOWN) { libJump(-1); }
        else if (k === KEY.ENTER) {
            if (R && R.k === 'type') { libSetType(LIB_TYPES[lib.col][0]); }
            else if (R && R.k === 'chips') { libSetSort(LIB_SORTS[lib.col][0]); }
            else { var it = libItemAt(lib.row, lib.col); if (it) { libOpenDetail(it); } }
        } else if (isBack(k)) { showPage(startPage()); }
        else { return false; }
        return true;
    }

    // ---------------------------------------------------- details

    function libStreams(it) {
        var s = it.MediaSources && it.MediaSources[0], out = { video: null, audio: [], subs: [] };
        each((s && s.MediaStreams) || [], function (m) {
            if (m.Type === 'Video' && !out.video) { out.video = m; }
            else if (m.Type === 'Audio') { out.audio.push(m); }
            else if (m.Type === 'Subtitle') { out.subs.push(m); }
        });
        return out;
    }

    function libLang(code) {
        var L = { eng: 'English', dut: 'Dutch', nld: 'Dutch', ger: 'German', deu: 'German', fre: 'French', fra: 'French', spa: 'Spanish',
                  ita: 'Italian', por: 'Portuguese', jpn: 'Japanese', kor: 'Korean', chi: 'Chinese', zho: 'Chinese', gre: 'Greek', ell: 'Greek',
                  swe: 'Swedish', dan: 'Danish', nor: 'Norwegian', fin: 'Finnish', pol: 'Polish', rus: 'Russian', tur: 'Turkish' };
        return L[String(code || '').toLowerCase()] || (code ? String(code).toUpperCase() : '');
    }

    function libCodec(c) {
        var n = { hevc: 'HEVC', h264: 'H.264', av1: 'AV1', vp9: 'VP9', mpeg2video: 'MPEG-2', ac3: 'AC3', eac3: 'E-AC3', dts: 'DTS', dca: 'DTS',
                  truehd: 'TrueHD', aac: 'AAC', mp3: 'MP3', flac: 'FLAC', opus: 'Opus' };
        return n[String(c || '').toLowerCase()] || String(c || '').toUpperCase();
    }

    function libAudioLabel(a) { return a ? [libLang(a.Language), libCodec(a.Codec), a.Channels ? (a.Channels === 6 ? '5.1' : a.Channels === 8 ? '7.1' : a.Channels + 'ch') : ''].join(' ').replace(/\s+/g, ' ').trim() : ''; }
    function libSubLabel(s) { return s ? (libLang(s.Language) || s.DisplayTitle || 'Subtitles') + (s.IsForced ? ' (forced)' : '') : 'Off'; }

    // Defaults from the user's Jellyfin profile: preferred audio language, subtitle mode and language.
    function libDefaultTracks(st) {
        var u = jf.userCfg || {}, a = 0, s = -1, i;
        for (i = 0; i < st.audio.length; i++) { if (st.audio[i].IsDefault) { a = i; } }
        if (u.AudioLanguagePreference) { for (i = 0; i < st.audio.length; i++) { if (st.audio[i].Language === u.AudioLanguagePreference) { a = i; break; } } }
        var mode = u.SubtitleMode || 'Default';
        if (mode === 'Always' || mode === 'Smart') {
            for (i = 0; i < st.subs.length; i++) { if (!u.SubtitleLanguagePreference || st.subs[i].Language === u.SubtitleLanguagePreference) { s = i; break; } }
        } else if (mode !== 'None') {
            for (i = 0; i < st.subs.length; i++) { if (st.subs[i].IsForced || st.subs[i].IsDefault) { s = i; break; } }
        }
        return { audio: a, sub: s };
    }

    // "S2 E5"; specials (season 0) show just "E3".
    function libSeriesLabel(it) {
        if (!it) { return ''; }
        var s = it.ParentIndexNumber, e = it.IndexNumber, out = '';
        if (s !== undefined && s !== null && s > 0) { out += 'S' + s; }
        if (e !== undefined && e !== null) { out += (out ? ' ' : '') + 'E' + e; }
        return out;
    }

    // The episode "Play" lands on: what you were watching, else the next one you haven't seen.
    function libNextEpisode(d) {
        if (d.series && d.series.next) { return d.series.next; }
        var eps = (d.series && d.series.eps) || [], i, u;
        for (i = 0; i < eps.length; i++) {
            u = eps[i].UserData || {};
            if (u.PlaybackPositionTicks > 0 && !u.Played) { return eps[i]; }
        }
        for (i = 0; i < eps.length; i++) { if (!(eps[i].UserData || {}).Played) { return eps[i]; } }
        return eps[0] || null;
    }

    // 10 minutes or less left of an episode that was actually started.
    function libAlmostDone(ep) {
        var u = (ep && ep.UserData) || {};
        return u.PlaybackPositionTicks > 0 && ep.RunTimeTicks > 0 &&
            ep.RunTimeTicks - u.PlaybackPositionTicks <= 10 * 60 * JF_TICKS;
    }

    // Plays one episode straight away; the player negotiates the tracks like it does for a film.
    function libPlayEpisode(ep) {
        jfItem(ep.Id).then(function (full) {
            if (!libStreams(full).video) { toast('This episode has no video this TV can play', 6000); return; }
            var t = libDefaultTracks(libStreams(full)), u = full.UserData || {};
            vpOpen(full, { start: (u.PlaybackPositionTicks || 0) / JF_TICKS, audio: t.audio, sub: t.sub });
        }, function () { toast('Jellyfin did not answer for this episode', 6000); });
    }

    // A series opens on its episode list: a chip per season, a card per episode.
    function libOpenSeries(d, keep) {
        var want = keep && keep.si !== undefined ? keep.si : -1;
        d.series = { seasons: [], si: Math.max(0, want), eps: [], cache: {}, loading: true, error: '', next: null };
        libRenderDetail();
        jfItem(d.item.Id).then(function (full) {
            if (lib.detail !== d) { return; }
            d.full = full;
            libRenderDetail();
        }, function () { /* the card already carries enough to draw the page */ });
        var next = jfNextUp(d.item.Id).then(function (r) { return (r && r.Items && r.Items[0]) || null; },
                                            function () { return null; });    // no Next up: the season rule below decides
        Promise.all([jfSeasons(d.item.Id), next]).then(function (res) {
            if (lib.detail !== d) { return; }
            var seasons = (res[0] && res[0].Items) || [], nx = res[1], i, pick = -1;
            d.series.seasons = seasons;
            d.series.next = nx;
            if (want >= 0) { pick = Math.min(want, seasons.length - 1); }
            for (i = 0; pick < 0 && nx && i < seasons.length; i++) {
                if (seasons[i].Id === nx.SeasonId || (nx.SeasonId === undefined && seasons[i].IndexNumber === nx.ParentIndexNumber)) { pick = i; }
            }
            for (i = 0; pick < 0 && i < seasons.length; i++) { if (seasons[i].IndexNumber !== 0) { pick = i; } }
            d.series.si = Math.max(0, pick);
            libSeriesEps(d);
        }, function (e) {
            if (lib.detail !== d) { return; }
            d.series.loading = false;
            d.series.error = 'Could not load the episodes (' + e.message + ')';
            libRenderDetail();
        });
    }

    // One season's episodes, fetched once and kept while the details view is open.
    function libSeriesEps(d) {
        var s = d.series, season = s.seasons[s.si];
        s.error = '';
        if (!season) { s.loading = false; s.eps = []; libRenderDetail(); return; }
        if (s.cache[season.Id]) { s.loading = false; s.eps = s.cache[season.Id]; libRenderDetail(); return; }
        s.loading = true;
        s.eps = [];
        libRenderDetail();
        jfEpisodes(d.item.Id, season.Id).then(function (r) {
            if (lib.detail !== d || s.seasons[s.si] !== season) { return; }
            s.cache[season.Id] = (r && r.Items) || [];
            s.loading = false;
            s.eps = s.cache[season.Id];
            libRenderDetail();
        }, function (e) {
            if (lib.detail !== d || s.seasons[s.si] !== season) { return; }
            s.loading = false;
            s.error = 'Jellyfin did not answer (' + e.message + ')';
            libRenderDetail();
        });
    }

    // keep: { audio, sub, full, si } when coming back from the player
    function libOpenDetail(base, keep) {
        var d = { item: base, full: (keep && keep.full) || null, similar: [], row: 0, col: 0, audio: 0, sub: -1, play: null, checks: 0,
                  series: null };
        if (keep && d.full) { d.audio = keep.audio; d.sub = keep.sub; }
        lib.detail = d;                          // every callback below checks it's still this details view
        if (base.Type === 'Series') { libOpenSeries(d, keep); libApplyFocus(); return; }
        libRenderDetail();
        jfItem(base.Id).then(function (full) {
            if (lib.detail !== d) { return; }
            d.full = full;
            if (keep) { d.audio = keep.audio; d.sub = keep.sub; }
            else { var t = libDefaultTracks(libStreams(full)); d.audio = t.audio; d.sub = t.sub; }
            libRenderDetail();
            libCheckPlay(d);
        }, function (e) { if (lib.detail === d) { d.error = e.message; libRenderDetail(); } });
        jfSimilar(base.Id, 12).then(function (r) {
            if (lib.detail !== d) { return; }
            d.similar = (r && r.Items) || [];
            libRenderDetail();
        }, function () { /* the row just stays empty */ });
        // An episode opened on its own (from Continue Watching) still knows what follows it.
        if (base.Type === 'Episode' && base.SeriesId) {
            jfEpisodeAfter(base.SeriesId, base.Id).then(function (r) {
                if (lib.detail !== d) { return; }
                d.next = (r && r.Items && r.Items[1]) || null;
                libRenderDetail();
            }, function () { /* the button just stays off */ });
        }
        libApplyFocus();
    }

    // How this title plays with the chosen tracks (a DTS track or picture subtitles can change it).
    function libCheckPlay(d) {
        var st = libStreams(d.full), a = st.audio[d.audio], s = d.sub >= 0 ? st.subs[d.sub] : null, n = ++d.checks;
        var burn = !!s && !vpIsText(s);
        d.play = null;
        libRenderDetail();
        jfPlaybackInfo(d.full.Id, { audioIndex: a ? a.Index : undefined, subtitleIndex: burn ? s.Index : -1 }).then(function (info) {
            if (lib.detail !== d || n !== d.checks) { return; }
            try { d.play = { ok: true, label: jfResolve(d.full.Id, info).label }; }
            catch (e) { d.play = { ok: false, code: e.code, label: e.code === 'needs-video' ? 'Needs video conversion' : 'Can\'t play here', msg: e.message }; }
            libRenderDetail();
        }, function () { if (lib.detail === d && n === d.checks) { d.play = { ok: false, label: 'Check failed' }; libRenderDetail(); } });
    }

    function libDetailButtons(d) {
        var it = d.full || d.item, u = it.UserData || {}, b = [];
        if (d.series) {                          // a series plays an episode, so it offers the next one
            var next = libNextEpisode(d);
            if (next) {
                var nu = next.UserData || {};
                b.push({ k: 'next', html: '<span class="ic">&#9654;</span>' + (nu.PlaybackPositionTicks > 0 ? 'Resume' : 'Play') +
                    '<small>' + esc((libSeriesLabel(next) || '') + ' ' + (next.Name || '')) + '</small>' });
            } else if (d.series.loading) {      // a stand-in, so the focus starts here and stays when Play arrives
                b.push({ k: 'wait', html: '<span class="ic">&#9654;</span>Play<small>Loading...</small>' });
            }
            return b;
        }
        if (u.PlaybackPositionTicks > 0) { b.push({ k: 'resume', html: '<span class="ic">&#9654;</span>Resume<small>from ' + libClock(u.PlaybackPositionTicks) + '</small>' }); }
        // An episode that is nearly over offers the one after it, as a series page does.
        if (it.Type === 'Episode' && d.next && libAlmostDone(it)) {
            b.push({ k: 'after', html: '<span class="ic">&#9654;</span>Play next<small>' + esc((libSeriesLabel(d.next) || '') + ' ' + (d.next.Name || '')) + '</small>' });
        }
        b.push({ k: 'play', html: u.PlaybackPositionTicks > 0 ? '<span class="ic">&#8634;</span>Play from start' : '<span class="ic">&#9654;</span>Play' });
        if (d.full) {
            var st = libStreams(d.full);
            if (st.audio.length) { b.push({ k: 'audio', html: 'Audio<small>' + esc(libAudioLabel(st.audio[d.audio])) + '</small>' }); }
            b.push({ k: 'subs', html: 'Subtitles<small>' + esc(d.sub < 0 ? 'Off' : libSubLabel(st.subs[d.sub])) + '</small>' });
        }
        return b;
    }

    // The rows of the details view, top to bottom: buttons, seasons (if more than one), episodes, similar titles.
    function libDetailRows(d) {
        var rows = [{ k: 'btn', n: libDetailButtons(d).length }];
        if (d.series) {
            if (d.series.seasons.length > 1) { rows.push({ k: 'season', n: d.series.seasons.length }); }
            rows.push({ k: 'ep', n: d.series.eps.length });
        }
        if (!d.series && d.similar.length) { rows.push({ k: 'sim', n: d.similar.length }); }
        return rows;
    }

    function libDetailRow(d, kind) {
        var rows = libDetailRows(d), i;
        for (i = 0; i < rows.length; i++) { if (rows[i].k === kind) { return i; } }
        return -1;
    }

    // Keeps the highlighted row and column on something that exists (a row can be empty while it loads).
    function libDetailClamp(d) {
        var rows = libDetailRows(d), guard = 0;
        if (d.row >= rows.length) { d.row = rows.length - 1; }
        if (d.row < 0) { d.row = 0; }
        while (rows[d.row] && rows[d.row].n === 0 && guard++ < rows.length) { d.row = (d.row + 1) % rows.length; }
        d.col = Math.min(d.col, Math.max(0, (rows[d.row] || { n: 1 }).n - 1));
    }

    function libClock(ticks) {
        var s = Math.round((ticks || 0) / JF_TICKS), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
        return (h ? h + ':' + pad(m) : m) + ':' + pad(x);
    }

    function libRenderDetail() {
        var box = $('libDetail'), d = lib.detail;
        if (!box) { return; }
        if (!d) { box.className = ''; box.innerHTML = ''; return; }
        libDetailClamp(d);
        var rowOf = { btn: libDetailRow(d, 'btn'), season: libDetailRow(d, 'season'), ep: libDetailRow(d, 'ep'), sim: libDetailRow(d, 'sim') };
        var it = d.full || d.item, u = it.UserData || {}, st = d.full ? libStreams(d.full) : { video: null, audio: [], subs: [] };
        var back = jfImage(it, { type: 'Backdrop', width: 1920, height: 1080, quality: 80 }) || jfImage(it, { width: 1920, quality: 80 });
        var meta = [], badges = [], v = st.video;
        if (it.ProductionYear) { meta.push(esc(it.ProductionYear)); }
        if (it.RunTimeTicks && !d.series) { meta.push(libRuntime(it.RunTimeTicks)); }
        if (it.OfficialRating) { meta.push('<span class="rate">' + esc(it.OfficialRating) + '</span>'); }
        if (it.CommunityRating) { meta.push('<span class="rstar">&#9733; ' + (Math.round(it.CommunityRating * 10) / 10) + '</span>'); }
        if (it.RunTimeTicks && !d.series) { meta.push('Ends at ' + hhmm(new Date(Date.now() + ((it.RunTimeTicks || 0) - (u.PlaybackPositionTicks || 0)) / JF_TICKS * 1000))); }
        if (v) {
            badges.push(v.Width >= 3800 ? '4K' : v.Height >= 1000 || v.Width >= 1900 ? '1080p' : v.Height >= 700 ? '720p' : (v.Height || '?') + 'p');
            badges.push(libCodec(v.Codec));
            if (v.VideoRange && v.VideoRange !== 'SDR') { badges.push(esc(v.VideoRangeType || v.VideoRange)); }
        }
        if (st.audio.length) { badges.push(esc(libAudioLabel(st.audio[d.audio]).replace(/^\S+ /, ''))); }
        if (st.subs.length) {
            var langs = [];
            each(st.subs, function (s) { var l = libLang(s.Language); if (l && langs.indexOf(l) < 0) { langs.push(l); } });
            badges.push(esc(langs.slice(0, 3).join(', ') + ' subs'));
        }
        var html = '<div class="dback" style="' + (back ? 'background-image:url(' + back + ')' : '') + '"></div><div class="dshade"></div><div class="det">' +
            '<h1>' + esc(it.Name || '') + '</h1><div class="meta">' + meta.map(function (m) { return '<span>' + m + '</span>'; }).join('') + '</div>' +
            (it.Genres && it.Genres.length ? '<div class="genres">' + esc(it.Genres.slice(0, 4).join(' · ')) + '</div>' : '') +
            '<div class="ov">' + esc(it.Overview || '') + '</div><div class="badges">';
        each(badges, function (b) { html += '<span class="badge">' + b + '</span>'; });
        if (d.play) { html += '<span class="badge ' + (d.play.ok ? 'ok' : 'warn') + '">' + esc(d.play.label) + '</span>'; }
        else if (d.full && !d.series) { html += '<span class="badge">Checking...</span>'; }
        html += '</div>';
        if (d.play && !d.play.ok && d.play.msg) { html += '<div class="dwarn">' + esc(d.play.msg) + '</div>'; }
        html += '<div class="btns">';
        each(libDetailButtons(d), function (b, i) { html += '<div class="btn' + (d.row === rowOf.btn && d.col === i ? ' focused' : '') + '">' + b.html + '</div>'; });
        html += '</div>';
        if (d.series) {
            var se = d.series, i2, e2, u2, img2;
            if (se.seasons.length > 1) {
                html += '<div class="lchips" style="margin-top:24px">';
                for (i2 = 0; i2 < se.seasons.length; i2++) {
                    html += '<span class="lchip' + (i2 === se.si ? ' on' : '') + (d.row === rowOf.season && d.col === i2 ? ' focused' : '') + '">' +
                        esc(se.seasons[i2].Name || ('Season ' + (se.seasons[i2].IndexNumber === undefined ? i2 + 1 : se.seasons[i2].IndexNumber))) + '</span>';
                }
                html += '</div>';
            }
            html += '<div class="lrow" style="position:static;left:0;width:' + LIB_EP_VIEW_W + 'px;height:auto;padding-left:0;margin-top:24px;overflow:visible">' +
                '<h3>' + esc(se.loading ? 'Loading episodes...' : se.error ? se.error :
                    (se.eps.length ? se.eps.length + (se.eps.length === 1 ? ' episode' : ' episodes') : 'No episodes here yet')) + '</h3>' +
                // The window that clips and the track that scrolls are two elements: moving the
                // window itself carried the whole row off screen along with the cards.
                '<div class="epclip" style="width:' + (LIB_EP_VIEW_W + 24) + 'px;overflow:hidden;padding:12px;margin:-12px 0 0 -12px;box-sizing:border-box">' +
                '<div class="lstrip" style="width:' + (se.eps.length ? se.eps.length * LIB_EP_STEP - (LIB_EP_STEP - LIB_EP_CARD_W) : 0) + 'px">';
            for (i2 = 0; i2 < se.eps.length; i2++) {
                e2 = se.eps[i2];
                u2 = e2.UserData || {};
                img2 = jfImage(e2, { type: 'Primary', width: 300, height: 169 }) || jfImage(e2, { type: 'Thumb', width: 300, height: 169 });
                html += '<div class="lcard' + (d.row === rowOf.ep && d.col === i2 ? ' focused' : '') + '" style="width:300px">' +
                    '<div class="art" style="width:300px;height:169px;border-radius:14px;overflow:hidden;' + (img2 ? 'background-image:url(' + img2 + ')' : '') + '">' +
                    (u2.Played ? '<span class="tick">&#10003;</span>' : '') +
                    (u2.PlaybackPositionTicks > 0 ? '<div class="pbar"><b style="width:' + libPct(e2) + '%"></b></div>' : '') +
                    (img2 ? '' : '<span class="noart">' + esc(libSeriesLabel(e2)) + '</span>') + '</div>' +
                    '<div class="nm">' + esc((libSeriesLabel(e2) ? libSeriesLabel(e2) + ' · ' : '') + (e2.Name || '')) + '</div>' +
                    '<div class="sub">' + esc(libRuntime(e2.RunTimeTicks)) + '</div></div>';
            }
            html += '</div></div></div>';
        }
        if (u.PlaybackPositionTicks > 0) { html += '<div class="resbar"><b style="width:' + libPct(it) + '%"></b></div>'; }
        html += '</div>';
        if (!d.series && d.similar.length) {
            html += '<div class="dsim"><h3>More like this</h3><div class="lstrip">';
            each(d.similar, function (s, i) {
                var img = jfImage(s, { width: 150, height: 225 });
                html += '<div class="lcard small' + (d.row === rowOf.sim && d.col === i ? ' focused' : '') + '"><div class="art" style="' + (img ? 'background-image:url(' + img + ')' : '') + '"></div></div>';
            });
            html += '</div></div>';
        }
        if (d.error) { html += '<div class="empty">' + esc(d.error) + '</div>'; }
        box.innerHTML = html;
        box.className = 'open';
        var strip = box.querySelector('.dsim .lstrip');
        if (strip && d.row === rowOf.sim) { strip.style.transform = 'translate3d(' + (-Math.max(0, d.col - 8) * 172) + 'px,0,0)'; }
        var eps = box.querySelector('.epclip .lstrip');
        if (eps && d.series) {
            // Scroll the track inside the fixed window and stop at the end of the row. The 26px
            // keeps a focused card's ring clear of the clip edge when the last one is selected.
            var total = d.series.eps.length * LIB_EP_STEP - (LIB_EP_STEP - LIB_EP_CARD_W);
            var x = d.row === rowOf.ep ? Math.min(Math.max(0, d.col - 1) * LIB_EP_STEP, Math.max(0, total - LIB_EP_VIEW_W + 26)) : 0;
            eps.style.transform = 'translate3d(' + (-x) + 'px,0,0)';
        }
    }

    function libCloseDetail() {
        lib.detail = null;
        libRenderDetail();
        applyFocus();                            // also brings the page arrows back
    }

    function onDetailKey(k) {
        var d = lib.detail, rows = libDetailRows(d), R = rows[d.row] || rows[0];
        if (k === KEY.LEFT) { if (d.col > 0) { d.col--; } }
        else if (k === KEY.RIGHT) { if (d.col < R.n - 1) { d.col++; } }
        else if (k === KEY.DOWN) { if (d.row < rows.length - 1) { d.row++; d.col = 0; } }
        else if (k === KEY.UP) { if (d.row > 0) { d.row--; d.col = 0; } }
        else if (isBack(k)) { libCloseDetail(); return true; }
        else if (k === KEY.ENTER) {
            if (R.k === 'sim') { libOpenDetail(d.similar[d.col]); return true; }
            if (R.k === 'season') { d.series.si = d.col; d.series.eps = []; libSeriesEps(d); return true; }
            if (R.k === 'ep') { if (d.series.eps[d.col]) { libPlayEpisode(d.series.eps[d.col]); } return true; }
            var b = libDetailButtons(d)[d.col], st = d.full && !d.series ? libStreams(d.full) : null;
            if (b.k === 'audio' && st) { trkOpen(st, d.audio, d.sub, 0, libPickTrack); return true; }
            else if (b.k === 'subs' && st) { trkOpen(st, d.audio, d.sub, 1, libPickTrack); return true; }
            else if (b.k === 'next' && d.series) { var nx = libNextEpisode(d); if (nx) { libPlayEpisode(nx); } return true; }
            else if (b.k === 'after' && d.next) { libPlayEpisode(d.next); return true; }
            else if (b.k === 'resume' || b.k === 'play') { libPlay(d, b.k === 'resume'); return true; }
        } else { return false; }
        libRenderDetail();
        return true;
    }

    // ---------------------------------------------------- audio and subtitle picker
    //
    // Two lists side by side, used by the details view and by the player (Up).

    var trk = { open: false, col: 0, rows: [0, 0], st: null, audio: 0, sub: -1, done: null };
    var TRK_ROW_H = 62, TRK_ROWS = 9;

    function trkOpen(st, audio, sub, col, done) {
        trk.open = true;
        trk.st = st;
        trk.audio = audio;
        trk.sub = sub;
        trk.done = done;
        trk.col = col === 1 || !st.audio.length ? 1 : 0;
        trk.rows = [Math.max(0, audio), sub + 1];
        trkRender();
    }

    function trkClose() {
        trk.open = false;
        trk.done = null;
        trkRender();
    }

    function trkSubNote(s) {
        if (vpIsText(s)) { return s.IsExternal ? 'file' : ''; }
        return cfg.jfConvert === 'av' ? 'picture, converted' : 'picture, needs video conversion';
    }

    function trkRender() {
        var el = $('trk');
        vpClass();                                // the player hides its subtitles while you pick
        if (!trk.open) { el.hidden = true; el.innerHTML = ''; return; }
        function list(c, rows) {
            var off = Math.max(0, trk.rows[c] - (TRK_ROWS - 1)) * TRK_ROW_H, h = '<div class="tlist"><ul style="transform:translate3d(0,' + (-off) + 'px,0)">';
            each(rows, function (r, i) {
                h += '<li class="' + (r.cur ? 'cur' : '') + (trk.rows[c] === i ? ' focused' : '') + '">' + esc(r.label) +
                    (r.note ? '<small>' + esc(r.note) + '</small>' : '') + '</li>';
            });
            return h + '</ul></div>';
        }
        var a = [], s = [{ label: 'Off', cur: trk.sub < 0 }];
        each(trk.st.audio, function (x, i) { a.push({ label: libAudioLabel(x) || 'Track ' + (i + 1), note: x.Title || '', cur: trk.audio === i }); });
        each(trk.st.subs, function (x, i) { s.push({ label: libSubLabel(x), note: trkSubNote(x), cur: trk.sub === i }); });
        el.innerHTML = '<div class="tpanel">' +
            '<div class="tcol' + (trk.col === 0 ? ' on' : '') + '"><h3>Audio</h3>' + (a.length ? list(0, a) : '<p class="tnone">No audio tracks</p>') + '</div>' +
            '<div class="tcol' + (trk.col === 1 ? ' on' : '') + '"><h3>Subtitles</h3>' + list(1, s) + '</div>' +
            '<p class="thint">Up / Down to choose &middot; Left / Right for audio or subtitles &middot; OK to pick &middot; Back to close</p></div>';
        el.hidden = false;
    }

    function trkKey(k) {
        var n = trk.col === 0 ? trk.st.audio.length : trk.st.subs.length + 1;
        if (k === KEY.UP) { trk.rows[trk.col] = Math.max(0, trk.rows[trk.col] - 1); }
        else if (k === KEY.DOWN) { trk.rows[trk.col] = Math.min(n - 1, trk.rows[trk.col] + 1); }
        else if (k === KEY.LEFT) { if (trk.st.audio.length) { trk.col = 0; } }
        else if (k === KEY.RIGHT) { trk.col = 1; }
        else if (k === KEY.ENTER) {
            var done = trk.done, c = trk.col, r = trk.rows[c];
            trkClose();
            if (done) { done(c === 0 ? 'a' : 's', c === 0 ? r : r - 1); }
            return true;
        } else if (isBack(k) || k === KEY.EXIT || k === KEY.STOP) {
            var after = trk.done;
            trkClose();
            if (after) { after(null, null); }
            return true;
        } else { return true; }            // everything else is swallowed while the picker is open
        trkRender();
        return true;
    }

    // ------------------------------------------------------------------ Jellyfin player
    //
    // Plays a Library title full screen: Samsung's AVPlay on the TV (MKV, HEVC, HDR, Dolby ...),
    // a plain video element anywhere else. Text subtitles are drawn by Haven; picture subtitles
    // are burned in by the server (a video conversion). Progress goes to Jellyfin every 10 s, on
    // pause, seek and stop, so Resume is current here and in every other Jellyfin app.

    var vp = { plain: null, source: null, item: null, streams: null, ctx: null, engine: null, tok: 0, started: false, paused: false, buffering: false,
               osd: false, pos: 0, at: 0, dur: 0, audio: 0, sub: -1, burn: false, subs: null, subKey: '', subTok: 0, subHtml: '',
               seek: null, seeking: false, seekTimer: null, seekN: 0, seekAt: 0, osdTimer: null, tick: null, awake: null,
               lastReport: 0, lastSec: -1, note: '', triedConvert: false, triedResume: false, tip: '' };

    var VP_TEXT_SUBS = /^(subrip|srt|ass|ssa|vtt|webvtt|mov_text|text|sami|smi|microdvd|ttml)$/i;
    var VP_BAR_W = 1700;

    function vpIsText(s) {
        if (!s) { return false; }
        if (s.IsTextSubtitleStream === true || s.IsTextSubtitleStream === false) { return s.IsTextSubtitleStream; }
        return VP_TEXT_SUBS.test(s.Codec || '');
    }

    // AVPlay draws on a video plane behind the page through this one <object>; the camera player
    // and this player each move it into their own screen.
    function avObject(host) {
        var o = $('avplayer');
        if (!o) {
            o = document.createElement('object');
            o.id = 'avplayer';
            o.type = 'application/avplayer';
        }
        if (o.parentNode !== host) { host.insertBefore(o, host.firstChild); }
        return o;
    }

    var VP_ENGINES = {
        avplay: {
            name: 'AVPlay',
            ok: function () { return !!(window.webapis && window.webapis.avplay); },
            open: function (url, o, cb) {
                var av = window.webapis.avplay;
                avObject($('vid'));
                setAvplayMode(true);
                try {
                    av.open(url);
                    av.setDisplayRect(0, 0, 1920, 1080);
                    try { av.setDisplayMethod('PLAYER_DISPLAY_MODE_LETTER_BOX'); } catch (e1) { /* older firmware: letterbox anyway */ }
                    if (o.uhd) { try { av.setStreamingProperty('SET_MODE_4K', 'TRUE'); } catch (e2) { /* not needed for this stream */ } }
                    av.setListener({
                        onbufferingstart: function () { cb.buffering(true); },
                        onbufferingprogress: function () {},
                        onbufferingcomplete: function () { cb.buffering(false); },
                        onstreamcompleted: function () { cb.ended(); },
                        oncurrentplaytime: function () {},
                        onevent: function () {},
                        onsubtitlechange: function () {},
                        ondrmevent: function () {},
                        onerror: function (e) { cb.error(String(e || 'player error')); }
                    });
                    av.prepareAsync(function () {
                        if (o.audioTrack >= 0) { VP_ENGINES.avplay.selectAudio(o.audioTrack); }
                        var went = false;
                        function go() {
                            if (went) { return; }
                            went = true;
                            try { av.play(); cb.ready(); } catch (e) { cb.error(e.message || String(e)); }
                        }
                        if (o.start > 1) {
                            try { av.seekTo(Math.round(o.start * 1000), go, go); }
                            catch (e3) {                     // this firmware can't seek before playing
                                go();
                                try { av.seekTo(Math.round(o.start * 1000)); } catch (e4) { /* starts from the beginning */ }
                            }
                        } else { go(); }
                    }, function (e) { cb.error('could not open the stream (' + ((e && (e.name || e.message)) || e) + ')'); });
                } catch (e) {
                    cb.error(e.message || String(e));
                }
            },
            play: function () { window.webapis.avplay.play(); },
            pause: function () { window.webapis.avplay.pause(); },
            seek: function (sec, done) {
                try { window.webapis.avplay.seekTo(Math.round(sec * 1000), done, done); } catch (e) { done(); }
            },
            time: function () { try { return window.webapis.avplay.getCurrentTime() / 1000; } catch (e) { return 0; } },
            duration: function () { try { return window.webapis.avplay.getDuration() / 1000; } catch (e) { return 0; } },
            audioTracks: function () {
                var out = [];
                try { each(window.webapis.avplay.getTotalTrackInfo() || [], function (t) { if (t.type === 'AUDIO') { out.push(t); } }); } catch (e) { /* not ready */ }
                out.sort(function (a, b) { return a.index - b.index; });
                return out;
            },
            // n: the n-th audio stream of the file (the same order Jellyfin lists them in)
            selectAudio: function (n) {
                var t = VP_ENGINES.avplay.audioTracks()[n];
                if (!t) { return false; }
                try { window.webapis.avplay.setSelectTrack('AUDIO', t.index); return true; } catch (e) { return false; }
            },
            stop: function () {
                var av = window.webapis && window.webapis.avplay;
                if (av) {
                    try { av.stop(); } catch (e) { /* not started */ }
                    try { av.close(); } catch (e) { /* not opened */ }
                }
                setAvplayMode(false);
            }
        },
        video: {
            name: 'video element',
            ok: function () { return true; },
            open: function (url, o, cb) {
                var v = $('vidVideo'), started = false;
                v.hidden = false;
                v.onwaiting = function () { cb.buffering(true); };
                v.onplaying = function () {
                    cb.buffering(false);
                    if (!started) { started = true; if (o.audioTrack >= 0) { VP_ENGINES.video.selectAudio(o.audioTrack); } cb.ready(); }
                };
                v.onended = function () { cb.ended(); };
                v.onerror = function () { cb.error('this ' + (H.isTV ? 'TV' : 'browser') + ' can\'t play it (video error ' + (v.error ? v.error.code : '?') + ')'); };
                v.onloadedmetadata = function () { if (o.start > 1) { try { v.currentTime = o.start; } catch (e) { /* from the start */ } } };
                v.muted = !!o.muted;
                v.src = url;
                var p = v.play();
                if (p && p.then) { p.then(null, function (e) { if (!e || e.name !== 'AbortError') { cb.error((e && (e.message || e.name)) || 'play refused'); } }); }
            },
            play: function () { var p = $('vidVideo').play(); if (p && p.then) { p.then(null, function () {}); } },
            pause: function () { $('vidVideo').pause(); },
            seek: function (sec, done) { try { $('vidVideo').currentTime = sec; } catch (e) { /* not seekable */ } done(); },
            time: function () { return $('vidVideo').currentTime || 0; },
            duration: function () { var d = $('vidVideo').duration; return isFinite(d) ? d : 0; },
            selectAudio: function (n) {
                var at = $('vidVideo').audioTracks, i;
                if (!at || !at[n]) { return false; }
                for (i = 0; i < at.length; i++) { at[i].enabled = i === n; }
                return true;
            },
            stop: function () {
                var v = $('vidVideo');
                v.onwaiting = v.onplaying = v.onended = v.onerror = v.onloadedmetadata = null;
                v.muted = false;
                try { v.pause(); } catch (e) { /* not playing */ }
                v.removeAttribute('src');
                try { v.load(); } catch (e) { /* nothing loaded */ }
                v.hidden = true;
            }
        }
    };

    function vpEngine() { return VP_ENGINES.avplay.ok() ? VP_ENGINES.avplay : VP_ENGINES.video; }

    // A video from Home Assistant's media folder (the Media page): played as it is, no Jellyfin
    // (no formats to agree, no progress reports, no tracks to pick). done(ended, failed) runs after
    // it closes. o.under: the music keeps playing and the video is muted. Samsung's player can only
    // mute the whole TV, so that video plays in the browser's video element; if it can't play
    // there, the music pauses and Samsung's player takes it, sound and all.
    function vpOpenPlain(name, url, o, done) {
        if (!o.under) { musHold('video'); }
        vpStopEngine();
        vp.tok++;
        vp.item = { Name: name, Id: '', Chapters: [] };
        vp.streams = { audio: [], subs: [], video: null };
        vp.plain = { done: done, under: !!o.under, r: null, file: o.file || '' };
        vp.audio = 0;
        vp.sub = -1;
        vp.started = vp.paused = vp.burn = vp.triedConvert = vp.triedResume = false;
        vp.ctx = null;
        vp.subs = null; vp.subKey = ''; vp.subHtml = '';
        vp.seek = null; vp.seeking = false;
        vp.pos = vp.at = 0;
        vp.dur = 0;
        vp.note = ''; vp.tip = '';
        mode = 'video';
        clearInterval(wallTimer);
        wallTimer = null;
        updateFx();
        $('vidSub').innerHTML = '';
        $('vid').hidden = false;
        vpRenderStatic();
        vpMsg('Starting ' + name + '...');
        vpShowOsd(0);
        vpScreenSaver(false);
        vpKeepAwake(true);
        vp.plain.r = { url: url, audio: 0, sub: -1, burn: false, method: 'DirectPlay', label: o.under ? 'Muted, music playing' : 'Home Assistant', mediaSourceId: '', playSessionId: '' };
        vpOpenEngine(vp.plain.r, 0);
    }

    // Under the music: is the song still moving? A TV that can't play both lets one of them stall;
    // then the music pauses for videos from here on (until Haven restarts) and this video gets its sound.
    function vpWatchMusic() {
        var a = $('musAudio'), was = a.currentTime || 0, tok = vp.tok;
        setTimeout(function () {
            if (!vp.plain || !vp.plain.under || tok !== vp.tok) { return; }
            if (mus.playing && !mus.held && !a.paused && (a.currentTime || 0) > was + 0.5) { return; }
            if (!mus.playing && !mus.held) { return; }                // the song ended or was paused meanwhile
            med.musicClash = true;
            toast('This TV can\'t play music and a video together: the music pauses for videos', 7000);
            vp.plain.under = false;
            musHold('video');
            $('vidVideo').muted = false;
        }, 3000);
    }

    // item: the full item (MediaSources, Chapters); opts: { start (s), audio, sub (indexes into libStreams lists, sub -1 = off) }
    function vpOpen(item, opts) {
        opts = opts || {};
        musHold('video');
        vpStopEngine();
        var tok = ++vp.tok;
        vp.item = item;
        vp.streams = libStreams(item);
        vp.audio = opts.audio || 0;
        vp.sub = opts.sub === undefined ? -1 : opts.sub;
        vp.started = vp.paused = vp.burn = vp.triedConvert = vp.triedResume = false;
        vp.buffering = true;
        vp.ctx = null;
        vp.subs = null; vp.subKey = ''; vp.subHtml = '';
        vp.seek = null; vp.seeking = false;
        vp.pos = vp.at = Math.max(0, opts.start || 0);
        vp.dur = (item.RunTimeTicks || 0) / JF_TICKS;
        vp.note = ''; vp.tip = '';
        mode = 'video';
        clearInterval(wallTimer);
        wallTimer = null;
        updateFx();
        $('vidSub').innerHTML = '';
        $('vid').hidden = false;
        vpRenderStatic();
        vpMsg('Starting ' + (item.Name || '') + '...');
        vpShowOsd(0);
        vpScreenSaver(false);
        vpKeepAwake(true);
        vpNegotiate(vp.audio, vp.sub, false).then(function (r) {
            if (tok === vp.tok) { vpOpenEngine(r, vp.at); }
        }, function (e) {
            if (tok !== vp.tok) { return; }
            vpRemember(e.message);
            vpClose();
            toast(e.message, 7000);
        });
    }

    // Ask Jellyfin how to play the chosen tracks on this TV. Resolves jfResolve's answer plus the tracks.
    function vpNegotiate(audio, sub, noDirect) {
        var item = vp.item, a = vp.streams.audio[audio], s = sub >= 0 ? vp.streams.subs[sub] : null, burn = !!s && !vpIsText(s);
        return jfPlaybackInfo(item.Id, { audioIndex: a ? a.Index : undefined, subtitleIndex: burn ? s.Index : -1, noDirectPlay: noDirect })
            .then(function (info) {
                var r = jfResolve(item.Id, info);
                r.audio = audio;
                r.sub = sub;
                r.burn = burn;
                return r;
            });
    }

    function vpOpenEngine(r, at) {
        var tok = ++vp.tok, v = vp.streams.video, eng = vpEngine();
        var a = vp.streams.audio[r.audio], s = r.sub >= 0 ? vp.streams.subs[r.sub] : null;
        vp.audio = r.audio;
        vp.sub = r.sub;
        vp.burn = r.burn;
        vp.source = r.source || null;                                // the backlight reads the file it names
        vp.ctx = vp.plain ? null : { itemId: vp.item.Id, mediaSourceId: r.mediaSourceId, playSessionId: r.playSessionId, method: r.method, label: r.label,
                   audioIndex: a ? a.Index : undefined, subIndex: s ? s.Index : -1 };
        if (vp.plain && vp.plain.under) { eng = VP_ENGINES.video; }   // the one that can be muted
        vp.engine = eng;
        vp.started = false;
        vp.buffering = true;
        vp.at = vp.pos = at;
        vpRenderStatic();
        vpClass();
        eng.open(r.url, { start: at, uhd: !!(v && v.Width > 1920 && jfUhd()),
                          audioTrack: r.method === 'DirectPlay' && vp.streams.audio.length > 1 ? r.audio : -1,
                          muted: !!(vp.plain && vp.plain.under) }, {
            ready: function () { if (tok === vp.tok) { vpReady(); } },
            buffering: function (b) { if (tok === vp.tok) { vp.buffering = b; vpClass(); } },
            ended: function () { if (tok === vp.tok) { vpClose({ ended: true }); } },
            error: function (m) { if (tok === vp.tok) { vpFail(m); } }
        });
    }

    function vpReady() {
        vp.started = true;
        vp.paused = false;
        vp.buffering = false;
        var d = vp.engine.duration();
        if (d > 1) { vp.dur = d; }
        vpMsg('');
        vpRemember('');
        if (vp.ctx) { jfReport('start', vp.ctx, vp.pos, false).then(null, function () { /* the next report retries */ }); }
        vp.lastReport = Date.now();
        if (vp.plain && vp.plain.under) {
            vpWatchMusic();
            if (!med.toldMuted) { med.toldMuted = true; toast('Video muted: the music plays on', 3500); }
        }
        if (!vp.tick) { vp.tick = setInterval(vpTick, 250); }
        vpLoadSubs();
        vpRenderStatic();
        vpShowOsd(5000);
        if (vp.note) { toast(vp.note, 6000); vp.note = ''; }
    }

    // A failure before the first picture of a direct play: ask Jellyfin to repackage or convert
    // instead (some files a TV claims to play, it doesn't). After the picture: pick up once more.
    function vpFail(msg) {
        var ctx = vp.ctx, tok = ++vp.tok;
        vpRemember(msg);
        vpStopEngine();
        var retry = null;
        if (vp.plain && vp.plain.under && !vp.started) {  // muted under the music didn't work: sound on, music paused
            vp.plain.under = false;
            musHold('video');
            vp.note = 'This video needs the TV\'s own player, so the music pauses for it.';
            vp.plain.r.label = 'Home Assistant';
            vpOpenEngine(vp.plain.r, 0);
            return;
        }
        if (vp.plain) {                                   // nothing to convert it with: say so
            vpClose({ failed: true });
            toast((vp.started ? 'Playback stopped: ' : 'This TV can\'t play this video: ') + msg, 7000);
            return;
        }
        if (!vp.started && ctx && ctx.method === 'DirectPlay' && cfg.jfConvert !== 'off' && !vp.triedConvert) {
            vp.triedConvert = true;
            vp.note = 'Direct play didn\'t work on this TV, so Jellyfin is converting this title.';
            retry = vpNegotiate(vp.audio, vp.sub, true);
        } else if (vp.started && !vp.triedResume) {
            vp.triedResume = true;
            vp.note = 'Playback was interrupted and picked up again.';
            if (ctx && ctx.method !== 'DirectPlay') { jfStopEncoding(ctx.playSessionId); }
            retry = vpNegotiate(vp.audio, vp.sub, ctx && ctx.method !== 'DirectPlay');
        }
        if (!retry) {
            vpClose();
            toast((vp.started ? 'Playback stopped: ' : 'Couldn\'t play this title: ') + msg, 7000);
            return;
        }
        vp.buffering = true;
        vpClass();
        retry.then(function (r) {
            if (tok === vp.tok) { vpOpenEngine(r, vp.pos); }
        }, function (e) {
            if (tok !== vp.tok) { return; }
            vpClose();
            toast('Couldn\'t play this title: ' + msg + ' (' + e.message + ')', 7000);
        });
    }

    function vpStopEngine() {
        if (vp.engine) { vp.engine.stop(); vp.engine = null; }
        else if (/avplay-on/.test($('stage').className) && mode === 'video') { VP_ENGINES.avplay.stop(); }
    }

    // opts: { ended } -- the end of the film saves it as watched; { failed } a plain video that couldn't play
    function vpClose(opts) {
        opts = opts || {};
        var ctx = vp.ctx, started = vp.started, item = vp.item, tracks = { audio: vp.audio, sub: vp.sub }, plain = vp.plain;
        vp.plain = null;
        var pos = opts.ended ? vp.dur : vp.seek !== null ? vp.seek : vp.pos;
        vp.tok++;
        clearInterval(vp.tick);
        vp.tick = null;
        clearTimeout(vp.seekTimer);
        clearTimeout(vp.osdTimer);
        vp.seek = null;
        vp.seeking = false;
        vpStopEngine();
        vpKeepAwake(false);
        vpScreenSaver(true);
        trkClose();
        var report = ctx && started ? jfReport('stopped', ctx, pos, false) : null;
        if (ctx && ctx.method !== 'DirectPlay') { jfStopEncoding(ctx.playSessionId); }
        vp.ctx = null;
        vp.started = false;
        vp.subs = null;
        vp.subHtml = '';
        $('vid').hidden = true;
        $('vid').className = '';
        $('vidSub').innerHTML = '';
        mode = 'dock';
        scheduleWalls();
        updateFx();
        applyFocus();
        musUnhold('video', true);
        if (plain) {
            // a song that stopped underneath a muted video (before Haven noticed) starts again
            if (plain.under && mus.active && mus.playing && !mus.held && $('musAudio').paused) { musStart(mus.pos); }
            if (plain.done) { plain.done(!!opts.ended, !!opts.failed); }
            return;
        }
        if (report && item) {
            var after = function () { libAfterPlay(item, tracks); };
            report.then(after, after);
        }
    }

    function vpTick() {
        if (!vp.engine || !vp.started) { return; }
        if (vp.seek === null && !vp.seeking) {
            var t = vp.engine.time();
            if (t > 0 || vp.pos < 2) { vp.pos = t; }
        }
        if (Date.now() - vp.lastReport > 10000) { vpReport(); }
        vpSubsAt(vp.pos);
        var sec = Math.floor(vp.seek !== null ? vp.seek : vp.pos);
        if (vp.osd && sec !== vp.lastSec) { vp.lastSec = sec; vpRenderBar(); }
    }

    function vpReport() {
        if (!vp.ctx || !vp.started) { return; }
        vp.lastReport = Date.now();
        jfReport('progress', vp.ctx, vp.pos, vp.paused).then(null, function () { /* the next one retries */ });
    }

    function vpTogglePause(want) {
        if (!vp.started || !vp.engine) { return; }
        var pause = want === undefined ? !vp.paused : want;
        if (pause === vp.paused) { vpShowOsd(pause ? 0 : 4000); return; }
        try { if (pause) { vp.engine.pause(); } else { vp.engine.play(); } } catch (e) { return; }
        vp.paused = pause;
        vpReport();
        vpShowOsd(pause ? 0 : 4000);
    }

    // Left / Right: 10 s a press; held down it speeds up to 30 s, then 60 s. The jump happens
    // when you let go, so the server isn't asked for every step.
    function vpSeekBy(sec) {
        if (!vp.started) { return; }
        var now = Date.now();
        vp.seekN = now - vp.seekAt < 900 ? vp.seekN + 1 : 0;
        vp.seekAt = now;
        var step = Math.abs(sec) >= 30 ? sec : sec * (vp.seekN >= 12 ? 6 : vp.seekN >= 5 ? 3 : 1);
        vpSeekTo((vp.seek !== null ? vp.seek : vp.pos) + step, 700, '');
    }

    function vpSeekTo(to, delay, tip) {
        vp.seek = Math.max(0, Math.min(to, Math.max(0, vp.dur - 3)));
        vp.tip = tip || '';
        vpShowOsd(0);
        clearTimeout(vp.seekTimer);
        vp.seekTimer = setTimeout(vpSeekCommit, delay);
    }

    function vpSeekCommit() {
        if (vp.seek === null || !vp.engine) { return; }
        var to = vp.seek, tok = vp.tok, done = false;
        vp.seeking = true;
        function finish() {
            if (done || tok !== vp.tok) { return; }
            done = true;
            vp.seeking = false;
            vp.pos = to;
            vp.seek = null;
            vp.tip = '';
            vp.subHtml = '-';                     // redraw subtitles at the new spot
            vpReport();
            vpShowOsd(vp.paused ? 0 : 3000);
        }
        vp.engine.seek(to, finish);
        setTimeout(finish, 8000);                 // a seek that never answers still ends
    }

    // CH + / CH -: next or previous chapter, or 5 minutes when the file has no chapters.
    function vpChapter(dir) {
        if (!vp.started) { return; }
        var base = vp.seek !== null ? vp.seek : vp.pos, ch = vp.item.Chapters || [], to = null, name = '', i;
        if (ch.length > 1) {
            if (dir > 0) {
                for (i = 0; i < ch.length; i++) { if (ch[i].StartPositionTicks / JF_TICKS > base + 1) { to = ch[i].StartPositionTicks / JF_TICKS; name = ch[i].Name || ''; break; } }
            } else {
                to = 0;
                name = ch[0].Name || '';
                for (i = ch.length - 1; i >= 0; i--) { if (ch[i].StartPositionTicks / JF_TICKS < base - 3) { to = ch[i].StartPositionTicks / JF_TICKS; name = ch[i].Name || ''; break; } }
            }
            if (to === null) { return; }
        } else {
            to = base + dir * 300;
        }
        vpSeekTo(to, 500, name);
    }

    function vpPickTracks(col) {
        if (!vp.started) { return; }
        vpShowOsd(0);
        trkOpen(vp.streams, vp.audio, vp.sub, col, function (type, i) {
            if (type === 'a') { vpSetAudio(i); } else if (type === 's') { vpSetSub(i); }
            vpShowOsd(vp.paused ? 0 : 3000);
        });
    }

    // Another audio track: the TV switches by itself when the file plays directly and the new
    // track does too; otherwise Jellyfin prepares a new stream from the same spot.
    function vpSetAudio(i) {
        if (i === vp.audio || !vp.ctx) { return; }
        var tok = vp.tok, label = libAudioLabel(vp.streams.audio[i]);
        vpNegotiate(i, vp.sub, false).then(function (r) {
            if (tok !== vp.tok || !vp.ctx) { return; }
            if (r.method === 'DirectPlay' && vp.ctx.method === 'DirectPlay' && vp.engine.selectAudio(i)) {
                vp.audio = i;
                vp.ctx.audioIndex = vp.streams.audio[i].Index;
                vpReport();
                vpRenderStatic();
                toast('Audio: ' + label, 2500);
                return;
            }
            vpSwitch(r, 'Audio: ' + label);
        }, function (e) {
            if (tok === vp.tok) { toast(e.message, 6000); }
        });
    }

    function vpSetSub(i) {
        if (i === vp.sub || !vp.ctx) { return; }
        var s = i >= 0 ? vp.streams.subs[i] : null, tok = vp.tok;
        if (!vp.burn && (!s || vpIsText(s))) {      // drawn by Haven: no new stream needed
            vp.sub = i;
            vp.ctx.subIndex = s ? s.Index : -1;
            vpLoadSubs();
            vpReport();
            vpRenderStatic();
            return;
        }
        vpNegotiate(vp.audio, i, false).then(function (r) {
            if (tok === vp.tok && vp.ctx) { vpSwitch(r, 'Subtitles: ' + libSubLabel(s)); }
        }, function (e) {
            if (tok === vp.tok) { toast(e.message, 6000); }
        });
    }

    function vpSwitch(r, msg) {
        var old = vp.ctx, at = vp.seek !== null ? vp.seek : vp.pos;
        vp.tok++;
        vpStopEngine();
        if (old && old.method !== 'DirectPlay') { jfStopEncoding(old.playSessionId); }
        vp.note = msg;
        vp.paused = false;
        vpOpenEngine(r, at);
    }

    // ---------------------------------------------------- subtitles (text, drawn by Haven)

    function vpLoadSubs() {
        var s = vp.sub >= 0 ? vp.streams.subs[vp.sub] : null, ctx = vp.ctx;
        if (!s || !vpIsText(s) || !ctx) { vp.subs = null; vp.subKey = ''; vpSubShow(''); return; }
        var key = ctx.mediaSourceId + '/' + s.Index;
        if (key === vp.subKey) { return; }
        vp.subKey = key;
        vp.subs = null;
        vpSubShow('');
        var tok = ++vp.subTok;
        jfRequest('GET', '/Videos/' + ctx.itemId + '/' + ctx.mediaSourceId + '/Subtitles/' + s.Index + '/0/Stream.vtt', { raw: true, timeout: 30000 })
            .then(function (t) {
                if (tok !== vp.subTok) { return; }
                vp.subs = vpParseVtt(t || '');
                vp.subHtml = '-';
                if (!vp.subs.length) { toast('These subtitles are empty', 4000); }
            }, function (e) {
                if (tok !== vp.subTok) { return; }
                vp.subKey = '';
                toast('Subtitles didn\'t load (' + e.message + ')', 5000);
            });
    }

    function vpParseVtt(t) {
        var out = [];
        each(String(t).replace(/\r/g, '').split(/\n{2,}/), function (b) {
            var lines = b.split('\n'), i = 0, m;
            while (i < lines.length && lines[i].indexOf('-->') < 0) { i++; }
            if (i >= lines.length) { return; }
            m = /([\d:.,]+)\s*-->\s*([\d:.,]+)/.exec(lines[i]);
            if (!m) { return; }
            var text = lines.slice(i + 1).join('\n').replace(/\{\\[^}]*\}/g, '').replace(/^\s+|\s+$/g, '');
            if (text) { out.push({ s: vpSecs(m[1]), e: vpSecs(m[2]), h: vpSubHtml(text) }); }
        });
        out.sort(function (a, b) { return a.s - b.s; });
        return out;
    }

    function vpSecs(x) {
        var p = x.replace(',', '.').split(':'), s = 0, i;
        for (i = 0; i < p.length; i++) { s = s * 60 + parseFloat(p[i]); }
        return s;
    }

    // Keeps italics, bold and underline; everything else becomes plain text.
    function vpSubHtml(t) {
        t = t.replace(/<(?!\/?[ibu]>)[^>]*>/gi, '');
        return esc(t).replace(/&lt;(\/?[ibu])&gt;/gi, '<$1>').replace(/\n/g, '<br>');
    }

    function vpSubsAt(t) {
        if (!vp.subs) { if (vp.subHtml) { vpSubShow(''); } return; }
        var c = vp.subs, lo = 0, hi = c.length - 1, i = -1, mid, parts = [], j;
        while (lo <= hi) { mid = (lo + hi) >> 1; if (c[mid].s <= t) { i = mid; lo = mid + 1; } else { hi = mid - 1; } }
        for (j = i; j >= 0 && j > i - 6; j--) { if (c[j].e > t) { parts.unshift(c[j].h); } }
        vpSubShow(parts.join('<br>'));
    }

    function vpSubShow(h) {
        if (h === vp.subHtml) { return; }
        vp.subHtml = h;
        $('vidSub').innerHTML = h ? '<span>' + h + '</span>' : '';
    }

    // ---------------------------------------------------- on screen

    function vpClock(s) {
        s = Math.max(0, Math.floor(s || 0));
        var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
        return h ? h + ':' + pad(m) + ':' + pad(x) : m + ':' + pad(x);
    }

    function vpClass() {
        var el = $('vid');
        if (el.hidden) { return; }
        el.className = (vp.osd || vp.paused || trk.open ? 'osd' : '') + (vp.paused ? ' paused' : '') +
            (vp.buffering || !vp.started ? ' busy' : '') + (vp.seek !== null ? ' seeking' : '') + (trk.open ? ' picking' : '');
    }

    function vpMsg(t) { $('vidMsg').textContent = t || ''; }

    // Title, details line, chapter marks and tracks: drawn when something about them changes.
    function vpRenderStatic() {
        var it = vp.item, ctx = vp.ctx, meta = [];
        if (!it) { return; }
        $('vidTitle').textContent = it.Name || '';
        if (it.ProductionYear) { meta.push(esc(it.ProductionYear)); }
        if (it.OfficialRating) { meta.push('<b class="rate">' + esc(it.OfficialRating) + '</b>'); }
        meta.push('<i id="vidEnds"></i>');
        if (ctx) { meta.push('<b class="vbadge' + (ctx.method === 'DirectPlay' ? ' ok' : '') + '">' + esc(ctx.label) + '</b>'); }
        $('vidMeta').innerHTML = meta.map(function (m) { return '<span>' + m + '</span>'; }).join('');
        var marks = '', ch = it.Chapters || [];
        if (ch.length > 1 && vp.dur > 0) {
            each(ch, function (c, i) {
                if (i) { marks += '<i style="left:' + Math.round(c.StartPositionTicks / JF_TICKS / vp.dur * VP_BAR_W) + 'px"></i>'; }
            });
        }
        $('vidMarks').innerHTML = marks;
        var a = vp.streams.audio[vp.audio], s = vp.sub >= 0 ? vp.streams.subs[vp.sub] : null;
        $('vidTracks').textContent = (a ? 'Audio: ' + libAudioLabel(a) + '   ·   ' : '') + 'Subtitles: ' + (s ? libSubLabel(s) : 'Off');
        vpRenderBar();
    }

    function vpRenderBar() {
        var t = vp.seek !== null ? vp.seek : vp.pos, d = vp.dur || 0, p = d ? Math.max(0, Math.min(1, t / d)) : 0;
        $('vidFill').style.transform = 'scaleX(' + p.toFixed(4) + ')';
        $('vidThumb').style.transform = 'translate3d(' + Math.round(p * VP_BAR_W) + 'px,0,0)';
        $('vidTip').textContent = vp.seek !== null ? vpClock(vp.seek) + (vp.tip ? '  ' + vp.tip : '') : '';
        $('vidPos').textContent = vpClock(t);
        $('vidDur').textContent = d ? vpClock(d) : '';
        var ends = $('vidEnds');
        if (ends) { ends.textContent = d ? 'Ends at ' + hhmm(new Date(Date.now() + Math.max(0, d - t) * 1000)) : ''; }
        $('vidClock').textContent = hhmm(new Date());
        vpClass();
    }

    // ms: hide again after this long (0 = stay while paused, seeking or choosing tracks)
    function vpShowOsd(ms) {
        vp.osd = true;
        clearTimeout(vp.osdTimer);
        vpRenderBar();
        if (ms) {
            vp.osdTimer = setTimeout(function () {
                if (vp.paused || vp.seek !== null || trk.open || !vp.started) { return; }
                vp.osd = false;
                vpClass();
            }, ms);
        }
    }

    // ---------------------------------------------------- staying awake

    function vpScreenSaver(allow) {
        try {
            var ac = window.webapis && window.webapis.appcommon;
            if (ac && ac.setScreenSaver) {
                ac.setScreenSaver(allow ? ac.AppCommonScreenSaverState.SCREEN_SAVER_ON : ac.AppCommonScreenSaverState.SCREEN_SAVER_OFF);
            }
        } catch (e) { /* not on a TV */ }
    }

    // The shell applies a downloaded design update after 20 s without a key press. A film has
    // long stretches without one, so while it plays Haven tells the shell it's still in use
    // (an empty keydown; onKey ignores it). The update waits until playback ends.
    function vpKeepAwake(on) {
        clearInterval(vp.awake);
        vp.awake = null;
        if (!on) { return; }
        vp.awake = setInterval(function () {
            try {
                var ev = document.createEvent('Event');
                ev.initEvent('keydown', true, true);
                document.dispatchEvent(ev);
            } catch (e) { /* nothing to do */ }
        }, 10000);
    }

    function vpRemember(err) {
        var c = vp.ctx;
        H.set('jfLastPlay', { at: Date.now(), title: vp.item ? vp.item.Name : '', label: c ? c.label : '',
            engine: vp.engine ? vp.engine.name : vpEngine().name, error: err || '' });
    }

    function vpStatus() {
        var l = H.get('jfLastPlay', null);
        if (!l) { return 'not used yet'; }
        return l.title + ': ' + (l.error ? 'failed (' + l.error + ')' : l.label) + ' with ' + l.engine + ', ' + hhmm(new Date(l.at));
    }

    function onVideoKey(k) {
        if (k === KEY.STOP || k === KEY.EXIT || isBack(k)) { vpClose(); return true; }
        if (!vp.started) { return true; }
        if (k === KEY.ENTER || k === KEY.PLAYPAUSE || k === KEY.SPACE) { vpTogglePause(); }
        else if (k === KEY.PLAY) { vpTogglePause(false); }
        else if (k === KEY.PAUSE) { vpTogglePause(true); }
        else if (k === KEY.LEFT) { vpSeekBy(-10); }
        else if (k === KEY.RIGHT) { vpSeekBy(10); }
        else if (k === KEY.RW) { vpSeekBy(-30); }
        else if (k === KEY.FF) { vpSeekBy(30); }
        else if (k === KEY.CH_UP || k === KEY.PAGE_UP) { vpChapter(1); }
        else if (k === KEY.CH_DOWN || k === KEY.PAGE_DOWN) { vpChapter(-1); }
        else if (k === KEY.UP && !vp.plain) { vpPickTracks(0); }
        else { vpShowOsd(4000); }
        return true;
    }

    // ---------------------------------------------------- from the details view

    function libPlay(d, resume) {
        if (!d.full) { toast('Still loading this title...', 2500); return; }
        if (d.play && !d.play.ok && d.play.code) { toast(d.play.msg || d.play.label, 6000); return; }
        var u = d.full.UserData || {};
        vpOpen(d.full, { start: resume ? (u.PlaybackPositionTicks || 0) / JF_TICKS : 0, audio: d.audio, sub: d.sub });
    }

    function libPickTrack(type, i) {
        var d = lib.detail;
        if (!d || type === null) { return; }
        if (type === 'a') { d.audio = i; } else { d.sub = i; }
        libRenderDetail();
        libCheckPlay(d);
    }

    // After playing: fresh resume point and watched state in the details and the rows.
    // tracks: what was picked in the player, kept for the next Play
    function libAfterPlay(item, tracks) {
        lib.pages = {};
        libLoad(true);
        var d = lib.detail;
        if (d && d.series && d.item && item.SeriesId && d.item.Id === item.SeriesId) {
            libOpenDetail(d.item, { si: d.series.si });      // fresh watched state on the episode list
        } else if (d && d.item && d.item.Id === item.Id) {
            libOpenDetail(d.item, { audio: tracks.audio, sub: tracks.sub, full: d.full });
        } else if (d && d.item && item.SeriesId && d.item.Id !== item.Id) {
            libOpenDetail(item);                             // Play next left the page on the old episode
        }
    }

    // ------------------------------------------------------------------ Energy page
    //
    // Today's energy distribution, drawn like Home Assistant's own card: solar, grid, battery, gas
    // and water around the home, with dots running along each flow. It reads what the Energy
    // dashboard is set up with (energy/get_prefs) and today's hourly statistics from the recorder,
    // and splits every hour into flows the same way Home Assistant does (solar charges the battery
    // first, then goes to the grid, and so on), so the numbers match the card in Home Assistant.
    // Those statistics are made once an hour, so like the card it can be up to an hour behind.
    // The page is there only when Home Assistant has an Energy dashboard, and it fetches again
    // every 5 minutes while you look at it. The dots are SVG animations, paused off the page.

    var P_EN = 6;
    var EN_REFRESH = 300000;
    var EN_R = 96;
    var EN_POS = { solar: [650, 140], gas: [1100, 140], grid: [200, 415], home: [1100, 415], battery: [650, 690], water: [1100, 690] };
    // the flow box between the circles; the lines tuck 12px under the circles they join
    var EN_X0 = EN_POS.grid[0] + EN_R - 12, EN_X1 = EN_POS.home[0] - EN_R + 12, EN_Y0 = EN_POS.solar[1] + EN_R - 12, EN_Y1 = EN_POS.battery[1] - EN_R + 12;
    var EN_ICON = {
        solar: '<path d="M-20 -6 h40 l6 22 h-52 Z M-8 -6 l-3 22 M8 -6 l3 22 M-23 5 h46" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>' +
            '<circle cx="12" cy="-20" r="6" fill="currentColor"/>',
        grid: '<path d="M0 -24 L-12 22 M0 -24 L12 22 M-14 -12 H14 M-18 0 H18 M-8 8 L8 22 M8 8 L-8 22" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
        home: '<path d="M-22 -2 L0 -22 L22 -2 M-15 -8 V20 H15 V-8 M-5 20 V6 H5 V20" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/>',
        gas: '<path fill-rule="evenodd" d="M2 -26 C4 -16 16 -10 16 4 C16 16 8 23 0 23 C-8 23 -16 16 -16 5 C-16 -4 -10 -9 -8 -16 C-6 -10 -4 -7 -1 -6 C2 -12 3 -19 2 -26 Z M0 20 C-4 20 -7 17 -7 12 C-7 7 -3 4 -1 -1 C2 4 7 7 7 12 C7 17 4 20 0 20 Z" fill="currentColor"/>',
        water: '<path d="M0 -24 C8 -12 16 -2 16 8 C16 17 9 23 0 23 C-9 23 -16 17 -16 8 C-16 -2 -8 -12 0 -24 Z" fill="currentColor"/>'
    };

    var en = { known: !!H.get('enKnown', false), data: null, at: 0, loading: false, error: '', gen: 0, html: '', units: null, unitsFor: '' };

    // Which statistics each part of the diagram adds up, from the Energy dashboard's settings.
    // Grids are written two ways: the current one (stat_energy_from / _to on the source) and the
    // older flow_from / flow_to lists. Batteries are either totals (into / out of) or directions.
    function enSources(prefs) {
        var s = { solar: [], from_grid: [], to_grid: [], to_battery: [], from_battery: [], home: [], gas: [], water: [],
                  grid: 0, gridReturn: false, battery: 0, directions: false, totalsTo: [], totalsFrom: [], soc: [],
                  measured: { grid_to_battery: [], solar_to_battery: [], battery_to_home: [], battery_to_grid: [] } };
        each((prefs && prefs.energy_sources) || [], function (src) {
            if (src.type === 'solar' && src.stat_energy_from) { s.solar.push(src.stat_energy_from); }
            else if (src.type === 'home' && src.stat_energy_to) { s.home = [src.stat_energy_to]; }
            else if (src.type === 'gas' && src.stat_energy_from) { s.gas.push(src.stat_energy_from); }
            else if (src.type === 'water' && src.stat_energy_from) { s.water.push(src.stat_energy_from); }
            else if (src.type === 'grid') {
                s.grid++;
                if (src.stat_energy_from) { s.from_grid.push(src.stat_energy_from); }
                if (src.stat_energy_to) { s.to_grid.push(src.stat_energy_to); s.gridReturn = true; }
                each(src.flow_from || [], function (f) { if (f.stat_energy_from) { s.from_grid.push(f.stat_energy_from); } });
                each(src.flow_to || [], function (f) { if (f.stat_energy_to) { s.to_grid.push(f.stat_energy_to); s.gridReturn = true; } });
            } else if (src.type === 'battery') {
                s.battery++;
                if (src.stat_soc) { s.soc.push({ eid: src.stat_soc, cap: src.capacity, capEid: src.entity_capacity }); }
                if (src.stat_energy_from || src.stat_energy_to) {
                    if (src.stat_energy_to) { s.to_battery.push(src.stat_energy_to); s.totalsTo.push(src.stat_energy_to); }
                    if (src.stat_energy_from) { s.from_battery.push(src.stat_energy_from); s.totalsFrom.push(src.stat_energy_from); }
                } else {
                    s.directions = true;
                    var m = s.measured;
                    if (src.stat_energy_from_grid) { s.to_battery.push(src.stat_energy_from_grid); m.grid_to_battery.push(src.stat_energy_from_grid); }
                    if (src.stat_energy_from_solar) { s.to_battery.push(src.stat_energy_from_solar); m.solar_to_battery.push(src.stat_energy_from_solar); }
                    if (src.stat_energy_to_home) { s.from_battery.push(src.stat_energy_to_home); m.battery_to_home.push(src.stat_energy_to_home); }
                    if (src.stat_energy_to_grid) { s.from_battery.push(src.stat_energy_to_grid); m.battery_to_grid.push(src.stat_energy_to_grid); }
                }
            }
        });
        return s;
    }

    function enHas(s) { return !!(s && (s.grid || s.solar.length || s.battery || s.gas.length || s.water.length)); }

    function enStatIds(s) {
        var ids = [], add = function (list) { each(list, function (id) { if (ids.indexOf(id) < 0) { ids.push(id); } }); };
        add(s.solar); add(s.from_grid); add(s.to_grid); add(s.to_battery); add(s.from_battery); add(s.home);
        return ids;
    }

    // Called when the Energy dashboard's settings arrive: the page appears or goes, and loads.
    function enPrefsChanged() {
        var has = enHas(enSources(ha.energyPrefs));
        if (has !== en.known) {
            en.known = has;
            H.set('enKnown', has);
            pagesUpdate();
        }
        en.at = 0;
        if (has && (page === P_EN || !en.data)) { enLoad(true); }
    }

    // Home Assistant's split of one hour (or one period) into flows, in its order of priority:
    // excess grid into the battery, solar into the battery, solar to the grid, battery to the grid,
    // grid into the battery, then solar, battery and grid to the home.
    function enInfer(d, usedTotal) {
        var toGrid = Math.max(d.to_grid || 0, 0), toBat = Math.max(d.to_battery || 0, 0), solar = Math.max(d.solar || 0, 0),
            fromGrid = Math.max(d.from_grid || 0, 0), fromBat = Math.max(d.from_battery || 0, 0);
        var used = usedTotal !== undefined ? usedTotal : fromGrid + solar + fromBat - toGrid - toBat;
        var left = Math.max(used, 0);
        var g2b = Math.max(0, Math.min(toBat, fromGrid - left));
        toBat -= g2b; fromGrid -= g2b;
        var s2b = Math.min(solar, toBat); toBat -= s2b; solar -= s2b;
        var s2g = Math.min(solar, toGrid); toGrid -= s2g; solar -= s2g;
        var b2g = Math.min(fromBat, toGrid); fromBat -= b2g;
        var g2b2 = Math.min(fromGrid, toBat); g2b += g2b2; fromGrid -= g2b2;
        var uSolar = Math.min(left, solar); left -= uSolar;
        var uBat = Math.min(fromBat, left); left -= uBat;
        var uGrid = Math.min(left, fromGrid);
        return { used_solar: uSolar, used_grid: uGrid, used_battery: uBat, used_total: used,
                 grid_to_battery: g2b, battery_to_grid: b2g, solar_to_battery: s2b, solar_to_grid: s2g };
    }

    // With batteries that measure their directions, those flows are taken as they are and only
    // the rest is split as above.
    function enSplit(d, m) {
        if (!m) { return enInfer(d); }
        var c = function (v) { return Math.max(v || 0, 0); };
        var metered = function (meter, flow) { return meter === undefined ? 0 : flow; };
        var g2b = c(m.grid_to_battery), s2b = c(m.solar_to_battery), b2h = c(m.battery_to_home), b2g = c(m.battery_to_grid);
        var fromGrid = c(d.from_grid), toGrid = c(d.to_grid), solar = c(d.solar);
        var toBat = c(d.to_battery) + metered(d.from_grid, g2b) + metered(d.solar, s2b);
        var fromBat = c(d.from_battery) + b2h + metered(d.to_grid, b2g);
        var used = fromGrid + solar + fromBat - toGrid - toBat;
        var r = enInfer({ from_grid: Math.max(fromGrid - g2b, 0), to_grid: Math.max(toGrid - b2g, 0), solar: Math.max(solar - s2b, 0),
                          to_battery: d.to_battery, from_battery: d.from_battery }, Math.max(used - b2h, 0));
        r.grid_to_battery += g2b; r.solar_to_battery += s2b; r.battery_to_grid += b2g; r.used_battery += b2h; r.used_total = used;
        return r;
    }

    // Today's numbers from the recorder's hourly changes (stats: { id: [{ start, change }] }).
    function enCompute(s, stats) {
        var times = {}, list = [], t;
        function series(ids) {
            if (!ids.length) { return null; }
            var out = {};
            each(ids, function (id) {
                each(stats[id] || [], function (p) {
                    if (p.change === null || p.change === undefined) { return; }
                    out[p.start] = (out[p.start] || 0) + p.change;
                    if (!times[p.start]) { times[p.start] = true; list.push(p.start); }
                });
            });
            return out;
        }
        var S = { solar: series(s.solar), from_grid: series(s.from_grid), to_grid: series(s.to_grid), home: series(s.home) };
        var measured = s.directions;
        S.to_battery = series(measured ? s.totalsTo : s.to_battery);
        S.from_battery = series(measured ? s.totalsFrom : s.from_battery);
        var allTo = series(s.to_battery), allFrom = series(s.from_battery);
        var M = measured ? { grid_to_battery: series(s.measured.grid_to_battery), solar_to_battery: series(s.measured.solar_to_battery),
                             battery_to_home: series(s.measured.battery_to_home), battery_to_grid: series(s.measured.battery_to_grid) } : null;
        list.sort(function (a, b) { return new Date(a).getTime() - new Date(b).getTime(); });
        var tot = { used_total: 0, used_solar: 0, used_grid: 0, used_battery: 0, grid_to_battery: 0, battery_to_grid: 0, solar_to_battery: 0, solar_to_grid: 0 };
        var at = function (ser) { return ser ? ser[t] || 0 : undefined; };
        var mv = function (ser) { return ser ? ser[t] || 0 : 0; };
        var sum = function (ser) { var v = 0, k; for (k in (ser || {})) { if (ser.hasOwnProperty(k)) { v += ser[k]; } } return v; };
        for (var i = 0; i < list.length; i++) {
            t = list[i];
            var r = enSplit({ from_grid: at(S.from_grid), to_grid: at(S.to_grid), solar: at(S.solar), to_battery: at(S.to_battery), from_battery: at(S.from_battery) },
                M ? { grid_to_battery: mv(M.grid_to_battery), solar_to_battery: mv(M.solar_to_battery), battery_to_home: mv(M.battery_to_home), battery_to_grid: mv(M.battery_to_grid) } : null);
            var home = S.home ? S.home[t] : undefined;
            r.used_total = home !== undefined && home !== null ? Math.max(home, 0) : r.used_total;
            for (var k in tot) { if (tot.hasOwnProperty(k)) { tot[k] += r[k]; } }
        }
        var fromGrid = sum(S.from_grid), toGrid = sum(S.to_grid);
        var d = {
            solar: s.solar.length ? sum(S.solar) : null,
            fromGrid: s.grid ? fromGrid : null,
            toGrid: s.gridReturn ? toGrid : null,
            batteryIn: s.battery ? sum(allTo) : null,
            batteryOut: s.battery ? sum(allFrom) : null,
            solarToHome: s.solar.length ? tot.used_solar : 0,
            solarToGrid: s.solar.length && s.grid ? tot.solar_to_grid : 0,
            solarToBattery: s.solar.length && s.battery ? tot.solar_to_battery : 0,
            batteryToHome: s.battery ? Math.max(tot.used_battery, 0) : 0,
            batteryToGrid: s.battery && s.grid ? tot.battery_to_grid : 0,
            gridToBattery: s.battery && s.grid ? tot.grid_to_battery : 0,
            gridToHome: s.grid ? Math.max(tot.used_grid, 0) : 0,
            home: Math.max(0, tot.used_total)
        };
        d.homeToGrid = Math.max((d.toGrid || 0) - d.solarToGrid - d.batteryToGrid, 0);
        return d;
    }

    // Gas and water keep their own units (m³, L, kWh ...), read once from the statistics' metadata.
    function enUnits(s, done) {
        var ids = s.gas.concat(s.water), key = ids.join(',');
        if (!ids.length) { done({}); return; }
        if (en.units && en.unitsFor === key) { done(en.units); return; }
        haSend('recorder/get_statistics_metadata', { statistic_ids: ids }, function (ok, res) {
            var u = {};
            each((ok && res) || [], function (m) { u[m.statistic_id] = m.statistics_unit_of_measurement || m.display_unit_of_measurement || ''; });
            en.units = u; en.unitsFor = key;
            done(u);
        });
    }

    function enLoad(force) {
        var s = enSources(ha.energyPrefs);
        if (!ha.connected || !enHas(s) || en.loading) { return; }
        if (!force && en.at && Date.now() - en.at < EN_REFRESH) { return; }
        var gen = ++en.gen, start = new Date();
        start.setHours(0, 0, 0, 0);
        en.loading = true;
        enUnits(s, function (units) {
            var ids = enStatIds(s), vids = s.gas.concat(s.water), got = {}, left = (ids.length ? 1 : 0) + (vids.length ? 1 : 0), failed = '';
            function finish() {
                if (--left > 0 || gen !== en.gen) { return; }
                en.loading = false;
                if (failed) { en.error = failed; renderEnergy(); return; }
                en.error = '';
                en.at = Date.now();
                en.data = enCompute(s, got);
                var vsum = function (list) {
                    if (!list.length) { return null; }
                    var v = 0;
                    each(list, function (id) { each(got[id] || [], function (p) { if (p.change) { v += p.change; } }); });
                    return v;
                };
                en.data.gas = vsum(s.gas);
                en.data.water = vsum(s.water);
                en.data.gasUnit = s.gas.length ? units[s.gas[0]] || '' : '';
                en.data.waterUnit = s.water.length ? units[s.water[0]] || '' : '';
                renderEnergy();
            }
            function ask(list, unitsArg) {
                var args = { start_time: start.toISOString(), end_time: new Date().toISOString(), statistic_ids: list, period: 'hour', types: ['change'] };
                if (unitsArg) { args.units = unitsArg; }
                haSend('recorder/statistics_during_period', args, function (ok, res, err) {
                    if (ok && res) { for (var id in res) { if (res.hasOwnProperty(id)) { got[id] = res[id]; } } }
                    else { failed = 'Could not read today\'s energy from Home Assistant (' + ((err && err.message) || 'no answer') + ')'; }
                    finish();
                });
            }
            if (!left) { en.loading = false; return; }
            if (ids.length) { ask(ids, { energy: 'kWh' }); }
            if (vids.length) { ask(vids, null); }
        });
    }

    // Combined state of charge, weighted by capacity like Home Assistant (equal weights without one).
    function enSoc(s) {
        var bats = [], known = [];
        each(s.soc, function (b) {
            var st = ha.states[b.eid], v = st ? parseFloat(st.state) : NaN;
            if (!isFinite(v)) { return; }
            var cap = b.cap;
            if (!(cap > 0) && b.capEid && ha.states[b.capEid]) { cap = parseFloat(ha.states[b.capEid].state); }
            bats.push({ v: v, cap: cap > 0 ? cap : null });
            if (cap > 0) { known.push(cap); }
        });
        if (!bats.length) { return null; }
        var mean = known.length ? known.reduce(function (a, b) { return a + b; }, 0) / known.length : 1, w = 0, sum = 0;
        each(bats, function (b) { var c = b.cap || mean; w += c; sum += b.v * c; });
        return sum / w;
    }

    function enSocEids() {
        var out = [];
        each(enSources(ha.energyPrefs).soc, function (b) { out.push(b.eid); if (b.capEid) { out.push(b.capEid); } });
        return out;
    }

    // Energy in one unit for the whole diagram (the one the largest value reads best in), with
    // two decimals below 10, one below 100 and none above, as Home Assistant shows them.
    function enScale(max) {
        var units = ['Wh', 'kWh', 'MWh', 'GWh'], i = 1, v = max || 0;
        while (Math.abs(v) < 1 && i > 0 && v !== 0) { v *= 1000; i--; }
        while (Math.abs(v) >= 1000 && i < units.length - 1) { v /= 1000; i++; }
        return { unit: units[i], f: Math.pow(1000, 1 - i) };
    }

    function enNum(v, unit) {
        var a = Math.abs(v || 0), dp = a < 10 ? 2 : a < 100 ? 1 : 0;
        var s = (v || 0).toFixed(dp);
        if (dp) { s = s.replace(/0+$/, '').replace(/\.$/, ''); }
        return s + (unit ? ' ' + unit : '');
    }

    function enHasFlow(v) { return Math.round((v || 0) * 1000) / 1000 > 0; }

    function enX(x) { return EN_X0 + (EN_X1 - EN_X0) * x / 100; }
    function enY(y) { return EN_Y0 + (EN_Y1 - EN_Y0) * y / 100; }
    function enPath(pts) {
        // pts: ['M', x, y, 'L', x, y, 'C', x1, y1, x2, y2, x, y] in the box's 0..100 units
        var out = '', i = 0, c, n;
        while (i < pts.length) {
            c = pts[i++];
            n = c === 'C' ? 3 : 1;
            out += c;
            for (var j = 0; j < n; j++) { out += (j ? ' ' : '') + enX(pts[i]).toFixed(1) + ',' + enY(pts[i + 1]).toFixed(1); i += 2; }
            out += ' ';
        }
        return out;
    }

    function enArrow(dir, x, y, color) {
        var p = { l: 'M8 -6 L-2 0 L8 6 M-2 0 H14', r: 'M-8 -6 L2 0 L-8 6 M2 0 H-14', d: 'M-6 -8 L0 2 L6 -8 M0 2 V-14', u: 'M-6 8 L0 -2 L6 8 M0 -2 V14' }[dir];
        return '<path transform="translate(' + x + ',' + y + ')" d="' + p + '" fill="none" stroke="' + color + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
    }

    function enBatteryIcon(soc) {
        var lvl = soc === null ? 0.7 : Math.max(0, Math.min(1, soc / 100)), h = Math.round(34 * lvl);
        return '<rect x="-11" y="-20" width="22" height="40" rx="3" fill="none" stroke="currentColor" stroke-width="3.2"/>' +
            '<rect x="-5" y="-25" width="10" height="5" rx="1.5" fill="currentColor"/>' +
            '<rect x="-7" y="' + (16 - h) + '" width="14" height="' + h + '" rx="1.5" fill="currentColor"/>';
    }

    function enCircle(key, color, label, labelAbove, inner, extra) {
        var c = EN_POS[key], x = c[0], y = c[1];
        return '<g class="ennode en-' + key + '">' +
            (extra || '<circle cx="' + x + '" cy="' + y + '" r="' + EN_R + '" class="encirc" stroke="' + color + '"/>') +
            inner +
            (label ? '<text class="enlabel" x="' + x + '" y="' + (labelAbove ? y - EN_R - 22 : y + EN_R + 46) + '" text-anchor="middle">' + label + '</text>' : '') + '</g>';
    }

    function enIcon(name, x, y, color) {
        return '<g transform="translate(' + x + ',' + y + ')" style="color:' + (color || 'currentColor') + '">' + name + '</g>';
    }

    function enDot(id, cls, color, dur, reverse) {
        return '<circle r="7" class="endot ' + cls + '" fill="' + color + '"><animateMotion dur="' + dur.toFixed(2) + 's" repeatCount="indefinite" calcMode="linear"' +
            (reverse ? ' keyPoints="1;0" keyTimes="0;1"' : '') + '><mpath xlink:href="#' + id + '"/></animateMotion></circle>';
    }

    var EN_COL = { solar: '#ff9800', grid: '#488fc2', ret: '#8353d1', batIn: '#f06292', batOut: '#4db6ac', gas: '#8e021b', water: '#00bcd4', home: '#9aa0a6' };

    function enSvg(s, d) {
        var C = EN_COL, hasSolar = s.solar.length > 0, hasBat = s.battery > 0, hasGrid = s.grid > 0, hasGas = s.gas.length > 0, hasWater = s.water.length > 0;
        var soc = hasBat ? enSoc(s) : null;
        var sc = enScale(Math.max(d.home || 0, d.solar || 0, d.fromGrid || 0, d.toGrid || 0, d.batteryIn || 0, d.batteryOut || 0));
        var E = function (v) { return enNum((v || 0) * sc.f, sc.unit); };
        var lines = '', dots = '', nodes = '', P = EN_POS;
        var flows = [d.solarToGrid, d.solarToHome, d.gridToHome, d.homeToGrid, d.solarToBattery, d.batteryToHome, d.gridToBattery, d.batteryToGrid];
        var total = flows.reduce(function (a, b) { return a + (b || 0); }, 0) || 1;
        // Home Assistant's 6 - share * 5 seconds, a little slower: these lines are much longer on a television
        var dur = function (v) { return (6 - (v / total) * 5) * 1.6; };
        var path = function (id, cls, color, dPath) {
            lines += '<path id="enp-' + id + '" class="enline ' + cls + '" stroke="' + color + '" d="' + dPath + '"/>';
        };
        if (s.gridReturn && hasSolar) {
            path('return', 'return', C.ret, hasBat ? enPath(['M', 45, 0, 'L', 45, 15, 'C', 45, 50, 35, 45, 15, 45, 'L', -5, 45])
                : enPath(['M', 47, 0, 'L', 47, 15, 'C', 47, 55, 37, 50, 17, 50, 'L', -3, 50]));
        }
        if (hasSolar) {
            path('solar', 'solar', C.solar, hasBat ? enPath(['M', 55, 0, 'L', 55, 15, 'C', 55, 50, 65, 45, 85, 45, 'L', 105, 45])
                : enPath(['M', 53, 0, 'L', 53, 15, 'C', 53, 55, 63, 50, 83, 50, 'L', 103, 50]));
        }
        if (hasBat) {
            path('battery-house', 'battery-house', C.batOut, enPath(['M', 55, 100, 'L', 55, 85, 'C', 55, 50, 65, 55, 85, 55, 'L', 105, 55]));
            if (hasGrid) {
                path('battery-grid', 'battery-grid', enHasFlow(d.batteryToGrid) && !enHasFlow(d.gridToBattery) ? C.ret : C.grid,
                    enPath(['M', 45, 100, 'L', 45, 85, 'C', 45, 50, 35, 55, 15, 55, 'L', -5, 55]));
            }
        }
        if (hasBat && hasSolar) { path('battery-solar', 'battery-solar', C.batIn, enPath(['M', 50, 0, 'L', 50, 100])); }
        if (hasGrid) {
            var gy = hasBat ? 50 : hasSolar ? 56 : 53;
            path('grid', 'grid', C.grid, enPath(['M', -5, gy, 'L', 105, gy]));
        }
        if (enHasFlow(d.solarToGrid)) { dots += enDot('enp-return', 'return', C.ret, dur(d.solarToGrid)); }
        if (enHasFlow(d.solarToHome)) { dots += enDot('enp-solar', 'solar', C.solar, dur(d.solarToHome)); }
        if (enHasFlow(d.gridToHome)) { dots += enDot('enp-grid', 'grid', C.grid, dur(d.gridToHome)); }
        if (enHasFlow(d.homeToGrid)) { dots += enDot('enp-grid', 'return', C.ret, dur(d.homeToGrid), true); }
        if (enHasFlow(d.solarToBattery)) { dots += enDot('enp-battery-solar', 'battery-solar', C.batIn, dur(d.solarToBattery)); }
        if (enHasFlow(d.batteryToHome)) { dots += enDot('enp-battery-house', 'battery-house', C.batOut, dur(d.batteryToHome)); }
        if (enHasFlow(d.gridToBattery)) { dots += enDot('enp-battery-grid', 'battery-from-grid', C.grid, dur(d.gridToBattery), true); }
        if (enHasFlow(d.batteryToGrid)) { dots += enDot('enp-battery-grid', 'battery-to-grid', C.ret, dur(d.batteryToGrid)); }
        if (hasGas) {
            lines += '<path id="enp-gas" class="enline gas" stroke="' + C.gas + '" d="M1100,' + (P.gas[1] + EN_R - 12) + ' V' + (P.home[1] - EN_R + 12) + '"/>';
            if (enHasFlow(d.gas)) { dots += enDot('enp-gas', 'gas', C.gas, 2 * 1.6); }
        }
        if (hasWater) {
            lines += '<path id="enp-water" class="enline water" stroke="' + C.water + '" d="M1100,' + (P.home[1] + EN_R - 12) + ' V' + (P.water[1] - EN_R + 12) + '"/>';
            if (enHasFlow(d.water)) { dots += enDot('enp-water', 'water', C.water, 2 * 1.6); }
        }

        if (hasSolar) {
            nodes += enCircle('solar', C.solar, 'Solar', true,
                enIcon(EN_ICON.solar, P.solar[0], P.solar[1] - 30) +
                '<text class="enval" x="' + P.solar[0] + '" y="' + (P.solar[1] + 42) + '" text-anchor="middle">' + E(d.solar) + '</text>');
        }
        if (hasGas) {
            nodes += enCircle('gas', C.gas, 'Gas', true,
                enIcon(EN_ICON.gas, P.gas[0], P.gas[1] - 30) +
                '<text class="enval" x="' + P.gas[0] + '" y="' + (P.gas[1] + 42) + '" text-anchor="middle">' + esc(enNum(d.gas, d.gasUnit)) + '</text>');
        }
        if (hasGrid) {
            var gx = P.grid[0], gyc = P.grid[1], gin = '';
            gin += enIcon(EN_ICON.grid, gx, gyc - 42);
            if (s.gridReturn) {
                gin += enArrow('l', gx - 72, gyc + 2, C.ret) + '<text class="enval small" x="' + (gx - 54) + '" y="' + (gyc + 13) + '" fill="' + C.ret + '">' + E(d.toGrid) + '</text>';
                gin += enArrow('r', gx - 66, gyc + 38, C.grid) + '<text class="enval small" x="' + (gx - 54) + '" y="' + (gyc + 49) + '" fill="' + C.grid + '">' + E(d.fromGrid) + '</text>';
            } else {
                gin += '<text class="enval" x="' + gx + '" y="' + (gyc + 42) + '" text-anchor="middle" fill="' + C.grid + '">' + E(d.fromGrid) + '</text>';
            }
            nodes += enCircle('grid', C.grid, 'Grid', false, gin);
        }
        if (hasBat) {
            var bx = P.battery[0], by = P.battery[1], bin = '';
            bin += enIcon(enBatteryIcon(soc), bx - (soc !== null ? 34 : 0), by - 46);
            if (soc !== null) { bin += '<text class="enval" x="' + (bx - 12) + '" y="' + (by - 34) + '">' + Math.round(soc) + '%</text>'; }
            bin += enArrow('d', bx - 62, by + 6, C.batIn) + '<text class="enval small" x="' + (bx - 46) + '" y="' + (by + 15) + '" fill="' + C.batIn + '">' + E(d.batteryIn) + '</text>';
            bin += enArrow('u', bx - 62, by + 42, C.batOut) + '<text class="enval small" x="' + (bx - 46) + '" y="' + (by + 51) + '" fill="' + C.batOut + '">' + E(d.batteryOut) + '</text>';
            nodes += enCircle('battery', C.batOut, 'Battery', false, bin);
        }
        if (hasWater) {
            nodes += enCircle('water', C.water, 'Water', false,
                enIcon(EN_ICON.water, P.water[0], P.water[1] - 30) +
                '<text class="enval" x="' + P.water[0] + '" y="' + (P.water[1] + 42) + '" text-anchor="middle">' + esc(enNum(d.water, d.waterUnit)) + '</text>');
        }
        // Home: its ring shows where today's energy came from (solar, battery, grid)
        var hx = P.home[0], hy = P.home[1], circ = 2 * Math.PI * EN_R, ring = '';
        var rs = Math.max(d.solarToHome, 0), rb = Math.max(d.batteryToHome, 0), rg = Math.max(d.gridToHome, 0), rt = rs + rb + rg, off = 0;
        if (rt > 0) {
            each([[rs, C.solar], [rb, C.batOut], [rg, C.grid]], function (a) {
                var len = circ * a[0] / rt;
                if (len > 0) {
                    ring += '<circle cx="' + hx + '" cy="' + hy + '" r="' + EN_R + '" class="encirc ring" stroke="' + a[1] + '" stroke-dasharray="' + len.toFixed(2) + ' ' + (circ - len).toFixed(2) +
                        '" stroke-dashoffset="' + (-off).toFixed(2) + '" transform="rotate(-90 ' + hx + ' ' + hy + ')"/>';
                    off += len;
                }
            });
            ring = '<circle cx="' + hx + '" cy="' + hy + '" r="' + EN_R + '" class="encirc" stroke="transparent"/>' + ring;
        }
        nodes += enCircle('home', C.home, '', false,
            enIcon(EN_ICON.home, hx, hy - 30) +
            '<text class="enval" x="' + hx + '" y="' + (hy + 42) + '" text-anchor="middle">' + E(d.home) + '</text>', ring || null);

        return '<svg id="enSvg" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1144" height="739" viewBox="0 0 1300 840">' +
            '<g class="enlines">' + lines + '</g><g class="endots">' + dots + '</g>' + nodes + '</svg>';
    }

    function enTime(ms) {
        var d = new Date(ms), h = d.getHours(), m = ('0' + d.getMinutes()).slice(-2);
        return cfg.clock24 ? h + ':' + m : ((h + 11) % 12 + 1) + ':' + m + (h < 12 ? ' am' : ' pm');
    }

    function renderEnergy() {
        var box = $('enArea');
        if (!box) { return; }
        var s = enSources(ha.energyPrefs), html;
        if (!en.data) {
            html = '<div class="encard"><div class="enempty">' + esc(en.error ||
                (!ha.connected ? 'Waiting for Home Assistant...' : !ha.energyPrefs ? 'Reading the Energy dashboard...' : 'Reading today\'s energy...')) + '</div></div>';
        } else {
            html = '<div class="encard">' + enSvg(s, en.data) +
                '<div class="ennote">' + esc(en.error ? en.error : 'Energy today · from Home Assistant\'s Energy dashboard, which counts it once an hour · read at ' + enTime(en.at)) + '</div></div>';
        }
        if (html !== en.html) {          // a new copy restarts the dots, so only when something changed
            en.html = html;
            box.innerHTML = html;
            // SVG animations put in after the page loaded don't start until their clock is set, and
            // only once the browser has taken them in, so a moment later
            setTimeout(function () {
                var svg = $('enSvg');
                if (svg && svg.setCurrentTime) { svg.setCurrentTime(0); }
            }, 60);
        }
        enAnimate();
    }

    // The dots only run while the page is on screen.
    function enAnimate() {
        var svg = $('enSvg');
        if (!svg || !svg.pauseAnimations) { return; }
        if (page === P_EN) { svg.unpauseAnimations(); } else { svg.pauseAnimations(); }
    }

    function enStatus() {
        var s = enSources(ha.energyPrefs);
        if (!ha.energyPrefs) { return en.known ? 'waiting for Home Assistant' : 'no Energy dashboard found yet'; }
        if (!enHas(s)) { return 'Home Assistant has no Energy dashboard'; }
        var parts = [screenOn(P_EN) ? 'shown' : 'hidden (Settings > Screens)'];
        parts.push([s.grid ? 'grid' : '', s.solar.length ? 'solar' : '', s.battery ? 'battery' + (s.directions ? ' (directions)' : '') : '',
            s.gas.length ? 'gas' : '', s.water.length ? 'water' : ''].filter(function (x) { return x; }).join(', '));
        parts.push(en.error ? en.error : en.at ? 'read at ' + enTime(en.at) : 'not read yet');
        return parts.join(' · ');
    }

    setInterval(function () { if (page === P_EN) { enLoad(false); } }, 60000);

    window.HavenEnergy = {
        sources: function () { return enSources(ha.energyPrefs); },
        data: function () { return en.data; },
        compute: enCompute, split: enSplit, infer: enInfer, status: enStatus,
        load: function () { enLoad(true); }
    };

    // ------------------------------------------------------------------ Music page
    //
    // The optional 6th page, off until you turn it on in Settings > Screens: songs from Home
    // Assistant's media folder (My media, /media on Home Assistant OS), played by the TV itself.
    // Home Assistant lists the folder over the widgets' WebSocket (media_source/browse_media) and
    // hands out a signed link per file (media_source/resolve_media, valid 24 hours), so nothing
    // needs installing on Home Assistant. A plain <audio> element plays it, which keeps AVPlay free
    // for the cameras and films; those pause the music while they're open and resume it after.
    // The music keeps playing while you move between pages: a small player at the top left shows
    // what's on, and the remote's media keys work on every page. Title, artist and cover come from
    // the MP3 tags of the song that's playing and the next one only (never the whole folder), and
    // the names and lengths learnt that way are kept, so the list shows them from then on.

    var P_MUS = 5;
    var MUS_ROOT = 'media-source://media_source';
    var MUS_ROW_H = 66, MUS_LIST_H = 470, MUS_PAGE_ROWS = 7, MUS_KEEP = 400;
    var MUS_ART = /^(cover|folder|front|album)\.(jpe?g|png)$/i;
    var MUS_FORMATS = [['MP3', 'audio/mpeg'], ['AAC', 'audio/mp4'], ['FLAC', 'audio/flac'], ['OGG', 'audio/ogg'], ['WAV', 'audio/wav']];
    var MUS_ICON = {
        play: '<svg class="glyph" viewBox="0 0 100 100"><path d="M38 26 L76 50 L38 74 Z" fill="currentColor" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/></svg>',
        pause: '<svg class="glyph" viewBox="0 0 100 100" fill="currentColor"><rect x="30" y="26" width="14" height="48" rx="4"/><rect x="56" y="26" width="14" height="48" rx="4"/></svg>',
        prev: '<svg class="glyph" viewBox="0 0 100 100"><path d="M72 28 L40 50 L72 72 Z" fill="currentColor" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/><path d="M30 28 V72" stroke="currentColor" stroke-width="8" stroke-linecap="round"/></svg>',
        next: '<svg class="glyph" viewBox="0 0 100 100"><path d="M28 28 L60 50 L28 72 Z" fill="currentColor" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/><path d="M70 28 V72" stroke="currentColor" stroke-width="8" stroke-linecap="round"/></svg>',
        note: '<svg class="glyph" viewBox="0 0 100 100"><path d="M40 70 V30 L76 22 V62" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/><circle cx="31" cy="70" r="10" fill="currentColor"/><circle cx="67" cy="62" r="10" fill="currentColor"/></svg>',
        folder: '<svg class="glyph" viewBox="0 0 100 100"><path d="M14 30 H40 L48 38 H86 V74 H14 Z" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/></svg>'
    };
    var MUS_HELD = { camera: 'Paused while a camera is open', video: 'Paused while a film plays', hidden: 'Paused' };

    var mus = {
        dirs: null, autoRoot: '', autoTitle: '', path: [], items: [], playable: [], dirArt: {},
        loadedAt: 0, loading: false, error: '', gen: 0, f: null, scrollY: 0, focusShown: false,
        queue: [], order: [], qi: -1, active: false, playing: false, buffering: false, tok: 0, pos: 0, dur: 0, startAt: 0,
        fails: 0, held: null, resumeAfterHold: false, urls: {}, tags: {}, tagOrder: [], art: { id: '', url: '' },
        awake: null, savedAt: 0, lastSec: -1, can: {}, persistTimer: null
    };
    var musNames = H.get('musNames', null) || {};    // { id: { t, a, b } } title, artist, album from the tags
    var musDurs = H.get('musDurs', null) || {};      // { id: seconds }
    var musSaved = H.get('musState', null);          // the last queue and position, for Resume

    // ---------------------------------------------------- Home Assistant's media folder

    function musBrowse(id) {
        return new Promise(function (ok, bad) {
            if (!ha.connected) { bad(new Error('Home Assistant is not connected')); return; }
            haSend('media_source/browse_media', { media_content_id: id }, function (s, res, err) {
                if (s && res) { ok(res); } else { bad(new Error((err && err.message) || 'no answer')); }
            });
        });
    }

    // A signed link Home Assistant serves the file on (the TV's <audio> can't send the token).
    function musResolve(id) {
        var c = mus.urls[id];
        if (c && Date.now() - c.at < 20 * 3600000) { return Promise.resolve(c.url); }
        return new Promise(function (ok, bad) {
            if (!ha.connected) { bad(new Error('Home Assistant is not connected')); return; }
            haSend('media_source/resolve_media', { media_content_id: id }, function (s, res, err) {
                if (!s || !res || !res.url) { bad(new Error((err && err.message) || 'no link for this file')); return; }
                var url = /^https?:/i.test(res.url) ? res.url : H.ha().url + res.url;
                mus.urls[id] = { url: url, at: Date.now() };
                ok(url);
            });
        });
    }

    function musCanPlay(mime) {
        if (!mime) { return false; }
        if (!mus.can.hasOwnProperty(mime)) {
            try { mus.can[mime] = !!$('musAudio').canPlayType(mime); } catch (e) { mus.can[mime] = false; }
        }
        return mus.can[mime];
    }

    function musFormats() {
        var out = [];
        each(MUS_FORMATS, function (f) { out.push(f[0] + (musCanPlay(f[1]) ? ' yes' : ' no')); });
        return out.join(', ');
    }

    // The top folders of My media: Settings > Music folder lists them, and "Automatic" picks Music.
    function musLoadDirs() {
        return musBrowse(MUS_ROOT).then(function (res) {
            var dirs = [], auto = null;
            each(res.children || [], function (c) { if (c.can_expand) { dirs.push([c.media_content_id, c.title]); } });
            each(dirs, function (d) { if (!auto && /^music$/i.test(d[1])) { auto = d; } });
            mus.dirs = dirs;
            mus.autoRoot = auto ? auto[0] : MUS_ROOT;
            mus.autoTitle = auto ? auto[1] : 'My media';
            musDirOptions();
            if (mode === 'settings') { renderSettings(); }
        });
    }

    function musDirOptions() {
        var o = [['', 'Automatic (' + (mus.dirs ? mus.autoTitle : 'a folder named Music') + ')']], have = {};
        if (mus.dirs) {
            o.push([MUS_ROOT, 'All of My media']);
            each(mus.dirs, function (d) { o.push([d[0], d[1]]); have[d[0]] = true; });
        }
        if (cfg.musDir && cfg.musDir !== MUS_ROOT && !have[cfg.musDir]) { o.push([cfg.musDir, cfg.musDirName || 'the saved folder']); }
        if (cfg.musDir === MUS_ROOT && !mus.dirs) { o.push([MUS_ROOT, 'All of My media']); }
        each(SETTINGS_DEF, function (def) { if (def.key === 'musDir') { def.options = o; } });
    }

    function musRootId() { return cfg.musDir || mus.autoRoot || MUS_ROOT; }
    function musRootTitle() {
        var id = musRootId();
        if (id === MUS_ROOT) { return 'My media'; }
        return cfg.musDir ? (cfg.musDirName || 'Music') : (mus.autoTitle || 'Music');
    }

    function musFolderChanged() {
        mus.gen++;
        mus.loading = false;
        mus.path = [];
        mus.items = [];
        mus.playable = [];
        mus.loadedAt = 0;
        mus.error = '';
        mus.f = null;
        mus.scrollY = 0;
        if (pos(P_MUS) >= 0) { musLoad(true); }
    }

    // Natural order, ignoring case: "2 Song" before "10 Song".
    function musSortKey(s) {
        return String(s || '').toLowerCase().replace(/\d+/g, function (n) { return ('0000000000' + n).slice(-10); });
    }

    function musLoad(force) {
        if (mus.loading) { return; }
        if (!force && mus.loadedAt && Date.now() - mus.loadedAt < 120000) { return; }
        if (!H.ha().token || !ha.connected) { musRender(); return; }
        mus.loading = true;
        var gen = ++mus.gen;
        if (!mus.loadedAt) { musRender(); }
        (mus.dirs ? Promise.resolve() : musLoadDirs()).then(function () {
            if (gen !== mus.gen) { return null; }
            if (!mus.path.length) { mus.path = [{ id: musRootId(), title: musRootTitle() }]; }
            return musBrowse(mus.path[mus.path.length - 1].id);
        }).then(function (res) {
            if (gen !== mus.gen || !res) { return; }
            mus.loading = false;
            mus.error = '';
            mus.loadedAt = Date.now();
            musSetItems(res);
            var arrived = page === P_MUS && String(sel[P_MUS] || '').indexOf('edge:') === 0 && !selBeforeEdge[P_MUS];
            if (arrived) { sel[P_MUS] = 'mus'; }
            if (page === P_MUS) { unpark(); }
            musRender();
            if (arrived || page === P_MUS) { applyFocus(); }
        }, function (e) {
            if (gen !== mus.gen) { return; }
            mus.loading = false;
            if (mus.path.length > 1) {          // a folder that went away: back to the music folder
                mus.path = mus.path.slice(0, 1);
                musLoad(true);
                return;
            }
            mus.loadedAt = 0;
            mus.items = [];
            mus.playable = [];
            mus.error = 'Couldn\'t open ' + musRootTitle() + ' on Home Assistant (' + e.message + '). Put your songs in /media/Music, ' +
                'or pick another folder in Settings > Music folder.';
            musRender();
        });
    }

    function musSetItems(res) {
        var dirs = [], tracks = [], art = '', here = res.media_content_id;
        each(res.children || [], function (c) {
            if (c.can_expand) {
                dirs.push({ kind: 'dir', id: c.media_content_id, file: c.title });
            } else if (c.can_play && (c.media_class === 'music' || /^audio\//i.test(c.media_content_type || ''))) {
                tracks.push({ kind: 'track', id: c.media_content_id, file: c.title, mime: c.media_content_type || '', dir: here });
            } else if (!art && c.media_class === 'image' && MUS_ART.test(c.title || '')) {
                art = c.media_content_id;
            }
        });
        function byName(a, b) { var x = musSortKey(a.file), y = musSortKey(b.file); return x < y ? -1 : x > y ? 1 : 0; }
        dirs.sort(byName);
        tracks.sort(byName);
        var playable = [];
        each(tracks, function (t) { t.ok = musCanPlay(t.mime); if (t.ok) { playable.push(t); } });
        if (art) { mus.dirArt[here] = art; } else { delete mus.dirArt[here]; }
        mus.items = dirs.concat(tracks);
        mus.playable = playable;
        if (mus.cameFrom) {
            each(mus.items, function (it, i) { if (it.id === mus.cameFrom) { mus.f = { z: 'item', i: i, c: 0 }; } });
            mus.cameFrom = '';
        }
        musFix();
    }

    // ---------------------------------------------------- names

    // "03 - Artist - Song Title.mp3" -> { title: "Song Title", artist: "Artist" }. A number is a track
    // number only with a separator after it or a leading zero, so "12 Days of Christmas" stays whole.
    function musParseName(file) {
        var s = String(file || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_/g, ' ').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
        var m = /^(?:\d{1,3}\s*[-.)]\s*|0\d\s+)(.+)$/.exec(s);
        if (m) { s = m[1]; }
        var parts = s.split(' - ');
        if (parts.length > 1 && parts[0] && parts.slice(1).join(' - ')) {
            return { title: parts.slice(1).join(' - '), artist: parts[0] };
        }
        return { title: s || String(file || ''), artist: '' };
    }

    function musInfo(t) {
        var g = musNames[t.id], p = musParseName(t.file);
        return { title: (g && g.t) || p.title, artist: (g && g.a) || p.artist, album: (g && g.b) || '' };
    }

    function musClock(s) {
        s = Math.max(0, Math.floor(s || 0));
        var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
        return (h ? h + ':' + pad(m) : m) + ':' + pad(s % 60);
    }

    // Names and lengths are kept on the TV, at most MUS_KEEP of each.
    function musPersistSoon() {
        if (mus.persistTimer) { return; }
        mus.persistTimer = setTimeout(function () {
            mus.persistTimer = null;
            each([musNames, musDurs], function (o) {
                var k = keys(o);
                for (var i = 0; i < k.length - MUS_KEEP; i++) { delete o[k[i]]; }
            });
            H.set('musNames', musNames);
            H.set('musDurs', musDurs);
        }, 5000);
    }

    // ---------------------------------------------------- MP3 tags (ID3v2.2 to 2.4)
    //
    // Only the start of the file is fetched, with a Range request: 64 KB first, then the whole tag
    // if a large cover picture doesn't fit (up to 3 MB). Anything unexpected means "no tags".

    function musRange(url, from, to) {
        return new Promise(function (ok, bad) {
            var x = new XMLHttpRequest();
            try {
                x.open('GET', url, true);
                x.responseType = 'arraybuffer';
                x.timeout = 10000;
                x.setRequestHeader('Range', 'bytes=' + from + '-' + to);
                x.onload = function () {
                    if ((x.status === 206 || x.status === 200) && x.response) { ok(new Uint8Array(x.response)); }
                    else { bad(new Error('HTTP ' + x.status)); }
                };
                x.onerror = function () { bad(new Error('not reachable')); };
                x.ontimeout = function () { bad(new Error('timed out')); };
                x.send();
            } catch (e) {
                bad(e);
            }
        });
    }

    function musSyncsafe(b, i) { return ((b[i] & 0x7f) << 21) | ((b[i + 1] & 0x7f) << 14) | ((b[i + 2] & 0x7f) << 7) | (b[i + 3] & 0x7f); }
    function musBe32(b, i) { return ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3]; }

    // Bytes the tag takes at the start of the file, header included; 0 without one.
    function musId3Size(b) {
        if (b.length < 10 || b[0] !== 0x49 || b[1] !== 0x44 || b[2] !== 0x33 || b[3] < 2 || b[3] > 4) { return 0; }
        return 10 + musSyncsafe(b, 6) + (b[5] & 0x10 ? 10 : 0);
    }

    function musUnsync(b) {                 // 0xFF 0x00 was written for every 0xFF
        var out = new Uint8Array(b.length), n = 0, i;
        for (i = 0; i < b.length; i++) { out[n++] = b[i]; if (b[i] === 0xff && b[i + 1] === 0x00) { i++; } }
        return out.subarray(0, n);
    }

    function musLatin1(b) {
        var s = '', i;
        for (i = 0; i < b.length; i++) { s += String.fromCharCode(b[i]); }
        return s;
    }

    // ID3 text: 0 = ISO-8859-1, 1 = UTF-16 with BOM, 2 = UTF-16BE, 3 = UTF-8. The first value only.
    function musDecode(b, enc) {
        var s = '', i, le = false;
        if (enc === 1 || enc === 2) {
            i = 0;
            if (enc === 1 && b.length > 1) {
                if (b[0] === 0xff && b[1] === 0xfe) { le = true; i = 2; } else if (b[0] === 0xfe && b[1] === 0xff) { i = 2; }
            }
            for (; i + 1 < b.length; i += 2) {
                var c = le ? b[i] | (b[i + 1] << 8) : (b[i] << 8) | b[i + 1];
                if (!c) { break; }
                s += String.fromCharCode(c);
            }
        } else {
            var end = 0;
            while (end < b.length && b[end]) { end++; }
            s = musLatin1(b.subarray(0, end));
            if (enc === 3) { try { s = decodeURIComponent(escape(s)); } catch (e) { /* not valid UTF-8: keep the bytes */ } }
        }
        return s.replace(/^\s+|\s+$/g, '');
    }

    function musFrame(id, d, out) {
        var key = { TIT2: 't', TT2: 't', TPE1: 'a', TP1: 'a', TPE2: 'aa', TP2: 'aa', TALB: 'b', TAL: 'b' }[id];
        if (key) {
            if (!out[key] && d.length > 1) { out[key] = musDecode(d.subarray(1), d[0]); }
            return;
        }
        if ((id !== 'APIC' && id !== 'PIC') || d.length < 8) { return; }
        var enc = d[0], p = 1, mime, q;
        if (id === 'PIC') {
            mime = musLatin1(d.subarray(1, 4)).toLowerCase();
            p = 4;
        } else {
            q = 1;
            while (q < d.length && d[q]) { q++; }
            mime = musLatin1(d.subarray(1, q)).toLowerCase();
            p = q + 1;
        }
        if (mime.indexOf('/') < 0) { mime = 'image/' + mime; }
        mime = mime.replace('/jpg', '/jpeg');
        var type = d[p];
        p++;
        q = p;
        if (enc === 1 || enc === 2) { while (q + 1 < d.length && (d[q] || d[q + 1])) { q += 2; } q += 2; }
        else { while (q < d.length && d[q]) { q++; } q++; }
        if (q >= d.length || !/^image\/(jpeg|png|gif|webp|bmp)$/.test(mime)) { return; }
        if (out.pic && (out.pic.type === 3 || type !== 3)) { return; }      // the front cover wins
        out.pic = { mime: mime, type: type, data: d.subarray(q) };
    }

    function musId3(all) {
        var size = musId3Size(all);
        if (!size) { return null; }
        var ver = all[3], flags = all[5], b = all.subarray(10, Math.min(all.length, size)), i = 0, out = {};
        if (ver < 4 && (flags & 0x80)) { b = musUnsync(b); }
        if (ver > 2 && (flags & 0x40) && b.length > 4) { i = ver === 3 ? 4 + musBe32(b, 0) : musSyncsafe(b, 0); }
        var idLen = ver === 2 ? 3 : 4, hdr = ver === 2 ? 6 : 10;
        while (i + hdr <= b.length) {
            var id = musLatin1(b.subarray(i, i + idLen));
            if (!/^[A-Z0-9]+$/.test(id)) { break; }                      // padding
            var len = ver === 2 ? (b[i + 3] << 16) | (b[i + 4] << 8) | b[i + 5] : ver === 4 ? musSyncsafe(b, i + 4) : musBe32(b, i + 4);
            var ff = ver === 2 ? 0 : b[i + 9], start = i + hdr, end = start + len;
            if (end > b.length) { break; }                               // cut off: the rest wasn't fetched
            var d = b.subarray(start, end);
            var skip = ver === 3 ? (ff & 0xc0) : ver === 4 ? (ff & 0x0c) : 0;   // compressed or encrypted
            if (ver === 4 && (ff & 0x40)) { d = d.subarray(1); }               // group byte
            if (ver === 4 && (ff & 0x01)) { d = d.subarray(4); }               // data length
            if (ver === 4 && (ff & 0x02)) { d = musUnsync(d); }
            if (!skip && d.length) { musFrame(id, d, out); }
            i = end;
        }
        if (!out.a && out.aa) { out.a = out.aa; }
        delete out.aa;
        return out;
    }

    // Tags for a song: its names are kept for the list, its cover becomes a blob URL. At most 6
    // covers are held; older ones are let go.
    function musTags(t) {
        if (!t || mus.tags[t.id]) { return; }
        mus.tags[t.id] = { art: '', done: false };
        mus.tagOrder.push(t.id);
        while (mus.tagOrder.length > 6) {
            var old = mus.tagOrder.shift(), cur = musCur();
            if (cur && cur.id === old) { mus.tagOrder.push(old); break; }
            if (mus.tags[old] && mus.tags[old].art) { try { URL.revokeObjectURL(mus.tags[old].art); } catch (e) { /* gone */ } }
            delete mus.tags[old];
        }
        function done(tag) {
            var slot = mus.tags[t.id];
            if (!slot) { return; }
            slot.done = true;
            if (tag && (tag.t || tag.a || tag.b)) {
                musNames[t.id] = { t: tag.t || '', a: tag.a || '', b: tag.b || '' };
                musPersistSoon();
            }
            if (tag && tag.pic) {
                try { slot.art = URL.createObjectURL(new Blob([tag.pic.data], { type: tag.pic.mime })); } catch (e) { slot.art = ''; }
            }
            var c = musCur();
            if (c && c.id === t.id) { musArt(); musRenderNow(); musMini(); }
            musRenderList();
        }
        if (!/mpeg|mp3/i.test(t.mime || '')) { done(null); return; }
        musResolve(t.id).then(function (url) {
            return musRange(url, 0, 65535).then(function (b) {
                var need = musId3Size(b);
                if (!need || need <= b.length || need > 3 * 1048576) { return b; }
                return musRange(url, 0, need - 1).then(null, function () { return b; });
            });
        }).then(function (b) { done(musId3(b)); }, function () { done(null); });
    }

    // The card's picture: the song's own cover, else cover.jpg / folder.jpg in its folder.
    function musArt() {
        var t = musCur(), want = '', tag = t && mus.tags[t.id];
        if (tag && tag.art) { want = tag.art; }
        if (want || !t || !mus.dirArt[t.dir]) { musShowArt(t ? t.id : '', want); return; }
        if (tag && !tag.done) { return; }                          // the song's own cover may still come
        musResolve(mus.dirArt[t.dir]).then(function (url) {
            var c = musCur();
            if (c && c.id === t.id && !(mus.tags[t.id] && mus.tags[t.id].art)) { musShowArt(t.id, url); }
        }, function () { /* no picture */ });
    }

    function musShowArt(id, url) {
        mus.art = { id: id, url: url };
        var el = $('musArt');
        if (!el) { return; }
        el.style.backgroundImage = url ? 'url("' + url + '")' : '';
        el.className = url ? 'pic' : '';
    }

    // ---------------------------------------------------- playing

    function musCur() { return mus.qi >= 0 && mus.qi < mus.order.length ? mus.queue[mus.order[mus.qi]] || null : null; }

    function musShuffled(n, first) {
        var o = [], i, j, x;
        for (i = 0; i < n; i++) { if (i !== first) { o.push(i); } }
        for (i = o.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); x = o[i]; o[i] = o[j]; o[j] = x; }
        if (first >= 0) { o.unshift(first); }
        return o;
    }

    function musLinear(n) { var o = []; for (var i = 0; i < n; i++) { o.push(i); } return o; }

    // start: index in the playable songs of this folder, -1 = any (shuffled) or the first
    function musPlayFolder(start, shuffle) {
        if (!mus.playable.length) { return; }
        if (shuffle !== undefined && cfg.musShuffle !== shuffle) { cfg.musShuffle = shuffle; save('musShuffle'); }
        mus.queue = mus.playable.slice(0);
        var n = mus.queue.length;
        if (cfg.musShuffle) {
            mus.order = musShuffled(n, start >= 0 ? start : Math.floor(Math.random() * n));
            mus.qi = 0;
        } else {
            mus.order = musLinear(n);
            mus.qi = Math.max(0, start);
        }
        mus.fails = 0;
        musStart(0);
    }

    function musStart(at) {
        var t = musCur(), tok = ++mus.tok, a = $('musAudio');
        if (!t) { musStop(); return; }
        mus.active = true;
        mus.held = null;
        mus.playing = true;
        mus.buffering = true;
        mus.pos = at || 0;
        mus.startAt = at || 0;
        mus.dur = musDurs[t.id] || 0;
        mus.lastSec = -1;
        musAwake(true);
        musShowArt(t.id, '');
        musTags(t);
        musArt();
        musRenderNow();
        musRenderList();
        musMini();
        musSave();
        musResolve(t.id).then(function (url) {
            if (tok !== mus.tok) { return; }
            a.src = url;
            musPlayEl();
        }, function (e) {
            if (tok === mus.tok) { musFail(e.message); }
        });
    }

    function musPlayEl() {
        var a = $('musAudio'), tok = mus.tok, p;
        try { p = a.play(); } catch (e) { musFail(e.message || String(e)); return; }
        if (p && p.then) {
            p.then(null, function (e) {
                if (tok !== mus.tok || (e && e.name === 'AbortError')) { return; }
                if (e && e.name === 'NotAllowedError') {               // a desktop browser wants a key press first
                    mus.playing = false;
                    musAwake(false);
                    musRenderNow();
                    musMini();
                    toast('Press Play to start the music', 4000);
                    return;
                }
                musFail((e && (e.message || e.name)) || 'play refused');
            });
        }
    }

    // Lets go of the file, so the TV's decoder is free for a camera or a film.
    function musRelease() {
        var a = $('musAudio');
        try { a.pause(); } catch (e) { /* not playing */ }
        if (a.getAttribute('src')) {
            a.removeAttribute('src');
            try { a.load(); } catch (e) { /* nothing loaded */ }
        }
    }

    function musToggle() {
        if (!mus.active) { musResume(); return; }
        if (mus.held && mus.held !== 'hidden') { return; }
        if (mus.held) { mus.held = null; }
        var a = $('musAudio');
        if (mus.playing) {
            mus.pos = a.currentTime || mus.pos;
            try { a.pause(); } catch (e) { /* already */ }
            mus.playing = false;
            musAwake(false);
            musSave();
        } else if (a.getAttribute('src')) {
            mus.playing = true;
            musAwake(true);
            musPlayEl();
        } else {
            musStart(mus.pos);
            return;
        }
        musRenderNow();
        musRenderList();
        musMini();
    }

    // manual: Next on the remote or the card, which wraps even with Repeat off
    function musNext(manual) {
        if (!mus.active) { return; }
        var n = mus.order.length;
        if (mus.qi < n - 1) {
            mus.qi++;
        } else if (cfg.musRepeat === 'off' && !manual) {
            mus.qi = 0;                              // the end: back to the first song, waiting
            mus.pos = 0;
            mus.tok++;
            musRelease();
            mus.playing = false;
            musAwake(false);
            musSave();
            musRenderNow();
            musRenderList();
            musMini();
            return;
        } else {
            if (cfg.musShuffle && n > 2) {           // a new order for the next round, not starting with the song just heard
                var last = mus.order[mus.qi];
                do { mus.order = musShuffled(n, -1); } while (mus.order[0] === last);
            }
            mus.qi = 0;
        }
        musStart(0);
    }

    function musPrev() {
        if (!mus.active) { return; }
        var a = $('musAudio');
        if ((a.currentTime || mus.pos) > 4 && a.getAttribute('src')) {
            try { a.currentTime = 0; } catch (e) { /* not seekable */ }
            mus.pos = 0;
            if (!mus.playing) { musToggle(); }
            return;
        }
        mus.qi = mus.qi > 0 ? mus.qi - 1 : mus.order.length - 1;
        musStart(0);
    }

    function musEnded() {
        if (cfg.musRepeat === 'one') { musStart(0); } else { musNext(false); }
    }

    // Stop ends the session; Resume (or Play on the remote) picks it up again.
    function musStop() {
        if (mus.active) { mus.pos = $('musAudio').currentTime || mus.pos; musSave(); }
        mus.tok++;
        musRelease();
        mus.active = false;
        mus.playing = false;
        mus.buffering = false;
        mus.held = null;
        musAwake(false);
        musShowArt('', '');
        musFix();
        musRenderNow();
        musRenderList();
        musMini();
        applyFocus();
    }

    function musFail(msg) {
        var t = musCur(), title = t ? musInfo(t).title : 'this song';
        H.set('musLast', { at: Date.now(), title: title, error: msg });
        mus.fails++;
        if (mus.fails >= mus.order.length) {
            musStop();
            toast('The music stopped: ' + title + ' wouldn\'t play (' + msg + ')', 7000);
            return;
        }
        toast('Skipped ' + title + ': ' + msg, 5000);
        musNext(true);
    }

    function musSetShuffle(on) {
        cfg.musShuffle = on;
        save('musShuffle');
        if (mus.active && mus.order.length > 1) {
            var cur = mus.order[mus.qi];
            if (on) { mus.order = musShuffled(mus.order.length, cur); mus.qi = 0; }
            else { mus.order = musLinear(mus.queue.length); mus.qi = cur; }
            musSave();
        }
        musRenderNow();
    }

    function musCycleRepeat() {
        var o = ['all', 'one', 'off'];
        cfg.musRepeat = o[(o.indexOf(cfg.musRepeat) + 1) % o.length];
        save('musRepeat');
        musRenderNow();
    }

    // A camera, a film or leaving Haven: the file is let go and the spot remembered.
    function musHold(reason) {
        if (!mus.active) { return; }
        if (!mus.held) { mus.resumeAfterHold = mus.playing; }
        mus.held = reason;
        var a = $('musAudio');
        if (a.getAttribute('src')) { mus.pos = a.currentTime || mus.pos; }
        mus.tok++;
        musRelease();
        mus.playing = false;
        mus.buffering = false;
        musAwake(false);
        musSave();
        musRenderNow();
        musRenderList();
        musMini();
    }

    // play: carry on if it was playing (after a camera or a film); after leaving Haven it waits for Play.
    function musUnhold(reason, play) {
        if (!mus.active || mus.held !== reason) { return; }
        if (play && mus.resumeAfterHold) { musStart(mus.pos); return; }
        mus.held = null;
        musRenderNow();
        musMini();
    }

    // The shell applies a downloaded design update after 20 s without a key press, which would cut
    // the music off. While it plays, Haven tells the shell it's in use, as during a film.
    function musAwake(on) {
        clearInterval(mus.awake);
        mus.awake = null;
        if (!on) { return; }
        mus.awake = setInterval(function () {
            try {
                var ev = document.createEvent('Event');
                ev.initEvent('keydown', true, true);
                document.dispatchEvent(ev);
            } catch (e) { /* nothing to do */ }
        }, 10000);
    }

    function musSave() {
        var t = musCur();
        if (!t) { return; }
        var q = mus.queue, order = mus.order, qi = mus.qi;
        if (q.length > MUS_KEEP) {                   // a very long queue: the songs from here on
            q = [];
            for (var i = qi; i < order.length && q.length < MUS_KEEP; i++) { q.push(mus.queue[order[i]]); }
            order = musLinear(q.length);
            qi = 0;
        }
        var inf = musInfo(t), list = [];
        each(q, function (s) { list.push({ id: s.id, file: s.file, mime: s.mime, dir: s.dir }); });
        musSaved = { at: Date.now(), queue: list, order: order, qi: qi, pos: Math.floor(mus.pos || 0), title: inf.title, artist: inf.artist };
        mus.savedAt = Date.now();
        H.set('musState', musSaved);
    }

    function musResume() {
        var s = musSaved;
        if (!s || !s.queue || !s.queue.length) { return; }
        mus.queue = [];
        each(s.queue, function (t) { mus.queue.push({ kind: 'track', id: t.id, file: t.file, mime: t.mime, dir: t.dir, ok: musCanPlay(t.mime) }); });
        var n = mus.queue.length;
        mus.order = s.order && s.order.length === n ? s.order.slice(0) : musLinear(n);
        mus.qi = s.qi >= 0 && s.qi < n ? s.qi : 0;
        mus.fails = 0;
        musStart(s.pos || 0);
        applyFocus();
    }

    function musTick() {
        var a = $('musAudio');
        if (mus.held || !a.getAttribute('src')) { return; }
        mus.pos = a.currentTime || 0;
        var sec = Math.floor(mus.pos);
        if (sec === mus.lastSec) { return; }
        mus.lastSec = sec;
        var pct = mus.dur > 0 ? Math.min(100, mus.pos / mus.dur * 100) : 0;
        var fill = $('musFill');
        if (fill) { fill.style.width = pct + '%'; }
        var p = $('musPos');
        if (p) { p.textContent = musClock(mus.pos); }
        $('musMiniFill').style.width = pct + '%';
        if (mus.playing && Date.now() - mus.savedAt > 15000) { musSave(); }
    }

    function musInit() {
        var a = $('musAudio');
        a.preload = 'auto';
        a.addEventListener('loadedmetadata', function () {
            var t = musCur();
            if (mus.startAt > 1) { try { a.currentTime = mus.startAt; } catch (e) { /* from the start */ } }
            mus.startAt = 0;
            if (t && isFinite(a.duration) && a.duration > 0) {
                mus.dur = a.duration;
                if (musDurs[t.id] !== Math.round(a.duration)) { musDurs[t.id] = Math.round(a.duration); musPersistSoon(); }
                var d = $('musDur');
                if (d) { d.textContent = musClock(mus.dur); }
            }
        });
        a.addEventListener('playing', function () {
            if (!a.getAttribute('src')) { return; }
            mus.buffering = false;
            mus.fails = 0;
            musRenderNow();
            var n = mus.qi + 1 < mus.order.length ? mus.queue[mus.order[mus.qi + 1]] : null;
            if (n) { musResolve(n.id).then(function () { musTags(n); }, function () { /* tried again when it's on */ }); }
        });
        a.addEventListener('waiting', function () {
            if (!a.getAttribute('src') || mus.buffering) { return; }
            mus.buffering = true;
            musRenderNow();
        });
        a.addEventListener('timeupdate', musTick);
        a.addEventListener('ended', function () { if (a.getAttribute('src')) { musEnded(); } });
        a.addEventListener('error', function () {
            if (!a.getAttribute('src') || !mus.active || mus.held) { return; }
            var code = a.error ? a.error.code : 0;
            musFail(code === 4 ? 'the file is missing, or this TV can\'t play it' : code === 2 ? 'network error' : code === 3 ? 'the file is damaged' : 'player error ' + code);
        });
        musDirOptions();
        musMini();
    }

    // ---------------------------------------------------- remote

    // Media keys on every page (not in the film or camera player, which use their own).
    function musMediaKey(k) {
        var pp = k === KEY.PLAYPAUSE || (k === KEY.SPACE && !H.isTV);
        if (!(pp || k === KEY.PLAY || k === KEY.PAUSE || k === KEY.STOP || k === KEY.FF || k === KEY.RW)) { return false; }
        if (!mus.active) {
            if ((pp || k === KEY.PLAY) && musSaved && screenOn(P_MUS)) { musResume(); return true; }
            return false;
        }
        if (pp) { musToggle(); }
        else if (k === KEY.PLAY) { if (!mus.playing) { musToggle(); } }
        else if (k === KEY.PAUSE) { if (mus.playing) { musToggle(); } }
        else if (k === KEY.STOP) { musStop(); }
        else if (k === KEY.FF) { musNext(true); }
        else if (k === KEY.RW) { musPrev(); }
        return true;
    }

    // Focus on the page: the card's buttons ('ctl'), Play all / Shuffle ('act'), or a row of the list ('item').
    function musCtl() {
        if (mus.active) { return ['prev', 'pp', 'next', 'shuffle', 'repeat']; }
        return musSaved && musSaved.queue && musSaved.queue.length ? ['resume'] : [];
    }

    function musZones() {
        var z = [];
        if (musCtl().length) { z.push('ctl'); }
        if (mus.playable.length) { z.push('act'); }
        return z;
    }

    function musHasFocus() { return musZones().length > 0 || mus.items.length > 0; }

    function musFix() {
        var zones = musZones(), f = mus.f;
        if (!f) {      // arriving: Play / Pause, else Resume, else Play all, else the first row
            f = mus.f = { z: zones.length ? zones[0] : 'item', i: 0, c: mus.active ? 1 : 0 };
        }
        if (f.z === 'item' && !mus.items.length) { f.z = zones[zones.length - 1] || 'item'; }
        if (f.z !== 'item' && zones.indexOf(f.z) < 0) { f.z = mus.items.length ? 'item' : zones[0] || 'item'; }
        f.i = Math.max(0, Math.min(f.i, mus.items.length - 1));
        var n = f.z === 'ctl' ? musCtl().length : f.z === 'act' ? 2 : 1;
        f.c = Math.max(0, Math.min(f.c, n - 1));
    }

    function musMoveV(dir) {
        var zones = musZones(), f = mus.f;
        if (f.z === 'item') {
            if (dir > 0) { if (f.i < mus.items.length - 1) { f.i++; } }
            else if (f.i > 0) { f.i--; }
            else if (zones.length) { f.z = zones[zones.length - 1]; f.c = f.z === 'ctl' && mus.active ? 1 : 0; }
            else { toTabs(); return; }
        } else {
            var at = zones.indexOf(f.z) + dir;
            if (at < 0) { toTabs(); return; }
            if (at >= zones.length) {
                if (!mus.items.length) { return; }
                f.z = 'item';
            } else {
                f.z = zones[at];
                f.c = f.z === 'ctl' && mus.active ? 1 : 0;
            }
        }
        musScroll();
        applyFocus();
    }

    function musMoveH(dir) {
        var f = mus.f, n = f.z === 'ctl' ? musCtl().length : f.z === 'act' ? 2 : 0;
        if (f.z === 'item' || (dir < 0 && f.c === 0) || (dir > 0 && f.c >= n - 1)) { toEdge(dir < 0 ? 'l' : 'r'); return; }
        f.c += dir;
        applyFocus();
    }

    function musOk() {
        var f = mus.f;
        if (f.z === 'ctl') {
            var b = musCtl()[f.c];
            if (b === 'prev') { musPrev(); }
            else if (b === 'pp') { musToggle(); }
            else if (b === 'next') { musNext(true); }
            else if (b === 'shuffle') { musSetShuffle(!cfg.musShuffle); }
            else if (b === 'repeat') { musCycleRepeat(); }
            else if (b === 'resume') { musResume(); f.c = 1; }
        } else if (f.z === 'act') {
            musPlayFolder(-1, f.c === 1);            // Play all: in order; Shuffle all: shuffled
            f.z = 'ctl';                             // the card's buttons come next
            f.c = 1;
        } else {
            var it = mus.items[f.i];
            if (!it) { return; }
            if (it.kind === 'dir') { musOpen(it); return; }
            if (!it.ok) { toast('This TV can\'t play ' + (it.mime || 'this kind of file') + ' files.', 4000); return; }
            musPlayFolder(mus.playable.indexOf(it));
        }
        musFix();
        applyFocus();
    }

    function musOpen(dir) {
        mus.path.push({ id: dir.id, title: dir.file });
        mus.f = { z: 'item', i: 0, c: 0 };
        mus.scrollY = 0;
        mus.gen++;
        mus.loading = false;
        mus.items = [];
        mus.playable = [];
        mus.loadedAt = 0;
        musLoad(true);
    }

    // Back in a folder: up one level, with the focus on the folder you were in.
    function musUp() {
        var from = mus.path.pop();
        mus.gen++;
        mus.loading = false;
        mus.loadedAt = 0;
        mus.items = [];
        mus.playable = [];
        mus.f = { z: 'item', i: 0, c: 0 };
        mus.cameFrom = from ? from.id : '';
        mus.scrollY = 0;
        musLoad(true);
    }

    function onMusKey(k) {
        if (!musHasFocus()) {
            if (k === KEY.LEFT) { toEdge('l'); return true; }
            if (k === KEY.RIGHT) { toEdge('r'); return true; }
            if (k === KEY.UP) { toTabs(); return true; }
            if (isBack(k)) { if (mus.path.length > 1) { musUp(); } else { showPage(startPage()); } return true; }
            return k === KEY.DOWN || k === KEY.ENTER;
        }
        musFix();
        var f = mus.f;
        if (k === KEY.UP) { musMoveV(-1); }
        else if (k === KEY.DOWN) { musMoveV(1); }
        else if (k === KEY.LEFT) { musMoveH(-1); }
        else if (k === KEY.RIGHT) { musMoveH(1); }
        else if (k === KEY.ENTER) { musOk(); }
        else if (k === KEY.CH_UP || k === KEY.PAGE_UP || k === KEY.CH_DOWN || k === KEY.PAGE_DOWN) {
            if (!mus.items.length) { return true; }
            var dir = k === KEY.CH_UP || k === KEY.PAGE_UP ? 1 : -1;
            if (f.z !== 'item') { if (dir > 0) { f.z = 'item'; f.i = 0; } }
            else { f.i = Math.max(0, Math.min(mus.items.length - 1, f.i + dir * MUS_PAGE_ROWS)); }
            musScroll();
            applyFocus();
        } else if (isBack(k)) {
            if (mus.path.length > 1) { musUp(); } else { showPage(startPage()); }
        } else { return false; }
        return true;
    }

    // ---------------------------------------------------- on screen

    function musRender() {
        var area = $('musArea');
        if (!area) { return; }
        var msg = '';
        if (!H.ha().token) { msg = 'Add a long-lived access token to shell-config.js (see the README) to play music from Home Assistant.'; }
        else if (!ha.connected && !mus.loadedAt) { msg = ha.authFailed ? 'Home Assistant rejected the token.' : 'Connecting to Home Assistant...'; }
        else if (mus.error) { msg = mus.error; }
        else if (!mus.loadedAt) { msg = 'Loading your music...'; }
        else if (!mus.items.length) {
            msg = 'No songs in ' + (mus.path.length ? mus.path[mus.path.length - 1].title : musRootTitle()) + ' yet. Copy MP3s to the media folder on Home Assistant ' +
                '(/media/Music, the "media" folder on the Samba share).';
        }
        area.innerHTML =
            '<div id="musNow"><div id="musArt">' + MUS_ICON.note + '</div><div class="minfo">' +
                '<div class="mkick" id="musKick"></div><div class="mtitle" id="musTitle"></div><div class="msub" id="musSub"></div>' +
                '<div class="mbar" id="musBar"><b id="musFill"></b></div><div class="mtimes" id="musTimes"><span id="musPos"></span><span id="musDur"></span></div>' +
                '<div class="mctl" id="musCtl"></div></div></div>' +
            '<div id="musHead"><h3 id="musPath"></h3><div class="mact" id="musAct"></div></div>' +
            '<div id="musList"><div id="musTrack"></div></div>' +
            (msg ? '<div class="empty">' + esc(msg) + '</div>' : '');
        if (mus.art.url) { musShowArt(mus.art.id, mus.art.url); }
        musRenderNow();
        musRenderHead();
        musScroll();
    }

    function musFocusOn() { return page === P_MUS && sel[P_MUS] === 'mus' && tabFocus === null && mode === 'dock'; }

    function musBtn(b, focused) {
        var cls = 'mbtn', inner;
        if (b === 'prev' || b === 'next') { cls += ' round'; inner = MUS_ICON[b]; }
        else if (b === 'pp') { cls += ' round big'; inner = mus.playing ? MUS_ICON.pause : MUS_ICON.play; }
        else if (b === 'shuffle') { cls += ' chip' + (cfg.musShuffle ? ' on' : ''); inner = 'Shuffle'; }
        else if (b === 'repeat') { cls += ' chip' + (cfg.musRepeat !== 'off' ? ' on' : ''); inner = cfg.musRepeat === 'one' ? 'Repeat one' : cfg.musRepeat === 'all' ? 'Repeat all' : 'Repeat off'; }
        else { cls += ' chip wide'; inner = MUS_ICON.play + '<span>Resume</span>'; }
        return '<span class="' + cls + (focused ? ' focused' : '') + '">' + inner + '</span>';
    }

    function musRenderNow() {
        var kick = $('musKick');
        if (!kick) { return; }
        var t = musCur(), on = musFocusOn() && mus.f && mus.f.z === 'ctl', html = '', title, sub, k;
        if (mus.active && t) {
            var inf = musInfo(t);
            k = mus.held ? MUS_HELD[mus.held] : mus.buffering && mus.playing ? 'Loading...' : mus.playing ? 'Now playing' : 'Paused';
            title = inf.title;
            sub = [inf.artist, inf.album].join(' · ').replace(/^ · | · $/g, '');
            if (mus.order.length > 1) { sub += (sub ? '   ' : '') + (mus.qi + 1) + ' of ' + mus.order.length; }
        } else if (musSaved && musSaved.queue && musSaved.queue.length) {
            k = 'Last played';
            title = musSaved.title || 'Your last song';
            sub = (musSaved.artist ? musSaved.artist + '   ' : '') + 'Resume where you left off, or pick a song below';
        } else {
            k = 'Music';
            title = 'Nothing playing';
            sub = mus.playable.length ? 'Pick a song below, or Play all' : '';
        }
        kick.textContent = k;
        $('musTitle').textContent = title;
        $('musSub').textContent = sub;
        var live = mus.active && !!t;
        $('musBar').style.visibility = live ? 'visible' : 'hidden';
        $('musTimes').style.visibility = live ? 'visible' : 'hidden';
        if (live) {
            $('musFill').style.width = (mus.dur > 0 ? Math.min(100, mus.pos / mus.dur * 100) : 0) + '%';
            $('musPos').textContent = musClock(mus.pos);
            $('musDur').textContent = mus.dur ? musClock(mus.dur) : '';
        }
        each(musCtl(), function (b, i) {
            if (b === 'shuffle') { html += '<span class="sep"></span>'; }
            html += musBtn(b, on && mus.f.c === i);
        });
        $('musCtl').innerHTML = html;
        if (!live && !mus.art.url) { musShowArt('', ''); }
    }

    function musRenderHead() {
        var p = $('musPath');
        if (!p) { return; }
        var names = [];
        each(mus.path.length ? mus.path : [{ title: musRootTitle() }], function (x) { names.push(esc(x.title)); });
        var dirs = mus.items.length - mus.items.filter(function (it) { return it.kind === 'track'; }).length, songs = mus.items.length - dirs;
        var count = [];
        if (songs) { count.push(songs + (songs === 1 ? ' song' : ' songs')); }
        if (dirs) { count.push(dirs + (dirs === 1 ? ' folder' : ' folders')); }
        p.innerHTML = names.join(' <i>&rsaquo;</i> ') + (count.length ? '<span>' + count.join(', ') + '</span>' : '');
        var on = musFocusOn() && mus.f && mus.f.z === 'act', html = '';
        if (mus.playable.length) {
            html = '<span class="mbtn chip wide' + (on && mus.f.c === 0 ? ' focused' : '') + '">' + MUS_ICON.play + '<span>Play all</span></span>' +
                '<span class="mbtn chip wide' + (on && mus.f.c === 1 ? ' focused' : '') + '">Shuffle all</span>';
        }
        $('musAct').innerHTML = html;
    }

    function musRowHtml(it, i, focused) {
        var cls = 'mrow' + (focused ? ' focused' : ''), n, t, a, d = '';
        if (it.kind === 'dir') {
            cls += ' dir';
            n = MUS_ICON.folder;
            t = esc(it.file);
            a = 'Folder';
        } else {
            var cur = musCur(), inf = musInfo(it);
            if (mus.active && cur && cur.id === it.id) {
                cls += ' cur';
                n = '<span class="eq' + (mus.playing && !mus.buffering ? '' : ' still') + '"><i></i><i></i><i></i></span>';
            } else {
                n = String(mus.playable.indexOf(it) + 1 || '');
            }
            if (!it.ok) { cls += ' no'; n = ''; }
            t = esc(inf.title);
            a = it.ok ? esc(inf.artist) : 'This TV can\'t play this file';
            d = musDurs[it.id] ? musClock(musDurs[it.id]) : '';
        }
        return '<div class="' + cls + '" style="top:' + (i * MUS_ROW_H) + 'px"><span class="n">' + n + '</span><span class="t">' + t +
            '</span><span class="a">' + a + '</span><span class="d">' + d + '</span></div>';
    }

    // Only the rows near the screen are in the page, so a big folder stays light on the TV.
    function musRenderList() {
        var track = $('musTrack');
        if (!track) { return; }
        var on = musFocusOn() && mus.f && mus.f.z === 'item';
        var first = Math.max(0, Math.floor(mus.scrollY / MUS_ROW_H) - 1);
        var last = Math.min(mus.items.length - 1, Math.ceil((mus.scrollY + MUS_LIST_H) / MUS_ROW_H) + 1), html = '';
        for (var i = first; i <= last; i++) { html += musRowHtml(mus.items[i], i, on && mus.f.i === i); }
        track.innerHTML = html;
        track.style.height = (mus.items.length * MUS_ROW_H) + 'px';
        track.style.transform = 'translate3d(0,' + (-mus.scrollY) + 'px,0)';
        var more = mus.items.length * MUS_ROW_H > mus.scrollY + MUS_LIST_H + 4;
        $('musList').className = (mus.scrollY > 0 ? 'fade-t' : '') + (more ? ' fade-b' : '');
    }

    function musScroll() {
        var f = mus.f;
        if (f && f.z === 'item') {
            var top = f.i * MUS_ROW_H;
            if (top < mus.scrollY) { mus.scrollY = top; }
            else if (top + MUS_ROW_H > mus.scrollY + MUS_LIST_H) { mus.scrollY = top + MUS_ROW_H - MUS_LIST_H; }
        }
        mus.scrollY = Math.max(0, Math.min(mus.scrollY, Math.max(0, mus.items.length * MUS_ROW_H - MUS_LIST_H)));
        musRenderList();
    }

    function musApplyFocus() {
        var on = musFocusOn();
        if (!on && !mus.focusShown) { return; }
        mus.focusShown = on;
        if (mus.f) { musFix(); }
        musRenderNow();
        musRenderHead();
        musRenderList();
    }

    // The small player at the top left, on every page but Music.
    function musMini() {
        var el = $('musMini');
        if (!el) { return; }
        var t = musCur(), show = mus.active && !!t && (page !== P_MUS || saver.on);   // the saver hides the Music page too
        el.hidden = !show;
        // the corner it shares: Home's wallpaper name moves up and the Library ends higher meanwhile
        if (show) { document.documentElement.classList.add('musmini'); } else { document.documentElement.classList.remove('musmini'); }
        if (!show) { return; }
        var inf = musInfo(t);
        el.className = mus.playing && !mus.buffering ? '' : 'still';
        $('musMiniText').textContent = inf.title + (inf.artist ? ' · ' + inf.artist : '');
        $('musMiniFill').style.width = (mus.dur > 0 ? Math.min(100, mus.pos / mus.dur * 100) : 0) + '%';
    }

    function musOnConnect() {
        if (pos(P_MUS) >= 0 && (page === P_MUS || !mus.loadedAt)) { musLoad(true); }
        else if (!mus.dirs && mode === 'settings') { musLoadDirs().then(null, function () { /* tried again later */ }); }
    }

    function musStatus() {
        var parts = [screenOn(P_MUS) ? 'shown' : 'hidden (Settings > Screens)', musRootTitle()];
        if (mus.loadedAt) { parts.push(mus.playable.length + ' songs here'); }
        if (mus.error) { parts.push('problem: ' + mus.error); }
        var t = musCur();
        if (mus.active && t) { parts.push((mus.playing ? 'playing ' : 'paused at ') + musInfo(t).title); }
        parts.push('plays ' + musFormats());
        var l = H.get('musLast', null);
        if (l && l.error) { parts.push('last problem: ' + l.title + ', ' + l.error + ' (' + hhmm(new Date(l.at)) + ')'); }
        return parts.join(' · ');
    }

    // For checking from a browser console or the tests; signed links stay inside.
    window.HavenMusic = {
        state: function () {
            var t = musCur();
            return { active: mus.active, playing: mus.playing, held: mus.held, buffering: mus.buffering, pos: mus.pos, dur: mus.dur,
                     song: t ? musInfo(t) : null, index: mus.qi, queue: mus.order.length, shuffle: cfg.musShuffle, repeat: cfg.musRepeat,
                     folder: mus.path.length ? mus.path[mus.path.length - 1].title : '', items: mus.items.length, playable: mus.playable.length,
                     error: mus.error, focus: mus.f, art: !!mus.art.url, saved: !!musSaved };
        },
        formats: musFormats, parseName: musParseName, id3: musId3, browse: musBrowse, status: musStatus,
        tags: function (id) { return { names: musNames[id] || null, length: musDurs[id] || 0, cover: !!(mus.tags[id] && mus.tags[id].art) }; }
    };

    // ------------------------------------------------------------------ Media page
    //
    // The optional 8th page, off until you turn it on in Settings > Screens: a gallery of Home
    // Assistant's media folder (My media, /media on Home Assistant OS). Folders, photos and videos
    // come over the widgets' WebSocket like the Music page's songs (media_source/browse_media),
    // each file on a signed link (media_source/resolve_media).
    //
    // Thumbnails: Home Assistant gives none, so the Haven package's haven_media_thumbs.py makes them
    // in /media/.haven (hidden from the media browser): .haven/t/<path>.jpg for the grid and
    // .haven/s/<path>.jpg, at most 1920x1080 and turned the right way up, for full screen. Opening a
    // folder asks Home Assistant to make the ones it's missing (shell_command.haven_media_folder),
    // so only folders you browse are done. Until they're there (or without the package) the TV
    // makes its own, one photo at a time, kept in memory while Haven runs; videos show an icon.
    //
    // OK on a photo opens it full screen: Left / Right go through the folder, OK or Play runs a
    // slideshow. Videos play in the Jellyfin player's screen (music pauses meanwhile). The
    // slideshow's pace, order and videos are chips in the page's header.

    var P_MED = 7;
    var MED_ROOT = 'media-source://media_source';
    var MED_COLS = 6, MED_TW = 268, MED_TH = 201, MED_STEP_X = 292, MED_ROW_H = 262, MED_VIEW_H = 830, MED_ROWS_SEEN = 3;
    var MED_THUMB_CAP = 150;           // thumbnails the TV made itself (small canvases), kept in memory
    var MED_SECS = [3, 5, 10, 15, 30];
    var MED_CHIPS = 5;                 // Slideshow, seconds, order, videos, music
    var MED_ICON = {
        folder: '<svg class="glyph" viewBox="0 0 100 100"><path d="M14 30 H40 L48 38 H86 V74 H14 Z" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/></svg>',
        photo: '<svg class="glyph" viewBox="0 0 100 100"><rect x="16" y="24" width="68" height="52" rx="6" fill="none" stroke="currentColor" stroke-width="5"/><path d="M22 70 L42 48 L56 62 L64 54 L80 70" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/><circle cx="66" cy="38" r="6" fill="currentColor"/></svg>',
        play: '<svg class="glyph" viewBox="0 0 100 100"><path d="M38 26 L76 50 L38 74 Z" fill="currentColor" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/></svg>'
    };

    var med = {
        path: [], items: [], view: [], loadedAt: 0, loading: false, error: '', gen: 0, f: null, top: 0, focusShown: false,
        cameFrom: '', thumbs: {}, thumbOrder: [], queue: [], busy: 0, tvBusy: false, script: null, asked: {}, making: {},
        urls: {}, screenOk: {}, v: null, autoTurn: null, musicClash: false, toldMuted: false
    };

    // ---------------------------------------------------- Home Assistant

    function medBrowse(id) { return musBrowse(id); }

    function medResolve(id) {
        var c = med.urls[id];
        if (c && Date.now() - c.at < 20 * 3600000) { return Promise.resolve(c.url); }
        return new Promise(function (ok, bad) {
            if (!ha.connected) { bad(new Error('Home Assistant is not connected')); return; }
            haSend('media_source/resolve_media', { media_content_id: id }, function (s, res, err) {
                if (!s || !res || !res.url) { bad(new Error((err && err.message) || 'no link for this file')); return; }
                var url = /^https?:/i.test(res.url) ? res.url : H.ha().url + res.url;
                med.urls[id] = { url: url, at: Date.now() };
                ok(url);
            });
        });
    }

    // media-source://media_source/local/Photos/a.jpg -> { dir: 'local', rel: 'Photos/a.jpg' }
    function medSplit(id) {
        var m = /^media-source:\/\/media_source\/([^\/]+)\/?(.*)$/.exec(id || '');
        if (!m) { return null; }
        return { dir: m[1], rel: m[2].replace(/^\.\/?$/, '').replace(/^\.\//, '') };
    }

    // The copies haven_media_thumbs.py makes next to the original: 't' thumbnail, 's' full screen.
    function medCopyId(id, kind) {
        var p = medSplit(id);
        return p && p.rel ? MED_ROOT + '/' + p.dir + '/.haven/' + kind + '/' + p.rel + '.jpg' : '';
    }

    // Ask Home Assistant to make this folder's thumbnails (once per folder in 10 minutes). The
    // answer comes when the script has finished; then the tiles still without one try again.
    function medMakeThumbs() {
        var here = med.path[med.path.length - 1], p = here && (here.id === MED_ROOT ? { dir: 'local', rel: '' } : medSplit(here.id));
        if (!p || p.dir !== 'local' || med.script === false) { return; }
        var key = p.rel, missing = med.view.some(function (it) { var t = med.thumbs[it.id]; return !t || t.state !== 'ok' || t.tv; });
        if (!missing || med.making[key] || (med.asked[key] && Date.now() - med.asked[key] < 600000)) { return; }
        med.asked[key] = Date.now();
        med.making[key] = true;
        var gen = med.gen, t0 = Date.now();
        haSend('call_service', { domain: 'shell_command', service: 'haven_media_folder', service_data: { folder: encodeURIComponent(p.rel) } },
            function (s, r, err) {
                delete med.making[key];
                if (!s && err && /not found|unknown|not_found/i.test(err.message || err.code || '')) { med.script = false; return; }
                med.script = true;
                if (gen !== med.gen) { return; }
                // a run that used its whole time (50 s) stopped part-way: the next one right away
                if (Date.now() - t0 > 40000) { med.asked[key] = 0; setTimeout(medMakeThumbs, 0); }
                each(med.view, function (it) {
                    var t = med.thumbs[it.id];
                    if (t && (t.state === 'fail' || t.tv)) { delete med.thumbs[it.id]; }
                    delete med.screenOk[it.id];
                });
                medQueueThumbs();
            });
    }

    // ---------------------------------------------------- the folder

    function medRootTitle() { return 'My media'; }

    function medLoad(force) {
        if (med.loading) { return; }
        if (!force && med.loadedAt && Date.now() - med.loadedAt < 120000) { return; }
        if (!H.ha().token || !ha.connected) { medRender(); return; }
        med.loading = true;
        var gen = ++med.gen;
        if (!med.path.length) { med.path = [{ id: MED_ROOT, title: medRootTitle() }]; }
        if (!med.loadedAt) { medRender(); }
        medBrowse(med.path[med.path.length - 1].id).then(function (res) {
            if (gen !== med.gen) { return; }
            med.loading = false;
            med.error = '';
            med.loadedAt = Date.now();
            medSetItems(res);
            var arrived = page === P_MED && String(sel[P_MED] || '').indexOf('edge:') === 0 && !selBeforeEdge[P_MED];
            if (arrived) { sel[P_MED] = 'med'; }
            if (page === P_MED) { unpark(); }
            medRender();
            if (arrived || page === P_MED) { applyFocus(); }
            medMakeThumbs();
        }, function (e) {
            if (gen !== med.gen) { return; }
            med.loading = false;
            if (med.path.length > 1) { med.path = med.path.slice(0, 1); medLoad(true); return; }
            med.loadedAt = 0;
            med.items = [];
            med.view = [];
            med.error = 'Couldn\'t open My media on Home Assistant (' + e.message + ').';
            medRender();
        });
    }

    function medSetItems(res) {
        var dirs = [], files = [];
        each(res.children || [], function (c) {
            var mime = c.media_content_type || '';
            if (c.can_expand) { dirs.push({ kind: 'dir', id: c.media_content_id, name: c.title }); }
            else if (c.media_class === 'image' || /^image\//i.test(mime)) { files.push({ kind: 'photo', id: c.media_content_id, name: c.title, mime: mime }); }
            else if (c.media_class === 'video' || /^video\//i.test(mime)) { files.push({ kind: 'video', id: c.media_content_id, name: c.title, mime: mime }); }
        });
        function byName(a, b) { var x = musSortKey(a.name), y = musSortKey(b.name); return x < y ? -1 : x > y ? 1 : 0; }
        dirs.sort(byName);
        files.sort(byName);
        med.items = dirs.concat(files);
        med.view = files;
        med.f = { z: med.items.length ? 'grid' : 'act', i: 0, c: 0 };
        if (med.cameFrom) {
            each(med.items, function (it, i) { if (it.id === med.cameFrom) { med.f = { z: 'grid', i: i, c: 0 }; } });
            med.cameFrom = '';
        }
        med.top = 0;
        medFix();
    }

    function medOpenDir(it) {
        med.path.push({ id: it.id, title: it.name });
        med.items = []; med.view = []; med.loadedAt = 0; med.f = null; med.top = 0;
        medLoad(true);
    }

    function medUp() {
        if (med.path.length < 2) { return; }
        med.cameFrom = med.path.pop().id;
        med.items = []; med.view = []; med.loadedAt = 0; med.f = null; med.top = 0;
        medLoad(true);
    }

    // ---------------------------------------------------- thumbnails

    function medThumbsVisible() {
        var from = Math.max(0, (med.top - 1) * MED_COLS), to = Math.min(med.items.length, (med.top + MED_ROWS_SEEN + 2) * MED_COLS), out = [];
        for (var i = from; i < to; i++) { if (med.items[i].kind !== 'dir') { out.push(med.items[i]); } }
        return out;
    }

    function medThumbSet(id, state, url, tv, canvas) {
        med.thumbs[id] = { state: state, url: url || '', tv: !!tv, canvas: canvas || null };
        if (tv) {
            med.thumbOrder.push(id);
            while (med.thumbOrder.length > MED_THUMB_CAP) {
                var old = med.thumbOrder.shift();
                if (med.thumbs[old] && med.thumbs[old].tv) { delete med.thumbs[old]; }
            }
        }
        var el = document.querySelector('#medTrack .mtile[data-id="' + medAttr(id) + '"] .mthumb');
        if (el) { medPaintThumb(el, med.thumbs[id], medItem(id)); }
    }

    function medAttr(id) { return String(id).replace(/["\\]/g, '_'); }
    function medItem(id) { for (var i = 0; i < med.items.length; i++) { if (med.items[i].id === id) { return med.items[i]; } } return null; }

    function medPaintThumb(el, t, it) {
        var ok = t && t.state === 'ok';
        if (ok && t.canvas) {                       // made on the TV: the small canvas itself moves into the tile
            el.style.backgroundImage = '';
            el.className = 'mthumb has';
            el.innerHTML = '';
            el.appendChild(t.canvas);
            return;
        }
        el.style.backgroundImage = ok ? 'url("' + t.url + '")' : '';
        el.className = 'mthumb' + (ok ? ' has' : '') + (t && t.state === 'loading' ? ' busy' : '');
        el.innerHTML = ok ? (it && it.kind === 'video' ? '<i class="mplay">' + MED_ICON.play + '</i>' : '')
            : (it && it.kind === 'video' ? '<i class="mplay">' + MED_ICON.play + '</i>' : MED_ICON.photo);
    }

    // Tiles near the screen get theirs: Home Assistant's copy if it's there (4 at a time), else
    // the TV makes one from the photo (1 at a time).
    function medQueueThumbs() {
        each(medThumbsVisible(), function (it) {
            if (!med.thumbs[it.id]) { med.thumbs[it.id] = { state: 'loading' }; med.queue.push(it); }
        });
        medPump();
    }

    function medPump() {
        var near = {};
        each(medThumbsVisible(), function (it) { near[it.id] = true; });
        while (med.busy < 4 && med.queue.length) {
            var it = med.queue.shift();
            if (!near[it.id]) { delete med.thumbs[it.id]; continue; }      // scrolled away: asked again when it's back
            medThumbHa(it);
        }
    }

    function medThumbHa(it) {
        var tid = medCopyId(it.id, 't'), gen = med.gen;
        med.busy++;
        function done() { med.busy--; medPump(); }
        if (!tid) { done(); medThumbFallback(it); return; }
        medResolve(tid).then(function (url) {
            var img = new Image();
            img.onload = function () { img.onload = img.onerror = null; medThumbSet(it.id, 'ok', url); done(); };
            img.onerror = function () { img.onload = img.onerror = null; done(); if (gen === med.gen) { medThumbFallback(it); } };
            img.src = url;
        }, function () { done(); medThumbFallback(it); });
    }

    var medTvQueue = [];
    function medThumbFallback(it) {
        if (it.kind !== 'photo') { medThumbSet(it.id, 'fail'); return; }
        medTvQueue.push(it);
        medTvNext();
    }

    function medTvNext() {
        if (med.tvBusy || !medTvQueue.length) { return; }
        var it = medTvQueue.shift(), near = false;
        each(medThumbsVisible(), function (x) { if (x.id === it.id) { near = true; } });
        var t = med.thumbs[it.id];
        if (!near || (t && t.state === 'ok')) { if (!near && t && t.state === 'loading') { delete med.thumbs[it.id]; } medTvNext(); return; }
        med.tvBusy = true;
        medResolve(it.id).then(function (url) {
            return medOrientation(url, it.mime).then(function (info) { return medDrawThumb(url, info); });
        }).then(function (canvas) {
            medThumbSet(it.id, 'ok', '', true, canvas);
        }, function () {
            medThumbSet(it.id, 'fail');
        }).then(function () { med.tvBusy = false; medTvNext(); });
    }

    // The photo, drawn small and the right way up into a canvas that becomes the tile; the big
    // picture is let go straight away. (Never read back: a picture from another address can be
    // drawn but not read, and Home Assistant's links are another address.)
    function medDrawThumb(url, info) {
        return new Promise(function (ok, bad) {
            var img = new Image();
            img.onload = function () {
                try {
                    var turn = medTurnFor(info, img.width, img.height), side = turn === 90 || turn === -90;
                    var w = side ? img.height : img.width, h = side ? img.width : img.height;
                    var cw = 320, ch = 240, s = Math.max(cw / w, ch / h);
                    var c = document.createElement('canvas');
                    c.width = cw; c.height = ch;
                    c.setAttribute('data-turn', turn);
                    var g = c.getContext('2d');
                    g.translate(cw / 2, ch / 2);
                    g.rotate(turn * Math.PI / 180);
                    g.drawImage(img, -img.width * s / 2, -img.height * s / 2, img.width * s, img.height * s);
                    img.onload = img.onerror = null;
                    img.src = '';
                    ok(c);
                } catch (e) { bad(e); }
            };
            img.onerror = function () { img.onload = img.onerror = null; bad(new Error('not a picture this TV can show')); };
            img.src = url;
        });
    }

    // A JPEG's EXIF orientation (1 = as stored; 3, 6, 8 = turned) and its stored size, from its
    // first 64 KB: { o, w, h }. Home Assistant's copies are already turned.
    function medOrientation(url, mime) {
        var none = { o: 1, w: 0, h: 0 };
        if (!/jpe?g/i.test(mime || '')) { return Promise.resolve(none); }
        return musRange(url, 0, 65535).then(function (b) {
            if (b[0] !== 0xFF || b[1] !== 0xD8) { return none; }
            var out = { o: 1, w: 0, h: 0 }, i = 2;
            while (i + 9 < b.length && b[i] === 0xFF) {
                var mk = b[i + 1], len = (b[i + 2] << 8) | b[i + 3];
                if (mk === 0xE1 && b[i + 4] === 0x45 && b[i + 5] === 0x78 && b[i + 6] === 0x69 && b[i + 7] === 0x66) {
                    var t = i + 10, le = b[t] === 0x49;
                    var u16 = function (p) { return le ? b[p] | (b[p + 1] << 8) : (b[p] << 8) | b[p + 1]; };
                    var u32 = function (p) { return le ? (b[p] | (b[p + 1] << 8) | (b[p + 2] << 16)) + b[p + 3] * 16777216 : (b[p] << 24 >>> 0) + (b[p + 1] << 16) + (b[p + 2] << 8) + b[p + 3]; };
                    var ifd = t + u32(t + 4), n = ifd + 2 < b.length ? u16(ifd) : 0;
                    for (var e = 0; e < n && ifd + 14 + e * 12 < b.length; e++) {
                        var at = ifd + 2 + e * 12;
                        if (u16(at) === 0x0112) { var v = u16(at + 8); out.o = v >= 1 && v <= 8 ? v : 1; }
                    }
                } else if (mk >= 0xC0 && mk <= 0xCF && mk !== 0xC4 && mk !== 0xC8 && mk !== 0xCC) {   // start of frame: the stored size
                    out.h = (b[i + 5] << 8) | b[i + 6];
                    out.w = (b[i + 7] << 8) | b[i + 8];
                    break;
                }
                if (mk === 0xDA) { break; }
                i += 2 + len;
            }
            return out;
        }, function () { return none; });
    }

    function medTurn(o) { return o === 3 || o === 4 ? 180 : o === 5 || o === 6 ? 90 : o === 7 || o === 8 ? -90 : 0; }

    // How far Haven turns a picture the browser drew at w x h. The TV's browser (Chromium 56)
    // ignores the EXIF orientation; browsers since Chrome 81 apply it themselves, which shows as
    // the stored width and height swapped. A turned-on-its-side photo tells which this is.
    function medTurnFor(info, w, h) {
        var t = medTurn(info && info.o);
        if (!t) { return 0; }
        if ((t === 90 || t === -90) && info.w && info.h) {
            med.autoTurn = !(w === info.w && h === info.h);
            return med.autoTurn ? 0 : t;
        }
        var auto = med.autoTurn !== null ? med.autoTurn : 'imageOrientation' in document.documentElement.style;
        return auto ? 0 : t;
    }

    // ---------------------------------------------------- on screen

    function medFocusOn() { return page === P_MED && sel[P_MED] === 'med' && tabFocus === null && mode === 'dock'; }
    function medHasFocus() { return !!med.loadedAt; }

    function medRender() {
        var area = $('medArea');
        if (!area) { return; }
        var msg = '';
        if (!H.ha().token) { msg = 'Add a long-lived access token to shell-config.js (see the README) to show Home Assistant\'s media.'; }
        else if (!ha.connected && !med.loadedAt) { msg = ha.authFailed ? 'Home Assistant rejected the token.' : 'Connecting to Home Assistant...'; }
        else if (med.error) { msg = med.error; }
        else if (!med.loadedAt) { msg = 'Opening the folder...'; }
        else if (!med.items.length) { msg = 'No photos, videos or folders here. Copy them to Home Assistant\'s media folder (the "media" folder on the Samba share).'; }
        area.innerHTML = '<div id="medHead"><h3 id="medPath"></h3><div class="mact" id="medAct"></div></div>' +
            '<div id="medGrid"><div id="medTrack"></div></div>' + (msg ? '<div class="empty">' + esc(msg) + '</div>' : '');
        medRenderHead();
        medRenderGrid();
    }

    function medChip(i, focused) {
        var cls = 'mbtn chip' + (focused ? ' focused' : ''), inner;
        if (i === 0) { cls += ' wide'; inner = MUS_ICON.play + '<span>Slideshow</span>'; }
        else if (i === 1) { inner = cfg.medSecs + ' s'; }
        else if (i === 2) { cls += cfg.medShuffle ? ' on' : ''; inner = cfg.medShuffle ? 'Shuffled' : 'In order'; }
        else if (i === 3) { cls += cfg.medVideos ? ' on' : ''; inner = cfg.medVideos ? 'Videos play' : 'Videos skipped'; }
        else { cls += cfg.medMusic ? ' on' : ''; inner = cfg.medMusic ? 'Music plays on' : 'Music pauses'; }
        return '<span class="' + cls + '">' + inner + '</span>';
    }

    function medRenderHead() {
        var p = $('medPath');
        if (!p) { return; }
        var names = [], dirs = 0, photos = 0, videos = 0, count = [];
        each(med.path.length ? med.path : [{ title: medRootTitle() }], function (x) { names.push(esc(x.title)); });
        each(med.items, function (it) { if (it.kind === 'dir') { dirs++; } else if (it.kind === 'photo') { photos++; } else { videos++; } });
        if (photos) { count.push(photos + (photos === 1 ? ' photo' : ' photos')); }
        if (videos) { count.push(videos + (videos === 1 ? ' video' : ' videos')); }
        if (dirs) { count.push(dirs + (dirs === 1 ? ' folder' : ' folders')); }
        p.innerHTML = names.join(' <i>&rsaquo;</i> ') + (count.length ? '<span>' + count.join(', ') + '</span>' : '');
        var on = medFocusOn() && med.f && med.f.z === 'act', html = '';
        if (med.view.length) { for (var i = 0; i < MED_CHIPS; i++) { html += medChip(i, on && med.f.c === i); } }
        $('medAct').innerHTML = html;
    }

    function medTileHtml(it, i, focused) {
        var x = (i % MED_COLS) * MED_STEP_X, y = Math.floor(i / MED_COLS) * MED_ROW_H;
        var thumb = it.kind === 'dir' ? '<div class="mthumb dir">' + MED_ICON.folder + '</div>' : '<div class="mthumb"></div>';
        return '<div class="mtile ' + it.kind + (focused ? ' focused' : '') + '" data-id="' + medAttr(it.id) + '" style="transform:translate3d(' + x + 'px,' + y + 'px,0)">' +
            thumb + '<div class="mname">' + esc(it.name) + '</div></div>';
    }

    // Only the rows near the screen are in the page, so a folder of thousands stays light.
    function medRenderGrid() {
        var tr = $('medTrack');
        if (!tr) { return; }
        var on = medFocusOn() && med.f && med.f.z === 'grid', html = '';
        var from = Math.max(0, (med.top - 1) * MED_COLS), to = Math.min(med.items.length, (med.top + MED_ROWS_SEEN + 2) * MED_COLS);
        for (var i = from; i < to; i++) { html += medTileHtml(med.items[i], i, on && med.f.i === i); }
        tr.innerHTML = html;
        tr.style.transform = 'translate3d(0,' + (-med.top * MED_ROW_H) + 'px,0)';
        each(tr.children, function (el, k) {
            var it = med.items[from + k];
            if (it && it.kind !== 'dir') { medPaintThumb(el.firstChild, med.thumbs[it.id], it); }
        });
        var g = $('medGrid'), rows = Math.ceil(med.items.length / MED_COLS);
        g.className = (med.top > 0 ? 'fade-t' : '') + (med.top + MED_ROWS_SEEN < rows ? ' fade-b' : '');
        medQueueThumbs();
    }

    function medScroll() {
        if (!med.f || med.f.z !== 'grid') { return false; }
        var row = Math.floor(med.f.i / MED_COLS), top = med.top;
        if (row < top) { top = row; }
        if (row > top + MED_ROWS_SEEN - 1) { top = row - MED_ROWS_SEEN + 1; }
        if (top === med.top) { return false; }
        med.top = top;
        return true;
    }

    function medFix() {
        if (!med.f) { med.f = { z: med.items.length ? 'grid' : 'act', i: 0, c: 0 }; }
        if (med.f.z === 'act' && !med.view.length) { med.f.z = 'grid'; }
        if (med.f.z === 'grid') { med.f.i = Math.max(0, Math.min(med.items.length - 1, med.f.i)); }
        med.f.c = Math.max(0, Math.min(MED_CHIPS - 1, med.f.c || 0));
    }

    function medApplyFocus() {
        var on = medFocusOn();
        if (!on && !med.focusShown) { return; }
        med.focusShown = on;
        if (med.f) { medFix(); }
        medScroll();
        medRenderHead();
        medRenderGrid();
    }

    // ---------------------------------------------------- remote, on the page

    function medMoveV(dir) {
        var f = med.f;
        if (f.z === 'act') {
            if (dir < 0) { toTabs(); return; }
            if (med.items.length) { f.z = 'grid'; f.i = Math.min(f.i, med.items.length - 1); }
        } else {
            var to = f.i + dir * MED_COLS;
            if (to < 0) { if (med.view.length) { f.z = 'act'; } else { toTabs(); return; } }
            else if (to < med.items.length) { f.i = to; }
            else if (Math.floor(f.i / MED_COLS) < Math.floor((med.items.length - 1) / MED_COLS)) { f.i = med.items.length - 1; }
        }
        applyFocus();
    }

    function medMoveH(dir) {
        var f = med.f;
        if (f.z === 'act') {
            var c = f.c + dir;
            if (c < 0) { toEdge('l'); return; }
            if (c > MED_CHIPS - 1) { toEdge('r'); return; }
            f.c = c;
        } else {
            var col = f.i % MED_COLS;
            if (dir < 0 && col === 0) { toEdge('l'); return; }
            if (dir > 0 && (col === MED_COLS - 1 || f.i === med.items.length - 1)) { toEdge('r'); return; }
            f.i += dir;
        }
        applyFocus();
    }

    function medOk() {
        var f = med.f;
        if (f.z === 'act') {
            if (f.c === 0) { medOpenView(0, true); }
            else if (f.c === 1) { cfg.medSecs = MED_SECS[(MED_SECS.indexOf(cfg.medSecs) + 1) % MED_SECS.length]; save('medSecs'); medRenderHead(); }
            else if (f.c === 2) { cfg.medShuffle = !cfg.medShuffle; save('medShuffle'); medRenderHead(); }
            else if (f.c === 3) { cfg.medVideos = !cfg.medVideos; save('medVideos'); medRenderHead(); }
            else { cfg.medMusic = !cfg.medMusic; save('medMusic'); medRenderHead(); }
            return;
        }
        var it = med.items[f.i];
        if (!it) { return; }
        if (it.kind === 'dir') { medOpenDir(it); return; }
        medOpenView(med.view.indexOf(it), false);
    }

    function onMedKey(k) {
        if (!medHasFocus()) {
            if (k === KEY.LEFT) { toEdge('l'); return true; }
            if (k === KEY.RIGHT) { toEdge('r'); return true; }
            if (k === KEY.UP) { toTabs(); return true; }
            if (isBack(k)) { if (med.path.length > 1) { medUp(); } else { showPage(startPage()); } return true; }
            return k === KEY.DOWN || k === KEY.ENTER;
        }
        medFix();
        if (k === KEY.UP) { medMoveV(-1); }
        else if (k === KEY.DOWN) { medMoveV(1); }
        else if (k === KEY.LEFT) { medMoveH(-1); }
        else if (k === KEY.RIGHT) { medMoveH(1); }
        else if (k === KEY.ENTER) { medOk(); }
        else if (k === KEY.PLAY || k === KEY.PLAYPAUSE || k === KEY.SPACE) {
            var it = med.f.z === 'grid' ? med.items[med.f.i] : null;
            if (med.view.length) { medOpenView(it && it.kind !== 'dir' ? med.view.indexOf(it) : 0, true); }
        } else if (k === KEY.CH_UP || k === KEY.PAGE_UP || k === KEY.CH_DOWN || k === KEY.PAGE_DOWN) {
            if (med.f.z !== 'grid' || !med.items.length) { return true; }
            var d = k === KEY.CH_UP || k === KEY.PAGE_UP ? -1 : 1;
            med.f.i = Math.max(0, Math.min(med.items.length - 1, med.f.i + d * MED_COLS * MED_ROWS_SEEN));
            applyFocus();
        } else if (isBack(k)) {
            if (med.path.length > 1) { medUp(); } else { showPage(startPage()); }
        } else { return false; }
        return true;
    }

    // Play on the Media page runs the slideshow, not the music.
    function medOwnsKey(k) { return mode === 'dock' && page === P_MED && tabFocus === null && (k === KEY.PLAY || k === KEY.PLAYPAUSE || k === KEY.SPACE); }

    // ---------------------------------------------------- full screen

    // med.v: { list (items of the folder, in slideshow order), i, slide, layer, tok, timer, infoTimer, awake }
    function medOpenView(at, slide) {
        var list = med.view.slice(0);
        if (!list.length) { return; }
        at = Math.max(0, at || 0);
        var first = list[at];
        if (slide && cfg.medShuffle) { list = musShuffled(list.length, at).map(function (n) { return med.view[n]; }); at = 0; }
        if (slide && !cfg.medVideos) {
            var photos = list.filter(function (it) { return it.kind === 'photo'; });
            if (!photos.length) { toast('No photos in this folder for a slideshow', 3500); return; }
            at = Math.max(0, photos.indexOf(first));
            list = photos;
        }
        med.v = { list: list, i: at, slide: !!slide, layer: 0, tok: 0, timer: null, infoTimer: null, awake: null };
        mode = 'media';
        clearInterval(wallTimer);
        wallTimer = null;
        updateFx();
        vpScreenSaver(false);
        med.v.awake = setInterval(function () {         // no design update in the middle of the slideshow
            try { var ev = document.createEvent('Event'); ev.initEvent('keydown', true, true); document.dispatchEvent(ev); } catch (e) { /* nothing */ }
        }, 10000);
        $('medView').hidden = false;
        $('medA').className = $('medB').className = 'mvimg';
        medShow(0);
    }

    function medCloseView() {
        var v = med.v;
        if (!v) { return; }
        clearTimeout(v.timer);
        clearTimeout(v.infoTimer);
        clearInterval(v.awake);
        v.tok++;
        var cur = v.list[v.i];
        med.v = null;
        each([$('medA'), $('medB')], function (img) { img.onload = img.onerror = null; img.removeAttribute('src'); img.className = 'mvimg'; });
        $('medView').hidden = true;
        $('medCard').innerHTML = '';
        vpScreenSaver(true);
        mode = 'dock';
        if (cur) { var at = med.items.indexOf(cur); if (at >= 0) { med.f = { z: 'grid', i: at, c: 0 }; } }
        scheduleWalls();
        updateFx();
        applyFocus();
    }

    // dir: 0 the current one, 1 / -1 the next / previous (round the folder)
    function medShow(dir) {
        var v = med.v;
        if (!v) { return; }
        clearTimeout(v.timer);
        v.i = (v.i + dir + v.list.length) % v.list.length;
        var it = v.list[v.i], tok = ++v.tok;
        medInfo(v.slide ? 2500 : 4000);
        if (it.kind === 'video') {
            medShowCard(it);
            if (v.slide && cfg.medVideos) { v.timer = setTimeout(function () { if (tok === v.tok) { medPlayVideo(it); } }, 1200); }
            return;
        }
        $('medCard').innerHTML = '';
        $('medCard').className = '';
        $('medView').className = 'busy';
        medPhotoUrl(it).then(function (r) {
            if (!med.v || tok !== v.tok) { return; }
            var img = v.layer ? $('medA') : $('medB'), other = v.layer ? $('medB') : $('medA');
            img.onload = function () {
                img.onload = img.onerror = null;
                if (!med.v || tok !== v.tok) { return; }
                medFit(img, r.copy ? 0 : medTurnFor(r.info, img.naturalWidth, img.naturalHeight));
                img.className = 'mvimg on';
                other.className = 'mvimg';
                v.layer = 1 - v.layer;
                $('medView').className = '';
                setTimeout(function () { if (med.v && tok === v.tok) { other.onload = other.onerror = null; other.removeAttribute('src'); } }, 900);
                medPreload();
                if (v.slide) { v.timer = setTimeout(function () { if (med.v && tok === v.tok) { medShow(1); } }, cfg.medSecs * 1000); }
            };
            img.onerror = function () {
                img.onload = img.onerror = null;
                if (!med.v || tok !== v.tok) { return; }
                if (r.copy) { med.screenOk[it.id] = false; medShow(0); return; }       // no copy after all: the photo itself
                $('medView').className = '';
                medShowCard(it, 'This TV can\'t show this picture');
                if (v.slide) { v.timer = setTimeout(function () { if (med.v && tok === v.tok) { medShow(1); } }, 1500); }
            };
            img.style.transform = '';
            img.src = r.url;
        }, function (e) {
            if (!med.v || tok !== v.tok) { return; }
            $('medView').className = '';
            medShowCard(it, e.message);
        });
    }

    // Home Assistant's full-screen copy when there is one, else the photo itself (turned by Haven).
    function medPhotoUrl(it) {
        var sid = medCopyId(it.id, 's');
        if (sid && med.screenOk[it.id] !== false) {
            return medResolve(sid).then(function (url) { return { url: url, copy: true, info: null }; }, function () {
                med.screenOk[it.id] = false;
                return medPhotoUrl(it);
            });
        }
        return medResolve(it.id).then(function (url) {
            return medOrientation(url, it.mime).then(function (info) { return { url: url, copy: false, info: info }; });
        });
    }

    // Fit inside 1920x1080, turned if the photo says so.
    function medFit(img, turn) {
        var w = img.naturalWidth || 1, h = img.naturalHeight || 1, side = turn === 90 || turn === -90;
        var s = Math.min(1920 / (side ? h : w), 1080 / (side ? w : h));   // as big as fits, small photos too
        img.style.width = Math.round(w * s) + 'px';
        img.style.height = Math.round(h * s) + 'px';
        img.style.transform = 'translate(-50%,-50%)' + (turn ? ' rotate(' + turn + 'deg)' : '');
    }

    // The next photo of the slideshow (Home Assistant's copy only: an original is too big to hold twice).
    function medPreload() {
        var v = med.v;
        if (!v || v.list.length < 2) { return; }
        var n = v.list[(v.i + 1) % v.list.length], sid = n && n.kind === 'photo' ? medCopyId(n.id, 's') : '';
        if (!sid || med.screenOk[n.id] === false) { return; }
        medResolve(sid).then(function (url) {
            var img = new Image();
            img.onload = function () { img.onload = img.onerror = null; med.screenOk[n.id] = true; };
            img.onerror = function () { img.onload = img.onerror = null; med.screenOk[n.id] = false; };
            img.src = url;
        }, function () { /* tried again when it's on */ });
    }

    function medShowCard(it, why) {
        var t = med.thumbs[it.id], v = med.v;
        $('medView').className = '';
        each([$('medA'), $('medB')], function (img) { img.className = 'mvimg'; });
        $('medCard').className = 'show' + (it.kind === 'video' ? ' video' : '');
        $('medCard').innerHTML = '<div class="mcthumb"' + (t && t.state === 'ok' ? ' style="background-image:url(&quot;' + esc(t.url) + '&quot;)"' : '') + '>' +
            (it.kind === 'video' ? '<i class="mplay">' + MED_ICON.play + '</i>' : MED_ICON.photo) + '</div>' +
            '<div class="mcname">' + esc(it.name) + '</div>' +
            '<div class="mcnote">' + esc(why || (v && v.slide && cfg.medVideos ? 'Starting...' : 'OK to play')) + '</div>';
    }

    // Plays in the Jellyfin player's screen; afterwards back here, and on with the slideshow.
    function medPlayVideo(it) {
        var v = med.v;
        if (!v) { return; }
        clearTimeout(v.timer);
        var tok = ++v.tok;
        medResolve(it.id).then(function (url) {
            if (!med.v || tok !== v.tok) { return; }
            $('medView').hidden = true;
            // "Music plays on": while a song plays, the video goes without its sound
            var under = cfg.medMusic && mus.active && mus.playing && !mus.held && !med.musicClash;
            var at = medSplit(it.id);
            vpOpenPlain(it.name, url, { under: under, file: at && at.dir === 'local' ? at.rel : '' }, function (ended, failed) {
                if (!med.v) { return; }
                mode = 'media';
                clearInterval(wallTimer);
                wallTimer = null;
                updateFx();
                vpScreenSaver(false);
                $('medView').hidden = false;
                // the slideshow goes on after a video that ended or couldn't play; Back stops it
                if (med.v.slide && (ended || failed)) { medShow(1); } else { med.v.slide = false; medShow(0); }
            });
        }, function (e) { medShowCard(it, e.message); });
    }

    function medInfo(ms) {
        var v = med.v;
        if (!v) { return; }
        var it = v.list[v.i], here = med.path.length ? med.path[med.path.length - 1].title : medRootTitle();
        $('medName').textContent = it.name;
        $('medMeta').textContent = (v.i + 1) + ' / ' + v.list.length + '  ·  ' + here +
            (v.slide ? '  ·  Slideshow, ' + cfg.medSecs + ' s' + (cfg.medShuffle ? ', shuffled' : '') : '');
        $('medHint').textContent = v.slide ? 'OK or Play: pause  ·  Left / Right: previous / next  ·  Back: close'
            : 'Left / Right: previous / next  ·  OK or Play: slideshow  ·  Back: close';
        $('medInfo').className = 'show';
        clearTimeout(v.infoTimer);
        v.infoTimer = setTimeout(function () { if (med.v === v) { $('medInfo').className = ''; } }, ms || 4000);
    }

    function medToggleSlide() {
        var v = med.v;
        if (!v) { return; }
        var it = v.list[v.i];
        if (it.kind === 'video' && !v.slide) { medPlayVideo(it); return; }
        v.slide = !v.slide;
        clearTimeout(v.timer);
        if (v.slide) { var tok = v.tok; v.timer = setTimeout(function () { if (med.v && tok === v.tok) { medShow(1); } }, cfg.medSecs * 1000); }
        medInfo(2500);
    }

    function onMedViewKey(k) {
        var v = med.v;
        if (!v) { mode = 'dock'; return true; }
        if (isBack(k) || k === KEY.EXIT || k === KEY.STOP) { medCloseView(); }
        else if (k === KEY.LEFT || k === KEY.RW) { medShow(-1); }
        else if (k === KEY.RIGHT || k === KEY.FF) { medShow(1); }
        else if (k === KEY.ENTER) {
            var it = v.list[v.i];
            if (it.kind === 'video') { medPlayVideo(it); } else { medToggleSlide(); }
        }
        else if (k === KEY.PLAY || k === KEY.PAUSE || k === KEY.PLAYPAUSE || k === KEY.SPACE) {
            if (k === KEY.PLAY && v.slide) { medInfo(2500); }
            else if (k === KEY.PAUSE && !v.slide) { medInfo(2500); }
            else { medToggleSlide(); }
        }
        else { medInfo(4000); }
        return true;
    }

    function medStatus() {
        return (screenOn(P_MED) ? 'shown' : 'hidden (Settings > Screens)') + ' · ' +
            (med.musicClash ? 'music pauses for videos (the TV couldn\'t play both) · ' : '') +
            (med.script === true ? 'thumbnails from Home Assistant' : med.script === false ? 'thumbnails made by the TV (no haven_media_folder command on Home Assistant)'
                : 'thumbnails: not asked yet') +
            ' · ' + med.thumbOrder.length + ' made on the TV';
    }

    // For checking from a browser console or the tests; signed links stay inside.
    window.HavenMedia = {
        state: function () {
            var v = med.v, it = v ? v.list[v.i] : null;
            return { folder: med.path.length ? med.path[med.path.length - 1].title : '', items: med.items.length, view: med.view.length,
                     focus: med.f, top: med.top, script: med.script, tvThumbs: med.thumbOrder.length, error: med.error,
                     viewer: v ? { i: v.i, n: v.list.length, slide: v.slide, name: it.name, kind: it.kind } : null };
        },
        orientation: medOrientation, turnFor: medTurnFor, status: medStatus
    };

    // ---------------------------------------------------- brightness
    //
    // CH + / CH - on a dimmable light: 10 % steps, down to 1 %, then off. The tile shows the
    // level as you press; HA gets one update 350 ms after the last press.

    var dim = { eid: null, pct: 0, timer: null, idle: null };

    function canDim(eid) {
        if (!eid) { return false; }
        if (runOf(eid)) { toast(runOf(eid).label + 's can\'t be dimmed'); return false; }
        if (!isDimmable(eid)) { toast(displayName(eid) + ' can only be switched on and off'); return false; }
        if (!ha.connected) { toast(ha.authFailed ? 'Home Assistant rejected the token' : 'Home Assistant is not connected'); return false; }
        return true;
    }

    function nudgeBrightness(dir) {
        var s = sel[1] || '';
        if (s.indexOf('eid:') !== 0) { return; }
        var eid = s.slice(4);
        if (!canDim(eid)) { return; }
        if (dim.eid !== eid) { flushDimmer(); dim.eid = eid; dim.pct = brightnessPct(eid); }
        stepDimmer(dir);
        clearTimeout(dim.idle);
        dim.idle = setTimeout(function () { flushDimmer(); dim.eid = null; }, 2500);
    }

    function flushDimmer() {
        if (dim.timer) { clearTimeout(dim.timer); dim.timer = null; sendDimmer(); }
    }

    function stepDimmer(dir) {
        var p = dim.pct;
        if (dir > 0) { p = p < 10 ? 10 : Math.min(100, Math.floor(p / 10) * 10 + 10); }
        else { p = p <= 10 ? (p > 1 ? 1 : 0) : Math.ceil(p / 10) * 10 - 10; }
        dim.pct = p;
        var st = ha.states[dim.eid];
        if (st) {                                       // optimistic, so the tile follows at once
            st.state = p ? 'on' : 'off';
            if (p) { st.attributes.brightness = Math.round(p * 2.55); }
        }
        clearTimeout(dim.timer);
        dim.timer = setTimeout(function () { dim.timer = null; sendDimmer(); }, 350);
        renderWidgets();
    }

    function sendDimmer() {
        var eid = dim.eid, p = dim.pct;
        if (!eid) { return; }
        var req = p ? { domain: 'light', service: 'turn_on', service_data: { brightness_pct: p }, target: { entity_id: eid } }
            : { domain: 'light', service: 'turn_off', target: { entity_id: eid } };
        haSend('call_service', req, function (ok, r, err) {
            if (!ok) { toast('Could not dim ' + displayName(eid) + ': ' + ((err && err.message) || 'error'), 4000); }
        });
    }

    // Scenes, scripts and buttons: always run, never switched off. No pretend state: Home Assistant's
    // own update moves the "Activated" time. While a press is on its way, more presses on the same
    // tile are ignored; the tile pulses so you see it landed.
    var runBusy = {}, ranUntil = {};

    function runEid(eid) {
        var r = runOf(eid), st = ha.states[eid];
        if (!ha.connected) { toast(ha.authFailed ? 'Home Assistant rejected the token' : 'Home Assistant is not connected'); return; }
        if (!st || st.state === 'unavailable') { toast(displayName(eid) + ' is unavailable'); return; }
        if (runBusy[eid]) { return; }
        runBusy[eid] = true;
        var started = Date.now();
        ranUntil[eid] = started + 1200;
        renderControls(!ha.connected);
        // the press-in goes on this element only, so a redraw when HA answers doesn't play it twice
        var el = document.querySelector('#ctlTrack .ctl[data-key="eid:' + eid + '"]');
        if (el) { el.className += ' press'; }
        setTimeout(function () { renderControls(!ha.connected); }, 1250);
        haSend('call_service', { domain: domainOf(eid), service: r.service, target: { entity_id: eid } }, function (ok, res, err) {
            setTimeout(function () { delete runBusy[eid]; }, Math.max(0, 600 - (Date.now() - started)));
            if (ok) { return; }
            delete ranUntil[eid];
            renderControls(!ha.connected);
            toast('Couldn\'t ' + r.verb + ' ' + displayName(eid) + ': ' + ((err && err.message) || 'error'), 4000);
        });
    }

    function toggleEid(eid) {
        if (!eid) { return; }
        if (runOf(eid)) { runEid(eid); return; }
        if (!ha.connected) { toast(ha.authFailed ? 'Home Assistant rejected the token' : 'Home Assistant is not connected'); return; }
        var st = ha.states[eid];
        if (!st || st.state === 'unavailable') { toast(displayName(eid) + ' is unavailable'); return; }
        var was = st.state, turnOn = was !== 'on';
        st.state = turnOn ? 'on' : 'off';          // optimistic; HA pushes the real state
        renderWidgets();
        haSend('call_service', { domain: domainOf(eid), service: turnOn ? 'turn_on' : 'turn_off', target: { entity_id: eid } },
            function (ok, r, err) {
                if (ok) { return; }
                st.state = was;
                renderWidgets();
                toast('Could not switch ' + displayName(eid) + ': ' + ((err && err.message) || 'error'), 4000);
            });
    }

    // ---------------------------------------------------- Cameras page
    //
    // Up to 9, laid out to use the screen: 1 fills it, 2 side by side, 3 as one large and two
    // stacked, then 2 x 2, 3 x 2, 3 x 3. Every tile keeps the camera's 16:9 shape.

    var CAM_GAP = 24, CAM_RATIO = 16 / 9;
    var camSig = '';

    function camLayout(n, W, H) {
        var G = CAM_GAP, R = CAM_RATIO, i;
        if (n === 3) {
            var s = Math.min((W - G) / R / 3 - G / 3, (H - G) / 2);
            var big = 2 * s + G, bw = big * R, sw = s * R, x0 = (W - (bw + G + sw)) / 2, y0 = (H - big) / 2;
            return [{ x: x0, y: y0, w: bw, h: big }, { x: x0 + bw + G, y: y0, w: sw, h: s }, { x: x0 + bw + G, y: y0 + s + G, w: sw, h: s }];
        }
        var best = null, c;
        for (c = 1; c <= 3; c++) {
            var r = Math.ceil(n / c);
            var w = Math.min((W - (c - 1) * G) / c, ((H - (r - 1) * G) / r) * R);
            if (!best || w > best.w + 0.5) { best = { c: c, w: w }; }
        }
        var cols = best.c, tw = best.w, th = tw / R, rows = Math.ceil(n / cols), rects = [];
        var ox = (W - (cols * tw + (cols - 1) * G)) / 2, oy = (H - (rows * th + (rows - 1) * G)) / 2;
        for (i = 0; i < n; i++) {
            var row = Math.floor(i / cols), col = i % cols, inRow = Math.min(cols, n - row * cols);
            rects.push({ x: ox + (cols - inRow) * (tw + G) / 2 + col * (tw + G), y: oy + row * (th + G), w: tw, h: th });
        }
        return rects;
    }

    function renderCameras(stale) {
        var cams = selectedOf('camera').slice(0, MAX_CAMERAS), area = $('camArea');
        // the area's size is part of the signature: if the stylesheet wasn't applied yet on the first
        // render, the grid is rebuilt as soon as the real size is known
        var sig = cams.join(',') + '|' + (stale ? 1 : 0) + '|' + area.clientWidth + 'x' + area.clientHeight;
        each(cams, function (eid) { sig += '|' + displayName(eid) + '/' + areaOf(eid); });
        if (sig === camSig) { return; }
        camSig = sig;
        if (!cams.length) {
            area.innerHTML = emptyHtml('cameras', '');
        } else {
            var html = '', rects = camLayout(cams.length, area.clientWidth || 1700, area.clientHeight || 856);
            each(cams, function (eid, i) {
                var r = rects[i], url = camStill.url[eid];
                html += '<div class="camtile' + (r.w < 600 ? ' s' : '') + '" data-key="cam:' + esc(eid) + '" style="left:' + Math.round(r.x) +
                    'px;top:' + Math.round(r.y) + 'px;width:' + Math.round(r.w) + 'px;height:' + Math.round(r.h) + 'px;' +
                    (url ? 'background-image:url(&quot;' + esc(url) + '&quot;)' : '') + '">' +
                    '<div class="ago"></div>' +
                    '<div class="play"><svg viewBox="0 0 100 100"><path d="M38 26 L76 50 L38 74 Z" fill="currentColor"/></svg></div>' +
                    '<div class="lbl"><span class="nm">' + esc(displayName(eid)) + '</span><span class="rm">' + esc(areaOf(eid)) + '</span></div></div>';
            });
            area.innerHTML = html;
        }
        area.className = stale ? 'stale' : '';
        var s = sel[P_CAM];
        if (s && s.indexOf('cam:') === 0 && !itemByKey(P_CAM, s)) { sel[P_CAM] = null; }
        if (!sel[P_CAM] && page === P_CAM) {
            var items = itemsOf(P_CAM);
            sel[P_CAM] = items.length ? items[0].key : 'edge:l';
        }
        updateCamAges();
    }

    // Stills refresh only while the Cameras page shows: every 4 s with up to 4 cameras; with
    // more, the focused one every 3 s and the rest every 12 s, so the TV isn't overloaded.
    var camStill = { timer: null, last: {}, url: {}, loading: {} };

    function refreshCamStills() {
        clearTimeout(camStill.timer);
        if (page !== P_CAM || mode === 'camera' || document.hidden || !ha.connected) { return; }
        var cams = selectedOf('camera').slice(0, MAX_CAMERAS), now = Date.now(), many = cams.length > 4;
        each(cams, function (eid) {
            var every = many ? (sel[P_CAM] === 'cam:' + eid ? 3000 : 12000) : 4000;
            if (camStill.loading[eid] || (camStill.last[eid] && now - camStill.last[eid] < every - 250)) { return; }
            var url = snapshotUrl(eid);
            if (!url) { return; }
            camStill.loading[eid] = true;
            var img = new Image();
            img.onload = function () {
                camStill.loading[eid] = false;
                camStill.last[eid] = Date.now();
                camStill.url[eid] = url;
                var el = document.querySelector('#camArea .camtile[data-key="cam:' + eid + '"]');
                if (el) { el.style.backgroundImage = 'url("' + url + '")'; }
                updateCamAges();
            };
            img.onerror = function () { camStill.loading[eid] = false; camStill.last[eid] = Date.now(); };
            img.src = url;
        });
        updateCamAges();
        camStill.timer = setTimeout(refreshCamStills, 1000);
    }

    function updateCamAges() {
        var now = Date.now();
        each(document.querySelectorAll('#camArea .camtile'), function (el) {
            var eid = el.getAttribute('data-key').slice(4), t = camStill.last[eid], a = el.querySelector('.ago');
            var s = t ? Math.max(0, Math.round((now - t) / 1000)) : -1;
            a.textContent = s < 0 ? 'Loading…' : s < 60 ? s + ' s ago' : Math.round(s / 60) + ' min ago';
        });
    }

    // ---------------------------------------------------- picker

    var pickRow = 0, pickItems = [];

    function openPicker() {
        mode = 'picker';
        pickRow = 0;
        $('settings').hidden = true;
        $('picker').hidden = false;
        $('pickHint').innerHTML = 'OK to show or hide &middot; ' + (cfg.senLoc === 'controls' ? 'Sensors, lights, switches and scenes on Controls'
            : 'Sensors on Home, lights, switches and scenes on Controls') + ', cameras on Cameras &middot; Back to close';
        renderPicker();
        if (ha.connected) { haDiscover(); }   // refresh the list each time the picker opens
    }

    function closePicker() {
        $('picker').hidden = true;
        $('settings').hidden = false;
        mode = 'settings';
        haSubscribe();
        renderWidgets();
        renderSettings();
        saveCacheSoon();
    }

    function renderPicker() {
        var ul = $('pickList');
        var focusedEid = pickItems[pickRow];
        ul.innerHTML = '';
        pickItems = [];
        $('pickCount').textContent = pickCountText();
        if (!ha.connected || !ha.all.length) {
            var li = document.createElement('li');
            li.className = 'message';
            li.textContent = !H.ha().token
                ? 'Add a long-lived access token to shell-config.js (see the README) to use Home Assistant widgets.'
                : 'Home Assistant: ' + (ha.status || 'connecting') + '. The list appears once Haven is connected.';
            ul.appendChild(li);
            return;
        }
        var gone = goneWidgets();
        var sections = [['No longer in Home Assistant', gone], ['Suggested', ha.suggested]];
        var listed = {}, byArea = {}, areaNames = [];
        each(gone, function (eid) { listed[eid] = true; });
        each(ha.suggested, function (eid) { listed[eid] = true; });
        each(selected(), function (eid) {        // chosen items that are not suggestions come first in their area
            if (!listed[eid] && ha.states[eid]) { var a = areaOf(eid) || 'No area'; (byArea[a] = byArea[a] || []).push(eid); listed[eid] = true; }
        });
        each(ha.all, function (s) {
            var eid = s.entity_id;
            if (listed[eid] || ha.hidden[eid] || !kindOf(eid) || eid === 'sun.sun') { return; }
            var a = areaOf(eid) || 'No area';
            (byArea[a] = byArea[a] || []).push(eid);
        });
        areaNames = keys(byArea).sort(function (x, y) {
            if (x === 'No area') { return 1; }
            if (y === 'No area') { return -1; }
            return x < y ? -1 : 1;
        });
        var ORDER = { sensor: 0, camera: 1, button: 2 };
        each(areaNames, function (a) {
            byArea[a].sort(function (x, y) {
                return ORDER[kindOf(x)] - ORDER[kindOf(y)] || (displayName(x) < displayName(y) ? -1 : 1);
            });
            sections.push([a, byArea[a]]);
        });
        var frag = document.createDocumentFragment();
        each(sections, function (sec) {
            if (!sec[1].length) { return; }
            var h = document.createElement('li');
            h.className = 'section';
            h.textContent = sec[0];
            frag.appendChild(h);
            each(sec[1], function (eid) {
                var li = document.createElement('li');
                var on = selected().indexOf(eid) >= 0;
                var f = formatState(eid);
                li.className = 'item' + (on ? ' checked' : '');
                li.setAttribute('data-eid', eid);
                li.innerHTML = '<span class="box"></span><span class="name"></span><span class="where"></span><span class="val"></span>';
                li.children[1].textContent = displayName(eid);
                var kind = kindOf(eid), why = widgetGone(eid);
                if (why) {
                    li.className += ' gone';
                    li.children[2].textContent = (why === 'disabled' ? 'Disabled in Home Assistant' : 'Removed from Home Assistant') + ' · ' + eid;
                    frag.appendChild(li);
                    pickItems.push(eid);
                    return;
                }
                li.children[2].textContent = (kind === 'button' ? (runOf(eid) ? runOf(eid).label : isDimmable(eid) ? 'Dimmable light' : eid.indexOf('light.') === 0 ? 'Light' : 'Switch')
                    : kind === 'camera' ? 'Camera' : 'Sensor') + ' · ' + eid;
                li.children[3].textContent = runOf(eid) ? ctlState(eid) : kind === 'camera' ? (f.dim ? '–' : cap((ha.states[eid] || {}).state || ''))
                    : f.value + (f.unit ? (f.unit === '°' ? '°' : ' ' + f.unit) : '');
                frag.appendChild(li);
                pickItems.push(eid);
            });
        });
        ul.appendChild(frag);
        var keep = pickItems.indexOf(focusedEid);
        pickRow = keep >= 0 ? keep : Math.min(pickRow, pickItems.length - 1);
        movePicker(0);
    }

    function movePicker(dir) {
        var items = $('pickList').querySelectorAll('li.item');
        if (!items.length) { return; }
        pickRow = Math.max(0, Math.min(items.length - 1, pickRow + dir));
        var prev = $('pickList').querySelector('li.item.focused');
        if (prev) { setFocused(prev, false); }
        var row = items[pickRow];
        setFocused(row, true);
        var box = $('pickList');
        var top = row.offsetTop - box.offsetTop;
        if (pickRow === 0) { box.scrollTop = 0; }
        else if (top - 60 < box.scrollTop) { box.scrollTop = top - 60; }
        else if (top + row.offsetHeight > box.scrollTop + box.clientHeight) { box.scrollTop = top + row.offsetHeight - box.clientHeight; }
    }

    function togglePick() {
        var eid = pickItems[pickRow];
        if (!eid) { return; }
        var list = selected().slice(0), i = list.indexOf(eid), kind = kindOf(eid);
        if (i >= 0) {
            list.splice(i, 1);
        } else {
            if (kind === 'sensor' && selectedOf('sensor').length >= MAX_SENSORS) { toast('Up to ' + MAX_SENSORS + ' sensors. Hide one first.'); return; }
            if (kind === 'button' && selectedOf('button').length >= MAX_BUTTONS) {
                toast('Up to ' + MAX_BUTTONS + ' lights and switches. Hide one first.', 4000);
                return;
            }
            if (kind === 'camera' && selectedOf('camera').length >= MAX_CAMERAS) { toast('Up to ' + MAX_CAMERAS + ' cameras in the dock. Hide one first.'); return; }
            list.push(eid);
        }
        cfg.widgets = list;
        save('widgets');
        var items = $('pickList').querySelectorAll('li.item');
        each(items, function (li) {
            var on = list.indexOf(li.getAttribute('data-eid')) >= 0;
            li.className = li.className.replace(/\s*checked/g, '') + (on ? ' checked' : '');
        });
        $('pickCount').textContent = pickCountText();
        renderWidgets();
    }

    function pickCountText() {
        var gone = goneWidgets().length;
        return 'Sensors ' + selectedOf('sensor').length + ' of ' + MAX_SENSORS +
            ' · Lights and switches ' + selectedOf('button').length + ' of ' + MAX_BUTTONS +
            ' · Cameras ' + selectedOf('camera').length + ' of ' + MAX_CAMERAS +
            (gone ? ' · ' + gone + ' no longer in Home Assistant' : '');
    }

    // ================================================================== dock

    var tiles = [], focus = 0;
    var dockSignature = '', dockSig0 = null;
    var installedApps = null;   // Tizen ApplicationInformation[] once listed

    function dockApps() { return cfg.dockApps || ['youtube', 'internet']; }

    function installedInfo(id) {
        if (!installedApps) { return null; }
        for (var i = 0; i < installedApps.length; i++) { if (installedApps[i].id === id) { return installedApps[i]; } }
        return null;
    }

    // An entry is either a built-in alias (youtube, internet) or a Tizen app ID.
    function appDef(entry) {
        if (APPS[entry]) { return APPS[entry]; }
        var info = installedInfo(entry);
        return { name: info ? info.name : entry, ids: [entry], glyph: null };
    }

    function appInfo(entry) {
        return APPS[entry] ? H.apps.resolve(APPS[entry]) : installedInfo(entry);
    }

    function renderDock() {
        each(tiles, function (t, i) { setFocused(t, page === 0 && tabFocus === null && sel[0] === 'dock' && i === focus); });
        scrollDock();
    }

    // Keeps the focused tile in view when the dock is wider than the screen.
    function scrollDock() {
        var dock = $('dock'), track = $('dockTrack');
        if (!track || !tiles.length) { return; }
        var dockW = dock.clientWidth, trackW = track.offsetWidth, x;
        if (trackW <= dockW) {
            x = Math.round((dockW - trackW) / 2);
        } else {
            var t = tiles[Math.max(0, Math.min(focus, tiles.length - 1))];
            x = Math.round(dockW / 2 - (t.offsetLeft + t.offsetWidth / 2));
            x = Math.max(dockW - trackW, Math.min(0, x));
        }
        track.style.transform = 'translate3d(' + x + 'px,0,0)';
        $('dockMoreL').className = 'dockMore' + (x < 0 ? ' show' : '');
        $('dockMoreR').className = 'dockMore' + (x + trackW > dockW + 1 ? ' show' : '');
    }

    // Your apps in order (Settings is the gear in the toolbar). Rebuilt only when that list changes.
    function buildDock() {
        var items = [];
        each(dockApps(), function (entry) {
            var def = appDef(entry);
            items.push({ app: entry, label: def.name, glyph: def.glyph });
        });
        var sig = cfg.icons + '|';
        each(items, function (d) { sig += (d.app || d.action || d.camera) + '=' + d.label + ';'; });
        if (sig === dockSignature) { return; }
        dockSignature = sig;
        var html = '';
        each(items, function (d) {
            var attr = d.app ? ' data-app="' + esc(d.app) + '"' : (d.camera ? ' data-camera="' + esc(d.camera) + '"' : ' data-action="' + d.action + '"');
            var face = d.glyph ? GLYPHS[d.glyph] : '<span class="glyph mono">' + esc(monogram(d.label)) + '</span>';
            html += '<div class="tile big' + (d.camera ? ' cam' : '') + '"' + attr + '>' +
                '<div class="face">' + face + '</div><div class="label">' + esc(d.label) + '</div></div>';
        });
        $('dockTrack').innerHTML = html;
        $('dock').className = items.length >= 5 ? 'compact' : '';
        homeHtml = '';                                 // the sensor area changes size with the dock
        if (dockSig0 !== (items.length > 0)) { dockSig0 = items.length > 0; renderHome(!ha.connected); applyFocus(); }
        tiles = document.querySelectorAll('#dock .tile');
        focus = Math.max(0, Math.min(focus, tiles.length - 1));
        renderDock();
        applyIcons();
    }

    function monogram(name) {
        var words = String(name).replace(/[^A-Za-z0-9 ]/g, ' ').replace(/^\s+|\s+$/g, '').split(/\s+/);
        if (!words[0]) { return '?'; }
        return (words.length > 1 ? words[0].charAt(0) + words[1].charAt(0) : words[0].slice(0, 2)).toUpperCase();
    }

    // ------------------------------------------------------------------ camera snapshots

    function snapshotUrl(eid) {
        var st = ha.states[eid], info = H.ha();
        var pic = st && st.attributes && st.attributes.entity_picture;
        if (!pic) { return null; }
        var u = /^https?:/i.test(pic) ? pic : info.url + pic;
        return u + (u.indexOf('?') >= 0 ? '&' : '?') + '_=' + Date.now();
    }

    // ------------------------------------------------------------------ notifications
    //
    // script.haven_notify in Home Assistant (ha/packages/haven.yaml) puts a message into one sensor,
    // which Haven follows like any other entity: custom events are for administrators only, and the
    // TV's user should not be one. The card shows at the top right, over films too, for as long as
    // the message says, and never takes a key press. A message with the same id replaces its card.
    // The camera is a picture fetched again about every second: the TV plays one video at a time.

    var HA_NOTE = 'sensor.haven_notification';
    var NT_MAX = 2;                 // cards at once: two with a picture fill the height
    var nt = { cards: [], seen: 0, visibleAt: 0, n: 0, last: '' };

    function ntText(v) { return v === undefined || v === null ? '' : String(v).replace(/^\s+|\s+$/g, ''); }

    // late: the sensor's present state, not a change just now, so the message may be an old one.
    // Only then does the TV's clock matter.
    function ntArrived(late) {
        var st = ha.states[HA_NOTE], a = (st && st.attributes) || {}, at = parseFloat(a.at);
        if (!(at > 0) || at === nt.seen || cfg.notify === 'off' || document.hidden) { return; }
        nt.seen = at;
        var title = ntText(a.title), text = ntText(a.message), camera = ntText(a.camera), secs = parseFloat(a.duration);
        secs = Math.max(3, Math.min(300, secs > 0 ? secs : 15));
        if (late || Date.now() - nt.visibleAt < 4000) {
            secs -= Math.max(0, Date.now() / 1000 - at);
            if (secs < 2) { return; }
        }
        if (!title && !text && !camera) { return; }
        if (cfg.notify === 'nofilm' && mode === 'video') { nt.last = 'last one not shown, a film was playing'; return; }
        ntShow({ id: ntText(a.id) || 'n' + (++nt.n), title: title, text: text, camera: camera, pic: ntText(a.picture), secs: secs });
    }

    function ntShow(m) {
        var c = null, i;
        for (i = 0; i < nt.cards.length; i++) { if (nt.cards[i].id === m.id) { c = nt.cards[i]; } }
        if (!c) {
            c = { id: m.id, el: document.createElement('div'), tok: 0, timer: null, camera: '', pic: '', at: 0 };
            c.el.className = 'note';
            c.el.innerHTML = '<div class="ntpic">' + GLYPHS.camera + '</div><div class="nttext"><b></b><p></p></div>';
            $('notes').insertBefore(c.el, $('notes').firstChild);
            nt.cards.unshift(c);
            void c.el.offsetWidth;                 // so it slides in
            while (nt.cards.length > NT_MAX) { ntRemove(nt.cards[nt.cards.length - 1], true); }
        }
        var title = c.el.querySelector('b'), text = c.el.querySelector('p');
        title.textContent = m.title;
        title.hidden = !m.title;
        text.textContent = m.text;
        text.hidden = !m.text;
        c.el.querySelector('.nttext').hidden = !m.title && !m.text;
        nt.last = 'last: ' + (m.title || m.text || m.camera);
        var u = m.pic && !/^https?:/i.test(m.pic) ? H.ha().url + m.pic : m.pic, old = c.el.querySelector('img');
        if (m.camera && !u) { nt.last += ' · no picture from ' + m.camera; }
        if (c.camera !== m.camera && old) { old.parentNode.removeChild(old); }
        c.camera = m.camera;
        c.pic = u ? u + (u.indexOf('?') >= 0 ? '&' : '?') + 'width=640&height=360' : '';
        c.el.className = 'note show' + (c.pic ? ' cam' : '');
        c.at = Date.now();
        clearTimeout(c.timer);
        c.timer = setTimeout(function () { ntRemove(c); }, m.secs * 1000);
        ntPicture(c, true);
    }

    // One request at a time, the next a second after the last picture arrived.
    function ntPicture(c, first) {
        var tok = ++c.tok;
        if (!c.pic) { return; }
        var img = new Image(), done = false, giveUp;
        function next(ms) {
            if (done) { return; }
            done = true;
            clearTimeout(giveUp);
            setTimeout(function () { if (tok === c.tok) { ntPicture(c, first); } }, ms);
        }
        img.onload = function () {
            if (done || tok !== c.tok) { return; }
            var box = c.el.querySelector('.ntpic'), old = box.querySelector('img');
            if (old) { box.replaceChild(img, old); } else { box.appendChild(img); }
            if (first) { nt.last += ' · picture after ' + ((Date.now() - c.at) / 1000).toFixed(1) + ' s'; first = false; }
            next(1000);
        };
        img.onerror = function () { next(2000); };
        giveUp = setTimeout(function () { next(0); img.src = ''; }, 12000);
        img.src = c.pic + '&_=' + Date.now();
    }

    function ntRemove(c, now) {
        var i = nt.cards.indexOf(c);
        if (i < 0) { return; }
        nt.cards.splice(i, 1);
        clearTimeout(c.timer);
        c.tok++;                                   // stops the pictures
        function gone() { if (c.el.parentNode) { c.el.parentNode.removeChild(c.el); } }
        if (now) { gone(); return; }
        c.el.className = c.el.className.replace(' show', '');
        setTimeout(gone, 350);
    }

    function ntClear() { while (nt.cards.length) { ntRemove(nt.cards[0], true); } }

    function ntStatus() {
        if (cfg.notify === 'off') { return 'off'; }
        if (!ha.connected) { return 'waiting for Home Assistant'; }
        if (!ha.states[HA_NOTE]) { return 'not set up: copy the new haven.yaml to Home Assistant and restart it'; }
        return 'ready' + (cfg.notify === 'nofilm' ? ', not during films' : '') + (nt.last ? ' · ' + nt.last : '');
    }

    // ------------------------------------------------------------------ camera player
    //
    // HA turns the camera's RTSP feed into HLS (camera/stream). The TV plays HLS with its
    // normal video element, or with Samsung's AVPlay if that fails. If neither shows a
    // picture, snapshots refresh every 2 seconds instead. The player that worked is
    // remembered and tried first next time.

    var cam = { eid: null, token: 0, player: null, snapTimer: null, hintTimer: null, lastError: '' };

    var PLAYERS = {
        video: {
            available: function () { return true; },
            start: function (url, ok, fail) {
                var v = $('camVideo');
                v.hidden = false;
                v.onplaying = function () { ok(); };
                v.onerror = function () { fail('video error ' + (v.error ? v.error.code : '')); };
                v.src = url;
                var p = v.play();
                if (p && p.then) {
                    p.then(null, function (e) { if (!e || e.name !== 'AbortError') { fail((e && (e.message || e.name)) || 'play refused'); } });
                }
            },
            stop: function () {
                var v = $('camVideo');
                v.onplaying = v.onerror = null;
                try { v.pause(); } catch (e) { /* not playing */ }
                v.removeAttribute('src');
                try { v.load(); } catch (e) { /* nothing loaded */ }
                v.hidden = true;
            }
        },
        avplay: {
            available: function () { return !!(window.webapis && window.webapis.avplay); },
            start: function (url, ok, fail) {
                var av = window.webapis.avplay;
                // AVPlay draws on a video plane behind the page, so the page must be see-through there.
                avObject($('player'));
                setAvplayMode(true);
                try {
                    av.open(url);
                    av.setDisplayRect(0, 0, 1920, 1080);
                    av.setListener({
                        onerror: function (e) { fail('AVPlay ' + e); },
                        onstreamcompleted: function () { setCamStatus('The camera stream ended. Press Back and try again.'); }
                    });
                    av.prepareAsync(function () {
                        try { av.play(); ok(); } catch (e) { fail(e.message || String(e)); }
                    }, function (e) { fail('AVPlay could not open the stream (' + ((e && (e.name || e.message)) || e) + ')'); });
                } catch (e) {
                    fail(e.message || String(e));
                }
            },
            stop: function () {
                var av = window.webapis && window.webapis.avplay;
                if (av) {
                    try { av.stop(); } catch (e) { /* not started */ }
                    try { av.close(); } catch (e) { /* not opened */ }
                }
                setAvplayMode(false);
            }
        }
    };

    function setAvplayMode(on) {
        var stage = $('stage');
        stage.className = stage.className.replace(/\s*avplay-on/g, '') + (on ? ' avplay-on' : '');
        document.documentElement.style.background = on ? 'transparent' : '';
        document.body.style.background = on ? 'transparent' : '';
    }

    function setCamStatus(msg) {
        $('camStatus').textContent = msg || '';
        $('camStatus').style.display = msg ? '' : 'none';
    }

    function showCamHint() {
        var cams = selectedOf('camera');
        $('camHint').textContent = 'Back to close' + (cams.length > 1 ? ' · Left / Right for the other camera' : '');
        $('camHint').className = 'show';
        clearTimeout(cam.hintTimer);
        cam.hintTimer = setTimeout(function () { $('camHint').className = ''; }, 5000);
    }

    function stopCamPlayback() {
        cam.token++;
        clearInterval(cam.snapTimer);
        cam.snapTimer = null;
        cam.player = null;
        PLAYERS.video.stop();
        // AVPlay is open (or opening) whenever the page is in see-through mode
        if (/avplay-on/.test($('stage').className)) { PLAYERS.avplay.stop(); }
        $('camLive').hidden = true;
    }

    function openCamera(eid) {
        musHold('camera');
        stopCamPlayback();
        var tok = cam.token;
        mode = 'camera';
        updateFx();
        cam.eid = eid;
        clearInterval(wallTimer);
        wallTimer = null;
        $('player').hidden = false;
        $('camName').textContent = displayName(eid);
        var snap = snapshotUrl(eid);
        $('camSnap').style.visibility = 'hidden';
        $('camSnap').onload = function () { $('camSnap').style.visibility = 'visible'; };
        if (snap) { $('camSnap').src = snap; }
        showCamHint();
        if (!ha.connected) { setCamStatus('Home Assistant is not connected.'); return; }
        setCamStatus('Connecting to the camera…');
        haSend('camera/stream', { entity_id: eid, format: 'hls' }, function (ok, res, err) {
            if (tok !== cam.token) { return; }
            if (!ok || !res || !res.url) {
                snapshotMode((err && err.message) || 'Home Assistant has no stream for this camera');
                return;
            }
            var url = /^https?:/i.test(res.url) ? res.url : H.ha().url + res.url;
            var order = H.get('camPlayer', 'video') === 'avplay' ? ['avplay', 'video'] : ['video', 'avplay'];
            tryPlayers(order, 0, url, tok);
        });
    }

    function tryPlayers(order, i, url, tok) {
        if (tok !== cam.token) { return; }
        if (i >= order.length) { snapshotMode('the TV could not play the live stream'); return; }
        var name = order[i], player = PLAYERS[name], settled = false;
        if (!player.available()) { tryPlayers(order, i + 1, url, tok); return; }
        var timer = setTimeout(function () {
            if (settled) { return; }
            settled = true;
            player.stop();
            cam.lastError = name + ': no picture within ' + Math.round(H.get('camStartTimeout', 20000) / 1000) + ' s';
            tryPlayers(order, i + 1, url, tok);
        }, H.get('camStartTimeout', 20000));
        player.start(url, function () {
            if (settled || tok !== cam.token) { return; }
            settled = true;
            clearTimeout(timer);
            cam.player = name;
            H.set('camPlayer', name);
            setCamStatus('');
            $('camSnap').style.visibility = 'hidden';
            $('camLive').hidden = false;
        }, function (reason) {
            if (settled || tok !== cam.token) { return; }
            settled = true;
            clearTimeout(timer);
            player.stop();
            cam.lastError = name + ': ' + reason;
            tryPlayers(order, i + 1, url, tok);
        });
    }

    function snapshotMode(reason) {
        cam.lastError = cam.lastError || reason;
        setCamStatus('Live view unavailable (' + reason + '). Showing snapshots.');
        var eid = cam.eid, tok = cam.token;
        function refresh() {
            if (tok !== cam.token) { return; }
            var url = snapshotUrl(eid);
            if (!url) { return; }
            var img = new Image();
            img.onload = function () {
                if (tok !== cam.token) { return; }
                $('camSnap').src = url;
                $('camSnap').style.visibility = 'visible';
            };
            img.src = url;
        }
        refresh();
        cam.snapTimer = setInterval(refresh, 2000);
    }

    function closeCamera() {
        stopCamPlayback();
        $('player').hidden = true;
        setCamStatus('');
        cam.eid = null;
        mode = 'dock';
        scheduleWalls();
        applyFocus();
        refreshCamStills();
        updateFx();
        musUnhold('camera', true);
    }

    function switchCamera(dir) {
        var list = selectedOf('camera').slice(0, MAX_CAMERAS);
        if (list.length < 2) { return; }
        var i = list.indexOf(cam.eid);
        openCamera(list[(i + dir + list.length) % list.length]);
    }

    // YouTube and Internet use simple glyphs unless "Tile icons" is set to App icons.
    // Every other app shows its own icon, or its initials if it has none.
    function applyIcons() {
        each(tiles, function (tile) {
            var key = tile.getAttribute('data-app');
            if (!key) { return; }
            var face = tile.querySelector('.face');
            var glyph = face.querySelector('.glyph');
            var old = face.querySelector('img');
            var info = appInfo(key);
            if (old) { face.removeChild(old); }
            glyph.style.visibility = 'visible';
            if ((APPS[key] && cfg.icons !== 'original') || !info || !info.iconPath) { return; }
            var img = new Image();
            img.onload = function () { glyph.style.visibility = 'hidden'; };
            img.onerror = function () { if (img.parentNode) { face.removeChild(img); } };
            img.src = info.iconPath.charAt(0) === '/' ? 'file://' + info.iconPath : info.iconPath;
            face.appendChild(img);
        });
    }

    function activateTile(t) {
        t.className += ' pressed';
        setTimeout(function () { t.className = t.className.replace(/\s*pressed/g, ''); }, 160);
        if (t.getAttribute('data-action') === 'settings') { openSettings(); return; }
        cfg.focus = focus;
        save('focus');
        if (t.getAttribute('data-camera')) { openCamera(t.getAttribute('data-camera')); return; }
        var app = appDef(t.getAttribute('data-app'));
        H.apps.launch(app, function (ok, why) {
            if (ok) { return; }
            toast(why === 'preview mode' ? 'Preview mode: this would open ' + app.name
                : app.name + ' not found. Press Yellow to see installed apps.', 4000);
        });
    }

    // ------------------------------------------------------------------ app picker
    //
    // "In the dock" lists your apps in dock order, "Other apps" everything else installed.
    // OK adds or removes. Right on a dock app picks it up, Up / Down moves it, OK drops it.

    var appsRow = 0, appsItems = [], appsMoving = null, appsReturn = 'dock';

    // The dock entry for an installed app: the built-in alias if it is YouTube or Internet.
    function entryFor(info) {
        for (var k in APPS) {
            if (APPS.hasOwnProperty(k)) {
                var r = H.apps.resolve(APPS[k]);
                if (r && r.id === info.id) { return k; }
            }
        }
        return info.id;
    }

    function openApps() {
        appsReturn = mode === 'settings' ? 'settings' : 'dock';
        mode = 'apps';
        appsRow = 0;
        appsMoving = null;
        $('settings').hidden = true;
        $('apps').hidden = false;
        renderApps();
        H.apps.list(function (list) {
            if (list) { installedApps = list; }
            if (mode === 'apps') { renderApps(); }
        });
    }

    function closeApps() {
        appsMoving = null;
        $('apps').hidden = true;
        if (appsReturn === 'settings') {
            $('settings').hidden = false;
            mode = 'settings';
            renderSettings();
        } else {
            mode = 'dock';
            renderDock();
        }
    }

    // focusEntry: the item to focus after re-rendering (default: the one focused now).
    function renderApps(focusEntry) {
        var ul = $('appsList'), keep = focusEntry !== undefined ? focusEntry : appsItems[appsRow];
        var inDock = dockApps();
        ul.innerHTML = '';
        appsItems = [];
        $('appsCount').textContent = inDock.length + (inDock.length === 1 ? ' app' : ' apps') + ' in the dock';
        $('appsHint').innerHTML = appsMoving
            ? 'Up / Down to move &middot; OK to drop it here'
            : 'OK to add or remove &middot; Right on an app in the dock to move it &middot; Back to close';

        function section(title) {
            var h = document.createElement('li');
            h.className = 'section';
            h.textContent = title;
            ul.appendChild(h);
        }
        function item(entry, info, checked, pos) {
            var li = document.createElement('li');
            li.className = 'item' + (checked ? ' checked' : '') + (appsMoving === entry ? ' moving' : '');
            li.setAttribute('data-entry', entry);
            li.innerHTML = '<span class="box"></span><span class="name"></span><span class="where"></span><span class="val"></span>';
            li.children[1].textContent = info ? info.name : appDef(entry).name;
            li.children[2].textContent = info ? info.id : (H.isTV ? 'not installed' : '');
            li.children[3].textContent = pos ? (appsMoving === entry ? '↕ ' : '') + pos : '';
            ul.appendChild(li);
            appsItems.push(entry);
        }

        section('In the dock');
        if (!inDock.length) {
            var none = document.createElement('li');
            none.className = 'message';
            none.textContent = 'No apps yet. Add some from the list below.';
            ul.appendChild(none);
        }
        each(inDock, function (entry, i) { item(entry, appInfo(entry), true, String(i + 1)); });

        if (!installedApps) {
            var msg = document.createElement('li');
            msg.className = 'message';
            msg.textContent = H.isTV ? 'Loading installed apps…' : 'Preview mode: the list of installed apps only exists on the TV.';
            ul.appendChild(msg);
        } else {
            var used = {}, others = [];
            each(inDock, function (entry) { var inf = appInfo(entry); used[inf ? inf.id : entry] = true; });
            each(installedApps, function (inf) {
                if (inf.show === false || SELF_ID.test(inf.id) || used[inf.id]) { return; }
                others.push(inf);
            });
            others.sort(function (a, b) { return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1; });
            section('Other apps');
            each(others, function (inf) { item(entryFor(inf), inf, false, ''); });
        }

        var k = appsItems.indexOf(keep);
        appsRow = k >= 0 ? k : Math.max(0, Math.min(appsRow, appsItems.length - 1));
        moveApps(0);
    }

    function moveApps(dir) {
        var items = $('appsList').querySelectorAll('li.item');
        if (!items.length) { return; }
        appsRow = Math.max(0, Math.min(items.length - 1, appsRow + dir));
        each(items, function (li, i) { setFocused(li, i === appsRow); });
        var box = $('appsList'), r = items[appsRow];
        var top = r.offsetTop - box.offsetTop;
        if (appsRow === 0) { box.scrollTop = 0; }
        else if (top - 60 < box.scrollTop) { box.scrollTop = top - 60; }
        else if (top + r.offsetHeight > box.scrollTop + box.clientHeight) { box.scrollTop = top + r.offsetHeight - box.clientHeight; }
    }

    function saveDockApps(list) {
        cfg.dockApps = list;
        save('dockApps');
        buildDock();
    }

    function toggleApp() {
        var entry = appsItems[appsRow];
        if (!entry) { return; }
        var list = dockApps().slice(0), i = list.indexOf(entry);
        // The app moves to the other section; keep the focus where you were instead of
        // following it, so several apps can be ticked in a row.
        var inDock = i >= 0, next = null, k;
        for (k = appsRow + 1; k < appsItems.length && next === null; k++) {
            if ((list.indexOf(appsItems[k]) >= 0) === inDock) { next = appsItems[k]; }
        }
        for (k = appsRow - 1; k >= 0 && next === null; k--) {
            if ((list.indexOf(appsItems[k]) >= 0) === inDock) { next = appsItems[k]; }
        }
        if (inDock) { list.splice(i, 1); } else { list.push(entry); }
        saveDockApps(list);
        renderApps(next !== null ? next : entry);
    }

    function shiftApp(dir) {
        var list = dockApps().slice(0), i = list.indexOf(appsMoving), j = i + dir;
        if (i < 0 || j < 0 || j >= list.length) { return; }
        list[i] = list[j];
        list[j] = appsMoving;
        appsRow += dir;
        saveDockApps(list);
        renderApps();
    }

    function onAppsKey(k) {
        if (appsMoving) {
            if (k === KEY.UP) { shiftApp(-1); }
            else if (k === KEY.DOWN) { shiftApp(1); }
            else if (k === KEY.ENTER || k === KEY.LEFT || isBack(k)) { appsMoving = null; renderApps(); }
            return true;
        }
        if (k === KEY.UP) { moveApps(-1); }
        else if (k === KEY.DOWN) { moveApps(1); }
        else if (k === KEY.ENTER) { toggleApp(); }
        else if (k === KEY.RIGHT) {
            var entry = appsItems[appsRow];
            if (entry && dockApps().indexOf(entry) >= 0 && dockApps().length > 1) { appsMoving = entry; renderApps(); }
        } else if (isBack(k)) { closeApps(); }
        else { return false; }
        return true;
    }

    // ------------------------------------------------------------------ Settings > Screens
    //
    // Which screens you slide between, and their order. OK shows or hides one; Right picks it up,
    // Up / Down move it, OK drops it. Home is a screen like the others: hidden, the app dock goes
    // with it. The first screen shown is where Haven opens and where Back leads. At least one
    // screen stays on.

    var scr = { row: 0, moving: null };

    function openScreens() {
        mode = 'screens';
        scr.row = 0;
        scr.moving = null;
        $('settings').hidden = true;
        $('screens').hidden = false;
        renderScreens();
    }

    function closeScreens() {
        scr.moving = null;
        $('screens').hidden = true;
        $('settings').hidden = false;
        mode = 'settings';
        renderSettings();
    }

    function renderScreens() {
        var list = screensList(), html = '';
        each(list, function (p, i) {
            var note = p === startPage() ? 'opens first, Back leads here'
                : p === P_LIB && !jfSignedIn() ? 'appears once you sign in to Jellyfin'
                : p === P_HOME && !screenOn(p) ? 'hidden with its app dock'
                : p === P_MUS ? 'songs from Home Assistant\'s media folder'
                : p === P_MED ? 'photos and videos from Home Assistant\'s media folder'
                : p === P_EN ? (en.known ? 'today\'s energy from Home Assistant' : 'appears once Home Assistant has an Energy dashboard') : '';
            html += '<li class="item' + (screenOn(p) ? ' checked' : '') + (scr.moving === p ? ' moving' : '') + (scr.row === i ? ' focused' : '') +
                '" data-screen="' + PAGE_KEYS[p] + '"><span class="box"></span><span class="name">' + PAGE_NAMES[p] + '</span>' +
                '<span class="where">' + note + '</span><span class="val">' + (scr.moving === p ? '↕ ' : '') + (i + 1) + '</span></li>';
        });
        $('scrList').innerHTML = html;
        $('scrHint').innerHTML = scr.moving !== null ? 'Up / Down to move &middot; OK to drop it here'
            : 'OK to show or hide &middot; Right to move it &middot; Back to close';
    }

    function saveScreens(list, off) {
        cfg.screens = list.map(function (p) { return PAGE_KEYS[p]; });
        cfg.screensOff = off;
        save('screens');
        save('screensOff');
        libPagesUpdate();
    }

    function onScreensKey(k) {
        var list = screensList(), off = (cfg.screensOff || []).slice(0);
        if (scr.moving !== null) {
            if (k === KEY.UP || k === KEY.DOWN) {
                var i = list.indexOf(scr.moving), j = i + (k === KEY.UP ? -1 : 1);
                if (j >= 0 && j < list.length) { list[i] = list[j]; list[j] = scr.moving; scr.row = j; saveScreens(list, off); }
            } else if (k === KEY.ENTER || k === KEY.LEFT || isBack(k)) { scr.moving = null; }
            renderScreens();
            return true;
        }
        if (k === KEY.UP) { scr.row = Math.max(0, scr.row - 1); }
        else if (k === KEY.DOWN) { scr.row = Math.min(list.length - 1, scr.row + 1); }
        else if (k === KEY.ENTER) {
            var key = PAGE_KEYS[list[scr.row]], at = off.indexOf(key), left = 0;
            if (at >= 0) { off.splice(at, 1); } else { off.push(key); }
            each(list, function (p) { if (screenShows(p, off)) { left++; } });
            if (!left) { toast('At least one screen stays on.', 3000); return true; }
            saveScreens(list, off);
        } else if (k === KEY.RIGHT) { scr.moving = list[scr.row]; }
        else if (isBack(k)) { closeScreens(); return true; }
        else { return false; }
        renderScreens();
        return true;
    }

    // ------------------------------------------------------------------ TV backlight
    //
    // An addressable LED strip behind the TV that follows what is on screen. Haven talks to its
    // controller directly: an ESP32 with esp32/haven_backlight, or WLED 16 or newer, both over a
    // WebSocket (ws://<address>/ws) with DDP packets, some 12 times a second while colours move.
    //
    // Everything is first reduced to a ring of 50 zones along the edge of the picture (sRGB):
    //   0-15 top (left to right), 16-24 right (top to bottom), 25-40 bottom (left to right),
    //   41-49 left (top to bottom)
    // then spread over however many LEDs there are. Where the ring comes from:
    //   films, videos   haven_backlight.py on Home Assistant reads the file a few minutes ahead (the
    //                   TV's own player doesn't let an app see its picture); for Jellyfin titles it can't
    //                   reach, Jellyfin's trickplay pictures; else the colours of the cover
    //   photos, wallpapers   the picture itself, read small
    //   my colour       Settings > TV backlight

    var BL_T = 16, BL_S = 9, BL_Z = 50, BL_W = 64, BL_H = 36, BL_DEEP_Y = 6, BL_DEEP_X = 8, BL_DARK = 24;
    var BL_MAX = 600, BL_CHUNK = 460;              // LEDs in all; LEDs per message (WLED takes 1428 bytes)
    var BL_TICK = 80, BL_IDLE = 400, BL_ALIVE = 1000;   // ms: colours moving, nothing moving, resend at least
    var BL_LEAD = 0.15;                            // s: films are read slightly ahead, for the way to the strip
    var BL_HOLD = 240;                             // minutes "Other apps" keeps My colour on
    var BL_WALLS = {                               // the built-in wallpapers, worked out beforehand
        'img/wall-01.jpg': '212d48232f4c26314f2934532c3857323d5b394361424a674a516c5056705157704e546d474e673d455f343c572c344f29324b454b6963658791849daa94a3827997524e6d1d1f340c0e19' +
            '1315241214221315251315251416271517281315251113230f12200f12200e111f1114231315241012201012200f111e1d2944313b5c474c756c64849c8290897f9c534e6e22243a0e0f1b',
        'img/wall-02.jpg': '1d3a5426445f30506b3959763e5f7c3c5d7b3456752b4d6c2345631d3f5d193b5918395617375416355115334e14304a112c451e4260305c7f7296b073899e2a404e1d33432a3d4b15242f' +
            '212e3924313c1a2e3c192f3e1a30401a3041193040182f3f172e3e22344227364221323f1b2e3c15293822303b1527341e39522d516f4a7393adbfcd657a8f2a404f1d34442739471d2933',
        'img/wall-03.jpg': 'a3aea9b0bbb6bdc9c2cad6ced7e3d9e2eee4ebf6eceff9f0eff9f0ebf6ece2eee4d7e3d9cad6cebdc9c2afbcb6a3afa9a7b3adafbcb6b1c0b9afc0b898aba46c827c4f615c283432242b2a' +
            '202827283230202927212a28212a29242d2b2a3533232c2b2d3735242d2c27312f2c3634222b29212a28242d2b202827a7b2adafbcb5b1c0b9aec0b8a3b5ae738882475a562b3835252c2b',
        'img/wall-04.jpg': '1a29401f2a48222f4f243556273f60254562245065215463184b5016474a154345143c4015333d16283a1a263f1f274612182e284b672290841a6a6007182a091e2f0a212f102029070c0f' +
            '090f130a1014070d100b1217090f13080f130b13170c151a0c141a0c151b0d161c0b13180c141a0a10140c151a0a111512192d2c566f259d8d134e4d07182a091f2f0a212f17262f05090c',
        'img/wall-05.jpg': '4b64814e6887516d8c54709156739457759758769959779a59779a5a789a5c799a5e79995d7897597391526c8a4c6682446284727e8ba79b91dcb994f5d19daa7a54764e334d3522261910' +
            '3222163323163021152f20142f1f143422163a2719422d1d3c291a3524173322163926183524173323162f20153021154260836c7787978d87c2a384d2a67b936140775034533924281b11',
        'img/wall-06.jpg': '2421412622442824472b26492f284c332d503930543c33563c3356393054342c502e294c2b2649282447262244242141201e3e362b514f38648c5569d07d6c5f5a6a252f4c161d310a0e1b' +
            '0c111f0d12210f1423101525121727151929171b2a181c2b191c2b171b2a151a291217271015250f14230d12210c111f201e3e362b514f38648c5469aa6461333b5c252f4c161d310a0e1b'
    };
    var BL_PRESETS = [['Warm white', 28, 60], ['Soft white', 30, 30], ['White', 0, 0], ['Red', 0, 100], ['Orange', 20, 100],
        ['Amber', 35, 100], ['Yellow', 55, 100], ['Green', 120, 100], ['Teal', 165, 100], ['Cyan', 185, 100], ['Blue', 225, 100],
        ['Indigo', 255, 100], ['Purple', 280, 100], ['Magenta', 305, 100], ['Pink', 330, 70]];
    var BL_SIZES = [24, 27, 32, 40, 42, 43, 48, 49, 50, 55, 58, 60, 65, 70, 75, 77, 83, 85, 98, 100];

    var bl = { ws: null, open: false, info: null, status: '', retry: 2000, retryTimer: null, openedAt: 0, clearAt: 0,
               timer: null, at: 0, cur: null, sent: null, sentAt: 0, frames: 0, sig: '', leds: null, lut: null, lutSig: '',
               still: null, stills: {}, stillKeys: [], film: null, script: null, row: 1, out: null, from: '' };

    function blNum(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

    // ---------------------------------------------------- the strip

    // Haven's guess for a strip 4 cm in from the edges, from the TV's size and the LEDs per metre
    function blCount() {
        var cm = cfg.blSize * 2.54, w = cm * 0.8716 - 8, h = cm * 0.4903 - 8, bottom = cfg.blBottom;
        cfg.blTop = Math.max(1, Math.floor(w / 100 * cfg.blDens + 0.0001));
        cfg.blSide = Math.max(1, Math.floor(h / 100 * cfg.blDens + 0.0001));
        cfg.blBottom = bottom ? cfg.blTop : 0;
        blFit();
    }

    function blTotal() { return cfg.blTop + 2 * cfg.blSide + cfg.blBottom; }

    // A total alone: divided over the edges of a 16:9 screen (three edges when the bottom has none)
    function blSpread(total) {
        var three = !cfg.blBottom;
        total = blNum(Math.round(total), 4, BL_MAX);
        cfg.blSide = Math.max(1, Math.round(total * 9 / (three ? 34 : 50)));
        var rest = total - 2 * cfg.blSide;
        cfg.blTop = three ? rest : Math.ceil(rest / 2);
        cfg.blBottom = three ? 0 : Math.floor(rest / 2);
    }

    function blFit() { if (blTotal() > BL_MAX) { blSpread(BL_MAX); } }

    function blSaveCounts() { each(['blSize', 'blDens', 'blTop', 'blSide', 'blBottom'], save); }

    // Every LED in strip order: { s: side (0 top, 1 right, 2 bottom, 3 left), i: place on that side
    // (left to right, or top to bottom), n: LEDs on that side }. Seen from the front.
    function blLeds() {
        var sig = [cfg.blTop, cfg.blSide, cfg.blBottom, cfg.blFirst, cfg.blDir].join();
        if (bl.leds && bl.sig === sig) { return bl.leds; }
        var ring = [], i, at = { tl: 0, tr: 1, br: 2, bl: 3 }[cfg.blFirst] || 0, sides = [], n;
        // clockwise from the top left corner
        n = cfg.blTop; for (i = 0, sides[0] = []; i < n; i++) { sides[0].push({ s: 0, i: i, n: n }); }
        n = cfg.blSide; for (i = 0, sides[1] = []; i < n; i++) { sides[1].push({ s: 1, i: i, n: n }); }
        n = cfg.blBottom; for (i = n - 1, sides[2] = []; i >= 0; i--) { sides[2].push({ s: 2, i: i, n: n }); }
        n = cfg.blSide; for (i = n - 1, sides[3] = []; i >= 0; i--) { sides[3].push({ s: 3, i: i, n: n }); }
        for (i = 0; i < 4; i++) { ring = ring.concat(sides[(at + i) % 4]); }   // starts at the chosen corner
        if (cfg.blDir === 'ccw') { ring.reverse(); }                           // the same corner, the other way round
        bl.sig = sig;
        bl.leds = ring;
        return ring;
    }

    // The part of a ring next to one LED: an average when an LED covers several zones, else a blend of two
    function blAt(ring, led, out) {
        var first = [0, BL_T, BL_T + BL_S, 2 * BL_T + BL_S][led.s], nz = led.s % 2 ? BL_S : BL_T, c, z;
        if (led.n < nz) {
            var a = led.i * nz / led.n, b = (led.i + 1) * nz / led.n;
            for (c = 0; c < 3; c++) {
                var sum = 0;
                for (z = Math.floor(a); z < b && z < nz; z++) { sum += ring[(first + z) * 3 + c] * (Math.min(b, z + 1) - Math.max(a, z)); }
                out[c] = sum / (b - a);
            }
            return;
        }
        var p = blNum((led.i + 0.5) * nz / led.n - 0.5, 0, nz - 1), z0 = Math.floor(p), z1 = Math.min(nz - 1, z0 + 1), f = p - z0;
        for (c = 0; c < 3; c++) { out[c] = ring[(first + z0) * 3 + c] * (1 - f) + ring[(first + z1) * 3 + c] * f; }
    }

    function blHsv(h, s) {
        s /= 100;
        function f(n) { var k = (n + h / 60) % 6; return Math.round(255 * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)))); }
        return [f(5), f(3), f(1)];
    }

    function blFlat(rgb) { var r = [], i; for (i = 0; i < BL_Z; i++) { r.push(rgb[0], rgb[1], rgb[2]); } return r; }
    function blMine() { return blFlat(blHsv(cfg.blHue, cfg.blSat)); }

    // ---------------------------------------------------- the connection

    // What was typed -> host or host:port ('' when it can't be an address)
    function blHost(v) {
        v = String(v || '').replace(/\s+/g, '').replace(/^(https?|wss?):\/\//i, '').replace(/\/.*$/, '');
        return /^[a-z0-9]([a-z0-9.\-]*[a-z0-9])?(:\d{1,5})?$/i.test(v) ? v : '';
    }

    function blConnect() {
        clearTimeout(bl.retryTimer);
        bl.retryTimer = null;
        if (bl.ws || !cfg.bl || document.hidden) { return; }
        if (!cfg.blHost) { bl.status = 'no address set'; return; }
        var ws;
        bl.status = bl.status || 'connecting';
        try { ws = new WebSocket('ws://' + cfg.blHost + '/ws'); } catch (e) { bl.status = 'can\'t use this address'; return; }
        ws.binaryType = 'arraybuffer';
        bl.ws = ws;
        bl.info = null;
        bl.open = false;
        // a switched-off controller answers nothing at all: don't wait minutes for the TV to notice
        var giveUp = setTimeout(function () { if (bl.ws === ws && !bl.open) { blDrop('no answer'); } }, 8000);
        ws.onopen = function () {
            clearTimeout(giveUp);
            if (bl.ws !== ws) { return; }
            bl.open = true;
            bl.openedAt = bl.clearAt = Date.now();
            bl.status = 'connected';
            bl.sent = null;
            blPanelTick();
        };
        ws.onmessage = function (ev) {
            if (bl.ws !== ws || typeof ev.data !== 'string' || ev.data.indexOf('"info"') < 0) { return; }
            var d;
            try { d = JSON.parse(ev.data); } catch (e) { return; }
            if (!d || !d.info || bl.info) { return; }
            bl.info = { brand: String(d.info.brand || ''), ver: String(d.info.ver || ''), leds: (d.info.leds && d.info.leds.count) || 0 };
            bl.retry = 2000;
            if (blWled() && H.get('blHeld', false)) {       // My colour was left on for another app
                H.set('blHeld', false);
                blText({ on: false, nl: { on: false } });
            }
            blPanelTick();
        };
        ws.onclose = function () { clearTimeout(giveUp); if (bl.ws === ws) { blDrop(bl.open ? 'connection lost' : 'no answer'); } };
        ws.onerror = function () { /* onclose follows */ };
    }

    function blWled() { return !!bl.info && /wled/i.test(bl.info.brand); }
    // Older ones take colours over UDP only, which a TV app can't send
    function blTooOld() { return blWled() && parseInt(bl.info.ver, 10) < 16; }
    function blReady() { return bl.open && !!bl.ws && !blTooOld(); }

    function blDrop(why) {
        var ws = bl.ws;
        bl.ws = null;
        bl.open = false;
        bl.info = null;
        bl.status = why;
        if (ws) { try { ws.close(); } catch (e) { /* closed already */ } }
        clearTimeout(bl.retryTimer);
        if (cfg.bl && cfg.blHost && !document.hidden) {
            bl.retryTimer = setTimeout(blConnect, bl.retry);
            bl.retry = Math.min(bl.retry * 2, 30000);
        }
        blPanelTick();
    }

    function blText(o) { try { bl.ws.send(JSON.stringify(o)); } catch (e) { /* the connection is going */ } }

    // LEDs as [r, g, b, r, g, b ...] in DDP packets, the first byte says so (2)
    function blSend(px) {
        var n = px.length / 3, at = 0;
        while (at < n) {
            var k = Math.min(BL_CHUNK, n - at), len = k * 3, off = at * 3, m = new Uint8Array(11 + len);
            m[0] = 2;
            m[1] = 0x40 | (at + k >= n ? 1 : 0);          // version 1; push: show it now
            m[3] = 0x0B;                                  // RGB, 8 bits each
            m[4] = 1;
            m[5] = off >>> 24; m[6] = (off >>> 16) & 255; m[7] = (off >>> 8) & 255; m[8] = off & 255;
            m[9] = len >> 8; m[10] = len & 255;
            m.set(px.slice(off, off + len), 11);
            try { bl.ws.send(m.buffer); } catch (e) { return; }
            at += k;
        }
        bl.frames++;
    }

    // ---------------------------------------------------- colours of a picture

    // Rows and columns of black around a picture (film bars), alike on both sides. `cells`: where
    // in the sheet the pictures are; they are judged together, so one dark scene isn't a bar.
    function blBars(px, stride, cells) {
        var rows = [], cols = [], x, y, i;
        for (y = 0; y < BL_H; y++) { rows.push(0); }
        for (x = 0; x < BL_W; x++) { cols.push(0); }
        each(cells, function (c) {
            for (y = 0; y < BL_H; y++) {
                i = ((c[1] + y) * stride + c[0]) * 4;
                for (x = 0; x < BL_W; x++, i += 4) {
                    var m = Math.max(px[i], px[i + 1], px[i + 2]);
                    if (m > rows[y]) { rows[y] = m; }
                    if (m > cols[x]) { cols[x] = m; }
                }
            }
        });
        function edge(l) {
            var n = 0, most = Math.floor(l.length / 4);
            while (n <= most && l[n] < BL_DARK && l[l.length - 1 - n] < BL_DARK) { n++; }
            return n > most || !n ? 0 : n + 1;
        }
        return [edge(cols), edge(rows)];
    }

    function blRing(px, stride, cx, cy, bars) {
        var x0 = bars[0], y0 = bars[1], w = BL_W - 2 * x0, h = BL_H - 2 * y0, out = [], z;
        function mean(xa, xb, ya, yb) {
            var r = 0, g = 0, b = 0, n = (xb - xa) * (yb - ya), x, y;
            for (y = ya; y < yb; y++) {
                var i = ((cy + y) * stride + cx + xa) * 4;
                for (x = xa; x < xb; x++, i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; }
            }
            out.push(r / n, g / n, b / n);
        }
        function X(z) { return x0 + Math.floor(z * w / BL_T); }
        function Y(z) { return y0 + Math.floor(z * h / BL_S); }
        for (z = 0; z < BL_T; z++) { mean(X(z), X(z + 1), y0, y0 + BL_DEEP_Y); }
        for (z = 0; z < BL_S; z++) { mean(x0 + w - BL_DEEP_X, x0 + w, Y(z), Y(z + 1)); }
        for (z = 0; z < BL_T; z++) { mean(X(z), X(z + 1), y0 + h - BL_DEEP_Y, y0 + h); }
        for (z = 0; z < BL_S; z++) { mean(x0, x0 + BL_DEEP_X, Y(z), Y(z + 1)); }
        return out;
    }

    function blGet(url, type) {
        return new Promise(function (ok, bad) {
            var x = new XMLHttpRequest();
            try { x.open('GET', url, true); } catch (e) { bad(e); return; }
            x.responseType = type;
            x.timeout = 15000;
            x.onload = function () { if ((x.status >= 200 && x.status < 300) || (x.status === 0 && x.response)) { ok(x.response); } else { bad(new Error('HTTP ' + x.status)); } };
            x.onerror = function () { bad(new Error('no connection')); };
            x.ontimeout = function () { bad(new Error('timed out')); };
            x.send();
        });
    }

    // A picture whose pixels may be read. One loaded straight into an <img> from another address may
    // only be shown, so it is downloaded first and handed over as a data: address, which always may.
    function blPicture(url) {
        return blGet(url, 'blob').then(function (blob) {
            return new Promise(function (ok, bad) {
                var fr = new FileReader();
                fr.onerror = function () { bad(new Error('unreadable')); };
                fr.onload = function () {
                    var img = new Image();
                    img.onload = function () { img.onload = img.onerror = null; ok(img); };
                    img.onerror = function () { img.onload = img.onerror = null; bad(new Error('not a picture')); };
                    img.src = fr.result;
                };
                fr.readAsDataURL(blob);
            });
        });
    }

    function blPixels(img, w, h) {
        var c = document.createElement('canvas'), g;
        c.width = w; c.height = h;
        g = c.getContext('2d');
        g.imageSmoothingEnabled = true;
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, 0, 0, w, h);
        return g.getImageData(0, 0, w, h).data;
    }

    // The ring of a still picture: undefined until it's there, null if it can't be had. `key` names
    // it, urls are tried in turn.
    function blStill(key, urls) {
        if (bl.stills[key]) { return bl.stills[key] === 'none' ? null : bl.stills[key]; }
        if (bl.still === key) { return undefined; }             // on its way
        bl.still = key;
        function keep(v) {
            bl.stills[key] = v;
            bl.stillKeys.push(key);
            if (bl.stillKeys.length > 40) { delete bl.stills[bl.stillKeys.shift()]; }
            if (bl.still === key) { bl.still = null; }
        }
        (function next(i) {
            if (i >= urls.length) { keep('none'); return; }
            blPicture(urls[i]).then(function (img) { return blRing(blPixels(img, BL_W, BL_H), BL_W, 0, 0, [0, 0]); })
                .then(keep, function () { next(i + 1); });
        }(0));
        return undefined;
    }

    function blHex(hex) { var r = [], i; for (i = 0; i < hex.length; i += 2) { r.push(parseInt(hex.substr(i, 2), 16)); } return r; }

    function blWallRing() {
        var w = wallShown;
        if (!w) { return undefined; }
        if (BL_WALLS[w.src]) {
            if (typeof BL_WALLS[w.src] === 'string') { BL_WALLS[w.src] = blHex(BL_WALLS[w.src]); }
            return BL_WALLS[w.src];
        }
        // online photos come in any size: a small one says enough
        var small = w.src.replace(/^(https:\/\/images\.pexels\.com\/.*[?&])w=1920&h=1080$/, '$1w=192&h=108').replace(/\/1920px-/, '/330px-');
        return blStill('w:' + w.src, small !== w.src ? [small, w.src] : [w.src]);
    }

    function blPhotoRing() {
        var v = med.v, it = v && v.list[v.i];
        if (!it) { return null; }
        var t = med.thumbs[it.id], img = $('medView').querySelector('.mvimg.on'), urls = [];
        if (t && t.state === 'ok' && t.url && !t.tv) { urls.push(t.url); }
        else if (t && t.state === 'loading') { return undefined; }
        if (!urls.length && it.kind === 'photo') {
            if (!img || !img.src) { return undefined; }              // the photo itself, once it's on screen
            urls.push(img.src);
        }
        return urls.length ? blStill('m:' + it.id, urls) : null;
    }

    // ---------------------------------------------------- films and videos

    function blFilmKey() { return vp.plain ? 'm:' + vp.plain.file : 'j:' + (vp.item && vp.item.Id); }

    // The ring for right now (undefined: none yet, null: none to be had)
    function blFilmRing() {
        var key = blFilmKey(), f = bl.film;
        if (!f || f.key !== key) {
            f = bl.film = { key: key, from: '', why: '', step: 'new', id: '', len: 20, segs: {}, since: 0, askedAt: 0, tp: null, tiles: {} };
        }
        if (f.step === 'new' && vp.engine) { blFilmStart(f); }
        var t = Math.max(0, vp.pos);
        if (vp.started && vp.engine && !vp.paused && !vp.buffering && vp.seek === null && !vp.seeking) { t = vp.engine.time() || t; t += BL_LEAD; }
        var ring = f.from === 'ha' ? blPartRing(f, t) : f.from === 'trickplay' ? blTileRing(f, t) : null;
        if (ring) { f.last = ring; }
        return ring || f.last || blCover();
    }

    function blFilmStart(f) {
        var path = vp.plain ? vp.plain.file : (vp.source && vp.source.Path) || '';
        f.step = 'ask';
        if (vp.plain ? !path : path.charAt(0) !== '/') { blFilmNext(f, vp.plain ? 'not in Home Assistant\'s media folder' : 'the film\'s file isn\'t on Home Assistant'); return; }
        f.path = path;
        blAsk(f, vp.pos);
    }

    // Tell Home Assistant where playback is: it answers at once and works a few minutes ahead.
    function blAsk(f, t) {
        f.askedAt = Date.now();
        f.askedPart = Math.floor(t / f.len);
        if (bl.script === false) { blFilmNext(f, 'haven_backlight isn\'t set up on Home Assistant'); return; }
        haSend('call_service', { domain: 'shell_command', service: 'haven_backlight', return_response: true,
            service_data: { file: encodeURIComponent(f.path).replace(/'/g, '%27'), at: Math.floor(t) } }, function (ok, res, err) {
            if (bl.film !== f) { return; }
            if (!ok) {
                if (err && /not_found|not found/i.test((err.code || '') + ' ' + (err.message || ''))) { bl.script = false; }
                if (f.from !== 'ha') { blFilmNext(f, bl.script === false ? 'haven_backlight isn\'t set up on Home Assistant' : (err && err.message) || 'Home Assistant didn\'t answer'); }
                return;
            }
            bl.script = true;
            var a = null, r = res && res.response;
            try { a = JSON.parse(r.stdout); } catch (e) { /* the script failed: stderr says why */ }
            if (!a || !a.ok) { blFilmNext(f, (a && a.why) || (r && r.stderr ? 'haven_backlight failed on Home Assistant' : 'no answer from haven_backlight')); return; }
            if (!f.from) { f.from = 'ha'; f.since = Date.now(); }
            f.id = a.id;
            f.len = a.seg || 20;
        });
    }

    // Colours from the file aren't to be had: Jellyfin's preview pictures, else the cover's.
    function blFilmNext(f, why) {
        if (f.step === 'next') { return; }
        f.step = 'next';
        f.from = '';
        f.why = why;
        if (vp.plain || !vp.source) { f.from = 'cover'; return; }
        var id = vp.item.Id, ms = vp.source.Id;
        jfRequest('GET', '/Items/' + id, { query: { userId: jf.userId, fields: 'Trickplay' } }).then(function (it) {
            var all = (it && it.Trickplay) || {}, sizes = all[ms] || all[keys(all)[0]] || {}, best = null;
            each(keys(sizes), function (k) { if (!best || +k < +best) { best = k; } });
            var s = best && sizes[best];
            if (!s || !(s.Interval > 0) || !(s.TileWidth > 0) || !(s.TileHeight > 0)) { f.from = 'cover'; f.why += '; no trickplay pictures in Jellyfin'; return; }
            f.tp = { id: id, ms: ms, w: best, cols: s.TileWidth, rows: s.TileHeight, n: s.ThumbnailCount || 0, sec: s.Interval / 1000 };
            f.from = 'trickplay';
        }, function () { f.from = 'cover'; });
    }

    function blBlend(a, b, k) {
        if (!a || !b || k <= 0) { return a || b; }
        var out = [], i;
        for (i = 0; i < BL_Z * 3; i++) { out.push(a[i] + (b[i] - a[i]) * k); }
        return out;
    }

    // From Home Assistant: parts of 20 s, downloaded as playback gets near them
    function blPartRing(f, t) {
        var n = Math.floor(t / f.len), now = Date.now(), got = 0;
        each([n, n + 1], function (k) {
            var s = f.segs[k];
            if (s && (s.data || s.loading || now < s.again)) { return; }
            if (vp.dur && k * f.len >= vp.dur) { return; }
            s = f.segs[k] = { loading: true };
            blGet(H.base() + 'backlight/' + f.id + '/' + k + '.bin?v=' + now, 'arraybuffer').then(function (buf) {
                var b = new Uint8Array(buf);
                s.loading = false;
                if (b.length < 8 || b[0] !== 0x48 || b[1] !== 0x42 || b[2] !== 1 || b[4] !== BL_T || b[5] !== BL_S) { s.again = Date.now() + 5000; return; }
                s.fps = b[3] || 5;
                s.n = Math.floor((b.length - 8) / (BL_Z * 3));
                s.data = b;
            }, function () { s.loading = false; s.again = Date.now() + 1000; });      // not made yet
        });
        each(keys(f.segs), function (k) { if (+k < n - 1 || +k > n + 1) { delete f.segs[k]; } else if (f.segs[k].data) { got++; } });
        if (now - f.askedAt > 30000 || (!(f.segs[n] && f.segs[n].data) && f.askedPart !== n && now - f.askedAt > 1500)) { blAsk(f, t); }
        var s = f.segs[n];
        if (!s || !s.data) {
            if (got) { f.since = now; }
            if (now - f.since > 45000) { blFilmNext(f, 'Home Assistant made no colours'); }
            return null;
        }
        f.since = now;
        function sample(seg, i) {
            var o = 8 + i * BL_Z * 3;
            return seg.data.subarray(o, o + BL_Z * 3);
        }
        if (!s.n) { return null; }
        var p = (t - n * f.len) * s.fps, i = Math.min(s.n - 1, Math.floor(p)), nx = f.segs[n + 1];
        var after = i + 1 < s.n ? sample(s, i + 1) : nx && nx.data && nx.n ? sample(nx, 0) : null;
        return blBlend(sample(s, i), after, Math.min(1, p - i));
    }

    // From Jellyfin: sheets of small pictures, one every so many seconds
    function blTileRing(f, t) {
        var tp = f.tp, per = tp.cols * tp.rows, p = t / tp.sec, a = Math.floor(p), last = tp.n ? tp.n - 1 : a + 1;
        function thumb(i) {
            i = Math.min(i, last);
            var k = Math.floor(i / per), tile = f.tiles[k];
            if (!tile || (tile.again && Date.now() > tile.again)) {
                tile = f.tiles[k] = {};
                blPicture(jfMediaUrl('/Videos/' + tp.id + '/Trickplay/' + tp.w + '/' + k + '.jpg', { mediaSourceId: tp.ms })).then(function (img) {
                    var w = tp.cols * BL_W, h = tp.rows * BL_H, px = blPixels(img, w, h), cells = [], n = Math.min(per, last + 1 - k * per), c;
                    for (c = 0; c < n; c++) { cells.push([(c % tp.cols) * BL_W, Math.floor(c / tp.cols) * BL_H]); }
                    var bars = blBars(px, w, cells);
                    tile.rings = cells.map(function (at) { return blRing(px, w, at[0], at[1], bars); });
                }).then(null, function () { tile.again = Date.now() + 10000; });
            }
            return tile.rings ? tile.rings[i % per] : null;
        }
        each(keys(f.tiles), function (k) { if (Math.abs(+k - Math.floor(a / per)) > 1) { delete f.tiles[k]; } });
        thumb(a + 5);                                           // the next sheet a little early
        return blBlend(thumb(a), thumb(a + 1), p - a);
    }

    // The film's backdrop or poster, or the video's thumbnail
    function blCover() {
        if (vp.plain) {
            var v = med.v, it = v && v.list[v.i], t = it && med.thumbs[it.id];
            return t && t.state === 'ok' && t.url && !t.tv ? blStill('m:' + it.id, [t.url]) : null;
        }
        var url = vp.item && vp.item.Id && (jfImage(vp.item, { type: 'Backdrop', width: 192, height: 108 }) || jfImage(vp.item, { type: 'Primary', width: 192, height: 108 }));
        return url ? blStill('c:' + vp.item.Id, [url]) : null;
    }

    // ---------------------------------------------------- what the strip shows

    // { ring, boost, tau (s) }, or { off: true }, or { px: colour per LED } while setting up
    function blWant() {
        var it = mode === 'bl' ? blItems()[bl.row] : null, how, ring;
        if (it && it.tv) { bl.from = 'test'; return { px: blPattern() }; }
        if (it && it.mine) { bl.from = 'my colour'; return { ring: blMine(), tau: 0.1 }; }
        var watching = mode === 'video' || mode === 'media';
        if (!watching && bl.film) { bl.film = null; }
        how = watching ? cfg.blFilm : cfg.blRest;
        if (how === 'off') { bl.from = 'off'; return { off: true, tau: 0.4 }; }
        if (how === 'follow') {
            if (mode === 'video') {
                ring = blFilmRing();
                bl.from = 'film: ' + (bl.film.from || 'waiting');
                if (ring) { return { ring: ring, boost: true, tau: bl.film.from === 'ha' || (bl.film.tp && bl.film.tp.sec <= 2) ? { quick: 0.1, normal: 0.3, soft: 0.9 }[cfg.blSmooth] || 0.3 : 0.9 }; }
            } else {
                ring = mode === 'media' ? blPhotoRing() : blWallRing();
                bl.from = mode === 'media' ? 'photo' : 'wallpaper';
                if (ring) { return { ring: ring, boost: true, tau: 0.6 }; }
            }
            // being read: keep what's there
            if (ring === undefined) { return bl.cur ? { ring: bl.cur, tau: 0.6, boost: bl.boost } : { off: true, tau: 0.4 }; }
        }
        bl.from = 'my colour';
        return { ring: blMine(), tau: 0.6 };
    }

    // Setting up: each edge its own colour, so a wrong count, corner, direction or colour order shows at once
    var BL_TEST = [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 255]];
    function blPattern() {
        return blLeds().map(function (l) { return BL_TEST[l.s]; });
    }

    // Screen colours -> LED levels: LEDs are linear, so gamma, then the brightness
    function blLut() {
        var sig = String(cfg.blBri), i;
        if (bl.lutSig !== sig) {
            bl.lutSig = sig;
            bl.lut = [];
            for (i = 0; i < 256; i++) { bl.lut.push(Math.round(255 * Math.pow(i / 255, 2.2) * cfg.blBri / 100)); }
        }
        return bl.lut;
    }

    function blTick() {
        clearTimeout(bl.timer);
        bl.timer = null;
        if (!cfg.bl || document.hidden) { return; }
        var now = Date.now(), dt = Math.min(1, Math.max(0.001, (now - bl.at) / 1000)), want = blWant(), leds = blLeds(), lut = blLut();
        var show = [], px = [], moving = false, i, c, o = [0, 0, 0];
        bl.at = now;
        if (want.px) {
            each(want.px, function (rgb) { show.push(rgb[0], rgb[1], rgb[2]); });
        } else {
            var to = want.off ? blFlat([0, 0, 0]) : want.ring, k = 1 - Math.exp(-dt / want.tau);
            if (!bl.cur) { bl.cur = blFlat([0, 0, 0]); }
            var next = [];
            for (i = 0; i < BL_Z * 3; i++) {
                var d = to[i] - bl.cur[i];
                if (Math.abs(d) < 0.4) { next.push(to[i]); } else { next.push(bl.cur[i] + d * k); moving = true; }
            }
            bl.cur = next;
            // averages come out paler than the picture looks: a little colour back in
            bl.boost = want.off ? bl.boost : !!want.boost;
            for (i = 0; i < leds.length; i++) {
                blAt(bl.cur, leds[i], o);
                var grey = (o[0] + o[1] + o[2]) / 3;
                for (c = 0; c < 3; c++) { show.push(blNum(Math.round(bl.boost ? grey + (o[c] - grey) * 1.3 : o[c]), 0, 255)); }
            }
        }
        for (i = 0; i < show.length; i++) { px.push(lut[show[i]]); }
        if (blReady()) {
            var same = bl.sent && bl.sent.length === px.length;
            for (i = 0; same && i < px.length; i++) { if (px[i] !== bl.sent[i]) { same = false; } }
            if (bl.ws.bufferedAmount > 6000) {                  // it doesn't keep up: skip one, or start over
                if (now - bl.clearAt > 6000) { blDrop('connection lost'); }
            } else {
                bl.clearAt = now;
                if (!same || now - bl.sentAt >= BL_ALIVE - 50) {
                    blSend(px);
                    bl.sent = px;
                    bl.sentAt = now;
                }
            }
        }
        bl.out = show;
        if (mode === 'bl') { blPreview(); }
        bl.timer = setTimeout(blTick, moving || mode === 'video' || mode === 'bl' ? BL_TICK : BL_IDLE);
    }

    function blStart() {
        if (!cfg.bl || document.hidden) { return; }
        bl.retry = 2000;
        bl.at = Date.now();
        blConnect();
        blTick();
    }

    // Off, or Haven leaves the screen: the strip goes dark, or stays in My colour for other apps.
    // (If Haven just vanishes, the controller notices the silence and goes dark by itself.)
    function blStop(leaving) {
        clearTimeout(bl.timer);
        clearTimeout(bl.retryTimer);
        bl.timer = bl.retryTimer = null;
        var ws = bl.ws, keep = leaving && cfg.blApps === 'color', n = blLeds().length, rgb = blHsv(cfg.blHue, cfg.blSat), px = [], i, lut = blLut();
        if (blReady()) {
            if (keep && blWled()) {
                H.set('blHeld', true);
                blText({ live: false });
                blText({ on: true, bri: Math.max(1, Math.round(cfg.blBri * 2.55)), seg: { id: 0, on: true, bri: 255, fx: 0, frz: false, col: [rgb, [0, 0, 0], [0, 0, 0]] },
                    nl: { on: true, dur: BL_HOLD, mode: 0, tbri: 0 } });
            } else {
                for (i = 0; i < n; i++) { px.push(keep ? lut[rgb[0]] : 0, keep ? lut[rgb[1]] : 0, keep ? lut[rgb[2]] : 0); }
                blSend(px);
                if (blWled()) { blText({ live: false }); }
                else if (keep) { blText({ hold: BL_HOLD }); }
            }
        }
        bl.ws = null;
        bl.open = false;
        bl.info = null;
        bl.sent = bl.cur = bl.film = null;
        bl.status = '';
        if (ws) { try { ws.close(); } catch (e) { /* closed already */ } }
    }

    function blStatusText() {
        if (!cfg.bl) { return 'Off'; }
        if (!cfg.blHost) { return 'On, no address set'; }
        if (!bl.open) { return bl.status === 'connecting' ? 'Connecting...' : 'Not connected' + (bl.status ? ' (' + bl.status + ')' : ''); }
        if (blTooOld()) { return 'WLED ' + bl.info.ver + ' is too old, it needs 16'; }
        if (!bl.info) { return 'Connected'; }
        return 'Connected to ' + (blWled() ? 'WLED ' : 'Haven backlight ') + bl.info.ver;
    }

    function blStatus() {
        if (!cfg.bl) { return 'off'; }
        var f = bl.film;
        return blStatusText() + ' · ' + blTotal() + ' LEDs · showing: ' + bl.from + (f && f.why ? ' (' + f.why + ')' : '') + ' · ' + bl.frames + ' frames sent' +
            (bl.script === false ? ' · haven_backlight isn\'t set up on Home Assistant' : '');
    }

    // ---------------------------------------------------- Settings > TV backlight

    var BL_HOW = [['follow', 'Follow the picture'], ['color', 'My colour'], ['off', 'Off']];
    var BL_ROWS = [
        { sec: 'Backlight', key: 'bl', label: 'Backlight', options: [[false, 'Off'], [true, 'On']] },
        { key: 'blHost', label: 'LED controller address', type: 'text' },
        { key: 'blBri', label: 'Brightness', lo: 5, hi: 100, step: 5, unit: ' %' },
        { key: 'blSmooth', label: 'Films change', options: [['quick', 'Quickly'], ['normal', 'Smoothly'], ['soft', 'Slowly']] },
        { sec: 'Colours', key: 'blFilm', label: 'Films, videos and photos', options: BL_HOW },
        { key: 'blRest', label: 'The rest of Haven', options: [['follow', 'Follow the wallpaper'], ['color', 'My colour'], ['off', 'Off']] },
        { key: 'blApps', label: 'When you open another app', options: [['off', 'Off'], ['color', 'My colour, for up to 4 hours']] },
        { key: '_preset', label: 'My colour', mine: true },
        { key: 'blHue', label: 'My colour: hue', lo: 0, hi: 355, step: 5, unit: '°', wrap: true, mine: true },
        { key: 'blSat', label: 'My colour: strength', lo: 0, hi: 100, step: 5, unit: ' %', mine: true },
        { sec: 'Your TV and strip', key: 'blSize', label: 'TV size', tv: true },
        { key: 'blDens', label: 'LEDs per metre', tv: true, options: [[30, '30'], [60, '60'], [96, '96'], [144, '144']] },
        { key: '_total', label: 'LEDs in total', type: 'count', tv: true },
        { key: 'blTop', label: 'LEDs along the top', type: 'count', tv: true },
        { key: 'blSide', label: 'LEDs on each side', type: 'count', tv: true },
        { key: 'blBottom', label: 'LEDs along the bottom', type: 'count', tv: true },
        { key: 'blFirst', label: 'First LED (seen from the front)', tv: true, options: [['bl', 'Bottom left'], ['tl', 'Top left'], ['tr', 'Top right'], ['br', 'Bottom right']] },
        { key: 'blDir', label: 'The strip then runs', tv: true, options: [['cw', 'Clockwise'], ['ccw', 'Counterclockwise']] }
    ];

    function blItems() { return BL_ROWS; }

    function blPreset() {
        for (var i = 0; i < BL_PRESETS.length; i++) {
            if (BL_PRESETS[i][2] === cfg.blSat && (BL_PRESETS[i][1] === cfg.blHue || !cfg.blSat)) { return i; }
        }
        return -1;
    }

    function blValue(it) {
        if (it.key === 'blHost') { return cfg.blHost || 'Type the address'; }
        if (it.key === '_preset') { var p = blPreset(); return p < 0 ? 'Your own mix' : BL_PRESETS[p][0]; }
        if (it.key === 'blSize') { return cfg.blSize + ' inch'; }
        if (it.key === '_total') { return String(blTotal()); }
        if (it.options) { return it.options[optionIndex(it)][1]; }
        if (it.key === 'blBottom' && !cfg.blBottom) { return 'None (three edges)'; }
        return cfg[it.key] + (it.unit || '');
    }

    function openBacklight() {
        mode = 'bl';
        bl.row = 0;
        $('settings').hidden = true;
        $('blp').hidden = false;
        blRender();
        blPanelTick();
        if (cfg.bl) { blTick(); } else { blPreviewOff(); }
    }

    function closeBacklight() {
        $('blp').hidden = true;
        $('settings').hidden = false;
        mode = 'settings';
        renderSettings();
    }

    function blRender() {
        var left = '', right = '', it = BL_ROWS[bl.row];
        each(BL_ROWS, function (r, i) {
            var html = (r.sec ? '<h3>' + r.sec + '</h3>' : '') + '<li class="' + (i === bl.row ? 'focused' : '') + '"><span class="label">' + r.label + '</span>' +
                '<span class="value' + (r.type === 'text' ? ' action' : '') + '">' +
                (r.mine ? '<i class="blsw" style="background:rgb(' + (r.key === 'blHue' ? blHsv(cfg.blHue, 100) : blHsv(cfg.blHue, cfg.blSat)).join() + ')"></i>' : '') +
                esc(blValue(r)) + '</span></li>';
            if (r.tv) { right += html; } else { left += html; }
        });
        $('blLeft').innerHTML = left;
        $('blRows').innerHTML = right;
        $('blHint').innerHTML = (it.type === 'text' ? 'OK to type' : it.type === 'count' ? 'Left / Right to change &middot; OK to type a number' : 'Left / Right to change') +
            ' &middot; Back to close';
        $('blNote').textContent = it.tv ? (cfg.bl ? 'The strip now shows: top red, right green, bottom blue, left white. Change these until every corner is right.'
                : 'Switch the backlight on to see the edges in colour on the strip: top red, right green, bottom blue, left white.')
            : it.key === 'blFilm' ? 'Films follow the picture with the haven_backlight command on Home Assistant, else roughly, with Jellyfin\'s preview pictures or the cover.'
            : it.key === 'blApps' ? 'Haven can\'t see other apps. A steady colour also stays on when you switch the TV off from there.'
            : it.key === 'blHost' ? 'The IP address the ESP32 prints when it starts, or your WLED controller\'s (version 16 or newer).' : '';
    }

    function blPanelTick() { if (mode === 'bl') { $('blState').textContent = blStatusText(); if (!cfg.bl) { blPreviewOff(); } } }

    // The TV with its strip, in the colours sent. The ringed dot is the first LED.
    function blPreview() {
        var c = $('blCanvas'), g = c.getContext('2d'), leds = blLeds(), W = c.width, Ht = c.height, m = 16, x0 = 40, y0 = 28, w = W - 80, h = Ht - 56;
        g.fillStyle = '#14171d';                      // dark in every theme, or white LEDs would vanish on a light one
        g.fillRect(0, 0, W, Ht);
        function spot(l) {
            var p = (l.i + 0.5) / l.n;
            return l.s === 0 ? [x0 + p * w, y0 - m] : l.s === 1 ? [x0 + w + m, y0 + p * h] : l.s === 2 ? [x0 + p * w, y0 + h + m] : [x0 - m, y0 + p * h];
        }
        var r = blNum(w / Math.max(cfg.blTop, 1) * 0.42, 1.5, 7);
        each(leds, function (l, i) {
            var s = spot(l), o = i * 3;
            g.fillStyle = bl.out && bl.out.length === leds.length * 3 ? 'rgb(' + bl.out[o] + ',' + bl.out[o + 1] + ',' + bl.out[o + 2] + ')' : '#444';
            g.beginPath(); g.arc(s[0], s[1], r, 0, 7); g.fill();
        });
        g.fillStyle = '#05070b';
        g.strokeStyle = 'rgba(128,128,128,0.6)';
        g.lineWidth = 2;
        g.fillRect(x0, y0, w, h);
        g.strokeRect(x0, y0, w, h);
        if (leds.length) {
            var f = spot(leds[0]), n = spot(leds[Math.min(leds.length - 1, Math.max(1, Math.round(leds.length / 14)))]);
            g.strokeStyle = '#ffd400';
            g.lineWidth = 3;
            g.beginPath(); g.arc(f[0], f[1], 9, 0, 7); g.stroke();
            // which way it runs from there, drawn just inside the screen
            var ix = blNum(f[0], x0 + 16, x0 + w - 16), iy = blNum(f[1], y0 + 16, y0 + h - 16), jx = blNum(n[0], x0 + 16, x0 + w - 16), jy = blNum(n[1], y0 + 16, y0 + h - 16);
            if (leds[0].s % 2) { jx = ix; } else { jy = iy; }
            var a = Math.atan2(jy - iy, jx - ix);
            if (Math.abs(jx - ix) + Math.abs(jy - iy) < 24) { jx = ix + Math.cos(a) * 24; jy = iy + Math.sin(a) * 24; }
            g.beginPath(); g.moveTo(ix, iy); g.lineTo(jx, jy);
            g.moveTo(jx - 10 * Math.cos(a - 0.6), jy - 10 * Math.sin(a - 0.6)); g.lineTo(jx, jy); g.lineTo(jx - 10 * Math.cos(a + 0.6), jy - 10 * Math.sin(a + 0.6));
            g.stroke();
        }
        g.fillStyle = 'rgba(255,255,255,0.75)';
        g.font = '600 24px "SamsungOne", "Segoe UI", Roboto, sans-serif';
        g.textAlign = 'center';
        g.fillText(cfg.blSize + '"  ·  ' + leds.length + ' LEDs', x0 + w / 2, y0 + h / 2 + 8);
    }
    function blPreviewOff() { bl.out = null; blPreview(); }

    function blMove(dir) { bl.row = blNum(bl.row + dir, 0, BL_ROWS.length - 1); blRender(); if (cfg.bl) { blTick(); } }

    function blSetCount(key, v) {
        if (key === '_total') { blSpread(v); }
        else {
            var others = blTotal() - cfg[key] * (key === 'blSide' ? 2 : 1);
            cfg[key] = blNum(Math.round(v), key === 'blBottom' ? 0 : 1, Math.floor((BL_MAX - others) / (key === 'blSide' ? 2 : 1)));
        }
        blSaveCounts();
    }

    function blChange(dir) {
        var it = BL_ROWS[bl.row], i;
        if (it.type === 'text') { return; }
        if (it.key === '_preset') {
            i = blPreset();
            i = i < 0 ? (dir > 0 ? 0 : BL_PRESETS.length - 1) : (i + dir + BL_PRESETS.length) % BL_PRESETS.length;
            cfg.blHue = BL_PRESETS[i][1];
            cfg.blSat = BL_PRESETS[i][2];
            save('blHue');
            save('blSat');
        } else if (it.key === 'blSize') {
            i = BL_SIZES.indexOf(cfg.blSize);
            cfg.blSize = BL_SIZES[blNum(i < 0 ? 9 : i + dir, 0, BL_SIZES.length - 1)];
            blCount();
            blSaveCounts();
        } else if (it.type === 'count') {
            blSetCount(it.key, (it.key === '_total' ? blTotal() : cfg[it.key]) + dir);
        } else if (it.options) {
            cfg[it.key] = it.options[(optionIndex(it) + dir + it.options.length) % it.options.length][0];
            save(it.key);
            if (it.key === 'blDens') { blCount(); blSaveCounts(); }
            if (it.key === 'bl') {
                if (cfg.bl) { blStart(); } else { blStop(false); }
                if (cfg.bl && !cfg.blHost) { toast('Now type the address of your LED controller, one row down', 4500); }
            }
        } else {
            var v = cfg[it.key] + dir * it.step;
            cfg[it.key] = it.wrap ? (v + it.hi + it.step) % (it.hi + it.step) : blNum(v, it.lo, it.hi);
            save(it.key);
        }
        blRender();
        blPanelTick();
        if (cfg.bl) { blTick(); }
    }

    function onBlKey(k) {
        var it = BL_ROWS[bl.row];
        if (k === KEY.UP) { blMove(-1); }
        else if (k === KEY.DOWN) { blMove(1); }
        else if (k === KEY.LEFT) { blChange(-1); }
        else if (k === KEY.RIGHT) { blChange(1); }
        else if (k === KEY.ENTER) { if (it.type) { openEditor(it.type === 'text' ? 'blHost' : 'n:' + it.key); } else { blChange(1); } }
        else if (isBack(k)) { closeBacklight(); }
        else { return false; }
        return true;
    }

    // The start of Home Assistant's address: the controller is nearly always on the same network
    function blGuess() { var m = /^https?:\/\/(\d+\.\d+\.\d+\.)\d+/.exec(H.ha().url); return m ? m[1] : ''; }

    // For checking from a browser console or the tests
    window.HavenBacklight = {
        state: function () {
            return { on: cfg.bl, open: bl.open, info: bl.info, from: bl.from, film: bl.film ? { from: bl.film.from, why: bl.film.why, id: bl.film.id } : null,
                     cur: bl.cur, sent: bl.sent, frames: bl.frames, total: blTotal(), status: blStatusText() };
        },
        leds: blLeds
    };

    // ------------------------------------------------------------------ settings panel

    var mode = 'dock';      // dock | settings | picker | apps | screens | bl | dim | editor | diag | camera | video
    var setRow = 0;
    var updateText = '';

    function optionIndex(def) {
        for (var i = 0; i < def.options.length; i++) { if (def.options[i][0] === cfg[def.key]) { return i; } }
        return 0;
    }

    function shortBase() {
        var b = H.base();
        return b ? b.replace(/^https?:\/\//, '').replace(/:8123\/local\/haven\/$/, '') : 'not set';
    }

    function valueText(def) {
        if (def.action === 'widgets') {
            if (!H.ha().token) { return 'No token'; }
            if (!ha.connected) { return ha.authFailed ? 'Token rejected' : 'Not connected'; }
            return selectedOf('sensor').length + ' sensors, ' + selectedOf('button').length + ' controls, ' + selectedOf('camera').length + ' cameras';
        }
        if (def.action === 'jellyfin') { return jfSettingsValue(); }
        if (def.action === 'backlight') { return blStatusText(); }
        if (def.action === 'apps') { return dockApps().length + (dockApps().length === 1 ? ' app' : ' apps'); }
        if (def.action === 'screens') {
            var names = [];
            each(screensList(), function (p) { if (screenOn(p)) { names.push(PAGE_NAMES[p]); } });
            return names.length ? names.join(', ') : 'Home';
        }
        if (def.action === 'address') { return shortBase(); }
        if (def.action === 'pexels') {
            var from = pexelsFrom();
            return from === 'ha' ? 'Pexels (key from Home Assistant)' : from ? 'Pexels (key ends ' + pexelsKey().slice(-4) + ')' : 'Wikimedia Commons (no key)';
        }
        if (def.action === 'update') { return updateText || 'Check now'; }
        if (def.action === 'diag') { return 'Open'; }
        if (def.key === 'senLoc') { return def.options[optionIndex(def)][1] + (screenShows(cfg.senLoc === 'controls' ? P_CTL : P_HOME) ? '' : ' (screen hidden)'); }
        if (def.key === 'saver' && !cfg.interval) { return cfg.saver ? def.options[optionIndex(def)][1] + ' (needs Change wallpaper)' : 'Off (needs Change wallpaper)'; }
        return def.options[optionIndex(def)][1];
    }

    // Rows keep a flat index (setRow) and are only grouped for display: a heading, then its cards.
    function renderSettings() {
        var box = $('settingsRows');
        box.innerHTML = '';
        var sec = null, grid = null;
        each(SETTINGS_DEF, function (def, i) {
            if (def.sec && def.sec !== sec) {
                sec = def.sec;
                var wrap = document.createElement('div');
                wrap.className = 'setSec';
                var head = document.createElement('h3');
                head.textContent = sec;
                grid = document.createElement('div');
                grid.className = 'setGrid';
                wrap.appendChild(head);
                wrap.appendChild(grid);
                box.appendChild(wrap);
            }
            var li = document.createElement('li');
            li.innerHTML = '<span class="label"></span><span class="value' + (def.action ? ' action' : '') + '"></span>';
            li.firstChild.textContent = def.label;
            li.lastChild.textContent = valueText(def);
            if (i === setRow) { li.className = 'focused'; }
            grid.appendChild(li);
        });
    }

    function openSettings() {
        mode = 'settings';
        setRow = 0;
        renderSettings();
        $('settings').hidden = false;
        if (!mus.dirs && ha.connected) { musLoadDirs().then(null, function () { /* Settings shows Automatic until then */ }); }
    }

    function closeOverlays() {
        jfStopQc();
        jfBlurInput();
        each(['settings', 'picker', 'apps', 'screens', 'editor', 'diag', 'jf', 'blp'], function (id) { $(id).hidden = true; });
        var input = $('addr');
        if (input) { input.blur(); }
        mode = 'dock';
        applyFocus();
    }

    function changeSetting(dir) {
        var def = SETTINGS_DEF[setRow];
        if (def.action) { return; }
        if (def.key === 'saver' && !cfg.interval) { toast('The screen saver shows changing wallpapers: set Change wallpaper first', 3500); return; }
        var i = (optionIndex(def) + dir + def.options.length) % def.options.length;
        var before = cfg[def.key];
        cfg[def.key] = def.options[i][0];
        save(def.key);
        if (def.key === 'interval') { scheduleWalls(); }
        if (def.key === 'interval' || def.key === 'saver') { saverArm(); }
        if (def.key === 'source') { onlineReset(); refreshHaWalls(); nextWall(); haSubscribe(); }
        if (def.key === 'motion') { wallPos = (wallPos + playlist().length - 1) % Math.max(1, playlist().length); nextWall(); }
        if (def.key === 'captions') { $('caption').textContent = $('saverCap').textContent = cfg.captions && wallShown ? wallShown.caption : ''; }   // same picture, name on or off
        if (def.key === 'clock24') { tickClock(); renderWeather(!ha.connected); }
        if (def.key === 'wxStyle') { wxSubscribe(); renderWeather(!ha.connected); }
        if (def.key === 'season') {
            updateFx();
            if (cfg.season === 'p:newyear') { checkCountdown(true); }      // the preview shows a 10 s countdown
            if (before === 'off' || cfg.season === 'off') { haSubscribe(); }
        }
        if (def.key === 'icons') { applyIcons(); }
        if (def.key === 'notify') {
            if (cfg.notify === 'off') { ntClear(); }
            if (before === 'off' || cfg.notify === 'off') { haSubscribe(); }
        }
        if (def.key === 'senLoc') { renderWidgets(); }
        if (def.key === 'musDir') {
            cfg.musDirName = cfg.musDir ? def.options[i][1] : '';
            save('musDirName');
            musFolderChanged();
        }
        if (def.key === 'theme') {
            applyTheme();
            if (before === 'auto' || cfg.theme === 'auto') { haSubscribe(); }
        }
        renderSettings();
    }

    function runAction(action) {
        if (action === 'widgets') { openPicker(); }
        else if (action === 'apps') { openApps(); }
        else if (action === 'screens') { openScreens(); }
        else if (action === 'address') { openEditor('address'); }
        else if (action === 'pexels') { openEditor('pexels'); }
        else if (action === 'diag') { openDiag(); }
        else if (action === 'jellyfin') { jfOpen(); }
        else if (action === 'backlight') { openBacklight(); }
        else if (action === 'update') {
            updateText = 'Checking...';
            renderSettings();
            H.checkNow(function (result) {
                updateText = result.length > 34 ? result.slice(0, 32) + '...' : result;
                if (mode === 'settings') { renderSettings(); }
                toast(result === 'update downloaded' ? 'Update downloaded. Haven reloads when you stop pressing keys.' : 'Design: ' + result, 4500);
            });
        }
    }

    // ------------------------------------------------------------------ address editor

    // The same panel edits the Home Assistant address, the Pexels key for online photos and, for the
    // TV backlight, the controller's address ('blHost') and numbers of LEDs ('n:' and the setting).
    var editing = 'address';

    function openEditor(what) {
        editing = what || 'address';
        mode = 'editor';
        $('settings').hidden = $('blp').hidden = true;
        $('editor').hidden = false;
        var input = $('addr');
        if (editing === 'blHost') {
            $('editTitle').textContent = 'LED controller address';
            $('editHint').textContent = 'The IP address of the ESP32 or WLED controller, for example 192.168.1.50.';
            input.value = cfg.blHost || blGuess();
        } else if (/^n:/.test(editing)) {
            var row = BL_ROWS[bl.row];
            $('editTitle').textContent = row.label;
            $('editHint').textContent = editing === 'n:_total' ? 'Haven divides them over the edges of the screen.' : 'Up to ' + BL_MAX + ' in all.';
            input.value = editing === 'n:_total' ? blTotal() : cfg[row.key];
        } else if (editing === 'pexels') {
            $('editTitle').textContent = 'Online photos';
            $('editHint').textContent = 'With a free Pexels key (pexels.com/api) the online wallpapers come from Pexels. ' +
                'Leave it empty to use Wikimedia Commons, which needs no key. Rather not type it? Paste it in Home Assistant ' +
                'as a Text helper named Haven Pexels key (input_text.haven_pexels_key) and leave this empty.' +
                (haPexelsKey() ? ' Home Assistant has one now.' : '');
            input.value = H.get('pexelsKey', '') || '';
        } else {
            $('editTitle').textContent = 'Home Assistant address';
            $('editHint').textContent = 'The IP is enough, for example 192.168.1.10. Haven adds :8123/local/haven/ itself.';
            input.value = H.base() || '';
        }
        setTimeout(function () { input.focus(); }, 50);
    }

    function closeEditor(saveIt) {
        var input = $('addr');
        if (editing === 'blHost' || /^n:/.test(editing)) {
            var typed = input.value.replace(/\s+/g, '');
            if (saveIt && editing === 'blHost') {
                var host = blHost(typed);
                if (typed && (!host || typed === blGuess())) { toast('That isn\'t a complete address. Example: 192.168.1.50', 4500); }
                else {
                    blStop(false);
                    cfg.blHost = host;
                    save('blHost');
                    blStart();
                }
            } else if (saveIt) {
                if (/^\d+$/.test(typed)) { blSetCount(editing.slice(2), +typed); } else { toast('Type a whole number', 3000); }
            }
            input.blur();
            $('editor').hidden = true;
            $('blp').hidden = false;
            mode = 'bl';
            blRender();
            blPanelTick();
            if (cfg.bl) { blTick(); } else { blPreviewOff(); }
            return;
        }
        if (saveIt && editing === 'pexels') {
            var key = input.value.replace(/\s+/g, '');
            H.set('pexelsKey', key);
            onlineReset();
            if (onlineOn()) { nextWall(); }
            toast(key ? 'Online photos now come from Pexels' : 'Online photos now come from Wikimedia Commons', 4000);
        } else if (saveIt) {
            var b = H.setBase(input.value);
            haWalls = [];
            refreshHaWalls();
            haReconnect();
            toast(b ? 'Saved: ' + b : 'Home Assistant address cleared', 4000);
        }
        input.blur();
        $('editor').hidden = true;
        $('settings').hidden = false;
        mode = 'settings';
        renderSettings();
    }

    // ------------------------------------------------------------------ diagnostics

    var diagRow = 0;

    function openDiag() {
        mode = 'diag';
        diagRow = 0;
        var st = H.status();
        var lines = [
            ['Design', st.source],
            ['Home Assistant', st.base || 'not set'],
            ['Last update check', st.lastCheck + ' · ' + st.lastResult],
            ['Home Assistant widgets', (ha.status || 'not started') + (ha.connected ? ' · ' + ha.all.length + ' entities' : '')],
            ['Home Assistant wallpapers', haWalls.length + (cfg.source === 'builtin' ? ' (not in use)' : '')],
            ['Online photos', onlineStatus()],
            ['Seasonal effects', fxStatus()],
            ['Weather page', wxStatus()],
            ['Jellyfin', jfStatus()],
            ['Jellyfin player', vpStatus()],
            ['Music', musStatus()],
            ['Media', medStatus()],
            ['Energy', enStatus()],
            ['TV backlight', blStatus()],
            ['Notifications', ntStatus()],
            ['Camera player', (H.get('camPlayer', null) ? H.get('camPlayer', null) + ' (worked last time)' : 'not used yet') +
                (cam.lastError ? ' · last problem: ' + cam.lastError : '')]
        ];
        if (st.lastError) { lines.push(['Last error', st.lastError]); }
        var box = $('diagStatus');
        box.innerHTML = '';
        each(lines, function (l) {
            var r = document.createElement('div');
            r.className = 'statusRow';
            r.innerHTML = '<span class="k"></span><span class="v"></span>';
            r.firstChild.textContent = l[0];
            r.lastChild.textContent = l[1];
            box.appendChild(r);
        });

        var ul = $('diagList');
        ul.innerHTML = '';
        H.apps.list(function (installed, err) {
            if (!installed) {
                var li = document.createElement('li');
                li.textContent = err === 'preview mode' ? 'Preview mode: the installed-app list only exists on the TV.'
                    : 'Could not list apps: ' + err;
                ul.appendChild(li);
                return;
            }
            var used = {}, key, info;
            for (key in APPS) {
                if (APPS.hasOwnProperty(key)) { info = H.apps.resolve(APPS[key]); if (info) { used[info.id] = true; } }
            }
            var list = installed.slice(0).sort(function (a, b) { return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1; });
            each(list, function (app) {
                var li = document.createElement('li');
                li.innerHTML = '<span class="name"></span><span class="id"></span>';
                li.firstChild.textContent = app.name + (app.show === false ? ' (hidden)' : '');
                li.lastChild.textContent = app.id;
                if (used[app.id]) { li.className = 'used'; }
                ul.appendChild(li);
            });
            moveDiag(0);
        });
        $('settings').hidden = true;
        $('diag').hidden = false;
    }

    function moveDiag(dir) {
        var items = $('diagList').children;
        if (!items.length) { return; }
        diagRow = Math.max(0, Math.min(items.length - 1, diagRow + dir));
        each(items, function (li, i) { setFocused(li, i === diagRow); });
        var box = $('diagList'), r = items[diagRow];
        var top = r.offsetTop - box.offsetTop;
        if (top < box.scrollTop) { box.scrollTop = top; }
        else if (top + r.offsetHeight > box.scrollTop + box.clientHeight) { box.scrollTop = top + r.offsetHeight - box.clientHeight; }
    }

    // ------------------------------------------------------------------ keys

    function isBack(k) { return k === KEY.BACK || k === KEY.ESC || (k === KEY.BACKSPACE && mode !== 'editor'); }

    function onKey(e) {
        var k = e.keyCode, handled = true;
        if (!k) { return; }
        saverArm();                              // every key restarts the idle time
        if (saver.on) {                          // and the first one only wakes the screen
            saverShow(false);
            if (e.preventDefault) { e.preventDefault(); }
            return;
        }

        if (!trk.open && mode !== 'video' && mode !== 'camera' && mode !== 'editor' && mode !== 'jfinput' && mode !== 'media' && !medOwnsKey(k) && musMediaKey(k)) {
            if (e.preventDefault) { e.preventDefault(); }
            return;
        }

        if (trk.open) {
            trkKey(k);
        } else if (mode === 'video') {
            onVideoKey(k);
        } else if (mode === 'media') {
            onMedViewKey(k);
        } else if (mode === 'camera') {
            if (isBack(k) || k === KEY.EXIT) { closeCamera(); }
            else if (k === KEY.LEFT) { switchCamera(-1); }
            else if (k === KEY.RIGHT) { switchCamera(1); }
            else { showCamHint(); }
        } else if (mode === 'editor') {
            if (k === KEY.ENTER || k === KEY.IME_DONE) { closeEditor(true); }
            else if (k === KEY.IME_CANCEL || isBack(k)) { closeEditor(false); }
            else { handled = false; } // let the keyboard type
        } else if (mode === 'jfinput') {
            if (k === KEY.ENTER || k === KEY.IME_DONE) { jfInputDone(true); }
            else if (k === KEY.IME_CANCEL || k === KEY.BACK || k === KEY.ESC) { jfInputDone(false); }
            else { handled = false; } // let the keyboard type
        } else if (mode === 'jf') {
            handled = onJfKey(k);
        } else if (mode === 'bl') {
            handled = onBlKey(k);
        } else if (mode === 'apps') {
            handled = onAppsKey(k);
        } else if (mode === 'screens') {
            handled = onScreensKey(k);
        } else if (k === KEY.YELLOW || k === KEY.Y) {
            if (mode === 'diag') { closeOverlays(); } else { openDiag(); }
        } else if ((k === KEY.BLUE || k === KEY.B) && mode === 'dock' && !trk.open) {
            saverNow();                          // Blue: the screen saver now, whatever its setting
        } else if (mode === 'dock') {
            handled = onPageKey(k);
        } else if (mode === 'settings') {
            if (k === KEY.UP) { setRow = Math.max(0, setRow - 1); renderSettings(); }
            else if (k === KEY.DOWN) { setRow = Math.min(SETTINGS_DEF.length - 1, setRow + 1); renderSettings(); }
            else if (k === KEY.LEFT) { changeSetting(-1); }
            else if (k === KEY.RIGHT) { changeSetting(1); }
            else if (k === KEY.ENTER) {
                if (SETTINGS_DEF[setRow].action) { runAction(SETTINGS_DEF[setRow].action); } else { changeSetting(1); }
            } else if (isBack(k)) { closeOverlays(); }
            else { handled = false; }
        } else if (mode === 'picker') {
            if (k === KEY.UP) { movePicker(-1); }
            else if (k === KEY.DOWN) { movePicker(1); }
            else if (k === KEY.ENTER) { togglePick(); }
            else if (isBack(k)) { closePicker(); }
            else { handled = false; }
        } else if (mode === 'diag') {
            if (k === KEY.UP) { moveDiag(-1); }
            else if (k === KEY.DOWN) { moveDiag(1); }
            else if (isBack(k)) { closeOverlays(); }
            else { handled = false; }
        }

        if (handled && e.preventDefault) { e.preventDefault(); }
    }

    // ------------------------------------------------------------------ lifecycle

    function onVisibility() {
        if (document.hidden) {
            musHold('hidden');                     // first, so closing a camera or film doesn't restart it
            if (med.v) { medCloseView(); }
            if (mode === 'camera') { closeCamera(); }
            if (mode === 'video') { vpClose(); }   // saves the resume point; the details view offers Resume
            clearInterval(wallTimer);
            clearTimeout(clockTimer);
            clearTimeout(saver.timer);
            saverShow(false);
            ntClear();
            if (cfg.bl) { blStop(true); }
            clearTimeout(camStill.timer);
            wallTimer = null;
            updateFx();
        } else {
            refreshCamStills();
            tickClock();                                           // also restarts the effects
            if (Date.now() - haListAt > 5 * 60000) { refreshHaWalls(); }
            scheduleWalls();
            saverArm();
            blStart();
            if (!ha.ws && !ha.authFailed) { ha.retryMs = 2000; haConnect(); }
            musUnhold('hidden', false);             // waits, paused, for Play
            nt.visibleAt = Date.now();
            ntArrived(true);                       // one that came meanwhile, if it is still fresh
        }
    }

    function init() {
        build();
        musInit();
        focus = cfg.focus || 0;
        page = -1;                 // no screen yet: pagesUpdate opens the first one
        pagesUpdate();
        buildDock();
        H.registerKey('ColorF2Yellow');
        H.registerKey('ColorF3Blue');
        H.registerKey('ChannelUp');
        H.registerKey('ChannelDown');
        each(['MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaStop', 'MediaFastForward', 'MediaRewind'], function (n) { H.registerKey(n); });
        document.addEventListener('keydown', onKey);
        document.addEventListener('visibilitychange', onVisibility);
        tickClock();
        renderDock();
        // Built-in wallpaper first so the screen is never empty, Home Assistant ones join the rotation.
        if ((cfg.source === 'ha' || onlineOn()) && builtinWalls.length) {
            showWall(builtinWalls[wallPos % builtinWalls.length], 0);
            if (onlineOn()) { setTimeout(function () { nextWall(); }, 1500); }
        } else {
            nextWall();
        }
        refreshHaWalls();
        scheduleWalls();
        saverArm();
        blStart();
        renderWidgets();
        H.apps.list(function (list) {
            if (list) { installedApps = list; }
            dockSignature = '';      // app names and icons are known now
            buildDock();
        });
        H.ready();
        haConnect();
        libPagesUpdate();
        if (jfSignedIn()) {
            setTimeout(function () { jfVerify().then(null, function () { if (!jfSignedIn()) { jfOnSessionChange(); } }); }, 1500);
        }
    }

    init();
}());
